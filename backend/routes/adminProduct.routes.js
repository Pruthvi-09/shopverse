const express = require("express");
const { body, param } = require('express-validator')
const adminProductRouter = express.Router();
const { isAuth } = require("../middleware/isAuth.middleware");
const { isAdmin } = require("../middleware/isAdmin.middleware");
const { getAllProducts, updateStock, getLowStockProduct } = require("../controllers/adminProduct.controller");
const { adminLimiter } = require("../middleware/rateLimiter.middleware");



adminProductRouter.get("/",adminLimiter, isAuth, isAdmin, getAllProducts);
adminProductRouter.patch("/:productId/stock",adminLimiter, isAuth, isAdmin,[
    param('productId').isInt().withMessage('Valid product ID is required'),
    body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer')
], updateStock);
adminProductRouter.get("/low-stock",adminLimiter, isAuth, isAdmin, getLowStockProduct);

module.exports = adminProductRouter;


