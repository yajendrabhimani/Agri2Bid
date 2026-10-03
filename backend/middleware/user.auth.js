import jwt from "jsonwebtoken";
import { json } from "zod";

export const checkToken = (req, res, next) => {
  try {
    // getting token
    console.log("token in check token is: ", req.headers.authorization);
    const token = req.headers.authorization;

    if (!token) {
      return res.status(404).json({
        success: false,
        error: "unauthorized",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log(decoded);

    req.user = decoded;

    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message,
      stack: error.stack,
    });
  }
};
