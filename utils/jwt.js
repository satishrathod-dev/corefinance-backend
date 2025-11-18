const jwt = require("jsonwebtoken");

const generateAuthToken = () => {
  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "24hr" }
  );
};

module.exports = { generateToken };
