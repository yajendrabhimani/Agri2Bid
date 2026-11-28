
import express from "express";
import { checkToken } from "../middleware/user.auth.js";
import { checkRole } from "../middleware/checkRole.js";

import {
    getAdminDashboardStats,
} from "../controller/admin.controller.js";

const adminRoute = express.Router();

// Admin Dashboard Stats
adminRoute.get(
    "/dashboard/stats",
    checkToken,
    checkRole("admin"),
    getAdminDashboardStats
);

export default adminRoute;
