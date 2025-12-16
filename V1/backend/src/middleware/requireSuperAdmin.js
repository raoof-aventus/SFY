module.exports = function requireSuperAdmin(req, res, next) {
  if (!req.adminSession) {
    return res.status(401).json({ message: "Missing admin session" });
  }

  const roles = req.adminSession.roles || [];
  const isSuperAdmin = roles.some((role) => String(role.name || "").toLowerCase() === "superadmin");
  if (!isSuperAdmin) {
    return res.status(403).json({ message: "Super Admin role required" });
  }

  return next();
};
