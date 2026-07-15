const Razorpay = require('razorpay');
const crypto = require('crypto');
const db = require('../model/index')
const Order = db.order
const Payment = db.payment
const { validationResult } = require('express-validator')

//initialize razorpay connect to the razorpay account(server)
const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_SECRET_KEY,
})

module.exports = {

    // CREATE RAZORPAY ORDER (Before actual order creation)
    createPaymentOrder: async (req, res) => {
        try {
            // Check validation errors
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({
                    error: true,
                    message: 'Validation failed',
                    errors: errors.array()
                });
            }

            const { amount } = req.body; // Amount in rupees

            const options = {
                amount: amount * 100, // cause it is in paisa
                currency: 'INR',
                receipt: `receipt_${Date.now()}`,
                payment_capture: 1 // auto capture payment || Actually collect the money from the customer's bank and transfer it to the merchant.
            };

            const razorpayOrder = await razorpay.orders.create(options);

            res.status(200).json({
                orderId: razorpayOrder.id,
                amount: razorpayOrder.amount,
                currency: razorpayOrder.currency,
                keyId: process.env.RAZORPAY_KEY_ID, // Send to frontend

            })

        } catch (error) {
            console.error("Error creating Razorpay order:", error);
            res.status(500).json({
                success: false,
                message: "Failed to create payment order",
                error: error.message,
            });

        }
    },

    // VERIFY PAYMENT (After user pays)
    verifyPayment: async (req, res) => {
        try {
            // Check validation errors
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({
                    error: true,
                    message: 'Validation failed',
                    errors: errors.array()
                });
            }

            const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

            // create signature 
            const sign = razorpay_order_id + "|" + razorpay_payment_id;
            const expectedSign = crypto
                .createHmac("sha256", process.env.RAZORPAY_SECRET_KEY)
                .update(sign.toString())
                .digest("hex");

            // Verify signature
            if (razorpay_signature === expectedSign) {
                res.status(200).json({
                    error: false,
                    message: "Payment verified successfully",
                    paymentId: razorpay_payment_id,
                });
            } else {
                res.status(400).json({
                    error: true,
                    message: "Invalid payment signature",
                });
            }
        } catch (error) {
            console.error("Error verifying payment:", error);
            res.status(500).json({
                error: true,
                message: "Payment verification failed",
                error: error.message,
            });
        }
    },

    // get payment details
    getPaymentDetails: async (req, res) => {
        try {
            const { paymentId } = req.params;
            const payment = await razorpay.payments.fetch(paymentId);
            res.status(200).json({
                error: false,
                payment,
            });
        } catch (error) {
            console.error("Error fetching payment:", error);
            res.status(500).json({
                success: false,
                message: "Failed to fetch payment details",
                error: error.message,
            });

        }
    }


}