const express=require('express')
const { body } = require('express-validator')
const { getCurrentUser, addAddress } = require('../controllers/user.controllers')
const { isAuth } = require('../middleware/isAuth.middleware')
const userRouter=express.Router()



userRouter.get('/current',isAuth,getCurrentUser)
userRouter.post('/add-address',isAuth,[
    body('phone')
        .notEmpty().withMessage('Phone number is required')
        .isMobilePhone().withMessage('Please provide a valid phone number'),
    body('addressLine1')
        .notEmpty().withMessage('Address line 1 is required')
        .trim(),
    body('addressLine2')
        .optional()
        .trim(),
    body('city')
        .notEmpty().withMessage('City is required')
        .trim(),
    body('state')
        .notEmpty().withMessage('State is required')
        .trim(),
    body('country')
        .notEmpty().withMessage('Country is required')
        .trim(),
    body('pincode')
        .notEmpty().withMessage('Pincode is required')
        .isPostalCode('any').withMessage('Please provide a valid pincode')
],addAddress)

module.exports=userRouter