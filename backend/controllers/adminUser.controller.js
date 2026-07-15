const db = require("../model/index");
const User = db.user;
const Order = db.order;
const PointsTransaction = db.pointsTransaction;
const { Op } = require("sequelize");
const { validationResult } = require('express-validator')

module.exports = {
    // get all users
    getAllUsers: async (req, res) => {
        try {

            const { page = 1, limit = 10, search } = req.query

            const offset = (page - 1) * limit

            const whereClause = {}

            if (search) {
                whereClause[Op.or] = [
                    { name: { [Op.like]: `%${search}%` } },
                    { email: { [Op.like]: `%${search}%` } },
                    { phone: { [Op.like]: `%${search}%` } }
                ];
            }

            // find user
            const { count, rows } = await User.findAndCountAll({
                where: whereClause,
                attributes: { exclude: ['password'] },
                order: [['createdAt', 'DESC']],
                limit: parseInt(limit),
                offset: parseInt(offset)
            })
            res.status(200).json({
                error: false,
                users: rows,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages: Math.ceil(count / limit),
                    totalUsers: count,
                    limit: parseInt(limit),
                },
            });
        } catch (error) {
            console.error("Error fetching users:", error);
            res.status(500).json({
                error: true,
                message: "Failed to fetch users",
                details: error.message,
            });
        }
    },

    //get user details

    getUserDetails: async (req, res) => {
        try {
            const { userId } = req.params
            const user = await User.findByPk(userId, {
                attributes: { exclude: ["password"] },
                include: [
                    {
                        model: Order,
                        as: "orders",
                        limit: 10,
                        order: [["createdAt", "DESC"]],
                    },
                    {
                        model: PointsTransaction,
                        as: "pointsTransactions",
                        limit: 10,
                        order: [["createdAt", "DESC"]],
                    },
                ],
            });

            if (!user) {
                return res.status(404).json({
                    error: true,
                    message: "User not found",
                });
            }

            // user statistics

            const totalOrders = await Order.count({ where: { userId } });
            const totalSpent = await Order.sum('totalAmount', {
                where: { userId, paymentStatus: 'completed' }
            })

            res.status(200).json({
                error: false,
                user,
                stats: {
                    totalOrders,
                    totalSpent: parseFloat(totalSpent || 0).toFixed(2),
                },
            });

        } catch (error) {
            console.error("Error fetching user details:", error);
            res.status(500).json({
                error: true,
                message: "Failed to fetch user details",
                details: error.message,
            });
        }
    },

    // manage user points
    manageUserPoints: async (req, res) => {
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

            const { userId } = req.params
            const { points, reason, type } = req.body; // type: 'add' or 'deduct'
            if (!points || !reason || !type) {
                return res.status(400).json({
                    error: true,
                    message: "Points, reason, and type are required",
                });
            }

            if (!["add", "deduct"].includes(type)) {
                return res.status(400).json({
                    error: true,
                    message: "Type must be 'add' or 'deduct'",
                });
            }

            const user = await User.findByPk(userId);
            if (!user) {
                await transaction.rollback();
                return res.status(404).json({
                    error: true,
                    message: "User not found",
                });
            }

            const pointValues = parseInt(points)
            const newPoints = type === 'add' ? user.loyaltyPoints + pointValues : Math.max(0, user.loyaltyPoints - pointValues)

            await user.update({
                loyaltyPoints: newPoints, transaction
            })
            // Create transaction record
            await PointsTransaction.create(
                {
                    userId,
                    orderId: null,
                    type: type === "add" ? "earned" : "redeemed",
                    points: type === "add" ? pointValues : -pointValues,
                    reason: `Admin action: ${reason}`,
                    balanceAfter: newPoints,
                },
                { transaction }
            );

            await transaction.commit();

            res.status(200).json({
                error: false,
                message: "Points updated successfully",
                newBalance: newPoints,
            });

        } catch (error) {
            await transaction.rollback();
            console.error("Error managing user points:", error);
            res.status(500).json({
                error: true,
                message: "Failed to manage points",
                details: error.message,
            });
        }
    }
}