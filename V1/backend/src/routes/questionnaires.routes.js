const { Router } = require("express");
const { body } = require("express-validator");

const { pool } = require("../../config/db");
const validateRequest = require("../middleware/validateRequest");
const requireAdminScope = require("../middleware/requireAdminScope");
const { ensureTable } = require("../utils/dbHelpers");

const router = Router();

async function ensureQuestionnaireTable() {
  await ensureTable(`
    CREATE TABLE IF NOT EXISTS occasion_questionnaire_submissions (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id BIGINT UNSIGNED NULL,
      occasion VARCHAR(64) NOT NULL,
      answers JSON NOT NULL,
      metadata JSON NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT occasion_questionnaire_user_fk FOREIGN KEY (user_id) REFERENCES \`user\`(id) ON DELETE SET NULL,
      INDEX occasion_questionnaire_user_idx (user_id),
      INDEX occasion_questionnaire_created_idx (created_at)
    )
  `);
}

ensureQuestionnaireTable().catch((error) =>
  console.error("Questionnaire table bootstrap failed", error),
);

router.get(
  "/admin",
  [requireAdminScope("data:read")],
  async (_req, res, next) => {
    try {
      const [rows] = await pool.query(
        `
        SELECT id, user_id, occasion, answers, metadata, created_at
        FROM occasion_questionnaire_submissions
        ORDER BY created_at DESC
        LIMIT 100
        `,
      );

      const normalized = rows.map((row) => ({
        ...row,
        answers: typeof row.answers === "string" ? JSON.parse(row.answers) : row.answers,
        metadata:
          typeof row.metadata === "string" ? JSON.parse(row.metadata) : row.metadata,
      }));

      res.json(normalized);
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  "/",
  [
    body("occasion")
      .trim()
      .notEmpty()
      .isLength({ max: 64 })
      .withMessage("occasion must be provided"),
    body("answers")
      .custom((value) => value && typeof value === "object" && !Array.isArray(value))
      .withMessage("answers must be an object"),
    body("userId").optional().isInt({ min: 1 }),
    body("metadata").optional(),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { occasion, answers, metadata } = req.body;
      const userId =
        req.body.userId !== undefined && req.body.userId !== null
          ? Number(req.body.userId)
          : null;

      const answersJson = JSON.stringify(answers);
      const metadataJson =
        metadata !== undefined && metadata !== null ? JSON.stringify(metadata) : null;

      const [result] = await pool.query(
        `
        INSERT INTO occasion_questionnaire_submissions (user_id, occasion, answers, metadata)
        VALUES (?, ?, ?, ?)
        `,
        [userId, occasion, answersJson, metadataJson],
      );

      res.status(201).json({
        id: result.insertId,
        user_id: userId,
        occasion,
        answers,
        metadata: metadata ?? null,
      });
    } catch (error) {
      next(error);
    }
  },
);

module.exports = router;
