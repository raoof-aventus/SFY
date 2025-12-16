const { Router } = require("express");
const { query } = require("express-validator");

const validateRequest = require("../middleware/validateRequest");
const { pool } = require("../../config/db");
const { safeQuery, safeSingle, ensureTable } = require("../utils/dbHelpers");

const router = Router();

async function ensureDashboardTables() {
  await ensureTable(`
    CREATE TABLE IF NOT EXISTS revenue_daily (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      date DATE NOT NULL UNIQUE,
      total_revenue DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      total_orders INT UNSIGNED NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS traffic_sources (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      source VARCHAR(128) NOT NULL,
      visits INT UNSIGNED NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);
}

ensureDashboardTables().catch((error) => console.error("Dashboard ensure failed", error));

router.get("/overview", async (_req, res, next) => {
  try {
    const [[usersCount]] = await pool.query("SELECT COUNT(*) AS count FROM `user`");
    const [[ordersCount]] = await pool.query("SELECT COUNT(*) AS count FROM orders");
    const [[revenueToday]] = await pool.query(
      "SELECT IFNULL(SUM(total_amount),0) AS revenue FROM orders WHERE DATE(created_at) = CURDATE()"
    );
    const [[pendingOrders]] = await pool.query(
      "SELECT COUNT(*) AS count FROM orders WHERE status IN ('pending', 'processing')"
    );

    const activeUsersRow = await safeSingle(
      "SELECT COUNT(*) AS count FROM user_admin_state WHERE status = 'active' AND is_online = 1",
      [],
      { count: 0 }
    );

    const [[newUsersToday]] = await pool
      .query("SELECT COUNT(*) AS count FROM `user` WHERE DATE(created_at) = CURDATE()");

    const lowStock = await safeQuery(
      `SELECT i.product_id, i.stock_quantity, i.low_stock_threshold, p.name AS product_name
       FROM inventory i
       INNER JOIN products p ON p.id = i.product_id
       WHERE i.stock_quantity < COALESCE(i.low_stock_threshold, 10)
       ORDER BY i.stock_quantity ASC
       LIMIT 10`,
      [],
      []
    );

    res.json({
      totalUsers: Number(usersCount?.count || 0),
      activeUsers: Number(activeUsersRow?.count || 0),
      newUsersToday: Number(newUsersToday?.count || 0),
      totalOrders: Number(ordersCount?.count || 0),
      revenueToday: Number(revenueToday?.revenue || 0),
      pendingOrders: Number(pendingOrders?.count || 0),
      lowStockAlerts: lowStock.length,
      lowStockProducts: lowStock.map((item) => ({
        product_id: item.product_id,
        stock_quantity: item.stock_quantity,
        low_stock_threshold: item.low_stock_threshold,
        products: { name: item.product_name },
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.get(
  "/sales",
  [query("period").optional().isIn(["daily", "weekly", "monthly"])],
  validateRequest,
  async (req, res, next) => {
    try {
      const period = req.query.period || "daily";
      const rangeMap = {
        daily: { unit: "DAY", amount: 30, format: "%Y-%m-%d" },
        weekly: { unit: "WEEK", amount: 12, format: "%x-W%v" },
        monthly: { unit: "MONTH", amount: 12, format: "%Y-%m" },
      };
      const { unit, amount, format } = rangeMap[period];

      const rows = await safeQuery(
        `
        SELECT DATE_FORMAT(created_at, '${format}') AS date,
               SUM(total_amount) AS total_revenue,
               COUNT(*) AS total_orders
        FROM orders
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL ${amount} ${unit})
        GROUP BY DATE_FORMAT(created_at, '${format}')
        ORDER BY MIN(created_at)
        `,
        [],
        []
      );

      res.json(rows);
    } catch (error) {
      next(error);
    }
  }
);

router.get("/traffic-sources", async (_req, res, next) => {
  try {
    const rows = await safeQuery(
      `
      SELECT
        'IN' AS country,
        COALESCE(state.location_state, 'Unknown') AS state,
        COUNT(*) AS user_count
      FROM \`user\` u
      LEFT JOIN user_admin_state state ON state.user_id = u.id
      GROUP BY COALESCE(state.location_state, 'Unknown')
      ORDER BY user_count DESC
      LIMIT 8
      `,
      [],
      []
    );
    res.json(
      rows.map((row) => ({
        country: row.country,
        state: row.state,
        user_count: Number(row.user_count || 0),
      }))
    );
  } catch (error) {
    next(error);
  }
});

module.exports = router;
