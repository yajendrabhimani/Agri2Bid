// controller/admin.auction.controller.js
import mongoose from "mongoose";
import { Auction } from "../models/auction.js";
import { BidHistory } from "../models/bidHistory.js"; // <- adjust the file name if yours differs

// ⚠️ The field in YOUR Auction schema that stores the farmer's user id
// (e.g. "farmer", "createdBy", "seller"). If it is wrong, the farmer just shows as empty.
const FARMER_FIELD = "farmer";

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getStatus = (auction, now = new Date()) => {
    if (auction.isDeleted) return "deleted";
    return new Date(auction.auctionEndTime) > now ? "ongoing" : "closed";
};

const farmerInfo = (auction) => {
    const f = auction[FARMER_FIELD];
    return f && typeof f === "object" && f.name
        ? { _id: f._id, name: f.name, email: f.email }
        : null;
};

const statusFilters = (now) => ({
    all: {},
    ongoing: { isDeleted: { $ne: true }, auctionEndTime: { $gt: now } },
    closed: { isDeleted: { $ne: true }, auctionEndTime: { $lte: now } },
    deleted: { isDeleted: true },
});

const SORTS = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    endingSoon: { auctionEndTime: 1 },
    highestBid: { highestBid: -1 },
};

const farmerPopulate = {
    path: FARMER_FIELD,
    select: "name email",
    strictPopulate: false,
};

/* ------------------------------------------------------------------ */
/* GET /admin/auctions  ->  every auction (paginated, searchable)      */
/* ------------------------------------------------------------------ */
export const getAllAuctions = async (req, res) => {
    try {
        const page = Math.max(parseInt(req.query.page) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);
        const name = String(req.query.name || "").trim();
        const sortBy = SORTS[req.query.sortBy] ? req.query.sortBy : "newest";

        const now = new Date();
        const filters = statusFilters(now);
        const status = filters[req.query.status] ? req.query.status : "all";

        const filter = { ...filters[status] };
        if (name) filter.cropName = { $regex: escapeRegex(name), $options: "i" };

        const [auctions, total, all, ongoing, closed, deleted] = await Promise.all([
            Auction.find(filter)
                .sort(SORTS[sortBy])
                .skip((page - 1) * limit)
                .limit(limit)
                .populate(farmerPopulate)
                .lean(),
            Auction.countDocuments(filter),
            // counts for the status tabs (not affected by the search box)
            Auction.countDocuments(filters.all),
            Auction.countDocuments(filters.ongoing),
            Auction.countDocuments(filters.closed),
            Auction.countDocuments(filters.deleted),
        ]);

        // how many bids does each auction on this page have?
        const bidCounts = await BidHistory.aggregate([
            { $match: { auction: { $in: auctions.map((a) => a._id) } } },
            { $group: { _id: "$auction", count: { $sum: 1 } } },
        ]);
        const countMap = new Map(bidCounts.map((c) => [String(c._id), c.count]));

        return res.status(200).json({
            success: true,
            auctions: auctions.map((a) => ({
                ...a,
                farmer: farmerInfo(a),
                status: getStatus(a, now),
                bidCount: countMap.get(String(a._id)) ?? 0,
            })),
            counts: { all, ongoing, closed, deleted },
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.max(Math.ceil(total / limit), 1),
            },
        });
    } catch (error) {
        console.log("Admin get all auctions error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to load auctions",
        });
    }
};

/* ------------------------------------------------------------------ */
/* GET /admin/auctions/:auctionId -> auction data + FULL bid history   */
/* ------------------------------------------------------------------ */
export const getAuctionWithBids = async (req, res) => {
    try {
        const { auctionId } = req.params;

        if (!mongoose.isValidObjectId(auctionId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid auction id",
            });
        }

        const auction = await Auction.findById(auctionId)
            .populate(farmerPopulate)
            .lean();

        if (!auction) {
            return res.status(404).json({
                success: false,
                message: "Auction not found",
            });
        }

        // newest bid first
        const bids = await BidHistory.find({ auction: auctionId })
            .sort({ createdAt: -1 })
            .populate("buyer", "name email")
            .lean();

        const amounts = bids.map((b) => b.amount);

        return res.status(200).json({
            success: true,
            auction: {
                ...auction,
                farmer: farmerInfo(auction),
                status: getStatus(auction),
            },
            bids,
            summary: {
                totalBids: bids.length,
                uniqueBidders: new Set(bids.map((b) => String(b.buyer?._id ?? b.buyer))).size,
                highestBid: amounts.length ? Math.max(...amounts) : null,
                firstBidAt: bids.length ? bids[bids.length - 1].createdAt : null,
                lastBidAt: bids.length ? bids[0].createdAt : null,
            },
        });
    } catch (error) {
        console.log("Admin auction details error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to load auction details",
        });
    }
};