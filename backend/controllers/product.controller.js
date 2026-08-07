const db = require('../model/index')
const Product = db.product
const Category = db.category
const Reviews = db.reviews
const User = db.user
const { Op, where } = require('sequelize')
const { validationResult } = require('express-validator')
const aiSearchService = require('../util/gemini.service')

module.exports = {

  //create product
  createProduct: async (req, res) => {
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

      const { name, description, price, stock, brand, isFeatured, categoryId } = req.body

      let images = [] // product images
      images = req.files?.images ? req.files.images.map((file) => file.filename) : []
      let brandLogo = req.files?.brandLogo ? req.files.brandLogo[0].filename : null

      //category
      const category = Category.findByPk(categoryId)
      if (!category) {
        return res.status(404).json({
          error: true,
          message: 'Category not found'
        })
      }

      const newProduct = await Product.create({
        name,
        description,
        price,
        stock,
        categoryId,
        brand,
        brandLogo,
        images: JSON.stringify(images),
        isFeatured: isFeatured || false,
      })

      return res.status(200).json({
        error: false,
        message: 'Product created successfully',
        data: newProduct,
      })


    } catch (error) {
      return res.status(500).json({
        error: true,
        message: error.message,
      });
    }
  },

  //get all products with filter  (pagination)
  getAllProducts: async (req, res) => {
    try {

      const { page = 1, limit = 10, categoryId, brand, minPrice, maxPrice, search, isFeatured, sortBy = 'createdAt', order = 'DESC' } = req.query

      const offset = (page - 1) * limit
      const where = {}

      if (categoryId) where.categoryId = categoryId
      if (brand) where.brand = brand
      if (isFeatured !== undefined) where.isFeatured = isFeatured

      //price range
      if (minPrice || maxPrice) {
        where.price = {}
        if (minPrice) where.price[Op.gte] = minPrice
        if (maxPrice) where.price[Op.lte] = maxPrice
      }

      //search
      if (search) {
        where[Op.or] = [
          { name: { [Op.like]: `%${search}%` } },
          { description: { [Op.like]: `%${search}%` } },
          { brand: { [Op.like]: `%${search}%` } },
          { '$Category.name$': { [Op.like]: `%${search}%` } }
        ]
      }

      const { count, rows } = await Product.findAndCountAll({
        where: where,
        include: [{
          model: Category,
          as: 'Category',
          attributes: ['id', 'name', 'image']
        }],
        limit: parseInt(limit),
        offset: parseInt(offset),
        order: [[sortBy, order]],
      });

      return res.status(200).json({
        error: false,
        message: 'Products fetched successfully',
        data: {
          prducts: rows,
          pagination: {
            total: count,
            page: parseInt(page),
            limit: parseInt(limit),
            totalPages: Math.ceil(count / limit),
          }
        }
      })


    } catch (error) {
      return res.status(500).json({
        error: true,
        message: error.message,
      });
    }
  },

  //get product by id
  getProductById: async (req, res) => {
    try {

      const { id } = req.params
      const product = await Product.findByPk(id, {
        include: [{
          model: Category,
          as: "Category",
          attributes: ['id', 'name', 'description']
        },
        {
          model: Reviews,
          as: 'reviews',
          include: [{
            model: User,
            as: 'user',
            attributes: ['id', 'name', 'profile'],
          }]
        }
        ]
      })

      if (!product) {
        return res.status(404).json({
          error: true,
          message: 'Product not found',
        });
      }

      return res.status(200).json({
        error: false,
        message: 'Product fetched successfully',
        data: product,
      });

    } catch (error) {
      return res.status(500).json({
        error: true,
        message: error.message,
      });

    }
  },

  //update product

  updateProduct: async (req, res) => {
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

      const { id } = req.params
      const { name, description, price, stock, categoryId, brand, isFeatured } = req.body

      const product = await Product.findByPk(id)
      if (!product) {
        return res.status(404).json({
          error: true,
          message: 'Product not found',
        });
      }

      // Only validate category if it's being changed
      if (categoryId) {
        const existedCategory = await Category.findByPk(categoryId)
        if (!existedCategory) {
          return res.status(404).json({
            error: true,
            message: 'Category not found',
          });
        }
      }

      let images = []
      images = req.files?.images ? req.files.images.map((file) => file.filename) : product.images
      let brandLogo = req.files?.brandLogo ? req.files.brandLogo[0].filename : product.brandLogo

      // Build update object with only provided fields
      const updateData = {};
      if (name !== undefined) updateData.name = name;
      if (description !== undefined) updateData.description = description;
      if (price !== undefined) updateData.price = price;
      if (stock !== undefined) updateData.stock = stock;
      if (categoryId !== undefined && categoryId !== null) updateData.categoryId = categoryId;
      if (brand !== undefined) updateData.brand = brand;
      if (isFeatured !== undefined) updateData.isFeatured = isFeatured;
      updateData.images = images;
      updateData.brandLogo = brandLogo;

      await product.update(updateData)

      return res.status(200).json({
        error: false,
        message: 'Product updated successfully',
        data: product,
      });

    } catch (error) {
      return res.status(500).json({
        error: true,
        message: error.message,
      })
    }
  },


  //delete product
  deleteProduct: async (req, res) => {
    try {

      const { id } = req.params

      const product = await Product.findByPk(id)
      if (!product) {
        return res.status(404).json({
          error: true,
          message: 'Product not found',
        });
      }

      await product.destroy();

      return res.status(200).json({
        error: false,
        message: 'Product deleted successfully',
      });

    } catch (error) {
      return res.status(500).json({
        error: true,
        message: error.message,
      });
    }
  },

  //get featured products (pagination)
  getFeaturedProducts: async (req, res) => {
    try {

      const { page = 1, limit = 10 } = req.query
      const offset = (page - 1) * limit
      const { count, rows } = await Product.findAndCountAll({
        where: { isFeatured: true },
        include: [{
          model: Category,
          as: "Category",
          attributes: ['id', 'name']
        }],
        limit: parseInt(limit),
        offset: parseInt(offset),
        order: [['createdAt', 'DESC']],
      })
      return res.status(200).json({
        error: false,
        message: 'Products fetched successfully',
        data: {
          prducts: rows,
          pagination: {
            total: count,
            page: parseInt(page),
            limit: parseInt(limit),
            totalPages: Math.ceil(count / limit),
          }
        }
      })

    } catch (error) {
      return res.status(500).json({
        error: true,
        message: error.message,
      });
    }
  },

  // get all brands 
  getAllBrands: async (req, res) => {
    try {

      const brands = await Product.findAll({
        attributes: [
          'brand',
          [db.sequelize.fn('MAX', db.sequelize.col('brandLogo')), 'brandLogo']
        ],
        where: {
          brand: { [Op.ne]: null }
        },
        group: ['brand'],
        raw: true,
      })
      // SELECT
      // brand,
      // MAX(brandLogo) AS brandLogo
      // FROM Products
      // WHERE brand IS NOT NULL
      // GROUP BY brand;
      return res.status(200).json({
        error: false,
        message: 'Brands fetched successfully',
        data: brands,
      });
    } catch (error) {
      return res.status(500).json({
        error: true,
        message: error.message,
      });
    }
  },

  //stock update
  updateStock: async (req, res) => {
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

      const { id } = req.params

      const { stock } = req.body

      if (stock === undefined || stock < 0) {
        return res.status(400).json({
          error: true,
          message: 'Valid stock quantity is required',
        });
      }

      const product = await Product.findByPk(id)
      if (!product) {
        return res.status(404).json({
          error: true,
          message: 'Product not found',
        });
      }

      await product.update({
        stock
      })
      return res.status(200).json({
        error: false,
        message: 'Stock updated successfully',
        data: product,
      });

    } catch (error) {
      return res.status(500).json({
        error: true,
        message: error.message,
      });
    }
  },

  //remove product image

  removeProductImage: async (req, res) => {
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

      const { id } = req.params;
      const { imageIndex } = req.body;
      const product = await Product.findByPk(id);

      if (!product) {
        return res.status(404).json({
          error: true,
          message: 'Product not found',
        });
      }

      let images = JSON.parse(product.images || '[]');

      if (imageIndex < 0 || imageIndex >= images.length) {
        return res.status(400).json({
          error: true,
          message: 'Invalid image index',
        });
      }
      images.splice(imageIndex, 1);

      await product.update({
        images: JSON.stringify(images)
      })
      return res.status(200).json({
        error: false,
        message: 'Image removed successfully',
        data: product,
      });

    } catch (error) {
      return res.status(500).json({
        error: true,
        message: error.message,
      });
    }
  },

  //update specific product image

  updateProductImage: async (req, res) => {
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

      const { id } = req.params;
      const { imageIndex } = req.body;
      const product = await Product.findByPk(id);

      if (!product) {
        return res.status(404).json({
          error: true,
          message: 'Product not found',
        });
      }

      // Check if new image is uploaded
      if (!req.files?.image || !req.files.image[0]) {
        return res.status(400).json({
          error: true,
          message: 'No image file provided',
        });
      }

      let images = JSON.parse(product.images || '[]');

      // Validate imageIndex
      if (imageIndex === undefined || imageIndex < 0 || imageIndex >= images.length) {
        return res.status(400).json({
          error: true,
          message: 'Invalid image index',
        });
      }

      // Replace the image at the specified index
      const newImageFilename = req.files.image[0].filename;
      images[imageIndex] = newImageFilename;

      await product.update({
        images: JSON.stringify(images)
      });

      return res.status(200).json({
        error: false,
        message: 'Image updated successfully',
        data: product,
      });

    } catch (error) {
      return res.status(500).json({
        error: true,
        message: error.message,
      });
    }
  },

  // gemini search

  
  aiSearch: async (req, res) => {
    try {

      const { query } = req.query

      if (!query) {
        return res.status(400).json({
          error: true,
          message: 'query is required'
        })
      }

      // Get the FULL catalog — the AI search must look through every product,
      // never a pre-truncated slice (the old 100-row cap silently hid matching
      // products from larger catalogs). The engine scores in memory, so no cap
      // is needed.
      const products = await Product.findAll({
        include: [{
          model: Category,
          as: 'Category',
          attributes: ['id', 'name']
        }]
      })

      if (products.length === 0) {
        return res.status(200).json({
          error: false,
          message: 'No products available',
          data: {
            query,
            response: '😕 Our catalog is empty right now. Please check back soon! 🛍️',
            results: [],
            count: 0
          }
        });
      }

      // Pipeline: AI forms the search query → deterministic engine searches
      // the full catalog → AI writes a natural-language best response.
      const result = await aiSearchService.intelligentSearch(
        query,
        products.map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          price: parseFloat(p.price) || 0,
          brand: p.brand,
          category: p.Category?.name || '',
          rating: parseFloat(p.rating) || 0,
          stock: parseInt(p.stock) || 0,
          createdAt: p.createdAt
        }))
      )

      // Filter and find products based on the matched ids.
      // Compare as strings so numeric IDs from the DB always match
      // whatever type the engine produced.
      const finalProducts = result.ids
        .map((id) => products.find(p => String(p.id) === String(id)))
        .filter(p => p !== undefined)

      return res.status(200).json({
        error: false,
        message: 'Intelligent search completed',
        data: {
          query,
          response: result.response,
          results: finalProducts,
          count: finalProducts.length
        }
      })
    } catch (error) {
      console.error('AI Search Error:', error);
      return res.status(500).json({
        error: true,
        message: error.message
      });
    }
  },

  // New SQL-based AI search (more efficient)
  nlpSearch: async (req, res) => {
    try {
      const { query } = req.query;

      if (!query) {
        return res.status(400).json({
          error: true,
          message: 'query is required'
        });
      }

      // Import the NLP to SQL service
      const nlpToSql = require('../util/nlp-to-sql.service');
      const { Op } = require('sequelize');

      // Build Sequelize query from natural language
      const queryObj = nlpToSql.buildSequelizeQuery(query);
      const { options, isAggregateQuery, aggregateType } = queryObj;

      // Fix the include reference to use actual Category model
      if (options.include && options.include.length > 0) {
        options.include[0].model = Category;
      }

      console.log('\n🔍 NLP Query:', query);
      console.log('📊 SQL Explanation:\n' + nlpToSql.explainQuery(queryObj));

      // Handle category filter (need to join)
      if (options.categoryFilter) {
        // Add category name filter using Sequelize association
        const categoryName = options.categoryFilter;
        options.include[0].where = {
          name: { [Op.like]: `%${categoryName}%` }
        };
        options.include[0].required = true; // INNER JOIN
      }

      if (options.categoriesFilter) {
        options.include[0].where = {
          name: { [Op.in]: options.categoriesFilter }
        };
        options.include[0].required = true;
      }

      // Execute query
      let results;

      if (isAggregateQuery) {
        // Handle aggregate queries
        const db = require('../model/index');
        
        switch (aggregateType) {
          case 'count':
            const count = await Product.count({ where: options.where });
            return res.status(200).json({
              error: false,
              message: 'Count query completed',
              data: {
                query,
                count,
                type: 'aggregate'
              }
            });

          case 'average':
            const field = options.aggregateField || 'price';
            const avg = await Product.findAll({
              where: options.where,
              attributes: [
                [db.sequelize.fn('AVG', db.sequelize.col(field)), 'average']
              ],
              raw: true
            });
            return res.status(200).json({
              error: false,
              message: 'Average query completed',
              data: {
                query,
                average: parseFloat(avg[0].average).toFixed(2),
                field,
                type: 'aggregate'
              }
            });

          case 'max':
            const max = await Product.findAll({
              where: options.where,
              attributes: [
                [db.sequelize.fn('MAX', db.sequelize.col(options.aggregateField)), 'maximum']
              ],
              raw: true
            });
            return res.status(200).json({
              error: false,
              message: 'Maximum query completed',
              data: {
                query,
                maximum: parseFloat(max[0].maximum).toFixed(2),
                field: options.aggregateField,
                type: 'aggregate'
              }
            });

          case 'min':
            const min = await Product.findAll({
              where: options.where,
              attributes: [
                [db.sequelize.fn('MIN', db.sequelize.col(options.aggregateField)), 'minimum']
              ],
              raw: true
            });
            return res.status(200).json({
              error: false,
              message: 'Minimum query completed',
              data: {
                query,
                minimum: parseFloat(min[0].minimum).toFixed(2),
                field: options.aggregateField,
                type: 'aggregate'
              }
            });
        }
      } else {
        // Regular query
        results = await Product.findAll(options);

        return res.status(200).json({
          error: false,
          message: 'NLP search completed',
          data: {
            query,
            results,
            count: results.length,
            explanation: nlpToSql.explainQuery(queryObj)
          }
        });
      }

    } catch (error) {
      console.error('NLP Search Error:', error);
      return res.status(500).json({
        error: true,
        message: error.message
      });
    }
  }

}