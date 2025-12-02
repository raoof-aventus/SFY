const { Router } = require("express");
const { body, param, query } = require("express-validator");
const PDFDocument = require("pdfkit");

const validateRequest = require("../middleware/validateRequest");
const { pool } = require("../../config/db");
const { ensureTable } = require("../utils/dbHelpers");

const SELLER_DETAILS = {
  name: process.env.INVOICE_SELLER_NAME || "Stories For You",
  addressLines:
    process.env.INVOICE_SELLER_ADDRESS?.split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean) || ["Stories For You Studio", "Bengaluru, Karnataka - 560001", "India"],
  email: process.env.INVOICE_SELLER_EMAIL || "care@storiesforyou.in",
  phone: process.env.INVOICE_SELLER_PHONE || "+91 90000 00000",
  platformTagline: process.env.INVOICE_PLATFORM_TAGLINE || "Powered by Stories For You",
};

const DEFAULT_TAX_RATE = Number.isFinite(Number(process.env.INVOICE_DEFAULT_TAX_RATE))
  ? Number(process.env.INVOICE_DEFAULT_TAX_RATE)
  : 18;

const formatCurrency = (value, currency = "INR") =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(Number(value || 0));

const roundMoney = (value) => Math.round(Number(value || 0) * 100) / 100;

const parseMaybeJson = (value) => {
  if (!value) return null;
  if (typeof value === "object") return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const resolveAwbNumber = (orderRow, metadata) =>
  orderRow?.awb_number ||
  metadata?.awbNumber ||
  metadata?.awb ||
  metadata?.trackingNumber ||
  metadata?.tracking ||
  null;

function normalizeAddress(addressValue, userFallback = {}) {
  const parsed = parseMaybeJson(addressValue);
  const fallbackLines = [];
  if (userFallback.address) fallbackLines.push(userFallback.address);
  const cityLine = [userFallback.city, userFallback.state, userFallback.pincode].filter(Boolean).join(", ");
  if (cityLine) fallbackLines.push(cityLine);

  if (parsed && typeof parsed === "object") {
    const lines = [];
    ["addressLine1", "addressLine2", "landmark", "city", "state", "postalCode", "pincode"].forEach((key) => {
      const value = parsed[key];
      if (!value) return;
      if (["city", "state", "postalCode", "pincode"].includes(key)) {
        return;
      }
      lines.push(value);
    });

    const cityBits = [parsed.city || parsed.district, parsed.state, parsed.postalCode || parsed.pincode]
      .filter(Boolean)
      .join(", ");
    if (cityBits) {
      lines.push(cityBits);
    }

    if (!lines.length && parsed.address) {
      lines.push(parsed.address);
    }

    return {
      name: parsed.name || userFallback.name || "",
      lines: lines.length ? lines : fallbackLines,
      phone: parsed.phone || parsed.mobile || userFallback.phone || "",
      email: parsed.email || userFallback.email || "",
    };
  }

  const plainLines =
    typeof addressValue === "string"
      ? addressValue
          .split(/\r?\n|,/)
          .map((line) => line.trim())
          .filter(Boolean)
      : [];

  return {
    name: userFallback.name || "",
    lines: plainLines.length ? plainLines : fallbackLines,
    phone: userFallback.phone || "",
    email: userFallback.email || "",
  };
}

function finalizeLineItem(rawItem, fallbackTaxRate = DEFAULT_TAX_RATE) {
  const taxRate = Number.isFinite(Number(rawItem.taxRate)) ? Number(rawItem.taxRate) : fallbackTaxRate;
  const quantity = Number(rawItem.quantity || rawItem.qty || 1);
  const rate = Number(rawItem.rate || rawItem.price || rawItem.amount || 0);
  const total = roundMoney(rate * quantity);
  const taxlessRate = taxRate > 0 ? rate / (1 + taxRate / 100) : rate;
  const taxAmountPerUnit = roundMoney(rate - taxlessRate);
  return {
    name: rawItem.name || rawItem.product_name || rawItem.title || "Line item",
    quantity,
    rate: roundMoney(rate),
    taxRate,
    taxAmount: roundMoney(taxAmountPerUnit * quantity),
    total,
  };
}

function normalizeLineItems(orderItems = [], itemsJson, fallbackTotal) {
  if (Array.isArray(orderItems) && orderItems.length) {
    return orderItems.map((item) =>
      finalizeLineItem(
        {
          name: item.product_name,
          quantity: item.quantity,
          rate: item.price,
          taxRate: parseMaybeJson(item.metadata)?.taxRate,
        },
        DEFAULT_TAX_RATE
      )
    );
  }

  const parsedItems = parseMaybeJson(itemsJson);
  if (Array.isArray(parsedItems) && parsedItems.length) {
    return parsedItems.map((item) => finalizeLineItem(item, DEFAULT_TAX_RATE));
  }

  const name =
    (parsedItems && typeof parsedItems === "string" && parsedItems) ||
    (parsedItems && parsedItems.name) ||
    "Custom Order";
  return [
    finalizeLineItem(
      {
        name,
        quantity: 1,
        rate: Number(fallbackTotal || 0),
        taxRate: DEFAULT_TAX_RATE,
      },
      DEFAULT_TAX_RATE
    ),
  ];
}

function buildInvoiceDetails({ order, items, payments }) {
  const metadata = parseMaybeJson(order.notes) || {};
  const normalizedItems = normalizeLineItems(items, order.items_json, order.total_amount);
  const subTotal = roundMoney(
    normalizedItems.reduce((sum, item) => sum + (item.total - item.taxAmount), 0)
  );
  const taxTotal = roundMoney(normalizedItems.reduce((sum, item) => sum + item.taxAmount, 0));
  const discount = roundMoney(metadata.discountAmount || metadata.discount || 0);
  const payableAmount = roundMoney(Number(order.total_amount || subTotal + taxTotal) - discount);
  const invoiceNumber = metadata.invoiceNumber || order.invoice_number || `INV-${order.order_number || order.id}`;
  const invoiceDate = order.updated_at ? new Date(order.updated_at).toISOString() : new Date().toISOString();
  const orderDate = order.created_at ? new Date(order.created_at).toISOString() : invoiceDate;
  const awbNumber = resolveAwbNumber(order, metadata);
  const completedPayment = (payments || []).find((entry) => entry.status === "completed");
  const paymentType =
    metadata.paymentType ||
    metadata.payment_type ||
    completedPayment?.method ||
    (completedPayment ? "ONLINE" : "UNPAID");

  const userFallback = {
    name: order.full_name,
    email: order.email_id,
    phone: order.mobile_no,
    address: order.user_address,
    city: order.user_city,
    pincode: order.user_pincode,
  };

  const shippingAddress = normalizeAddress(order.shipping_address, userFallback);
  const billingAddress = normalizeAddress(order.billing_address || order.shipping_address, userFallback);

  return {
    invoiceNumber,
    invoiceDate,
    orderId: order.id,
    orderNumber: order.order_number,
    orderDate,
    awbNumber,
    paymentType,
    platformTagline: SELLER_DETAILS.platformTagline,
    seller: SELLER_DETAILS,
    shippingAddress,
    billingAddress,
    items: normalizedItems,
    totals: {
      subTotal,
      taxTotal,
      discount,
      payableAmount,
    },
    currency: order.currency || "INR",
  };
}

const formatDisplayDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
};

function renderInvoicePdf(invoice) {
  const doc = new PDFDocument({ size: "A4", margin: 48 });

  doc.fontSize(20).fillColor("#1a1b1f").text("Invoice");
  doc.fontSize(10).fillColor("#5f6f65").text(invoice.platformTagline || SELLER_DETAILS.platformTagline);
  doc.moveDown(0.8);

  doc.fontSize(10).fillColor("#1a1b1f");
  doc.text(`Invoice No: ${invoice.invoiceNumber}`);
  doc.text(`Invoice Date: ${formatDisplayDate(invoice.invoiceDate)}`);
  doc.text(`Order ID: ${invoice.orderNumber}`);
  doc.text(`Order Date: ${formatDisplayDate(invoice.orderDate)}`);
  if (invoice.awbNumber) doc.text(`AWB Number: ${invoice.awbNumber}`);
  doc.text(`Payment Type: ${invoice.paymentType}`);
  doc.moveDown(0.5);
  doc.text(`Platform: ${invoice.platformTagline}`);

  doc.moveDown(1);
  doc.fontSize(12).fillColor("#133a27").text("Bill From");
  doc.fontSize(10).fillColor("#1a1b1f").text(invoice.seller.name);
  invoice.seller.addressLines.forEach((line) => doc.text(line));
  if (invoice.seller.email) doc.text(`Email: ${invoice.seller.email}`);
  if (invoice.seller.phone) doc.text(`Phone: ${invoice.seller.phone}`);

  const addressesTop = doc.y + 12;
  const columnWidth = 240;
  doc.moveDown(1.2);

  const renderAddressBlock = (title, address, x) => {
    doc.fontSize(12).fillColor("#133a27").text(title, x, addressesTop);
    doc.fontSize(10).fillColor("#1a1b1f").text(address.name || "-", x, doc.y + 4, {
      width: columnWidth,
    });
    address.lines.forEach((line) =>
      doc.text(line, x, doc.y, {
        width: columnWidth,
      })
    );
    if (address.phone) doc.text(`Phone: ${address.phone}`, x, doc.y, { width: columnWidth });
    if (address.email) doc.text(`Email: ${address.email}`, x, doc.y, { width: columnWidth });
  };

  renderAddressBlock("Shipping Address", invoice.shippingAddress, 50);
  renderAddressBlock("Billing Address", invoice.billingAddress, 320);

  const tableTop = Math.max(doc.y + 20, addressesTop + 110);
  const columnPositions = {
    item: 50,
    qty: 280,
    rate: 330,
    gst: 400,
    total: 470,
  };

  doc.rect(columnPositions.item, tableTop, 500 - (columnPositions.item - 50), 24).fill("#133a27");
  doc.fillColor("#fff").fontSize(10);
  doc.text("Item", columnPositions.item + 8, tableTop + 8);
  doc.text("Qty", columnPositions.qty + 8, tableTop + 8);
  doc.text("Rate (Incl GST)", columnPositions.rate + 8, tableTop + 8);
  doc.text("GST", columnPositions.gst + 8, tableTop + 8);
  doc.text("Total", columnPositions.total + 8, tableTop + 8);

  doc.fontSize(10).fillColor("#1a1b1f");
  let currentY = tableTop + 24;
  invoice.items.forEach((item, index) => {
    const rowHeight = 22;
    const background = index % 2 === 0 ? "#f7f3eb" : "#ffffff";
    doc.rect(columnPositions.item, currentY, 500 - (columnPositions.item - 50), rowHeight).fill(background);
    doc.fillColor("#1a1b1f");
    doc.text(item.name, columnPositions.item + 8, currentY + 6, { width: 220 });
    doc.text(String(item.quantity), columnPositions.qty + 8, currentY + 6);
    doc.text(formatCurrency(item.rate, invoice.currency), columnPositions.rate + 8, currentY + 6);
    doc.text(`${formatCurrency(item.taxAmount, invoice.currency)} (${item.taxRate}%)`, columnPositions.gst + 8, currentY + 6);
    doc.text(formatCurrency(item.total, invoice.currency), columnPositions.total + 8, currentY + 6);
    currentY += rowHeight;
  });

  const totalsTop = currentY + 16;
  doc.fontSize(10).fillColor("#1a1b1f");
  doc.text(`Subtotal: ${formatCurrency(invoice.totals.subTotal, invoice.currency)}`, columnPositions.total - 120, totalsTop);
  doc.text(`GST: ${formatCurrency(invoice.totals.taxTotal, invoice.currency)}`, columnPositions.total - 120, totalsTop + 14);
  doc.text(`Discount: ${formatCurrency(invoice.totals.discount, invoice.currency)}`, columnPositions.total - 120, totalsTop + 28);
  doc.fontSize(12).fillColor("#133a27");
  doc.text(`Payable Amount: ${formatCurrency(invoice.totals.payableAmount, invoice.currency)}`, columnPositions.total - 120, totalsTop + 46);

  doc.moveDown(2);
  doc.fontSize(9).fillColor("#5f6f65").text("Thank you for trusting Stories For You with your cherished memories.");

  return doc;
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
           COALESCE(pay.paid_payment_count, 0) AS paid_payment_count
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

  if (!order) {
    return null;
  }

  const [items] = await pool.query(
    `
    SELECT id, product_id, product_name, quantity, price, metadata
    FROM order_items
    WHERE order_id = ?
    ORDER BY id ASC
    `,
    [orderId]
  );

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

if (process.env.SKIP_ORDER_BOOTSTRAP === "true") {
  console.info("Skipping order table ensure for tests.");
} else {
  ensureOrderTables().catch((error) => console.error("Order tables ensure failed", error));
}

const sanitizeOrder = (row) => {
  const metadata = parseMaybeJson(row.notes) || {};
  const invoiceNumber = row.invoice_number || metadata.invoiceNumber || `INV-${row.order_number || row.id}`;
  const awbNumber = resolveAwbNumber(row, metadata);
  const paymentType = metadata.paymentType || metadata.payment_type || row.payment_type || null;
  const invoiceReady = Boolean(Number(row.paid_payment_count || row.invoice_ready || 0) > 0);

  return {
    id: row.id,
    user_id: row.user_id,
    userId: row.user_id,
    order_number: row.order_number,
    orderNumber: row.order_number,
    status: row.status,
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
               COALESCE(pay.paid_payment_count, 0) AS paid_payment_count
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

    res.json({
      ...sanitizeOrder(details.order),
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

      const createdOrder = await loadOrderWithRelations(orderId);
      res.status(201).json(sanitizeOrder(createdOrder.order));
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "Order number already exists" });
      }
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

      res.json(sanitizeOrder(updatedOrder.order));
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
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const orderId = Number(req.params.id);
      const { status, notes, adminId } = req.body;

      const [result] = await pool.query("UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [
        status,
        orderId,
      ]);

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
};
