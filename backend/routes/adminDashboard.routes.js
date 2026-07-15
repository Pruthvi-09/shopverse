const adminDashboardRouter = require("express").Router();
const { isAuth } = require("../middleware/isAuth.middleware");
const { isAdmin } = require("../middleware/isAdmin.middleware");
const { getDashboardStats, getRevenueAnalytics, getTopProducts } = require("../controllers/adminDashboard.controllers");
const { adminLimiter } = require("../middleware/rateLimiter.middleware");

adminDashboardRouter.get("/dashboard",adminLimiter, isAuth, isAdmin, getDashboardStats);
adminDashboardRouter.get("/revenue",adminLimiter, isAuth, isAdmin, getRevenueAnalytics);
adminDashboardRouter.get("/products/top",adminLimiter, isAuth, isAdmin, getTopProducts);

module.exports = adminDashboardRouter;
