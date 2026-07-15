module.exports = (sequelize, DataTypes) => {
  const CartItem = sequelize.define("cartItem", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },

    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1
    }
  });

  return CartItem;
};