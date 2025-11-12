const crypto = require("crypto");
const { pool } = require("../../config/db");

const OTP_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS user_otps (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mobile_no VARCHAR(20) NOT NULL UNIQUE,
    otp_hash VARCHAR(128) NOT NULL,
    expires_at DATETIME NOT NULL,
    attempts INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
`;

const OTP_EXPIRY_SECONDS = Number(process.env.OTP_EXPIRY_SECONDS || 300);
const OTP_SECRET = process.env.OTP_SECRET || "stories-otp-secret";

let tableReadyPromise = null;

async function ensureTableReady() {
  if (!tableReadyPromise) {
    tableReadyPromise = pool
      .query(OTP_TABLE_SQL)
      .then(() => true)
      .catch((error) => {
        tableReadyPromise = null;
        throw error;
      });
  }
  return tableReadyPromise;
}

const hashOtp = (otp, mobile) =>
  crypto.createHash("sha256").update(`${otp}:${mobile}:${OTP_SECRET}`).digest("hex");

async function storeOtp(mobile, otp) {
  await ensureTableReady();
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000);
  const otpHash = hashOtp(otp, mobile);
  await pool.query(
    `INSERT INTO user_otps (mobile_no, otp_hash, expires_at, attempts, created_at)
     VALUES (?, ?, ?, 0, NOW())
     ON DUPLICATE KEY UPDATE otp_hash = VALUES(otp_hash), expires_at = VALUES(expires_at), attempts = 0, created_at = NOW()`,
    [mobile, otpHash, expiresAt]
  );
  return expiresAt;
}

async function verifyStoredOtp(mobile, otp) {
  await ensureTableReady();
  const [rows] = await pool.query(
    `SELECT otp_hash, expires_at, attempts FROM user_otps WHERE mobile_no = ? LIMIT 1`,
    [mobile]
  );
  if (!rows.length) {
    return { valid: false, reason: "not_found" };
  }
  const record = rows[0];
  if (new Date(record.expires_at) < new Date()) {
    await pool.query(`DELETE FROM user_otps WHERE mobile_no = ?`, [mobile]);
    return { valid: false, reason: "expired" };
  }
  const hashed = hashOtp(otp, mobile);
  if (hashed !== record.otp_hash) {
    const attempts = (record.attempts || 0) + 1;
    await pool.query(`UPDATE user_otps SET attempts = ? WHERE mobile_no = ?`, [attempts, mobile]);
    return { valid: false, reason: "mismatch", attempts };
  }
  await pool.query(`DELETE FROM user_otps WHERE mobile_no = ?`, [mobile]);
  return { valid: true };
}

module.exports = {
  OTP_EXPIRY_SECONDS,
  storeOtp,
  verifyStoredOtp,
};
