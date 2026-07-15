const { sequelize } = require(".");

module.exports=(sequelize,Sequelize)=>{
    const model=sequelize.define('user',{
       id:{
        type:Sequelize.INTEGER,
        autoIncrement:true,
        primaryKey:true
       },
      name:{
         type:Sequelize.STRING,
         allowNull:false,
       },
       email:{
          type:Sequelize.STRING,
          allowNull:false,
          unique:true
       },
       password:{
        type:Sequelize.STRING,
         allowNull:false,
         validate:{
            len:[8,300]
         }
       }, 
     profile:{
         type:Sequelize.STRING,
         allowNull:false,
     },
       
       phone:{
         type: Sequelize.STRING(20),
         allowNull: false
       },
       role:{
        type: Sequelize.ENUM(
                'user',
                'admin',
            ),
            allowNull: false,
            defaultValue: 'user'
       },
       loyaltyPoints: {
        type: Sequelize.INTEGER,
         defaultValue: 0,
      },
      totalPointsEarned: {
       type: Sequelize.INTEGER,
        defaultValue: 0,
      },


    },{timestamps:true, freezeTableName:true})
    return model;
}