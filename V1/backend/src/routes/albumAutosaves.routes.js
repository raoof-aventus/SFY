const { Router } = require("express");
const { body, param, query } = require("express-validator");

const { pool } = require("../../config/db");
const validateRequest = require("../middleware/validateRequest");

const router = Router();

const serializePayload = (value) => {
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
    query("userId").optional().isInt({ min: 1 }).withMessage("userId must be numeric"),
    query("limit").optional().isInt({ min: 1, max: 200 }),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { albumId, pageNumber, userId } = req.query;
      const limit = Number(req.query.limit || 50);
      const conditions = [];
      const params = [];
      if (albumId) {
        conditions.push("a.album_id = ?");
        params.push(Number(albumId));
      }
      if (pageNumber) {
        conditions.push("a.page_number = ?");
        params.push(Number(pageNumber));
      }
      if (userId) {
        conditions.push("al.user_id = ?");
        params.push(Number(userId));
      }
      const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
      const [rows] = await pool.query(
        `SELECT a.id,
                a.album_id AS albumId,
                a.page_number AS pageNumber,
                a.payload,
                a.created_at AS createdAt,
                al.title AS albumTitle
         FROM album_autosaves a
         LEFT JOIN albums al ON al.id = a.album_id
         ${whereClause}
         ORDER BY a.created_at DESC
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
    const autosaveId = Number(req.params.id);
    const [rows] = await pool.query(
      `SELECT a.id,
              a.album_id AS albumId,
              a.page_number AS pageNumber,
              a.payload,
              a.created_at AS createdAt,
              al.title AS albumTitle
       FROM album_autosaves a
       LEFT JOIN albums al ON al.id = a.album_id
       WHERE a.id = ?`,
      [autosaveId]
    );
    if (!rows.length) {
      return res.status(404).json({ message: "Autosave not found" });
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
    body("payload").notEmpty().withMessage("payload is required"),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { albumId, pageNumber, payload } = req.body;
      const payloadString = serializePayload(payload);
      const [result] = await pool.query(
        `INSERT INTO album_autosaves (album_id, page_number, payload)
         VALUES (?, ?, ?)`,
        [albumId, pageNumber, payloadString]
      );
      const [rows] = await pool.query(
        `SELECT a.id,
                a.album_id AS albumId,
                a.page_number AS pageNumber,
                a.payload,
                a.created_at AS createdAt,
                al.title AS albumTitle
         FROM album_autosaves a
         LEFT JOIN albums al ON al.id = a.album_id
         WHERE a.id = ?`,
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
    body("payload").optional(),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const autosaveId = Number(req.params.id);
      const { pageNumber = null, payload = undefined } = req.body;
      const payloadString = payload === undefined ? null : serializePayload(payload);
      const [result] = await pool.query(
        `UPDATE album_autosaves
         SET page_number = COALESCE(?, page_number),
             payload = COALESCE(?, payload)
         WHERE id = ?`,
        [pageNumber, payloadString, autosaveId]
      );
      if (!result.affectedRows) {
        return res.status(404).json({ message: "Autosave not found" });
      }
      const [rows] = await pool.query(
        `SELECT a.id,
                a.album_id AS albumId,
                a.page_number AS pageNumber,
                a.payload,
                a.created_at AS createdAt,
                al.title AS albumTitle
         FROM album_autosaves a
         LEFT JOIN albums al ON al.id = a.album_id
         WHERE a.id = ?`,
        [autosaveId]
      );
      res.json(rows[0]);
    } catch (error) {
      next(error);
    }
  }
);

router.delete("/:id", [param("id").isInt().withMessage("id must be numeric")], validateRequest, async (req, res, next) => {
  try {
    const autosaveId = Number(req.params.id);
    const [result] = await pool.query("DELETE FROM album_autosaves WHERE id = ?", [autosaveId]);
    if (!result.affectedRows) {
      return res.status(404).json({ message: "Autosave not found" });
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

module.exports = router;
