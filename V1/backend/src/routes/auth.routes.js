const { Router } = require("express");
const { body } = require("express-validator");
const crypto = require("crypto");

const { pool } = require("../../config/db");
const validateRequest = require("../middleware/validateRequest");
const { storeOtp, verifyStoredOtp, OTP_EXPIRY_SECONDS } = require("../utils/otpStore");
const { storeEmailOtp, verifyEmailOtp, EMAIL_OTP_EXPIRY_SECONDS } = require("../utils/emailOtpStore");
const { sendOtpSms } = require("../utils/sendOtpSms");
const { sendOtpEmail } = require("../utils/sendOtpEmail");
const { markUserActive, getUserStateStatus } = require("../services/userState");

const router = Router();

const MOBILE_REGEX = /^\d{10}$/;
const USER_SELECT =
  "SELECT id, name, mobile_no, email_id, city, pincode, address, created_by, created_at FROM `user`";

router.post(
  "/otp/request",
  [
    body("mobile")
      .trim()
      .matches(MOBILE_REGEX)
      .withMessage("mobile must be a 10 digit number"),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const mobile = req.body.mobile;
      const otp = String(crypto.randomInt(100000, 1000000));
      const expiresAt = await storeOtp(mobile, otp);
      const { testApiUsername, testApiPassword } = req.body;
      await sendOtpSms({ mobile, otp, testApiUsername, testApiPassword });

      const payload = {
        message: "OTP sent successfully",
        expiresIn: OTP_EXPIRY_SECONDS,
        expiresAt,
      };
      if (process.env.NODE_ENV !== "production" && process.env.EXPOSE_DEBUG_OTP === "true") {
        payload.debugOtp = otp;
      }
      res.json(payload);
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/email-otp/request",
  [
    body("email").trim().isEmail().withMessage("email must be valid"),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const email = req.body.email.toLowerCase();
      const otp = String(crypto.randomInt(100000, 1000000));
      const expiresAt = await storeEmailOtp(email, otp);
      await sendOtpEmail({ email, otp });

      const payload = {
        message: "Email OTP sent successfully",
        expiresIn: EMAIL_OTP_EXPIRY_SECONDS,
        expiresAt,
      };
      if (process.env.NODE_ENV !== "production" && process.env.EXPOSE_DEBUG_OTP === "true") {
        payload.debugOtp = otp;
      }
      res.json(payload);
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/otp/verify",
  [
    body("mobile")
      .trim()
      .matches(MOBILE_REGEX)
      .withMessage("mobile must be a 10 digit number"),
    body("otp").trim().isLength({ min: 4, max: 8 }).withMessage("otp must be 4-8 digits"),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { mobile, otp } = req.body;
      const result = await verifyStoredOtp(mobile, otp);
      if (!result.valid) {
        const message =
          result.reason === "expired"
            ? "OTP expired. Please request a new one."
            : result.reason === "mismatch"
            ? "Invalid OTP. Please try again."
            : "OTP not found. Request a new OTP.";
        return res.status(400).json({ message });
      }

      const [rows] = await pool.query(`${USER_SELECT} WHERE mobile_no = ? LIMIT 1`, [mobile]);
      const user = rows.length ? rows[0] : null;
      if (user) {
        const stateStatus = (await getUserStateStatus(user.id)) || "active";
        if (stateStatus === "blocked") {
          return res.status(403).json({ message: "Account blocked. Contact support." });
        }
        await markUserActive(user.id);
      }
      res.json({
        existingUser: Boolean(user),
        user,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/email-otp/verify",
  [
    body("email").trim().isEmail().withMessage("email must be valid"),
    body("otp").trim().isLength({ min: 4, max: 8 }).withMessage("otp must be 4-8 digits"),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { email, otp } = req.body;
      const result = await verifyEmailOtp(email.toLowerCase(), otp);
      if (!result.valid) {
        const message =
          result.reason === "expired"
            ? "OTP expired. Please request a new one."
            : result.reason === "mismatch"
            ? "Invalid OTP. Please try again."
            : "OTP not found. Request a new OTP.";
        return res.status(400).json({ message });
      }
      const [rows] = await pool.query(`${USER_SELECT} WHERE email_id = ? LIMIT 1`, [email.toLowerCase()]);
      const user = rows.length ? rows[0] : null;
      if (user) {
        const stateStatus = (await getUserStateStatus(user.id)) || "active";
        if (stateStatus === "blocked") {
          return res.status(403).json({ message: "Account blocked. Contact support." });
        }
        await markUserActive(user.id);
      }
      res.json({
        existingUser: Boolean(user),
        user,
      });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
