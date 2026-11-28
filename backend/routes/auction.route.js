
import express from "express";
import { checkToken } from "../middleware/user.auth.js";
import { upload } from "../middleware/upload.js";

import { checkRole } from "../middleware/checkRole.js";
import {
  createAuction,
  getRunningAuctions,
  placeBid,
  searchAuctions,
  getFarmerDashboardStats,
  getFarmerAuctionDetails,
  getViewAuction,
  updateAuction,
  deleteAuction,
  getAuctionById,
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

auctionRoute.get("/:auctionId", checkToken, checkRole("buyer", "farmer"), getAuctionById)

//farmer dashboard........................

//1..states

auctionRoute.get(
  "/farmer/dashboard/stats",
  checkToken,
  checkRole("farmer"),
  getFarmerDashboardStats
);


//2..my auctions
auctionRoute.get(
  "/farmer/dashboard/auction-details",
  checkToken,
  checkRole("farmer"),
  getFarmerAuctionDetails
);

// 3.. view api


auctionRoute.get(
  "/farmer/view/:auctionId",
  checkToken,
  checkRole("farmer"),
  getViewAuction
);


//  4... Edit
auctionRoute.put(
  "/farmer/edit/:auctionId",
  checkToken,
  checkRole("farmer"),
  updateAuction
);

// 5.. delete
auctionRoute.delete(
  "/farmer/delete/:auctionId",
  checkToken,
  checkRole("farmer"),
  deleteAuction
);





export { auctionRoute };
