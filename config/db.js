const mongoose = require('mongoose');

// this function will take some time to execute bcz it is performing some task
const connectDB = async () => {
  try {
    // ensure that you don't accidentally query your database for fields that you haven't defined in your schema
    mongoose.set('strictQuery', true);
    // Pause right here and wait for mongoose.connect() to finish its job
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (err) {
    console.error(`Error connecting to MongoDB: ${err.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;