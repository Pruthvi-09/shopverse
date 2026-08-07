const { body, param } = require('express-validator')
const { createProduct, getAllProducts, getProductById, updateProduct, deleteProduct, getFeaturedProducts, getAllBrands, updateStock, removeProductImage, updateProductImage, aiSearch, nlpSearch } = require('../controllers/product.controller')
const { isAuth } = require('../middleware/isAuth.middleware')
const upload = require('../middleware/multer.middleware')
const { isAdmin } = require("../middleware/isAdmin.middleware");
const { completeSanitize } = require('../middleware/validatorSanitizers');

const productRoute = require('express').Router()



productRoute.post(
    '/create-product', isAuth, isAdmin,
    upload.fields([
        { name: 'images', maxCount: 5 },
        { name: 'brandLogo', maxCount: 1 }
    ]),
    [
        body('name')
            .notEmpty().withMessage('Product name is required')
            .trim()
            .customSanitizer(completeSanitize),
        body('description')
            .notEmpty().withMessage('Description is required')
            .trim()
            .customSanitizer(completeSanitize),
        body('price').toFloat().isFloat({ min: 0 }).withMessage('Price must be a positive number'),
        body('stock').toInt().isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
        body('brand')
            .notEmpty().withMessage('Brand is required')
            .trim()
            .customSanitizer(completeSanitize),
        body('categoryId').toInt().isInt().withMessage('Valid category ID is required'),
        body('rating').optional().toFloat().isFloat({ min: 0, max: 5 }).withMessage('Rating must be between 0 and 5'),
        body('isFeatured').optional().toBoolean().isBoolean().withMessage('isFeatured must be a boolean')
    ]
    ,
    createProduct)

productRoute.get('/getAllProduct', isAuth, getAllProducts)
productRoute.get('/findbyid/:id', isAuth, getProductById)
productRoute.get('/ai-search', isAuth, aiSearch)
productRoute.get('/nlp-search', isAuth, nlpSearch) // New SQL-based NLP search



productRoute.post('/update-product/:id', isAuth, isAdmin,
    upload.fields([
        { name: 'images', maxCount: 5 },
        { name: 'brandLogo', maxCount: 1 }
    ]),
    [
        param('id').isInt().withMessage('Valid product ID is required'),
        body('name')
            .optional()
            .notEmpty().withMessage('Product name cannot be empty')
            .trim()
            .customSanitizer(completeSanitize),
        body('description')
            .optional()
            .notEmpty().withMessage('Description cannot be empty')
            .trim()
            .customSanitizer(completeSanitize),
        body('price').optional().toFloat().isFloat({ min: 0 }).withMessage('Price must be a positive number'),
        body('stock').optional().toInt().isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
        body('brand')
            .optional()
            .notEmpty().withMessage('Brand cannot be empty')
            .trim()
            .customSanitizer(completeSanitize),
        body('categoryId')
            .optional({ nullable: true, checkFalsy: true })
            .toInt()
            .isInt()
            .withMessage('Valid category ID is required'),
        body('isFeatured').optional().toBoolean().isBoolean().withMessage('isFeatured must be a boolean')
    ],
    updateProduct)

productRoute.delete('/delete-product/:id', isAuth, isAdmin, deleteProduct)
productRoute.get('/get-featured-products', isAuth, getFeaturedProducts)
productRoute.get('/get-brands', isAuth, getAllBrands)
productRoute.patch('/update-stock/:id', isAuth, isAdmin, [
    param('id').isInt().withMessage('Valid product ID is required'),
    body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer')
], updateStock)

productRoute.delete('/delete-image/:id', isAdmin, isAuth, [
    param('id').isInt().withMessage('Valid product ID is required'),
    body('imageIndex').isInt({ min: 0 }).withMessage('Valid image index is required')
], removeProductImage)
productRoute.put('/update-image/:id', isAuth, isAdmin,
    upload.fields([
        { name: 'image', maxCount: 1 }
    ]),
    [
        param('id').isInt().withMessage('Valid product ID is required'),
        body('imageIndex').isInt({ min: 0 }).withMessage('Valid image index is required')
    ],
    updateProductImage)



module.exports = productRoute