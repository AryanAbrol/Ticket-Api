const express = require('express');
const { register, login } = require('../controllers/auth');
const { validateRequest, registerSchema, loginSchema } = require('../middleware/validator');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: User Authentication
 */

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name: { type: string, example: "John Doe" }
 *               email: { type: string, format: email, example: "john.doe@example.com" }
 *               password: { type: string, format: password, example: "password123" }
 *               role: { type: string, enum: [Admin, Agent, Customer], example: "Customer" }
 *     responses:
 *       201: { description: "User registered successfully" }
 *       400: { description: "Bad request" }
 */
router.post('/register', validateRequest(registerSchema), register);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login a user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, format: email, example: "john.doe@example.com" }
 *               password: { type: string, format: password, example: "password123" }
 *     responses:
 *       200: { description: "Login successful, returns JWT token" }
 *       401: { description: "Invalid credentials" }
 */
router.post('/login', validateRequest(loginSchema), login);

module.exports = router;