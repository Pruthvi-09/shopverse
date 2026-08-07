const reviewRoute=require('express').Router()
const { body, param } = require('express-validator')
const { addReview, getProductReviews, getUserReviews, getReviewById, updateReview, deleteReview } = require('../controllers/reviews.controllers')
const { isAuth } = require('../middleware/isAuth.middleware')
const upload = require('../middleware/multer.middleware')
const { completeSanitize } = require('../middleware/validatorSanitizers')
const { isAdmin } = require('../middleware/isAdmin.middleware')



reviewRoute.post(
    '/add-review',isAuth,
    upload.array('review',5),
    [
    body('productId').isInt().withMessage('Valid product ID is required'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
    body('comment')
        .notEmpty().withMessage('Comment is required')
        .trim()
        .customSanitizer(completeSanitize)
],
    addReview)

reviewRoute.get("/review/:productId",isAuth,[
    param('productId').isInt().withMessage('Valid product ID is required')
],getProductReviews)
reviewRoute.get("/my-reviews",isAuth,getUserReviews)

reviewRoute.get("/review/:reviewId",isAuth,[
    param('reviewId').isInt().withMessage('Valid review ID is required')
],getReviewById)

reviewRoute.patch(
    '/review/:reviewId',isAuth,
    upload.array('review',5),
    [
    param('reviewId').isInt().withMessage('Valid review ID is required'),
    body('rating').optional().isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
    body('comment')
        .optional()
        .notEmpty().withMessage('Comment cannot be empty')
        .trim()
        .customSanitizer(completeSanitize)
],
    updateReview)

reviewRoute.delete("/review/:reviewId", isAuth,[
    param('reviewId').isInt().withMessage('Valid review ID is required')
], deleteReview);
 
module.exports=reviewRoute