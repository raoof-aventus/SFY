const { Router } = require("express");
const { body, param, query } = require("express-validator");

const { pool } = require("../../config/db");
const validateRequest = require("../middleware/validateRequest");

const router = Router();

const normalizeContent = (value) => {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === "object") {
    return JSON.stringify(value);
  }
  return String(value);
};

router.get(
  "/",
  [
    query("albumPageId").optional().isInt({ min: 1 }).withMessage("albumPageId must be numeric"),
    query("limit").optional().isInt({ min: 1, max: 200 }),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { albumPageId } = req.query;
      const limit = Number(req.query.limit || 50);
      const conditions = [];
      const params = [];
      if (albumPageId) {
        conditions.push("album_page_id = ?");
        params.push(Number(albumPageId));
      }
      const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
      const [rows] = await pool.query(
        `SELECT id,
                album_page_id AS albumPageId,
                version,
                content,
                created_at AS createdAt
         FROM page_versions
         ${whereClause}
         ORDER BY version DESC
         LIMIT ?`,
        [...params, limit]
      );
      res.json(rows);
    } catch (error) {
      next(error);
    }
  }
);

router.get("/:id", [param("id").isInt().withMessage("id must be numeric")], validateRequest, async (req, res, next) => {
  try {
    const versionId = Number(req.params.id);
    const [rows] = await pool.query(
      `SELECT id,
              album_page_id AS albumPageId,
              version,
              content,
              created_at AS createdAt
       FROM page_versions
       WHERE id = ?`,
      [versionId]
    );
    if (!rows.length) {
      return res.status(404).json({ message: "Page version not found" });
    }
    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

router.post(
  "/",
  [
    body("albumPageId").isInt({ min: 1 }).withMessage("albumPageId is required"),
    body("version").isInt({ min: 1 }).withMessage("version is required"),
    body("content").notEmpty().withMessage("content is required"),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { albumPageId, version, content } = req.body;
      const contentString = normalizeContent(content);
      const [result] = await pool.query(
        `INSERT INTO page_versions (album_page_id, version, content)
         VALUES (?, ?, ?)`,
        [albumPageId, version, contentString]
      );
      const [rows] = await pool.query(
        `SELECT id,
                album_page_id AS albumPageId,
                version,
                content,
                created_at AS createdAt
         FROM page_versions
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
    param("id").isInt().withMessage("id must be numeric"),
    body("version").optional().isInt({ min: 1 }),
    body("content").optional(),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const versionId = Number(req.params.id);
      const { version = null, content = undefined } = req.body;
      const contentString = content === undefined ? null : normalizeContent(content);
      const [result] = await pool.query(
        `UPDATE page_versions
         SET version = COALESCE(?, version),
             content = COALESCE(?, content)
         WHERE id = ?`,
        [version, contentString, versionId]
      );
      if (!result.affectedRows) {
        return res.status(404).json({ message: "Page version not found" });
      }
      const [rows] = await pool.query(
        `SELECT id,
                album_page_id AS albumPageId,
                version,
                content,
                created_at AS createdAt
         FROM page_versions
         WHERE id = ?`,
        [versionId]
      );
      res.json(rows[0]);
    } catch (error) {
      next(error);
    }
  }
);

router.delete("/:id", [param("id").isInt().withMessage("id must be numeric")], validateRequest, async (req, res, next) => {
  try {
    const versionId = Number(req.params.id);
    const [result] = await pool.query("DELETE FROM page_versions WHERE id = ?", [versionId]);
    if (!result.affectedRows) {
      return res.status(404).json({ message: "Page version not found" });
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

module.exports = router;
