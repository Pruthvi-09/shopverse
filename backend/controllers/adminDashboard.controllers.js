const db = require("../model/index");
const Order = db.order;
const OrderItems = db.orderItems;
const User = db.user;
const Product = db.product;
const Reviews = db.reviews;
const { Op } = require("sequelize");

module.exports = {

    // get dashboard stats
    getDashboardStats: async (req, res) => {
        try {
            // total revenue
            const totalRevenue = await Order.sum('totalAmount', { where: { paymentStatus: 'completed' } })

            // total Orders
            const totalOrders = await Order.count()

            //total users
            const totalUsers = await User.count()

            //total products
            const totalProducts = await Product.count()

            // orders by status
            const orderByStatus = await Order.findAll({
                attributes: [
                    'orderStatus',
                    [db.sequelize.fn('COUNT', db.sequelize.col('id')), 'count']
                ],
                group: ['orderStatus']
            })

            // revenue this month
            const now = new Date();
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
            const monthlyRevenue = await Order.sum('totalAmount', {
                where: {
                    paymentStatus: 'completed',
                    createdAt: { [Op.gte]: startOfMonth }
                }
            })

            // order this month
            const monthlyOrders = await Order.findAll({
                where: { createdAt: { [Op.gte]: startOfMonth } }
            })

            // pending orders
            const pendingOrders = await Order.findAll({
                where: { orderStatus: 'pending' }
            })
            
            // Low Stock Products (stock < 10)
            const lowStockProducts = await Product.count({
                where: { stock: { [Op.lt]: 10 } },
            });

            res.status(200).json({
                error: false,
                stats: {
                    totalRevenue: parseFloat(totalRevenue || 0).toFixed(2),
                    totalOrders,
                    totalUsers,
                    totalProducts,
                    monthlyRevenue: parseFloat(monthlyRevenue || 0).toFixed(2),
                    monthlyOrders: monthlyOrders.length,
                    pendingOrders: pendingOrders.length,
                    lowStockProducts,
                    orderByStatus,
                },
            });
        } catch (error) {
            console.error("Error fetching dashboard stats:", error);
            res.status(500).json({
                error: true,
                message: "Failed to fetch dashboard stats",
                details: error.message,
            });
        }
    },

    // revenue analytics
    getRevenueAnalytics: async (req, res) => {
        try {

            const { period = 'daily', startDate, endDate } = req.query

            let groupby;
            //grouping format

            if (period === 'daily') {
                groupby = db.sequelize.fn('DATE', db.sequelize.col('createdAt')); 
            } else if (period === 'monthly') {
                groupby = db.sequelize.fn('DATE_FORMAT', db.sequelize.col('createdAt'), "%Y-%m")
            } else if (period === 'yearly') {
                groupby = db.sequelize.fn('DATE_FORMAT', db.sequelize.col('createdAt'), "%Y")
            }

            const where = { paymentStatus: 'completed' }
            if (startDate && endDate) {
                where.createdAt = {
                    [Op.between]: [new Date(startDate), new Date(endDate)]
                };
            }

            const revenueData = await Order.findAll({
                attributes: [
                    [groupby, 'date'],
                    [db.sequelize.fn('SUM', db.sequelize.col('totalAmount')), 'revenue'],
                    [db.sequelize.fn('COUNT', db.sequelize.col('id')), 'orderCount']
                ],
                where: where,
                group: [groupby],
                order: [[groupby, 'ASC']]
            })

            res.status(200).json({
                error: false,
                period,
                data: revenueData,
            });
        } catch (error) {
            console.error("Error fetching revenue analytics:", error);
            res.status(500).json({
                error: true,
                message: "Failed to fetch revenue analytics",
                details: error.message,
            });
        }
    },

    // top selling product
    getTopProducts: async (req, res) => {
        try {
            const { limit = 10 } = req.query

            const topProducts = await OrderItems.findAll({
                attributes: [
                    'productId',
                    'productName',
                    [db.sequelize.fn('COUNT', db.sequelize.col('quantity')), 'totalSales'],
                    [db.sequelize.fn('SUM', db.sequelize.col('subtotal')), 'totalRevenue']
                ],
                include: [{
                    model: Product,
                    as: 'Products', // In association/association.js, OrderItems belongsTo Product as 'Products'!
                    attributes: ["id", "name", "price", "stock"]
                }],
                group: ['productId', 'productName'],
                order: [[db.sequelize.fn("SUM", db.sequelize.col("quantity")), "DESC"]],
                limit: parseInt(limit),
            })

            res.status(200).json({
                error: false,
                topProducts,
            });

        } catch (error) {
            console.error("Error fetching top products:", error);
            res.status(500).json({
                error: true,
                message: "Failed to fetch top products",
                details: error.message,
            });
        }
    }
}