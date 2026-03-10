const express = require("express");
const Wishlist = require("../models/Wishlist");
const auth = require("../middleware/auth"); // Fixed path
const router = express.Router();

// Add to wishlist
router.post("/", auth, async (req, res) => {
  try {
    const { productId } = req.body;
    
    if (!productId) {
      return res.status(400).json({ message: "Product ID is required" });
    }

    const existingItem = await Wishlist.findOne({
      userId: req.userId,
      productId: productId
    });

    if (existingItem) {
      return res.status(400).json({ message: "Product already in wishlist" });
    }

    const wishlistItem = await Wishlist.create({
      userId: req.userId,
      productId: productId
    });

    res.status(201).json(wishlistItem);
  } catch (error) {
    console.error("Add to wishlist error:", error);
    res.status(500).json({ message: "Something went wrong" });
  }
});

// Get user's wishlist
router.get("/", auth, async (req, res) => {
  try {
    const wishlistItems = await Wishlist.find({ userId: req.userId })
      .populate("productId");
    res.json(wishlistItems);
  } catch (error) {
    console.error("Get wishlist error:", error);
    res.status(500).json({ message: "Something went wrong" });
  }
});

// Remove from wishlist
router.delete("/:id", auth, async (req, res) => {
  try {
    const item = await Wishlist.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId
    });

    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    res.json({ success: true, message: "Removed from wishlist" });
  } catch (error) {
    console.error("Remove from wishlist error:", error);
    res.status(500).json({ message: "Something went wrong" });
  }
});

module.exports = router;