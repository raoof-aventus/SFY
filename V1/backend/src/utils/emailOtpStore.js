const crypto = require("crypto");
const { pool } = require("../../config/db");

const EMAIL_OTP_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS email_otps (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    otp_hash VARCHAR(128) NOT NULL,
    expires_at DATETIME NOT NULL,
    attempts INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
`;

const OTP_EXPIRY_SECONDS = Number(
  process.env.EMAIL_OTP_EXPIRY_SECONDS || process.env.OTP_EXPIRY_SECONDS || 300
);
const OTP_SECRET = process.env.OTP_SECRET || "stories-otp-secret";

let tableReadyPromise = null;

async function ensureTableReady() {
  if (!tableReadyPromise) {
    tableReadyPromise = pool
      .query(EMAIL_OTP_TABLE_SQL)
      .then(() => true)
      .catch((error) => {
        tableReadyPromise = null;
        throw error;
      });
  }
  return tableReadyPromise;
}

const hashOtp = (otp, target) =>
  crypto.createHash("sha256").update(`${otp}:${target}:${OTP_SECRET}`).digest("hex");

async function storeEmailOtp(email, otp) {
  await ensureTableReady();
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000);
  const otpHash = hashOtp(otp, email.toLowerCase());
  await pool.query(
    `INSERT INTO email_otps (email, otp_hash, expires_at, attempts, created_at)
     VALUES (?, ?, ?, 0, NOW())
     ON DUPLICATE KEY UPDATE otp_hash = VALUES(otp_hash), expires_at = VALUES(expires_at), attempts = 0, created_at = NOW()`,
    [email.toLowerCase(), otpHash, expiresAt]
  );
  return expiresAt;
}

async function verifyEmailOtp(email, otp) {
  await ensureTableReady();
  const [rows] = await pool.query(
    `SELECT otp_hash, expires_at, attempts FROM email_otps WHERE email = ? LIMIT 1`,
    [email.toLowerCase()]
  );
  if (!rows.length) {
    return { valid: false, reason: "not_found" };
  }
  const record = rows[0];
  if (new Date(record.expires_at) < new Date()) {
    await pool.query(`DELETE FROM email_otps WHERE email = ?`, [email.toLowerCase()]);
    return { valid: false, reason: "expired" };
  }
  const hashed = hashOtp(otp, email.toLowerCase());
  if (hashed !== record.otp_hash) {
    const attempts = (record.attempts || 0) + 1;
    await pool.query(`UPDATE email_otps SET attempts = ? WHERE email = ?`, [attempts, email.toLowerCase()]);
    return { valid: false, reason: "mismatch", attempts };
  }
  await pool.query(`DELETE FROM email_otps WHERE email = ?`, [email.toLowerCase()]);
  return { valid: true };
}

module.exports = {
  EMAIL_OTP_EXPIRY_SECONDS: OTP_EXPIRY_SECONDS,
  storeEmailOtp,
  verifyEmailOtp,
};
