const express = require("express");
const { OAuth2Client } = require("google-auth-library");
const User = require("../models/User");
const { clearSession, createSession, requireAuth } = require("../middleware/auth");
const { getSecret, hashPassword, verifyPassword } = require("../utils/authCrypto");

const router = express.Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
});

router.post("/register", async (req, res) => {
  try {
    try {
      getSecret();
    } catch (error) {
      return res.status(503).json({ success: false, message: "Authentication is not configured. Set a JWT_SECRET of at least 32 characters." });
    }

    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({ success: false, message: "Name must be between 2 and 80 characters." });
    }
    if (!emailPattern.test(email) || email.length > 254) {
      return res.status(400).json({ success: false, message: "Enter a valid email address." });
    }
    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({ success: false, message: "Password must be between 8 and 128 characters." });
    }

    const existing = await User.findOne({ email }).select("_id");
    if (existing) {
      return res.status(409).json({ success: false, message: "An account with this email already exists." });
    }

    const passwordHash = await hashPassword(password);
    const user = await User.create({ name, email, passwordHash });
    createSession(res, user);
    return res.status(201).json({ success: true, data: { user: publicUser(user) } });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "An account with this email already exists." });
    }
    console.error("Registration failed:", error.message);
    return res.status(500).json({ success: false, message: "Could not create your account." });
  }
});

router.post("/login", async (req, res) => {
  try {
    try {
      getSecret();
    } catch (error) {
      return res.status(503).json({ success: false, message: "Authentication is not configured. Set a JWT_SECRET of at least 32 characters." });
    }

    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";
    if (!emailPattern.test(email) || !password) {
      return res.status(400).json({ success: false, message: "Enter a valid email and password." });
    }

    const user = await User.findOne({ email }).select("+passwordHash");
    const passwordMatches = user && user.passwordHash && await verifyPassword(password, user.passwordHash);
    if (!passwordMatches) {
      return res.status(401).json({ success: false, message: "Email or password is incorrect." });
    }

    createSession(res, user);
    return res.json({ success: true, data: { user: publicUser(user) } });
  } catch (error) {
    console.error("Sign-in failed:", error.message);
    return res.status(500).json({ success: false, message: "Could not sign in right now." });
  }
});

router.post("/google", async (req, res) => {

  // ADD THIS HERE
  console.log(
    "Backend Google ID loaded:",
    Boolean(process.env.GOOGLE_CLIENT_ID)
  );

  const clientId = process.env.GOOGLE_CLIENT_ID;

  if (!clientId) {
    return res.status(503).json({
      success: false,
      message: "Google sign-in is not configured."
    });
  }
  try {
    getSecret();
  } catch (error) {
    return res.status(503).json({
      success: false,
      message: "Authentication is not configured. Set a JWT_SECRET of at least 32 characters.",
    });
  }

  const credential = typeof req.body?.credential === "string" ? req.body.credential : "";
  if (!credential) {
    return res.status(400).json({ success: false, message: "Google sign-in credential is required." });
  }

  let profile;
  try {
    const ticket = await new OAuth2Client(clientId).verifyIdToken({
      idToken: credential,
      audience: clientId,
    });
    profile = ticket.getPayload();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Google sign-in could not be verified. Please try again." });
  }
  if (!profile || !profile.email || profile.email_verified !== true) {
    return res.status(401).json({ success: false, message: "Google could not verify your email address." });
  }

  const email = profile.email.trim().toLowerCase();
  if (!emailPattern.test(email) || email.length > 254) {
    return res.status(401).json({ success: false, message: "Google returned an invalid email address." });
  }
  const name = (profile.name || email.split("@")[0]).trim().slice(0, 80) || "Google user";
  try {
    const user = await User.findOneAndUpdate(
      { email },
      { $setOnInsert: { name, email } },
      { new: true, upsert: true, runValidators: true }
    );

    createSession(res, user);
    return res.json({ success: true, data: { user: publicUser(user) } });
  } catch (error) {
    console.error("Google sign-in failed:", error.message);
    return res.status(500).json({ success: false, message: "Could not sign in with Google right now." });
  }
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ success: true, data: { user: publicUser(req.user) } });
});

router.post("/logout", (req, res) => {
  clearSession(res);
  res.json({ success: true, message: "You have been signed out." });
});

module.exports = router;
