const { pool } = require("../../config/db");

const RESOURCE_LIMIT_ERRORS = new Set(["ER_USER_LIMIT_REACHED", "ER_TOO_MANY_USER_CONNECTIONS"]);
const schemaBootstrapEnabled = (process.env.ENABLE_SCHEMA_BOOTSTRAP || "").toLowerCase() !== "false";

let bootstrapDisabledLogged = false;
let resourceLimitLogged = false;

function shouldSkipBootstrap() {
  if (schemaBootstrapEnabled) {
    return false;
  }

  if (!bootstrapDisabledLogged) {
    console.info("Schema bootstrap disabled via ENABLE_SCHEMA_BOOTSTRAP=false");
    bootstrapDisabledLogged = true;
  }
  return true;
}

function isResourceLimitError(error) {
  return Boolean(error && RESOURCE_LIMIT_ERRORS.has(error.code));
}

function logResourceLimitOnce(error, context) {
  if (resourceLimitLogged) {
    return;
  }

  const detail = error?.message || error?.sqlMessage || "Resource limit reached";
  console.warn(`Skipping schema bootstrap for ${context}: ${detail}`);
  resourceLimitLogged = true;
}

async function ensureTable(createSql) {
  if (shouldSkipBootstrap()) {
    return false;
  }

  try {
    await pool.query(createSql);
    return true;
  } catch (error) {
    if (isResourceLimitError(error)) {
      logResourceLimitOnce(error, "table");
      return false;
    }

    console.error("Failed to ensure table", error);
    throw error;
  }
}

function normalizeColumnInput(columns) {
  return columns
    .split(",")
    .map((column) => column.replace(/`/g, "").trim())
    .filter(Boolean);
}

async function ensureIndex(tableName, indexName, columns) {
  if (shouldSkipBootstrap()) {
    return false;
  }

  const columnList = normalizeColumnInput(columns);
  if (!columnList.length) {
    console.warn(`Skipping index ${indexName} on ${tableName}: no columns provided`);
    return;
  }

  const placeholderList = columnList.map(() => "?").join(", ");
  let columnMetaRows;
  try {
    [columnMetaRows] = await pool.query(
      `
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = DATABASE()
        AND table_name = ?
        AND column_name IN (${placeholderList})
      `,
      [tableName, ...columnList]
    );
  } catch (error) {
    if (isResourceLimitError(error)) {
      logResourceLimitOnce(error, `index ${indexName}`);
      return false;
    }
    throw error;
  }

  const existingColumns = new Set(columnMetaRows.map((row) => (row.column_name || "").toLowerCase()));
  const missingColumns = columnList.filter((column) => !existingColumns.has(column.toLowerCase()));

  if (missingColumns.length) {
    console.warn(
      `Skipping index ${indexName} on ${tableName}: missing column(s) ${missingColumns.join(", ")}`
    );
    return;
  }

  const statement = `CREATE INDEX \`${indexName}\` ON \`${tableName}\` (${columns})`;
  try {
    await pool.query(statement);
  } catch (error) {
    if (error.code === "ER_DUP_KEYNAME") {
      return;
    }
    if (isResourceLimitError(error)) {
      logResourceLimitOnce(error, `index ${indexName}`);
      return false;
    }
    console.error(`Failed to ensure index ${indexName} on ${tableName}`, error);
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
  ensureIndex,
  safeQuery,
  safeSingle,
};
