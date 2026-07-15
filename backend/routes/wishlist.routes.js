const wishlistRouter=require('express').Router()
const { body, param } = require('express-validator')
const { addToWishlist, getAllWishlistItems, removeFromWishlist, moveToCart, checkWishList, clearWishlist } = require('../controllers/wishlist.controller')
const { isAuth } = require('../middleware/isAuth.middleware')
const { isCustomer } = require('../middleware/isCustomer.middleware')

wishlistRouter.post('/addtowishlist',isAuth,isCustomer,[
    body('productId').isInt().withMessage('Valid product ID is required')
],addToWishlist)
wishlistRouter.get('/getallwishlist',isAuth,isCustomer,getAllWishlistItems)
wishlistRouter.post('/removefromwishlist/:wishlistId',isAuth,isCustomer,[
    param('wishlistId').isInt().withMessage('Valid wishlist ID is required')
],removeFromWishlist)
wishlistRouter.post('/movetocart/:wishlistId',isAuth,isCustomer,[
    param('wishlistId').isInt().withMessage('Valid wishlist ID is required'),
    body('quantity').optional().isInt({ min: 1 }).withMessage('Quantity must be at least 1')
],moveToCart)
wishlistRouter.get('/checkwishlist/:productId',isAuth,isCustomer,[
    param('productId').isInt().withMessage('Valid product ID is required')
],checkWishList)
wishlistRouter.delete('/clearwishlist',isAuth,isCustomer,clearWishlist)


module.exports=wishlistRouter