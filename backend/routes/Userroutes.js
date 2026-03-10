const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const router = express.Router();

// SIGNUP
router.post("/signup", async (req, res) => {
  const { fullName, email, password } = req.body;

  try {
    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(400).json({ message: "User already exists" });
    }

    const user = await User.create({ fullName, email, password });

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET || 'myntra-secret-key',
      { expiresIn: "7d" }
    );

    res.status(201).json({
      success: true,
      token,
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Signup error:", error);
    res.status(500).json({ message: "Something went wrong" });
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET || 'myntra-secret-key',
      { expiresIn: "7d" }
    );

    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Something went wrong" });
  }
});

// ADDRESS HANDLERS

// Get all saved addresses for authenticated user
router.get("/addresses", require("../middleware/auth"), async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("addresses");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user.addresses || []);
  } catch (error) {
    console.error("Fetch addresses error:", error);
    res.status(500).json({ message: "Failed to fetch addresses" });
  }
});

// Add a new address
router.post("/addresses", require("../middleware/auth"), async (req, res) => {
  try {
    const { name, phone, street, city, state, zipCode, country, isDefault } = req.body;
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const newAddr = { name, phone, street, city, state, zipCode, country, isDefault };
    if (isDefault) {
      // unset previous default
      user.addresses.forEach(addr => (addr.isDefault = false));
    }
    user.addresses.push(newAddr);
    await user.save();
    res.status(201).json(user.addresses);
  } catch (error) {
    console.error("Add address error:", error);
    res.status(500).json({ message: "Failed to add address" });
  }
});

// Update an address
router.put("/addresses/:id", require("../middleware/auth"), async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const addr = user.addresses.id(id);
    if (!addr) {
      return res.status(404).json({ message: "Address not found" });
    }
    // If changing default, unset others
    if (updates.isDefault) {
      user.addresses.forEach(a => (a.isDefault = false));
    }

    Object.assign(addr, updates);
    await user.save();
    res.json(user.addresses);
  } catch (error) {
    console.error("Update address error:", error);
    res.status(500).json({ message: "Failed to update address" });
  }
});

// Delete an address
router.delete("/addresses/:id", require("../middleware/auth"), async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    user.addresses.id(id)?.remove();
    await user.save();
    res.json(user.addresses);
  } catch (error) {
    console.error("Delete address error:", error);
    res.status(500).json({ message: "Failed to delete address" });
  }
});

module.exports = router;