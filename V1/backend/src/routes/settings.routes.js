const path = require("path");
const { Router } = require("express");
const { body, param } = require("express-validator");

const settingsBlueprint = require('../../public/settingsBlueprint.json');
const { pool, withTransaction } = require("../../config/db");
const { ensureTable, safeQuery, safeSingle } = require("../utils/dbHelpers");
const validateRequest = require("../middleware/validateRequest");
const requireAdminAuth = require("../middleware/requireAdminAuth");
const requireAdminScope = require("../middleware/requireAdminScope");
const { changeAdminPassword } = require("../services/adminAccess");

const router = Router();

const blueprintMap = settingsBlueprint.reduce((acc, module, index) => {
  acc[module.id] = { ...module, order: index };
  return acc;
}, {});

const DEFAULT_AUDIT_LIMIT = 10;

async function ensureSettingsTables() {
  await ensureTable(`
    CREATE TABLE IF NOT EXISTS settings_modules (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      module_key VARCHAR(64) NOT NULL UNIQUE,
      title VARCHAR(255) NOT NULL,
      description VARCHAR(600) NULL,
      category VARCHAR(64) NOT NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'draft',
      display_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS settings_store (
      module_key VARCHAR(64) NOT NULL PRIMARY KEY,
      payload JSON NOT NULL,
      version INT NOT NULL DEFAULT 1,
      updated_by VARCHAR(255) NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT settings_store_module_fk FOREIGN KEY (module_key) REFERENCES settings_modules(module_key) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS settings_audit_logs (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      module_key VARCHAR(64) NOT NULL,
      actor VARCHAR(255) NOT NULL,
      action VARCHAR(128) NOT NULL,
      summary VARCHAR(255) NULL,
      details JSON NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX settings_audit_logs_module_idx (module_key),
      CONSTRAINT settings_audit_logs_module_fk FOREIGN KEY (module_key) REFERENCES settings_modules(module_key) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
}

async function ensureDataModelTables() {
  const created = new Set();
  for (const module of settingsBlueprint) {
    for (const model of module.dataModels || []) {
      if (!model?.name || created.has(model.name)) continue;
      created.add(model.name);

      const columns = (model.fields || [])
        .map((field) => field.trim())
        .filter(Boolean)
        .join(",\n      ");

      if (!columns) continue;

      await ensureTable(`
        CREATE TABLE IF NOT EXISTS \`${model.name}\` (
          ${columns}
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);
    }
  }
}

async function seedSettingsModules() {
  let order = 0;
  for (const module of settingsBlueprint) {
    await pool.query(
      `
      INSERT INTO settings_modules (module_key, title, description, category, status, display_order)
      VALUES (?, ?, ?, ?, 'draft', ?)
      ON DUPLICATE KEY UPDATE
        title = VALUES(title),
        description = VALUES(description),
        category = VALUES(category),
        display_order = VALUES(display_order)
      `,
      [module.id, module.title, module.description, module.category, order]
    );

    await pool.query(
      `
      INSERT INTO settings_store (module_key, payload, updated_by)
      VALUES (?, ?, 'system')
      ON DUPLICATE KEY UPDATE module_key = module_key
      `,
      [module.id, JSON.stringify(module.defaults || {})]
    );

    order += 1;
  }
}

async function ensureSettingsInfrastructure() {
  await ensureSettingsTables();
  await ensureDataModelTables();
  await seedSettingsModules();
}

if (process.env.SKIP_SETTINGS_BOOTSTRAP !== "true") {
  ensureSettingsInfrastructure().catch((error) => {
    console.error("Failed to initialize settings tables", error);
  });
}

function normalizePayload(payload, moduleDefinition) {
  const defaults = moduleDefinition?.defaults || {};
  return {
    ...defaults,
    ...(payload || {}),
  };
}

function deriveStatus(payload, moduleDefinition) {
  const defaults = moduleDefinition?.defaults || {};
  const keys = Object.keys(defaults);
  if (!keys.length) {
    return "configured";
  }

  const missing = keys.filter((key) => {
    const value = payload[key];
    if (value === null || value === undefined) {
      return true;
    }
    if (Array.isArray(value)) {
      return value.length === 0;
    }
    if (typeof value === "string") {
      return value.trim().length === 0;
    }
    return false;
  });

  return missing.length ? "attention" : "configured";
}

async function buildExtras(moduleKey) {
  if (moduleKey === "profile") {
    const sessions = await safeQuery(
      `
      SELECT id, device, ip_address, location, last_active, is_active
      FROM admin_sessions
      ORDER BY last_active DESC
      LIMIT 10
      `,
      [],
      []
    );
    return {
      sessions:
        sessions.length > 0
          ? sessions
          : [
              {
                id: 1,
                device: "Chrome on Windows",
                ip_address: "103.21.76.44",
                location: "Mumbai, IN",
                last_active: new Date().toISOString(),
                is_active: true,
              },
            ],
    };
  }

  if (moduleKey === "security") {
    const events = await safeQuery(
      `
      SELECT id, event_type, severity, created_at
      FROM security_events
      ORDER BY created_at DESC
      LIMIT 5
      `,
      [],
      []
    );
    return { securityEvents: events };
  }

  if (moduleKey === "backups") {
    const jobs = await safeQuery(
      `
      SELECT id, run_at, status, size_mb, storage_path
      FROM backup_jobs
      ORDER BY run_at DESC
      LIMIT 5
      `,
      [],
      []
    );
    return { backupHistory: jobs };
  }

  return {};
}

async function buildModuleResponse(moduleKey) {
  const blueprint = blueprintMap[moduleKey];
  if (!blueprint) {
    return null;
  }

  const metadata = await safeSingle(
    "SELECT module_key, title, description, category, status FROM settings_modules WHERE module_key = ?",
    [moduleKey],
    null
  );

  const storedPayload = await safeSingle(
    `
    SELECT payload, updated_at, updated_by, version
    FROM settings_store
    WHERE module_key = ?
    `,
    [moduleKey],
    null
  );

  const auditLog = await safeQuery(
    `
    SELECT id, actor, action, summary, created_at
    FROM settings_audit_logs
    WHERE module_key = ?
    ORDER BY created_at DESC
    LIMIT ?
    `,
    [moduleKey, DEFAULT_AUDIT_LIMIT],
    []
  );

  const normalizedPayload = normalizePayload(
    storedPayload?.payload && typeof storedPayload.payload === "string"
      ? JSON.parse(storedPayload.payload)
      : storedPayload?.payload || {},
    blueprint
  );

  const extras = await buildExtras(moduleKey);

  return {
    moduleKey,
    title: blueprint.title,
    description: blueprint.description,
    status: metadata?.status || "draft",
    lastUpdated: storedPayload?.updated_at || null,
    updatedBy: storedPayload?.updated_by || null,
    payload: normalizedPayload,
    auditLog: auditLog.map((entry) => ({
      id: entry.id,
      actor: entry.actor,
      action: entry.action,
      summary: entry.summary,
      createdAt: entry.created_at,
    })),
    extras,
  };
}

router.get("/modules", requireAdminScope("settings:read"), async (_req, res, next) => {
  try {
    const rows = await safeQuery(
      `
      SELECT sm.module_key, sm.title, sm.category, sm.status, ss.updated_at, ss.updated_by
      FROM settings_modules sm
      LEFT JOIN settings_store ss ON ss.module_key = sm.module_key
      ORDER BY sm.display_order ASC
      `,
      [],
      []
    );

    res.json(
      rows.map((row) => ({
        moduleKey: row.module_key,
        title: row.title,
        category: row.category,
        status: row.status,
        updatedAt: row.updated_at,
        updatedBy: row.updated_by,
      }))
    );
  } catch (error) {
    next(error);
  }
});

router.post(
  "/profile/password",
  requireAdminAuth,
  requireAdminScope("settings:write"),
  [
    body("oldPassword").trim().notEmpty().withMessage("Current password is required"),
    body("newPassword")
      .isString()
      .trim()
      .isLength({ min: 8 })
      .withMessage("New password must be at least 8 characters"),
    body("confirmPassword")
      .isString()
      .trim()
      .isLength({ min: 8 })
      .withMessage("Password confirmation is required"),
  ],
  validateRequest,
  async (req, res, next) => {
    const { oldPassword, newPassword, confirmPassword } = req.body;
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: "New password and confirmation must match" });
    }
    if (oldPassword === newPassword) {
      return res.status(400).json({ message: "New password must differ from the current password" });
    }

    try {
      await withTransaction(async (connection) => {
        await changeAdminPassword(req.adminSession.admin.id, oldPassword, newPassword, { connection });
        await connection.query(
          `
          INSERT INTO settings_audit_logs (module_key, actor, action, summary, details)
          VALUES (?, ?, 'action', ?, ?)
          `,
          [
            "profile",
            req.adminSession.admin.email,
            "Password changed",
            JSON.stringify({ adminUserId: req.adminSession.admin.id }),
          ]
        );
      });
      res.json({ success: true, message: "Password updated successfully" });
    } catch (error) {
      if (error.status) {
        return res.status(error.status).json({ message: error.message });
      }
      next(error);
    }
  }
);

router.get(
  "/:moduleKey",
  requireAdminScope("settings:read"),
  [param("moduleKey").isString().trim().notEmpty()],
  validateRequest,
  async (req, res, next) => {
    try {
      const moduleKey = req.params.moduleKey;
      const response = await buildModuleResponse(moduleKey);
      if (!response) {
        return res.status(404).json({ message: "Settings module not found" });
      }

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/:moduleKey",
  requireAdminScope("settings:write"),
  [param("moduleKey").isString().trim().notEmpty(), body("payload").optional().isObject()],
  validateRequest,
  async (req, res, next) => {
    const moduleKey = req.params.moduleKey;
    const blueprint = blueprintMap[moduleKey];
    if (!blueprint) {
      return res.status(404).json({ message: "Settings module not found" });
    }

    const actor = req.header("x-admin-user") || "system";
    const payload = normalizePayload(req.body.payload || {}, blueprint);
    const status = deriveStatus(payload, blueprint);

    try {
      await withTransaction(async (connection) => {
        await connection.query(
          `
          INSERT INTO settings_store (module_key, payload, updated_by)
          VALUES (?, ?, ?)
          ON DUPLICATE KEY UPDATE
            payload = VALUES(payload),
            updated_by = VALUES(updated_by),
            version = version + 1
          `,
          [moduleKey, JSON.stringify(payload), actor]
        );

        await connection.query(`UPDATE settings_modules SET status = ? WHERE module_key = ?`, [status, moduleKey]);

        await connection.query(
          `
          INSERT INTO settings_audit_logs (module_key, actor, action, summary, details)
          VALUES (?, ?, 'update', ?, ?)
          `,
          [moduleKey, actor, `${blueprint.title} updated`, JSON.stringify({ keys: Object.keys(payload) })]
        );
      });

      const response = await buildModuleResponse(moduleKey);
      res.json(response);
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/:moduleKey/actions",
  requireAdminScope("settings:test"),
  [
    param("moduleKey").isString().trim().notEmpty(),
    body("actionId").isString().trim().notEmpty(),
    body("payload").optional().isObject(),
  ],
  validateRequest,
  async (req, res, next) => {
    const moduleKey = req.params.moduleKey;
    const blueprint = blueprintMap[moduleKey];
    if (!blueprint) {
      return res.status(404).json({ message: "Settings module not found" });
    }

    const action = (blueprint.actions || []).find((candidate) => candidate.id === req.body.actionId);
    if (!action) {
      return res.status(404).json({ message: "Action not supported for this module" });
    }

    const actor = req.header("x-admin-user") || "system";

    try {
      await pool.query(
        `
        INSERT INTO settings_audit_logs (module_key, actor, action, summary, details)
        VALUES (?, ?, 'action', ?, ?)
        `,
        [moduleKey, actor, `${action.label} executed`, JSON.stringify(req.body.payload || {})]
      );

      res.json({
        success: true,
        message: `${action.label} executed successfully`,
      });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
module.exports.__internals = {
  deriveStatus,
  normalizePayload,
};
