// middleware/authRateLimit.js      ->   npm i express-rate-limit
import rateLimit from "express-rate-limit";

// at most 10 login/register attempts per IP every 15 minutes
export const authRateLimit = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many attempts. Please try again in 1 minutes.",
    },
});