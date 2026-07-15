const { sequelize } = require(".");

module.exports = (sequelize, Sequelize) => {
  const model = sequelize.define(
    "product",
    {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      name: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      price: {
        type: Sequelize.DECIMAL(10, 2), 
        allowNull: false,
        defaultValue: 0,
      },
      

      stock:{
         type:Sequelize.INTEGER,
         allowNull:false,
         defaultValue:0
      },
      images:{
        type: Sequelize.JSON, // Store multiple images as JSON array
        allowNull: true,
        defaultValue:[]
      },
      rating:{
         type: Sequelize.DECIMAL(2, 1), //2 total no of digits ||  1-after decimal point
         defaultValue:0,
      },
      brand:{
        type: Sequelize.STRING,
        allowNull: false,
      },
       brandLogo:{
        type: Sequelize.STRING,
        allowNull: true,
      },
      isFeatured:{
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      }

    },
    { timestamps: true, freezeTableName: true },
  );
  return model;
};
