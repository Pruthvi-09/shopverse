const adminOrderRouter = require("express").Router();
const { body, param } = require('express-validator')

const { isAuth } = require("../middleware/isAuth.middleware");
const { isAdmin } = require("../middleware/isAdmin.middleware");
const { getAllOrders, getOrderById, updateOrderStatus, deleteOrder, addTrackingnumber, updatePaymentStatus } = require("../controllers/adminOrder.controller");
const { adminLimiter } = require("../middleware/rateLimiter.middleware");
const { completeSanitize } = require('../middleware/validatorSanitizers');

// All routes require auth + admin
adminOrderRouter.get("/",adminLimiter, isAuth, isAdmin, getAllOrders);
adminOrderRouter.get("/:orderId",adminLimiter, isAuth, isAdmin,[
    param('orderId').isInt().withMessage('Valid order ID is required')
], getOrderById);

adminOrderRouter.patch("/status/:orderId/",adminLimiter, isAuth, isAdmin,[
    param('orderId').isInt().withMessage('Valid order ID is required'),
    body('orderStatus').isIn(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'])
        .withMessage('Invalid order status')
], updateOrderStatus);

adminOrderRouter.patch("/tracking/:orderId/",adminLimiter, isAuth, isAdmin,[
    param('orderId').isInt().withMessage('Valid order ID is required'),
    body('trackingNumber')
        .notEmpty().withMessage('Tracking number is required')
        .trim()
        .customSanitizer(completeSanitize)
], addTrackingnumber);

adminOrderRouter.patch("/payment/:orderId/",adminLimiter, isAuth, isAdmin,[
    param('orderId').isInt().withMessage('Valid order ID is required'),
    body('paymentStatus').isIn(['pending', 'completed', 'failed', 'refunded'])
        .withMessage('Invalid payment status')
], updatePaymentStatus);

adminOrderRouter.delete("/:orderId",adminLimiter, isAuth, isAdmin,[
    param('orderId').isInt().withMessage('Valid order ID is required')
], deleteOrder);

module.exports = adminOrderRouter;
