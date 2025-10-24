const Ticket = require("../models/ticketmodel");
const User = require("../models/usermodel");
const sendEmail = require("../config/mailer");
const { broadcastToTicketRoom } = require("../websocket");
const { sendSlackNotification } = require("../config/notifications");

// POST /api/tickets
exports.createTicket = async (req, res, next) => {
  // MODIFIED: Check if the user's role is one of the allowed roles.
  // This is a "whitelist" approach, which is more secure.
  const allowedRoles = ["Customer", "Admin"];
  if (!allowedRoles.includes(req.user.role)) {
    // Use 403 Forbidden: The user is authenticated, but not authorized to perform this action.
    return res.status(403).json({
      success: false,
      error:
        "Forbidden: Only Customers and Admins are permitted to create tickets.",
    });
  }

  try {
    const { title, description } = req.body;

    // Step 1: Create the ticket first.
    // The status will default to 'Open' based on your Mongoose schema.
    const ticket = await Ticket.create({
      title,
      description,
      createdBy: req.user.id,
    });

    // Step 2: Find the least busy, available agent.
    // An agent is "available" if they have fewer than 5 tickets that are 'Open' or 'In Progress'.
    const availableAgents = await User.aggregate([
      // Stage 1: Find all users who are agents
      { $match: { role: "Agent" } },

      // Stage 2: Join with the tickets collection to get each agent's assigned tickets
      {
        $lookup: {
          from: "tickets", // The name of the tickets collection in MongoDB
          localField: "_id", // Field from the users collection (the agent's ID)
          foreignField: "assignedTo", // Field from the tickets collection
          as: "assignedTickets", // The new array field with the agent's tickets
        },
      },

      // Stage 3: Add a new field to count only the 'Open' or 'In Progress' tickets
      {
        $addFields: {
          activeTicketCount: {
            $size: {
              $filter: {
                input: "$assignedTickets",
                as: "ticket",
                cond: { $in: ["$$ticket.status", ["Open", "In Progress"]] },
              },
            },
          },
        },
      },

      // Stage 4: Filter for agents who have less than 5 active tickets
      { $match: { activeTicketCount: { $lt: 5 } } },

      // Stage 5: Sort by the active ticket count to find the least busy agent
      { $sort: { activeTicketCount: 1 } },

      // Stage 6: We only need one agent
      { $limit: 1 },
    ]);

    // Step 3: If an available agent was found, assign the ticket to them.
    if (availableAgents.length > 0) {
      const agentToAssign = availableAgents[0];
      ticket.assignedTo = agentToAssign._id;
      console.log(`Success: Ticket assigned to ${agentToAssign.name}`);
    }else{
      console.log("All agents are busy");
    }
    await ticket.save();
    // If no agent is found, the ticket remains unassigned, waiting for manual assignment.

    // Step 4: Populate fields for the final response
    await ticket.populate("createdBy", "name email");
    await ticket.populate("assignedTo", "name email");

    res.status(201).json({ success: true, data: ticket });
  } catch (error) {
    next(error);
  }
};

// GET /api/tickets
exports.getTickets = async (req, res, next) => {
  try {
    // Start with a base filter object
    let filter = {};

    // If the user is a Customer, add a filter to only show their tickets
    if (req.user.role === "Customer") {
      filter.createdBy = req.user.id;
    }

    if (req.user.role === "Agent") {
      filter.assignedTo = req.user.id;
    }
    // Add any query parameters from the request to the filter
    // This handles things like ?status=Open
    if (req.query.status) {
      filter.status = { $regex: new RegExp(`^${req.query.status}$`, "i") };
    }
    if (req.query.assignedTo) {
      filter.assignedTo = req.query.assignedTo;
    }
    // Add more filters here if needed in the future

    // Now, execute a single, clean query with the constructed filter object
    const tickets = await Ticket.find(filter)
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email");

    res
      .status(200)
      .json({ success: true, count: tickets.length, data: tickets });
  } catch (error) {
    next(error);
  }
};

// Get a single ticket
// GET /api/tickets/:id
exports.getTicketById = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email")
      .populate("comments.user", "name email");

    // 1. First, check if the ticket exists at all
    if (!ticket) {
      return res
        .status(404)
        .json({ success: false, message: "Ticket not found" });
    }

    // 2. Define authorization conditions for clarity
    const isAdmin = req.user.role === "Admin";
    const isCreator = ticket.createdBy._id.toString() === req.user.id;
    // Safety check: ensure assignedTo exists before trying to access its properties
    const isAssignedAgent =
      ticket.assignedTo && ticket.assignedTo._id.toString() === req.user.id;

    // 3. Check if the user meets ANY of the allowed conditions.
    // If they are not an Admin, AND not the creator, AND not the assigned agent, then deny access.
    if (!isAdmin && !isCreator && !isAssignedAgent) {
      return res
        .status(403) // 403 Forbidden is appropriate here
        .json({
          success: false,
          message: "Not authorized to view this ticket",
        });
    }

    // 4. If the check passes, send the ticket data
    res.status(200).json({ success: true, data: ticket });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/tickets/:id
// Update a ticket (status, assignment, details)
exports.updateTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      return res
        .status(404)
        .json({ success: false, error: "Ticket not found" });
    }

    // --- AUTHORIZATION LOGIC ---
    const userRole = req.user.role;
    const userId = req.user.id;

    // Rule 1: Admins can update any ticket.
    // Rule 2: Agents can only update tickets assigned to them.
    // Rule 3: All other roles are forbidden.

    if (userRole === "Agent") {
      // An agent must be assigned to the ticket to update it.
      // We use .toString() to safely compare the MongoDB ObjectId with the user's ID string.
      if (!ticket.assignedTo || ticket.assignedTo.toString() !== userId) {
        return res.status(403).json({
          success: false,
          error:
            "Forbidden: You can only update tickets that are assigned to you.",
        });
      }
    } else if (userRole !== "Admin") {
      // If the user is not an Agent and not an Admin (e.g., a Customer), they cannot update.
      return res.status(403).json({
        success: false,
        error: "Forbidden: You are not authorized to perform this action.",
      });
    }
    // If the user is an Admin, the code proceeds without hitting the checks above.
    // --- END OF AUTHORIZATION LOGIC ---

    // Save the original status to check if it changed later for the email notification
    const oldStatus = ticket.status;

    // Build an object with the fields to update from the request body
    const fieldsToUpdate = {};
    if (req.body.title) fieldsToUpdate.title = req.body.title;
    if (req.body.description) fieldsToUpdate.description = req.body.description;
    if (req.body.status) fieldsToUpdate.status = req.body.status;

    // Only an Admin should be able to re-assign a ticket
    if (userRole === "Admin" && req.body.assignedTo) {
      fieldsToUpdate.assignedTo = req.body.assignedTo;
    }

    // Update the ticket in the database with the new fields
    const updatedTicket = await Ticket.findByIdAndUpdate(
      req.params.id,
      fieldsToUpdate,
      {
        new: true, // Return the modified document
        runValidators: true, // Run schema validators
      }
    )
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email");

    // Send email notification ONLY if the status was actually changed
    if (fieldsToUpdate.status && fieldsToUpdate.status !== oldStatus) {
      const customer = await User.findById(updatedTicket.createdBy._id); // Use populated data
      if (customer) {
        try {
          await sendEmail({
            email: customer.email,
            subject: `Ticket [${updatedTicket._id}] Status Updated to "${updatedTicket.status}"`,
            message: `Hello ${customer.name},\n\nThe status of your support ticket "${updatedTicket.title}" has been updated to: ${updatedTicket.status}.\n\nThank you,\nTechSphere Support`,
          });
        } catch (emailError) {
          console.error("Email could not be sent:", emailError);
          // Optional: You might want to add a note to the response that the email failed
        }
      }
    }
    broadcastToTicketRoom(updatedTicket._id.toString(), {
      type: "TICKET_UPDATE",
      payload: updatedTicket, // Send the complete, updated ticket object
    });

    const slackMessage = `Ticket #${updatedTicket._id} updated!
    *Title:* ${updatedTicket.title}
    *New Status:* ${updatedTicket.status}
    *Assigned to:* ${
      updatedTicket.assignedTo ? updatedTicket.assignedTo.name : "Unassigned"
    }`;

    sendSlackNotification(slackMessage);
    res.status(200).json({ success: true, data: updatedTicket });
  } catch (error) {
    next(error);
  }
};

//Delete a ticket ---> Only admin can
//DELETE /api/tickets/:id
exports.deleteTicket = async (req, res, next) => {
  try {
    // Find the ticket by its ID and delete it in a single atomic operation.
    const ticket = await Ticket.findByIdAndDelete(req.params.id);

    // If findByIdAndDelete returns null, it means no document was found.
    if (!ticket) {
      return res
        .status(404)
        .json({ success: false, message: "Ticket not found" });
    }

    // The ticket is already deleted. Just send the success response.
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    next(error);
  }
};

// Add comments to ticket
// POST /api/tickets/:id/comments
exports.addComment = async (req, res, next) => {
  try {
    // Find the ticket and populate the creator's details to get their email
    const ticket = await Ticket.findById(req.params.id).populate(
      "createdBy",
      "name email"
    );

    if (!ticket) {
      return res
        .status(404)
        .json({ success: false, message: "Ticket not found" });
    }

    // This logic remains unchanged
    const comment = {
      text: req.body.text,
      user: req.user.id,
    };

    ticket.comments.push(comment);
    await ticket.save();

    // --- CORRECTED EMAIL BLOCK ---
    // Always send an email to the ticket creator when a new comment is added.
    // We add a check to ensure the creator and their email exist to prevent errors.
    if (ticket.createdBy && ticket.createdBy.email) {
      await sendEmail({
        email: ticket.createdBy.email, // Send to the ticket creator
        subject: `New Response on Your Ticket [${ticket._id}]`,
        message: `Hello ${ticket.createdBy.name.toUpperCase()},\n\n${req.user.name.toUpperCase()} has responded to your support ticket "${
          ticket.title
        }".\n\nComment: "${
          req.body.text
        }"\n\nPlease log in to view the full conversation.\n\nThank you,\nSupport Team`,
      });
    }
    // --- END OF CORRECTION ---

    broadcastToTicketRoom(ticket._id.toString(), {
      type: "NEW_COMMENT",
      payload: newComment, // Send just the new comment object
    });
    // This response logic remains unchanged
    res.status(201).json({ success: true, data: ticket.comments });
  } catch (error) {
    next(error);
  }
};
