const { Router } = require("express");
const { body, param } = require("express-validator");

const validateRequest = require("../middleware/validateRequest");
const { pool } = require("../../config/db");
const { ensureTable } = require("../utils/dbHelpers");

const router = Router();

async function ensureAdminTables() {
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
    CREATE TABLE IF NOT EXISTS admin_roles (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(128) NOT NULL UNIQUE,
      description VARCHAR(255) NULL,
      is_system_role TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS admin_permissions (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(128) NOT NULL,
      resource VARCHAR(128) NOT NULL,
      action VARCHAR(32) NOT NULL,
      description VARCHAR(255) NULL,
      UNIQUE KEY admin_permissions_resource_action_unique (resource, action)
    )
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS admin_user_roles (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      admin_user_id BIGINT UNSIGNED NOT NULL,
      role_id BIGINT UNSIGNED NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT admin_user_roles_user_fk FOREIGN KEY (admin_user_id) REFERENCES admin_users(id) ON DELETE CASCADE,
      CONSTRAINT admin_user_roles_role_fk FOREIGN KEY (role_id) REFERENCES admin_roles(id) ON DELETE CASCADE,
      UNIQUE KEY admin_user_role_unique (admin_user_id, role_id)
    )
  `);
}

ensureAdminTables().catch((error) => console.error("Admin tables ensure failed", error));

router.get("/users", async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT * FROM admin_users ORDER BY created_at DESC");
    const [roleRows] = await pool.query(
      `
      SELECT aur.admin_user_id, ar.id AS role_id, ar.name
      FROM admin_user_roles aur
      INNER JOIN admin_roles ar ON ar.id = aur.role_id
      `
    );

    const roleMap = roleRows.reduce((acc, row) => {
      acc[row.admin_user_id] = acc[row.admin_user_id] || [];
      acc[row.admin_user_id].push({ admin_roles: { id: row.role_id, name: row.name } });
      return acc;
    }, {});

    res.json(
      rows.map((user) => ({
        ...user,
        admin_user_roles: roleMap[user.id] || [],
      }))
    );
  } catch (error) {
    next(error);
  }
});

router.get("/roles", async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT * FROM admin_roles ORDER BY created_at DESC");
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.get("/permissions", async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT * FROM admin_permissions ORDER BY resource ASC");
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.post(
  "/users/:id/roles",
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

module.exports = router;
