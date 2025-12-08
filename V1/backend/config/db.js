const mysql = require("mysql2/promise");

const required = ["DB_HOST", "DB_PORT", "DB_USER", "DB_NAME"];
required.forEach((key) => {
  if (!process.env[key]) {
    console.warn(`Missing environment variable: ${key}`);
  }
});

const numberFromEnv = (key, fallback) => {
  const parsed = Number(process.env[key]);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const CONNECT_TIMEOUT_MS = numberFromEnv("DB_CONNECT_TIMEOUT_MS", 10000);
const MAX_CONNECT_RETRIES = Math.max(numberFromEnv("DB_CONNECT_RETRIES", 3), 1);
const RETRY_DELAY_MS = Math.max(numberFromEnv("DB_CONNECT_RETRY_DELAY_MS", 2000), 0);
const KEEP_ALIVE_INTERVAL_MS = Math.max(numberFromEnv("DB_KEEP_ALIVE_INITIAL_DELAY_MS", 300000), 0);

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASS || "",
  database: process.env.DB_NAME || "",
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_POOL_LIMIT || 10),
  queueLimit: 0,
  timezone: "+00:00",
  connectTimeout: CONNECT_TIMEOUT_MS,
});

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function pingConnection() {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
  } finally {
    connection.release();
  }
}

let keepAliveTimer = null;
let keepAliveFailureLogged = false;

function scheduleKeepAlive() {
  if (keepAliveTimer || KEEP_ALIVE_INTERVAL_MS <= 0) {
    return;
  }

  keepAliveTimer = setInterval(async () => {
    try {
      await pool.query("SELECT 1");
      keepAliveFailureLogged = false;
    } catch (error) {
      if (!keepAliveFailureLogged) {
        const detail = error?.code || error?.message || "Unknown keep-alive failure";
        console.warn(`Database keep-alive ping failed: ${detail}`);
        keepAliveFailureLogged = true;
      }
    }
  }, KEEP_ALIVE_INTERVAL_MS);

  if (typeof keepAliveTimer.unref === "function") {
    keepAliveTimer.unref();
  }
}

/**
 * Quickly verify that the database is reachable. Retries are applied for flaky networks.
 */
async function testConnection() {
  let attempt = 0;
  let lastError;

  while (attempt < MAX_CONNECT_RETRIES) {
    attempt += 1;
    try {
      await pingConnection();
      scheduleKeepAlive();
      return true;
    } catch (error) {
      lastError = error;
      if (attempt >= MAX_CONNECT_RETRIES) {
        throw error;
      }

      const detail = error?.code || error?.message || error;
      if (RETRY_DELAY_MS > 0) {
        console.warn(
          `Database connection attempt ${attempt} failed (${detail}). Retrying in ${RETRY_DELAY_MS}ms...`
        );
        await delay(RETRY_DELAY_MS);
      } else {
        console.warn(`Database connection attempt ${attempt} failed (${detail}). Retrying...`);
      }
    }
  }

  throw lastError;
}

/**
 * Helper to run a handler inside a SQL transaction.
 */
async function withTransaction(handler) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await handler(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  pool,
  testConnection,
  withTransaction,
};
