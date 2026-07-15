const db = require('../model/index')
const Order = db.order
const OrderItems = db.orderItems;
const User = db.user;
const Address = db.address;
const Product = db.product;
const { Op } = require("sequelize");
const { validationResult } = require('express-validator')

module.exports = {

    // getall orders from search
    getAllOrders: async (req, res) => {
        try {
            const { page = 1, limit = 20, status, paymentStatus, search, startDate, endDate, sortBy = "createdAt", order = "DESC" } = req.query;
            const offset = (page - 1) * limit
            const where = {}

            if (status) {
                where.orderStatus = status;
            }

            // Filter by payment status
            if (paymentStatus) {
                where.paymentStatus = paymentStatus;
            }

            // Search by order number
            if (search) {
                where.orderNumber = { [Op.like]: `%${search}%` };
            }

            // Filter by date range
            if (startDate && endDate) {
                where.createdAt = {
                    [Op.between]: [new Date(startDate), new Date(endDate)],
                };
            }

            const { count, rows } = await Order.findAndCountAll({
                where: where,
                include: [{
                    model: User,
                    as: 'user'
                },
                {
                    model: OrderItems,
                    as: 'orderItems'
                }, {
                    model: Address,
                    as: 'shippingAddress'
                }
                ],
                order: [[sortBy, order]],
                limit: parseInt(limit),
                offset: parseInt(offset)
            })

            res.status(200).json({
                error: false,
                orders: rows,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages: Math.ceil(count / limit),
                    totalOrders: count,
                    limit: parseInt(limit)
                }
            })
        } catch (error) {
            console.error("Error fetching orders:", error);
            res.status(500).json({
                error: true,
                message: "Failed to fetch orders",
                details: error.message,
            });
        }
    },

    //getOrder by id
    getOrderById: async (req, res) => {
        try {
            const { orderId } = req.params;

            const order = await Order.findByPk(orderId, {
                include: [{
                    model: User,
                    as: 'user'
                }, {
                    model: OrderItems,
                    as: 'orderItems',
                    include: [{
                        model: Product,
                        as: 'Products',
                        attributes: ['id', 'name', 'stock']
                    }]
                }, {
                    model: Address,
                    as: "shippingAddress",
                }]
            })

            if (!order) {
                return res.status(404).json({
                    error: true,
                    message: "Order not found",
                });

            }

            res.status(200).json({
                error: false,
                order,
            });


        } catch (error) {
            console.error("Error fetching order:", error);
            res.status(500).json({
                error: true,
                message: "Failed to fetch order",
                details: error.message,
            });

        }
    },

    // update order status
    updateOrderStatus: async (req, res) => {
        try {
            console.log('📝 UPDATE ORDER STATUS:', { orderId: req.params.orderId, body: req.body });
            
            // Check validation errors
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                console.log('❌ Validation errors:', errors.array());
                return res.status(400).json({
                    error: true,
                    message: 'Validation failed',
                    errors: errors.array()
                });
            }

            const { orderId } = req.params
            const { orderStatus } = req.body

            const validStatus = [
                "pending",
                "confirmed",
                "processing",
                "shipped",
                "delivered",
                "cancelled",
                "returned",
            ];

            if (!validStatus.includes(orderStatus)) {
                console.log('❌ Invalid status:', orderStatus);
                return res.status(400).json({
                    error: true,
                    message: "Invalid order status",
                });
            }

            const order = await Order.findByPk(orderId)
            if (!order) {
                console.log('❌ Order not found');
                return res.status(404).json({
                    error: true,
                    message: "Order not found",
                });
            }
            
            console.log('📦 Order found:', order.id, 'Current status:', order.orderStatus);
            
            const updateData = { orderStatus };

            // Set delivered date if status is delivered
            if (orderStatus === "delivered") {
                updateData.deliveredAt = new Date();
            }

            // Set cancelled date if status is cancelled
            if (orderStatus === "cancelled") {
                updateData.cancelledAt = new Date();
            }

            await order.update(updateData);
            
            console.log('✅ Order status updated successfully');
            
            res.status(200).json({
                error: false,
                message: "Order status updated successfully",
                order,
            });


        } catch (error) {
            console.error("Error updating order status:", error);
            res.status(500).json({
                error: true,
                message: "Failed to update order status",
                details: error.message,
            });

        }
    },
    // cancel order
    deleteOrder: async (req, res) => {
        const transaction = await db.sequelize.transaction();

        try {
            const { orderId } = req.params;

            const order = await Order.findOne({
                where: { id: orderId },
                include: [{ model: OrderItems, as: "orderItems" }],
            });

            if (!order) {
                await transaction.rollback();
                return res.status(404).json({
                    error: true,
                    message: "Order not found",
                });
            }

            // Restore product stock
            for (let item of order.orderItems) {
                await Product.increment("stock", {
                    by: item.quantity,
                    where: { id: item.productId },
                    transaction,
                });
            }

            // Refund points if used
            if (order.pointsUsed > 0 || order.pointsEarned > 0) {
                const user = await User.findByPk(order.userId);
                const pointsToRefund = order.pointsUsed - order.pointsEarned;

                await User.update(
                    {
                        loyaltyPoints: user.loyaltyPoints + pointsToRefund,
                    },
                    { where: { id: order.userId }, transaction }
                );
            }

            // Delete order items
            await OrderItems.destroy({
                where: { orderId: order.id },
                transaction,
            });

            // Delete order
            await order.destroy({ transaction });

            await transaction.commit();

            res.status(200).json({
                error: false,
                message: "Order deleted successfully",
            });
        } catch (error) {
            await transaction.rollback();
            console.error("Error deleting order:", error);
            res.status(500).json({
                error: true,
                message: "Failed to delete order",
                details: error.message,
            });

        }
    },
    //add tracking number
    addTrackingnumber: async (req, res) => {
        try {
            console.log('🚚 ADD TRACKING NUMBER:', { orderId: req.params.orderId, body: req.body });
            
            // Check validation errors
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                console.log('❌ Validation errors:', errors.array());
                return res.status(400).json({
                    error: true,
                    message: 'Validation failed',
                    errors: errors.array()
                });
            }

            const { orderId } = req.params;
            const { trackingNumber } = req.body;

            if (!trackingNumber) {
                console.log('❌ Tracking number missing');
                return res.status(400).json({
                    error: true,
                    message: "Tracking number is required",
                });
            }

            const order = await Order.findByPk(orderId);
            if (!order) {
                console.log('❌ Order not found');
                return res.status(404).json({
                    error: true,
                    message: "Order not found",
                });
            }

            console.log('📦 Order found:', order.id);

            await order.update({
                trackingNumber,
                orderStatus: "shipped", // Auto-update status to shipped
            });

            console.log('✅ Tracking number added successfully');

            res.status(200).json({
                error: false,
                message: "Tracking number added successfully",
                order,
            });

        } catch (error) {
            console.error("Error adding tracking number:", error);
            res.status(500).json({
                error: true,
                message: "Failed to add tracking number",
                details: error.message,
            });

        }
    },
    
    // update payment status and award points
    updatePaymentStatus: async (req, res) => {
        const transaction = await db.sequelize.transaction();
        try {
            // Check validation errors
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                await transaction.rollback();
                return res.status(400).json({
                    error: true,
                    message: 'Validation failed',
                    errors: errors.array()
                });
            }

            const { orderId } = req.params;
            const { paymentStatus } = req.body;

            const validPaymentStatus = ["pending", "completed", "failed", "refunded"];

            if (!validPaymentStatus.includes(paymentStatus)) {
                await transaction.rollback();
                return res.status(400).json({
                    error: true,
                    message: "Invalid payment status",
                });
            }

            const order = await Order.findByPk(orderId);
            if (!order) {
                await transaction.rollback();
                return res.status(404).json({
                    error: true,
                    message: "Order not found",
                });
            }

            const previousPaymentStatus = order.paymentStatus;

            // Update payment status
            await Order.update(
                { paymentStatus },
                { where: { id: orderId }, transaction }
            );

            // If payment status changed to 'completed' and points weren't awarded yet
            if (paymentStatus === 'completed' && previousPaymentStatus !== 'completed' && order.pointsEarned > 0) {
                const user = await User.findByPk(order.userId);
                
                // Award points to user
                const newLoyaltyPoints = user.loyaltyPoints + order.pointsEarned;
                const newTotalPointsEarned = user.totalPointsEarned + order.pointsEarned;

                await User.update(
                    {
                        loyaltyPoints: newLoyaltyPoints,
                        totalPointsEarned: newTotalPointsEarned
                    },
                    { where: { id: order.userId }, transaction }
                );

                // Create points transaction record
                const PointsTransaction = db.pointsTransaction;
                await PointsTransaction.create({
                    userId: order.userId,
                    orderId: order.id,
                    type: 'earned',
                    points: order.pointsEarned,
                    reason: `Earned from order ${order.orderNumber} - Payment completed`,
                    balanceAfter: newLoyaltyPoints
                }, { transaction });
            }

            await transaction.commit();

            res.status(200).json({
                error: false,
                message: "Payment status updated successfully",
                pointsAwarded: paymentStatus === 'completed' && previousPaymentStatus !== 'completed' ? order.pointsEarned : 0
            });

        } catch (error) {
            await transaction.rollback();
            console.error("Error updating payment status:", error);
            res.status(500).json({
                error: true,
                message: "Failed to update payment status",
                details: error.message,
            });
        }
    }

}