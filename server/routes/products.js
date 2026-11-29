const express = require("express");
const router = express.Router();
const Product = require("../models/Product");
const { requireAdmin, requireAuth } = require("../middleware/auth");

// GET all products (with optional search & category filter)
router.get("/", async (req, res) => {
  try {
    const { search, category, sort } = req.query;
    let query = {};

    if (search) {
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } },
        { brand: { $regex: safeSearch, $options: "i" } },
      ];
    }
    if (category && category !== "All") {
      query.category = category;
    }

    let sortOption = { createdAt: -1 };
    if (sort === "price_asc") sortOption = { price: 1 };
    if (sort === "price_desc") sortOption = { price: -1 };
    if (sort === "rating") sortOption = { rating: -1 };

    const products = await Product.find(query).sort(sortOption).limit(100);
    res.json({ success: true, count: products.length, data: products });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET single product
router.get("/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });
    res.json({ success: true, data: product });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST create product
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json({ success: true, data: product });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Seed demo products without deleting existing catalog records.
router.post("/seed/demo", async (req, res) => {
  try {
    const demos = [
      { name: "Nova X Smartphone", description: "Fast 5G performance, vivid display, and all-day battery.", price: 24999, originalPrice: 28999, image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600", category: "Mobiles & Accessories", stock: 18, rating: 4.7, featured: true, badge: "Bestseller" },
      { name: "Everyday Wireless Headphones", description: "Immersive sound and comfortable noise isolation.", price: 1999, originalPrice: 2999, image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600", category: "Electronics", stock: 25, rating: 4.5, featured: true, badge: "Deal of the day" },
      { name: "Minimal Smart Watch", description: "Fitness tracking and smart notifications in one.", price: 2499, originalPrice: 3499, image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600", category: "Electronics", stock: 15, rating: 4.3, featured: true },
      { name: "Cloudfoam Running Shoes", description: "Lightweight everyday comfort for walks and runs.", price: 1799, originalPrice: 2299, image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600", category: "Fashion", stock: 40, rating: 4.7, featured: true, badge: "Popular" },
      { name: "Canvas Weekender Backpack", description: "A durable carry-all made for work and travel.", price: 1299, image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600", category: "Fashion", stock: 20, rating: 4.2 },
      { name: "Sculpted Sunglasses", description: "UV-protected lenses with a timeless silhouette.", price: 899, originalPrice: 1199, image: "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=600", category: "Fashion", stock: 50, rating: 4.4 },
      { name: "Portable Bluetooth Speaker", description: "Room-filling sound in a compact, travel-ready design.", price: 1499, image: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600", category: "Electronics", stock: 30, rating: 4.6 },
      { name: "Ceramic Table Lamp", description: "Warm ambient lighting with a soft linen shade.", price: 1899, image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600", category: "Home & Kitchen", stock: 12, rating: 4.5, featured: true },
      { name: "Cotton Cushion Set", description: "Textured cotton covers to bring comfort to your space.", price: 799, image: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=600", category: "Home & Kitchen", stock: 35, rating: 4.2 },
      { name: "Daily Glow Skincare Set", description: "A gentle cleanser and hydrating daily moisturizer.", price: 1099, originalPrice: 1399, image: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=600", category: "Beauty & Personal Care", stock: 22, rating: 4.6, featured: true, badge: "Top rated" },
      { name: "Botanical Hand Wash Duo", description: "Refreshing plant-inspired hand wash for everyday care.", price: 449, image: "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=600", category: "Beauty & Personal Care", stock: 60, rating: 4.4 },
      { name: "Training Yoga Mat", description: "Cushioned, grippy support for yoga and home workouts.", price: 999, image: "https://images.unsplash.com/photo-1592432678016-e910b452f9a2?w=600", category: "Sports & Outdoors", stock: 19, rating: 4.5 },
      { name: "Insulated Steel Bottle", description: "Keep drinks cold or warm on your next adventure.", price: 699, image: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600", category: "Sports & Outdoors", stock: 45, rating: 4.3 },
      { name: "The Art of Slow Living", description: "A thoughtful hardcover for inspiration and quiet moments.", price: 599, image: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600", category: "Books & Stationery", stock: 28, rating: 4.8, featured: true },
      { name: "Linen Hardcover Notebook", description: "A lay-flat journal for notes, plans, and ideas.", price: 349, image: "https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=600", category: "Books & Stationery", stock: 70, rating: 4.4 },
      { name: "Harvest Pantry Essentials", description: "A curated selection of everyday grains and pantry staples.", price: 549, image: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=600", category: "Grocery & Daily Needs", stock: 32, rating: 4.6, featured: true },
      { name: "Organic Green Tea", description: "A smooth, fragrant tea for your everyday brew.", price: 299, image: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600", category: "Grocery & Daily Needs", stock: 55, rating: 4.5 },
    ];
    const products = await Promise.all(demos.map((demo) => Product.findOneAndUpdate(
      { name: demo.name, category: demo.category },
      { $set: demo },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    )));
    res.json({ success: true, message: "Demo products are ready!", count: products.length, data: products });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
