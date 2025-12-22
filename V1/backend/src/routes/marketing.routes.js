const { Router } = require("express");
const { body, param, query } = require("express-validator");

const validateRequest = require("../middleware/validateRequest");
const { pool } = require("../../config/db");
const { ensureTable } = require("../utils/dbHelpers");
const { sendEmail } = require("../utils/emailSender");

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
      usage_limit INT UNSIGNED NULL DEFAULT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  try {
    await pool.query(`
      ALTER TABLE coupons
      ADD COLUMN IF NOT EXISTS usage_limit INT UNSIGNED NULL DEFAULT NULL
    `);
  } catch (error) {
    if (error && error.code !== "ER_DUP_FIELDNAME") {
      console.error("Failed to add usage_limit column to coupons table", error);
      throw error;
    }
  }

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS coupon_redemptions (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      coupon_id BIGINT UNSIGNED NOT NULL,
      user_id BIGINT UNSIGNED NOT NULL,
      order_id BIGINT UNSIGNED NULL,
      used_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_coupon_user (coupon_id, user_id),
      INDEX idx_coupon_redemptions_coupon (coupon_id),
      INDEX idx_coupon_redemptions_user (user_id),
      CONSTRAINT coupon_redemptions_coupon_fk FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE CASCADE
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

const parseMetadata = (metadata) => {
  if (!metadata) {
    return {};
  }
  if (typeof metadata === "string") {
    try {
      return JSON.parse(metadata);
    } catch {
      return {};
    }
  }
  if (typeof metadata === "object") {
    return metadata;
  }
  return {};
};

router.post(
  "/campaigns/:campaignId/send",
  [
    param("campaignId").isInt({ min: 1 }),
    body("sendTo").optional().isIn(["all", "emails"]),
    body("emails").optional().isArray(),
    body("subject").optional().trim().notEmpty(),
    body("message").optional().trim(),
    body("html").optional().isString(),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const campaignId = Number(req.params.campaignId);
      const [[campaign]] = await pool.query("SELECT * FROM campaigns WHERE id = ?", [campaignId]);
      if (!campaign) {
        return res.status(404).json({ message: "Campaign not found" });
      }

      const metadata = parseMetadata(campaign.metadata);
      const subject = (req.body.subject && req.body.subject.trim()) || metadata.subject || campaign.name;
      if (!subject || !subject.trim()) {
        return res.status(400).json({ message: "Email subject is required" });
      }

      const bodyMessage =
        (req.body.message && req.body.message.trim()) ||
        metadata.message ||
        metadata.body ||
        metadata.description ||
        `You're receiving the "${campaign.name}" campaign from Stories For You.`;

      const htmlMessage = req.body.html?.trim();
      const sendTo = req.body.sendTo === "emails" ? "emails" : "all";
      let recipients = [];

      if (sendTo === "emails" && Array.isArray(req.body.emails)) {
        recipients = req.body.emails.map((email) => (typeof email === "string" ? email.trim() : "")).filter(Boolean);
      }

      if (sendTo === "all") {
        const [users] = await pool.query("SELECT email_id FROM `user` WHERE email_id IS NOT NULL AND email_id <> ''");
        recipients = users.map((row) => row.email_id).filter(Boolean);
      }

      const uniqueRecipients = Array.from(new Set(recipients));
      if (!uniqueRecipients.length) {
        return res.status(400).json({ message: "No valid recipients were found" });
      }

      await sendEmail({
        to: uniqueRecipients,
        subject: subject.trim(),
        text: bodyMessage,
        html: htmlMessage,
      });

      const updatedMetadata = {
        ...metadata,
        last_sent_at: new Date().toISOString(),
      };
      await pool.query(
        `
        UPDATE campaigns
        SET status = 'running',
            audience_size = ?,
            metadata = ?
        WHERE id = ?
        `,
        [uniqueRecipients.length, JSON.stringify(updatedMetadata), campaignId]
      );

      const [[updatedCampaign]] = await pool.query("SELECT * FROM campaigns WHERE id = ?", [campaignId]);
      res.json({ success: true, recipients: uniqueRecipients.length, campaign: updatedCampaign });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/coupons",
  [
    query("code").optional().trim().notEmpty(),
    query("status").optional().isIn(["active", "expired", "scheduled"]),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const conditions = [];
      const params = [];
      if (req.query.code) {
        conditions.push("UPPER(c.code) = ?");
        params.push(String(req.query.code).toUpperCase());
      }
      if (req.query.status) {
        conditions.push("c.status = ?");
        params.push(req.query.status);
      }

      const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
      const [rows] = await pool.query(
        `
        SELECT
          c.id,
          c.code,
          c.description,
          c.discount_type,
          c.discount_value,
          c.status,
          c.valid_from,
          c.valid_to,
          c.usage_limit,
          c.created_at,
          COUNT(r.id) AS usage_count
        FROM coupons c
        LEFT JOIN coupon_redemptions r ON r.coupon_id = c.id
        ${whereClause}
        GROUP BY
          c.id,
          c.code,
          c.description,
          c.discount_type,
          c.discount_value,
          c.status,
          c.valid_from,
          c.valid_to,
          c.usage_limit,
          c.created_at
        ORDER BY c.created_at DESC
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

router.post(
  "/coupons/validate",
  [body("code").trim().notEmpty(), body("userId").isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const code = String(req.body.code).trim().toUpperCase();
      const userId = Number(req.body.userId);
      const [[coupon]] = await pool.query(
        `
        SELECT id, code, description, discount_type, discount_value, status, valid_from, valid_to, usage_limit
        FROM coupons
        WHERE UPPER(code) = ?
        LIMIT 1
        `,
        [code]
      );
      if (!coupon) {
        return res.status(404).json({ message: "Coupon not found" });
      }
      if (coupon.status !== "active") {
        return res.status(400).json({ message: "Coupon is not active" });
      }

      const today = new Date();
      const normalizedToday = new Date(today.toISOString().split("T")[0]);
      if (coupon.valid_from) {
        const validFrom = new Date(coupon.valid_from);
        if (validFrom > normalizedToday) {
          return res.status(400).json({ message: "Coupon is not valid yet" });
        }
      }

      if (coupon.valid_to) {
        const validTo = new Date(coupon.valid_to);
        if (validTo < normalizedToday) {
          return res.status(400).json({ message: "Coupon has expired" });
        }
      }

      const [[usageResult]] = await pool.query(
        "SELECT COUNT(*) as count FROM coupon_redemptions WHERE coupon_id = ?",
        [coupon.id]
      );
      const usageCount = Number(usageResult?.count ?? 0);
      if (coupon.usage_limit && usageCount >= coupon.usage_limit) {
        return res.status(400).json({ message: "Coupon usage limit reached" });
      }

      const [existingRows] = await pool.query(
        "SELECT 1 FROM coupon_redemptions WHERE coupon_id = ? AND user_id = ? LIMIT 1",
        [coupon.id, userId]
      );
      if (existingRows.length) {
        return res.status(409).json({ message: "Coupon already used for this account" });
      }

      res.json({
        ...coupon,
        usage_count: usageCount,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/coupons",
  [body("code").notEmpty(), body("discount_type").optional().isIn(["amount", "percentage"]), body("discount_value").isFloat({ min: 0 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const {
        code,
        description = null,
        discount_type = "amount",
        discount_value,
        status = "active",
        valid_from,
        valid_to,
        usage_limit = null,
      } = req.body;
      const [result] = await pool.query(
        `
        INSERT INTO coupons (code, description, discount_type, discount_value, status, valid_from, valid_to, usage_limit)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [code, description, discount_type, discount_value, status, valid_from || null, valid_to || null, usage_limit || null]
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

router.patch(
  "/coupons/:couponId",
  [
    param("couponId").isInt({ min: 1 }),
    body("code").optional().trim().notEmpty(),
    body("discount_type").optional().isIn(["amount", "percentage"]),
    body("discount_value").optional().isFloat({ min: 0 }),
    body("usage_limit").optional().isInt({ min: 1 }),
    body("valid_to").optional().isISO8601(),
    body("status").optional().isIn(["active", "expired", "scheduled"]),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const couponId = Number(req.params.couponId);
      const fields = [];
      const values = [];
      const allowedFields = {
        code: req.body.code,
        discount_type: req.body.discount_type,
        discount_value: req.body.discount_value,
        usage_limit: req.body.usage_limit,
        valid_to: req.body.valid_to,
        status: req.body.status,
      };
      Object.entries(allowedFields).forEach(([key, value]) => {
        if (value !== undefined) {
          fields.push(`${key} = ?`);
          values.push(value || null);
        }
      });

      if (!fields.length) {
        return res.status(400).json({ message: "Nothing to update" });
      }

      await pool.query(
        `UPDATE coupons SET ${fields.join(", ")} WHERE id = ?`,
        [...values, couponId]
      );

      const [[updatedCoupon]] = await pool.query("SELECT * FROM coupons WHERE id = ?", [couponId]);
      res.json(updatedCoupon);
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "Coupon code already exists" });
      }
      next(error);
    }
  }
);

router.delete(
  "/coupons/:couponId",
  [param("couponId").isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const couponId = Number(req.params.couponId);
      await pool.query("DELETE FROM coupons WHERE id = ?", [couponId]);
      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
