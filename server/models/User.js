
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    firebaseUid: {
  type: String,
  unique: true,
  sparse: true,
  },

    passwordHash: {
      type: String,
      required: false,
      select: false,
    },

    // Mobile number for SMS authentication
    mobileNumber: {
      type: String,
      trim: true,
      default: null,
    },

    // Indicates whether the mobile number is verified
    mobileVerified: {
      type: Boolean,
      default: false,
    },

    role: {
      type: String,
      enum: ["customer", "admin"],
      default: "customer",
    },
  },
  { timestamps: true }
);

// Avoid duplicate mobile numbers
userSchema.index(
  { mobileNumber: 1 },
  {
    unique: true,
    partialFilterExpression: {
      mobileNumber: { $type: "string" },
    },
  }
);

module.exports = mongoose.model("User", userSchema);
