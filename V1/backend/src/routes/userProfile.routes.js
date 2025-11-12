const { Router } = require("express");
const { body, param, query } = require("express-validator");

const { pool } = require("../../config/db");
const validateRequest = require("../middleware/validateRequest");

const router = Router();

const USER_SELECT =
  "SELECT id, name, mobile_no AS mobile_no, email_id AS email_id, city, pincode, address, created_by AS created_by, created_at AS created_at FROM `user`";

const MOBILE_REGEX = /^\d{10}$/;

const optionalContactFields = [
  body("email_id")
    .optional({ nullable: true, checkFalsy: true })
    .isEmail()
    .withMessage("email_id must be valid"),
  body("city").optional({ nullable: true, checkFalsy: true }).isString(),
  body("pincode")
    .optional({ nullable: true, checkFalsy: true })
    .matches(/^\d{4,10}$/)
    .withMessage("pincode must be 4-10 digits"),
  body("address").optional({ nullable: true, checkFalsy: true }).isString(),
];

router.get(
  "/",
  [
    query("mobile")
      .notEmpty()
      .withMessage("mobile is required")
      .bail()
      .matches(MOBILE_REGEX)
      .withMessage("mobile must be 10 digits"),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const mobile = req.query.mobile;
      const [rows] = await pool.query(`${USER_SELECT} WHERE mobile_no = ? LIMIT 1`, [mobile]);
      if (!rows.length) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(rows[0]);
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
      const [rows] = await pool.query(`${USER_SELECT} WHERE id = ?`, [Number(req.params.id)]);
      if (!rows.length) {
        return res.status(404).json({ message: "User not found" });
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
    body("name").trim().notEmpty().withMessage("name is required"),
    body("mobile_no")
      .notEmpty()
      .withMessage("mobile_no is required")
      .bail()
      .matches(MOBILE_REGEX)
      .withMessage("mobile_no must be 10 digits"),
    ...optionalContactFields,
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { name, mobile_no, email_id = null, city = null, pincode = null, address = null } = req.body;
      const createdBy = "SFY";

      const [existing] = await pool.query("SELECT id FROM `user` WHERE mobile_no = ? LIMIT 1", [mobile_no]);
      if (existing.length) {
        return res.status(409).json({ message: "User with this mobile number already exists" });
      }

      const [result] = await pool.query(
        `INSERT INTO \`user\` (name, mobile_no, email_id, city, pincode, address, created_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [name, mobile_no, email_id, city, pincode, address, createdBy]
      );

      const [rows] = await pool.query(`${USER_SELECT} WHERE id = ?`, [result.insertId]);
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
    body("name").optional({ nullable: true, checkFalsy: true }).isString().withMessage("name must be text"),
    ...optionalContactFields,
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const userId = Number(req.params.id);
      const { name = null, email_id = null, city = null, pincode = null, address = null } = req.body;

      const [result] = await pool.query(
        `UPDATE \`user\`
         SET name = COALESCE(?, name),
             email_id = COALESCE(?, email_id),
             city = COALESCE(?, city),
             pincode = COALESCE(?, pincode),
             address = COALESCE(?, address)
         WHERE id = ?`,
        [name, email_id, city, pincode, address, userId]
      );

      if (!result.affectedRows) {
        return res.status(404).json({ message: "User not found" });
      }

      const [rows] = await pool.query(`${USER_SELECT} WHERE id = ?`, [userId]);
      res.json(rows[0]);
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
