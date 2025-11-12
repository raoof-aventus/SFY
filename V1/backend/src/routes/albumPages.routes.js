const { Router } = require("express");
const { body, param, query } = require("express-validator");

const { pool } = require("../../config/db");
const validateRequest = require("../middleware/validateRequest");

const router = Router();

const serializeContent = (value) => {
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
    query("albumId").optional().isInt({ min: 1 }).withMessage("albumId must be numeric"),
    query("pageNumber").optional().isInt({ min: 1 }).withMessage("pageNumber must be numeric"),
    query("limit").optional().isInt({ min: 1, max: 200 }),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { albumId, pageNumber } = req.query;
      const limit = Number(req.query.limit || 50);
      const conditions = [];
      const params = [];
      if (albumId) {
        conditions.push("album_id = ?");
        params.push(Number(albumId));
      }
      if (pageNumber) {
        conditions.push("page_number = ?");
        params.push(Number(pageNumber));
      }
      const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
      const [rows] = await pool.query(
        `SELECT id,
                album_id AS albumId,
                page_number AS pageNumber,
                content,
                autosave_payload AS autosavePayload,
                updated_at AS updatedAt
         FROM album_pages
         ${whereClause}
         ORDER BY page_number ASC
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
    const pageId = Number(req.params.id);
    const [rows] = await pool.query(
      `SELECT id,
              album_id AS albumId,
              page_number AS pageNumber,
              content,
              autosave_payload AS autosavePayload,
              updated_at AS updatedAt
       FROM album_pages
       WHERE id = ?`,
      [pageId]
    );
    if (!rows.length) {
      return res.status(404).json({ message: "Album page not found" });
    }
    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

router.post(
  "/",
  [
    body("albumId").isInt({ min: 1 }).withMessage("albumId is required"),
    body("pageNumber").isInt({ min: 1 }).withMessage("pageNumber is required"),
    body("content").notEmpty().withMessage("content is required"),
    body("autosavePayload").optional(),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { albumId, pageNumber, content, autosavePayload = null } = req.body;
      const contentString = serializeContent(content);
      const autosaveString = autosavePayload === null ? null : serializeContent(autosavePayload);

      const [result] = await pool.query(
        `INSERT INTO album_pages (album_id, page_number, content, autosave_payload)
         VALUES (?, ?, ?, ?)`,
        [albumId, pageNumber, contentString, autosaveString]
      );

      const [rows] = await pool.query(
        `SELECT id,
                album_id AS albumId,
                page_number AS pageNumber,
                content,
                autosave_payload AS autosavePayload,
                updated_at AS updatedAt
         FROM album_pages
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
    body("pageNumber").optional().isInt({ min: 1 }),
    body("content").optional(),
    body("autosavePayload").optional(),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const pageId = Number(req.params.id);
      const { pageNumber = null, content = undefined, autosavePayload = undefined } = req.body;
      const contentString = content === undefined ? null : serializeContent(content);
      const autosaveString = autosavePayload === undefined ? null : serializeContent(autosavePayload);

      const [result] = await pool.query(
        `UPDATE album_pages
         SET page_number = COALESCE(?, page_number),
             content = COALESCE(?, content),
             autosave_payload = COALESCE(?, autosave_payload),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [pageNumber, contentString, autosaveString, pageId]
      );

      if (!result.affectedRows) {
        return res.status(404).json({ message: "Album page not found" });
      }

      const [rows] = await pool.query(
        `SELECT id,
                album_id AS albumId,
                page_number AS pageNumber,
                content,
                autosave_payload AS autosavePayload,
                updated_at AS updatedAt
         FROM album_pages
         WHERE id = ?`,
        [pageId]
      );
      res.json(rows[0]);
    } catch (error) {
      next(error);
    }
  }
);

router.delete("/:id", [param("id").isInt().withMessage("id must be numeric")], validateRequest, async (req, res, next) => {
  try {
    const pageId = Number(req.params.id);
    const [result] = await pool.query("DELETE FROM album_pages WHERE id = ?", [pageId]);
    if (!result.affectedRows) {
      return res.status(404).json({ message: "Album page not found" });
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

module.exports = router;
