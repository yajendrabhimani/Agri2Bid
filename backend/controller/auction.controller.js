import { Bid } from "../models/bid.js";
import { Auction } from "../models/auction.js";
import { createAuctionSchema } from "../zodValidation/auction.zod.js";
import { createError } from "../utils/error.js";
import { BidHistory } from "../models/bidHistory.js";
import { validateBidAmount } from "../utils/bidIncrement.js";

export const createAuction = async (req, res) => {
  try {



    // 1. Validate crop details


    const result = createAuctionSchema.safeParse(req.body);
    console.log(result)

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









export const getRunningAuctions = async (req, res) => {
  try {
    const currentTime = new Date();

    const auctions = await Auction.find({
      status: "active",
      auctionEndTime: { $gt: currentTime },
      isDeleted: { $ne: true },
    })
      .populate("farmer", "name")
      .sort({ auctionEndTime: 1 });

    const auctionIds = auctions.map(
      (auction) => auction._id
    );

    const bidDocuments = await Bid.find({
      auction: { $in: auctionIds },
    })
      .select("auction bids")
      .populate("bids.buyer", "name");

    const bidMap = new Map();

    for (const bidDocument of bidDocuments) {
      const highestBid = bidDocument.bids[0];

      bidMap.set(bidDocument.auction.toString(), {
        highestBid: highestBid ? highestBid.amount : null,
        recentBids: bidDocument.bids,
        bidCount: bidDocument.bids.length,
      });
    }

    const auctionsWithHighestBid = auctions.map((auction) => {
      const bidData = bidMap.get(auction._id.toString());

      return {
        ...auction.toObject(),
        highestBid: bidData?.highestBid ?? null,
        recentBids: bidData?.recentBids ?? [],
        bidCount: bidData?.bidCount ?? 0,
      };
    });

    return res.status(200).json({
      success: true,
      auctions: auctionsWithHighestBid,
    });

  } catch (error) {
    console.error("Get running auctions error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch running auctions",
    });
  }
};






export const placeBid = async (req, res) => {
  try {
    // get auction id, bid amount and the logged-in buyer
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

    // Check whether the auction is still running
    if (
      auction.status !== "active" ||
      new Date(auction.auctionEndTime) <= new Date()
    ) {
      throw createError(400, "This auction is no longer running");
    }

    // Prevent consecutive bids from the same buyer
    const lastBid = await BidHistory.findOne({ auction: auctionId }).sort({
      createdAt: -1,
    });

    if (lastBid && lastBid.buyer.toString() === buyerId.toString()) {
      throw createError(400, "Please wait until another buyer places a bid");
    }

    // Current highest bid. The Bid document keeps the top bids sorted, highest first.
    const bidDoc = await Bid.findOne({ auction: auctionId });
    const topAmount = bidDoc?.bids?.[0]?.amount; // undefined while there are no bids
    const currentPrice = topAmount ?? auction.startingPrice;

    // NEW: minimum raise rule (₹100, ₹200 above ₹20,000, ₹500 above ₹40,000)
    const problem = validateBidAmount(amount, currentPrice);
    if (problem) {
      throw createError(400, problem);
    }

    const update = {
      $push: {
        bids: {
          $each: [{ buyer: buyerId, amount, createdAt: new Date() }],
          $sort: { amount: -1 },
          $slice: 5,
        },
      },
      $inc: { totalBids: 1 },
    };

    // NEW: the update only succeeds if the top bid is STILL the one we just checked against.
    // If another buyer bid in the meantime, nothing is written and we ask the buyer to retry.
    const filter =
      topAmount === undefined
        ? { auction: auctionId, "bids.0": { $exists: false } } // first bid
        : { auction: auctionId, "bids.0.amount": topAmount };

    let updatedBidHistory;
    try {
      updatedBidHistory = await Bid.findOneAndUpdate(filter, update, {
        returnDocument: "after",
        upsert: topAmount === undefined,
        runValidators: true,
      });
    } catch (error) {
      // two "first bids" at the same moment (needs a unique index on Bid.auction)
      if (error.code === 11000) updatedBidHistory = null;
      else throw error;
    }

    if (!updatedBidHistory) {
      throw createError(
        409,
        "Someone just placed a higher bid. Please check the new price and try again."
      );
    }

    // Save every accepted bid in the complete bidding history
    await BidHistory.create({
      auction: auctionId,
      buyer: buyerId,
      amount,
    });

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
    tab = "ongoing",
    page = 1,
    limit = 10,
  } = req.query;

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

  if (!["ongoing", "closed"].includes(tab)) {
    throw createError(400, "Invalid auction tab");
  }

  const skip = (currentPage - 1) * perPage;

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

  if (name !== undefined && typeof name !== "string") {
    throw createError(400, "Invalid crop name");
  }

  if (category !== undefined && typeof category !== "string") {
    throw createError(400, "Invalid category");
  }

  const currentTime = new Date();

  const filter = {
    isDeleted: { $ne: true },
  };

  // Select auctions based on the active tab
  if (tab === "ongoing") {
    filter.status = "active";
    filter.auctionEndTime = { $gt: currentTime };
  } else {
    filter.auctionEndTime = { $lte: currentTime };
  }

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

  if (name) {
    filter.cropName = {
      $regex: name,
      $options: "i",
    };
  }

  if (location) {
    filter.location = {
      $regex: location,
      $options: "i",
    };
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.startingPrice = {};

    if (minPrice !== undefined) {
      filter.startingPrice.$gte = min;
    }

    if (maxPrice !== undefined) {
      filter.startingPrice.$lte = max;
    }
  }

  if (category) {
    filter.category = category;
  }

  const auctions = await Auction.find(filter)
    .populate("farmer", "name")
    .sort(sortOption)
    .skip(skip)
    .limit(perPage);

  const totalAuctions = await Auction.countDocuments(filter);
  const totalPages = Math.ceil(totalAuctions / perPage);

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




export const getAuctionById = async (req, res) => {
  try {
    const { auctionId } = req.params;

    // Find auction and populate farmer + winner details
    const auction = await Auction.findOne({
      _id: auctionId,
      isDeleted: { $ne: true },
    })
      .populate("farmer", "name")
      .populate("winner", "name");

    if (!auction) {
      return res.status(404).json({
        success: false,
        message: "Auction not found",
      });
    }

    // Find bid history for this auction
    const bidDocument = await Bid.findOne({
      auction: auctionId,
    })
      .select("auction bids")
      .populate("bids.buyer", "name");

    const recentBids = bidDocument?.bids || [];

    // Use winningBid for completed auctions.
    // For ongoing auctions, use the latest/highest bid if available.
    const highestBid =
      auction.winningBid > 0
        ? auction.winningBid
        : recentBids[0]?.amount ?? null;

    return res.status(200).json({
      success: true,
      auction: {
        ...auction.toObject(),
        highestBid,
        recentBids,
        bidCount: recentBids.length,
      },
    });
  } catch (error) {
    console.error("Get auction by ID error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch auction details",
    });
  }
};



// Farmer dashboard


// export const getFarmerDashboardStats = async (req, res) => {
//   try {
//     const farmerId = req.user.userId;
//     const now = new Date();

//     // 1. Total auctions
//     const totalAuctions = await Auction.countDocuments({
//       farmer: farmerId,
//       isDeleted: { $ne: true },
//     });

//     const totalAuctionsList = await Auction.find({
//       farmer: farmerId,
//       isDeleted: { $ne: true },
//     })
//       .sort({ createdAt: -1 })
//       .limit(5);

//     // 2. Active auctions
//     const activeFilter = {
//       farmer: farmerId,
//       status: "active",
//       auctionEndTime: { $gt: now },
//       isDeleted: { $ne: true },
//     };

//     const activeAuctions = await Auction.countDocuments(activeFilter);

//     const activeAuctionsList = await Auction.find(activeFilter)
//       .sort({ auctionEndTime: 1 })
//       .limit(5);

//     // 3. Completed auctions
//     const completedFilter = {
//       farmer: farmerId,
//       isDeleted: { $ne: true },
//       $or: [
//         { status: "closed" },
//         {
//           status: "active",
//           auctionEndTime: { $lte: now },
//         },
//       ],
//     };

//     const completedAuctions = await Auction.countDocuments(
//       completedFilter
//     );

//     const completedAuctionsList = await Auction.find(completedFilter)
//       .sort({ auctionEndTime: -1 })
//       .limit(5);

//     // 4. Sold auctions
//     const soldFilter = {
//       farmer: farmerId,
//       status: "sold",
//       isDeleted: { $ne: true },
//     };

//     const soldAuctions = await Auction.countDocuments(soldFilter);

//     const soldAuctionsList = await Auction.find(soldFilter)
//       .sort({ updatedAt: -1 })
//       .limit(5);

//     // 5. Get IDs of non-deleted farmer auctions
//     const farmerAuctions = await Auction.find({
//       farmer: farmerId,
//       isDeleted: { $ne: true },
//     }).select("_id");

//     const auctionIds = farmerAuctions.map(
//       (auction) => auction._id
//     );

//     // 6. Calculate total bids received
//     const bidStats = await Bid.aggregate([
//       {
//         $match: {
//           auction: { $in: auctionIds },
//         },
//       },
//       {
//         $group: {
//           _id: null,
//           totalBids: { $sum: "$totalBids" },
//         },
//       },
//     ]);

//     const totalBids = bidStats.length > 0
//       ? bidStats[0].totalBids
//       : 0;

//     // 7. Get latest 10 bids received
//     const totalBidsList = await BidHistory.find({
//       auction: { $in: auctionIds },
//     })
//       .populate("buyer", "name email")
//       .populate("auction", "cropName category")
//       .sort({ createdAt: -1 })
//       .limit(10);

//     // 8. Send response
//     return res.status(200).json({
//       success: true,
//       dashboard: {
//         totalAuctions,
//         activeAuctions,
//         completedAuctions,
//         soldAuctions,
//         totalBids,
//         totalAuctionsList,
//         activeAuctionsList,
//         completedAuctionsList,
//         soldAuctionsList,
//         totalBidsList,
//       },
//     });

//   } catch (error) {
//     console.log("Farmer dashboard error:", error);
//     throw error;
//   }
// };


export const getFarmerDashboardStats = async (req, res) => {
  try {
    const farmerId = req.user.userId;
    const now = new Date();

    const baseFilter = {
      farmer: farmerId,
      isDeleted: { $ne: true },
    };

    // Active auctions
    const activeAuctions = await Auction.countDocuments({
      ...baseFilter,
      status: "active",
      auctionEndTime: { $gt: now },
    });

    // Completed auctions (excluding sold auctions)
    const completedAuctions = await Auction.countDocuments({
      ...baseFilter,
      $or: [
        { status: "closed" },
        {
          status: "active",
          auctionEndTime: { $lte: now },
        },
      ],
    });

    // Total income from sold auctions
    const incomeResult = await Auction.aggregate([
      {
        $match: {
          farmer: farmerId,
          status: "sold",
          isDeleted: { $ne: true },
        },
      },
      {
        $group: {
          _id: null,
          totalIncome: { $sum: "$winningBid" },
        },
      },
    ]);

    const soldAuctions = await Auction.find({
      farmer: farmerId,
      status: "sold",
      isDeleted: { $ne: true },
    }).select("winningBid");

    const totalIncome = soldAuctions.reduce(
      (total, auction) => total + (auction.winningBid || 0),
      0
    );


    return res.status(200).json({
      success: true,
      dashboard: {
        activeAuctions,
        completedAuctions,
        totalIncome,
      },
    });

  } catch (error) {
    console.error("Farmer dashboard stats error:", error);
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
    })
      .populate("bids.buyer", "name")
      .select("auction bids totalBids");

    // 12. Create map for highest bids
    const bidMap = new Map();

    for (const bidDocument of bidDocuments) {
      const highestBid = bidDocument.bids[0];

      bidMap.set(bidDocument.auction.toString(), {
        highestBid: highestBid ? highestBid.amount : null,
        recentBids: bidDocument.bids,
        bidCount: bidDocument.totalBids,
      });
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








