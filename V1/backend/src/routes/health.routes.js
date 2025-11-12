const { Router } = require("express");
const { testConnection } = require("../../config/db");

const router = Router();

router.get("/", async (_req, res, next) => {
  try {
    await testConnection();
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: "reachable",
    });
  } catch (error) {
    error.status = 503;
    next(error);
  }
});

module.exports = router;
