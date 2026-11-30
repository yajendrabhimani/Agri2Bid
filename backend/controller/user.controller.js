// controller/user.controller.js
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { User } from "../models/user.js";
import { jwtToken } from "../services/jwt.token.js";
import { createError } from "../utils/error.js";
// import { emailDomainCanReceiveMail } from "../../frontend/src/utils/emailDomain.js";
import { emailDomainCanReceiveMail } from "../utils/emailDomain.js";

const SALT_ROUNDS = 12;

// compared against when the email is unknown, so "no such user" and "wrong password"
// take the same time (stops attackers from discovering which emails are registered)
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

const publicUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
});

const emailTaken = (res) => {
    const message = "An account with this email already exists. Try logging in.";
    return res.status(409).json({ success: false, message, errors: { email: message } });
};

/* ---------------------------- REGISTER ---------------------------- */
// req.body is already validated + cleaned by validate(userRegisterZodSchema)
export const registerUser = async (req, res) => {
    const { name, email, password, role } = req.body;

    // the domain must actually be able to receive mail (rejects made-up domains)
    if (!(await emailDomainCanReceiveMail(email))) {
        const message = "We couldn't find a mail server for that email domain. Please check the spelling.";
        return res.status(400).json({ success: false, message, errors: { email: message } });
    }

    if (await User.exists({ email })) return emailTaken(res);

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    try {
        const user = await User.create({ name, email, password: hashedPassword, role });

        return res.status(201).json({
            success: true,
            message: "Account created successfully",
            user: publicUser(user), // never send the password hash back
        });
    } catch (error) {
        // two people registering the same email at the same moment
        if (error.code === 11000) return emailTaken(res);
        throw error;
    }
};

/* ------------------------------ LOGIN ------------------------------ */
export const loginUser = async (req, res) => {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    const isMatch = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

    // one message for both cases: don't reveal whether the email exists
    if (!user || !isMatch) {
        throw createError(401, "Invalid email or password.");
    }

    const accessToken = jwtToken(
        user._id,
        process.env.JWT_ACCESS_SECRET,
        process.env.JWT_ACCESS_TOKEN_TIME
    );

    const refreshToken = jwtToken(
        user._id,
        process.env.JWT_REFRESH_SECRET,
        process.env.JWT_REFRESH_TOKEN_TIME
    );

    return res.status(200).json({
        success: true,
        message: "Login successful",
        accessToken,
        refreshToken,
        user: publicUser(user),
    });
};

/* ------------------------------ OTHERS ------------------------------ */
// ⚠️ protect this route with checkToken + checkRole("admin")
export const getUser = async (req, res) => {
    const users = await User.find().select("-password");

    return res.status(200).json({ success: true, users });
};

export const refreshAccessToken = async (req, res) => {
    try {
        const { refreshToken } = req.body;

        if (!refreshToken) {
            throw createError(400, "Refresh token is required");
        }

        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

        const newAccessToken = jwtToken(
            decoded.userId,
            process.env.JWT_ACCESS_SECRET,
            Number(process.env.JWT_ACCESS_TOKEN_TIME)
        );

        return res.status(200).json({ success: true, newAccessToken });
    } catch (error) {
        if (
            error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError" ||
            error.name === "NotBeforeError"
        ) {
            throw createError(401, "Refresh token is invalid or expired");
        }

        throw error;
    }
};