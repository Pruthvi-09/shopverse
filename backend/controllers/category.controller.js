const { where, Model } = require('sequelize')
const db=require('../model/index')
const Category=db.category
const Product=db.product
const { validationResult } = require('express-validator')

module.exports={
 

    //------------------------- (create category)----------------------------------------------
     createCategory:async(req, res)=>{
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

            const {name,description,isActive}=req.body
            const catImage=req.file?req.file.filename:null

            const existingCategory= await Category.findOne({where:{name}})
            if(existingCategory){
                res.status(400).json({
                    error:true,
                    message:'category already existed..!'
                })
            }

           const newCategory= await Category.create({
              name,
              description,
              image:catImage,
              isActive: isActive !== undefined ? isActive:true
           })

           res.status(201).json({
            error:false,
            message:'category is created',
            data:newCategory
           })
        } catch (error) {
        return res.status(500).json({
        error: true,
        message: error.message,
      });
        }
     },

      //------------------------- (get all category)----------------------------------------------
    getAllCategories:async(req,res)=>{
        try {
            const {isActive}=req.query
            const whereClause = {};

      if (isActive !== undefined) // isActive is not undefined
        {
        whereClause.isActive = isActive === 'true'; //true===true: true || false===true:false
      }

            const categories=await Category.findAll({
                where:whereClause,
                order:[['createdAt','DESC']]
            })

            res.status(200).json({
                error:false,
                message:'categories fetched successfully',
                data:categories
            })
            
        } catch (error) {
            return res.status(500).json({
        error: true,
        message: error.message,
      });
        }
    },

    //------------------------- (get category by id)----------------------------------------------
getCategoryById:async(req,res)=>{
 try {
    const {id}=req.params;
    const category=Category.findOne({
        where:{id},
        include:[{
            Model:Product,
            where:{isActive:true}
        }]
    })

    if(!category){
        return res.status(404).json({
             error: true,
          message: 'Category not found',
        })
    }

       return res.status(200).json({
        error: false,
        message: 'Category fetched successfully',
        data: category,
      });
    
 } catch (error) {
    return res.status(500).json({
        error: true,
        message: error.message,
      });
 }
},
   
    //------------------------- (update category )----------------------------------------------

updateCategory:async(req,res)=>{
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
        
        const { id}=req.params
        const {name,description,isActive}=req.body;

        const category=await Category.findByPk(id)
       const catImage=req.file?req.file.filename:category.image

       if(!category){
       return res.status(404).json({
            error:true,
            message:'category not found',
        });
       }

       if(name && name !==category.name){
        const existingName= await Category.findOne({where:{name}});
        if(existingName){
           return res.status(400).json({
                error:true,
                message:'This Category name is Already exist'
            })
        }
       }

       await category.update({
        name,
        description,
        image:catImage,
        isActive
       })

       return res.status(200).json({
        error:false,
        message:'category is updated...',
        data:category
       })

    } catch (error) {
         return res.status(500).json({
        error: true,
        message: error.message,
      });
    }
},

    //------------------------- (delete category )----------------------------------------------

deleteCategory:async(req,res)=>{
    try {
        
        const { id}=req.params

        const category= await Category.findByPk(id)
        if(!category){
            return res.status(404).json({
                error:true,
                message:'Category not found'
            })
        }

        // check if the existing category has productus or not
        const  products=await Product.count({
            where:{categoryId:id}
        });
        if(products >0){
            return res.status(400).json({
                error:true,
                message:`You cannot delete category .It has ${productCount} products associated with it.`
            })
        }
         await category.destroy();

         return res.status(200).json({
        error: false,
        message: 'Category deleted successfully',
      });

       

    } catch (error) {
        return res.status(500).json({
        error: true,
        message: error.message,
      }); 
    }
},

toggleCategoryStatus:async(req,res)=>{
    try {
 const { id}=req.params

        const category= await Category.findByPk(id)
        if(!category){
            return res.status(404).json({
                error:true,
                message:'Category not found'
            })
        }
         await category.update({
             isActive: !category.isActive
         })
return res.status(200).json({
    error:false,
    message:`Category ${category.isActive ? 'activated' : 'deactivated'} successfully`
})


        
    } catch (error) {
        return res.status(500).json({
        error: true,
        message: error.message,
      }); 
    }
}


}