import express from "express";
import { User } from "../models/user.js";
import { userLoginZodSchema } from "../zodValidation/user.zod.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { jwtToken } from "../services/jwt.token.js";
// import { jwtToken } from "../services/jwt.token.js";

// import { success } from 'zod'

export const registerUser = async (req, res) => {
  //getting users data from ,postman body
  const { name, email, password, role } = req.body;
  console.log("details of users are: ", req.body);

  try {
    const checkUser = await User.findOne({ email });

    if (checkUser) {
      return res.status(400).json({
        success: false,
        message: "User already exists"
      })
    };

    console.log("try is running");
    const salt = 10;
    const hashedPassword = await bcrypt.hash(password, salt);

    console.log("bycrioted");

    //creating user in database(mongodb)
    const user = await User.create({ name, email, password: hashedPassword, role })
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
    // const { role } = req.body;

    // if (user.role !== role) {
    //   return res.status(403).json({
    //     success: false,
    //     message: "Selected role does not match your account",
    //   });
    // } 

    if (!user) {
      return res.status(400).json({ message: "Invalid credentials running", error: error.message });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({
        message: "Invalid credentials",
      });
    }


    const accessToken = jwtToken(
      user._id,
      process.env.JWT_ACCESS_SECRET,
      Number(process.env.JWT_ACCESS_TOKEN_TIME),
    );

    const refreshToken = jwtToken(
      user._id,
      process.env.JWT_REFRESH_SECRET,
      Number(process.env.JWT_REFRESH_TOKEN_TIME),
    );

    // return res.status(201).json({
    //   accessToken,
    //   refreshToken
    // });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Login error",
      error: error.message,
      stack: error.stack
    });
  }
};

export const getUser = async (req, res) => {
  const users = await User.find();

  return res.status(201).json({
    success: true,
    users,
  });
};

export const refreshAccessToken = async (req, res) => {

  try {
    // gettting the refresh token
    const { refreshToken } = req.body

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        error: "token not present"
      })
    }

    // verifying refreshToken
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET)
    console.log("refreshToken verification: ", decoded.userId)

    const newAccessToken = jwtToken(decoded.userId, process.env.JWT_ACCESS_SECRET, Number(process.env.JWT_ACCESS_TOKEN_TIME))

    return res.status(200).json({
      success: true,
      newAccessToken
    })
  }
  catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message,
      stack: error.stack
    })
  }

}
