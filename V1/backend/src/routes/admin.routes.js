const { Router } = require("express");
const { body, param } = require("express-validator");

const validateRequest = require("../middleware/validateRequest");
const requireAdminAuth = require("../middleware/requireAdminAuth");
const { pool } = require("../../config/db");
const {
  ensureAdminAccessReady,
  AdminAuthError,
  loginAdmin,
  logoutSessionByToken,
  listAdminUsers,
  listAdminRoles,
  listAdminPermissions,
  fetchAdminAccess,
} = require("../services/adminAccess");

const router = Router();

ensureAdminAccessReady().catch((error) => console.error("Admin tables ensure failed", error));

router.post(
  "/auth/login",
  [body("email").trim().isEmail(), body("password").isLength({ min: 6 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const session = await loginAdmin(req.body.email, req.body.password, {
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"] || "unknown",
      });
      res.json(session);
    } catch (error) {
      if (error instanceof AdminAuthError) {
        return res.status(error.status).json({ message: error.message });
      }
      next(error);
    }
  }
);

router.post("/auth/logout", requireAdminAuth, async (req, res, next) => {
  try {
    await logoutSessionByToken(req.adminSession.token);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

router.get("/auth/session", requireAdminAuth, (req, res) => {
  res.json(req.adminSession);
});

router.get("/auth/access", requireAdminAuth, async (req, res, next) => {
  try {
    const access = await fetchAdminAccess(req.adminSession.admin.id);
    res.json(access);
  } catch (error) {
    next(error);
  }
});

router.use(requireAdminAuth);

router.get("/users", async (_req, res, next) => {
  try {
    const users = await listAdminUsers();
    res.json(users);
  } catch (error) {
    next(error);
  }
});

router.get("/roles", async (_req, res, next) => {
  try {
    const roles = await listAdminRoles();
    res.json(roles);
  } catch (error) {
    next(error);
  }
});

router.get("/permissions", async (_req, res, next) => {
  try {
    const permissions = await listAdminPermissions();
    res.json(permissions);
  } catch (error) {
    next(error);
  }
});

router.post(
  "/users/:id/roles",
  [param("id").isInt({ min: 1 }), body("roleId").isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const adminUserId = Number(req.params.id);
      const { roleId } = req.body;

      await pool.query(
        `
        INSERT INTO admin_user_roles (admin_user_id, role_id)
        VALUES (?, ?)
        ON DUPLICATE KEY UPDATE created_at = created_at
        `,
        [adminUserId, roleId]
      );

      res.status(201).json({ success: true });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
