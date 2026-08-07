const express = require('express')
const { body } = require('express-validator')
const { getCurrentUser, addAddress, deleteAddress } = require('../controllers/user.controllers')
const { isAuth } = require('../middleware/isAuth.middleware')
const { completeSanitize } = require('../middleware/validatorSanitizers')
const { isCustomer } = require('../middleware/isCustomer.middleware')
const userRouter = express.Router()



userRouter.get('/current', isAuth, getCurrentUser)
userRouter.post('/add-address', isAuth, [
    body('phone')
        .notEmpty().withMessage('Phone number is required')
        .trim()
        .customSanitizer(completeSanitize)
        .isMobilePhone().withMessage('Please provide a valid phone number'),
    body('addressLine1')
        .notEmpty().withMessage('Address line 1 is required')
        .trim()
        .customSanitizer(completeSanitize),
    body('addressLine2')
        .optional()
        .trim()
        .customSanitizer(completeSanitize),
    body('city')
        .notEmpty().withMessage('City is required')
        .trim()
        .customSanitizer(completeSanitize),
    body('state')
        .notEmpty().withMessage('State is required')
        .trim()
        .customSanitizer(completeSanitize),
    body('country')
        .notEmpty().withMessage('Country is required')
        .trim()
        .customSanitizer(completeSanitize),
    body('pincode')
        .notEmpty().withMessage('Pincode is required')
        .trim()
        .customSanitizer(completeSanitize)
        .isPostalCode('any').withMessage('Please provide a valid pincode')
], addAddress)


userRouter.delete('/delete-address/:addressId', isAuth, isCustomer, deleteAddress)

module.exports = userRouter