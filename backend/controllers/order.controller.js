const { where } = require('sequelize');
const db = require('../model/index')
const User = db.user;
const Order = db.order;
const OrderItems = db.orderItems;
const Cart = db.cart;
const CartItem = db.cartitem;
const Product = db.product;
const Address = db.address;
const PointsTransaction = db.pointsTransaction;
const Payment=db.payment
const { validationResult } = require('express-validator')

// calculate discount percentage based on points
const DiscountPercentage = (points) => {

    if (points >= 3000) return 18;
    if (points >= 2000) return 15;
    if (points >= 1000) return 10;
    return 0;
}

// calculate points to deduct for discount

const getPointsToDeduct = (points) => {
    if (points >= 3000) return 3000;
    if (points >= 2000) return 2000;
    if (points >= 1000) return 1000;
    return 0;
}

// generate order number
const generateOrderNumber = () => {
    return "ORD" + Date.now() + Math.floor(Math.random() * 1000)
}


module.exports = {

    //--------------------------(create Order)-------------------------
    createOrder: async (req, res) => {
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

            const userId = req.user.id;
            const { shippingAddressId, paymentMethod, usePoints = false } = req.body;

            // find out address
            const address = await Address.findOne({
                where: { id: shippingAddressId, userId }
            })
            if (!address) {
                await transaction.rollback()
                return res.status(404).json({
                    error: true,
                    message: 'address not found'
                })
            }

            // findout cart and items

            const cart = await Cart.findOne({
                where: { userId },
                include: [{
                    model: CartItem,
                    as: 'items',
                    include: [{
                        model: Product,
                        as: "product"
                    }]
                }]
            })

            if (!cart || !cart.items || cart.items.length == 0) {
                await transaction.rollback();
                return res.status(400).json({ message: "Cart is empty" });
            }

            // calculate subtotal
            let subTotal = 0
            for (const item of cart.items) {
                subTotal += parseFloat(item.product.price) * item.quantity
            }

            // get user
            const user = await User.findByPk(userId)

            //calculate discount
            let discount = 0
            let pointsUsed = 0;

            if (usePoints && user.loyaltyPoints > 0) {
                pointsUsed = getPointsToDeduct(user.loyaltyPoints);
                const discountpercent = DiscountPercentage(user.loyaltyPoints);
                discount = (subTotal * discountpercent) / 100;
            }


            // calculate totals
            const shippingFee = 50;
            const tax = 0;
            const totalAmount = subTotal - discount + tax + shippingFee

            const pointsEarned = totalAmount >= 200 ? 200 : 0;
            // create order
            const order = await Order.create({
                userId,
                orderNumber: generateOrderNumber(),
                subTotal,
                discount,
                pointsUsed,
                pointsEarned,
                shippingFee,
                tax,
                totalAmount,
                shippingAddressId,
                paymentMethod,
                paymentStatus: paymentMethod === "online" ? "completed" : "pending",
                orderStatus: "pending"
            }, { transaction });

            // create order item
            for (let item of cart.items) {
               
                
                await OrderItems.create({
                    orderId: order.id,
                    productId: item.product.id,
                    userId,
                    quantity: item.quantity,
                    price: item.product.price,
                    subtotal: parseFloat(item.product.price) * item.quantity,
                    productName: item.product.name,
                    productImage: item.product.images[0] ? item.product?.images[0] : null
                }, { transaction });

                // decrease product stock 
                await Product.decrement(
                    "stock",
                    { by: item.quantity, where: { id: item.product.id }, transaction }
                );
            };

            // Handle online payment completion
            let finalPaymentStatus = order.paymentStatus;
            if(paymentMethod !== 'cod'){
                const {razorpay_payment_id, razorpay_order_id}=req.body;

                await Payment.create({
                    orderId:order.id,
                    amount:totalAmount,
                    status:true,
                    paymentMethod:paymentMethod,
                    razorpayPaymentId: razorpay_payment_id,
                    razorpayOrderId: razorpay_order_id,
                },{transaction});

                await Order.update({
                    paymentStatus:'completed'
                },{where:{id:order.id},transaction})
                
                finalPaymentStatus = 'completed';
            }

            //update user points - only deduct used points immediately
            let newLoyaltyPoints = Math.max(0, user.loyaltyPoints - pointsUsed);
            let newTotalPointsEarned;
        
            
            // Add earned points only if payment status is 'completed'
            if (finalPaymentStatus === 'completed' && pointsEarned > 0) {
                newLoyaltyPoints += pointsEarned;
                newTotalPointsEarned = user.totalPointsEarned + pointsEarned;
              
            }

            

            await User.update({
                loyaltyPoints: newLoyaltyPoints,
                totalPointsEarned: newTotalPointsEarned
            }, {
                where: { id: userId }, transaction
            })

            // point transaction 

            if (pointsUsed > 0) {
                await PointsTransaction.create({
                    userId,
                    orderId: order.id,
                    type: 'redeemed',
                    points: -pointsUsed,
                    reason: `Redeemed for ${DiscountPercentage(pointsUsed + user.loyaltyPoints)}% discount`,
                    balanceAfter: user.loyaltyPoints - pointsUsed
                }, { transaction })
            }

            // Only create earned points transaction if payment status is 'completed'
            if (pointsEarned > 0 && finalPaymentStatus === 'completed') {
                await PointsTransaction.create({
                    userId,
                    orderId: order.id,
                    type: 'earned',
                    points: pointsEarned,
                    reason: `Earned from order ${order.orderNumber}`,
                    balanceAfter: newLoyaltyPoints
                }, { transaction })
            }

            // clear cart
            await CartItem.destroy({ where: { cartId: cart.id }, transaction })
            await transaction.commit();

            // complete order
            const completeOrder = await Order.findByPk(order.id, {
                include: [{
                    model: OrderItems,
                    as: "orderItems"
                },
                {
                    model: Address,
                    as: "shippingAddress"
                }]
            })

            res.status(200).json({
                error: false,
                message: 'Order created successfully',
                order: completeOrder
            });
        } catch (error) {
            if (transaction && !transaction.finished) {
                await transaction.rollback();
            }
            console.error("Error creating order:", error);
            res.status(500).json({ message: "Failed to create order", error: error.message });
        }
    },

    //--------------------------(get user's Orders)-------------------------
    getUserOrders: async (req, res) => {
        try {
            const userId = req.user.id

            const orders = await Order.findAll({
                where: { userId },
                include: [{
                    model: OrderItems,
                    as: 'orderItems'
                }, {
                    model: Address,
                    as: 'shippingAddress'
                }],
                order: [['createdAt', 'DESC']]
            });

            res.status(200).json({
                error: false,
                message: 'Orders retrieved successfully',
                orders
            });
        } catch (error) {
            console.error("Error retrieving orders:", error);
            res.status(500).json({
                error: true,
                message: "Failed to retrieve orders",
                error: error.message
            });
        }
    },
    //--------------------------(get single Order)-------------------------
    getOrderById: async (req, res) => {
        try {
            const userId = req.user.id
            const { orderId } = req.params;

            const order = await Order.findOne({
                where: { id: orderId, userId },
                include: [{
                    model: OrderItems,
                    as: 'orderItems'
                }, {
                    model: Address,
                    as: 'shippingAddress'
                }, {
                    model: PointsTransaction,
                    as: 'pointTransaction'
                }]
            })
            if (!order) {
                return res.status(404).json({ message: "Order not found" });
            }


            res.status(200).json({
                error: false,
                order
            })
        } catch (error) {
            console.error("Error fetching order:", error);
            res.status(500).json({ message: "Failed to fetch order", error: error.message });

        }
    },
    //--------------------------(cancel Order)-------------------------
    cancelOrder: async (req, res) => {
        const transaction = await db.sequelize.transaction();
        try {
            const userId = req.user.id
            const { orderId } = req.params;
            const order = await Order.findOne({
                where: { id: orderId, userId },
                include: [{
                    model: OrderItems,
                    as: 'orderItems'
                }]
            });

            if (!order) {
                await transaction.rollback();
                res.status(404).json({
                    error: true,
                    message: 'order not found'
                })
            }

            if (['cancelled', 'delivered', 'shipped'].includes(order.orderStatus)) {
                await transaction.rollback();
                res.status(400).json({
                    error: true,
                    message: `cannot cancel order with status:${order.orderStatus}`
                })
            }

            //update order status
            await Order.update({
                orderStatus: 'cancelled',
                cancelledAt: new Date()
            }, {
                where: { id: orderId },
                transaction
            })

            //restore product stock
            for (let item of order.orderItems) {
                await Product.increment(
                    "stock",
                    { by: item.quantity, where: { id: item.productId }, transaction }
                );
            }

            //refund points
            const user = await User.findByPk(userId)
            const pointsToRefund = order.loyaltyPoints - order.pointsEarned;

            if (pointsToRefund !== 0) {
                await User.update({
                    loyaltyPoints: user.loyaltyPoints + pointsToRefund
                }, { where: { id: userId }, transaction });


                // point transaction
                await PointsTransaction.create({
                    userId,
                    orderId: order.id,
                    type: 'refunded',
                    points: pointsToRefund,
                    reason: `Refund for cancelled order ${order.orderNumber}`,
                    balanceAfter: user.loyaltyPoints + pointsToRefund

                }, { transaction })
            }

            await transaction.commit();

            res.status(200).json({
                message: "Order cancelled successfully",
                pointsRefunded: pointsToRefund
            });


        } catch (error) {
            await transaction.rollback();
            console.error("Error cancelling order:", error);
            res.status(500).json({ message: "Failed to cancel order", error: error.message });

        }
    },




}