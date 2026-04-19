const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const dotenv = require("dotenv");
dotenv.config();

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
    minlength: 6,
  },
  fullname: {
    firstName: {
      type: String,
      required: true,
    },
    lastName: {
      type: String,
      required: true,
    },
  },
  role: {
    type: String,
    default: "user",
  },
});

// Short-lived access token (15 minutes)
userSchema.methods.generateAccessToken = function () {
  return jwt.sign(
    { _id: this._id, role: this.role, email: this.email },
    process.env.JWT_SECRET,
    { expiresIn: "15m" }
  );
};

// Long-lived refresh token (7 days)
userSchema.methods.generateRefreshToken = function () {
  return jwt.sign(
    { _id: this._id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: "7d" }
  );
};

userSchema.methods.comparePassword = async function (plainPassword) {
  console.log("plainPassword");
  return await bcrypt.compare(plainPassword, this.password);
};

userSchema.statics.hashPassword = async function (password) {
  if(password )
  console.log("password", password);
  return await bcrypt.hash(password, 10);
};

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  try {
    this.password = await this.constructor.hashPassword(this.password);
    next();
  } catch (err) {
    next(err);
  }
});

// Optional: virtual fullName: check this later
userSchema.virtual('fullName').get(function() {
  return `${this.fullname.firstName} ${this.fullname.lastName}`;
});

const User = mongoose.model("User", userSchema);
console.log("User", User);

module.exports = User;
