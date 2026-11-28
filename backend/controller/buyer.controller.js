import { Auction } from "../models/auction.js";
import { Bid } from "../models/bid.js";
import { BidHistory } from "../models/bidHistory.js";
import { createError } from "../utils/error.js";


export const getBuyerDashboardStats = async (req, res) => {
    try {
        const buyerId = req.user.userId;

        // 1. Total bids placed by buyer
        const totalBids = await BidHistory.countDocuments({
            buyer: buyerId,
        });

        // 2. Get unique auction IDs where buyer has placed bids
        const auctionIds = await BidHistory.distinct("auction", {
            buyer: buyerId,
        });

        // 3. Count active auctions
        const activeBids = await Auction.countDocuments({
            _id: { $in: auctionIds },
            status: "active",
            auctionEndTime: { $gt: new Date() },
            isDeleted: { $ne: true },
        });


        const wonAuctions = await Auction.countDocuments({
            winner: buyerId,
            status: "sold",
            isDeleted: { $ne: true },
        });

        // 4. Count won auctions
        const wonAuctionData = await Auction.find({
            winner: buyerId,
            status: "sold",
            isDeleted: { $ne: true },
        }).select("winningBid");

        const totalWonAmount = wonAuctionData.reduce(
            (total, auction) => total + (auction.winningBid || 0),
            0
        );

        // 5. Send response
        return res.status(200).json({
            success: true,
            dashboard: {
                totalBids,
                activeBids,
                totalWonAmount,
                wonAuctions
            },
        });

    } catch (error) {
        console.log("Buyer dashboard stats error:", error);
        throw error;
    }
};






export const getBuyerAuctionDetails = async (req, res) => {
    try {
        const buyerId = req.user.userId;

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

        // 3. Find auctions where buyer has placed bids
        const auctionIds = await BidHistory.distinct("auction", {
            buyer: buyerId,
        });

        // 4. Build buyer-specific filter
        const filter = {
            _id: { $in: auctionIds },
            isDeleted: { $ne: true },
        };

        // 5. Filter by auction status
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

        // 6. Search by crop name
        if (name) {
            filter.cropName = {
                $regex: name,
                $options: "i",
            };
        }

        // 7. Search by location
        if (location) {
            filter.location = {
                $regex: location,
                $options: "i",
            };
        }

        // 8. Filter by category
        if (category) {
            filter.category = category;
        }

        // 9. Sorting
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

        // 10. Get matching auctions
        const auctions = await Auction.find(filter)
            .populate("farmer", "name email")
            .populate("winner", "name email")
            .sort(sortOption)
            .skip(skip)
            .limit(perPage);

        // 11. Get auction IDs from returned page
        const pageAuctionIds = auctions.map((auction) => auction._id);

        // 12. Fetch current highest bids
        const bidDocuments = await Bid.find({
            auction: { $in: pageAuctionIds },
        }).select("auction bids");

        // 13. Create map for current highest bids
        const currentBidMap = new Map();

        for (const bidDocument of bidDocuments) {
            const highestBid = bidDocument.bids[0];

            currentBidMap.set(
                bidDocument.auction.toString(),
                highestBid ? highestBid.amount : null
            );
        }

        // 14. Fetch buyer's bid history
        const myBids = await BidHistory.find({
            buyer: buyerId,
            auction: { $in: pageAuctionIds },
        })
            .select("auction amount createdAt")
            .sort({ createdAt: -1 });

        // 15. Create map for buyer's latest bids
        const myLatestBidMap = new Map();

        for (const bid of myBids) {
            const auctionId = bid.auction.toString();

            if (!myLatestBidMap.has(auctionId)) {
                myLatestBidMap.set(auctionId, {
                    amount: bid.amount,
                    createdAt: bid.createdAt,
                });
            }
        }

        // 16. Add currentBid and myLatestBid
        const auctionsWithBidDetails = auctions.map((auction) => {
            const auctionData = auction.toObject();
            const auctionId = auction._id.toString();

            const latestBid = myLatestBidMap.get(auctionId);

            return {
                ...auctionData,
                currentBid: currentBidMap.get(auctionId) ?? null,
                myLatestBid: latestBid ? latestBid.amount : null,
                myLatestBidAt: latestBid ? latestBid.createdAt : null,
            };
        });

        // 17. Count matching auctions
        const totalAuctions = await Auction.countDocuments(filter);
        const totalPages = Math.ceil(totalAuctions / perPage);

        // 18. Send response
        return res.status(200).json({
            success: true,
            totalAuctions,
            currentPage,
            totalPages,
            perPage,
            hasNextPage: currentPage < totalPages,
            hasPrevPage: currentPage > 1,
            auctions: auctionsWithBidDetails,
        });

    } catch (error) {
        console.error("Buyer auction details error:", error);
        throw error;
    }
};




export const getBuyerBiddingHistory = async (req, res) => {
    try {
        const buyerId = req.user.userId;

        const {
            name,
            category,
            location,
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

        // 3. Find all bids placed by this buyer
        const buyerBids = await BidHistory.find({
            buyer: buyerId,
        })
            .populate({
                path: "auction",
                select: "cropName category location photos quantity unit startingPrice auctionEndTime status isDeleted",
                match: { isDeleted: { $ne: true } },
            })
            .sort({ createdAt: -1 });

        // 4. Remove bids belonging to deleted or missing auctions
        let filteredBids = buyerBids.filter(
            (bid) => bid.auction !== null
        );

        // 5. Search by crop name
        if (name) {
            filteredBids = filteredBids.filter((bid) =>
                bid.auction.cropName
                    .toLowerCase()
                    .includes(name.toLowerCase())
            );
        }

        // 6. Filter by category
        if (category) {
            filteredBids = filteredBids.filter(
                (bid) => bid.auction.category === category
            );
        }

        // 7. Search by location
        if (location) {
            filteredBids = filteredBids.filter((bid) =>
                bid.auction.location
                    .toLowerCase()
                    .includes(location.toLowerCase())
            );
        }

        // 8. Sorting
        if (sortBy === "newest") {
            filteredBids.sort(
                (a, b) => b.createdAt - a.createdAt
            );
        } else if (sortBy === "oldest") {
            filteredBids.sort(
                (a, b) => a.createdAt - b.createdAt
            );
        } else if (sortBy === "amountLow") {
            filteredBids.sort(
                (a, b) => a.amount - b.amount
            );
        } else if (sortBy === "amountHigh") {
            filteredBids.sort(
                (a, b) => b.amount - a.amount
            );
        } else {
            throw createError(400, "Invalid sorting option");
        }

        // 9. Count matching bids before pagination
        const totalBids = filteredBids.length;
        const totalPages = Math.ceil(totalBids / perPage);

        // 10. Apply pagination
        const paginatedBids = filteredBids.slice(
            skip,
            skip + perPage
        );

        // 11. Get auction IDs from current page
        const auctionIds = [
            ...new Set(
                paginatedBids.map((bid) =>
                    bid.auction._id.toString()
                )
            ),
        ];

        // 12. Fetch current highest bids
        const bidDocuments = await Bid.find({
            auction: { $in: auctionIds },
        }).select("auction bids");

        // 13. Create a map for current highest bids
        const currentBidMap = new Map();

        for (const bidDocument of bidDocuments) {
            const highestBid = bidDocument.bids[0];

            currentBidMap.set(
                bidDocument.auction.toString(),
                highestBid ? highestBid.amount : null
            );
        }

        // 14. Prepare final bid history response
        const bidsWithAuctionDetails = paginatedBids.map((bid) => {
            const auctionData = bid.auction.toObject();
            const auctionId = auctionData._id.toString();

            return {
                _id: bid._id,
                amount: bid.amount,
                createdAt: bid.createdAt,
                auction: {
                    ...auctionData,
                    currentBid: currentBidMap.get(auctionId) ?? null,
                },
            };
        });

        // 15. Send response
        return res.status(200).json({
            success: true,
            totalBids,
            currentPage,
            totalPages,
            perPage,
            hasNextPage: currentPage < totalPages,
            hasPrevPage: currentPage > 1,
            bids: bidsWithAuctionDetails,
        });

    } catch (error) {
        console.error("Buyer bidding history error:", error);
        throw error;
    }
};

