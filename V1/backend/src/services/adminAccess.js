const crypto = require("crypto");

const { pool } = require("../../config/db");
const { ensureTable } = require("../utils/dbHelpers");

const SESSION_TTL_HOURS = Number(process.env.ADMIN_SESSION_TTL_HOURS || 12);
const SHOULD_SEED = process.env.SKIP_ADMIN_SEED !== "true";

const FEATURE_CATALOG = [
  { id: "dashboard", label: "Dashboard", description: "High level KPIs and health of the business.", path: "dashboard", icon: "Home", navOrder: 1 },
  { id: "users", label: "User Management", description: "Manage customer profiles and account states.", path: "users", icon: "Users", navOrder: 2 },
  { id: "orders", label: "Orders", description: "Track, update, and prioritize orders in flight.", path: "orders", icon: "ShoppingCart", navOrder: 3 },
  { id: "payments", label: "Payments", description: "Refunds, payouts, and reconciliation workflows.", path: "payments", icon: "DollarSign", navOrder: 4 },
  { id: "support", label: "Support Tickets", description: "Assist users and keep SLAs on track.", path: "support", icon: "MessageSquare", navOrder: 5 },
  { id: "activity", label: "User Activity", description: "Audit sessions, logins, and policy sensitive actions.", path: "activity", icon: "Activity", navOrder: 6 },
  { id: "marketing", label: "Marketing", description: "Campaigns, coupons, and engagement flows.", path: "marketing", icon: "Megaphone", navOrder: 7 },
  { id: "reviews", label: "Reviews", description: "Moderate community generated reviews.", path: "reviews", icon: "Star", navOrder: 8 },
  { id: "cms", label: "CMS", description: "Static pages, banners, and editorial content.", path: "cms", icon: "FileText", navOrder: 9 },
  { id: "roles", label: "Roles & Permissions", description: "Access control for administrator accounts.", path: "roles", icon: "Shield", navOrder: 10 },
  { id: "settings", label: "Settings", description: "Platform configuration and experiments.", path: "settings", icon: "Settings", navOrder: 11 },
];

const ROLE_CATALOG = [
  {
    name: "SuperAdmin",
    description: "Full access to every module and permission.",
    is_system_role: 1,
    features: FEATURE_CATALOG.map((feature) => feature.id),
  },
  {
    name: "Manager",
    description: "Operational owner for day-to-day business metrics.",
    is_system_role: 1,
    features: ["dashboard", "users", "orders", "payments", "support", "activity", "marketing", "reviews", "cms"],
  },
  {
    name: "Support",
    description: "Customer experience specialists handling communication.",
    is_system_role: 1,
    features: ["dashboard", "users", "support", "activity", "orders"],
  },
];

const ADMIN_SEED = [
  {
    full_name: "Sophia Reyes",
    email: "superadmin@sfy.com",
    password: process.env.SFY_SUPERADMIN_PASSWORD || "supersecure",
    roles: ["SuperAdmin"],
  },
  {
    full_name: "Liam Patel",
    email: "manager@sfy.com",
    password: process.env.SFY_MANAGER_PASSWORD || "managerpass",
    roles: ["Manager"],
  },
  {
    full_name: "Noah Bennett",
    email: "support@sfy.com",
    password: process.env.SFY_SUPPORT_PASSWORD || "supportpass",
    roles: ["Support"],
  },
];

class AdminAuthError extends Error {
  constructor(message, status = 401) {
    super(message);
    this.name = "AdminAuthError";
    this.status = status;
  }
}

const parseMetadata = (raw) => {
  if (!raw) return null;
  if (typeof raw === "object") return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const hashPassword = (password, salt = crypto.randomBytes(16).toString("hex")) => {
  const iterations = 120000;
  const keyLength = 64;
  const digest = "sha512";
  const hashed = crypto.pbkdf2Sync(password, salt, iterations, keyLength, digest).toString("hex");
  return { hash: hashed, salt };
};

const verifyPassword = (password, hash, salt) => {
  if (!hash || !salt) return false;
  const { hash: computedHash } = hashPassword(password, salt);
  return crypto.timingSafeEqual(Buffer.from(computedHash, "hex"), Buffer.from(hash, "hex"));
};

const normalizeEmail = (value) => value.trim().toLowerCase();

async function columnExists(tableName, columnName) {
  const [rows] = await pool.query(
    `
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = ?
      AND column_name = ?
    LIMIT 1
    `,
    [tableName, columnName]
  );
  return rows.length > 0;
}

async function ensureAdminAccessReady() {
  await ensureTable(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      full_name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password_hash TEXT NULL,
      password_salt TEXT NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      last_login TIMESTAMP NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS admin_roles (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(128) NOT NULL UNIQUE,
      description VARCHAR(255) NULL,
      is_system_role TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS admin_permissions (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(128) NOT NULL,
      resource VARCHAR(128) NOT NULL,
      action VARCHAR(32) NOT NULL,
      description VARCHAR(255) NULL,
      metadata JSON NULL,
      UNIQUE KEY admin_permissions_resource_action_unique (resource, action)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS admin_user_roles (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      admin_user_id BIGINT UNSIGNED NOT NULL,
      role_id BIGINT UNSIGNED NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT admin_user_roles_user_fk FOREIGN KEY (admin_user_id) REFERENCES admin_users(id) ON DELETE CASCADE,
      CONSTRAINT admin_user_roles_role_fk FOREIGN KEY (role_id) REFERENCES admin_roles(id) ON DELETE CASCADE,
      UNIQUE KEY admin_user_role_unique (admin_user_id, role_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS admin_role_permissions (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      role_id BIGINT UNSIGNED NOT NULL,
      permission_id BIGINT UNSIGNED NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT admin_role_permissions_role_fk FOREIGN KEY (role_id) REFERENCES admin_roles(id) ON DELETE CASCADE,
      CONSTRAINT admin_role_permissions_permission_fk FOREIGN KEY (permission_id) REFERENCES admin_permissions(id) ON DELETE CASCADE,
      UNIQUE KEY admin_role_permission_unique (role_id, permission_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS admin_sessions (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      admin_user_id BIGINT UNSIGNED NOT NULL,
      token CHAR(96) NOT NULL UNIQUE,
      metadata JSON NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      expires_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      revoked_at TIMESTAMP NULL,
      CONSTRAINT admin_sessions_user_fk FOREIGN KEY (admin_user_id) REFERENCES admin_users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  if (await columnExists("admin_sessions", "expires_at")) {
    await pool.query(
      `
      UPDATE admin_sessions
      SET expires_at = DATE_ADD(
        COALESCE(
          NULLIF(created_at, '0000-00-00 00:00:00'),
          NOW()
        ),
        INTERVAL ? HOUR
      )
      WHERE expires_at IS NULL OR expires_at = '0000-00-00 00:00:00'
      `,
      [SESSION_TTL_HOURS]
    );

    await pool.query(
      `
      ALTER TABLE admin_sessions
      MODIFY COLUMN expires_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      `
    );
  }

  await pool.query("ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS password_hash TEXT NULL");
  await pool.query("ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS password_salt TEXT NULL");
  await pool.query("ALTER TABLE admin_permissions ADD COLUMN IF NOT EXISTS metadata JSON NULL");
  await pool.query("ALTER TABLE admin_sessions ADD COLUMN IF NOT EXISTS token CHAR(96) NOT NULL UNIQUE AFTER admin_user_id");
  await pool.query("ALTER TABLE admin_sessions ADD COLUMN IF NOT EXISTS metadata JSON NULL AFTER token");
  await pool.query("ALTER TABLE admin_sessions ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER metadata");
  await pool.query("ALTER TABLE admin_sessions ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER created_at");
  await pool.query("ALTER TABLE admin_sessions ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMP NULL AFTER expires_at");

  await seedAdminAccess();
}

async function seedAdminAccess() {
  if (!SHOULD_SEED) return;

  for (const feature of FEATURE_CATALOG) {
    await pool.query(
      `
      INSERT INTO admin_permissions (name, resource, action, description, metadata)
      VALUES (?, ?, 'view', ?, ?)
      ON DUPLICATE KEY UPDATE
        name = VALUES(name),
        description = VALUES(description),
        metadata = VALUES(metadata)
      `,
      [feature.label, feature.id, feature.description, JSON.stringify({ path: feature.path, icon: feature.icon, navOrder: feature.navOrder })]
    );
  }

  for (const role of ROLE_CATALOG) {
    await pool.query(
      `
      INSERT INTO admin_roles (name, description, is_system_role)
      VALUES (?, ?, ?)
      ON DUPLICATE KEY UPDATE description = VALUES(description), is_system_role = VALUES(is_system_role)
      `,
      [role.name, role.description, role.is_system_role]
    );
  }

  const [roleRows] = await pool.query("SELECT id, name FROM admin_roles");
  const roleIdByName = roleRows.reduce((acc, row) => {
    acc[row.name] = row.id;
    return acc;
  }, {});

  const [permissionRows] = await pool.query("SELECT id, resource FROM admin_permissions WHERE action = 'view'");
  const permissionIdByResource = permissionRows.reduce((acc, row) => {
    acc[row.resource] = row.id;
    return acc;
  }, {});

  for (const role of ROLE_CATALOG) {
    const roleId = roleIdByName[role.name];
    if (!roleId) continue;
    for (const featureId of role.features) {
      const permissionId = permissionIdByResource[featureId];
      if (!permissionId) continue;
      await pool.query(
        `
        INSERT INTO admin_role_permissions (role_id, permission_id)
        VALUES (?, ?)
        ON DUPLICATE KEY UPDATE role_id = role_id
        `,
        [roleId, permissionId]
      );
    }
  }

  for (const seed of ADMIN_SEED) {
    const email = normalizeEmail(seed.email);
    const [existingRows] = await pool.query("SELECT id, password_hash, password_salt FROM admin_users WHERE email = ? LIMIT 1", [email]);
    let adminUserId;
    if (!existingRows.length) {
      const { hash, salt } = hashPassword(seed.password);
      const [result] = await pool.query(
        `
        INSERT INTO admin_users (full_name, email, password_hash, password_salt, is_active, last_login)
        VALUES (?, ?, ?, ?, 1, NOW())
        `,
        [seed.full_name, email, hash, salt]
      );
      adminUserId = result.insertId;
    } else {
      adminUserId = existingRows[0].id;
      if (!existingRows[0].password_hash) {
        const { hash, salt } = hashPassword(seed.password);
        await pool.query("UPDATE admin_users SET password_hash = ?, password_salt = ? WHERE id = ?", [hash, salt, adminUserId]);
      }
    }

    for (const roleName of seed.roles) {
      const roleId = roleIdByName[roleName];
      if (!roleId) continue;
      await pool.query(
        `
        INSERT INTO admin_user_roles (admin_user_id, role_id)
        VALUES (?, ?)
        ON DUPLICATE KEY UPDATE admin_user_id = admin_user_id
        `,
        [adminUserId, roleId]
      );
    }
  }
}

const buildFeatureList = (permissions) => {
  return permissions
    .filter((permission) => permission.action === "view")
    .map((permission) => {
      const metadata = parseMetadata(permission.metadata) || {};
      return {
        id: permission.resource,
        label: permission.name,
        description: permission.description,
        path: metadata.path || permission.resource,
        icon: metadata.icon || "LayoutDashboard",
        order: metadata.navOrder || 999,
      };
    })
    .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label));
};

async function fetchAdminAccess(adminUserId) {
  const [roleRows] = await pool.query(
    `
    SELECT ar.id, ar.name, ar.description, ar.is_system_role, ar.created_at
    FROM admin_user_roles aur
    INNER JOIN admin_roles ar ON ar.id = aur.role_id
    WHERE aur.admin_user_id = ?
    ORDER BY ar.name ASC
    `,
    [adminUserId]
  );

  if (!roleRows.length) {
    return { roles: [], permissions: [], features: [] };
  }

  const roleIds = roleRows.map((role) => role.id);
  const [permissionRows] = await pool.query(
    `
    SELECT DISTINCT ap.id, ap.name, ap.resource, ap.action, ap.description, ap.metadata
    FROM admin_role_permissions arp
    INNER JOIN admin_permissions ap ON ap.id = arp.permission_id
    WHERE arp.role_id IN (?)
    ORDER BY ap.resource ASC
    `,
    [roleIds]
  );

  const permissions = permissionRows.map((row) => ({
    ...row,
    metadata: parseMetadata(row.metadata),
  }));

  return {
    roles: roleRows,
    permissions,
    features: buildFeatureList(permissions),
  };
}

async function buildSessionPayload(adminRow, token, expiresAt) {
  const access = await fetchAdminAccess(adminRow.id);
  return {
    token,
    expiresAt,
    admin: {
      id: adminRow.id,
      name: adminRow.full_name,
      email: adminRow.email,
      isActive: Boolean(adminRow.is_active),
      lastLogin: adminRow.last_login,
    },
    roles: access.roles,
    permissions: access.permissions,
    features: access.features,
  };
}

async function createAdminSession(adminUserId, metadata = {}) {
  const token = crypto.randomBytes(48).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000);
  await pool.query(
    `
    INSERT INTO admin_sessions (admin_user_id, token, metadata, expires_at)
    VALUES (?, ?, ?, ?)
    `,
    [adminUserId, token, JSON.stringify(metadata), expiresAt]
  );
  return { token, expiresAt };
}

async function loginAdmin(email, password, context = {}) {
  const normalized = normalizeEmail(email);
  const [rows] = await pool.query("SELECT * FROM admin_users WHERE email = ? LIMIT 1", [normalized]);
  if (!rows.length) {
    throw new AdminAuthError("Invalid email or password");
  }
  const admin = rows[0];
  if (!admin.is_active) {
    throw new AdminAuthError("Account is inactive", 403);
  }

  const valid = verifyPassword(password, admin.password_hash, admin.password_salt);
  if (!valid) {
    throw new AdminAuthError("Invalid email or password");
  }

  await pool.query("UPDATE admin_users SET last_login = NOW() WHERE id = ?", [admin.id]);
  const session = await createAdminSession(admin.id, {
    ip: context.ipAddress || null,
    userAgent: context.userAgent || null,
  });
  return buildSessionPayload(admin, session.token, session.expiresAt);
}

async function logoutSessionByToken(token) {
  await pool.query("UPDATE admin_sessions SET revoked_at = NOW() WHERE token = ?", [token]);
}

async function getSessionByToken(token) {
  if (!token) return null;
  const [rows] = await pool.query(
    `
    SELECT s.token, s.expires_at, s.admin_user_id, au.full_name, au.email, au.is_active, au.last_login
    FROM admin_sessions s
    INNER JOIN admin_users au ON au.id = s.admin_user_id
    WHERE s.token = ? AND s.revoked_at IS NULL AND s.expires_at > NOW()
    LIMIT 1
    `,
    [token]
  );
  if (!rows.length) return null;
  const sessionRow = rows[0];
  return buildSessionPayload(
    {
      id: sessionRow.admin_user_id,
      full_name: sessionRow.full_name,
      email: sessionRow.email,
      is_active: sessionRow.is_active,
      last_login: sessionRow.last_login,
    },
    sessionRow.token,
    sessionRow.expires_at
  );
}

async function listAdminUsers() {
  const [userRows] = await pool.query("SELECT id, full_name, email, is_active, last_login, created_at FROM admin_users ORDER BY created_at DESC");
  const [roleRows] = await pool.query(
    `
    SELECT aur.admin_user_id, ar.id, ar.name, ar.description
    FROM admin_user_roles aur
    INNER JOIN admin_roles ar ON ar.id = aur.role_id
    `
  );

  const rolesByUser = roleRows.reduce((acc, row) => {
    acc[row.admin_user_id] = acc[row.admin_user_id] || [];
    acc[row.admin_user_id].push({ id: row.id, name: row.name, description: row.description });
    return acc;
  }, {});

  return userRows.map((user) => {
    const roleList = rolesByUser[user.id] || [];
    return {
      ...user,
      roles: roleList,
      admin_user_roles: roleList.map((role) => ({ admin_roles: role })),
    };
  });
}

async function updateAdminUser(adminUserId, { fullName, email, password, isActive }) {
  const trimmedName = String(fullName || '').trim();
  const normalizedEmail = normalizeEmail(email || '');
  if (!trimmedName) {
    const error = new Error('Admin user full name is required');
    error.status = 400;
    throw error;
  }
  if (!normalizedEmail) {
    const error = new Error('Admin user email is required');
    error.status = 400;
    throw error;
  }

  const [existingUserRows] = await pool.query("SELECT id FROM admin_users WHERE id = ? LIMIT 1", [adminUserId]);
  if (!existingUserRows.length) {
    const error = new Error('Admin user not found');
    error.status = 404;
    throw error;
  }

  const [conflictRows] = await pool.query("SELECT id FROM admin_users WHERE email = ? AND id <> ? LIMIT 1", [
    normalizedEmail,
    adminUserId,
  ]);
  if (conflictRows.length) {
    const error = new Error('Email is already used by another admin');
    error.status = 409;
    throw error;
  }

  const updates = ['full_name = ?', 'email = ?'];
  const params = [trimmedName, normalizedEmail];

  if (typeof isActive === 'boolean') {
    updates.push('is_active = ?');
    params.push(isActive ? 1 : 0);
  }

  if (password) {
    const { hash, salt } = hashPassword(password);
    updates.push('password_hash = ?', 'password_salt = ?');
    params.push(hash, salt);
  }

  params.push(adminUserId);
  await pool.query(`UPDATE admin_users SET ${updates.join(', ')} WHERE id = ?`, params);

  const [rows] = await pool.query("SELECT id, full_name, email, is_active, last_login, created_at FROM admin_users WHERE id = ? LIMIT 1", [
    adminUserId,
  ]);
  return rows[0] || null;
}

async function deleteAdminUser(adminUserId) {
  const [userRows] = await pool.query("SELECT id FROM admin_users WHERE id = ? LIMIT 1", [adminUserId]);
  if (!userRows.length) {
    const error = new Error('Admin user not found');
    error.status = 404;
    throw error;
  }

  const [superRoleRows] = await pool.query(
    `
    SELECT ar.id
    FROM admin_user_roles aur
    INNER JOIN admin_roles ar ON ar.id = aur.role_id
    WHERE aur.admin_user_id = ? AND LOWER(ar.name) = 'superadmin'
    LIMIT 1
    `,
    [adminUserId]
  );
  if (superRoleRows.length) {
    const total = await countSuperAdmins();
    if (total <= 1) {
      const error = new Error('Cannot delete the last Super Admin user');
      error.status = 403;
      throw error;
    }
  }

  await pool.query("DELETE FROM admin_users WHERE id = ?", [adminUserId]);
  return true;
}

async function listAdminRoles() {
  const [roles] = await pool.query("SELECT id, name, description, is_system_role, created_at FROM admin_roles ORDER BY name ASC");
  if (!roles.length) return [];
  const roleIds = roles.map((role) => role.id);

  const [permissionRows] = await pool.query(
    `
    SELECT arp.role_id, ap.id, ap.name, ap.resource, ap.action, ap.description, ap.metadata
    FROM admin_role_permissions arp
    INNER JOIN admin_permissions ap ON ap.id = arp.permission_id
    WHERE arp.role_id IN (?)
    ORDER BY ap.resource ASC
    `,
    [roleIds]
  );

  const permissionsByRole = permissionRows.reduce((acc, row) => {
    acc[row.role_id] = acc[row.role_id] || [];
    acc[row.role_id].push({
      id: row.id,
      name: row.name,
      resource: row.resource,
      action: row.action,
      description: row.description,
      metadata: parseMetadata(row.metadata),
    });
    return acc;
  }, {});

  return roles.map((role) => ({
    ...role,
    permissions: permissionsByRole[role.id] || [],
  }));
}

async function createAdminRole({ name, description }) {
  const trimmedName = String(name || '').trim();
  if (!trimmedName) {
    const error = new Error('Role name is required');
    error.status = 400;
    throw error;
  }
  const normalizedName = trimmedName.toLowerCase();
  const [existing] = await pool.query("SELECT id FROM admin_roles WHERE LOWER(name) = ? LIMIT 1", [normalizedName]);
  if (existing.length) {
    const error = new Error('Role already exists');
    error.status = 409;
    throw error;
  }
  const [result] = await pool.query("INSERT INTO admin_roles (name, description) VALUES (?, ?)", [
    trimmedName,
    description || null,
  ]);
  const [rows] = await pool.query(
    "SELECT id, name, description, is_system_role, created_at FROM admin_roles WHERE id = ? LIMIT 1",
    [result.insertId]
  );
  return rows[0] || null;
}

async function updateAdminRole(roleId, { name, description }) {
  const trimmedName = String(name || '').trim();
  if (!trimmedName) {
    const error = new Error('Role name is required');
    error.status = 400;
    throw error;
  }
  const [existingRole] = await pool.query("SELECT id FROM admin_roles WHERE id = ? LIMIT 1", [roleId]);
  if (!existingRole.length) {
    const error = new Error('Role not found');
    error.status = 404;
    throw error;
  }
  const normalizedName = trimmedName.toLowerCase();
  const [conflicts] = await pool.query("SELECT id FROM admin_roles WHERE LOWER(name) = ? AND id <> ? LIMIT 1", [
    normalizedName,
    roleId,
  ]);
  if (conflicts.length) {
    const error = new Error('Role name is already in use');
    error.status = 409;
    throw error;
  }
  await pool.query("UPDATE admin_roles SET name = ?, description = ? WHERE id = ?", [
    trimmedName,
    description || null,
    roleId,
  ]);
  const [rows] = await pool.query(
    "SELECT id, name, description, is_system_role, created_at FROM admin_roles WHERE id = ? LIMIT 1",
    [roleId]
  );
  return rows[0] || null;
}

async function deleteAdminRole(roleId) {
  const [roleRows] = await pool.query("SELECT is_system_role FROM admin_roles WHERE id = ? LIMIT 1", [roleId]);
  if (!roleRows.length) {
    const error = new Error('Role not found');
    error.status = 404;
    throw error;
  }
  if (roleRows[0].is_system_role) {
    const error = new Error('System roles cannot be deleted');
    error.status = 403;
    throw error;
  }
  await pool.query("DELETE FROM admin_roles WHERE id = ?", [roleId]);
}

async function listAdminPermissions() {
  const [permissions] = await pool.query(
    `
    SELECT id, name, resource, action, description, metadata
    FROM admin_permissions
    ORDER BY resource ASC
    `
  );
  return permissions.map((permission) => ({
    ...permission,
    metadata: parseMetadata(permission.metadata),
  }));
}

async function createPermission({ name, resource, action, description, metadata }) {
  const metadataJson = metadata ? JSON.stringify(metadata) : null;
  const [result] = await pool.query(
    `
    INSERT INTO admin_permissions (name, resource, action, description, metadata)
    VALUES (?, ?, ?, ?, ?)
    `,
    [name, resource, action, description || null, metadataJson]
  );
  const [rows] = await pool.query("SELECT id, name, resource, action, description, metadata FROM admin_permissions WHERE id = ?", [result.insertId]);
  return rows[0] ? { ...rows[0], metadata: parseMetadata(rows[0].metadata) } : null;
}

async function updatePermission(permissionId, { name, resource, action, description, metadata }) {
  const metadataJson = metadata ? JSON.stringify(metadata) : null;
  await pool.query(
    `
    UPDATE admin_permissions
    SET name = ?, resource = ?, action = ?, description = ?, metadata = ?
    WHERE id = ?
    `,
    [name, resource, action, description || null, metadataJson, permissionId]
  );
  const [rows] = await pool.query("SELECT id, name, resource, action, description, metadata FROM admin_permissions WHERE id = ?", [permissionId]);
  return rows[0] ? { ...rows[0], metadata: parseMetadata(rows[0].metadata) } : null;
}

async function deletePermission(permissionId) {
  await pool.query("DELETE FROM admin_permissions WHERE id = ?", [permissionId]);
}

async function restoreSuperAdminRole(adminUserId) {
  const [countRows] = await pool.query(
    `
    SELECT COUNT(*) AS total
    FROM admin_user_roles aur
    INNER JOIN admin_roles ar ON ar.id = aur.role_id
    WHERE LOWER(ar.name) = 'superadmin'
    `
  );
  if ((countRows[0]?.total ?? 0) > 0) {
    const error = new Error('At least one Super Admin already exists');
    error.status = 409;
    throw error;
  }

  const [roleRows] = await pool.query("SELECT id FROM admin_roles WHERE LOWER(name) = 'superadmin' LIMIT 1");
  if (!roleRows.length) {
    const error = new Error('Super Admin role is missing');
    error.status = 500;
    throw error;
  }

  await pool.query(
    `
    INSERT IGNORE INTO admin_user_roles (admin_user_id, role_id)
    VALUES (?, ?)
    `,
    [adminUserId, roleRows[0].id]
  );

  return fetchAdminAccess(adminUserId);
}

async function isSuperAdminRole(roleId) {
  const [rows] = await pool.query("SELECT name FROM admin_roles WHERE id = ? LIMIT 1", [roleId]);
  if (!rows.length) return false;
  return String(rows[0].name).toLowerCase() === 'superadmin';
}

async function countSuperAdmins() {
  const [rows] = await pool.query(
    `
    SELECT COUNT(*) AS total
    FROM admin_user_roles aur
    INNER JOIN admin_roles ar ON ar.id = aur.role_id
    WHERE LOWER(ar.name) = 'superadmin'
    `
  );
  return rows[0]?.total || 0;
}

async function restoreSuperAdminRoleByEmail(email) {
  const normalized = normalizeEmail(email || '');
  const [rows] = await pool.query("SELECT id FROM admin_users WHERE email = ? LIMIT 1", [normalized]);
  if (!rows.length) {
    const error = new Error('User not found');
    error.status = 404;
    throw error;
  }
  return restoreSuperAdminRole(rows[0].id);
}

async function createAdminUser({ fullName, email, password, roleIds = [] }) {
  const normalizedEmail = normalizeEmail(email);
  const [existingRows] = await pool.query("SELECT id FROM admin_users WHERE email = ? LIMIT 1", [normalizedEmail]);
  if (existingRows.length) {
    const error = new Error("Admin user already exists");
    error.status = 409;
    throw error;
  }

  const { hash, salt } = hashPassword(password);
  const [result] = await pool.query(
    `
    INSERT INTO admin_users (full_name, email, password_hash, password_salt, is_active, created_at)
    VALUES (?, ?, ?, ?, 1, NOW())
    `,
    [fullName, normalizedEmail, hash, salt]
  );

  const adminUserId = result.insertId;
  const filteredRoleIds = Array.isArray(roleIds)
    ? Array.from(
        new Set(
          roleIds
            .map((id) => Number(id))
            .filter((id) => Number.isFinite(id))
        )
      )
    : [];
  if (filteredRoleIds.length) {
    const values = filteredRoleIds.map((roleId) => [adminUserId, roleId]);
    await pool.query(
      `
      INSERT INTO admin_user_roles (admin_user_id, role_id)
      VALUES ?
      ON DUPLICATE KEY UPDATE admin_user_id = admin_user_id
      `,
      [values]
    );
  }

  return adminUserId;
}

async function removeAdminRole(adminUserId, roleId) {
  if (await isSuperAdminRole(roleId)) {
    const total = await countSuperAdmins();
    if (total <= 1) {
      const error = new Error('Cannot remove the last Super Admin role. Use the recovery override to restore access.');
      error.status = 403;
      throw error;
    }
  }
  await pool.query("DELETE FROM admin_user_roles WHERE admin_user_id = ? AND role_id = ?", [adminUserId, roleId]);
}

async function changeAdminPassword(adminUserId, oldPassword, newPassword, options = {}) {
  const executor = options.connection || pool;
  const [rows] = await executor.query(
    "SELECT password_hash, password_salt FROM admin_users WHERE id = ? LIMIT 1",
    [adminUserId]
  );
  if (!rows.length) {
    const error = new Error("Admin user not found");
    error.status = 404;
    throw error;
  }

  const admin = rows[0];
  if (!verifyPassword(oldPassword, admin.password_hash, admin.password_salt)) {
    const error = new Error("Current password is incorrect");
    error.status = 400;
    throw error;
  }

  const { hash, salt } = hashPassword(newPassword);
  await executor.query("UPDATE admin_users SET password_hash = ?, password_salt = ? WHERE id = ?", [
    hash,
    salt,
    adminUserId,
  ]);
  return true;
}

module.exports = {
  ensureAdminAccessReady,
  AdminAuthError,
  loginAdmin,
  getSessionByToken,
  logoutSessionByToken,
  listAdminUsers,
  listAdminRoles,
  listAdminPermissions,
  fetchAdminAccess,
  createAdminUser,
  removeAdminRole,
  updateAdminUser,
  deleteAdminUser,
  createAdminRole,
  updateAdminRole,
  deleteAdminRole,
  changeAdminPassword,
  createPermission,
  updatePermission,
  deletePermission,
  restoreSuperAdminRole,
  restoreSuperAdminRoleByEmail,
  countSuperAdmins,
  isSuperAdminRole,
};
