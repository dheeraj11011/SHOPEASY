
const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/shopeasy");
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error("❌ MongoDB Connection Error:", error.message);
    console.warn("⚠️  Running without MongoDB. Product/Order APIs will not work until MongoDB is started.");
    // process.exit(1); // Don't crash — allow server to stay up
  }
};

module.exports = connectDB;
