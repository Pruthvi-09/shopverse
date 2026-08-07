const express = require("express");
const { body, param } = require('express-validator')
const adminUserRoute = express.Router();
const { isAuth } = require("../middleware/isAuth.middleware");
const { isAdmin } = require("../middleware/isAdmin.middleware");
const { getAllUsers, getUserDetails, manageUserPoints, deleteUser } = require("../controllers/adminUser.controller");
const { adminLimiter } = require("../middleware/rateLimiter.middleware");
const { completeSanitize } = require('../middleware/validatorSanitizers');



adminUserRoute.get("/",adminLimiter, isAuth, isAdmin, getAllUsers);

adminUserRoute.get("/:userId",adminLimiter, isAuth, isAdmin,[
    param('userId').isInt().withMessage('Valid user ID is required')
], getUserDetails);

adminUserRoute.delete('/delete/:userId',adminLimiter,isAuth,isAdmin,[param('userId').isInt().withMessage('Valid userid id is required')], deleteUser)

adminUserRoute.patch("/:userId/points",adminLimiter, isAuth, isAdmin,[
    param('userId').isInt().withMessage('Valid user ID is required'),
    body('points').isInt({ min: 1 }).withMessage('Points must be a positive integer'),
    body('reason')
        .notEmpty().withMessage('Reason is required')
        .trim()
        .customSanitizer(completeSanitize),
    body('type').isIn(['add', 'deduct']).withMessage('Type must be either add or deduct')
], manageUserPoints);

module.exports = adminUserRoute;
