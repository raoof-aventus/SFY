const { Router } = require("express");
const { body, param, query } = require("express-validator");

const validateRequest = require("../middleware/validateRequest");
const { pool } = require("../../config/db");
const { ensureTable } = require("../utils/dbHelpers");
const { markIdleUsersInactive } = require("../services/userState");

const router = Router();

async function ensureUserTables() {
  await ensureTable(`
    CREATE TABLE IF NOT EXISTS user_admin_state (
      user_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
      status ENUM('active','inactive','blocked') NOT NULL DEFAULT 'active',
      is_online TINYINT(1) NOT NULL DEFAULT 0,
      device_type VARCHAR(64) NULL,
      location_city VARCHAR(128) NULL,
      location_state VARCHAR(128) NULL,
      last_seen_at TIMESTAMP NULL DEFAULT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT user_admin_state_user_fk FOREIGN KEY (user_id) REFERENCES \`user\`(id) ON DELETE CASCADE
    )
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS user_activity_logs (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id BIGINT UNSIGNED NOT NULL,
      activity VARCHAR(255) NOT NULL,
      metadata JSON NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT user_activity_user_fk FOREIGN KEY (user_id) REFERENCES \`user\`(id) ON DELETE CASCADE,
      INDEX user_activity_user_idx (user_id)
    )
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS admin_notes (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id BIGINT UNSIGNED NOT NULL,
      admin_id VARCHAR(64) NOT NULL,
      note TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT admin_notes_user_fk FOREIGN KEY (user_id) REFERENCES \`user\`(id) ON DELETE CASCADE,
      INDEX admin_notes_user_idx (user_id)
    )
  `);
}

ensureUserTables().catch((error) => console.error("User tables ensure failed", error));

router.get(
  "/",
  [
    query("status").optional().isIn(["active", "inactive", "blocked"]),
    query("search").optional().isLength({ min: 1 }),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      await markIdleUsersInactive();
      const { status, search } = req.query;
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
               u.city AS location_city,
               COALESCE(state.location_state, '') AS location_state,
               COALESCE(state.device_type, 'web') AS device_type,
               COALESCE(state.status, 'active') AS status,
               COALESCE(state.is_online, 0) AS is_online,
               u.created_at
        FROM \`user\` u
        LEFT JOIN user_admin_state state ON state.user_id = u.id
        ${whereClause}
        ORDER BY u.created_at DESC
        LIMIT 200
        `,
        params
      );

      res.json(rows);
    } catch (error) {
      next(error);
    }
  }
);

router.get("/active", async (_req, res, next) => {
  try {
    const [rows] = await pool.query(
      `
      SELECT u.id,
             u.name AS full_name,
             u.email_id AS email,
             u.city AS location_city,
             state.device_type,
             state.last_seen_at
      FROM \`user\` u
      INNER JOIN user_admin_state state ON state.user_id = u.id
      WHERE state.is_online = 1
      ORDER BY state.last_seen_at DESC
      LIMIT 50
      `
    );

    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.patch(
  "/:id/status",
  [param("id").isInt({ min: 1 }), body("status").isIn(["active", "inactive", "blocked"])],
  validateRequest,
  async (req, res, next) => {
    try {
      await markIdleUsersInactive();
      const userId = Number(req.params.id);
      const { status } = req.body;

      await pool.query(
        `
        INSERT INTO user_admin_state (user_id, status, updated_at)
        VALUES (?, ?, CURRENT_TIMESTAMP)
        ON DUPLICATE KEY UPDATE status = VALUES(status), updated_at = CURRENT_TIMESTAMP
        `,
        [userId, status]
      );

      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/:id/activity",
  [param("id").isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const userId = Number(req.params.id);
      const [rows] = await pool.query(
        `
        SELECT id, activity, metadata, created_at
        FROM user_activity_logs
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT 50
        `,
        [userId]
      );

      res.json(rows);
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/:id/activity",
  [
    param("id").isInt({ min: 1 }).withMessage("id must be numeric"),
    body("activity").trim().notEmpty().isLength({ max: 255 }).withMessage("activity must be provided"),
    body("metadata").optional(),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const userId = Number(req.params.id);
      const sanitizedActivity = req.body.activity;
      const metadataValue =
        req.body.metadata !== undefined && req.body.metadata !== null
          ? JSON.stringify(req.body.metadata)
          : null;

      const [result] = await pool.query(
        `
        INSERT INTO user_activity_logs (user_id, activity, metadata)
        VALUES (?, ?, ?)
        `,
        [userId, sanitizedActivity, metadataValue]
      );

      res.status(201).json({
        id: result.insertId,
        user_id: userId,
        activity: sanitizedActivity,
        metadata: req.body.metadata ?? null,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/:id/notes",
  [param("id").isInt({ min: 1 }), body("adminId").notEmpty(), body("note").isLength({ min: 2 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const userId = Number(req.params.id);
      const { adminId, note } = req.body;

      const [result] = await pool.query(
        `
        INSERT INTO admin_notes (user_id, admin_id, note)
        VALUES (?, ?, ?)
        `,
        [userId, adminId, note]
      );

      res.status(201).json({
        id: result.insertId,
        user_id: userId,
        admin_id: adminId,
        note,
      });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
