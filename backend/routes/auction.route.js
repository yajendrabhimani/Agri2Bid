
import express from "express";
import { checkToken } from "../middleware/user.auth.js";
import { upload } from "../middleware/upload.js";
import {
  createAuction,
  getRunningAuctions,
  placeBid,
} from "../controller/auction.controller.js";
import { checkRole } from "../middleware/checkRole.js";
import { searchAuctions } from "../controller/auction.controller.js";

const auctionRoute = express.Router();

// Create a new auction
auctionRoute.post(
  "/create",
  checkToken,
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


export { auctionRoute };
