const db = require('../model/index');
const User = db.user;

module.exports={
    isAdmin: async (req,res,next)=>{
      try {
        if(!req.user || !req.user.id){
        return res.status(401).json({
        error: true,
        message: "Authentication required",
      });

        }

        // Fetch user from database to get role
        const user = await User.findByPk(req.user.id);
        
        if (!user) {
            return res.status(401).json({
                error: true,
                message: "User not found",
            });
        }

        if(user.role !== 'admin'){
        return res.status(403).json({
        error: true,
        message: "Access denied. Admin privileges required.",
      });
        }

        // Attach full user data to request
        req.user = user;
        next()
        
      } catch (error) {
       console.error("Error in admin middleware:", error);
       res.status(500).json({
       error: true,
       message: "Authorization check failed",
    });

      }
       
    }
}