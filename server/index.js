
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const connectDB = require("./config/db");

dotenv.config();

// Connect to MongoDB, then import/update the free demonstration catalogue.
const { syncDummyJSONProducts } = require("./services/productImporter");
connectDB().then(async () => {
  if (process.env.DISABLE_DUMMYJSON_SYNC === "true") return;
  try {
    const result = await syncDummyJSONProducts();
    console.log(`✅ Product catalogue synced: ${result.total} DummyJSON products checked.`);
  } catch (error) {
    console.warn("⚠️  Initial product sync failed:", error.message);
  }
  // Refresh the catalogue every 24 hours while the server is running.
  setInterval(async () => {
    try {
      const result = await syncDummyJSONProducts();
      console.log(`✅ Scheduled product sync complete: ${result.total} products checked.`);
    } catch (error) {
      console.warn("⚠️  Scheduled product sync failed:", error.message);
    }
  }, 24 * 60 * 60 * 1000).unref();
});

const app = express();


app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true,
}));
app.use(express.json());

// Routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/products", require("./routes/products"));
app.use("/api/orders", require("./routes/orders"));
app.use("/api/payments", require("./routes/payment"));

if (!process.env.JWT_SECRET) {
  console.warn("⚠️  JWT_SECRET is not set. Authentication endpoints will be unavailable.");
}

// Health check
app.get("/", (req, res) => {
  res.json({ success: true, message: "Welcome to ShopEasy E-Commerce API!", version: "2.0.0" });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: "Internal Server Error" });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`✅ ShopEasy Server running on http://localhost:${PORT}`);
});
