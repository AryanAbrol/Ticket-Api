const User = require('../models/usermodel');

// Get current logged in user's profile
//GET /api/users/profile
exports.getProfile = async (req, res, next) => {
  try {
    // req.user is attached from the 'protect' middleware
    const user = await User.findById(req.user.id);
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

// Update user profile details
// PATCH /api/users/profile
exports.updateProfile = async (req, res, next) => {
  try {
    // 1. FIND the user from the database using the ID from the JWT
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // 2. MODIFY the user object in memory with the new data
    // Update name and email if they are provided in the request body
    if (req.body.name) {
      user.name = req.body.name;
    }
    if (req.body.email) {
      user.email = req.body.email;
    }

    // IMPORTANT: Check if a new password was provided
    if (req.body.password) {
      // If so, set it on the user object. The 'pre-save' hook will hash it.
      user.password = req.body.password;
    }

    // 3. SAVE the updated user object.
    // This is the critical step that will trigger the 'pre-save' hook in your
    // User model to hash the password if it was modified.
    const updatedUser = await user.save();

    // Note: The 'updatedUser' object returned by .save() might still have the
    // hashed password on it. It's good practice to not send it in the response,
    // even though it's hashed. We can create a new object or just send success.
    // For simplicity, we'll just send a success message.

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      // Optionally, you can create a clean user object to send back
      data: {
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role
      }
    });

  } catch (error) {
    // This will catch validation errors (e.g., invalid email format)
    // or duplicate key errors (if the email is already taken).
    next(error);
  }
};