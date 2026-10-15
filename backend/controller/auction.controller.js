
import { success } from "zod";
import { Auction } from "../models/auction.js";
import { createAuctionSchema } from "../zodValidation/auction.zod.js";

export const createAuction = async (req, res) => {
  try {



    // 1. Validate crop details


    const result = createAuctionSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid crop details",
        errors: result.error.issues,
      });
    }


    // 2. Check uploaded photos


    if (!req.files || req.files.length < 3) {
      return res.status(400).json({
        success: false,
        message: "Please upload at least 3 photos",
      });
    }


    // 3. Get the logged-in farmer's ID



    const farmerId = req.user.userId;
    console.log("Farmer ID:", farmerId);

    // 4. Get photo paths

    const photos = req.files.map(
      (file) => `/uploads/${file.filename}`
    );


    // 5. Save the auction in MongoDB


    const auction = await Auction.create({
      ...result.data,
      farmer: farmerId,
      photos,
    });





    return res.status(201).json({
      success: true,
      message: "Crop listing created successfully",
      auction,
    });


  } catch (error) {
    console.error("Create auction error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create crop listing",
    });
  }
};



export const getRunningAuctions = async (req, res) => {
  try {

    //get a current time
    const currentTime = new Date();

    // get data of running auctioin 
    const auctions = await Auction.find({
      status: "active",
      auctionEndTime: { $gt: currentTime },
    })

      //get farmer info
      .populate("farmer", "name")

      // sorting auction according to end time
      .sort({ auctionEndTime: 1 });

    return res.status(200).json({
      success: true,
      count: auctions.length,
      auctions,
    });
  } catch (error) {
    console.error("Get running auctions error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch running auctions",
    });
  }
};
