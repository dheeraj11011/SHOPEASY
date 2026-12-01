const User = require("../models/User");
const { getSecret, signSession, verifySession } = require("../utils/authCrypto");

const COOKIE_NAME = "shopeasy_session";
const SESSION_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: SESSION_MAX_AGE,
});

const createSession = (res, user) => {
  const token = signSession(user._id);
  res.cookie(COOKIE_NAME, token, cookieOptions());
};

const clearSession = (res) => {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
};

const requireAuth = async (req, res, next) => {
  try {
    getSecret();
  } catch (error) {
    return res.status(503).json({
      success: false,
      message: "Authentication is not configured. Set a JWT_SECRET of at least 32 characters.",
    });
  }

  const cookie = (req.headers.cookie || "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE_NAME}=`));
  const token = cookie ? cookie.slice(COOKIE_NAME.length + 1) : "";
  if (!token) {
    return res.status(401).json({ success: false, message: "Please sign in to continue." });
  }

  try {
    const payload = verifySession(token);
    if (!payload) {
      clearSession(res);
      return res.status(401).json({ success: false, message: "Your session has expired. Please sign in again." });
    }
  const user = await User.findById(payload.sub).select(
  "_id name email role mobileNumber mobileVerified"
);
    if (!user) {
      clearSession(res);
      return res.status(401).json({ success: false, message: "Your session has expired. Please sign in again." });
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
};

const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ success: false, message: "Administrator access is required." });
  }
  return next();
};

module.exports = {
  COOKIE_NAME,
  clearSession,
  createSession,
  requireAdmin,
  requireAuth,
};
