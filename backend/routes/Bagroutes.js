const express = require("express");
const Bag = require("../models/Bag");
const auth = require("../middleware/auth"); // Fixed path
const router = express.Router();

// ADD item to bag
router.post("/", auth, async (req, res) => {
  try {
    const { productId, size, quantity } = req.body;
    
    if (!productId || !size) {
      return res.status(400).json({ message: "Product ID and size are required" });
    }

    // Check if item already exists
    const existingItem = await Bag.findOne({
      userId: req.userId,
      productId: productId,
      size: size
    });

    if (existingItem) {
      existingItem.quantity += quantity || 1;
      await existingItem.save();
      return res.json(existingItem);
    }

    const item = await Bag.create({
      userId: req.userId,
      productId: productId,
      size: size,
      quantity: quantity || 1,
    });
    
    res.status(201).json(item);
  } catch (error) {
    console.error("Add to bag error:", error);
    res.status(500).json({ message: "Something went wrong" });
  }
});

// GET all items in bag for user
router.get("/", auth, async (req, res) => {
  try {
    const items = await Bag.find({ userId: req.userId }).populate("productId");
    res.json(items);
  } catch (error) {
    console.error("Get bag error:", error);
    res.status(500).json({ message: "Something went wrong" });
  }
});

// UPDATE item quantity
router.patch("/:id", auth, async (req, res) => {
  try {
    const { quantity } = req.body;
    
    if (quantity < 1) {
      return res.status(400).json({ message: "Quantity must be at least 1" });
    }

    const item = await Bag.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { quantity: quantity },
      { new: true }
    ).populate("productId");

    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    res.json(item);
  } catch (error) {
    console.error("Update bag error:", error);
    res.status(500).json({ message: "Something went wrong" });
  }
});

// DELETE item from bag
router.delete("/:id", auth, async (req, res) => {
  try {
    const item = await Bag.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId
    });

    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    res.json({ success: true, message: "Item removed from bag" });
  } catch (error) {
    console.error("Delete bag error:", error);
    res.status(500).json({ message: "Something went wrong" });
  }
});

module.exports = router;