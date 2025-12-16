const { pool } = require("../../config/db");

const IDLE_INTERVAL_EXPRESSION = "DATE_SUB(NOW(), INTERVAL 30 DAY)";

async function markIdleUsersInactive() {
  await pool.query(
    `
    UPDATE user_admin_state
    SET status = 'inactive', updated_at = CURRENT_TIMESTAMP
    WHERE status != 'blocked'
      AND (last_seen_at IS NULL OR last_seen_at < ${IDLE_INTERVAL_EXPRESSION})
    `
  );
}

async function getUserStateStatus(userId) {
  const [rows] = await pool.query("SELECT status FROM user_admin_state WHERE user_id = ? LIMIT 1", [userId]);
  if (!rows.length) return null;
  return rows[0].status;
}

async function markUserActive(userId) {
  await pool.query(
    `
    INSERT INTO user_admin_state (user_id, status, is_online, last_seen_at, updated_at)
    VALUES (?, 'active', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    ON DUPLICATE KEY UPDATE
      is_online = 1,
      last_seen_at = CURRENT_TIMESTAMP,
      status = CASE WHEN status = 'blocked' THEN 'blocked' ELSE 'active' END,
      updated_at = CURRENT_TIMESTAMP
    `,
    [userId]
  );
}

module.exports = {
  markIdleUsersInactive,
  getUserStateStatus,
  markUserActive,
};
