const { sequelize } = require(".");

module.exports=(sequelize,Sequelize)=>{
    const model=sequelize.define('wishlist',{
       id:{
        type:Sequelize.INTEGER,
        autoIncrement:true,
        primaryKey:true
       },
       
    },{timestamps:true, freezeTableName:true})
    return model;
}