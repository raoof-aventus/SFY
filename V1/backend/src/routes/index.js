const { Router } = require("express");

const healthRoutes = require("./health.routes");
const albumRoutes = require("./albums.routes");
const albumAutosavesRoutes = require("./albumAutosaves.routes");
const albumPagesRoutes = require("./albumPages.routes");
const pageVersionsRoutes = require("./pageVersions.routes");
const ordersRoutes = require("./orders.routes");
const paymentsRoutes = require("./payments.routes");
const userProfileRoutes = require("./userProfile.routes");
const authRoutes = require("./auth.routes");
const projectDraftRoutes = require("./projectDrafts.routes");

const router = Router();

router.use("/health", healthRoutes);
router.use("/albums", albumRoutes);
router.use("/album-autosaves", albumAutosavesRoutes);
router.use("/album-pages", albumPagesRoutes);
router.use("/page-versions", pageVersionsRoutes);
router.use("/orders", ordersRoutes);
router.use("/payments", paymentsRoutes);
router.use("/user-profile", userProfileRoutes);
router.use("/auth", authRoutes);
router.use("/project-drafts", projectDraftRoutes);

module.exports = router;
