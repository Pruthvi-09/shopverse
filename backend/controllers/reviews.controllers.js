const db = require('../model/index')
const User = db.user
const Product = db.product
const Review = db.reviews
const Order = db.order
const OrderItems = db.orderItems
const { validationResult } = require('express-validator')


module.exports = {

    // add review
    addReview: async (req, res) => {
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
            const { productId, comment } = req.body
            const rating = Number(req.body.rating);

            //images
            let images = []
            images = req.files && req.files.length > 0 ? req.files.map((image) => image.filename) : []

            //validate ratings
            if (Number.isNaN(rating) || rating < 1 || rating > 5) {
                return res.status(400).json({
                    error: true,
                    message: 'Rating must be between 1 to 5'
                });
            }

            const product = await Product.findByPk(productId)
            if (!product) {
                return res.status(404).json({
                    error: true,
                    message: 'Product not found'
                });
            }

            // check if the user already reviewed this product
            const existingRating = await Review.findOne({
                where: { userId, productId }
            })
            if (existingRating) {
                return res.status(400).json({
                    error: true,
                    message: 'you have already reviewed this product'
                });
            }

            // Check if user purchased this product (verified purchase)
            const hasPurchased = await OrderItems.findOne({
                where: { userId, productId },
                include: [{
                    model: Order,
                    as: 'Order',
                    where: {
                        orderStatus: 'delivered'
                    }
                }]
            })

            // create review
            const review = await Review.create({
                userId,
                productId,
                rating,
                comment,
                images: images,
                isVerifiedPurchase: hasPurchased ? true : false,
            })

            // review with user
            const completeReview = await Review.findByPk(review.id, {
                include: [
                    {
                        model: User,
                        as: "user",
                        attributes: ["id", "name", "profile"],
                    },
                ],
            })
            res.status(201).json({
                error: false,
                message: "Review added successfully",
                review: completeReview,
            });

        } catch (error) {
            console.error("Error adding review:", error);
            res.status(500).json({
                error: true,
                message: "Failed to add review",
                details: error.message,
            });

        }
    },

    //get product review
    getProductReviews: async (req, res) => {
        try {

            const { productId } = req.params
            const { page = 1, limit = 10 } = req.body

            const offset = (page - 1) * limit;

            //get review with user 
            const { count, rows } = await Review.findAndCountAll({
                where: { productId },
                include: [{
                    model: User,
                    as: 'user',
                    attributes: ['id', 'name', 'profile'],
                },],
                order: [['createdAt', 'DESC']],
                limit: parseInt(limit),
                offset: parseInt(offset),
            })

            //calculate average rating
            const ratingStats = await Review.findOne({
                where: { productId },
                attributes: [
                    [db.sequelize.fn('AVG', db.sequelize.col('rating')), 'avgRating'],//SELECT AVG(rating) AS avgRating FROM reviews;
                    // "sequelize.fn() is a Sequelize method used to call SQL database functions such as COUNT(), AVG(), SUM(), MIN(), and MAX(). Instead of writing raw SQL, Sequelize generates the equivalent SQL query for us."
                    [db.sequelize.fn("COUNT", db.sequelize.col("id")), "totalReviews"]
                ]
            })

            //count(group) rating by star
            const ratingDistribution = await Review.findAll({
                where: { productId },
                attributes: [
                    'rating',
                    [db.sequelize.fn('COUNT', db.sequelize.col('id')), 'count']
                ],
                group: ['rating'],
                order: [['createdAt', 'DESC']]
            })

            res.status(200).json({
                error: false,
                reviews: rows,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages: Math.ceil(count / limit),
                    totalReviews: count,
                    limit: parseInt(limit)
                },
                stats: {
                    averageRating: parseFloat(ratingStats.dataValues.avgRating || 0).toFixed(1),
                    totalReviews: parseInt(ratingStats.dataValues.totalReviews || 0),
                    distribution: ratingDistribution,

                }

            })

        } catch (error) {
            console.error("Error fetching reviews:", error);
            res.status(500).json({
                error: true,
                message: "Failed to fetch reviews",
                details: error.message,
            });
        }
    },

    // GET USER'S REVIEWS
    getUserReviews: async (req, res) => {
        try {

            const userId = req.user.id
            const reviews = await Review.findAll({
                where: { userId },
                include: [{
                    model: Product,
                    as: 'product',
                    attributes: ['id', 'name', 'price']
                }],
                order: [['createdAt', 'DESC']],
            })
            res.status(200).json({
                error: false,
                reviews,
            });
        } catch (error) {
            console.error("Error fetching user reviews:", error);
            res.status(500).json({
                error: true,
                message: "Failed to fetch reviews",
                details: error.message,
            });

        }
    },

    // Update Review
    updateReview: async (req, res) => {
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
            const { reviewId } = req.params
            const { rating, comment } = req.body

            const review = await Review.findOne({
                where: { id: reviewId, userId }
            })
            let images = []
            images = req.files && req.files.length > 0 ? req.files.map((image) => image.filename) : review.images

            if (!review) {
                return res.status(404).json({
                    error: true,
                    message: "Review not found or you don't have permission",
                });
            }
            // Validate rating if provided
            if (rating && (rating < 1 || rating > 5)) {
                return res.status(400).json({
                    error: true,
                    message: "Rating must be between 1 and 5",
                });
            }

            await review.update({
                rating: rating || review.rating,
                comment: comment || review.comment,
                images: images !== undefined ? images : review.images,
            });

            // Get updated review with user details
            const updatedReview = await Review.findByPk(reviewId, {
                include: [
                    {
                        model: User,
                        as: "user",
                        attributes: ["id", "name", "profile"],
                    },
                ],
            });

            res.status(200).json({
                error: false,
                message: "Review updated successfully",
                review: updatedReview,
            });





        } catch (error) {
            console.error("Error updating review:", error);
            res.status(500).json({
                error: true,
                message: "Failed to update review",
                details: error.message,
            });

        }
    },
    // DELETE REVIEW
   deleteReview :async (req, res) => {
  try {
    const userId = req.user.id;
    const { reviewId } = req.params;

    // Find review
    const review = await Review.findOne({
      where: { id: reviewId, userId },
    });

    if (!review) {
      return res.status(404).json({
        error: true,
        message: "Review not found or you don't have permission",
      });
    }
    console.log(review)
    await review.destroy();

    res.status(200).json({
      error: false,
      message: "Review deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting review:", error);
    res.status(500).json({
      error: true,
      message: "Failed to delete review",
      details: error.message,
    });
  }
},
// getReviewById
getReviewById:async (req, res) => {
  try {
    const { reviewId } = req.params;

    const review = await Review.findByPk(reviewId, {
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "name", "profile"],
        },
        {
          model: Product,
          as: "product",
          attributes: ["id", "name", "images"],
        },
      ],
    });

    if (!review) {
      return res.status(404).json({
        error: true,
        message: "Review not found",
      });
    }

    res.status(200).json({
      error: false,
      review,
    });
  } catch (error) {
    console.error("Error fetching review:", error);
    res.status(500).json({
      error: true,
      message: "Failed to fetch review",
      details: error.message,
    });
  }
}

}