
import { success } from "zod";
import { Auction } from "../models/auction.js";
import { Bid } from "../models/bid.js";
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



// export const getRunningAuctions = async (req, res) => {
//   try {

//     //get a current time
//     const currentTime = new Date();

//     // get data of running auctioin 
//     const auctions = await Auction.find({
//       status: "active",
//       auctionEndTime: { $gt: currentTime },
//     })

//       //get farmer info
//       .populate("farmer", "name")

//       // sorting auction according to end time
//       .sort({ auctionEndTime: 1 });

//     return res.status(200).json({
//       success: true,
//       count: auctions.length,
//       auctions,
//     });
//   } catch (error) {
//     console.error("Get running auctions error:", error);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch running auctions",
//     });
//   }
// };



export const getRunningAuctions = async (req, res) => {
  try {
    const currentTime = new Date();

    const auctions = await Auction.find({ status: "active", auctionEndTime: { $gt: currentTime }, }).populate("farmer", "name").sort({ auctionEndTime: 1 });

    const auctionsWithHighestBid = await Promise.all(
      auctions.map(async (auction) => {

        const highestBid = await Bid.findOne({ auction: auction._id, }).sort({ amount: -1 }).select("amount");

        return {
          ...auction.toObject(),
          highestBid: highestBid ? highestBid.amount : null,
        };

      })
    );

    return res.status(200).json({
      success: true,
      count: auctionsWithHighestBid.length,
      auctions: auctionsWithHighestBid,
    });
  }
  catch (error) {
    console.error("Get running auctions error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch running auctions",
    });
  }
};




export const placeBid = async (req, res) => {
  try {


    //get auction id bid amount and auth user id
    const { auctionId } = req.params;
    const amount = Number(req.body.amount);
    const buyerId = req.user.userId;



    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid bid amount",
      });
    }

    // Find the auction
    const auction = await Auction.findById(auctionId);

    if (!auction) {
      return res.status(404).json({
        success: false,
        message: "Auction not found",
      });
    }

    // Check whether the auction is still running
    if (
      auction.status !== "active" ||
      new Date(auction.auctionEndTime) <= new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: "This auction is no longer running",
      });
    }

    // Find the highest existing bid
    const highestBid = await Bid.findOne({
      auction: auctionId,
    }).sort({ amount: -1 });


    // calculate new bid amount if bid exist 
    const minimumBid = highestBid
      ? highestBid.amount
      : auction.startingPrice;


    // check new amount is gt or not
    if (amount <= minimumBid) {
      return res.status(400).json({
        success: false,
        message: `Your bid must be greater than ${minimumBid}`,
      });
    }

    // Save the new bid
    const bid = await Bid.create({
      auction: auctionId,
      buyer: buyerId,
      amount,
    });

    return res.status(201).json({
      success: true,
      message: "Bid placed successfully",
      bid,
    });
  } catch (error) {
    console.error("Place bid error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to place bid",
      error: error.message,
    });
  }
};


