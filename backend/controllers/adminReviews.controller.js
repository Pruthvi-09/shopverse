const db = require("../model/index");
const Reviews = db.reviews;
const User = db.user;
const Product = db.product;

module.exports={
    getAllReviews:async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      rating,
      productId,
      sortBy = "createdAt",
      order = "DESC",
    } = req.query;

    const offset = (page - 1) * limit;
    const whereClause = {};

    if (rating) {
      whereClause.rating = rating;
    }

    if (productId) {
      whereClause.productId = productId;
    }

    const { count, rows: reviews } = await Reviews.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "name", "email", "profile"],
        },
        {
          model: Product,
          as: "product",
          attributes: ["id", "name", "images"],
        },
      ],
      order: [[sortBy, order]],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });
    res.status(200).json({
      error: false,
      reviews,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(count / limit),
        totalReviews: count,
        limit: parseInt(limit),
      },
    });
    
  } catch (error) {
    console.error("Error fetching reviews:", error);
    res.status(500).json({
      error: true,
      message: "Failed to fetch reviews",
      details: error.message,
    });
  }
},

deleteReview : async (req, res) => {
  try {
    // Check validation errors
    const { validationResult } = require('express-validator');
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: true,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { reviewId } = req.params;

    // Admin can delete any review, no userId check needed
    const review = await Reviews.findByPk(reviewId);
  
    if (!review) {
      return res.status(404).json({
        error: true,
        message: "Review not found",
      });
    }
    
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
}
}




