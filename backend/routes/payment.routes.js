const paymentRouter = require("express").Router();
const { body, param } = require('express-validator')
const { createPaymentOrder, verifyPayment, getPaymentDetails } = require("../controllers/payment.controllers");
const { isAuth } = require("../middleware/isAuth.middleware");
const { isCustomer } = require('../middleware/isCustomer.middleware');
const { paymentLimiter } = require("../middleware/rateLimiter.middleware");



// Create Razorpay order
paymentRouter.post("/create-order",paymentLimiter, isAuth, isCustomer,[
    body('amount').isFloat({ min: 0 }).withMessage('Amount must be a positive number')
],createPaymentOrder);

// Verify payment
paymentRouter.post("/verify",paymentLimiter, isAuth, isCustomer, [
    body('razorpay_order_id').notEmpty().withMessage('Razorpay order ID is required'),
    body('razorpay_payment_id').notEmpty().withMessage('Razorpay payment ID is required'),
    body('razorpay_signature').notEmpty().withMessage('Razorpay signature is required')
], verifyPayment);

// Get payment details
paymentRouter.get("/:paymentId",paymentLimiter, isAuth, isCustomer,[
    param('paymentId').notEmpty().withMessage('Payment ID is required')
],getPaymentDetails);

module.exports = paymentRouter;
