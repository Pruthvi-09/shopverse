const db = require('../model/index');
const User = db.user;

module.exports = {
    isCustomer: async (req, res, next) => {
        try {
            if (!req.user || !req.user.id) {
                return res.status(401).json({
                    error: true,
                    message: "Authentication required",
                });
            }

            // Fetch user from database to get role
            const user = await User.findByPk(req.user.id);

            if (!user) {
                return res.status(401).json({
                    error: true,
                    message: "User not found",
                });
            }

            // Check if user is admin (admins cannot perform customer actions)
            if (user.role === 'admin') {
                return res.status(403).json({
                    error: true,
                    message: "Admin accounts cannot perform customer actions. Please use a customer account.",
                });
            }

            // Attach full user data to request
            req.user = user;
            next();

        } catch (error) {
            console.error("Error in customer middleware:", error);
            res.status(500).json({
                error: true,
                message: "Authorization check failed",
            });
        }
    }
};
