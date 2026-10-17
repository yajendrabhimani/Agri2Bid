
import { User } from "../models/user.js";

export const checkRole = (...allowedRoles) => {
    return async (req, res, next) => {
        try {

            // get user from mongo and it's role
            const user = await User.findById(req.user.userId).select("role");

            //reject unAuth user
            if (!user || !allowedRoles.includes(user.role)) {
                return res.status(403).json({
                    success: false,
                    message: "You are not authorized to perform this action",
                });
            }

            next();
        } catch (error) {
            console.error("Role check error:", error);
            return res.status(500).json({
                success: false,
                message: "Failed to verify user role",
            });
        }
    };
};
