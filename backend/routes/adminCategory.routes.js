const adminCategoryRouter = require("express").Router();
const { param } = require('express-validator')
const { isAuth } = require("../middleware/isAuth.middleware");
const { isAdmin } = require("../middleware/isAdmin.middleware");
const { getAllCategories, deleteCategory } = require("../controllers/adminCategory.controller");
const { adminLimiter } = require("../middleware/rateLimiter.middleware");



adminCategoryRouter.get("/",adminLimiter, isAuth, isAdmin, getAllCategories);

adminCategoryRouter.delete("/:categoryId",adminLimiter, isAuth, isAdmin,[
    param('categoryId').isInt().withMessage('Valid category ID is required')
], deleteCategory);

module.exports = adminCategoryRouter;
