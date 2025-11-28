const { sendEmail } = require("./emailSender");

const SMTP_SUBJECT = process.env.SMTP_SUBJECT || "Stories For You OTP";
const DEBUG_EMAIL = process.env.EXPOSE_DEBUG_OTP === "true";
const DEFAULT_TEMPLATE =
  "Dear Customer, Your OTP is {otp} for Stories For You. Please do not share this OTP. Regards";

const buildMessage = (otp) => DEFAULT_TEMPLATE.replace(/\{otp\}/gi, otp);

async function sendOtpEmail({ email, otp }) {
  if (process.env.DISABLE_EMAIL_OTP === "true") {
    console.info(`[EMAIL OTP] Email delivery disabled. OTP for ${email}: ${otp}`);
    return;
  }
  const message = buildMessage(otp);
  await sendEmail({
    to: email,
    subject: SMTP_SUBJECT,
    text: message,
  });
  if (DEBUG_EMAIL) {
    console.info(`[EMAIL OTP] Debug code for ${email}: ${otp}`);
  }
}

module.exports = {
  sendOtpEmail,
};
