const { Router } = require("express");
const { body, param, query } = require("express-validator");

const validateRequest = require("../middleware/validateRequest");
const { pool } = require("../../config/db");
const { ensureTable } = require("../utils/dbHelpers");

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

ensureOrderTables().catch((error) => console.error("Order tables ensure failed", error));

const sanitizeOrder = (row) => ({
  id: row.id,
  user_id: row.user_id,
  order_number: row.order_number,
  status: row.status,
  total: Number(row.total_amount),
  total_amount: Number(row.total_amount),
  currency: row.currency,
  items_json: row.items_json,
  shipping_address: row.shipping_address,
  notes: row.notes,
  created_at: row.created_at,
  updated_at: row.updated_at,
  users: {
    id: row.user_id,
    full_name: row.full_name,
    email: row.email_id,
  },
});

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
        SELECT o.*, u.name AS full_name, u.email_id
        FROM orders o
        LEFT JOIN \`user\` u ON u.id = o.user_id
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
    const [[order]] = await pool.query(
      `
      SELECT o.*, u.name AS full_name, u.email_id
      FROM orders o
      LEFT JOIN \`user\` u ON u.id = o.user_id
      WHERE o.id = ?
      `,
      [orderId]
    );

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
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

    res.json({
      ...sanitizeOrder(order),
      order_items: items,
    });
  } catch (error) {
    next(error);
  }
});

router.post(
  "/",
  [
    body("userId").isInt({ min: 1 }),
    body("orderNumber").notEmpty(),
    body("status").optional().isIn(["pending", "processing", "confirmed", "shipped", "delivered", "cancelled", "refunded"]),
    body("totalAmount").isFloat({ min: 0 }),
    body("items").optional().isArray(),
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
        shippingAddress = null,
        notes = null,
      } = req.body;

      const [result] = await pool.query(
        `
        INSERT INTO orders (user_id, order_number, status, total_amount, currency, shipping_address, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
        [userId, orderNumber, status, totalAmount, currency, shippingAddress, notes]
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

      const [[createdOrder]] = await pool.query(
        `
        SELECT o.*, u.name AS full_name, u.email_id
        FROM orders o
        LEFT JOIN \`user\` u ON u.id = o.user_id
        WHERE o.id = ?
        `,
        [orderId]
      );

      res.status(201).json(sanitizeOrder(createdOrder));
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
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const orderId = Number(req.params.id);
      const { status, totalAmount, shippingAddress, notes } = req.body;

      const [result] = await pool.query(
        `
        UPDATE orders
        SET status = COALESCE(?, status),
            total_amount = COALESCE(?, total_amount),
            shipping_address = COALESCE(?, shipping_address),
            notes = COALESCE(?, notes)
        WHERE id = ?
        `,
        [status ?? null, totalAmount ?? null, shippingAddress ?? null, notes ?? null, orderId]
      );

      if (!result.affectedRows) {
        return res.status(404).json({ message: "Order not found" });
      }

      const [[order]] = await pool.query(
        `
        SELECT o.*, u.name AS full_name, u.email_id
        FROM orders o
        LEFT JOIN \`user\` u ON u.id = o.user_id
        WHERE o.id = ?
        `,
        [orderId]
      );

      res.json(sanitizeOrder(order));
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
