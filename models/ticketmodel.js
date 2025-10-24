const mongoose = require('mongoose');

const CommentSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
});

const TicketSchema = new mongoose.Schema({
    title: { type: String, required: [true, 'Please add a title'] },
    description: { type: String, required: [true, 'Please add a description'] },
    status: { type: String, enum: ['Open', 'In Progress', 'Resolved', 'Closed'], default: 'Open' },
    createdBy: { type: mongoose.Schema.ObjectId, ref: 'User', required: true },
    assignedTo: { type: mongoose.Schema.ObjectId, ref: 'User', default: null },
    comments: [CommentSchema]
}, { timestamps: true });

module.exports = mongoose.model('Ticket', TicketSchema);