const User = require("../models/user-model");

module.exports.createUser = async ({
  email,
  password,
  firstName,
  lastName,
}) => {
  console.log(
    "req received at server",
    email,
  );
  console.log("password2", password);

  if (!email || !password || !firstName) {
    throw new Error("Please fill all the fields");
  }

  const user = await User.create({
    email,
    password,
    fullname: {
      firstName,
      lastName,
    },
  });
  return user;
};
