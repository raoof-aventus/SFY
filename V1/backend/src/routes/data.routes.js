const { Router } = require("express");
const { param, query } = require("express-validator");

const { pool } = require("../../config/db");
const validateRequest = require("../middleware/validateRequest");
const requireAdminScope = require("../middleware/requireAdminScope");
const { ensureIndex } = require("../utils/dbHelpers");
const { markIdleUsersInactive } = require("../services/userState");

const router = Router();
const ORDER_STATUSES = [
  "pending",
  "processing",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];
const SUCCESSFUL_PAYMENT_STATUSES = ["completed", "paid", "captured"];
const SUCCESSFUL_PAYMENT_STATUS_FILTER = SUCCESSFUL_PAYMENT_STATUSES.map((status) => `'${status}'`).join(", ");

async function ensureDataIndexes() {
  await Promise.all([
    ensureIndex("user", "idx_user_created", "`created_at`"),
    ensureIndex("user_admin_state", "idx_user_admin_status_updated", "`status`, `updated_at`"),
    ensureIndex("orders", "idx_orders_status_created", "`status`, `created_at`"),
    ensureIndex("orders", "idx_orders_user", "`user_id`"),
    ensureIndex("user_activity_logs", "idx_user_activity_user_created", "`user_id`, `created_at`"),
  ]);
}

if (!process.env.SKIP_DATA_BOOTSTRAP) {
  ensureDataIndexes().catch((error) => console.error("Data routes bootstrap failed", error));
}

function coerceLimit(value, fallback = 25, max = 200) {
  const parsed = Number(value);
  if (Number.isFinite(parsed)) {
    return Math.max(1, Math.min(parsed, max));
  }
  return fallback;
}

function parseMetadata(value) {
  if (!value) return null;
  if (typeof value === "object") return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function mapPublicUser(row) {
  return {
    id: row.id,
    displayName: row.display_name || row.name || "",
    city: row.city || "",
    joinedAt: row.created_at,
  };
}

router.get(
  "/users",
  [
    query("limit").optional().isInt({ min: 1, max: 200 }),
    query("search").optional().isLength({ min: 2 }),
    query("city").optional().isLength({ min: 2 }),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      await markIdleUsersInactive();
      const limit = coerceLimit(req.query.limit, 25, 200);
      const search = (req.query.search || "").trim();
      const city = (req.query.city || "").trim();

      const conditions = ["COALESCE(state.status, 'active') = 'active'"];
      const params = [];

      if (search) {
        conditions.push("(u.name LIKE ? OR u.city LIKE ?)");
        params.push(`%${search}%`, `%${search}%`);
      }

      if (city) {
        conditions.push("u.city = ?");
        params.push(city);
      }

      const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
      const [rows] = await pool.query(
        `
        SELECT u.id,
               u.name AS display_name,
               u.city,
               u.created_at
        FROM \`user\` u
        LEFT JOIN user_admin_state state ON state.user_id = u.id
        ${whereClause}
        ORDER BY u.created_at DESC
        LIMIT ?
        `,
        [...params, limit]
      );

      res.json(rows.map(mapPublicUser));
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/admin/users",
  [
    requireAdminScope("data:read"),
    query("status").optional().isIn(["active", "inactive", "blocked"]),
    query("search").optional().isLength({ min: 2 }),
    query("limit").optional().isInt({ min: 1, max: 200 }),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      await markIdleUsersInactive();
      const limit = coerceLimit(req.query.limit, 100, 200);
      const { status } = req.query;
      const search = (req.query.search || "").trim();

      const conditions = [];
      const params = [];

      if (status) {
        conditions.push("COALESCE(state.status, 'active') = ?");
        params.push(status);
      }

      if (search) {
        conditions.push("(u.name LIKE ? OR u.email_id LIKE ?)");
        params.push(`%${search}%`, `%${search}%`);
      }

      const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
      const [rows] = await pool.query(
        `
        SELECT u.id,
               u.name AS full_name,
               u.email_id AS email,
               u.mobile_no,
               COALESCE(state.location_city, u.city) AS location_city,
               COALESCE(state.location_state, '') AS location_state,
               COALESCE(state.status, 'active') AS status,
               COALESCE(state.is_online, 0) AS is_online,
               COALESCE(state.device_type, 'web') AS device_type,
               state.last_seen_at,
               u.created_at
        FROM \`user\` u
        LEFT JOIN user_admin_state state ON state.user_id = u.id
        ${whereClause}
        ORDER BY u.created_at DESC
        LIMIT ?
        `,
        [...params, limit]
      );

      res.json(rows);
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/admin/orders",
  [
    requireAdminScope("data:orders"),
    query("status")
      .optional()
      .custom((value) => {
        const statuses = Array.isArray(value) ? value : value ? [value] : [];
        for (const status of statuses) {
          if (typeof status !== "string" || !ORDER_STATUSES.includes(status)) {
            throw new Error(`Invalid order status: ${status}`);
          }
        }
        return true;
      }),
    query("search").optional().isLength({ min: 2 }),
    query("limit").optional().isInt({ min: 1, max: 200 }),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const limit = coerceLimit(req.query.limit, 100, 200);
      const statusParam = req.query.status;
      const search = (req.query.search || "").trim();

      const requestedStatuses = Array.isArray(statusParam)
        ? statusParam
        : statusParam
        ? [statusParam]
        : [];
      const filteredStatuses = requestedStatuses
        .map((value) => (typeof value === "string" ? value.trim() : ""))
        .filter((value) => value && ORDER_STATUSES.includes(value));

      const conditions = [];
      const params = [];

      if (filteredStatuses.length) {
        const placeholders = filteredStatuses.map(() => "?").join(", ");
        conditions.push(`o.status IN (${placeholders})`);
        params.push(...filteredStatuses);
      }

      if (search) {
        conditions.push("(o.order_number LIKE ? OR u.email_id LIKE ?)");
        params.push(`%${search}%`, `%${search}%`);
      }

      const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
      const [rows] = await pool.query(
        `
        SELECT o.id,
               o.order_number,
               o.status,
               COALESCE(UPPER(o.status), 'PENDING') AS orderStatus,
               o.total_amount,
               o.currency,
               o.created_at,
               u.name AS customer_name,
               u.email_id AS customer_email,
               COALESCE(UPPER(pay.latest_payment_status), 'PENDING') AS paymentStatus,
               IF(COALESCE(pay.has_successful_payment, 0) > 0, TRUE, FALSE) AS hasSuccessfulPayment
        FROM orders o
        LEFT JOIN \`user\` u ON u.id = o.user_id
        LEFT JOIN (
          SELECT order_id,
                 SUBSTRING_INDEX(GROUP_CONCAT(status ORDER BY created_at DESC SEPARATOR ','), ',', 1) AS latest_payment_status,
                 MAX(CASE WHEN LOWER(status) IN (${SUCCESSFUL_PAYMENT_STATUS_FILTER}) THEN 1 ELSE 0 END) AS has_successful_payment
          FROM payments
          GROUP BY order_id
        ) pay ON pay.order_id = o.id
        ${whereClause}
        ORDER BY o.created_at DESC
        LIMIT ?
        `,
        [...params, limit]
      );

      res.json(rows);
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/admin/users/:id/activity",
  [
    requireAdminScope("data:activity"),
    param("id").isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 200 }),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const userId = Number(req.params.id);
      const limit = coerceLimit(req.query.limit, 50, 200);

      const [rows] = await pool.query(
        `
        SELECT id, activity, metadata, created_at
        FROM user_activity_logs
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT ?
        `,
        [userId, limit]
      );

      const transformed = rows.map((row) => ({
        id: row.id,
        activity: row.activity,
        metadata: parseMetadata(row.metadata),
        createdAt: row.created_at,
      }));

      res.json(transformed);
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
module.exports.ensureDataIndexes = ensureDataIndexes;
module.exports.__internals = {
  coerceLimit,
  mapPublicUser,
  parseMetadata,
};
