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
const dashboardRoutes = require("./dashboard.routes");
const usersRoutes = require("./users.routes");
const productsRoutes = require("./products.routes");
const supportRoutes = require("./support.routes");
const reviewsRoutes = require("./reviews.routes");
const marketingRoutes = require("./marketing.routes");
const cmsRoutes = require("./cms.routes");
const adminRoutes = require("./admin.routes");
const settingsRoutes = require("./settings.routes");
const dataRoutes = require("./data.routes");
const questionnaireRoutes = require("./questionnaires.routes");

const router = Router();

router.use("/health", healthRoutes);
router.use("/albums", albumRoutes);
router.use("/album-autosaves", albumAutosavesRoutes);
router.use("/album-pages", albumPagesRoutes);
router.use("/page-versions", pageVersionsRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/users", usersRoutes);
router.use("/orders", ordersRoutes);
router.use("/payments", paymentsRoutes);
router.use("/products", productsRoutes);
router.use("/support", supportRoutes);
router.use("/reviews", reviewsRoutes);
router.use("/marketing", marketingRoutes);
router.use("/cms", cmsRoutes);
router.use("/admin", adminRoutes);
router.use("/settings", settingsRoutes);
router.use("/user-profile", userProfileRoutes);
router.use("/auth", authRoutes);
router.use("/project-drafts", projectDraftRoutes);
router.use("/data", dataRoutes);
router.use("/questionnaires", questionnaireRoutes);

module.exports = router;
