// model/pointsTransaction.model.js
module.exports = (sequelize, Sequelize) => {
  const model = sequelize.define(
    "pointsTransaction",
    {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      type: {
        type: Sequelize.ENUM('earned', 'redeemed', 'refunded'),
        allowNull: false,
      },
      points: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      reason: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      balanceAfter: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
    },
    { timestamps: true, freezeTableName: true }
  );
  return model;
};
