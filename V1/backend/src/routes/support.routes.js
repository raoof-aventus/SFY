const { Router } = require("express");
const { body, param, query } = require("express-validator");

const validateRequest = require("../middleware/validateRequest");
const { pool } = require("../../config/db");
const { ensureTable } = require("../utils/dbHelpers");

const router = Router();

async function ensureSupportTables() {
  await ensureTable(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      full_name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      last_login TIMESTAMP NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS support_tickets (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id BIGINT UNSIGNED NOT NULL,
      subject VARCHAR(255) NOT NULL,
      category VARCHAR(64) NOT NULL DEFAULT 'general',
      status ENUM('open','in_progress','resolved','closed') NOT NULL DEFAULT 'open',
      priority ENUM('low','medium','high') NOT NULL DEFAULT 'medium',
      assigned_to BIGINT UNSIGNED NULL,
      last_activity_at TIMESTAMP NULL DEFAULT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT support_ticket_user_fk FOREIGN KEY (user_id) REFERENCES \`user\`(id) ON DELETE CASCADE
    )
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS ticket_messages (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      ticket_id BIGINT UNSIGNED NOT NULL,
      sender_id VARCHAR(64) NOT NULL,
      sender_type ENUM('user','admin') NOT NULL,
      message TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT ticket_messages_ticket_fk FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE,
      INDEX ticket_messages_ticket_idx (ticket_id)
    )
  `);
}

ensureSupportTables().catch((error) => console.error("Support tables ensure failed", error));

router.get(
  "/tickets",
  [query("status").optional().isString(), query("category").optional().isString()],
  validateRequest,
  async (req, res, next) => {
    try {
      const { status, category } = req.query;
      const conditions = [];
      const params = [];
      if (status) {
        conditions.push("t.status = ?");
        params.push(status);
      }
      if (category) {
        conditions.push("t.category = ?");
        params.push(category);
      }
      const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
      const [rows] = await pool.query(
        `
        SELECT t.*, u.name AS user_name, u.email_id, au.full_name AS admin_name
        FROM support_tickets t
        LEFT JOIN \`user\` u ON u.id = t.user_id
        LEFT JOIN admin_users au ON au.id = t.assigned_to
        ${whereClause}
        ORDER BY t.updated_at DESC
        LIMIT 200
        `,
        params
      );

      res.json(
        rows.map((row) => ({
          ...row,
          users: { full_name: row.user_name, email: row.email_id },
          admin_users: row.admin_name ? { full_name: row.admin_name } : null,
        }))
      );
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/tickets/:id/messages",
  [param("id").isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const ticketId = Number(req.params.id);
      const [rows] = await pool.query(
        `
        SELECT id, sender_id, sender_type, message, created_at
        FROM ticket_messages
        WHERE ticket_id = ?
        ORDER BY created_at ASC
        `,
        [ticketId]
      );
      res.json(rows);
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/tickets/:id/messages",
  [param("id").isInt({ min: 1 }), body("senderId").notEmpty(), body("senderType").isIn(["user", "admin"]), body("message").isLength({ min: 2 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const ticketId = Number(req.params.id);
      const { senderId, senderType, message } = req.body;

      const [result] = await pool.query(
        `
        INSERT INTO ticket_messages (ticket_id, sender_id, sender_type, message)
        VALUES (?, ?, ?, ?)
        `,
        [ticketId, senderId, senderType, message]
      );

      await pool.query("UPDATE support_tickets SET last_activity_at = CURRENT_TIMESTAMP WHERE id = ?", [ticketId]);

      res.status(201).json({ id: result.insertId });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/tickets/:id/status",
  [param("id").isInt({ min: 1 }), body("status").isIn(["open", "in_progress", "resolved", "closed"])],
  validateRequest,
  async (req, res, next) => {
    try {
      const ticketId = Number(req.params.id);
      const { status } = req.body;

      const [result] = await pool.query(
        `
        UPDATE support_tickets
        SET status = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        `,
        [status, ticketId]
      );

      if (!result.affectedRows) {
        return res.status(404).json({ message: "Ticket not found" });
      }

      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/tickets/:id/assign",
  [param("id").isInt({ min: 1 }), body("adminId").isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const ticketId = Number(req.params.id);
      const { adminId } = req.body;

      const [result] = await pool.query(
        `
        UPDATE support_tickets
        SET assigned_to = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        `,
        [adminId, ticketId]
      );

      if (!result.affectedRows) {
        return res.status(404).json({ message: "Ticket not found" });
      }

      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
