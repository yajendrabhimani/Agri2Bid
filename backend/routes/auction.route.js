
import express from "express";
import { checkToken } from "../middleware/user.auth.js";
import { upload } from "../middleware/upload.js";
import { createAuction } from "../controller/auction.controller.js";

const auctionRoute = express.Router();

auctionRoute.post(
  "/create",
  checkToken,
  upload.array("photos", 5),
  createAuction
);

export { auctionRoute };
