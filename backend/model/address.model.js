const { sequelize, Sequelize } = require(".");

module.exports=(sequelize,Sequelize)=>{
    const model=sequelize.define('address',{
       id:{
        type:Sequelize.INTEGER,
        autoIncrement:true,
        primaryKey:true
       },
       userId:{
        type:Sequelize.INTEGER,
        allowNull:false
       },
        phone:{
         type: Sequelize.STRING(20),
         allowNull: false
       },
        addressLine1:{
         type: Sequelize.STRING,
         allowNull: false,
       },
        addressLine2:{
         type: Sequelize.STRING,
         allowNull: false,
       },
        city:{
         type: Sequelize.STRING,
         allowNull: false,
       },
        state:{
         type: Sequelize.STRING,
         allowNull: false,
       },
        country:{
         type: Sequelize.STRING,
         allowNull: false,
       },
       pincode:{
        type:Sequelize.INTEGER,
        allowNull:false
       }

    },{
        timestamps:true, freezeTableName:true
    })
    return model
}