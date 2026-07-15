module.exports = (sequelize, Sequelize) => {
  const model = sequelize.define(
    "payment",
    {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      amount: {
        type: Sequelize.DOUBLE,
        allowNull: false,
        defaultValue: 0,
      },
      status: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      paymentMethod: {
        type: Sequelize.ENUM("cod", "online", "card", "upi"),
        allowNull: false,
      },
      // NEW FIELDS FOR RAZORPAY
      razorpayPaymentId: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      razorpayOrderId: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      razorpaySignature: {
        type: Sequelize.STRING,
        allowNull: true,
      },
    },
    { timestamps: true, freezeTableName: true }
  );
  return model;
};
