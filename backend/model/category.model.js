const { sequelize } = require(".");

module.exports=(sequelize,Sequelize)=>{
    const model=sequelize.define('category',{
       id:{
        type:Sequelize.INTEGER,
        autoIncrement:true,
        primaryKey:true
       },
      name:{
        type: Sequelize.STRING,
        allowNull: false,
        unique: true,
      },
      description:{
         type:Sequelize.STRING,
         allowNull:false,
      },
      image:{
        type:Sequelize.STRING,
        allowNull:true
      },
      isActive:{
         type: Sequelize.BOOLEAN,
        defaultValue: true,
        allowNull:false
      }
    },{timestamps:true, freezeTableName:true})
    return model;
}