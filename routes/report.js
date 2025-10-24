const express = require('express');
const { getReports } = require('../controllers/report');
const { protect, checkRole } = require('../middleware/auth');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Reports
 *   description: Admin reporting
 */

/**
 * @swagger
 * /api/reports:
 *   get:
 *     summary: Generate admin reports (Admin only)
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema: { type: string, enum: [daily, weekly, monthly, all] }
 *         description: Time period for the report (defaults to weekly)
 *     responses:
 *       200: { description: "Report data" }
 *       403: { description: "Forbidden" }
 */
router.get('/', protect, checkRole('Admin'), getReports);

module.exports = router;