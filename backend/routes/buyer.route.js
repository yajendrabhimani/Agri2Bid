
import express from "express";
import { checkToken } from "../middleware/user.auth.js";
import { getBuyerDashboardStats, getBuyerAuctionDetails, getBuyerBiddingHistory } from "../controller/buyer.controller.js";
import { checkRole } from "../middleware/checkRole.js";


const buyerRoute = express.Router();

buyerRoute.get(
    "/dashboard/stats",
    checkToken,
    checkRole("buyer"),
    getBuyerDashboardStats
);


buyerRoute.get(
    "/auction-details",
    checkToken,
    checkRole("buyer"),
    getBuyerAuctionDetails
);

buyerRoute.get(
    "/bidding-history",
    checkToken,
    getBuyerBiddingHistory
);


export { buyerRoute };
