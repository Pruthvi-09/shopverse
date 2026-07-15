module.exports = (sequelize, Sequelize) => {
  const model = sequelize.define(
    "reviews",
    {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      comment: {
        type: Sequelize.TEXT, // Changed from STRING to TEXT for longer reviews
        allowNull: false,
      },
      rating: {
        type: Sequelize.INTEGER,
        allowNull: false,
        validate: {
          min: 1,
          max: 5, // Rating must be 1-5 stars
        },
      },
      // NEW FIELDS
      images: {
        type: Sequelize.JSON, // Array of image URLs
        allowNull: true,
        defaultValue: [],
      },
      isVerifiedPurchase: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      helpfulCount: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
    },
    { timestamps: true, freezeTableName: true }
  );
  return model;
};
