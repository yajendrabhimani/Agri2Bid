
import express from "express";
import { checkToken } from "../middleware/user.auth.js";
import { upload } from "../middleware/upload.js";

import { checkRole } from "../middleware/checkRole.js";
import {
  createAuction,
  getRunningAuctions,
  placeBid,
  searchAuctions,
  getFarmerDashboard,
  getBuyerDashboard,
} from "../controller/auction.controller.js";


const auctionRoute = express.Router();

// Create a new auction
auctionRoute.post(
  "/create",
  checkToken,
  checkRole("farmer"),
  upload.array("photos", 5),
  createAuction
);

// Get all running auctions
auctionRoute.get("/running", getRunningAuctions);

// search auctons

auctionRoute.get("/search", checkToken, searchAuctions);


// Place a bid on a perticular auction and also check the buyers tocken
auctionRoute.post(
  "/:auctionId/bid",
  checkToken,
  checkRole("buyer"),
  placeBid
);


//farmer dashboard

auctionRoute.get(
  "/farmer/dashboard",
  checkToken,
  checkRole("farmer"),
  getFarmerDashboard
);

//buyers dashboard
auctionRoute.get(
  "/buyer/dashboard",
  checkToken,
  checkRole("buyer"),
  getBuyerDashboard
);


export { auctionRoute };
