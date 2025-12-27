const axios = require("axios");
const fs = require("fs");
const { Router } = require("express");
const { body, param } = require("express-validator");
const path = require("path");

const validateRequest = require("../middleware/validateRequest");
const requireAdminAuth = require("../middleware/requireAdminAuth");
const requireAdminScope = require("../middleware/requireAdminScope");
const requireSuperAdmin = require("../middleware/requireSuperAdmin");
const { pool, withTransaction } = require("../../config/db");
const {
  ensureAdminAccessReady,
  AdminAuthError,
  loginAdmin,
  logoutSessionByToken,
  listAdminUsers,
  listAdminRoles,
  listAdminPermissions,
  fetchAdminAccess,
  createAdminUser,
  removeAdminRole,
  updateAdminUser,
  deleteAdminUser,
  createAdminRole,
  updateAdminRole,
  deleteAdminRole,
  createPermission,
  updatePermission,
  deletePermission,
  restoreSuperAdminRole,
  restoreSuperAdminRoleByEmail,
  countSuperAdmins,
  isSuperAdminRole,
} = require("../services/adminAccess");
const { parseMaybeJson, buildInvoiceDetails } = require("../utils/orderInvoice");
const { sendOrderCancelledEmail } = require("../utils/orderNotifications");
const { generateBookLayoutPdf: generateStorybookPdf } = require("../utils/bookLayoutPdf");
const { generateBookLayoutPdf: generatePhotobookPdf } = require("../utils/bookLayoutPdf_");
const {
  saveOrderDocument,
  resolveOrderDocumentPath,
  buildDocumentRelativePath,
} = require("../utils/documentStorage");
const ordersRoutes = require("./orders.routes");
const { loadOrderWithRelations, sanitizeOrder } = ordersRoutes.__internals;

const escapeHtml = (value) => {
  if (value === null || value === undefined) {
    return "";
  }
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

const BOOK_PREVIEW_TEMPLATE_PATH = path.join(__dirname, "../../viewtemp/book-preview.html");
let cachedBookPreviewTemplate = null;

const loadBookPreviewTemplate = () => {
  if (cachedBookPreviewTemplate !== null) {
    return cachedBookPreviewTemplate;
  }
  try {
    cachedBookPreviewTemplate = fs.readFileSync(BOOK_PREVIEW_TEMPLATE_PATH, "utf-8");
  } catch (error) {
    console.error("Unable to load book preview template:", error);
    cachedBookPreviewTemplate = "";
  }
  return cachedBookPreviewTemplate;
};

const renderBookPreviewTemplate = (snapshot) => {
  const template = loadBookPreviewTemplate();
  if (!template) {
    return "";
  }
  const fontFamily = escapeHtml(snapshot.font || "serif");
  const backgroundColor = escapeHtml(snapshot.coverColor || "#ffffff");
  const title = escapeHtml(snapshot.customTitle?.trim() || "Storiesforu");
  const subtitle = snapshot.customSubtitle ? escapeHtml(snapshot.customSubtitle.trim()) : "";
  const message = escapeHtml(snapshot.storyDescription?.trim() || "Personalized message will appear here.");
  const images = Array.isArray(snapshot.photos) ? snapshot.photos : [];
  const sanitizedImages = images
    .map((photo) => escapeHtml(photo.remoteUrl || photo.url || ""))
    .filter(Boolean);

  const replacements = {
    font_family: fontFamily,
    background_color: backgroundColor,
    title,
    subtitle,
    message,
  };

  let rendered = template.replace(/{{#if ([\w_]+)}}([\s\S]*?){{\/if}}/g, (match, key, content) => {
    if (key === "subtitle" && subtitle) {
      return content;
    }
    return "";
  });

  const imageBlockMatch = rendered.match(/{{#each images}}([\s\S]*?){{\/each}}/);
  if (imageBlockMatch) {
    const blockContent = imageBlockMatch[1];
    const imageMarkup = sanitizedImages
      .map((src) => blockContent.replace(/{{this}}/g, src))
      .join("\n");
    rendered = rendered.replace(imageBlockMatch[0], imageMarkup);
  }

  Object.entries(replacements).forEach(([key, value]) => {
    rendered = rendered.replace(new RegExp(`{{${key}}}`, "g"), value);
  });

  return rendered;
};

const buildHtmlPreview = (snapshot) => {
  const templateHtml = renderBookPreviewTemplate(snapshot);
  if (templateHtml) {
    return templateHtml;
  }
  const fontFamily = escapeHtml(snapshot.font || "serif");
  const backgroundColor = escapeHtml(snapshot.coverColor || "#ffffff");
  const message = escapeHtml(snapshot.storyDescription || "Personalized message will appear here.");
  const title = escapeHtml(snapshot.customTitle || "Storiesforu");
  const subtitle = snapshot.customSubtitle ? escapeHtml(snapshot.customSubtitle) : "";
  const watermark = "Storiesforu";
  const images = Array.isArray(snapshot.photos) ? snapshot.photos : [];
  const coverTitleHtml = `<div class="page-title">${title}</div>`;
  const subtitleHtml = subtitle ? `<div class="page-subtitle">${subtitle}</div>` : "";

  const imagePages = images
    .map((photo) => {
      const src = escapeHtml(photo.remoteUrl || photo.url || "");
      if (!src) {
        return "";
      }
      return `
        <section class="book-page image-page">
          <div class="image-wrapper">
            <img src="${src}" alt="Story page image" />
          </div>
        </section>
      `;
    })
    .join("");

  return `
    <!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <title>Storiesforu Book Preview</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>
          :root {
            font-family: ${fontFamily}, serif;
          }
          body {
            margin: 0;
            padding: 2rem;
            background: #f7f7f7;
            color: #1a1a1a;
          }
          .book-wrapper {
            display: flex;
            flex-direction: column;
            gap: 1rem;
            align-items: center;
          }
          .book-page {
            width: 8in;
            height: 8in;
            background: #ffffff;
            position: relative;
            border: 1px solid #d5d5d5;
            box-shadow: 0 6px 18px rgba(0, 0, 0, 0.12);
            page-break-after: always;
            display: flex;
            justify-content: center;
            align-items: center;
            overflow: hidden;
          }
          .front-cover,
          .back-cover {
            background: ${backgroundColor};
            color: #fff;
            font-family: ${fontFamily}, serif;
            text-align: center;
            flex-direction: column;
            gap: 0.5rem;
          }
          .front-cover .book-page-content,
          .back-cover .book-page-content {
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
            align-items: center;
            justify-content: center;
          }
          .cover-watermark {
            position: absolute;
            bottom: 1rem;
            width: 100%;
            text-align: center;
            letter-spacing: 0.2em;
            font-size: 18px;
            opacity: 0.85;
          }
          .empty-page {
            background: ${backgroundColor};
          }
          .message-page {
            font-size: 28px;
            font-family: ${fontFamily}, serif;
            text-align: center;
            padding: 1rem;
            box-sizing: border-box;
          }
          .message-page .content {
            width: 100%;
            text-align: center;
          }
          .image-page .image-wrapper {
            width: 100%;
            height: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 1rem;
            box-sizing: border-box;
          }
          .image-page img {
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
          }
          .book-page .bottom-watermark {
            position: absolute;
            bottom: 0.5rem;
            width: 100%;
            text-align: center;
            letter-spacing: 0.2em;
            font-size: 16px;
          }
          @media print {
            body {
              background: #fff;
            }
          }
        </style>
      </head>
      <body>
        <div class="book-wrapper">
          <section class="book-page front-cover">
            <div class="book-page-content">
              ${coverTitleHtml}
              ${subtitleHtml}
            </div>
            <div class="cover-watermark">${watermark}</div>
          </section>
          <section class="book-page empty-page"></section>
          <section class="book-page message-page">
            <div class="content">${message}</div>
          </section>
          ${imagePages}
          <section class="book-page back-cover">
            <div class="cover-watermark">${watermark}</div>
          </section>
        </div>
      </body>
    </html>
  `;
};

const SUPERADMIN_RECOVERY_TOKEN = process.env.SUPERADMIN_RECOVERY_TOKEN;
const SUPERADMIN_RECOVERY_EMAIL = process.env.SUPERADMIN_RECOVERY_EMAIL;

const router = Router();

ensureAdminAccessReady().catch((error) => console.error("Admin tables ensure failed", error));

router.post(
  "/auth/login",
  [body("email").trim().isEmail(), body("password").isLength({ min: 6 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const session = await loginAdmin(req.body.email, req.body.password, {
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"] || "unknown",
      });
      res.json(session);
    } catch (error) {
      if (error instanceof AdminAuthError) {
        return res.status(error.status).json({ message: error.message });
      }
      next(error);
    }
  }
);

router.post("/auth/logout", requireAdminAuth, async (req, res, next) => {
  try {
    await logoutSessionByToken(req.adminSession.token);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

router.get("/auth/session", requireAdminAuth, (req, res) => {
  res.json(req.adminSession);
});

router.get("/auth/access", requireAdminAuth, async (req, res, next) => {
  try {
    const access = await fetchAdminAccess(req.adminSession.admin.id);
    res.json(access);
  } catch (error) {
    next(error);
  }
});

router.use(requireAdminAuth);

router.get("/users", async (_req, res, next) => {
  try {
    const users = await listAdminUsers();
    res.json(users);
  } catch (error) {
    next(error);
  }
});

router.get("/roles", async (_req, res, next) => {
  try {
    const roles = await listAdminRoles();
    res.json(roles);
  } catch (error) {
    next(error);
  }
});

router.post(
  "/roles",
  requireSuperAdmin,
  [body("name").trim().notEmpty(), body("description").optional().trim()],
  validateRequest,
  async (req, res, next) => {
    try {
      const { name, description } = req.body;
      const role = await createAdminRole({ name, description });
      res.status(201).json(role);
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/roles/:id",
  requireSuperAdmin,
  [param("id").isInt({ min: 1 }), body("name").trim().notEmpty(), body("description").optional().trim()],
  validateRequest,
  async (req, res, next) => {
    try {
      const roleId = Number(req.params.id);
      const { name, description } = req.body;
      const role = await updateAdminRole(roleId, { name, description });
      res.json(role);
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/roles/:id",
  requireSuperAdmin,
  [param("id").isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const roleId = Number(req.params.id);
      await deleteAdminRole(roleId);
      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  }
);

router.get("/permissions", async (_req, res, next) => {
  try {
    const permissions = await listAdminPermissions();
    res.json(permissions);
  } catch (error) {
    next(error);
  }
});

router.post(
  "/permissions",
  requireSuperAdmin,
  [
    body("name").trim().notEmpty(),
    body("resource").trim().notEmpty(),
    body("action").trim().notEmpty(),
    body("description").optional().trim(),
    body("metadata").optional().isObject(),
    body("metadata.path").optional().trim(),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { name, resource, action, description, metadata } = req.body;
      const permission = await createPermission({ name, resource, action, description, metadata });
      res.status(201).json(permission);
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/permissions/:id",
  requireSuperAdmin,
  [
    param("id").isInt({ min: 1 }),
    body("name").trim().notEmpty(),
    body("resource").trim().notEmpty(),
    body("action").trim().notEmpty(),
    body("description").optional().trim(),
    body("metadata").optional().isObject(),
    body("metadata.path").optional().trim(),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const permissionId = Number(req.params.id);
      const { name, resource, action, description, metadata } = req.body;
      const permission = await updatePermission(permissionId, { name, resource, action, description, metadata });
      res.json(permission);
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/permissions/:id",
  requireSuperAdmin,
  [param("id").isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const permissionId = Number(req.params.id);
      await deletePermission(permissionId);
      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/roles/superadmin/restore",
  requireAdminAuth,
  [body("adminUserId").optional().isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const targetUserId = req.body.adminUserId ? Number(req.body.adminUserId) : req.adminSession.admin.id;
      await restoreSuperAdminRole(targetUserId);
      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/roles/superadmin/override",
  [
    body("email").optional().trim().isEmail(),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      if (!SUPERADMIN_RECOVERY_TOKEN) {
        return res.status(403).json({ message: "Superadmin recovery endpoint is disabled" });
      }

      const token = (req.header("x-superadmin-recovery") || "").trim();
      if (token !== SUPERADMIN_RECOVERY_TOKEN) {
        return res.status(403).json({ message: "Invalid recovery token" });
      }

      const email = req.body.email?.trim() || SUPERADMIN_RECOVERY_EMAIL;
      if (!email) {
        return res.status(400).json({ message: "Recovery email not configured" });
      }

      await restoreSuperAdminRoleByEmail(email);
      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/users",
  requireSuperAdmin,
  [
    body("fullName").trim().notEmpty(),
    body("email").trim().isEmail(),
    body("password").isLength({ min: 8 }),
    body("roleIds").optional().isArray(),
    body("roleIds.*").isInt({ min: 1 }),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { fullName, email, password, roleIds = [] } = req.body;
      const adminUserId = await createAdminUser({ fullName, email, password, roleIds });
      res.status(201).json({ id: adminUserId, success: true });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/users/:id",
  requireSuperAdmin,
  [
    param("id").isInt({ min: 1 }),
    body("fullName").trim().notEmpty(),
    body("email").trim().isEmail(),
    body("password").optional().isLength({ min: 8 }),
    body("isActive").optional().isBoolean().toBoolean(),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const userId = Number(req.params.id);
      const { fullName, email, password, isActive } = req.body;
      const user = await updateAdminUser(userId, { fullName, email, password, isActive });
      res.json(user);
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/users/:id",
  requireSuperAdmin,
  [param("id").isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const userId = Number(req.params.id);
      await deleteAdminUser(userId);
      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/users/:id/roles",
  requireSuperAdmin,
  [param("id").isInt({ min: 1 }), body("roleId").isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const adminUserId = Number(req.params.id);
      const { roleId } = req.body;

      await pool.query(
        `
        INSERT INTO admin_user_roles (admin_user_id, role_id)
        VALUES (?, ?)
        ON DUPLICATE KEY UPDATE created_at = created_at
        `,
        [adminUserId, roleId]
      );

      res.status(201).json({ success: true });
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/users/:id/roles/:roleId",
  [param("id").isInt({ min: 1 }), param("roleId").isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const adminUserId = Number(req.params.id);
      const roleId = Number(req.params.roleId);

      await removeAdminRole(adminUserId, roleId);
      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/orders/:orderId/cancel",
  requireAdminScope("orders:write"),
  [
    param("orderId").isInt({ min: 1 }),
    body("reason").trim().notEmpty(),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const orderId = Number(req.params.orderId);
      const reason = req.body.reason.trim();
      const adminName = req.adminSession.admin.name || String(req.adminSession.admin.id);
      let cancellationReference = null;
      await withTransaction(async (connection) => {
        const [[orderRow]] = await connection.query(
          `
          SELECT o.*, u.name AS full_name, u.email_id, u.mobile_no
          FROM orders o
          LEFT JOIN \`user\` u ON u.id = o.user_id
          WHERE o.id = ?
          FOR UPDATE
          `,
          [orderId]
        );
        if (!orderRow) {
          const error = new Error("Order not found");
          error.status = 404;
          throw error;
        }
        if (["shipped", "delivered"].includes(orderRow.status)) {
          const error = new Error("Order already shipped or delivered");
          error.status = 409;
          throw error;
        }
        if (orderRow.status === "cancelled") {
          const error = new Error("Order already cancelled");
          error.status = 409;
          throw error;
        }

        const metadata = parseMaybeJson(orderRow.notes) || {};
        const refundMetadata = metadata.refund || {};
        const paymentMethodValue =
          (metadata.paymentMethod || metadata.payment_method || metadata.method || "").toUpperCase();
        const cancellationMeta = {
          reason,
          cancelledAt: new Date().toISOString(),
          cancelledBy: adminName,
        };
        metadata.cancellation = cancellationMeta;
        let refundAmount = Number(orderRow.refund_amount || refundMetadata.amount || 0);
        let refundStatus = refundMetadata.status || orderRow.refund_status || null;
        let refundReference = refundMetadata.reference || null;
        let refundMethod =
          refundMetadata.method ||
          metadata.paymentMethod ||
          metadata.payment_method ||
          metadata.method ||
          null;
        const refundExpected = "3-7 working days";
        const amountToRefund = Number(orderRow.total_amount || 0);
        const [paymentRows] = await connection.query(
          "SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC LIMIT 1",
          [orderId]
        );
        const paymentRow = paymentRows[0];
        const buildRefundReference = (candidate) => {
          if (candidate) {
            return candidate;
          }
          if (paymentRow?.transaction_id) {
            return `manual-${paymentRow.transaction_id}-${Date.now()}`;
          }
          return `manual-${Date.now()}`;
        };
        const prefersRefund = paymentRow && paymentRow.method && paymentRow.method.toUpperCase() !== "COD";
        if (prefersRefund && orderRow.total_amount && paymentRow && paymentRow.transaction_id) {
          const keyId = process.env.RAZORPAY_KEY_ID;
          const keySecret = process.env.RAZORPAY_KEY_SECRET;
          if (!keyId || !keySecret) {
            console.warn("Refund provider not configured; flagging refund for manual processing.");
            refundStatus = "REFUND_PENDING";
            refundMethod = refundMethod || paymentRow.method || "ONLINE";
            refundMetadata.expected = `Manual refund required (${refundExpected})`;
            refundMetadata.reason = "Refund credentials missing";
          } else {
            const refundPayload = {
              amount: Math.max(1, Math.round(amountToRefund * 100)),
            };
            try {
              const refundResponse = await axios.post(
                `https://api.razorpay.com/v1/payments/${paymentRow.transaction_id}/refund`,
                refundPayload,
                {
                  auth: { username: keyId, password: keySecret },
                  headers: { "Content-Type": "application/json" },
                }
              );
              const refundData = refundResponse.data || {};
              refundReference = refundData.id || refundReference;
              refundAmount = Number(refundData.amount ?? refundPayload.amount) / 100;
              refundStatus = "INITIATED";
              refundMethod = refundMethod || paymentRow.method || "ONLINE";
              refundMetadata.currency = refundData.currency || orderRow.currency;
            } catch (refundError) {
              console.error("Automatic refund failed", refundError);
              refundStatus = "REFUND_FAILED";
              refundMethod = refundMethod || paymentRow.method || "ONLINE";
              refundMetadata.reason = refundError instanceof Error ? refundError.message : "Refund request failed";
            }
          }
          refundReference = buildRefundReference(refundReference);
          refundMetadata.reference = refundReference;
          refundMetadata.amount = refundAmount;
          refundMetadata.status = refundStatus;
          refundMetadata.method = refundMethod;
          refundMetadata.expected = refundStatus === "INITIATED" ? refundExpected : "Manual review required";
          await connection.query(
            `
            INSERT INTO refunds (payment_id, refund_reference, amount, status, processed_by)
            VALUES (?, ?, ?, 'processing', ?)
            `,
            [paymentRow.id, refundReference, refundAmount, req.adminSession.admin.email || adminName]
          );
          await connection.query("UPDATE payments SET status = 'refunded' WHERE id = ?", [paymentRow.id]);
        } else if (!prefersRefund) {
        } else if (!prefersRefund) {
          refundAmount = 0;
          refundStatus = "NOT_APPLICABLE";
          refundMethod = refundMethod || paymentRow?.method || "COD";
          refundMetadata.amount = refundAmount;
          refundMetadata.status = refundStatus;
          refundMetadata.method = refundMethod;
          refundMetadata.expected = "Not applicable";
        } else {
          refundAmount = 0;
          refundStatus = "FAILED";
          refundMethod = refundMethod || paymentRow?.method || "ONLINE";
          refundMetadata.amount = refundAmount;
          refundMetadata.status = refundStatus;
          refundMetadata.method = refundMethod;
          refundMetadata.expected = "Unable to initiate refund automatically";
        }

        metadata.refund = refundMetadata;
        const updatedNotes = JSON.stringify(metadata);

        await connection.query(
          `
          UPDATE orders
          SET status = 'cancelled',
              cancellation_reason = ?,
              cancelled_at = CURRENT_TIMESTAMP,
              refund_amount = ?,
              refund_status = ?,
              notes = ?
          WHERE id = ?
          `,
          [reason, refundAmount, refundStatus, updatedNotes, orderId]
        );

        await connection.query(
          `
          INSERT INTO order_status_history (order_id, status, notes, changed_by)
          VALUES (?, 'cancelled', ?, ?)
          `,
          [orderId, reason, req.adminSession.admin.email || adminName]
        );
        cancellationReference = reason;
      });
      const details = await loadOrderWithRelations(orderId);
      if (!details) {
        return res.status(404).json({ message: "Order not found after cancellation" });
      }
      const sanitized = sanitizeOrder(details.order);
      const invoiceData = buildInvoiceDetails(details);
      const customerEmail = details.order.email_id || details.order.users?.email;
      const customerName = details.order.full_name || details.order.users?.full_name || "";
      await sendOrderCancelledEmail({
        to: customerEmail,
        customerName,
        orderNumber: details.order.order_number || String(details.order.id),
        cancellationReason: cancellationReference || reason,
        items: details.items,
        totals: invoiceData.totals,
        currency: invoiceData.currency,
        refundAmount: sanitized.refundAmount ?? 0,
        refundStatus: sanitized.refundStatus ?? "NOT_APPLICABLE",
        paymentMethod: sanitized.refundMethod ?? "N/A",
        refundExpected: sanitized.refundExpected || "3-7 working days",
      });
      res.json({ success: true, order: sanitized });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/orders/:orderId/docx",
  requireAdminScope("orders:read"),
  [param("orderId").isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const orderId = Number(req.params.orderId);
      const details = await loadOrderWithRelations(orderId);
      if (!details) {
        return res.status(404).json({ message: "Order not found" });
      }
      const storedNotes = parseMaybeJson(details.order.notes) || {};
      const docMeta = storedNotes.documents || {};
      if (!docMeta.docx) {
        return res.status(404).json({ message: "DOCX is pending for this order" });
      }
      const docxPath = resolveOrderDocumentPath(orderId, "book.docx");
      await fs.promises.access(docxPath, fs.constants.R_OK);
      const safeName = `Storybook-${(details.order.order_number || orderId)
        .replace(/[^a-zA-Z0-9_-]/g, "_")}.docx`;
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
      res.setHeader("Content-Disposition", `attachment; filename="${safeName}"`);
      const stream = fs.createReadStream(docxPath);
      stream.on("error", next);
      stream.pipe(res);
    } catch (error) {
      if (error.code === "ENOENT") {
        return res.status(404).json({ message: "DOCX file not found" });
      }
      next(error);
    }
  }
);

router.post(
  "/orders/:orderId/docx/print",
  requireAdminScope("orders:write"),
  [param("orderId").isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const orderId = Number(req.params.orderId);
      const details = await loadOrderWithRelations(orderId);
      if (!details) {
        return res.status(404).json({ message: "Order not found" });
      }

      const storedNotes = parseMaybeJson(details.order.notes) || {};
      const docMeta = storedNotes.documents || {};
      if (!docMeta.docx) {
        return res.status(404).json({ message: "DOCX is not available for this order" });
      }

      // Try to get snapshot from notes first, then from items_json
      let snapshotCandidate = storedNotes.snapshot || null;
      let photosFromItemsJson = null;
      
      // Parse items_json to get the proper data structure
      const parsedItems = parseMaybeJson(details.order.items_json);
      
      // If no snapshot in notes, check items_json
      if (!snapshotCandidate) {
        if (parsedItems) {
          // Check if it's a direct storybook snapshot (has recipientType)
          if (parsedItems.recipientType) {
            snapshotCandidate = parsedItems;
          }
          // Check if it's a photobook format (has cartItems/builderState)
          else if (parsedItems.cartItems || parsedItems.builderState) {
            console.warn(`Order ${orderId} has photobook format in items_json, cannot generate storybook PDF`);
            return res.status(400).json({ 
              message: "This order contains photobook data, not storybook data. Cannot generate print PDF." 
            });
          }
        }
      }
      
      // If snapshot exists in notes but items_json has proper photo array, use items_json photos
      if (snapshotCandidate && parsedItems && Array.isArray(parsedItems.photos)) {
        const firstPhoto = parsedItems.photos[0];
        if (firstPhoto && typeof firstPhoto === 'object' && (firstPhoto.url || firstPhoto.remoteUrl)) {
          photosFromItemsJson = parsedItems.photos;
          console.log(`Order ${orderId}: Using photos from items_json (${photosFromItemsJson.length} photos)`);
        }
      }
      
      console.log("Snapshot candidate for order:", orderId, {
        hasSnapshot: !!snapshotCandidate,
        snapshotKeys: snapshotCandidate ? Object.keys(snapshotCandidate).slice(0, 10) : [],
        hasRecipientType: snapshotCandidate?.recipientType !== undefined,
        hasPhotos: Array.isArray(snapshotCandidate?.photos),
        photosCount: Array.isArray(snapshotCandidate?.photos) ? snapshotCandidate.photos.length : 0,
        hasPhotosFromItemsJson: !!photosFromItemsJson
      });
      
      const normalizedSnapshot =
        typeof snapshotCandidate === "string" ? parseMaybeJson(snapshotCandidate) : snapshotCandidate;
      
      if (!normalizedSnapshot || typeof normalizedSnapshot !== "object") {
        return res.status(404).json({ message: "Snapshot data unavailable" });
      }

      console.log(`Order ${orderId}: Normalized snapshot keys:`, Object.keys(normalizedSnapshot).slice(0, 10));
      
      // Determine order type: photobook/album or storybook
      const isPhotobookOrder = !!(normalizedSnapshot.cartItems || normalizedSnapshot.builderState);
      const isStorybookOrder = !!normalizedSnapshot.recipientType;
      
      console.log(`Order ${orderId}: Detected type - Photobook: ${isPhotobookOrder}, Storybook: ${isStorybookOrder}`);
      
      let pdfBuffer;
      
      if (isPhotobookOrder) {
        // Generate photobook/album PDF using bookLayoutPdf_
        console.log(`Order ${orderId}: Generating photobook PDF`);
        pdfBuffer = await generatePhotobookPdf(normalizedSnapshot);
      } else if (isStorybookOrder) {
        // Generate storybook PDF using bookLayoutPdf
        // Fix photos array if it's malformed (contains [null] arrays instead of photo objects)
        if (photosFromItemsJson) {
          normalizedSnapshot.photos = photosFromItemsJson;
        } else if (Array.isArray(normalizedSnapshot.photos)) {
          // Check if photos are malformed (arrays of [null])
          const firstPhoto = normalizedSnapshot.photos[0];
          if (Array.isArray(firstPhoto) || !firstPhoto || (!firstPhoto.url && !firstPhoto.remoteUrl)) {
            console.warn(`Order ${orderId}: Photos array is malformed, attempting to fix...`);
            // Try to get photos from coverPhoto or metadata
            const validPhotos = [];
            if (normalizedSnapshot.coverPhoto && (normalizedSnapshot.coverPhoto.url || normalizedSnapshot.coverPhoto.remoteUrl)) {
              validPhotos.push(normalizedSnapshot.coverPhoto);
            }
            if (validPhotos.length === 0) {
              console.error(`Order ${orderId}: No valid photos found`);
              return res.status(400).json({ 
                message: "Snapshot photos data is malformed or missing. Cannot generate print PDF." 
              });
            }
            normalizedSnapshot.photos = validPhotos;
          }
        }
        
        // Final validation for storybook
        if (!Array.isArray(normalizedSnapshot.photos) || normalizedSnapshot.photos.length === 0) {
          return res.status(400).json({ 
            message: "Snapshot must contain at least one photo to generate print PDF." 
          });
        }
        
        console.log(`Order ${orderId}: Generating storybook PDF with ${normalizedSnapshot.photos.length} photos`);
        pdfBuffer = await generateStorybookPdf(normalizedSnapshot);
      } else {
        // Unknown format
        console.error(`Order ${orderId}: Unknown order format`);
        return res.status(400).json({ 
          message: "Unable to determine order type. Missing both photobook and storybook required fields.",
          availableKeys: Object.keys(normalizedSnapshot).slice(0, 10)
        });
      }
      await saveOrderDocument(orderId, "print.pdf", pdfBuffer);

      const pdfRelative = buildDocumentRelativePath(orderId, "print.pdf");
      const updatedNotes = {
        ...storedNotes,
        documents: {
          ...docMeta,
          pdf: pdfRelative,
        },
      };
      await pool.query("UPDATE orders SET notes = ? WHERE id = ?", [JSON.stringify(updatedNotes), orderId]);
      res.json({ success: true, pdfPath: pdfRelative });
    } catch (error) {
      console.error(`Error generating print PDF for order ${req.params.orderId}:`, error);
      next(error);
    }
  }
);

router.get(
  "/orders/:orderId/print",
  requireAdminScope("orders:read"),
  [param("orderId").isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const orderId = Number(req.params.orderId);
      const details = await loadOrderWithRelations(orderId);
      if (!details) {
        return res.status(404).json({ message: "Order not found" });
      }
      const storedNotes = parseMaybeJson(details.order.notes) || {};
      const docMeta = storedNotes.documents || {};
      if (!docMeta.pdf) {
        return res.status(404).json({ message: "Print-ready PDF is not generated yet" });
      }
      const pdfPath = resolveOrderDocumentPath(orderId, "print.pdf");
      await fs.promises.access(pdfPath, fs.constants.R_OK);
      const safeName = `Storybook-${(details.order.order_number || orderId)
        .replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`;
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `inline; filename="${safeName}"`);
      const stream = fs.createReadStream(pdfPath);
      stream.on("error", next);
      stream.pipe(res);
    } catch (error) {
      if (error.code === "ENOENT") {
        return res.status(404).json({ message: "Print PDF file not found" });
      }
      next(error);
    }
  }
);

router.get(
  "/orders/:orderId/html-preview",
  requireAdminScope("orders:read"),
  [param("orderId").isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const orderId = Number(req.params.orderId);
      const details = await loadOrderWithRelations(orderId);
      if (!details) {
        return res.status(404).send("Order not found");
      }
      const storedNotes = parseMaybeJson(details.order.notes) || {};
      const snapshotCandidate = storedNotes.snapshot || parseMaybeJson(details.order.items_json) || null;
      const normalizedSnapshot =
        typeof snapshotCandidate === "string" ? parseMaybeJson(snapshotCandidate) : snapshotCandidate;
      if (!normalizedSnapshot || typeof normalizedSnapshot !== "object") {
        return res.status(404).send("Snapshot data unavailable");
      }
      const html = buildHtmlPreview(normalizedSnapshot);
      res.setHeader("Content-Type", "text/html");
      res.send(html);
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
