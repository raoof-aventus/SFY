const { pool } = require("../../config/db");

async function ensureTable(createSql) {
  try {
    await pool.query(createSql);
  } catch (error) {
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
  const columnList = normalizeColumnInput(columns);
  if (!columnList.length) {
    console.warn(`Skipping index ${indexName} on ${tableName}: no columns provided`);
    return;
  }

  const placeholderList = columnList.map(() => "?").join(", ");
  const [columnMetaRows] = await pool.query(
    `
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = ?
      AND column_name IN (${placeholderList})
    `,
    [tableName, ...columnList]
  );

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
