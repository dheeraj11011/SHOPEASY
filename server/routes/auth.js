
const express = require("express");
const admin = require("../config/firebaseAdmin");
const User = require("../models/User");

const {
  clearSession,
  createSession,
  requireAuth,
} = require("../middleware/auth");

const { getSecret } = require("../utils/authCrypto");

const router = express.Router();

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
});

// ==========================================
// EMAIL/PASSWORD REGISTRATION
// Firebase handles registration and TOTP MFA.
// ==========================================
router.post("/register", (req, res) => {
  return res.status(403).json({
    success: false,
    message:
      "Registration is handled by Firebase. Please use the ShopEasy client.",
  });
});

// ==========================================
// EMAIL/PASSWORD LOGIN
// Firebase handles sign-in and TOTP MFA.
// ==========================================
router.post("/login", (req, res) => {
  return res.status(403).json({
    success: false,
    message:
      "Sign-in is handled by Firebase. Please use the ShopEasy client.",
  });
});

// ==========================================
// FIREBASE LOGIN WITH TOTP MFA
// ==========================================
router.post("/google", async (req, res) => {
  if (!admin.isConfigured()) {
    return res.status(503).json({
      success: false,
      message: "Firebase Admin is not configured. Add Firebase service-account credentials to the server environment.",
    });
  }

  try {
    getSecret();

    const idToken =
      typeof req.body?.idToken === "string"
        ? req.body.idToken
        : "";

    if (!idToken) {
      return res.status(400).json({
        success: false,
        message: "Firebase ID token is required.",
      });
    }

    // Verify Firebase ID token on the backend
    const decodedToken = await admin.auth().verifyIdToken(idToken);

    if (!decodedToken.email || decodedToken.email_verified !== true) {
      return res.status(401).json({
        success: false,
        message: "Email verification failed.",
      });
    }

    // Require successful authenticator-app MFA
    if (decodedToken.firebase?.sign_in_second_factor !== "totp") {
      return res.status(403).json({
        success: false,
        message: "Authenticator app verification is required to sign in.",
      });
    }
    const email =
      typeof decodedToken.email === "string"
        ? decodedToken.email.trim().toLowerCase()
        : "";
    const firebaseUid = decodedToken.uid;

    if (!email || !emailPattern.test(email) || email.length > 254) {
      return res.status(401).json({
        success: false,
        message: "Invalid email address.",
      });
    }

    const name =
      (decodedToken.name || email.split("@")[0])
        .trim()
        .slice(0, 80) || "Google user";

    let user = await User.findOne({ email });

    // Prevent linking to a different Firebase account
    if (user && user.firebaseUid && user.firebaseUid !== firebaseUid) {
      return res.status(409).json({
        success: false,
        message: "This account is linked to a different Firebase user.",
      });
    }

    if (!user) {
      user = await User.create({
        name,
        email,
        firebaseUid,
      });
    } else {
      user.firebaseUid = firebaseUid;
      await user.save();
    }

    // Create session only after TOTP MFA verification
    createSession(res, user);

    return res.json({
      success: true,
      data: {
        user: publicUser(user),
      },
    });
  } catch (error) {
    console.error("Firebase authentication failed:", error.message);

    return res.status(401).json({
      success: false,
      message: "Firebase sign-in or authenticator verification failed. Please try again.",
    });
  }
});

// ==========================================
// GET CURRENT LOGGED-IN USER
// ==========================================
router.get("/me", requireAuth, (req, res) => {
  res.json({
    success: true,
    data: {
      user: publicUser(req.user),
    },
  });
});

// ==========================================
// LOGOUT
// ==========================================
router.post("/logout", (req, res) => {
  clearSession(res);

  res.json({
    success: true,
    message: "You have been signed out.",
  });
});

module.exports = router;
