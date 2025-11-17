const { Router } = require("express");
const { body, param, query } = require("express-validator");

const validateRequest = require("../middleware/validateRequest");
const { pool } = require("../../config/db");
const { ensureTable } = require("../utils/dbHelpers");

const router = Router();

async function ensureProductTables() {
  await ensureTable(`
    CREATE TABLE IF NOT EXISTS categories (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(128) NOT NULL UNIQUE,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS products (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      sku VARCHAR(64) NULL,
      price DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      status ENUM('draft','active','archived') NOT NULL DEFAULT 'draft',
      category_id BIGINT UNSIGNED NULL,
      description TEXT NULL,
      images JSON NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT products_category_fk FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
    )
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS inventory (
      product_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
      stock_quantity INT NOT NULL DEFAULT 0,
      low_stock_threshold INT NOT NULL DEFAULT 10,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT inventory_product_fk FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    )
  `);
}

ensureProductTables().catch((error) => console.error("Product tables ensure failed", error));

router.get(
  "/",
  [query("category").optional().isInt({ min: 1 }), query("search").optional().isString()],
  validateRequest,
  async (req, res, next) => {
    try {
      const { category, search } = req.query;
      const conditions = [];
      const params = [];

      if (category) {
        conditions.push("p.category_id = ?");
        params.push(Number(category));
      }

      if (search) {
        conditions.push("p.name LIKE ?");
        params.push(`%${search}%`);
      }

      const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
      const [rows] = await pool.query(
        `
        SELECT p.*, c.name AS category_name, i.stock_quantity
        FROM products p
        LEFT JOIN categories c ON c.id = p.category_id
        LEFT JOIN inventory i ON i.product_id = p.id
        ${whereClause}
        ORDER BY p.created_at DESC
        LIMIT 200
        `,
        params
      );

      res.json(
        rows.map((row) => ({
          ...row,
          categories: row.category_name ? { name: row.category_name } : null,
          inventory: row.stock_quantity != null ? { stock_quantity: row.stock_quantity } : null,
        }))
      );
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/",
  [body("name").notEmpty(), body("price").isFloat({ min: 0 }), body("status").optional().isIn(["draft", "active", "archived"])],
  validateRequest,
  async (req, res, next) => {
    try {
      const { name, sku = null, price, status = "draft", category_id = null, description = null, images = [] } = req.body;

      const [result] = await pool.query(
        `
        INSERT INTO products (name, sku, price, status, category_id, description, images)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
        [name, sku, price, status, category_id, description, images.length ? JSON.stringify(images) : null]
      );

      await pool.query(
        `
        INSERT INTO inventory (product_id, stock_quantity)
        VALUES (?, 0)
        ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP
        `,
        [result.insertId]
      );

      const [[product]] = await pool.query("SELECT * FROM products WHERE id = ?", [result.insertId]);
      res.status(201).json(product);
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/:id",
  [
    param("id").isInt({ min: 1 }),
    body("status").optional().isIn(["draft", "active", "archived"]),
    body("price").optional().isFloat({ min: 0 }),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const productId = Number(req.params.id);
      const { name, sku, price, status, category_id, description, images } = req.body;

      const [result] = await pool.query(
        `
        UPDATE products
        SET name = COALESCE(?, name),
            sku = COALESCE(?, sku),
            price = COALESCE(?, price),
            status = COALESCE(?, status),
            category_id = COALESCE(?, category_id),
            description = COALESCE(?, description),
            images = COALESCE(?, images)
        WHERE id = ?
        `,
        [
          name ?? null,
          sku ?? null,
          price ?? null,
          status ?? null,
          category_id ?? null,
          description ?? null,
          images ? JSON.stringify(images) : null,
          productId,
        ]
      );

      if (!result.affectedRows) {
        return res.status(404).json({ message: "Product not found" });
      }

      const [[product]] = await pool.query("SELECT * FROM products WHERE id = ?", [productId]);
      res.json(product);
    } catch (error) {
      next(error);
    }
  }
);

router.delete("/:id", [param("id").isInt({ min: 1 })], validateRequest, async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    const [result] = await pool.query("DELETE FROM products WHERE id = ?", [productId]);
    if (!result.affectedRows) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

router.get("/categories", async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT id, name FROM categories ORDER BY name ASC");
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.patch(
  "/inventory/:productId",
  [param("productId").isInt({ min: 1 }), body("stockQuantity").isInt()],
  validateRequest,
  async (req, res, next) => {
    try {
      const productId = Number(req.params.productId);
      const { stockQuantity } = req.body;

      await pool.query(
        `
        INSERT INTO inventory (product_id, stock_quantity)
        VALUES (?, ?)
        ON DUPLICATE KEY UPDATE stock_quantity = VALUES(stock_quantity), updated_at = CURRENT_TIMESTAMP
        `,
        [productId, stockQuantity]
      );

      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
