const db = require("../model/index");
const Category = db.category;
const Product = db.product;

module.exports = {
    getAllCategories: async (req, res) => {
        try {
            const categories = await Category.findAll({
                include: [
                    {
                        model: Product,
                        as: "Product",
                        attributes: ["id"],
                    },
                ],
            });

            // add product count
            const categoriesWithCount = categories.map((cat) => ({
                ...cat.toJSON(), // it converts sequelize model instance into simple js object(it is sequelize's tojson not javascripts)
                productCount: cat.Product.length
            }))

            res.status(200).json({
                error: false,
                categories: categoriesWithCount,
            });
        } catch (error) {
            console.error("Error fetching categories:", error);
            res.status(500).json({
                error: true,
                message: "Failed to fetch categories",
                details: error.message,
            });

        }
    },

    deleteCategory: async (req, res) => {
        try {

            const { categoryId } = req.params;
            const productCount = await Product.count({ where: categoryId })

            if (productCount > 0) {
                return res.status(400).json({
                    error: true,
                    message: `Cannot delete category. It has ${productCount} products.`,
                });
            }

            // find category
            const category = await Category.findByPk(categoryId);
            if (!category) {
                return res.status(404).json({
                    error: true,
                    message: "Category not found",
                });
            }

            // delete category
            await category.destroy();

            res.status(200).json({
                error: false,
                message: "Category deleted successfully",
            });
        } catch (error) {
            console.error("Error deleting category:", error);
            res.status(500).json({
                error: true,
                message: "Failed to delete category",
                details: error.message,
            });
        }
    }
}