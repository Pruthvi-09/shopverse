var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
require('dotenv').config(); 
const db = require('./model/index');
require('./association/association');
const authRouter = require('./routes/auth.routes');
const { METHODS } = require('http');
const cors=require('cors');
const userRouter = require('./routes/user.routes');
const categoryRoute = require('./routes/category.routes');
const productRoute = require('./routes/product.routes');
const cartRouter = require('./routes/cart.routes');
const wishlistRouter = require('./routes/wishlist.routes');
const orderRouter = require('./routes/order.routes');
const paymentRouter = require('./routes/payment.routes');
const reviewRoute = require('./routes/review.routes');
const chatbotRoute = require('./routes/chatbot.routes');
const adminOrderRouter = require('./routes/adminOrder.routes');
const adminDashboardRouter = require('./routes/adminDashboard.routes');
const adminProductRouter = require('./routes/adminProduct.routes');
const adminUserRoute = require('./routes/adminUser.routes');
const adminReviewRouter = require('./routes/adminReview.routes');
const adminCategoryRouter = require('./routes/adminCategory.routes');
const { generalLimiter } = require('./middleware/rateLimiter.middleware');
const { sanitizeInput } = require('./middleware/sanitize.middleware');




var app = express();

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(sanitizeInput)
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(
    cors({
        origin:[process.env.FRONTEND_URL, process.env.DASHBOARD_URL],
        methods:['GET','POST','PUT','PATCH','DELETE'],
        credentials:true
    })
);

db.sequelize.sync()

app.use('/api',generalLimiter)

//routes
app.use('/api/auth',authRouter)
app.use('/api/user',userRouter)
app.use('/api/category',categoryRoute)
app.use('/api/product',productRoute)
app.use('/api/cart',cartRouter)
app.use('/api/wishlist',wishlistRouter)
app.use('/api/order',orderRouter)
app.use('/api/payment',paymentRouter)
app.use('/api/review',reviewRoute)

// chatbot routes
app.use('/api/chatbot',chatbotRoute)

// admin routes
app.use('/api/admin-order',adminOrderRouter)
app.use('/api/admin-dashboard',adminDashboardRouter)
app.use('/api/admin-dashboard',adminProductRouter)
app.use('/api/admin-user',adminUserRoute)
app.use('/api/admin-review',adminReviewRouter)
app.use('/api/admin-category',adminCategoryRouter)





app.listen(3000,()=>{
    console.log('server is on....');
    
})
