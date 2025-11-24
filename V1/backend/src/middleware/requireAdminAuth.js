const { getSessionByToken } = require("../services/adminAccess");

module.exports = async function requireAdminAuth(req, res, next) {
  try {
    const authHeader = req.header("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;

    if (!token) {
      return res.status(401).json({ message: "Missing admin token" });
    }

    const session = await getSessionByToken(token);
    if (!session) {
      return res.status(401).json({ message: "Invalid or expired admin token" });
    }

    req.adminSession = session;
    req.adminToken = token;
    next();
  } catch (error) {
    next(error);
  }
};
