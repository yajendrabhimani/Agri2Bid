import express from "express";
import {
  getUser,
  loginUser,
  registerUser,
} from "../controller/user.controller.js";
import { checkToken } from "../middleware/user.auth.js";

const userRoute = express.Router();

userRoute.post("/register", registerUser);

userRoute.post("/login-user", loginUser);

userRoute.get("/", checkToken, getUser);

export { userRoute };
