const { Router } = require("express");
const { body } = require("express-validator");

const validateRequest = require("../middleware/validateRequest");
const { pool } = require("../../config/db");
const { ensureTable } = require("../utils/dbHelpers");
const { sendEmail } = require("../utils/emailSender");

const router = Router();

const ADMIN_RECIPIENTS =
  (process.env.CONTACT_ADMIN_EMAILS || "")
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);
const FALLBACK_ADMIN_RECIPIENT = "info@storiesforyou.com";
const resolvedAdminRecipients = ADMIN_RECIPIENTS.length
  ? ADMIN_RECIPIENTS
  : [FALLBACK_ADMIN_RECIPIENT];

const ADMIN_SUBJECT =
  process.env.CONTACT_ADMIN_SUBJECT || "Stories For You: New contact submission";
const USER_SUBJECT =
  process.env.CONTACT_USER_SUBJECT || "We received your message - Stories For You";
const CONTACT_FROM = process.env.CONTACT_FROM_EMAIL || process.env.SMTP_FROM;

async function ensureContactTable() {
  await ensureTable(`
    CREATE TABLE IF NOT EXISTS contact_messages (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      full_name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL,
      phone VARCHAR(64) NULL,
      subject VARCHAR(255) NOT NULL,
      message TEXT NOT NULL,
      source VARCHAR(64) NOT NULL DEFAULT 'contact_page',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

ensureContactTable().catch((error) =>
  console.error("Failed to ensure contact_messages table", error)
);

router.post(
  "/",
  [
    body("full_name").trim().notEmpty().withMessage("Full name is required"),
    body("email").trim().isEmail().withMessage("A valid email address is required"),
    body("phone").optional().trim(),
    body("subject").trim().notEmpty().withMessage("Subject is required"),
    body("message").trim().notEmpty().withMessage("Message is required"),
  ],
  validateRequest,
  async (req, res, next) => {
    const { full_name, email, phone, subject, message } = req.body;
    try {
      const [result] = await pool.query(
        `
        INSERT INTO contact_messages (full_name, email, phone, subject, message)
        VALUES (?, ?, ?, ?, ?)
      `,
        [full_name, email, phone || null, subject, message]
      );

      const adminBody = `
New contact form submission
---------------------------
Name: ${full_name}
Email: ${email}
Phone: ${phone || "N/A"}
Subject: ${subject}
Message:
${message}
`;

      const userBody = `
Hi ${full_name},

Thanks for reaching out to Stories For You! We have received your message and will reply shortly.

Your message:
"${message}"

Best regards,
Stories For You
`;

      const emailPromises = [
        sendEmail({
          to: resolvedAdminRecipients,
          from: CONTACT_FROM,
          subject: `${ADMIN_SUBJECT}: ${subject}`,
          text: adminBody,
        }),
        sendEmail({
          to: email,
          from: CONTACT_FROM,
          subject: USER_SUBJECT,
          text: userBody,
        }),
      ];

      await Promise.allSettled(emailPromises);

      res.status(201).json({
        id: result.insertId,
        message: "Thank you! Your message has been sent.",
      });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
