const { Router } = require("express");
const { body, param, query } = require("express-validator");

const validateRequest = require("../middleware/validateRequest");
const { pool, withTransaction } = require("../../config/db");
const { ensureTable } = require("../utils/dbHelpers");
const {
  SELLER_DETAILS,
  parseMaybeJson,
  normalizeAddress,
  normalizeLineItems,
  buildInvoiceDetails,
  renderInvoicePdf,
  formatDisplayDate,
  resolveAwbNumber,
} = require("../utils/orderInvoice");
const {
  sendOrderConfirmationEmail,
  sendThankYouEmail,
  sendInvoiceEmail,
  sendAdminOrderAlertEmail,
  sendShippedEmail,
  sendDeliveredEmail,
  getTrackingUrl,
  ADMIN_ORDER_ALERT_EMAILS,
} = require("../utils/orderNotifications");
const { collectPdfBuffer } = require("../utils/pdfHelpers");
const { generateBookLayoutDocx } = require("../utils/bookLayoutDocx");
const {
  saveOrderDocument,
  buildDocumentRelativePath,
} = require("../utils/documentStorage");

const DEFAULT_PAYMENT_STATUS = "PAID";
const SUCCESSFUL_PAYMENT_STATUSES = new Set(["PAID", "COMPLETED", "CAPTURED"]);

const normalizeStatusValue = (value, fallback = "PENDING") => {
  if (!value) {
    return fallback;
  }
  const text = String(value).trim();
  return text ? text.toUpperCase() : fallback;
};

const hasSuccessfulPaymentStatus = (value) => SUCCESSFUL_PAYMENT_STATUSES.has(value);

const hasSuccessfulPaymentFromRecords = (payments) => {
  if (!Array.isArray(payments)) {
    return false;
  }
  return payments.some((payment) => {
    const normalized = normalizeStatusValue(payment?.status);
    return hasSuccessfulPaymentStatus(normalized);
  });
};

const extractPaymentInfoFromNotes = (notesValue) => {
  const metadata = parseMaybeJson(notesValue);
  if (!metadata || typeof metadata !== "object") {
    return null;
  }

  const transactionId =
    metadata.paymentId ||
    metadata.payment_id ||
    metadata.transactionId ||
    metadata.transaction_id ||
    null;
  if (!transactionId) {
    return null;
  }

  const method =
    (typeof metadata.paymentProvider === "string" && metadata.paymentProvider) ||
    (typeof metadata.paymentMethod === "string" && metadata.paymentMethod) ||
    (typeof metadata.method === "string" && metadata.method) ||
    null;

  const status = metadata.paymentStatus || metadata.status || DEFAULT_PAYMENT_STATUS;

  return {
    transactionId: String(transactionId),
    method: method || "razorpay",
    status,
  };
};

async function recordPaymentForOrder({ orderId, amount, currency, notes }) {
  const paymentInfo = extractPaymentInfoFromNotes(notes);
  if (!paymentInfo) {
    return;
  }

  const normalizedAmount = Number.isFinite(Number(amount)) ? Number(amount) : 0;

  try {
    await pool.query(
      `
      INSERT INTO payments (order_id, transaction_id, amount, currency, method, status)
      VALUES (?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        amount = VALUES(amount),
        currency = VALUES(currency),
        method = VALUES(method),
        status = VALUES(status)
      `,
      [
        orderId,
        paymentInfo.transactionId,
        normalizedAmount,
        currency || "INR",
        paymentInfo.method,
        paymentInfo.status,
      ]
    );
  } catch (error) {
    console.warn("Failed to record payment transaction", {
      orderId,
      transactionId: paymentInfo.transactionId,
      error,
    });
  }
}

async function loadOrderWithRelations(orderId) {
  const [[order]] = await pool.query(
    `
    SELECT o.*,
           u.name AS full_name,
           u.email_id,
           u.mobile_no,
           u.address AS user_address,
           u.city AS user_city,
           u.pincode AS user_pincode,
           COALESCE(pay.paid_payment_count, 0) AS paid_payment_count,
           (
             SELECT COUNT(*)
             FROM order_items oi
             WHERE oi.order_id = o.id
           ) AS items_count
    FROM orders o
    LEFT JOIN \`user\` u ON u.id = o.user_id
    LEFT JOIN (
      SELECT order_id, COUNT(*) AS paid_payment_count
      FROM payments
      WHERE status = 'completed'
      GROUP BY order_id
    ) pay ON pay.order_id = o.id
    WHERE o.id = ?
    `,
    [orderId]
  );

  console.log("Loaded order:", orderId, order);
  
  if (order) {
    // Log items_json structure to help debug
    const itemsJsonPreview = order.items_json 
      ? order.items_json.substring(0, 200) + '...' 
      : 'NULL';
    console.log(`Order ${orderId} items_json preview:`, itemsJsonPreview);
    
    // Check if it's photobook or storybook format
    const parsedItems = parseMaybeJson(order.items_json);
    if (parsedItems) {
      const hasCartItems = parsedItems.cartItems !== undefined;
      const hasBuilderState = parsedItems.builderState !== undefined;
      const hasRecipientType = parsedItems.recipientType !== undefined;
      console.log(`Order ${orderId} format detected:`, {
        isPhotobookFormat: hasCartItems || hasBuilderState,
        isStorybookFormat: hasRecipientType,
        topLevelKeys: Object.keys(parsedItems).slice(0, 10)
      });
    }
  }

  if (!order) {
    return null;
  }

  const [itemRows] = await pool.query(
    `
    SELECT id, product_id, product_name, quantity, price, metadata
    FROM order_items
    WHERE order_id = ?
    ORDER BY id ASC
    `,
    [orderId]
  );

  const items = itemRows.map((item) => {
    const priceValue = Number(item.price ?? 0);
    const quantityValue = Number(item.quantity ?? 0);
    const unitPrice = Number.isFinite(priceValue) ? priceValue : 0;
    const quantity = Number.isFinite(quantityValue) ? quantityValue : 0;
    const totalValue = unitPrice * quantity;
    const totalPrice = Number.isFinite(totalValue) ? Number(totalValue.toFixed(2)) : 0;

    return {
      ...item,
      unit_price: unitPrice,
      total_price: totalPrice,
    };
  });

  const [payments] = await pool.query(
    `
    SELECT id, transaction_id, amount, currency, method, status, created_at
    FROM payments
    WHERE order_id = ?
    ORDER BY created_at DESC
    `,
    [orderId]
  );

  return { order, items, payments };
}

const router = Router();

async function ensureOrderTables() {
  await ensureTable(`
    CREATE TABLE IF NOT EXISTS orders (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id BIGINT UNSIGNED NOT NULL,
      order_number VARCHAR(64) NOT NULL UNIQUE,
      status ENUM('pending','processing','confirmed','shipped','delivered','cancelled','refunded') NOT NULL DEFAULT 'pending',
      total_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      currency VARCHAR(8) NOT NULL DEFAULT 'INR',
      items_json LONGTEXT NULL,
      shipping_address TEXT NULL,
      notes TEXT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT orders_user_fk FOREIGN KEY (user_id) REFERENCES \`user\`(id) ON DELETE CASCADE,
      INDEX orders_user_idx (user_id),
      INDEX orders_status_idx (status)
    )
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS order_items (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      order_id BIGINT UNSIGNED NOT NULL,
      product_id BIGINT UNSIGNED NULL,
      product_name VARCHAR(255) NOT NULL,
      quantity INT UNSIGNED NOT NULL DEFAULT 1,
      price DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      metadata JSON NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT order_items_order_fk FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      INDEX order_items_order_idx (order_id)
    )
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS order_status_history (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      order_id BIGINT UNSIGNED NOT NULL,
      status VARCHAR(32) NOT NULL,
      notes TEXT NULL,
      changed_by VARCHAR(64) NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT order_history_order_fk FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      INDEX order_history_order_idx (order_id)
    )
  `);
}

async function ensureOrderColumns() {
  await pool.query(`
    ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS cancellation_reason TEXT NULL
  `);
  await pool.query(`
    ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMP NULL
  `);
  await pool.query(`
    ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS refund_amount DECIMAL(12,2) NULL
  `);
  await pool.query(`
    ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS refund_status VARCHAR(32) NULL
  `);
}

if (process.env.SKIP_ORDER_BOOTSTRAP === "true") {
  console.info("Skipping order table ensure for tests.");
} else {
  ensureOrderTables()
    .then(() => ensureOrderColumns())
    .catch((error) => console.error("Order tables ensure failed", error));
}

const sanitizeOrder = (row, options = {}) => {
  const metadata = parseMaybeJson(row.notes) || {};
  const courierMetadata = metadata.courier || {};
  const courierName = courierMetadata.name || metadata.courierName || null;
  const trackingId =
    courierMetadata.trackingId || courierMetadata.tracking || metadata.trackingId || metadata.tracking || null;
  const trackingUrl =
    courierMetadata.trackingUrl ||
    metadata.trackingUrl ||
    getTrackingUrl(trackingId, courierMetadata.trackingUrl);
  const estimatedDelivery = courierMetadata.estimatedDelivery || metadata.estimatedDelivery || null;
  const invoiceNumber = row.invoice_number || metadata.invoiceNumber || `INV-${row.order_number || row.id}`;
  const awbNumber = resolveAwbNumber(row, metadata);
  const paymentType = metadata.paymentType || metadata.payment_type || row.payment_type || null;
  const invoiceReady = Boolean(Number(row.paid_payment_count || row.invoice_ready || 0) > 0);
  const cancellationInfo = metadata.cancellation || {};
  const refundInfo = metadata.refund || {};
  const cancellationReason = row.cancellation_reason || cancellationInfo.reason || null;
  const cancelledAt = row.cancelled_at || cancellationInfo.cancelledAt || null;
  const refundAmount = refundInfo.amount ?? row.refund_amount ?? null;
  const refundStatus = refundInfo.status || row.refund_status || null;
  const refundReference = refundInfo.reference || null;
  const refundMethod =
    refundInfo.method ||
    refundInfo.paymentMethod ||
    metadata.paymentMethod ||
    metadata.payment_method ||
    metadata.method ||
    null;
  const refundExpected = refundInfo.expected || null;
  const payments = Array.isArray(options.payments) ? options.payments : [];
  const itemsCount =
    Array.isArray(options.items) && options.items.length
      ? options.items.length
      : Number.isFinite(Number(row.items_count ?? row.itemsCount ?? 0))
      ? Number(row.items_count ?? row.itemsCount ?? 0)
      : 0;
  const normalizedOrderStatus = normalizeStatusValue(row.orderStatus || row.status);
  const basePaymentStatus =
    row.paymentStatus || metadata.paymentStatus || metadata.status || (payments[0]?.status ?? null);
  const normalizedPaymentStatus = normalizeStatusValue(basePaymentStatus, "PENDING");
  const hasSuccessfulPayment =
    Boolean(row.hasSuccessfulPayment ?? row.has_successful_payment) ||
    hasSuccessfulPaymentStatus(normalizedPaymentStatus) ||
    hasSuccessfulPaymentFromRecords(payments);

  return {
    id: row.id,
    user_id: row.user_id,
    userId: row.user_id,
    order_number: row.order_number,
    orderNumber: row.order_number,
    status: row.status,
    orderStatus: normalizedOrderStatus,
    total: Number(row.total_amount),
    total_amount: Number(row.total_amount),
    totalAmount: Number(row.total_amount),
    currency: row.currency,
    items_json: row.items_json,
    itemsJson: row.items_json,
    shipping_address: row.shipping_address,
    shippingAddress: row.shipping_address,
    notes: row.notes,
    created_at: row.created_at,
    createdAt: row.created_at,
    updated_at: row.updated_at,
    updatedAt: row.updated_at,
    paymentStatus: normalizedPaymentStatus,
    hasSuccessfulPayment,
    courierName,
    trackingId,
    trackingUrl,
    estimatedDelivery,
    discountAmount: Number(metadata.discountAmount ?? metadata.discount ?? 0),
    taxAmount: Number(metadata.taxAmount ?? 0),
    billingContact: metadata.billingContact || null,
    shippingContact: metadata.shippingContact || null,
    shippingSameAsBilling: Boolean(metadata.shippingSameAsBilling),
    invoice_ready: invoiceReady,
    invoiceReady,
    invoice_number: invoiceNumber,
    invoiceNumber,
    awb_number: awbNumber,
    awbNumber,
    payment_type: paymentType,
    paymentType,
    platform_tagline: SELLER_DETAILS.platformTagline,
    platformTagline: SELLER_DETAILS.platformTagline,
    users: {
      id: row.user_id,
      full_name: row.full_name,
      email: row.email_id,
      mobile_no: row.mobile_no || null,
    },
    cancellationReason,
    cancelledAt,
    itemsCount,
    refundAmount,
    refundStatus,
    refundReference,
    refundMethod,
    refundExpected,
    refundMetadata: refundInfo,
  };
};

router.get(
  "/",
  [
    query("userId").optional().isInt({ min: 1 }),
    query("status").optional().isString(),
    query("search").optional().isLength({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 200 }),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { userId, status, search } = req.query;
      const limit = Number(req.query.limit || 50);
      const conditions = [];
      const params = [];

      if (userId) {
        conditions.push("o.user_id = ?");
        params.push(Number(userId));
      }

      if (status) {
        conditions.push("o.status = ?");
        params.push(status);
      }

      if (search) {
        conditions.push("o.order_number LIKE ?");
        params.push(`%${search}%`);
      }

      const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
      const [rows] = await pool.query(
        `
        SELECT o.*, u.name AS full_name, u.email_id, u.mobile_no,
               COALESCE(pay.paid_payment_count, 0) AS paid_payment_count,
               (
                 SELECT COUNT(*)
                 FROM order_items oi
                 WHERE oi.order_id = o.id
               ) AS items_count
        FROM orders o
        LEFT JOIN \`user\` u ON u.id = o.user_id
        LEFT JOIN (
          SELECT order_id, COUNT(*) AS paid_payment_count
          FROM payments
          WHERE status = 'completed'
          GROUP BY order_id
        ) pay ON pay.order_id = o.id
        ${whereClause}
        ORDER BY o.created_at DESC
        LIMIT ?
        `,
        [...params, limit]
      );

      res.json(rows.map(sanitizeOrder));
    } catch (error) {
      next(error);
    }
  }
);

router.get("/:id", [param("id").isInt({ min: 1 })], validateRequest, async (req, res, next) => {
  try {
    const orderId = Number(req.params.id);
    const details = await loadOrderWithRelations(orderId);

    if (!details) {
      return res.status(404).json({ message: "Order not found" });
    }

    const sanitized = sanitizeOrder(details.order, { payments: details.payments, items: details.items });
    res.json({
      ...sanitized,
      order_items: details.items,
    });
  } catch (error) {
    next(error);
  }
});

router.get(
  "/:id/invoice",
  [
    param("id").isInt({ min: 1 }),
    query("userId").optional().isInt({ min: 1 }),
    query("format").optional().isIn(["json"]),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const orderId = Number(req.params.id);
      const requestUserId = req.query.userId ? Number(req.query.userId) : null;
      const acceptsJson = typeof req.headers.accept === "string" && req.headers.accept.includes("application/json");
      const wantsJson = (req.query.format || "").toLowerCase() === "json" || acceptsJson;

      const details = await loadOrderWithRelations(orderId);
      if (!details) {
        return res.status(404).json({ message: "Order not found" });
      }

      if (requestUserId && Number(details.order.user_id) !== requestUserId) {
        return res.status(403).json({ message: "You do not have access to this invoice" });
      }

      const invoiceData = buildInvoiceDetails(details);
      const invoiceReady = Boolean(Number(details.order.paid_payment_count || 0) > 0);
      if (!invoiceReady && !wantsJson) {
        return res.status(409).json({ message: "Invoice will be available once the payment is completed." });
      }

      if (wantsJson) {
        return res.json(invoiceData);
      }

      res.setHeader("Content-Type", "application/pdf");
      const safeOrderNumber = details.order.order_number || details.order.id;
      res.setHeader("Content-Disposition", `attachment; filename="Invoice-${String(safeOrderNumber).replace(/"/g, "")}.pdf"`);

      const doc = renderInvoicePdf(invoiceData);
      doc.pipe(res);
      doc.end();
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/",
  [
    body("userId").isInt({ min: 1 }),
    body("orderNumber").notEmpty(),
    body("status").optional().isIn(["pending", "processing", "confirmed", "shipped", "delivered", "cancelled", "refunded"]),
    body("totalAmount").isFloat({ min: 0 }),
    body("items").optional().isArray(),
    body("itemsJson")
      .optional()
      .custom((value) => {
        if (typeof value === "string") {
          return true;
        }
        if (value && typeof value === "object") {
          return true;
        }
        throw new Error("itemsJson must be a string or object");
      }),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const {
        userId,
        orderNumber,
        status = "pending",
        totalAmount,
        currency = "INR",
        items = [],
        itemsJson = null,
        shippingAddress = null,
        notes = null,
      } = req.body;

      const normalizedItemsJson =
        typeof itemsJson === "string" ? itemsJson : itemsJson ? JSON.stringify(itemsJson) : null;
      const normalizedNotes = typeof notes === "string" ? notes : notes ? JSON.stringify(notes) : null;

      const [result] = await pool.query(
        `
        INSERT INTO orders (user_id, order_number, status, total_amount, currency, items_json, shipping_address, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [userId, orderNumber, status, totalAmount, currency, normalizedItemsJson, shippingAddress, normalizedNotes]
      );

      const orderId = result.insertId;

      if (items.length) {
        const values = items.map((item) => [
          orderId,
          item.product_id || null,
          item.product_name || item.name || "Product",
          item.quantity || 1,
          item.price || 0,
          item.metadata ? JSON.stringify(item.metadata) : null,
        ]);
        await pool.query(
          `
          INSERT INTO order_items (order_id, product_id, product_name, quantity, price, metadata)
          VALUES ?
          `,
          [values]
        );
      }

      await recordPaymentForOrder({
        orderId,
        amount: totalAmount,
        currency,
        notes: normalizedNotes,
      });

      const createdOrder = await loadOrderWithRelations(orderId);
      res.status(201).json(
        sanitizeOrder(createdOrder.order, { payments: createdOrder.payments, items: createdOrder.items })
      );
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "Order number already exists" });
      }
      next(error);
    }
  }
);

router.post(
  "/checkout",
  [
    body("userId").isInt({ min: 1 }),
    body("orderNumber").notEmpty(),
    body("amount").isFloat({ min: 0 }),
    body("currency").optional().isString().trim().notEmpty(),
    body("paymentMethod").notEmpty(),
    body("paymentId").notEmpty(),
    body("paymentOrderId").notEmpty(),
    body("items").isArray({ min: 1 }),
    body("items.*.productName").optional().isString(),
    body("items.*.price").optional().isFloat({ min: 0 }),
    body("shippingAddress").notEmpty(),
    body("billingAddress").notEmpty(),
    body("billingFullName").notEmpty(),
    body("billingEmail").isEmail(),
    body("billingPhone").optional().isString(),
    body("shippingFullName").optional().isString(),
    body("shippingEmail").optional().isEmail(),
    body("shippingPhone").optional().isString(),
    body("shippingSameAsBilling").optional().isBoolean(),
    body("discountAmount").optional().isFloat({ min: 0 }),
    body("taxAmount").optional().isFloat({ min: 0 }),
    body("itemsJson").optional(),
    body("notes").optional(),
    body("metadata").optional(),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const {
        userId,
        orderNumber,
        amount,
        currency = "INR",
        paymentMethod,
        paymentId,
        paymentOrderId,
        items,
        shippingAddress,
        billingAddress,
        billingFullName,
        billingEmail,
        billingPhone,
        shippingFullName,
        shippingEmail,
        shippingPhone,
        shippingSameAsBilling = true,
        discountAmount = 0,
        taxAmount = 0,
        itemsJson,
        notes,
        metadata,
      } = req.body;
      const snapshot = metadata?.snapshot ?? null;
      const existingNotes = typeof notes === "string" ? parseMaybeJson(notes) || {} : notes || {};
      const couponMeta = metadata?.coupon ?? null;
      const couponCodeFromNotes =
        (existingNotes && typeof existingNotes === "object" ? existingNotes.coupon?.code ?? existingNotes.couponCode : null) ?? null;
      const couponIdFromNotes =
        (existingNotes && typeof existingNotes === "object" ? existingNotes.coupon?.id ?? existingNotes.couponId : null) ?? null;
      const couponCodeCandidate = couponMeta?.code ?? couponCodeFromNotes ?? null;
      const couponIdCandidate = couponMeta?.id ?? couponIdFromNotes ?? null;
      const normalizedItemsJson =
        typeof itemsJson === "string"
          ? itemsJson
          : itemsJson
          ? JSON.stringify(itemsJson)
          : snapshot
          ? JSON.stringify(snapshot)
          : null;
      let notesPayload = {
        ...existingNotes,
        paymentProvider: "razorpay",
        paymentMethod,
        paymentId,
        paymentOrderId,
        paymentStatus: "PAID",
        discountAmount,
        taxAmount,
        billingAddress,
        shippingAddress,
        billingContact: {
          name: billingFullName,
          email: billingEmail,
          phone: billingPhone,
        },
        shippingContact: {
          name: shippingFullName || billingFullName,
          email: shippingEmail || billingEmail,
          phone: shippingPhone || billingPhone,
        },
        shippingSameAsBilling,
        snapshot,
        metadata,
      };
      if (couponCodeCandidate) {
        notesPayload.couponCode = couponCodeCandidate;
      }
      if (couponIdCandidate) {
        notesPayload.couponId = couponIdCandidate;
      }

      const normalizedNotes = JSON.stringify(notesPayload);

      let orderId;
      try {
        orderId = await withTransaction(async (connection) => {
          const [result] = await connection.query(
            `
            INSERT INTO orders (user_id, order_number, status, total_amount, currency, items_json, shipping_address, notes)
            VALUES (?, ?, 'pending', ?, ?, ?, ?, ?)
            `,
            [userId, orderNumber, amount, currency, normalizedItemsJson, shippingAddress, normalizedNotes]
          );

          const createdOrderId = result.insertId;

          if (items.length) {
            const values = items.map((item) => [
              createdOrderId,
              item.product_id || item.productId || null,
              item.product_name || item.productName || item.name || "Product",
              item.quantity ?? 1,
              item.price ?? 0,
              item.metadata ? JSON.stringify(item.metadata) : null,
            ]);
            await connection.query(
              `
              INSERT INTO order_items (order_id, product_id, product_name, quantity, price, metadata)
              VALUES ?
              `,
              [values]
            );
          }

          await connection.query(
            `
            INSERT INTO payments (order_id, transaction_id, amount, currency, method, status)
            VALUES (?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
              amount = VALUES(amount),
              currency = VALUES(currency),
              method = VALUES(method),
              status = VALUES(status)
            `,
            [createdOrderId, paymentId, amount, currency, paymentMethod, "completed"]
          );

          await connection.query(
            `
          INSERT INTO order_status_history (order_id, status, notes, changed_by)
          VALUES (?, 'pending', 'Payment received; awaiting admin approval', NULL)
            `,
            [createdOrderId]
          );

          if (couponIdCandidate || couponCodeCandidate) {
            let couponLookup = null;
            if (couponIdCandidate) {
              const [couponRows] = await connection.query(
                "SELECT id FROM coupons WHERE id = ? LIMIT 1",
                [couponIdCandidate]
              );
              couponLookup = couponRows[0];
            } else if (couponCodeCandidate) {
              const [couponRows] = await connection.query(
                "SELECT id FROM coupons WHERE UPPER(code) = ? LIMIT 1",
                [String(couponCodeCandidate).toUpperCase()]
              );
              couponLookup = couponRows[0];
            }
            if (couponLookup) {
              await connection.query(
                `
                INSERT INTO coupon_redemptions (coupon_id, user_id, order_id)
                VALUES (?, ?, ?)
                ON DUPLICATE KEY UPDATE
                  order_id = VALUES(order_id),
                  used_at = CURRENT_TIMESTAMP
                `,
                [couponLookup.id, userId, createdOrderId]
              );
            }
          }

          return createdOrderId;
        });
      } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
          return res.status(409).json({ message: "Order number already exists" });
        }
        throw error;
      }

      if (snapshot && typeof snapshot === "object") {
        try {
          const docxBuffer = await generateBookLayoutDocx(snapshot);
          await saveOrderDocument(orderId, "book.docx", docxBuffer);
          const docxRelativePath = buildDocumentRelativePath(orderId, "book.docx");
          notesPayload = {
            ...notesPayload,
            documents: {
              ...(notesPayload.documents || {}),
              docx: docxRelativePath,
            },
          };
          await pool.query("UPDATE orders SET notes = ? WHERE id = ?", [
            JSON.stringify(notesPayload),
            orderId,
          ]);
        } catch (docxError) {
          console.error("Failed to generate storybook DOCX for order", orderId, docxError);
        }
      }

      const createdOrder = await loadOrderWithRelations(orderId);
      if (!createdOrder) {
        return res.status(404).json({ message: "Order not found" });
      }

      const invoiceData = buildInvoiceDetails(createdOrder);
      const invoiceDoc = renderInvoicePdf(invoiceData);
      const invoiceBuffer = await collectPdfBuffer(invoiceDoc);

      const storedNotes = parseMaybeJson(createdOrder.order.notes) || {};
      const snapshotFromNotes =
        storedNotes.snapshot ||
        parseMaybeJson(createdOrder.order.items_json) ||
        null;
      const customerEmail =
        createdOrder.order.email_id || createdOrder.order.users?.email;
      const customerName =
        createdOrder.order.full_name ||
        createdOrder.order.users?.full_name ||
        billingFullName;
      const resolvedOrderNumber =
        createdOrder.order.order_number || String(createdOrder.order.id);
      const courierMeta = storedNotes.courier || {};
      const courierName = courierMeta.name || "Stories for You Fulfillment";
      const trackingId = courierMeta.trackingId || courierMeta.tracking || null;
      const trackingUrl = courierMeta.trackingUrl || null;
      const estimatedDelivery =
        courierMeta.estimatedDelivery || courierMeta.estimated_delivery || null;
      const storySummary =
        typeof snapshotFromNotes === "object" && snapshotFromNotes?.storyDescription
          ? snapshotFromNotes.storyDescription
          : "";

      const emailTasks = [
        sendOrderConfirmationEmail({
          to: customerEmail,
          customerName,
          orderNumber: resolvedOrderNumber,
          createdAt: createdOrder.order.created_at,
          items: createdOrder.items,
          totals: invoiceData.totals,
          currency: createdOrder.order.currency,
          paymentMethod,
          paymentId,
        }),
        sendInvoiceEmail({
          to: customerEmail,
          orderNumber: resolvedOrderNumber,
          currency: createdOrder.order.currency,
          totals: invoiceData.totals,
          pdfBuffer: invoiceBuffer,
        }),
        sendThankYouEmail({
          to: customerEmail,
          customerName,
          orderNumber: resolvedOrderNumber,
          storySummary,
        }),
        sendShippedEmail({
          to: customerEmail,
          customerName,
          orderNumber: resolvedOrderNumber,
          courierName,
          trackingId,
          trackingUrl,
          estimatedDelivery,
        }),
        sendDeliveredEmail({
          to: customerEmail,
          customerName,
          orderNumber: resolvedOrderNumber,
        }),
        sendAdminOrderAlertEmail({
          orderNumber: resolvedOrderNumber,
          customerName,
          phone: createdOrder.order.mobile_no || billingPhone,
          paymentStatus: "PAID",
          total: Number(createdOrder.order.total_amount),
          currency: createdOrder.order.currency,
          items: createdOrder.items,
          paymentMethod,
          transactionId: paymentId,
        }),
        sendInvoiceEmail({
          to: ADMIN_ORDER_ALERT_EMAILS,
          orderNumber: resolvedOrderNumber,
          currency: createdOrder.order.currency,
          totals: invoiceData.totals,
          pdfBuffer: invoiceBuffer,
        }),
        sendThankYouEmail({
          to: ADMIN_ORDER_ALERT_EMAILS,
          customerName,
          orderNumber: resolvedOrderNumber,
          storySummary,
        }),
        sendShippedEmail({
          to: ADMIN_ORDER_ALERT_EMAILS,
          customerName,
          orderNumber: resolvedOrderNumber,
          courierName,
          trackingId,
          trackingUrl,
          estimatedDelivery,
        }),
        sendDeliveredEmail({
          to: ADMIN_ORDER_ALERT_EMAILS,
          customerName,
          orderNumber: resolvedOrderNumber,
        }),
      ];
      const emailResults = await Promise.allSettled(emailTasks);
      emailResults.forEach((result) => {
        if (result.status === "rejected") {
          console.error("Order notification failed", result.reason);
        }
      });

      res
        .status(201)
        .json(
          sanitizeOrder(createdOrder.order, { payments: createdOrder.payments, items: createdOrder.items })
        );
    } catch (error) {
      next(error);
    }
  }
);
router.put(
  "/:id",
  [
    param("id").isInt({ min: 1 }),
    body("status").optional().isIn(["pending", "processing", "confirmed", "shipped", "delivered", "cancelled", "refunded"]),
    body("totalAmount").optional().isFloat({ min: 0 }),
    body("itemsJson")
      .optional()
      .custom((value) => {
        if (typeof value === "string") {
          return true;
        }
        if (value && typeof value === "object") {
          return true;
        }
        throw new Error("itemsJson must be a string or object");
      }),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const orderId = Number(req.params.id);
      const { status, totalAmount, shippingAddress, notes, itemsJson } = req.body;

      const normalizedItemsJson =
        typeof itemsJson === "string" ? itemsJson : itemsJson ? JSON.stringify(itemsJson) : null;
      const normalizedNotes = typeof notes === "string" ? notes : notes ? JSON.stringify(notes) : null;

      const [result] = await pool.query(
        `
        UPDATE orders
        SET status = COALESCE(?, status),
            total_amount = COALESCE(?, total_amount),
            shipping_address = COALESCE(?, shipping_address),
            notes = COALESCE(?, notes),
            items_json = COALESCE(?, items_json)
        WHERE id = ?
        `,
        [
          status ?? null,
          totalAmount ?? null,
          shippingAddress ?? null,
          normalizedNotes,
          normalizedItemsJson,
          orderId,
        ]
      );

      if (!result.affectedRows) {
        return res.status(404).json({ message: "Order not found" });
      }

      const updatedOrder = await loadOrderWithRelations(orderId);

      res.json(
        sanitizeOrder(updatedOrder.order, { payments: updatedOrder.payments, items: updatedOrder.items })
      );
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/:id/status",
  [
    param("id").isInt({ min: 1 }),
    body("status").isIn(["pending", "processing", "confirmed", "shipped", "delivered", "cancelled", "refunded"]),
    body("notes").optional().isString(),
    body("adminId").optional().isString(),
    body("courierName").optional().isString(),
    body("trackingId").optional().isString(),
    body("trackingUrl").optional().isString(),
    body("estimatedDelivery").optional().isISO8601(),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const orderId = Number(req.params.id);
      const { status, notes, adminId, courierName, trackingId, trackingUrl, estimatedDelivery } = req.body;

      const [existingRows] = await pool.query("SELECT status, notes FROM orders WHERE id = ?", [orderId]);
      if (!existingRows.length) {
        return res.status(404).json({ message: "Order not found" });
      }
      const previousStatus = existingRows[0].status;
      const existingNotes = parseMaybeJson(existingRows[0].notes) || {};
      const courierData = { ...(existingNotes.courier || {}) };
      if (courierName) {
        courierData.name = courierName;
      }
      if (trackingId) {
        courierData.trackingId = trackingId;
      }
      if (trackingUrl) {
        courierData.trackingUrl = trackingUrl;
      }
      if (estimatedDelivery) {
        courierData.estimatedDelivery = estimatedDelivery;
      }
      const updatedNotes = { ...existingNotes };
      if (Object.keys(courierData).length) {
        updatedNotes.courier = courierData;
      }
      const normalizedNotes = JSON.stringify(updatedNotes);

      const [result] = await pool.query(
        "UPDATE orders SET status = ?, notes = COALESCE(?, notes), updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [status, normalizedNotes, orderId]
      );

      if (!result.affectedRows) {
        return res.status(404).json({ message: "Order not found" });
      }

      await pool.query(
        `
        INSERT INTO order_status_history (order_id, status, notes, changed_by)
        VALUES (?, ?, ?, ?)
        `,
        [orderId, status, notes || null, adminId || null]
      );

      const shouldSendShippedEmail = status === "shipped" && previousStatus !== "shipped";
      const shouldSendDeliveredEmail = status === "delivered" && previousStatus !== "delivered";
      if (shouldSendShippedEmail || shouldSendDeliveredEmail) {
        const details = await loadOrderWithRelations(orderId);
        if (details) {
          const metadata = parseMaybeJson(details.order.notes) || {};
          const courierMeta = metadata.courier || {};
          const customerEmail = details.order.email_id || details.order.users?.email;
          const customerName =
            details.order.full_name ||
            details.order.users?.full_name ||
            (updatedNotes.shippingContact?.name || updatedNotes.billingContact?.name) ||
            "";
          const emailTasks = [];
          if (shouldSendShippedEmail) {
            emailTasks.push(
              sendShippedEmail({
                to: customerEmail,
                customerName,
                orderNumber: details.order.order_number || String(details.order.id),
                courierName: courierMeta.name,
                trackingId: courierMeta.trackingId || courierMeta.tracking,
                trackingUrl: courierMeta.trackingUrl,
                estimatedDelivery: courierMeta.estimatedDelivery,
              })
            );
          }
          if (shouldSendDeliveredEmail) {
            emailTasks.push(
              sendDeliveredEmail({
                to: customerEmail,
                customerName,
                orderNumber: details.order.order_number || String(details.order.id),
              })
            );
          }
          const emailResults = await Promise.allSettled(emailTasks);
          emailResults.forEach((result) => {
            if (result.status === "rejected") {
              console.error("Order status notification failed", result.reason);
            }
          });
        }
      }

      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  }
);

router.get("/:id/status-history", [param("id").isInt({ min: 1 })], validateRequest, async (req, res, next) => {
  try {
    const orderId = Number(req.params.id);
    const [rows] = await pool.query(
      `
      SELECT id, status, notes, changed_by, created_at
      FROM order_status_history
      WHERE order_id = ?
      ORDER BY created_at DESC
      `,
      [orderId]
    );

    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", [param("id").isInt({ min: 1 })], validateRequest, async (req, res, next) => {
  try {
    const orderId = Number(req.params.id);
    const [result] = await pool.query("DELETE FROM orders WHERE id = ?", [orderId]);
    if (!result.affectedRows) {
      return res.status(404).json({ message: "Order not found" });
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

module.exports = router;
module.exports.__internals = {
  buildInvoiceDetails,
  normalizeLineItems,
  renderInvoicePdf,
  sanitizeOrder,
  loadOrderWithRelations,
};
