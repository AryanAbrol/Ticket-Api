const express = require('express');
const {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  deleteTicket,
  addComment,
} = require('../controllers/ticket');
const { protect, checkRole } = require('../middleware/auth');
const { validateRequest, ticketSchema, commentSchema } = require('../middleware/validator');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Tickets
 *   description: Ticket management
 */

// All routes below are protected
router.use(protect);

/**
 * @swagger
 * /api/tickets:
 *   post:
 *     summary: Create a new support ticket
 *     tags: [Tickets]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Ticket'
 *     responses:
 *       201: { description: "Ticket created" }
 *   get:
 *     summary: List all tickets (filtered by role)
 *     tags: [Tickets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [Open, In Progress, Resolved, Closed] }
 *         description: Filter tickets by status
 *     responses:
 *       200: { description: "A list of tickets" }
 */
router.route('/')
  .post(validateRequest(ticketSchema), createTicket)
  .get(getTickets);

/**
 * @swagger
 * /api/tickets/{id}:
 *   get:
 *     summary: Get details of a specific ticket
 *     tags: [Tickets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: "Ticket details" }
 *       404: { description: "Ticket not found" }
 *   patch:
 *     summary: Update ticket details or status (Admin/Agent only)
 *     tags: [Tickets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status: { type: string, enum: [Open, In Progress, Resolved, Closed] }
 *               assignedTo: { type: string, description: "User ID of the agent" }
 *     responses:
 *       200: { description: "Ticket updated" }
 *   delete:
 *     summary: Delete a ticket (Admin only)
 *     tags: [Tickets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: "Ticket deleted" }
 */
router.route('/:id')
  .get(getTicketById)
  .patch(checkRole('Admin', 'Agent'), updateTicket)
  .delete(checkRole('Admin'), deleteTicket);

/**
 * @swagger
 * /api/tickets/{id}/comments:
 *   post:
 *     summary: Add a comment to a ticket
 *     tags: [Tickets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Comment'
 *     responses:
 *       201: { description: "Comment added" }
 */
router.post('/:id/comments', validateRequest(commentSchema), addComment);

/**
 * @swagger
 * components:
 *   schemas:
 *     Ticket:
 *       type: object
 *       required: [title, description]
 *       properties:
 *         title: { type: string }
 *         description: { type: string }
 *     Comment:
 *       type: object
 *       required: [text]
 *       properties:
 *         text: { type: string }
 */
module.exports = router;