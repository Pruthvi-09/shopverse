const db = require('../model/index')
const Cart = db.cart
const CartItems = db.cartitem
const Product = db.product;
const Category = db.category
const { Op, where } = require('sequelize');
const { validationResult } = require('express-validator')

module.exports = {

    // ---------------------------add to cart-----------------------------
    addToCart: async (req, res) => {
        try {
            console.log('🛒 ADD TO CART REQUEST:', { userId: req.user?.id, body: req.body });
            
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

            const userId = req.user.id
            const { productId, quantity } = req.body

            console.log('🔍 Looking for product:', productId);
            console.log('🔍 Looking for product:', productId);
            const product = await Product.findByPk(productId)
            if (!product) {
                console.log('❌ Product not found');
                return res.status(404).json({
                    error: true,
                    message: 'Product not found',
                });
            }

            console.log('✅ Product found:', product.name);

            if (product.stock < quantity) {
                console.log('❌ Insufficient stock');
                return res.status(400).json({
                    error: true,
                    message: `Only ${product.stock} items available in stock`
                })
            }
            // create cart
            console.log('🔍 Looking for cart for userId:', userId);
            let cart = await Cart.findOne({ where: { userId } })
            if (!cart) {
                console.log('📦 Creating new cart');
                cart = await Cart.create({ userId })
            }
            console.log('✅ Cart found/created:', cart.id);

            console.log('✅ Cart found/created:', cart.id);

            // find items from cart

            let cartItems = await CartItems.findOne({ where: { cartId: cart.id, productId } })
            if (cartItems) {
                console.log('📝 Updating existing cart item');
                const newQuantity = cartItems.quantity + quantity

                if (product.stock < newQuantity) {
                    return res.status(400).json({
                        error: true,
                        message: `Cannot add more. Only ${product.stock} items available in stock`,
                    });
                }

                await cartItems.update({
                    quantity: newQuantity
                })
            } else {
                console.log('✨ Creating new cart item');
                //create new cart
                cartItems = await CartItems.create({
                    cartId: cart.id,
                    quantity,
                    productId
                })
            }
            console.log('✅ SUCCESS - Item added to cart!');
            return res.status(200).json({
                error: false,
                message: 'Product added to cart successfully',
                data: cartItems,
            });

        } catch (error) {
            console.log('❌ ERROR in addToCart:', error.message);
            return res.status(500).json({
                error: true,
                message: error.message,
            });
        }
    },

    //---------------------------get User's cart---------------------------

    getCart: async (req, res) => {
        try {

            const userId = req.user.id

            const cart = await Cart.findOne({
                where: { userId },
                include: [{
                    model: CartItems,
                    as: 'items',
                    include: [{
                        model: Product,
                        as: 'product',
                        include: [{
                            model: Category,
                            as: 'Category',
                            attributes: ['id', 'name']
                        }]
                    }]
                }]
            })
            if (!cart || !cart.items || cart.items.length === 0) {
                return res.status(200).json({
                    error: false,
                    message: 'Cart is empty',
                    data: {
                        cart: null,
                        items: [],
                        summary: {
                            subtotal: 0,
                            totalItems: 0,
                            totalQuantity: 0,
                        },
                    },
                });
            }


            // calculate cart summary
            let subtotal = 0
            let totalQuantity = 0

            // it will return each items data using map function
            const items = cart.items.map((item) => {
                const itemTotal = parseFloat(item.product.price) * item.quantity
                subtotal += itemTotal
                totalQuantity += item.quantity

                return {
                    id: item.id,
                    quantity: item.quantity,
                    product: {
                        id: item.product.id,
                        name: item.product.name,
                        price: item.product.price,
                        stock: item.product.stock,
                        brand: item.product.brand,
                        brandLogo: item.product.brandLogo,
                        images: item.product.images,
                        category: item.product.Category,
                    },
                    itemTotal: itemTotal.toFixed(2),
                };
            })
            return res.status(200).json({
                error: false,
                message: 'Cart fetched successfully',
                data: {
                    cartId: cart.id,
                    items,
                    summary: {
                        subtotal: subtotal.toFixed(2),
                        totalItems: items.length,
                        totalQuantity,
                    },
                },
            });

        } catch (error) {
            return res.status(500).json({
                error: true,
                message: error.message,
            });
        }
    },
    //---------------------------update cart item quantity---------------------------

    updateCartItem: async (req, res) => {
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
            const { cartItemId } = req.params
            const { quantity } = req.body

            if (!quantity || quantity < 1) {
                return res.status(400).json({
                    error: true,
                    message: 'quantity must be at least 1'
                })
            }

            //find a cart with userId
            const cart = await Cart.findOne({ where: { userId } })
            if (!cart) {
                return res.status(404).json({
                    error: true,
                    message: 'Cart not found',
                });
            }

            //find a cartItem with cart Id
            const cartItem = await CartItems.findOne({
                where: { id: cartItemId, cartId: cart.id },
                include: [{
                    model: Product,
                    as: 'product'
                }]
            })

            if (!cartItem) {
                return res.status(404).json({
                    error: true,
                    message: 'CartItems not found',
                });
            }

            // check availability
            if (cartItem.product.stock < quantity) {
                return res.status(400).json({
                    error: true,
                    message: `Only ${cartItem.product.stock} items available in stock`,
                });
            }

            await cartItem.update({
                quantity
            })

            return res.status(200).json({
                error: false,
                message: 'Cart item updated successfully',
                data: cartItem,
            });


        } catch (error) {
            return res.status(500).json({
                error: true,
                message: error.message,
            });

        }
    },
    //---------------------------remove cart item from cart---------------------------

    removeCartItem: async (req, res) => {
        try {

            const userId = req.user.id
            const { cartItemId } = req.params

            //find a cart
            const cart = await Cart.findOne({ where: { userId } })
            if (!cart) {
                return res.status(404).json({
                    error: true,
                    message: 'Cart not found',
                });
            }

            // find cartItem with cartId
            const cartItem = await CartItems.findOne({
                where: { id: cartItemId, cartId: cart.id }
            })

            if (!cartItem) {
                return res.status(404).json({
                    error: true,
                    message: 'Cart item not found',
                });
            }

            await cartItem.destroy();
            return res.status(200).json({
                error: false,
                message: 'Item removed from cart successfully',
            });

        } catch (error) {
            return res.status(500).json({
                error: true,
                message: error.message,
            });
        }
    },
    //---------------------------clear cart ---------------------------

    clearCart: async (req, res) => {
        try {

            const userId = req.user.id

            //find cart
            //find a cart
            const cart = await Cart.findOne({ where: { userId } })
            if (!cart) {
                return res.status(404).json({
                    error: true,
                    message: 'Cart not found',
                });
            }

            await CartItems.destroy({ where: { cartId: cart.id } })
            return res.status(200).json({
                error: false,
                message: 'Cart cleared successfully',
            });


        } catch (error) {
            return res.status(500).json({
                error: true,
                message: error.message,
            });
        }
    },

       //---------------------------clear cart ---------------------------
   getCount:async(req,res)=>{
    try {

      const userId = req.user.id;

      const cart = await Cart.findOne({
        where: { userId },
        include: [
          {
            model: CartItems,
            as: 'items',
          },
        ],
      });

      const count = cart && cart.items ? cart.items.length:0
      
      return res.status(200).json({
        error: false,
        message: 'Cart count fetched successfully',
        data: { count },
      });
        
    } catch (error) {
         return res.status(500).json({
        error: true,
        message: error.message,
      });
    }
   }
 




}