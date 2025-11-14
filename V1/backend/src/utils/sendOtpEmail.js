const nodemailer = require("nodemailer");

const SMTP_HOST = process.env.SMTP_HOST;
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASS = process.env.SMTP_PASS;
const SMTP_SECURE = process.env.SMTP_SECURE === "true";
const SMTP_FROM =
  process.env.SMTP_FROM || "Stories For You <no-reply@storiesforyou.com>";
const SMTP_SUBJECT = process.env.SMTP_SUBJECT || "Stories For You OTP";
const SMTP_REQUIRE_TLS = process.env.SMTP_REQUIRE_TLS === "true";
const SMTP_TEST_KEY = process.env.SMTP_TEST_API_KEY;
const DEBUG_EMAIL = process.env.EXPOSE_DEBUG_OTP === "true";

const DEFAULT_TEMPLATE =
  "Dear Customer, Your OTP is {otp} for Stories For You. Please do not share this OTP. Regards";

const buildMessage = (otp) => DEFAULT_TEMPLATE.replace(/\{otp\}/gi, otp);

const hasSmtpConfig = Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS);

let transporter;
const getTransporter = () => {
  if (!transporter) {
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

async function sendOtpEmail({ email, otp }) {
  if (process.env.DISABLE_EMAIL_OTP === "true") {
    console.info(`[EMAIL OTP] Email delivery disabled. OTP for ${email}: ${otp}`);
    return;
  }
  const message = buildMessage(otp);
  if (hasSmtpConfig) {
    const mailer = getTransporter();
    await mailer.sendMail({
      from: SMTP_FROM,
      to: email,
      subject: SMTP_SUBJECT,
      text: message,
    });
    console.info(`[EMAIL OTP] Sent to ${email} via SMTP host ${SMTP_HOST}`);
  } else if (SMTP_TEST_KEY) {
    console.info(
      `[EMAIL OTP] Using SMTP test key ${SMTP_TEST_KEY} to deliver OTP to ${email}: ${otp}`
    );
  } else {
    console.info(`[EMAIL OTP] Send to ${email}: ${message}`);
  }
  if (DEBUG_EMAIL) {
    console.info(`[EMAIL OTP] Debug code for ${email}: ${otp}`);
  }
}

module.exports = {
  sendOtpEmail,
};
