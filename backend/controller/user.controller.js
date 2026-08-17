import express from "express";
import { User } from "../models/user.js";
import { userLoginZodSchema } from "../zodValidation/user.zod.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { success } from "zod";

// import { success } from 'zod'

export const registerUser = async (req, res) => {
  //getting users data from ,postman body
  const { name, email, password } = req.body;
  console.log("details of users are: ", req.body);

  try {
    // let user = await User.findOne({ email });

    // if (user) {
    //   return res.status(400).json({
    //     success: false,
    //     message: "User already exists"
    //   })
    // };
    console.log("try is running");
    const salt = 10;
    const hashedPassword = await bcrypt.hash(password, salt);

    console.log("bycrioted");

    //creating user in database(mongodb)
    const user = await User.create({ name, email, password: hashedPassword });
    console.log("user created!!");

    return res.status(201).json({
      success: true,
      user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Registration error",
    });
  }
};
export const loginUser = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email: email });

    if (!user) return res.status(400).json({ message: "Invalid credentials" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(400).json({ message: "Invalid credentials" });
    // header ,payload ,time
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });

    return res.status(201).json({ token });
  } catch (error) {
    res.status(500).json({ message: "Login error" });
  }
};

export const getUser = async (req, res) => {
  const users = await User.find();
  return res.status(201).json({
    success: true,
    users,
  });
};
