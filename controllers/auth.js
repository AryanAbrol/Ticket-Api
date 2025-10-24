const User = require('../models/usermodel');
const jwt = require('jsonwebtoken');

// This is "statelessness." It's a problem because you don't want to send your email and password with every single click. That would be slow, inefficient, and incredibly insecure.
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });
};

// Post requst---> /api/auth/register
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    const user = await User.create({ name, email, password, role });
    const token = generateToken(user._id);
    res.status(201).json({ success: true, token });
  } catch (error) {
    next(error);
  }
};

// Post requst---> /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // to exclude password from the user object so that it does not leak
    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const token = generateToken(user._id);
    res.status(200).json({ success: true, token });
  } catch (error) {
    next(error);
  }
};