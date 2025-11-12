const { Router } = require("express");
const { body, param, query } = require("express-validator");

const { pool } = require("../../config/db");
const validateRequest = require("../middleware/validateRequest");

const router = Router();

router.get(
  "/",
  [query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("limit must be between 1 and 100")],
  validateRequest,
  async (req, res, next) => {
    try {
      const limit = Number(req.query.limit || 25);
      const [rows] = await pool.query(
        `SELECT id, title, customer_name AS customerName, event_date AS eventDate, notes, created_at AS createdAt
         FROM albums
         ORDER BY created_at DESC
         LIMIT ?`,
        [limit]
      );
      res.json(rows);
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/:id",
  [param("id").isInt().withMessage("id must be numeric")],
  validateRequest,
  async (req, res, next) => {
    try {
      const albumId = Number(req.params.id);
      const [rows] = await pool.query(
        `SELECT id, title, customer_name AS customerName, event_date AS eventDate, notes, created_at AS createdAt
         FROM albums
         WHERE id = ?`,
        [albumId]
      );

      if (!rows.length) {
        return res.status(404).json({ message: "Album not found" });
      }

      res.json(rows[0]);
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/",
  [
    body("title").trim().notEmpty().withMessage("title is required"),
    body("customerName").optional().isString().withMessage("customerName must be text"),
    body("eventDate").optional().isISO8601().withMessage("eventDate must be ISO8601 date"),
    body("notes").optional().isString(),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { title, customerName = null, eventDate = null, notes = null } = req.body;
      const [result] = await pool.query(
        `INSERT INTO albums (title, customer_name, event_date, notes)
         VALUES (?, ?, ?, ?)`,
        [title, customerName, eventDate, notes]
      );

      const [rows] = await pool.query(
        `SELECT id, title, customer_name AS customerName, event_date AS eventDate, notes, created_at AS createdAt
         FROM albums
         WHERE id = ?`,
        [result.insertId]
      );

      res.status(201).json(rows[0]);
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/:id",
  [
    param("id").isInt(),
    body("title").optional().isString(),
    body("customerName").optional().isString(),
    body("eventDate").optional().isISO8601(),
    body("notes").optional().isString(),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const albumId = Number(req.params.id);
      const { title = null, customerName = null, eventDate = null, notes = null } = req.body;

      const [result] = await pool.query(
        `UPDATE albums
         SET title = COALESCE(?, title),
             customer_name = COALESCE(?, customer_name),
             event_date = COALESCE(?, event_date),
             notes = COALESCE(?, notes),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [title, customerName, eventDate, notes, albumId]
      );

      if (!result.affectedRows) {
        return res.status(404).json({ message: "Album not found" });
      }

      const [rows] = await pool.query(
        `SELECT id, title, customer_name AS customerName, event_date AS eventDate, notes, created_at AS createdAt
         FROM albums
         WHERE id = ?`,
        [albumId]
      );

      res.json(rows[0]);
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/:id",
  [param("id").isInt()],
  validateRequest,
  async (req, res, next) => {
    try {
      const albumId = Number(req.params.id);
      const [result] = await pool.query("DELETE FROM albums WHERE id = ?", [albumId]);

      if (!result.affectedRows) {
        return res.status(404).json({ message: "Album not found" });
      }

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
