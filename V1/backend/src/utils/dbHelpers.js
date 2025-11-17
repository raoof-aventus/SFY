const { pool } = require("../../config/db");

async function ensureTable(createSql) {
  try {
    await pool.query(createSql);
  } catch (error) {
    console.error("Failed to ensure table", error);
    throw error;
  }
}

async function safeQuery(sql, params = [], fallback = []) {
  try {
    const [rows] = await pool.query(sql, params);
    return rows;
  } catch (error) {
    console.error("SQL error:", error.message);
    return Array.isArray(fallback) ? fallback : fallback;
  }
}

async function safeSingle(sql, params = [], fallback = null) {
  const rows = await safeQuery(sql, params, []);
  return rows[0] ?? fallback;
}

module.exports = {
  pool,
  ensureTable,
  safeQuery,
  safeSingle,
};
