const User = require("../model/authModel");
// console.log(User)
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const Signup = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).send({ message: "please fill all fields" });
    }

    const existUser = await User.findOne({ email });

    if (existUser) {
      return res.status(400).send({ message: "user already exist" });
    }

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashed,
      role,
    });

    res.status(201).send({
      message: "user created successfully",
      user: {
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    res.status(500).send({
      message: "signup failed",
      err: err.message,
    });
  }
};

const Login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).send({
        message: "please fill all fields",
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).send({
        message: "user not found",
      });
    }

    const matchPass = await bcrypt.compare(
      password,
      user.password
    );

    if (!matchPass) {
      return res.status(401).send({
        message: "invalid credentials",
      });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.status(200).send({
      message: "login successful",
      token,
    });

  } catch (err) {
    res.status(500).send({
      message: "login failed",
      err: err.message,
    });
  }
};

const Logout = async (req, res) => {
  res.cookie("token", "");
  res.send({ message: "logout successfully" });
};

module.exports = { Signup, Login, Logout };
