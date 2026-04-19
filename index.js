const express = require("express");
const app = express();
const cookieParser = require("cookie-parser");
app.use(express.json());
app.use(cookieParser());
const cors = require("cors");
const port = process.env.PORT || 8000;
const dotenv = require("dotenv");
dotenv.config();
const connectDB = require("./db/db.js");
const User = require("./models/user-model.js");
const userRoutes = require("./routes/user.routes.js");

connectDB();

// app.post('/api/register', async (req, res) => {
//     console.log("req.body", req.body);

//     const requestData = req.body;
//     const {email, password, fullname} = requestData;
//     console.log("requestData", requestData);

//     if (!email || !password || !fullname) {
//         return res.status(400).json({message: 'Please fill all the fields'});
//     }

//     if(!email.includes('@')) {
//         return res.status(400).json({message: 'Please enter a valid email'});
//     }

//     if(email) {
//         const existingUser = await User.findOne({email});
//         if(existingUser) {
//             return res.status(400).json({message: 'User already exists'});
//         }
//     }

//     const user = User.create({
//         email,
//         fullname: {
//             firstName: fullname.firstName,
//             lastName: fullname.lastName
//         },
//         password
//     })
//     return res.status(201).json({message: 'User created successfully', user});
// })

app.get("/", async (req, res) => {
  console.log("request recieved");
  return res.status(200).json({ message: "Hey there!" });
});

app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  })
);
app.use("/api", userRoutes);

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
