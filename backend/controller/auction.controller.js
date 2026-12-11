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

  // Get auction IDs
  const auctionIds = auctions.map((auction) => auction._id);

  // Fetch bids for these auctions
  const bidDocuments = await Bid.find({
    auction: { $in: auctionIds },
  }).select("auction bids totalBids");

  // Create a map of highest bids
  const bidMap = new Map();

  for (const bidDocument of bidDocuments) {
    const highestBid = bidDocument.bids[0];

    bidMap.set(bidDocument.auction.toString(), {
      highestBid: highestBid?.amount ?? null,
      recentBids: bidDocument.bids,
      bidCount: bidDocument.totalBids,
    });
  }

  // Attach bid information to auctions
  const auctionsWithHighestBid = auctions.map((auction) => ({
    ...auction.toObject(),
    ...(
      bidMap.get(auction._id.toString()) ?? {
        highestBid: null,
        recentBids: [],
        bidCount: 0,
      }
    ),
  }));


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
    auctions: auctionsWithHighestBid,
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

//     const baseFilter = {
//       farmer: farmerId,
//       isDeleted: { $ne: true },
//     };

//     // Active auctions
//     const activeAuctions = await Auction.countDocuments({
//       ...baseFilter,
//       status: "active",
//       auctionEndTime: { $gt: now },
//     });


//     const completedAuctions = await Auction.find({
//       farmer: farmerId,
//       status: "sold",
//       isDeleted: {$ne: true}
//     }).select("completedAuctions")


//     const soldAuctions = await Auction.find({
//       farmer: farmerId,
//       status: "sold",
//       isDeleted: { $ne: true },
//     }).select("winningBid");

//     const totalIncome = soldAuctions.reduce(
//       (total, auction) => total + (auction.winningBid || 0),
//       0
//     );


//     return res.status(200).json({
//       success: true,
//       dashboard: {
//         activeAuctions,
//         completedAuctions,
//         totalIncome,
//       },
//     });

//   } catch (error) {
//     console.error("Farmer dashboard stats error:", error);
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

    const [activeAuctions, completedAuctions, soldAuctions] = await Promise.all([
      Auction.countDocuments({
        ...baseFilter,
        status: "active",
        auctionEndTime: { $gt: now },
      }),

      // completed = sold to a winner
      Auction.countDocuments({ ...baseFilter, status: "sold" }),

      Auction.find({ ...baseFilter, status: "sold" }).select("winningBid"),
    ]);

    const totalIncome = soldAuctions.reduce(
      (total, auction) => total + (auction.winningBid || 0),
      0
    );

    return res.status(200).json({
      success: true,
      dashboard: { activeAuctions, completedAuctions, totalIncome },
    });
  } catch (error) {
    console.error("Farmer dashboard stats error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load dashboard stats.",
    });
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




// controller/auction.controller.js  ->  replace your updateAuction function with this one.
// Your rules are unchanged (own auction, still active, no bids yet).
// New: every field is checked before it is saved, and bad data returns a clear 400.

const EDITABLE_FIELDS = [
  "cropName", "category", "variety", "description", "quantity", "unit",
  "startingPrice", "location", "harvestDate", "auctionEndTime",
];

const LABELS = {
  cropName: "Crop name", category: "Category", quantity: "Quantity", unit: "Unit",
  startingPrice: "Starting price", location: "Location",
  harvestDate: "Harvest date", auctionEndTime: "Auction end time",
};

// checks the incoming fields and returns clean values (or throws a 400)
const cleanUpdates = (body) => {
  const updates = {};
  const fail = (message) => { throw createError(400, message); };

  for (const field of EDITABLE_FIELDS) {
    const value = body[field];
    if (value === undefined) continue;

    switch (field) {
      case "cropName": {
        const text = String(value).trim();
        if (text.length < 2 || text.length > 60) fail("Crop name must be 2 to 60 characters");
        updates.cropName = text;
        break;
      }
      case "category":
      case "unit":
      case "location": {
        const text = String(value).trim();
        if (!text) fail(`${LABELS[field]} is required`);
        updates[field] = text;
        break;
      }
      case "variety": {
        updates.variety = String(value).trim();
        break;
      }
      case "description": {
        const text = String(value).trim();
        if (text.length > 1000) fail("Description must be 1000 characters or fewer");
        updates.description = text;
        break;
      }
      case "quantity":
      case "startingPrice": {
        const number = Number(value);
        if (!Number.isFinite(number) || number <= 0) fail(`${LABELS[field]} must be a number greater than 0`);
        updates[field] = number;
        break;
      }
      case "harvestDate": {
        if (value === "" || value === null) break; // empty = leave it as it is
        if (Number.isNaN(new Date(value).getTime())) fail("Harvest date is not a valid date");
        updates.harvestDate = value;
        break;
      }
      case "auctionEndTime": {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) fail("Auction end time is not a valid date");
        if (date.getTime() <= Date.now()) fail("Auction end time must be in the future");
        updates.auctionEndTime = date;
        break;
      }
    }
  }

  if (Object.keys(updates).length === 0) fail("No changes were provided");

  return updates;
};

export const updateAuction = async (req, res) => {
  try {
    const farmerId = req.user.userId;
    const { auctionId } = req.params;

    // NEW: validate the input first (no database work for bad requests)
    const updates = cleanUpdates(req.body ?? {});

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
    if (auction.status !== "active" || auction.auctionEndTime <= new Date()) {
      throw createError(400, "Only active auctions can be edited");
    }

    // Check whether any bids have been placed
    const existingBids = await Bid.findOne({ auction: auctionId });

    if (existingBids && existingBids.totalBids > 0) {
      throw createError(400, "Auction cannot be edited after bidding has started");
    }

    auction.set(updates);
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

    // NEW: a schema rule failed (e.g. a category that isn't allowed)
    if (error.name === "ValidationError") {
      const first = Object.values(error.errors)[0];
      throw createError(400, first?.message || "Some of the details are not valid");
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








