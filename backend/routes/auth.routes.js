
const express=require('express')
const { body } = require("express-validator")
const { signUp, signIn, signout, checkAdminExists } = require('../controllers/auth.controllers')
const authRouter=express.Router()
const upload=require('../middleware/multer.middleware')
const { authLimiter } = require('../middleware/rateLimiter.middleware')
const { completeSanitize } = require('../middleware/validatorSanitizers')


authRouter.post('/signup',authLimiter,upload.single('profile'),[
    body('email')
        .notEmpty().withMessage('Email is required')
        .isEmail().withMessage('Please provide a valid email address')
        .normalizeEmail()
        .trim(),
    body('password')
        .notEmpty().withMessage('Password is required')
        .isLength({ min: 6 }).withMessage('Password must be at least 6 characters long')
        .trim(),
    body('name')
        .notEmpty().withMessage('Name is required')
        .trim()
        .customSanitizer(completeSanitize)
        .isLength({ min: 2 }).withMessage('Name must be at least 2 characters long'),
    body('phone')
        .notEmpty().withMessage('Phone number is required')
        .trim()
        .customSanitizer(completeSanitize)
        .isMobilePhone().withMessage('Please provide a valid phone number'),
    body('role')
        .optional()
        .trim()
        .isIn(['user', 'admin']).withMessage('Role must be either user or admin')
],signUp)

authRouter.post('/signin',authLimiter,[
    body('email')
        .notEmpty().withMessage('Email is required')
        .isEmail().withMessage('Please provide a valid email address'),
    body('password')
        .notEmpty().withMessage('Password is required')
],signIn)
authRouter.post('/signout',authLimiter,signout)
authRouter.get('/check-admin',checkAdminExists)


module.exports=authRouter