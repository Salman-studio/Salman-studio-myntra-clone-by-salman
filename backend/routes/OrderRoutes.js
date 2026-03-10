const express = require("express");
const Bag = require("../models/Bag");
const Order = require("../models/Order");
const router = express.Router();
const mongoose = require("mongoose");
const auth = require("../middleware/auth"); // Add authentication middleware

function generateRandomTracking() {
  const carriers = ["Delhivery", "Bluedart", "Ecom Express", "XpressBees"];
  const statusOptions = [
    "Shipped",
    "Out for Delivery",
    "Delivered",
    "In Transit",
  ];
  const locations = ["Mumbai", "Delhi", "Bangalore", "Hyderabad", "Pune"];
  const randomcarrier = carriers[Math.floor(Math.random() * carriers.length)];
  const randomstatusOptions =
    statusOptions[Math.floor(Math.random() * statusOptions.length)];
  const randomlocations =
    locations[Math.floor(Math.random() * locations.length)];

  return {
    number: "TRK" + Math.floor(Math.random() * 10000000),
    carrier: randomcarrier,
    estimatedDelivery: new Date(
      Date.now() + 5 * 24 * 60 * 60 * 1000
    ).toISOString(),
    currentLocation: randomlocations,
    status: randomstatusOptions,
    timeline: [
      {
        status: "Order placed",
        location: "Warehouse",
        timestamp: new Date().toISOString(),
      },
      {
        status: randomstatusOptions,
        location: randomlocations,
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

// CREATE ORDER - Should be POST, not GET
router.post("/create", auth, async (req, res) => {
  try {
    const { shippingAddress, paymentMethod } = req.body;
    const userId = req.userId; // From auth middleware
    
    if (!shippingAddress || !paymentMethod) {
      return res.status(400).json({ 
        success: false,
        message: "Shipping address and payment method are required" 
      });
    }

    const bag = await Bag.find({ userId }).populate("productId");
    
    if (bag.length === 0) {
      return res.status(400).json({ 
        success: false,
        message: "No items in the bag" 
      });
    }
    
    const orderItems = bag.map((item) => ({
      productId: item.productId._id,
      size: item.size,
      price: item.productId.price,
      quantity: item.quantity,
    }));
    
    const total = orderItems.reduce(
      (sum, item) => sum + (item.price * item.quantity),
      0
    );
    
    const newOrder = new Order({
      userId: userId,
      date: new Date().toISOString(),
      status: "Processing",
      items: orderItems,
      total: total,
      shippingAddress: shippingAddress,
      paymentMethod: paymentMethod,
      tracking: generateRandomTracking(),
    });
    
    await newOrder.save();
    
    // Clear the bag after successful order
    await Bag.deleteMany({ userId });
    
    res.status(201).json({ 
      success: true,
      message: "Order placed successfully", 
      order: newOrder 
    });
  } catch (error) {
    console.error("Create order error:", error);
    res.status(500).json({ 
      success: false,
      message: "Something went wrong",
      error: error.message 
    });
  }
});

// GET USER ORDERS - Add authentication
router.get("/user", auth, async (req, res) => {
  try {
    const userId = req.userId; // From auth middleware
    const orders = await Order.find({ userId }).populate("items.productId");
    
    res.status(200).json({ 
      success: true,
      data: orders 
    });
  } catch (error) {
    console.error("Get user orders error:", error);
    res.status(500).json({ 
      success: false,
      message: "Something went wrong",
      error: error.message 
    });
  }
});

// GET SINGLE ORDER BY ID
router.get("/:orderId", auth, async (req, res) => {
  try {
    const userId = req.userId;
    const orderId = req.params.orderId;
    
    const order = await Order.findOne({ 
      _id: orderId, 
      userId 
    }).populate("items.productId");
    
    if (!order) {
      return res.status(404).json({ 
        success: false,
        message: "Order not found" 
      });
    }
    
    res.status(200).json({ 
      success: true,
      data: order 
    });
  } catch (error) {
    console.error("Get order error:", error);
    res.status(500).json({ 
      success: false,
      message: "Something went wrong",
      error: error.message 
    });
  }
});

// GET ALL ORDERS (Admin only - optional)
router.get("/", auth, async (req, res) => {
  try {
    // Optional: Add admin check here
    const orders = await Order.find().populate("items.productId").populate("userId", "fullName email");
    
    res.status(200).json({ 
      success: true,
      data: orders 
    });
  } catch (error) {
    console.error("Get all orders error:", error);
    res.status(500).json({ 
      success: false,
      message: "Something went wrong",
      error: error.message 
    });
  }
});

module.exports = router;