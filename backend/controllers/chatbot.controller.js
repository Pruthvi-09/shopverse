const db = require('../model/index');
const Product = db.product;
const Category = db.category;
const Reviews = db.reviews;
const User = db.user;
const Orders = db.order;
const OrderItems = db.orderItems;
const { Op } = require('sequelize');
const chatbotService = require('../util/chatbot.service');

module.exports = {

    /**
     * POST /api/chatbot/chat
     * Main chat endpoint
     */
    chat: async (req, res) => {
        try {
            const { message, history } = req.body;
            const userId = req.user?.id;

            if (!message || !message.trim()) {
                return res.status(400).json({
                    error: true,
                    message: 'Message is required'
                });
            }

            console.log(`🤖 CHATBOT: User ${userId || 'guest'} sent: "${message.slice(0, 100)}"`);

            // Fetch catalog data from database
            const [
                products,
                categories,
                brands,
                userOrders,
                recentReviews
            ] = await Promise.all([
                // Products with basic info
                Product.findAll({
                    include: [{
                        model: Category,
                        as: 'Category',
                        attributes: ['id', 'name']
                    }],
                    limit: 100,
                    order: [['createdAt', 'DESC']]
                }),
                // All categories
                Category.findAll({
                    attributes: ['id', 'name', 'description'],
                    where: { isActive: true }
                }),
                // All brands
                Product.findAll({
                    attributes: [
                        'brand',
                        [db.sequelize.fn('MAX', db.sequelize.col('brandLogo')), 'brandLogo']
                    ],
                    where: { brand: { [Op.ne]: null } },
                    group: ['brand'],
                    raw: true
                }),
                // User's recent orders (if logged in)
                userId ? Orders.findAll({
                    where: { userId },
            include: [{
                model: OrderItems,
                as: 'orderItems',
                include: [{
                    model: Product,
                    as: 'Products',
                    attributes: ['id', 'name', 'price']
                }]
            }],
                    order: [['createdAt', 'DESC']],
                    limit: 5
                }) : [],
                // Recent reviews
                Reviews.findAll({
                    include: [
                        { model: User, as: 'user', attributes: ['id', 'name'] },
                        { model: Product, as: 'product', attributes: ['id', 'name', 'price'] }
                    ],
                    order: [['createdAt', 'DESC']],
                    limit: 20
                })
            ]);

            // Format products for the AI
            const formattedProducts = products.map(p => ({
                id: p.id,
                name: p.name,
                brand: p.brand,
                price: parseFloat(p.price) || 0,
                rating: parseFloat(p.rating) || 0,
                stock: parseInt(p.stock) || 0,
                category: p.Category?.name || 'Uncategorized',
                description: (p.description || '').slice(0, 300),
                isFeatured: p.isFeatured || false
            }));

            // Format categories
            const formattedCategories = categories.map(c => ({
                id: c.id,
                name: c.name,
                description: c.description
            }));

            // Format brands
            const formattedBrands = brands.map(b => b.brand).filter(Boolean);

            // Format orders for user context
            const formattedOrders = userOrders.map(o => ({
                id: o.id,
                orderNumber: o.orderNumber,
                status: o.orderStatus,
                total: parseFloat(o.totalAmount) || 0,
                date: o.createdAt,
                items: (o.orderItems || []).map(i => ({
                    product: i.Products?.name || 'Unknown',
                    quantity: i.quantity,
                    price: parseFloat(i.price) || 0
                }))
            }));

            // User context for personalization
            let userContext = null;
            if (userId) {
                const user = await User.findByPk(userId, {
                    attributes: ['id', 'name', 'email', 'role', 'loyaltyPoints']
                });
                if (user) {
                    userContext = {
                        name: user.name,
                        email: user.email,
                        role: user.role,
                        loyaltyPoints: user.loyaltyPoints,
                        recentOrders: formattedOrders.slice(0, 3)
                    };
                }
            }

            // Build catalog data
            const catalogData = {
                products: formattedProducts,
                categories: formattedCategories,
                brands: formattedBrands,
                orders: formattedOrders,
                reviews: recentReviews.map(r => ({
                    product: r.product?.name || 'Unknown',
                    rating: r.rating,
                    comment: (r.comment || '').slice(0, 200),
                    user: r.user?.name || 'Anonymous'
                }))
            };

            // Get AI response
            const result = await chatbotService.chat(
                message,
                history || [],
                catalogData,
                userContext
            );

            // Detect language from the original message
            const langInfo = chatbotService.detectLanguage(message);

            return res.status(200).json({
                error: false,
                message: 'Chat response generated',
                data: {
                    response: result.response,
                    language: langInfo,
                    model: result.model,
                    productIds: result.productIds || []
                }
            });

        } catch (error) {
            console.error('🤖 CHATBOT ERROR:', error);
            return res.status(500).json({
                error: true,
                message: 'Failed to process chat message',
                details: error.message
            });
        }
    },

    /**
     * GET /api/chatbot/language
     * Detect language of a given text
     */
    detectLanguage: async (req, res) => {
        try {
            const { text } = req.query;
            if (!text) {
                return res.status(400).json({
                    error: true,
                    message: 'Text query parameter is required'
                });
            }

            const langInfo = chatbotService.detectLanguage(text);

            return res.status(200).json({
                error: false,
                data: langInfo
            });

        } catch (error) {
            return res.status(500).json({
                error: true,
                message: error.message
            });
        }
    }
};
