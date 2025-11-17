const { Router } = require("express");
const { body, param, query } = require("express-validator");
const axios = require("axios");

const validateRequest = require("../middleware/validateRequest");
const { pool } = require("../../config/db");
const { ensureTable } = require("../utils/dbHelpers");

const router = Router();

async function ensurePaymentTables() {
  await ensureTable(`
    CREATE TABLE IF NOT EXISTS payments (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      order_id BIGINT UNSIGNED NOT NULL,
      transaction_id VARCHAR(128) NOT NULL UNIQUE,
      amount DECIMAL(12,2) NOT NULL,
      currency VARCHAR(8) NOT NULL DEFAULT 'INR',
      method VARCHAR(64) NULL,
      status ENUM('pending','completed','failed','refunded') NOT NULL DEFAULT 'pending',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT payments_order_fk FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      INDEX payments_status_idx (status)
    )
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS refunds (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      payment_id BIGINT UNSIGNED NOT NULL,
      refund_reference VARCHAR(128) NOT NULL,
      amount DECIMAL(12,2) NOT NULL,
      status ENUM('pending','processing','completed','rejected') NOT NULL DEFAULT 'pending',
      processed_by VARCHAR(64) NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT refunds_payment_fk FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE,
      INDEX refunds_status_idx (status)
    )
  `);
}

ensurePaymentTables().catch((error) => console.error("Payment tables ensure failed", error));

router.get(
  "/",
  [query("status").optional().isString()],
  validateRequest,
  async (req, res, next) => {
    try {
      const { status } = req.query;
      const conditions = [];
      const params = [];
      if (status) {
        conditions.push("p.status = ?");
        params.push(status);
      }
      const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
      const [rows] = await pool.query(
        `
        SELECT p.*, o.order_number, u.name AS full_name
        FROM payments p
        INNER JOIN orders o ON o.id = p.order_id
        LEFT JOIN \`user\` u ON u.id = o.user_id
        ${whereClause}
        ORDER BY p.created_at DESC
        LIMIT 200
        `,
        params
      );

      res.json(
        rows.map((row) => ({
          ...row,
          orders: {
            order_number: row.order_number,
            users: { full_name: row.full_name },
          },
        }))
      );
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/refunds",
  [query("status").optional().isString()],
  validateRequest,
  async (req, res, next) => {
    try {
      const { status } = req.query;
      const conditions = [];
      const params = [];
      if (status) {
        conditions.push("r.status = ?");
        params.push(status);
      }
      const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
      const [rows] = await pool.query(
        `
        SELECT r.*, p.transaction_id, o.order_number
        FROM refunds r
        INNER JOIN payments p ON p.id = r.payment_id
        INNER JOIN orders o ON o.id = p.order_id
        ${whereClause}
        ORDER BY r.created_at DESC
        LIMIT 200
        `,
        params
      );

      res.json(
        rows.map((row) => ({
          ...row,
          payments: { transaction_id: row.transaction_id },
          orders: { order_number: row.order_number },
        }))
      );
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/refunds/:id/status",
  [param("id").isInt({ min: 1 }), body("status").isIn(["pending", "processing", "completed", "rejected"]), body("adminId").optional().isString()],
  validateRequest,
  async (req, res, next) => {
    try {
      const refundId = Number(req.params.id);
      const { status, adminId } = req.body;

      const [result] = await pool.query(
        `
        UPDATE refunds
        SET status = ?, processed_by = COALESCE(?, processed_by), updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        `,
        [status, adminId || null, refundId]
      );

      if (!result.affectedRows) {
        return res.status(404).json({ message: "Refund not found" });
      }

      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/razorpay/order",
  [
    body("amount").isInt({ min: 1 }),
    body("currency").optional().isString().trim().notEmpty(),
    body("receipt").optional().isString().trim(),
  ],
  validateRequest,
  async (req, res, next) => {
    const keyId = process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return res.status(500).json({ message: "Razorpay credentials are not configured" });
    }

    try {
      const { amount, currency = "INR", receipt, notes } = req.body;
      const payload = { amount, currency, payment_capture: 1 };
      if (receipt) payload.receipt = receipt;
      if (notes && typeof notes === "object" && !Array.isArray(notes)) {
        payload.notes = notes;
      }

      const response = await axios.post("https://api.razorpay.com/v1/orders", payload, {
        auth: { username: keyId, password: keySecret },
        headers: { "Content-Type": "application/json" },
      });

      res.json(response.data);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        return res.status(error.response.status).json(error.response.data);
      }
      next(error);
    }
  }
);

module.exports = router;
