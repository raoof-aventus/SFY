const { Router } = require("express");
const { body, param } = require("express-validator");

const validateRequest = require("../middleware/validateRequest");
const { pool } = require("../../config/db");
const { ensureTable } = require("../utils/dbHelpers");

const router = Router();

async function ensureCmsTables() {
  await ensureTable(`
    CREATE TABLE IF NOT EXISTS banners (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      image_url TEXT NOT NULL,
      link_url TEXT NULL,
      display_order INT NOT NULL DEFAULT 0,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS cms_pages (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      slug VARCHAR(128) NOT NULL UNIQUE,
      body LONGTEXT NOT NULL,
      status ENUM('draft','published') NOT NULL DEFAULT 'draft',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS blog_posts (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      content LONGTEXT NOT NULL,
      author_id BIGINT UNSIGNED NULL,
      status ENUM('draft','published') NOT NULL DEFAULT 'draft',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);
}

ensureCmsTables().catch((error) => console.error("CMS tables ensure failed", error));

router.get("/banners", async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT * FROM banners ORDER BY display_order ASC");
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.post(
  "/banners",
  [body("title").notEmpty(), body("image_url").isURL()],
  validateRequest,
  async (req, res, next) => {
    try {
      const { title, image_url, link_url = null, display_order = 0, is_active = 1 } = req.body;
      const [result] = await pool.query(
        `
        INSERT INTO banners (title, image_url, link_url, display_order, is_active)
        VALUES (?, ?, ?, ?, ?)
        `,
        [title, image_url, link_url, display_order, is_active ? 1 : 0]
      );
      const [[banner]] = await pool.query("SELECT * FROM banners WHERE id = ?", [result.insertId]);
      res.status(201).json(banner);
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/banners/:id",
  [param("id").isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const bannerId = Number(req.params.id);
      const { title, image_url, link_url, display_order, is_active } = req.body;
      const [result] = await pool.query(
        `
        UPDATE banners
        SET title = COALESCE(?, title),
            image_url = COALESCE(?, image_url),
            link_url = COALESCE(?, link_url),
            display_order = COALESCE(?, display_order),
            is_active = COALESCE(?, is_active)
        WHERE id = ?
        `,
        [title ?? null, image_url ?? null, link_url ?? null, display_order ?? null, is_active ?? null, bannerId]
      );
      if (!result.affectedRows) {
        return res.status(404).json({ message: "Banner not found" });
      }
      const [[banner]] = await pool.query("SELECT * FROM banners WHERE id = ?", [bannerId]);
      res.json(banner);
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/banners/:id",
  [param("id").isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const bannerId = Number(req.params.id);
      const [result] = await pool.query("DELETE FROM banners WHERE id = ?", [bannerId]);
      if (!result.affectedRows) {
        return res.status(404).json({ message: "Banner not found" });
      }
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

router.get("/pages", async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT id, title, slug, status FROM cms_pages ORDER BY title ASC");
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.get("/blog-posts", async (_req, res, next) => {
  try {
    const [rows] = await pool.query(
      `
      SELECT bp.*, au.full_name
      FROM blog_posts bp
      LEFT JOIN admin_users au ON au.id = bp.author_id
      ORDER BY bp.created_at DESC
      LIMIT 200
      `
    );
    res.json(
      rows.map((row) => ({
        ...row,
        admin_users: row.full_name ? { full_name: row.full_name } : null,
      }))
    );
  } catch (error) {
    next(error);
  }
});

module.exports = router;
