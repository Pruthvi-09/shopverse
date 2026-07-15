const { Sequelize } = require("sequelize");

const sequelize= new Sequelize('shopverse','root','pruthviraj@09',{
    host:'localhost',
    dialect:'mysql'
})

sequelize.authenticate()
.then(()=>{
    console.log('Database is connected...');
})
.catch(()=>{
     console.log('Database is Not connected...');
})

const db={}

db.Sequelize=Sequelize
db.sequelize=sequelize

db.user=require('./user.model')(sequelize,Sequelize)
db.order=require('./orders.model')(sequelize,Sequelize)
db.orderItems=require('./orderItems.model')(sequelize,Sequelize)
db.address=require('./address.model')(sequelize,Sequelize)
db.product=require('./product.model')(sequelize,Sequelize)
db.category=require('./category.model')(sequelize,Sequelize)
db.reviews=require('./reviews.model')(sequelize,Sequelize)
db.wishlist=require('./wishlist.model')(sequelize,Sequelize)
db.payment=require('./payment.model')(sequelize,Sequelize)
db.cart=require('./cart.model')(sequelize,Sequelize)
db.cartitem=require('./cartItem.model')(sequelize,Sequelize)
db.pointsTransaction = require('./pointsTransaction.model')(sequelize, Sequelize);


module.exports=db