import express from "express";
import {
  getUser,
  loginUser,
  refreshAccessToken,
  registerUser,
} from "../controller/user.controller.js";
import { userRegisterZodSchema, userLoginZodSchema } from "../zodValidation/user.zod.js";
import { checkToken } from "../middleware/user.auth.js";
import { validate } from "../middleware/validate.js";
import { authRateLimit } from "../middleware/authRateLimit.js";

const userRoute = express.Router();

userRoute.post("/register", authRateLimit,validate(userRegisterZodSchema), registerUser);

userRoute.post("/login-user", authRateLimit, validate(userLoginZodSchema),loginUser);

userRoute.get("/", checkToken, getUser);

userRoute.post("/new-access-token", checkToken, refreshAccessToken)
export { userRoute };
