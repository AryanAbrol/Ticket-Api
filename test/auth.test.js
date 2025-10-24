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
describe('Auth API Endpoints', () => {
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

  // --- AUTH TESTS ---
  it('should register a new user', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test Customer',
        email: 'customer@test.com',
        password: 'password123',
      });
    expect(res.statusCode).toEqual(201);
    expect(res.body).toHaveProperty('token');
  });

  it('should login an existing user', async () => {
    await User.create({ name: 'Test Customer', email: 'customer@test.com', password: 'password123' });
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'customer@test.com',
        password: 'password123',
      });
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('token');
  });

  it('should fail to login with wrong password', async () => {
    await User.create({ name: 'Test Customer', email: 'customer@test.com', password: 'password123' });
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'customer@test.com',
        password: 'wrongpassword',
      });
    expect(res.statusCode).toEqual(401);
  });
});