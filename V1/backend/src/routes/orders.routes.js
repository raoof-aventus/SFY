const { Router } = require("express");
const { body, param, query } = require("express-validator");

const { pool } = require("../../config/db");
const validateRequest = require("../middleware/validateRequest");

const router = Router();

const ensureOrdersTable = async () => {
  const createTableSql = `
    CREATE TABLE IF NOT EXISTS orders (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id BIGINT UNSIGNED NOT NULL,
      order_number VARCHAR(64) NOT NULL UNIQUE,
      status ENUM('pending','processing','shipped','delivered','cancelled') NOT NULL DEFAULT 'pending',
      total_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
      currency VARCHAR(8) NOT NULL DEFAULT 'INR',
      items_json LONGTEXT NULL,
      shipping_address TEXT NULL,
      notes TEXT NULL,
      created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX orders_user_idx (user_id),
      CONSTRAINT orders_user_fk FOREIGN KEY (user_id) REFERENCES \`user\`(id)
        ON DELETE CASCADE
    )
  `;
  try {
    await pool.query(createTableSql);
  } catch (error) {
    console.error("Failed to ensure orders table", error);
  }
};

ensureOrdersTable();

router.get(
  "/",
  [
    query("userId").optional().isInt({ min: 1 }).withMessage("userId must be numeric"),
    query("limit").optional().isInt({ min: 1, max: 200 }),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { userId } = req.query;
      const limit = Number(req.query.limit || 50);
      const conditions = [];
      const params = [];
      if (userId) {
        conditions.push("user_id = ?");
        params.push(Number(userId));
      }
      const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
      const [rows] = await pool.query(
        `SELECT id,
                user_id AS userId,
                order_number AS orderNumber,
                status,
                total_amount AS totalAmount,
                currency,
                items_json AS itemsJson,
                shipping_address AS shippingAddress,
                notes,
                created_at AS createdAt,
                updated_at AS updatedAt
         FROM orders
         ${whereClause}
         ORDER BY created_at DESC
         LIMIT ?`,
        [...params, limit]
      );
      res.json(rows);
    } catch (error) {
      next(error);
    }
  }
);

router.get("/:id", [param("id").isInt().withMessage("id must be numeric")], validateRequest, async (req, res, next) => {
  try {
    const orderId = Number(req.params.id);
    const [rows] = await pool.query(
      `SELECT id,
              user_id AS userId,
              order_number AS orderNumber,
              status,
              total_amount AS totalAmount,
              currency,
              items_json AS itemsJson,
              shipping_address AS shippingAddress,
              notes,
              created_at AS createdAt,
              updated_at AS updatedAt
       FROM orders
       WHERE id = ?`,
      [orderId]
    );
    if (!rows.length) {
      return res.status(404).json({ message: "Order not found" });
    }
    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

router.post(
  "/",
  [
    body("userId").isInt({ min: 1 }).withMessage("userId is required"),
    body("orderNumber").trim().notEmpty().withMessage("orderNumber is required"),
    body("status")
      .optional()
      .isIn(["pending", "processing", "shipped", "delivered", "cancelled"])
      .withMessage("Invalid status"),
    body("totalAmount").optional().isFloat({ min: 0 }),
    body("currency").optional().isLength({ min: 3, max: 8 }),
    body("itemsJson").optional(),
    body("shippingAddress").optional(),
    body("notes").optional(),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const {
        userId,
        orderNumber,
        status = "pending",
        totalAmount = 0,
        currency = "INR",
        itemsJson = null,
        shippingAddress = null,
        notes = null,
      } = req.body;

      const [result] = await pool.query(
        `INSERT INTO orders (user_id, order_number, status, total_amount, currency, items_json, shipping_address, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [userId, orderNumber, status, totalAmount, currency, itemsJson, shippingAddress, notes]
      );

      const [rows] = await pool.query(
        `SELECT id,
                user_id AS userId,
                order_number AS orderNumber,
                status,
                total_amount AS totalAmount,
                currency,
                items_json AS itemsJson,
                shipping_address AS shippingAddress,
                notes,
                created_at AS createdAt,
                updated_at AS updatedAt
         FROM orders
         WHERE id = ?`,
        [result.insertId]
      );
      res.status(201).json(rows[0]);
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
    param("id").isInt().withMessage("id must be numeric"),
    body("status")
      .optional()
      .isIn(["pending", "processing", "shipped", "delivered", "cancelled"])
      .withMessage("Invalid status"),
    body("totalAmount").optional().isFloat({ min: 0 }),
    body("currency").optional().isLength({ min: 3, max: 8 }),
    body("itemsJson").optional(),
    body("shippingAddress").optional(),
    body("notes").optional(),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const orderId = Number(req.params.id);
      const {
        status = null,
        totalAmount = null,
        currency = null,
        itemsJson = null,
        shippingAddress = null,
        notes = null,
      } = req.body;

      const [result] = await pool.query(
        `UPDATE orders
         SET status = COALESCE(?, status),
             total_amount = COALESCE(?, total_amount),
             currency = COALESCE(?, currency),
             items_json = COALESCE(?, items_json),
             shipping_address = COALESCE(?, shipping_address),
             notes = COALESCE(?, notes)
         WHERE id = ?`,
        [status, totalAmount, currency, itemsJson, shippingAddress, notes, orderId]
      );

      if (!result.affectedRows) {
        return res.status(404).json({ message: "Order not found" });
      }

      const [rows] = await pool.query(
        `SELECT id,
                user_id AS userId,
                order_number AS orderNumber,
                status,
                total_amount AS totalAmount,
                currency,
                items_json AS itemsJson,
                shipping_address AS shippingAddress,
                notes,
                created_at AS createdAt,
                updated_at AS updatedAt
         FROM orders
         WHERE id = ?`,
        [orderId]
      );
      res.json(rows[0]);
    } catch (error) {
      next(error);
    }
  }
);

router.delete("/:id", [param("id").isInt().withMessage("id must be numeric")], validateRequest, async (req, res, next) => {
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
