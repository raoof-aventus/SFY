const { Router } = require("express");
const { body, param, query } = require("express-validator");

const validateRequest = require("../middleware/validateRequest");
const { pool } = require("../../config/db");
const { ensureTable } = require("../utils/dbHelpers");

const router = Router();

async function ensureReviewsTable() {
  await ensureTable(`
    CREATE TABLE IF NOT EXISTS reviews (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      product_id BIGINT UNSIGNED NOT NULL,
      user_id BIGINT UNSIGNED NOT NULL,
      rating TINYINT UNSIGNED NOT NULL DEFAULT 5,
      status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
      title VARCHAR(255) NULL,
      comment TEXT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT reviews_product_fk FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      CONSTRAINT reviews_user_fk FOREIGN KEY (user_id) REFERENCES \`user\`(id) ON DELETE CASCADE
    )
  `);
}

ensureReviewsTable().catch((error) => console.error("Reviews table ensure failed", error));

router.get(
  "/",
  [query("status").optional().isString(), query("productId").optional().isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const { status, productId } = req.query;
      const conditions = [];
      const params = [];
      if (status) {
        conditions.push("r.status = ?");
        params.push(status);
      }
      if (productId) {
        conditions.push("r.product_id = ?");
        params.push(Number(productId));
      }
      const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
      const [rows] = await pool.query(
        `
        SELECT r.*, u.name AS full_name, p.name AS product_name
        FROM reviews r
        LEFT JOIN \`user\` u ON u.id = r.user_id
        LEFT JOIN products p ON p.id = r.product_id
        ${whereClause}
        ORDER BY r.created_at DESC
        LIMIT 200
        `,
        params
      );

      res.json(
        rows.map((row) => ({
          ...row,
          users: { full_name: row.full_name },
          products: { name: row.product_name },
        }))
      );
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/:id/status",
  [param("id").isInt({ min: 1 }), body("status").isIn(["pending", "approved", "rejected"]), body("adminId").optional().isString()],
  validateRequest,
  async (req, res, next) => {
    try {
      const reviewId = Number(req.params.id);
      const { status } = req.body;

      const [result] = await pool.query(
        `
        UPDATE reviews
        SET status = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        `,
        [status, reviewId]
      );

      if (!result.affectedRows) {
        return res.status(404).json({ message: "Review not found" });
      }

      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
