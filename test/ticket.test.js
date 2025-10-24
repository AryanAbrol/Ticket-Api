const request = require('supertest');
const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Load env vars
dotenv.config();

// --- Imports & App Setup (Repeated in each file for simplicity) ---
const User = require('../models/usermodel.js');
const Ticket = require('../models/ticketmodel.js');
const authRouter = require('../routes/auth.js');
const ticketRouter = require('../routes/ticket.js');
const reportRouter = require('../routes/report.js');
const userRouter = require('../routes/user.js');
const globalErrorHandler = require('../middleware/error.js');

const app = express();
app.use(express.json());
app.use('/api/auth', authRouter);
app.use('/api/tickets', ticketRouter);
app.use('/api/reports', reportRouter);
app.use('/api/users', userRouter);
app.use(globalErrorHandler);

// --- TEST SUITE ---
describe('Ticket API Endpoints', () => {
  jest.setTimeout(30000);

  // Connect to a test database before all tests run
  beforeAll(async () => {
    const mongoUri = process.env.MONGO_URI_TEST;
    await mongoose.connect(mongoUri);
  });

  // Clear all test data after every test
  afterEach(async () => {
    await User.deleteMany({});
    await Ticket.deleteMany({});
  });

  // Disconnect after all tests are done
  afterAll(async () => {
    await mongoose.connection.db.dropDatabase();
    await mongoose.connection.close();
  });

  // --- TICKET & ROLE PERMISSION TESTS ---
  let adminToken, agentToken, customerToken;
  let ticketId;

  beforeEach(async () => {
    await User.create({ name: 'Admin User', email: 'admin@test.com', password: 'password123', role: 'Admin' });
    await User.create({ name: 'Agent User', email: 'agent@test.com', password: 'password123', role: 'Agent' });
    const customer = await User.create({ name: 'Customer User', email: 'customer@test.com', password: 'password123', role: 'Customer' });

    const adminLogin = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'password123' });
    adminToken = adminLogin.body.token;
    const agentLogin = await request(app).post('/api/auth/login').send({ email: 'agent@test.com', password: 'password123' });
    agentToken = agentLogin.body.token;
    const customerLogin = await request(app).post('/api/auth/login').send({ email: 'customer@test.com', password: 'password123' });
    customerToken = customerLogin.body.token;

    const ticketRes = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ title: 'Test Ticket', description: 'My test ticket description' });
    ticketId = ticketRes.body.data._id;
  });

  it('should allow a customer to create a ticket', async () => {
    const res = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ title: 'Another Ticket', description: 'This is another test' });
    expect(res.statusCode).toEqual(201);
    expect(res.body.data.title).toBe('Another Ticket');
  });

   it('should NOT allow an agent to create a ticket', async () => {
    const res = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${agentToken}`) // Acting as the Agent
      .send({ title: 'Agent Ticket', description: 'Agents should not be able to create tickets' });
    expect(res.statusCode).toEqual(403); // Expect Forbidden
  });

  it('should allow a customer to see only their own tickets', async () => {
    const res = await request(app)
      .get('/api/tickets')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(res.statusCode).toEqual(200);
    expect(res.body.count).toBe(1);
  });

  it('should allow an admin to see all tickets', async () => {
    const res = await request(app)
      .get('/api/tickets')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.statusCode).toEqual(200);
    expect(res.body.count).toBe(1);
  });

  it('should NOT allow a customer to update a ticket status', async () => {
    const res = await request(app)
      .patch(`/api/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ status: 'In Progress' });
    expect(res.statusCode).toEqual(403);
  });

  it('should allow an agent to update a ticket status', async () => {
    const res = await request(app)
      .patch(`/api/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${agentToken}`)
      .send({ status: 'In Progress' });
    expect(res.statusCode).toEqual(200);
    expect(res.body.data.status).toBe('In Progress');
  });

  it('should NOT allow an agent to delete a ticket', async () => {
      const res = await request(app)
        .delete(`/api/tickets/${ticketId}`)
        .set('Authorization', `Bearer ${agentToken}`);
      expect(res.statusCode).toEqual(403);
  });

  it('should NOT allow a customer to delete a ticket', async () => {
    const res = await request(app)
      .delete(`/api/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${customerToken}`);
      expect(res.statusCode).toEqual(403);
});

  it('should allow an admin to delete a ticket', async () => {
      const res = await request(app)
        .delete(`/api/tickets/${ticketId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.statusCode).toEqual(200);
  });
});