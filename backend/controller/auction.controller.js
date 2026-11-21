import { Auction } from "../models/auction.js";
import { Bid } from "../models/bid.js";
import { createAuctionSchema } from "../zodValidation/auction.zod.js";
import { createError } from "../utils/error.js";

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
      },
      {

        returnDocument: "after",
        upsert: true,
        runValidators: true,
      }



    );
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



