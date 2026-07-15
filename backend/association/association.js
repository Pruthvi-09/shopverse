const { ForeignKeyConstraintError } = require('sequelize')
const db=require('../model/index')
const User=db.user
const Order=db.order
const OrderItems=db.orderItems
const Address=db.address
const Product=db.product
const Category=db.category

const Reviews=db.reviews
const Wishlist=db.wishlist
const Payment=db.payment
const Cart=db.cart
const CartItem=db.cartitem
const PointsTransaction=db.pointsTransaction

//  orders table -> userId

User.hasMany(Order,{
    foreignKey:'userId',
    as:'orders'
})

Order.belongsTo(User,{
     foreignKey:'userId',
    as:'user'
})
//----------------------------(order item)-------------------------------------------
// orderItems -> userid
User.hasMany(OrderItems,{
    foreignKey:'userId',
    as:'orderItems'
})

OrderItems.belongsTo(User,{
     foreignKey:'userId',
    as:'user'
})

//orderItems -> orderid
Order.hasMany(OrderItems,{
    foreignKey:'orderId',
    as:'orderItems'
})

OrderItems.belongsTo(Order,{
    foreignKey:'orderId',
    as:'Order'
})

//orderItems -> productId
Product.hasMany(OrderItems,{
    foreignKey:'productId',
    as:'OrderItems'
})

OrderItems.belongsTo(Product,{
    foreignKey:'productId',
    as:'Products'
})

//------------------------------------( address )---------------------------------------

User.hasMany(Address,{
    foreignKey:'userId',
    as:'Address'
})

Address.belongsTo(User,{
    foreignKey:'userId',
    as:'User'
})

//------------------------------------( product )---------------------------------------
Category.hasMany(Product,{
     foreignKey:'categoryId',
    as:'Product'
})

Product.belongsTo(Category,{
     foreignKey:'categoryId',
    as:'Category'
})
//------------------------------------( reviews )---------------------------------------

User.hasMany(Reviews, {
    foreignKey: 'userId',
    as: 'reviews'
});

Reviews.belongsTo(User, {
    foreignKey: 'userId',
    as: 'user'
});

//--------------
Product.hasMany(Reviews,{
    foreignKey:'productId',
    as:'reviews'
})

Reviews.belongsTo(Product,{
    foreignKey:'productId',
    as:'product'
})

//------------------------------------( wishlist )---------------------------------------

// User -> Wishlist
User.hasMany(Wishlist, {
    foreignKey: 'userId',
    as: 'wishlists'
});

Wishlist.belongsTo(User, {
    foreignKey: 'userId',
    as: 'user'
});

// Product -> Wishlist
Product.hasMany(Wishlist, {
    foreignKey: 'productId',
    as: 'wishlists'
});

Wishlist.belongsTo(Product, {
    foreignKey: 'productId',
    as: 'product'
});

//------------------------------------( payment )---------------------------------------
// Order -> OrderCoupon
Order.hasMany(Payment, {
    foreignKey: 'orderId',
    as: 'payment'
});

Payment.belongsTo(Order, {
    foreignKey: 'orderId',
    as: 'order'
});

//------------------------------------( cart )---------------------------------------


// User -> Cart
User.hasOne(Cart, {
  foreignKey: "userId",
  as: "cart"
});

Cart.belongsTo(User, {
  foreignKey: "userId",
  as: "user"
});

// Cart -> CartItems
Cart.hasMany(CartItem, {
  foreignKey: "cartId",
  as: "items"
});

CartItem.belongsTo(Cart, {
  foreignKey: "cartId"
});

// Product -> CartItems
Product.hasMany(CartItem, {
  foreignKey: "productId"
});

CartItem.belongsTo(Product, {
  foreignKey: "productId",
  as: "product"
});

// Order -> Address (for shipping address)
Order.belongsTo(Address, {
  foreignKey: 'shippingAddressId',
  as: 'shippingAddress'
});

// PointsTransaction -> User
User.hasMany(PointsTransaction, {
  foreignKey: 'userId',
  as: 'pointsTransactions',
});

PointsTransaction.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

// PointsTransaction -> Order
Order.hasMany(PointsTransaction, {
  foreignKey: 'orderId',
  as: 'pointsTransactions',
});

PointsTransaction.belongsTo(Order, {
  foreignKey: 'orderId',
  as: 'order',
});








