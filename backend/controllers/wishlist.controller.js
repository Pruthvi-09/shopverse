const { where, Model } = require('sequelize');
const db = require('../model/index')
const Wishlist = db.wishlist
const Product = db.product;
const Cart = db.cart;
const CartItem = db.cartitem;
const Category = db.category
const { validationResult } = require('express-validator')

module.exports = {

    // add to wishlist
    addToWishlist: async (req, res) => {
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

            const userId = req.user.id
            const { productId } = req.body

            const product = await Product.findByPk(productId)
            if (!product) {
                return res.status(404).json({
                    error: true,
                    message: 'Product not found',
                });
            }

            // check is existing product is already available 
            const existingItem = await Wishlist.findOne({
                where: { productId, userId }
            })
            if (existingItem) {
                return res.status(400).json({
                    error: true,
                    message: 'Product already in wishlist',
                });
            }

            const wishlistItem = await Wishlist.create({
                userId,
                productId
            })


            return res.status(201).json({
                error: false,
                message: 'Product added to wishlist successfully',
                data: wishlistItem,
            });



        } catch (error) {
            return res.status(500).json({
                error: true,
                message: error.message,
            });

        }
    },

    // get wishlist
    getAllWishlistItems: async (req, res) => {
        try {
            const userId = req.user.id

            const wishlistItems = await Wishlist.findAll({
                where: { userId },
                include: [{
                    model: Product,
                    as: 'product',
                    include: [{
                        model: Category,
                        as: 'Category',
                        attributes: ['id', 'name']
                    }]
                }],
                order: [['createdAt', 'DESC']],
            })

            res.status(200).json({
                error: false,
                message: 'wishlist items fetched successfully',
                data: {
                    items: wishlistItems,
                    count: wishlistItems.length,
                }
            })

        } catch (error) {
            return res.status(500).json({
                error: true,
                message: error.message,
            });

        }
    },

    //remove from wishlist
    removeFromWishlist: async (req, res) => {
        try {
            const userId = req.user.id;
            const { wishlistId } = req.params

            const wishlistItem = await Wishlist.findOne({
                where: { id: wishlistId, userId }
            })
            if (!wishlistItem) {
                return res.status(404).json({
                    error: true,
                    message: 'Wishlist item not found',
                });
            }

            await wishlistItem.destroy()
            return res.status(200).json({
                error: false,
                message: 'Item removed from wishlist successfully',
            });


        } catch (error) {
            return res.status(500).json({
                error: true,
                message: error.message,
            });


        }
    },
    // move to cart
    moveToCart: async (req, res) => {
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

            const userId = req.user.id
            const { wishlistId } = req.params
            const { quantity = 1 } = req.body

            const wishlistItem = await Wishlist.findOne({
                where: { id: wishlistId, userId },
                include: [{
                    model: Product,
                    as: 'product',
                    include: [{
                        model: Category,
                        as: 'Category'
                    }]
                }]
            })
            if (!wishlistItem) {
                return res.status(404).json({
                    error: true,
                    message: 'Wishlist item not found',
                });
            }

            const product = wishlistItem.product

            if (product.stock < quantity) {
                return res.status(400).json({
                    error: true,
                    message: `Only ${product.stock} items available in stock`,
                });
            }
            //get or create cart 
            let cart = await Cart.findOne({ where: { userId } })
            if (!cart) {
                cart = await Cart.create({ userId })
            }

            //check item is already in cart
            let cartItem = await CartItem.findOne({
                where: { cartId: cart.id, productId: product.id }
            })

            if (cartItem) {
                const newQuantity = cartItem.quantity + quantity
                if (product.stock < newQuantity) {
                    return res.status(400).json({
                        error: true,
                        message: `Only ${product.stock} items available in stock`,
                    });
                }

                cartItem.update({
                    quantity: newQuantity
                })
            } else {
                cartItem = await CartItem.create({
                    cartId: cart.id,
                    productId: product.id,
                    quantity
                })
            }

            // remove from wishlist
            await wishlistItem.destroy()

            return res.status(200).json({
                error: false,
                message: 'Product moved to cart successfully',
                data: cartItem,
            });
        } catch (error) {
            return res.status(500).json({
                error: true,
                message: error.message,
            });


        }
    },
    //check if product is in wishlist
    checkWishList: async (req, res) => {
        try {

            const userId = req.user.id
            const { productId } = req.params

            // find item from wishlist
            const wishlistItem = await Wishlist.findOne({
                where: {
                    productId,
                    userId
                }
            })

            return res.status(200).json({
                error: false,
                message: 'Wishlist status fetched',
                data: {
                    inWishlist: !!wishlistItem,
                    wishlistId: wishlistItem ? wishlistItem.id : null
                }
            })

        } catch (error) {
            return res.status(500).json({
                error: true,
                message: error.message,
            });
        }
    },
      // Clear entire wishlist
  clearWishlist: async (req, res) => {
    try {
      const userId = req.user.id;

      await Wishlist.destroy({ where: { userId } });

      return res.status(200).json({
        error: false,
        message: 'Wishlist cleared successfully',
      });
    } catch (error) {
      return res.status(500).json({
        error: true,
        message: error.message,
      });
    }
  },
}