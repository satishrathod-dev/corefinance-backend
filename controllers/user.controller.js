const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const User = require("../models/user-model.js");
const RefreshToken = require("../models/refresh-token.model.js");
const { validationResult } = require("express-validator");
const userService = require("../service/userService");

const REFRESH_TOKEN_EXPIRY_DAYS = 7;

// Helper: hash a token before storing in DB (never store raw refresh tokens)
function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

// Helper: set refresh token as httpOnly cookie + store hash in DB
async function issueRefreshToken(res, user) {
  const refreshToken = user.generateRefreshToken();

  await RefreshToken.create({
    tokenHash: hashToken(refreshToken),
    userId: user._id,
    expiresAt: new Date(
      Date.now() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000
    ),
  });

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/auth",
    maxAge: REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
  });

  return refreshToken;
}

// ─── REGISTER ────────────────────────────────────────────────
module.exports.registerUser = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, password, fullname } = req.body;

  if (!email || !password || !fullname) {
    return res.status(400).json({ message: "Please fill all the fields" });
  }

  const existing = await User.find({ email });
  if (existing.length > 0) {
    return res.status(400).json({ message: "User already exists" });
  }

  const newUser = await userService.createUser({
    email,
    password,
    firstName: fullname.firstName,
    lastName: fullname.lastName,
  });

  const accessToken = newUser.generateAccessToken();
  await issueRefreshToken(res, newUser);

  res.status(201).json({
    responseCode: 201,
    responseMessage: "Registration successful",
    accessToken,
    user: {
      id: newUser._id,
      email: newUser.email,
      role: newUser.role,
      fullname: newUser.fullname,
    },
  });
};

// ─── LOGIN ───────────────────────────────────────────────────
module.exports.loginUser = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    return res.status(400).json({ message: "User does not exist" });
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return res.status(400).json({ message: "Invalid credentials" });
  }

  const accessToken = user.generateAccessToken();
  await issueRefreshToken(res, user);

  res.status(200).json({
    responseCode: 200,
    responseMessage: "Login successful",
    accessToken,
    user: {
      id: user._id,
      email: user.email,
      role: user.role,
      fullname: user.fullname,
    },
  });
};

// ─── REFRESH ─────────────────────────────────────────────────
// Token rotation: old refresh token is deleted, new pair is issued.
// If a deleted token is reused, all tokens for the user are invalidated (theft detection).
module.exports.refreshToken = async (req, res) => {
  const token = req.cookies.refreshToken;
  if (!token) {
    return res.status(401).json({ message: "No refresh token provided" });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  } catch (err) {
    // Clear invalid cookie
    res.clearCookie("refreshToken", { path: "/api/auth" });
    return res.status(401).json({ message: "Invalid or expired refresh token" });
  }

  const tokenHash = hashToken(token);
  const stored = await RefreshToken.findOne({ tokenHash });

  if (!stored) {
    // REUSE DETECTED — token was already rotated, possible theft
    // Invalidate ALL refresh tokens for this user
    await RefreshToken.deleteMany({ userId: payload._id });
    res.clearCookie("refreshToken", { path: "/api/auth" });
    return res.status(401).json({
      message: "Refresh token reuse detected. All sessions revoked. Please log in again.",
      code: "TOKEN_REUSE",
    });
  }

  // Delete the old refresh token (rotation)
  await RefreshToken.deleteOne({ tokenHash });

  const user = await User.findById(payload._id);
  if (!user) {
    return res.status(401).json({ message: "User not found" });
  }

  // Issue new token pair
  const newAccessToken = user.generateAccessToken();
  await issueRefreshToken(res, user);

  res.status(200).json({
    responseCode: 200,
    accessToken: newAccessToken,
  });
};

// ─── LOGOUT ──────────────────────────────────────────────────
module.exports.logoutUser = async (req, res) => {
  const token = req.cookies.refreshToken;

  if (token) {
    // Delete this specific refresh token from DB
    const tokenHash = hashToken(token);
    await RefreshToken.deleteOne({ tokenHash });
  }

  res.clearCookie("refreshToken", { path: "/api/auth" });
  res.status(200).json({ responseCode: 200, responseMessage: "Logged out successfully" });
};

// ─── GET CURRENT USER (protected) ───────────────────────────
module.exports.getMe = async (req, res) => {
  const user = await User.findById(req.user._id).select("-password");
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  res.status(200).json({
    responseCode: 200,
    user: {
      id: user._id,
      email: user.email,
      role: user.role,
      fullname: user.fullname,
    },
  });
};
