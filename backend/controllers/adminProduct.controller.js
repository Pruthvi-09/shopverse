const db = require("../model/index");
const Product = db.product;
const Category = db.category;
const { Op } = require("sequelize");
const { order } = require("../model");
const { validationResult } = require('express-validator')

module.exports = {


    // get all products
    getAllProducts: async (req, res) => {
        try {

            const { limit = 10, page = 1, categoryId, search, minPrice, maxPrice, inStock } = req.query
            const offset = (page - 1) * limit

            const where = {}

            //-------------------------------
            if (categoryId) {
                where.categoryId = categoryId
            }
            if (search) {
                where.name = { [Op.like]: `%{search}%` }
            }

            if (minPrice && maxPrice) {
                where.price = {
                    [Op.between]: [minPrice, maxPrice]
                }
            }
            if (inStock === "true") {
                whereClause.stock = { [db.Sequelize.Op.gt]: 0 };
            } else if (inStock === "false") {
                whereClause.stock = 0;
            }


            const { count, row } = await Product.findAndCountAll({
                where: where,
                include: [{
                    model: Category,
                    as: 'category',
                    attributes: ['id', 'name']

                }],
                offset: parseInt(offset),
                limit: parseInt(limit),
                order: ['createdAt', 'DESC']
            })

            res.status(200).json({
                error: false,
                products: row,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages: Math.ceil(count / limit),
                    totalProducts: count,
                    limit: parseInt(limit)
                }
            })

        } catch (error) {
            console.error("Error fetching products:", error);
            res.status(500).json({
                error: true,
                message: "Failed to fetch products",
                details: error.message,
            });
        }
    },

    //update stock

    updateStock: async (req, res) => {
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

            const { productId } = req.params
            const { stock } = req.body

            const product = await Product.findByPk(productId)
            if (!product) {
                return res.status(404).json({
                    error: true,
                    message: "Product not found",
                });
            }

            await product.update({ stock });

            res.status(200).json({
                error: false,
                message: "Stock updated successfully",
                product,
            });
        } catch (error) {
            console.error("Error updating stock:", error);
            res.status(500).json({
                error: true,
                message: "Failed to update stock",
                details: error.message,
            });
        }
    },
    //get low stock product
    getLowStockProduct: async (req, res) => {
        try {

            const { count = 10 } = req.params

            const products = await Product.findAll({
                where: {
                    stock: { [Op.lt]: parseInt(count) },
                },
                include: [
                    {
                        model: Category,
                        as: "Category",
                        attributes: ["id", "name"],
                    },
                ],
                order: [["stock", "ASC"]],
            });

            res.status(200).json({
                error: false,
                products,
                count: products.length,
            });

        } catch (error) {
            console.error("Error fetching low stock products:", error);
            res.status(500).json({
                error: true,
                message: "Failed to fetch low stock products",
                details: error.message,
            });
        }
    }



}