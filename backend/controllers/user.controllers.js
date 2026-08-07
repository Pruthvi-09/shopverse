const db = require('../model/index')
const User = db.user
const Address = db.address
const Order = db.order
const { validationResult } = require('express-validator')

module.exports = {

  getCurrentUser: async (req, res) => {
    const id = req.user.id
    User.findOne({
      where: { id: id },
      include: [
        { model: Address, as: 'Address' },
        { model: db.pointsTransaction, as: 'pointsTransactions' }
      ]
    })
      .then((user) => {
        if (user) {
          res.status(200).json({ error: false, data: user });
        } else {
          res.status(404).json({ error: true, message: "User not found" });
        }
      })
      .catch((err) => {
        console.error("Error fetching user:", err);
        return res.status(500).json({ error: true, message: "Error fetching user" });
      });
  },


  addAddress: async (req, res) => {
    try {
      // Check validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          error: true,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { phone, addressLine1, addressLine2, city, state, country, pincode } = req.body
      const user = await User.findOne({ where: { id: req.user.id } })
      if (!user) {
        return res.status(400).json({ message: 'user not found' })
      }

      await Address.create({
        phone,
        addressLine1,
        addressLine2,
        city,
        state,
        country,
        pincode,
        userId: user.id
      })

      return res.status(200).json({
        error: false,
        message: 'address added'
      })


    } catch (error) {
      return res.status(500).json({ error: true, message: error.message || "Error adding address" });
    }
  },

  deleteAddress: async (req, res) => {
    try {
      const { addressId } = req.params;
      const userId = req.user.id;

      const user = await User.findOne({ where: { id: userId } });
      if (!user) {
        return res.status(404).json({
          error: true,
          message: 'user not found'
        });
      }

      const address = await Address.findOne({
        where: {
          id: addressId,
          userId: user.id
        }
      });

      if (!address) {
        return res.status(404).json({
          error: true,
          message: 'address not found'
        });
      }

      // Check if address is linked to any orders to prevent foreign key errors
      const linkedOrders = await Order.count({ where: { shippingAddressId: addressId } });
      if (linkedOrders > 0) {
        return res.status(400).json({
          error: true,
          message: 'Cannot delete address because it is linked to your past or current orders.'
        });
      }

      await address.destroy();
      return res.status(200).json({
        error: false,
        message: 'address removed successfully'
      });
    } catch (error) {
      console.error("Delete address error:", error);
      return res.status(500).json({
        error: true,
        message: 'error removing address'
      })
    }
  }
}