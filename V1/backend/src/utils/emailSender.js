const nodemailer = require("nodemailer");

const SMTP_HOST = process.env.SMTP_HOST;
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASS = process.env.SMTP_PASS;
const SMTP_SECURE = process.env.SMTP_SECURE === "true";
const SMTP_FROM =
  process.env.SMTP_FROM || "Stories For You <no-reply@storiesforyou.com>";
const SMTP_REQUIRE_TLS = process.env.SMTP_REQUIRE_TLS === "true";
const SMTP_TEST_KEY = process.env.SMTP_TEST_API_KEY;
const DEBUG_EMAIL = process.env.EXPOSE_DEBUG_OTP === "true";

const hasSmtpConfig = Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS);

let transporter;
const getTransporter = () => {
  if (!transporter && hasSmtpConfig) {
    transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_SECURE,
      requireTLS: SMTP_REQUIRE_TLS,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    });
  }
  return transporter;
};

const formatRecipients = (value) => {
  if (!value) {
    return [];
  }
  const normalized = Array.isArray(value) ? value : [value];
  return normalized
    .map((recipient) => recipient?.toString().trim())
    .filter(Boolean);
};

async function sendEmail({ to, subject, text, html, from, attachments }) {
  const recipients = formatRecipients(to);
  if (!recipients.length) {
    throw new Error("No email recipients provided");
  }
  if (!subject) {
    throw new Error("Email subject is required");
  }

  const payload = {
    from: from || SMTP_FROM,
    to: recipients.join(", "),
    subject,
    text,
    html,
    attachments,
  };

  if (hasSmtpConfig) {
    const mailer = getTransporter();
    await mailer.sendMail(payload);
    console.info(`[Email] Sent to ${payload.to} via ${SMTP_HOST}`);
    return;
  }

  if (SMTP_TEST_KEY) {
    console.info(
      `[Email] Using SMTP test key ${SMTP_TEST_KEY} to send ${subject} to ${payload.to}`
    );
    console.info(text || html);
    return;
  }

  console.info(`[Email] Delivery skipped for ${payload.to}: ${subject}`);
  if (text && DEBUG_EMAIL) {
    console.info(`[Email] Message body: ${text}`);
  }
  if (html && DEBUG_EMAIL) {
    console.info(`[Email] HTML message body: ${html}`);
  }
}

module.exports = {
  sendEmail,
};
