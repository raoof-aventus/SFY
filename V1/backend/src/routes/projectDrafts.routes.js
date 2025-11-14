const { Router } = require("express");
const { body, param, query } = require("express-validator");
const crypto = require("crypto");

const { pool } = require("../../config/db");
const validateRequest = require("../middleware/validateRequest");

const router = Router();

const PROJECT_TYPES = ["album", "book"];

const serializePayload = (value) => {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch (error) {
      console.warn("Failed to serialize autosave payload", error);
      return null;
    }
  }
  return String(value);
};

const normalizeString = (value, maxLength = 255) => {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed.length) {
    return null;
  }
  return trimmed.slice(0, maxLength);
};

const fetchDraftById = async (draftId, userId) => {
  const params = [Number(draftId)];
  let whereClause = "WHERE id = ?";
  if (userId) {
    whereClause += " AND user_id = ?";
    params.push(Number(userId));
  }
  const [rows] = await pool.query(
    `SELECT id,
            user_id AS userId,
            project_key AS projectKey,
            project_type AS projectType,
            step,
            title,
            cover_image_url AS coverImageUrl,
            payload,
            created_at AS createdAt,
            updated_at AS updatedAt
     FROM project_drafts
     ${whereClause}
     LIMIT 1`,
    params
  );
  if (!rows.length) {
    return null;
  }
  return rows[0];
};

router.get(
  "/",
  [
    query("userId").isInt({ min: 1 }).withMessage("userId is required"),
    query("projectType")
      .optional()
      .isIn(PROJECT_TYPES)
      .withMessage(`projectType must be one of: ${PROJECT_TYPES.join(", ")}`),
    query("limit").optional().isInt({ min: 1, max: 200 }),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const userId = Number(req.query.userId);
      const projectType = req.query.projectType || null;
      const limit = Number(req.query.limit || 50);
      const conditions = ["user_id = ?"];
      const params = [userId];
      if (projectType) {
        conditions.push("project_type = ?");
        params.push(projectType);
      }
      const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
      const [rows] = await pool.query(
        `SELECT id,
                user_id AS userId,
                project_key AS projectKey,
                project_type AS projectType,
                step,
                title,
                cover_image_url AS coverImageUrl,
                payload,
                created_at AS createdAt,
                updated_at AS updatedAt
         FROM project_drafts
         ${whereClause}
         ORDER BY updated_at DESC
         LIMIT ?`,
        [...params, limit]
      );
      res.json(rows);
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/:id",
  [
    param("id").isInt({ min: 1 }).withMessage("id must be numeric"),
    query("userId").optional().isInt({ min: 1 }).withMessage("userId must be numeric"),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const draftId = Number(req.params.id);
      const userId = req.query.userId ? Number(req.query.userId) : null;
      const draft = await fetchDraftById(draftId, userId);
      if (!draft) {
        return res.status(404).json({ message: "Draft not found" });
      }
      res.json(draft);
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/",
  [
    body("userId").isInt({ min: 1 }).withMessage("userId is required"),
    body("projectType")
      .isIn(PROJECT_TYPES)
      .withMessage(`projectType must be one of: ${PROJECT_TYPES.join(", ")}`),
    body("step").isInt({ min: 1 }).withMessage("step is required"),
    body("projectKey").optional().isString(),
    body("title").optional().isString(),
    body("coverImageUrl").optional().isString(),
    body("payload").optional(),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const userId = Number(req.body.userId);
      const projectType = req.body.projectType;
      const step = Number(req.body.step);
      const incomingKey = typeof req.body.projectKey === "string" ? req.body.projectKey.trim() : "";
      const projectKey = incomingKey.length ? incomingKey : crypto.randomUUID();
      const title = normalizeString(req.body.title);
      const coverImageUrl = normalizeString(req.body.coverImageUrl, 1024);
      const payloadString = serializePayload(req.body.payload ?? null);

      const [existingRows] = await pool.query(
        "SELECT id FROM project_drafts WHERE project_key = ? AND user_id = ? LIMIT 1",
        [projectKey, userId]
      );

      if (existingRows.length) {
        const draftId = existingRows[0].id;
        await pool.query(
          `UPDATE project_drafts
           SET project_type = ?,
               step = ?,
               title = COALESCE(?, title),
               cover_image_url = COALESCE(?, cover_image_url),
               payload = ?,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = ? AND user_id = ?`,
          [projectType, step, title, coverImageUrl, payloadString, draftId, userId]
        );
        const updatedDraft = await fetchDraftById(draftId, userId);
        return res.json(updatedDraft);
      }

      const [result] = await pool.query(
        `INSERT INTO project_drafts (user_id, project_key, project_type, step, title, cover_image_url, payload)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [userId, projectKey, projectType, step, title, coverImageUrl, payloadString]
      );
      const createdDraft = await fetchDraftById(result.insertId, userId);
      res.status(201).json(createdDraft);
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/:id",
  [
    param("id").isInt({ min: 1 }).withMessage("id must be numeric"),
    body("userId").isInt({ min: 1 }).withMessage("userId is required"),
    body("projectType").optional().isIn(PROJECT_TYPES),
    body("step").optional().isInt({ min: 1 }),
    body("title").optional().isString(),
    body("coverImageUrl").optional().isString(),
    body("payload").optional(),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const draftId = Number(req.params.id);
      const userId = Number(req.body.userId);
      const updates = [];
      const params = [];

      if (req.body.projectType) {
        updates.push("project_type = ?");
        params.push(req.body.projectType);
      }
      if (req.body.step !== undefined) {
        updates.push("step = ?");
        params.push(Number(req.body.step));
      }
      if (req.body.title !== undefined) {
        updates.push("title = ?");
        params.push(normalizeString(req.body.title));
      }
      if (req.body.coverImageUrl !== undefined) {
        updates.push("cover_image_url = ?");
        params.push(normalizeString(req.body.coverImageUrl, 1024));
      }
      if (req.body.payload !== undefined) {
        updates.push("payload = ?");
        params.push(serializePayload(req.body.payload));
      }

      if (!updates.length) {
        return res.status(400).json({ message: "No fields to update" });
      }

      updates.push("updated_at = CURRENT_TIMESTAMP");

      const [result] = await pool.query(
        `UPDATE project_drafts
         SET ${updates.join(", ")}
         WHERE id = ? AND user_id = ?`,
        [...params, draftId, userId]
      );

      if (!result.affectedRows) {
        return res.status(404).json({ message: "Draft not found" });
      }

      const draft = await fetchDraftById(draftId, userId);
      res.json(draft);
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/:id",
  [
    param("id").isInt({ min: 1 }).withMessage("id must be numeric"),
    query("userId").optional().isInt({ min: 1 }).withMessage("userId must be numeric"),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const draftId = Number(req.params.id);
      const userId = req.query.userId ? Number(req.query.userId) : null;
      const conditions = ["id = ?"];
      const params = [draftId];
      if (userId) {
        conditions.push("user_id = ?");
        params.push(userId);
      }
      const [result] = await pool.query(`DELETE FROM project_drafts WHERE ${conditions.join(" AND ")}`, params);
      if (!result.affectedRows) {
        return res.status(404).json({ message: "Draft not found" });
      }
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
