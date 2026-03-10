const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");

// Routes
const Userroutes = require("./routes/Userroutes");
const Bagroutes = require("./routes/Bagroutes");
const Categoryroutes = require("./routes/Categoryroutes");
const Productroutes = require("./routes/Productroutes");
const Wishlistroutes = require("./routes/Wishlistroutes");
const OrderRoutes = require("./routes/OrderRoutes");

dotenv.config();

const app = express();

// CORS configuration
app.use(cors({
  origin: ['http://localhost:8081', 'http://localhost:19006', 'exp://192.168.0.151:8081'],
  credentials: true
}));

app.use(express.json());

// Health check
app.get("/", (req, res) => {
  res.send("✅ Backend is running");
});

// API Routes
app.use("/api/user", Userroutes);
app.use("/api/bag", Bagroutes);
app.use("/api/category", Categoryroutes);
app.use("/api/product", Productroutes);
app.use("/api/wishlist", Wishlistroutes);
app.use("/api/order", OrderRoutes);

// Database connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch(err => console.error("❌ MongoDB connection error:", err));

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
  console.log(`✅ Test endpoints:`);
  console.log(`   POST http://localhost:${PORT}/api/user/signup`);
  console.log(`   POST http://localhost:${PORT}/api/user/login`);
});