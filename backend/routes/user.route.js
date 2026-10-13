import express from "express";
import {
  accessRefreshToken,
  getUser,
  loginUser,
  registerUser,
} from "../controller/user.controller.js";
import { checkToken } from "../middleware/user.auth.js";

const userRoute = express.Router();

userRoute.post("/register", registerUser);

userRoute.post("/login-user", loginUser);

userRoute.get("/", checkToken, getUser);

userRoute.post("/access-refresh-token", checkToken, accessRefreshToken);

export { userRoute };
