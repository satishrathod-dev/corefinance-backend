const mongoose = require('mongoose');
const router = require('express').Router();
const User = mongoose.model('User');
const {body} = require('express-validator');
const userController = require('../controllers/user.controller');

router.post('/register', [
    body('email').isEmail().withMessage('Please enter a valid email'),
    body('fullname.firstName').isLength({min:3}).withMessage('First name should be at least 3 characters'),
    body('password').isLength({min:6}).withMessage('Password should be at least 6 characters')
], userController.registerUser)

router.post('/login', [
    body('email').isEmail().withMessage('Please enter a valid email'),
    body('password').isLength({min:6}).withMessage('Password should be at least 6 characters')
], userController.loginUser)

// router.post('/logout', [
//     body('email').isEmail().withMessage('Please enter a valid email'),
//     body('password').isLength({min:6}).withMessage('Password should be at least 6 characters')
// ], userController.loginUser)

module.exports = router