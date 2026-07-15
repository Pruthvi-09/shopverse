const cartRouter=require('express').Router()
const { body, param } = require('express-validator')
const { addToCart, getCart, updateCartItem, removeCartItem, clearCart, getCount } = require('../controllers/cart.controller')
const { isAuth } = require('../middleware/isAuth.middleware')
const { isCustomer } = require('../middleware/isCustomer.middleware')


cartRouter.post('/create-cart',isAuth,isCustomer,[
    body('productId').isInt().withMessage('Valid product ID is required'),
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1')
]
,addToCart)
cartRouter.get('/getCart',isAuth,isCustomer,getCart)
cartRouter.patch('/update-quantity/:cartItemId',isAuth,isCustomer,[
    param('cartItemId').isInt().withMessage('Valid cart item ID is required'),
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1')
],updateCartItem)

cartRouter.delete('/delete-cartitem/:cartItemId',isAuth,isCustomer,[
    param('cartItemId').isInt().withMessage('Valid cart item ID is required')
]
,removeCartItem)
cartRouter.delete('/clear-cart',isAuth,isCustomer,clearCart)
cartRouter.get('/getcount',isAuth,isCustomer,getCount)


module.exports=cartRouter