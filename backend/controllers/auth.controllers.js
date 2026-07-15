const db = require('../model/index')
const user = db.user
const bcrypt = require('bcrypt')
const sendSignUpEmail = require('../util/mail')
const jwt = require('jsonwebtoken')
const { validationResult } = require("express-validator");


module.exports = {

  signUp: async (req, res) => {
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

      const { email, password, name, phone, role } = req.body
      let profile = req.file ? req.file.filename : null;

      //check existing user
      const existingUser = await user.findOne({ where: { email: email } })
      if (existingUser) {
        return res.status(400).json({ error: true, message: 'user already exist' })
      }

      // only one admin 
      if (role === 'admin') {
        const existingAdmin = await user.findOne({ where: { role: 'admin' } })
        if (existingAdmin) {
          return res.status(400).json({
            error: true,
            message: 'An admin already exists. Only one admin is allowed.'
          });
        }
      }

      const hashedPassword = bcrypt.hashSync(password, 10);

      const newUser = await user.create({
        email,
        password: hashedPassword,
        name,
        phone,
        role,
        profile: profile
      })



      const token = await jwt.sign({ id: newUser.id }, process.env.JWT_SECRET, { expiresIn: '7d' });

      res.cookie('token', token, {
        secure: false, // for security purpose
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000, // defines how many days token is valid 7 days
        httpOnly: true
      })

      sendSignUpEmail(email)
      return res.status(201).json({
        error: false,
        message: "user added",
      });

    } catch (error) {
      return res.status(500).json({
        error: true,
        message: error.message,
      });
    }
  },

  signIn: async (req, res) => {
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

      const { email, password } = req.body
      // check user
      const existingUser = await user.findOne({
        where: { email },
      });

      if (!existingUser) {
        return res.status(404).json({
          error: true,
          message: "user not available",
        });
      }

      const isMatch = await bcrypt.compare(password, existingUser.password);

      if (!isMatch) {
        return res.status(400).json({
          error: true,
          message: "incorrect password",
        });
      }

      const token = jwt.sign({ id: existingUser.id }, process.env.JWT_SECRET, { expiresIn: '7d' });

      res.cookie('token', token, {
        secure: false, // for security purpose
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000, // defines how many days token is valid 7 days
        httpOnly: true
      })

      return res.status(200).json({
        error: false,
        message: 'login successfull'
      })

    } catch (error) {
      return res.status(500).json({
        error: true,
        message: error.message,
      });
    }
  },

  signout: async (req, res) => {
    try {

      res.clearCookie('token')

      return res.status(200).json({
        message: 'log out successfully'
      })
    } catch (error) {
      return res.status(500).json({
        error: true,
        message: `sign out error${error}`
      })
    }
  },

  checkAdminExists: async (req, res) => {
    try {
      const existingAdmin = await user.findOne({ where: { role: 'admin' } })
      
      return res.status(200).json({
        error: false,
        adminExists: !!existingAdmin
      })
    } catch (error) {
      return res.status(500).json({
        error: true,
        message: error.message
      })
    }
  }


}