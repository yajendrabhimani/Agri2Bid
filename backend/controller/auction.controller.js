import { Bid } from "../models/bid.js";
import { Auction } from "../models/auction.js";
import { createAuctionSchema } from "../zodValidation/auction.zod.js";
import { createError } from "../utils/error.js";
import { BidHistory } from "../models/bidHistory.js";

export const createAuction = async (req, res) => {
  try {



    // 1. Validate crop details


    const result = createAuctionSchema.safeParse(req.body);

    if (!result.success) {
      throw createError(400, "Invalid crop details");
    }


    // 2. Check uploaded photos


    if (!req.files || req.files.length < 3) {
      throw createError(400, "Please upload at least 3 photos");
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
    throw error;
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
    throw error;

  }
};




export const placeBid = async (req, res) => {
  try {


    //get auction id bid amount and auth user id
    const { auctionId } = req.params;
    const amount = Number(req.body.amount);
    const buyerId = req.user.userId;



    if (!Number.isFinite(amount) || amount <= 0) {
      throw createError(400, "Please enter a valid bid amount");
    }

    // Find the auction
    const auction = await Auction.findById(auctionId);

    if (!auction) {
      throw createError(404, "Auction not found");
    }

    console.log("Auction found:", auction._id);


    // Check whether the auction is still running
    if (
      auction.status !== "active" ||
      new Date(auction.auctionEndTime) <= new Date()
    ) {
      throw createError(400, "This auction is no longer running");
    }


    // Find the latest bid placed in this auction
    const lastBid = await BidHistory.findOne({
      auction: auctionId,
    }).sort({ createdAt: -1 });

    // Prevent consecutive bids from the same buyer
    if (
      lastBid &&
      lastBid.buyer.toString() === buyerId.toString()
    ) {
      throw createError(
        400,
        "Please wait until another buyer places a bid"
      );
    }
    // Find the highest existing bid

    const bidHistory = await Bid.findOne({ auction: auctionId });

    const highestBid = bidHistory?.bids?.[0];

    // calculate new bid amount if bid exist 
    const minimumBid = highestBid
      ? highestBid.amount
      : auction.startingPrice;

    console.log("Existing bid history:", bidHistory);


    // check new amount is gt or not
    if (amount <= minimumBid) {
      throw createError(400, `Your bid must be greater than ${minimumBid}`);
    }

    // Save the new bid
    const updatedBidHistory = await Bid.findOneAndUpdate(
      { auction: auctionId },
      {
        $push: {
          bids: {
            $each: [{
              buyer: buyerId,
              amount: amount,
              createdAt: new Date(),
            }],
            $sort: { amount: -1 },
            $slice: 5,
          },
        },

        $inc: {
          totalBids: 1,
        },
      },
      {

        returnDocument: "after",
        upsert: true,
        runValidators: true,
      }

    );

    // Save every accepted bid in complete bidding history
    const newBidHistory = await BidHistory.create({
      auction: auctionId,
      buyer: buyerId,
      amount: amount,
    });

    console.log("New bid history record:", newBidHistory);
    console.log("Updated bid history:", updatedBidHistory);

    return res.status(201).json({
      success: true,
      message: "Bid placed successfully",
      bidHistory: updatedBidHistory,
    });
  } catch (error) {
    console.error("Place bid error:", error);

    if (error.name === "CastError") {
      throw createError(400, "Invalid auction ID");
    }

    throw error;
  }
};


export const searchAuctions = async (req, res) => {
  const {
    name,
    category,
    location,
    minPrice,
    maxPrice,
    sortBy = "endingSoon",
    page = 1,
    limit = 10
  } = req.query;

  // page validation

  const currentPage = Number(page);
  const perPage = Number(limit);

  if (
    !Number.isInteger(currentPage) ||
    !Number.isInteger(perPage) ||
    currentPage < 1 ||
    perPage < 1
  ) {
    throw createError(400, "Invalid pagination values");
  }

  const skip = (currentPage - 1) * perPage;

  // price validation

  const min = Number(minPrice);
  const max = Number(maxPrice);

  if (
    (minPrice !== undefined && (!Number.isFinite(min) || min < 0)) ||
    (maxPrice !== undefined && (!Number.isFinite(max) || max < 0))
  ) {
    throw createError(400, "Invalid price range");
  }

  if (minPrice !== undefined && maxPrice !== undefined && min > max) {
    throw createError(400, "Minimum price cannot be greater than maximum price");
  }


  // Validate search name
  if (name !== undefined && typeof name !== "string") {
    throw createError(400, "Invalid crop name");
  }

  // validate category
  if (category !== undefined && typeof category !== "string") {
    throw createError(400, "Invalid category");
  }

  // build search filter
  const filter = {
    status: "active",
    auctionEndTime: { $gt: new Date() },
  };

  // sorting data by price and time

  let sortOption = {};

  if (sortBy === "priceLow") {
    sortOption = { startingPrice: 1 };
  } else if (sortBy === "priceHigh") {
    sortOption = { startingPrice: -1 };
  } else if (sortBy === "endingSoon") {
    sortOption = { auctionEndTime: 1 };
  } else if (sortBy === "newest") {
    sortOption = { createdAt: -1 };
  } else {
    throw createError(400, "Invalid sorting option");
  }

  // search by crop name
  if (name) {
    filter.cropName = {
      $regex: name,
      $options: "i",
    };
  }

  // search by location
  if (location) {
    filter.location = {
      $regex: location,
      $options: "i",
    };
  }

  // price filter

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.startingPrice = {};

    if (minPrice !== undefined) {
      filter.startingPrice.$gte = min;
    }

    if (maxPrice !== undefined) {
      filter.startingPrice.$lte = max;
    }
  }

  // filter by category
  if (category) {
    filter.category = category;
  }

  // find matching auctions
  const auctions = await Auction.find(filter)
    .populate("farmer", "name")
    .sort(sortOption)
    .skip(skip)
    .limit(perPage);

  //count all running auction
  const totalAuctions = await Auction.countDocuments(filter);
  const totalPages = Math.ceil(totalAuctions / perPage);

  console.log("Searched auctions:", auctions);

  // Check search results
  if (auctions.length === 0) {
    throw createError(404, "No auctions found");
  }

  // Send response
  return res.status(200).json({
    success: true,
    totalAuctions,
    currentPage,
    totalPages,
    perPage,
    hasNextPage: currentPage < totalPages,
    hasPrevPage: currentPage > 1,
    auctions,
  });
};





// Farmer dashboard

export const getFarmerDashboard = async (req, res) => {
  try {
    // Get the logged-in farmer's ID
    const farmerId = req.user.userId;

    // Get current date and time
    const now = new Date();

    // Count total auctions created by this farmer
    const totalAuctions = await Auction.countDocuments({
      farmer: farmerId,
    });

    // Count currently running auctions
    const activeAuctions = await Auction.countDocuments({
      farmer: farmerId,
      status: "active",
      auctionEndTime: { $gt: now },
    });

    // Count completed auctions
    const completedAuctions = await Auction.countDocuments({
      farmer: farmerId,
      $or: [
        { status: "closed" },
        {
          status: "active",
          auctionEndTime: { $lte: now },
        },
      ],
    });

    // Count sold auctions
    const soldAuctions = await Auction.countDocuments({
      farmer: farmerId,
      status: "sold",
    });

    // Find all auctions created by this farmer
    const farmerAuctions = await Auction.find({
      farmer: farmerId,
    }).select("_id");

    // Extract auction IDs
    const auctionIds = farmerAuctions.map(
      (auction) => auction._id
    );

    // Calculate total bids received
    const bidStats = await Bid.aggregate([
      {
        $match: {
          auction: { $in: auctionIds },
        },
      },
      {
        $group: {
          _id: null,
          totalBids: { $sum: "$totalBids" },
        },
      },
    ]);

    const totalBids = bidStats[0]?.totalBids || 0;

    // Get the farmer's recent auctions
    const myAuctions = await Auction.find({
      farmer: farmerId,
    })
      .sort({ createdAt: -1 })
      .limit(10);

    return res.status(200).json({
      success: true,
      dashboard: {
        totalAuctions,
        activeAuctions,
        completedAuctions,
        soldAuctions,
        totalBids,
        myAuctions,
      },
    });

  } catch (error) {
    console.error("Farmer dashboard error:", error);
    throw error;
  }
};

export const getBuyerDashboard = async (req, res) => {
  try {
    // get logged-in buyer ID
    const buyerId = req.user.userId;

    // Count total bids placed by this buyer
    const totalBids = await BidHistory.countDocuments({
      buyer: buyerId,
    });

    console.log("Total bids placed:", totalBids);


    // find all unique auctions where this buyer has placed bids
    const auctionIds = await BidHistory.distinct("auction", {
      buyer: buyerId,
    });

    // count auctions that are currently running
    const activeBids = await Auction.countDocuments({
      _id: { $in: auctionIds },
      status: "active",
      auctionEndTime: { $gt: new Date() },
    });

    // Get details of all active auctions the buyer has bid on
    const activeBidsList = await Auction.find({
      _id: { $in: auctionIds },
      status: "active",
      auctionEndTime: { $gt: new Date() },
    }).sort({ auctionEndTime: 1 });

    // find auctions won by this buyer
    const wonAuctions = await Auction.find({
      winner: buyerId,
      status: "sold",
    }).sort({ updatedAt: -1 });

    // get the buyer's recent bidding activity
    const recentBids = await BidHistory.find({
      buyer: buyerId,
    })
      .populate("auction", "cropName category startingPrice auctionEndTime status")
      .sort({ createdAt: -1 })
      .limit(10);


    // get the buyer's 5 highest bids
    const highestBids = await BidHistory.find({
      buyer: buyerId,
    })
      .populate("auction", "cropName category startingPrice status")
      .sort({ amount: -1 })
      .limit(5);

    return res.status(200).json({
      success: true,
      dashboard: {
        totalBids,
        activeBids,
        activeBidsList,
        wonAuctions,
        recentBids,
        highestBids,
      },
    });
  } catch (error) {
    console.error("Buyer dashboard error:", error);
    throw error;
  }





};


