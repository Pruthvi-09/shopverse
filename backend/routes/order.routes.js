const orderRouter=require('express').Router()
const { body, param } = require('express-validator')
const { createOrder, getUserOrders, getOrderById, cancelOrder } = require('../controllers/order.controller');
const { isAuth } = require('../middleware/isAuth.middleware')
const { isCustomer } = require('../middleware/isCustomer.middleware')



orderRouter.post("/create", isAuth, isCustomer,[
    body('shippingAddressId').isInt().withMessage('Valid shipping address ID is required'),
    body('paymentMethod').isIn(['cod', 'online', 'card']).withMessage('Invalid payment method'),
    body('usePoints').optional().isBoolean().withMessage('usePoints must be a boolean'),
    body('razorpay_payment_id').optional().notEmpty().withMessage('Razorpay payment ID required for online payment'),
    body('razorpay_order_id').optional().notEmpty().withMessage('Razorpay order ID required for online payment')
],createOrder);
orderRouter.get("/my-orders", isAuth, isCustomer, getUserOrders);
orderRouter.get("getorders/:orderId", isAuth, isCustomer,[
    param('orderId').isInt().withMessage('Valid order ID is required')
], getOrderById);
orderRouter.patch("/cancelorder/:orderId", isAuth, isCustomer,[
    param('orderId').isInt().withMessage('Valid order ID is required')
], cancelOrder);

module.exports=orderRouter