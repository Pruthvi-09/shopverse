const db=require('../model/index')
const jwt=require('jsonwebtoken')

const User=db.user

module.exports={
    isAuth:(req,res,next)=>{
    const token= req.cookies.token
    if(!token){
        return res.status(401).json({error:true, message:'token is missing'})
    }
    else{
        jwt.verify(token,process.env.JWT_SECRET,(error,decode)=>{
            if(error){
            return res.status(403).json({message:"Invalid Token!!!!"})
            }else{
                req.user={id:decode.id};
                next()
            }
        })
    }
   }
}