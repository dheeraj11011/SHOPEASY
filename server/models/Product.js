const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String, default: "" },
    price: { type: Number, required: true },
    image: { type: String, default: "" },
    category: { type: String, default: "General" },
    stock: { type: Number, default: 10 },
    rating: { type: Number, default: 4.0 },
    originalPrice: { type: Number, default: null },
    featured: { type: Boolean, default: false },
    badge: { type: String, default: "" },
    brand: { type: String, default: "" },
    source: { type: String, default: "manual" },
    externalId: { type: String, default: "", index: true },
    productUrl: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Product", productSchema);
