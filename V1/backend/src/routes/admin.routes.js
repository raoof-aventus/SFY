const axios = require("axios");
const { Router } = require("express");
const { body, param } = require("express-validator");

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
const { generateBookLayoutPdf } = require("../utils/bookLayoutPdf");
const ordersRoutes = require("./orders.routes");
const { loadOrderWithRelations, sanitizeOrder } = ordersRoutes.__internals;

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
  "/orders/:orderId/layout",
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
      const snapshot =
        storedNotes.snapshot ||
        parseMaybeJson(details.order.items_json) ||
        null;
      if (!snapshot) {
        return res.status(404).json({ message: "Layout preview is not available" });
      }

      let pdfBuffer;
      try {
        pdfBuffer = await generateBookLayoutPdf(snapshot);
      } catch (generationError) {
        console.error("Failed to generate layout PDF", generationError);
        return res.status(500).json({ message: "Unable to render layout preview" });
      }

      const resolvedOrderNumber = details.order.order_number || String(details.order.id);
      const safeFileName = `StorybookLayout-${String(resolvedOrderNumber).replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`;
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `inline; filename="${safeFileName}"`);
      res.send(pdfBuffer);
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
