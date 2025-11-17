const { Router } = require("express");
const { body } = require("express-validator");

const validateRequest = require("../middleware/validateRequest");
const { pool } = require("../../config/db");
const { ensureTable } = require("../utils/dbHelpers");

const router = Router();

async function ensureMarketingTables() {
  await ensureTable(`
    CREATE TABLE IF NOT EXISTS campaigns (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      type ENUM('email','sms','push','social') NOT NULL DEFAULT 'email',
      status ENUM('draft','scheduled','running','completed') NOT NULL DEFAULT 'draft',
      audience_size INT UNSIGNED NOT NULL DEFAULT 0,
      metadata JSON NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS coupons (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      code VARCHAR(32) NOT NULL UNIQUE,
      description VARCHAR(255) NULL,
      discount_type ENUM('amount','percentage') NOT NULL DEFAULT 'amount',
      discount_value DECIMAL(10,2) NOT NULL DEFAULT 0.00,
      status ENUM('active','expired','scheduled') NOT NULL DEFAULT 'active',
      valid_from DATE NULL,
      valid_to DATE NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

ensureMarketingTables().catch((error) => console.error("Marketing tables ensure failed", error));

router.get("/campaigns", async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT * FROM campaigns ORDER BY created_at DESC LIMIT 200");
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.post(
  "/campaigns",
  [body("name").notEmpty(), body("type").optional().isIn(["email", "sms", "push", "social"]), body("status").optional().isIn(["draft", "scheduled", "running", "completed"])],
  validateRequest,
  async (req, res, next) => {
    try {
      const { name, type = "email", status = "draft", audience_size = 0, metadata = null } = req.body;
      const [result] = await pool.query(
        `
        INSERT INTO campaigns (name, type, status, audience_size, metadata)
        VALUES (?, ?, ?, ?, ?)
        `,
        [name, type, status, audience_size, metadata ? JSON.stringify(metadata) : null]
      );
      const [[campaign]] = await pool.query("SELECT * FROM campaigns WHERE id = ?", [result.insertId]);
      res.status(201).json(campaign);
    } catch (error) {
      next(error);
    }
  }
);

router.get("/coupons", async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT * FROM coupons ORDER BY created_at DESC LIMIT 200");
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.post(
  "/coupons",
  [body("code").notEmpty(), body("discount_type").optional().isIn(["amount", "percentage"]), body("discount_value").isFloat({ min: 0 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const { code, description = null, discount_type = "amount", discount_value, status = "active", valid_from, valid_to } = req.body;
      const [result] = await pool.query(
        `
        INSERT INTO coupons (code, description, discount_type, discount_value, status, valid_from, valid_to)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
        [code, description, discount_type, discount_value, status, valid_from || null, valid_to || null]
      );
      const [[coupon]] = await pool.query("SELECT * FROM coupons WHERE id = ?", [result.insertId]);
      res.status(201).json(coupon);
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "Coupon code already exists" });
      }
      next(error);
    }
  }
);

module.exports = router;
