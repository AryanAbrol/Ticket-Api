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
describe('Report API Endpoints', () => {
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

  // --- REPORT TESTS ---
  let adminToken, agentToken;

  beforeEach(async () => {
      await User.create({ name: 'Admin User', email: 'admin@test.com', password: 'password123', role: 'Admin' });
      await User.create({ name: 'Agent User', email: 'agent@test.com', password: 'password123', role: 'Agent' });
      await User.create({ name: 'Customer User', email: 'customer@test.com', password: 'password123', role: 'Customer' });
      const adminLogin = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'password123' });
      adminToken = adminLogin.body.token;
      const agentLogin = await request(app).post('/api/auth/login').send({ email: 'agent@test.com', password: 'password123' });
      agentToken = agentLogin.body.token;
      const customerLogin = await request(app).post('/api/auth/login').send({ email: 'customer@test.com', password: 'password123' });
      customerToken = customerLogin.body.token;
  });

  it('should allow an admin to access reports', async () => {
      const res = await request(app)
          .get('/api/reports')
          .set('Authorization', `Bearer ${adminToken}`);
      expect(res.statusCode).toEqual(200);
      expect(res.body.data).toHaveProperty('totalTickets');
  });

  it('should NOT allow an agent to access reports', async () => {
      const res = await request(app)
          .get('/api/reports')
          .set('Authorization', `Bearer ${agentToken}`);
      expect(res.statusCode).toEqual(403);
  });

  it('should NOT allow a customer to access reports',async () => {
      const res = await request(app)
          .get('/api/reports')
          .set('Authorization', `Bearer ${customerToken}`);
      expect(res.statusCode).toEqual(403);
  });
});