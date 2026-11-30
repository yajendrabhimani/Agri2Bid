// routes/admin.route.js
import express from "express";
import { checkToken } from "../middleware/user.auth.js";
import { checkRole } from "../middleware/checkRole.js";

import { getAdminDashboardStats } from "../controller/admin.controller.js";
import {
    getAllAuctions,
    getAuctionWithBids,
} from "../controller/admin.auction.controller.js";

const adminRoute = express.Router();

// Dashboard stats
adminRoute.get("/dashboard/stats", checkToken, checkRole("admin"), getAdminDashboardStats);

// All auctions (search, status filter, pagination)
adminRoute.get("/auctions", checkToken, checkRole("admin"), getAllAuctions);

// One auction + its complete bid history
adminRoute.get("/auctions/:auctionId", checkToken, checkRole("admin"), getAuctionWithBids);

export default adminRoute;
