const User = require("../models/user-model.js");
const { validationResult } = require("express-validator");
const userService = require("../service/userService");

module.exports.registerUser = async (req, res) => {
  console.log("req received at server");
  console.log("req on server", req);

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, password, fullname } = req.body;

  if (!email || !password || !fullname) {
    return res.status(400).json({ message: "Please fill all the fields" });
  }

  const user = await User.find({ email });
  console.log("email in controller", email);

  if (user.length > 0) {
    // const resp =    res.status(400).json({messa̦ge: 'User already exists'})
    // console.log("res in db", resp.json.message)
    // return resp
    return res.status(400).json({ message: "User already exists" });
  }

  const hashedPassword = await User.hashPassword(password);

  const newUser = await userService.createUser({
    email,
    password: hashedPassword,
    firstName: fullname.firstName,
    lastName: fullname.lastName,
  });
  console.log("User registered", newUser);

  const token = newUser.generateAuthToken();
  console.log("res to client", res);

  res.status(201).json({ newUser, token });
};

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
  console.log("User", user);

  const isMatch = await user.comparePassword(password);
  console.log(isMatch);

  if (!isMatch) {
    return res.status(400).json({ message: "Invalid credentials" });
  }

  const token = user.generateAuthToken();

  //   res.cookie("token", token, { httpOnly: true }); // just trying this out

  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res
    .status(200)
    .json({ responseCode: 200, responseMessage: "Login successful", user: { id: user._id, email: user.email, role: user.role} });
};
