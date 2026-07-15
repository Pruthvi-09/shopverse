const adminReviewRouter = require("express").Router()
const { param } = require('express-validator')

const { isAuth } = require("../middleware/isAuth.middleware");
const { isAdmin } = require("../middleware/isAdmin.middleware");
const { getAllReviews } = require("../controllers/adminReviews.controller");
const { deleteReview } = require("../controllers/reviews.controllers");
const { adminLimiter } = require("../middleware/rateLimiter.middleware");



adminReviewRouter.get("/",adminLimiter, isAuth, isAdmin, getAllReviews);
adminReviewRouter.delete("/:reviewId",adminLimiter, isAuth, isAdmin,[
    param('reviewId').isInt().withMessage('Valid review ID is required')
],deleteReview);

module.exports = adminReviewRouter;
