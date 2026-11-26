import { Bid } from "../models/bid.js";
import { Auction } from "../models/auction.js";
import { createAuctionSchema } from "../zodValidation/auction.zod.js";
import { createError } from "../utils/error.js";
import { BidHistory } from "../models/bidHistory.js";
import mongoose from "mongoose";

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

    // Find all running and non-deleted auctions
    const auctions = await Auction.find({
      status: "active",
      auctionEndTime: { $gt: currentTime },
      isDeleted: { $ne: true },
    })
      .populate("farmer", "name")
      .sort({ auctionEndTime: 1 });

    // Get auction IDs
    const auctionIds = auctions.map(
      (auction) => auction._id
    );

    // Fetch bid documents for all returned auctions
    const bidDocuments = await Bid.find({
      auction: { $in: auctionIds },
    }).select("auction bids");

    // Create a map of highest bids
    const bidMap = new Map();

    for (const bidDocument of bidDocuments) {
      const highestBid = bidDocument.bids[0];

      bidMap.set(
        bidDocument.auction.toString(),
        highestBid ? highestBid.amount : null
      );
    }

    // Add highest bid to each auction
    const auctionsWithHighestBid = auctions.map((auction) => ({
      ...auction.toObject(),
      highestBid: bidMap.get(auction._id.toString()) ?? null,
    }));

    return res.status(200).json({
      success: true,
      count: auctionsWithHighestBid.length,
      auctions: auctionsWithHighestBid,
    });

  } catch (error) {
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
    const auction = await Auction.findOne({
      _id: auctionId,
      isDeleted: { $ne: true },
    });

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
    isDeleted: { $ne: true },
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




export const getFarmerDashboardStats = async (req, res) => {
  try {
    const farmerId = req.user.userId;
    const now = new Date();

    // 1. Total auctions
    const totalAuctions = await Auction.countDocuments({
      farmer: farmerId,
      isDeleted: { $ne: true },
    });

    const totalAuctionsList = await Auction.find({
      farmer: farmerId,
      isDeleted: { $ne: true },
    })
      .sort({ createdAt: -1 })
      .limit(5);

    // 2. Active auctions
    const activeFilter = {
      farmer: farmerId,
      status: "active",
      auctionEndTime: { $gt: now },
      isDeleted: { $ne: true },
    };

    const activeAuctions = await Auction.countDocuments(activeFilter);

    const activeAuctionsList = await Auction.find(activeFilter)
      .sort({ auctionEndTime: 1 })
      .limit(5);

    // 3. Completed auctions
    const completedFilter = {
      farmer: farmerId,
      isDeleted: { $ne: true },
      $or: [
        { status: "closed" },
        {
          status: "active",
          auctionEndTime: { $lte: now },
        },
      ],
    };

    const completedAuctions = await Auction.countDocuments(
      completedFilter
    );

    const completedAuctionsList = await Auction.find(completedFilter)
      .sort({ auctionEndTime: -1 })
      .limit(5);

    // 4. Sold auctions
    const soldFilter = {
      farmer: farmerId,
      status: "sold",
      isDeleted: { $ne: true },
    };

    const soldAuctions = await Auction.countDocuments(soldFilter);

    const soldAuctionsList = await Auction.find(soldFilter)
      .sort({ updatedAt: -1 })
      .limit(5);

    // 5. Calculate total income
    const soldAuctionDetails = await Auction.find(soldFilter)
      .select("winningBid");

    const totalIncome = soldAuctionDetails.reduce(
      (total, auction) => total + (auction.winningBid || 0),
      0
    );

    // 6. Get IDs of non-deleted farmer auctions
    const farmerAuctions = await Auction.find({
      farmer: farmerId,
      isDeleted: { $ne: true },
    }).select("_id");

    const auctionIds = farmerAuctions.map(
      (auction) => auction._id
    );

    // 7. Calculate total bids received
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

    const totalBids = bidStats.length > 0
      ? bidStats[0].totalBids
      : 0;

    // 8. Get latest 10 bids received
    const totalBidsList = await BidHistory.find({
      auction: { $in: auctionIds },
    })
      .populate("buyer", "name email")
      .populate("auction", "cropName category")
      .sort({ createdAt: -1 })
      .limit(10);

    // 9. Send response
    return res.status(200).json({
      success: true,
      dashboard: {
        totalAuctions,
        activeAuctions,
        completedAuctions,
        soldAuctions,
        totalIncome,
        totalBids,
        totalAuctionsList,
        activeAuctionsList,
        completedAuctionsList,
        soldAuctionsList,
        totalBidsList,
      },
    });

  } catch (error) {
    console.log("Farmer dashboard error:", error);
    throw error;
  }
};






export const getFarmerAuctionDetails = async (req, res) => {
  try {
    const farmerId = req.user.userId;

    const {
      name,
      category,
      location,
      status,
      sortBy = "newest",
      page = 1,
      limit = 10,
    } = req.query;

    // 1. Pagination validation
    const currentPage = Number(page);
    const perPage = Number(limit);

    if (
      !Number.isInteger(currentPage) ||
      !Number.isInteger(perPage) ||
      currentPage < 1 ||
      perPage < 1 ||
      perPage > 50
    ) {
      throw createError(400, "Invalid pagination values");
    }

    const skip = (currentPage - 1) * perPage;

    // 2. Validate search parameters
    if (
      (name !== undefined && typeof name !== "string") ||
      (category !== undefined && typeof category !== "string") ||
      (location !== undefined && typeof location !== "string")
    ) {
      throw createError(400, "Invalid search parameters");
    }

    // 3. Build farmer-specific filter
    const filter = {
      farmer: farmerId,
      isDeleted: { $ne: true },
    };

    // 4. Filter by auction status
    if (status) {
      if (!["active", "completed", "sold"].includes(status)) {
        throw createError(400, "Invalid auction status");
      }

      if (status === "active") {
        filter.status = "active";
        filter.auctionEndTime = { $gt: new Date() };
      } else if (status === "completed") {
        filter.$or = [
          { status: "closed" },
          {
            status: "active",
            auctionEndTime: { $lte: new Date() },
          },
        ];
      } else if (status === "sold") {
        filter.status = "sold";
      }
    }

    // 5. Search by crop name
    if (name) {
      filter.cropName = {
        $regex: name,
        $options: "i",
      };
    }

    // 6. Search by location
    if (location) {
      filter.location = {
        $regex: location,
        $options: "i",
      };
    }

    // 7. Filter by category
    if (category) {
      filter.category = category;
    }

    // 8. Sorting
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

    // 9. Get matching auctions
    const auctions = await Auction.find(filter)
      .populate("farmer", "name email")
      .populate("winner", "name email")
      .sort(sortOption)
      .skip(skip)
      .limit(perPage);

    // 10. Get auction IDs from returned page
    const auctionIds = auctions.map((auction) => auction._id);

    // 11. Fetch bid documents
    const bidDocuments = await Bid.find({
      auction: { $in: auctionIds },
    }).select("auction bids");

    // 12. Create map for highest bids
    const bidMap = new Map();

    for (const bidDocument of bidDocuments) {
      const highestBid = bidDocument.bids[0];

      bidMap.set(
        bidDocument.auction.toString(),
        highestBid ? highestBid.amount : null
      );
    }

    // 13. Add currentBid to every auction
    const auctionsWithCurrentBid = auctions.map((auction) => {
      const auctionData = auction.toObject();

      return {
        ...auctionData,
        currentBid: bidMap.get(auction._id.toString()) ?? null,
      };
    });

    // 14. Count matching auctions
    const totalAuctions = await Auction.countDocuments(filter);
    const totalPages = Math.ceil(totalAuctions / perPage);

    // 15. Send response
    return res.status(200).json({
      success: true,
      totalAuctions,
      currentPage,
      totalPages,
      perPage,
      hasNextPage: currentPage < totalPages,
      hasPrevPage: currentPage > 1,
      auctions: auctionsWithCurrentBid,
    });

  } catch (error) {
    console.error("Farmer auction details error:", error);
    throw error;
  }
};





export const getViewAuction = async (req, res) => {
  try {
    const farmerId = req.user.userId;
    const { auctionId } = req.params;

    const auction = await Auction.findOne({
      _id: auctionId,
      farmer: farmerId,
      isDeleted: { $ne: true },
    })
      .populate("farmer", "name email")
      .populate("winner", "name email");

    if (!auction) {
      throw createError(404, "Auction not found");
    }

    const bidDocument = await Bid.findOne({
      auction: auctionId,
    });

    const highestBid = bidDocument?.bids?.[0];

    return res.status(200).json({
      success: true,
      auction: {
        ...auction.toObject(),
        currentBid: highestBid ? highestBid.amount : null,
      },
    });

  } catch (error) {
    console.error("Farmer auction details error:", error);

    if (error.name === "CastError") {
      throw createError(400, "Invalid auction ID");
    }

    throw error;
  }
};




export const updateAuction = async (req, res) => {
  try {
    const farmerId = req.user.userId;
    const { auctionId } = req.params;

    // Find auction owned by the logged-in farmer
    const auction = await Auction.findOne({
      _id: auctionId,
      farmer: farmerId,
      isDeleted: { $ne: true },
    });

    if (!auction) {
      throw createError(404, "Auction not found");
    }

    // Check whether auction is still active
    if (
      auction.status !== "active" ||
      auction.auctionEndTime <= new Date()
    ) {
      throw createError(400, "Only active auctions can be edited");
    }

    // Check whether any bids have been placed
    const existingBids = await Bid.findOne({
      auction: auctionId,
    });

    if (existingBids && existingBids.totalBids > 0) {
      throw createError(
        400,
        "Auction cannot be edited after bidding has started"
      );
    }

    // Allowed fields for updating
    const allowedFields = [
      "cropName",
      "category",
      "variety",
      "description",
      "quantity",
      "unit",
      "startingPrice",
      "location",
      "harvestDate",
      "auctionEndTime",
    ];

    // Update only allowed fields
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        auction[field] = req.body[field];
      }
    }

    // Save updated auction
    await auction.save();

    return res.status(200).json({
      success: true,
      message: "Auction updated successfully",
      auction,
    });

  } catch (error) {
    console.error("Update auction error:", error);

    if (error.name === "CastError") {
      throw createError(400, "Invalid auction ID");
    }

    throw error;
  }
};




export const deleteAuction = async (req, res) => {
  try {
    const farmerId = req.user.userId;
    const { auctionId } = req.params;

    // Find auction belonging to this farmer
    const auction = await Auction.findOne({
      _id: auctionId,
      farmer: farmerId,
      isDeleted: { $ne: true },
    });
    if (!auction) {
      throw createError(404, "Auction not found");
    }

    // Check auction status and expiry
    if (
      auction.status !== "active" ||
      auction.auctionEndTime <= new Date()
    ) {
      throw createError(
        400,
        "Only active auctions can be deleted"
      );
    }

    // Check whether bidding has started
    const existingBids = await Bid.findOne({
      auction: auctionId,
    });

    if (existingBids && existingBids.totalBids > 0) {
      throw createError(
        400,
        "Auction cannot be deleted after bidding has started"
      );
    }

    // Perform soft delete
    auction.isDeleted = true;
    await auction.save();

    return res.status(200).json({
      success: true,
      message: "Auction deleted successfully",
    });

  } catch (error) {
    console.error("Delete auction error:", error);

    if (error.name === "CastError") {
      throw createError(400, "Invalid auction ID");
    }

    throw error;
  }
};








