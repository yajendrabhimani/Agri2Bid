import express from "express";
import {
  getUser,
  loginUser,
  refreshAccessToken,
  registerUser,
} from "../controller/user.controller.js";
import { checkToken } from "../middleware/user.auth.js";

const userRoute = express.Router();

userRoute.post("/register", registerUser);

userRoute.post("/login-user", loginUser);

userRoute.get("/", checkToken, getUser);

userRoute.post("/new-access-token", checkToken, refreshAccessToken)
export { userRoute };
