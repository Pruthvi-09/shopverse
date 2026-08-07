const { body, param } = require('express-validator')
const { createCategory, getAllCategories, updateCategory, deleteCategory, toggleCategoryStatus } = require('../controllers/category.controller')
const { isAuth } = require('../middleware/isAuth.middleware')
const upload = require('../middleware/multer.middleware')
const { isAdmin } = require('../middleware/isAdmin.middleware')
const { completeSanitize } = require('../middleware/validatorSanitizers')

const categoryRoute= require('express').Router()



categoryRoute.post('/create-category',isAuth,isAdmin,upload.single('image'),[
    body('name')
        .notEmpty().withMessage('Category name is required')
        .trim()
        .customSanitizer(completeSanitize),
    body('description')
        .optional()
        .trim()
        .customSanitizer(completeSanitize),
    body('isActive').optional().isBoolean().withMessage('isActive must be a boolean')
],createCategory)

categoryRoute.get('/getAll-categories',isAuth,getAllCategories)
categoryRoute.post('/update-categories/:id',isAuth,isAdmin,upload.single('image'),[
    param('id').isInt().withMessage('Valid category ID is required'),
    body('name')
        .optional()
        .notEmpty().withMessage('Category name cannot be empty')
        .trim()
        .customSanitizer(completeSanitize),
    body('description')
        .optional()
        .trim()
        .customSanitizer(completeSanitize),
    body('isActive').optional().isBoolean().withMessage('isActive must be a boolean')
],updateCategory)
categoryRoute.delete('/delete-categories/:id',isAuth,isAdmin,[
    param('id').isInt().withMessage('Valid category ID is required')
],deleteCategory)
categoryRoute.patch('/toggle-categories/:id',isAuth,isAdmin,[
    param('id').isInt().withMessage('Valid category ID is required')
],toggleCategoryStatus)


module.exports=categoryRoute