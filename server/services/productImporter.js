
const Product = require("../models/Product");

const API_URL = "https://dummyjson.com/products";
const PAGE_SIZE = 100;

function mapCategory(category = "") {
  const value = category.toLowerCase();

  const categories = {
    "smartphones": "Mobiles & Accessories",
    "mobile-accessories": "Mobiles & Accessories",
    "laptops": "Electronics",
    "tablets": "Electronics",

    "motorcycle": "Vehicles & Accessories",
    "vehicle": "Vehicles & Accessories",

    "mens-shirts": "Fashion",
    "mens-shoes": "Fashion",
    "mens-watches": "Fashion",
    "tops": "Fashion",
    "womens-bags": "Fashion",
    "womens-dresses": "Fashion",
    "womens-jewellery": "Fashion",
    "womens-shoes": "Fashion",
    "womens-watches": "Fashion",
    "sunglasses": "Fashion",

    "furniture": "Home & Kitchen",
    "home-decoration": "Home & Kitchen",
    "kitchen-accessories": "Home & Kitchen",

    "beauty": "Beauty & Personal Care",
    "fragrances": "Beauty & Personal Care",
    "skin-care": "Beauty & Personal Care",

    "sports-accessories": "Sports & Outdoors",
    "groceries": "Grocery & Daily Needs"
  };

  return categories[value] || "Other Products";
}

async function syncDummyJSONProducts() {
  let skip = 0;
  let total = Infinity;
  let imported = 0;

  while (skip < total) {
    const response = await fetch(
      `${API_URL}?limit=${PAGE_SIZE}&skip=${skip}`
    );

    if (!response.ok) {
      throw new Error(
        `DummyJSON returned HTTP ${response.status}`
      );
    }

    const payload = await response.json();
    const products = payload.products || [];

    total = Number(payload.total || 0);

    if (!products.length) break;

    const operations = products.map((item) => {
      const productImage =
        item.images?.find(
          (url) => typeof url === "string" && url.trim() !== ""
        ) ||
        item.thumbnail ||
        "";

      return {
        updateOne: {
          filter: {
            source: "dummyjson",
            externalId: String(item.id)
          },

          update: {
            $set: {
              name: item.title,
              description: item.description || "",

              price: Math.round(
                Number(item.price || 0) * 83
              ),

              // Keep the original DummyJSON product photograph.
              image: productImage,

              category: mapCategory(item.category),

              stock: Number(item.stock ?? 0),
              rating: Number(item.rating || 0),

              originalPrice: item.discountPercentage
                ? Math.round(
                    Number(item.price || 0) *
                    (1 + Number(item.discountPercentage) / 100) *
                    83
                  )
                : null,

              featured: false,

              badge:
                item.availabilityStatus === "Low Stock"
                  ? "Low stock"
                  : "",

              brand: item.brand || "",

              source: "dummyjson",
              externalId: String(item.id),

              productUrl: `https://dummyjson.com/products/${item.id}`
            }
          },

          upsert: true
        }
      };
    });

    const result = await Product.bulkWrite(
      operations,
      { ordered: false }
    );

    imported +=
      result.upsertedCount + result.modifiedCount;

    skip += products.length;
  }

  console.log(
    `Product catalogue synced: ${total} DummyJSON products checked.`
  );

  return { imported, total };
}

module.exports = { syncDummyJSONProducts };
