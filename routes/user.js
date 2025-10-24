const express = require('express');
const { getProfile, updateProfile } = require('../controllers/user');
const { protect } = require('../middleware/auth');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User profile management
 */

router.use(protect); // All routes in this file are protected

/**
 * @swagger
 * /api/users/profile:
 *   get:
 *     summary: Get logged-in user's profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: "User profile data" }
 *       401: { description: "Not authorized" }
 *   patch:
 *     summary: Update logged-in user's profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               email: { type: string, format: email }
 *     responses:
 *       200: { description: "Profile updated successfully" }
 *       400: { description: "Bad request" }
 */
router.route('/profile')
    .get(getProfile)
    .patch(updateProfile);

module.exports = router;