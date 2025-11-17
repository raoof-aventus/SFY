function parseScopes(headerValue = "") {
  return headerValue
    .split(/[,\s]/)
    .map((scope) => scope.trim())
    .filter(Boolean);
}

function requireAdminScope(...requiredScopes) {
  return (req, res, next) => {
    const providedScopes = parseScopes(req.header("x-admin-scopes") || "");
    req.adminScopes = providedScopes;

    const hasAll = requiredScopes.every((scope) => providedScopes.includes(scope));
    if (!hasAll) {
      return res.status(403).json({
        message: `Missing required scope: ${requiredScopes.join(", ")}`,
      });
    }

    next();
  };
}

module.exports = requireAdminScope;
module.exports.parseScopes = parseScopes;
