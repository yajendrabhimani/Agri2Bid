
import { User } from "../models/user.js";
import { Auction } from "../models/auction.js";

export const getAdminDashboardStats = async (req, res) => {
    try {
        // 1. Total non-deleted auctions
        const totalAuctions = await Auction.countDocuments({
            isDeleted: { $ne: true },
        });

        // 2. Registered farmers
        const registeredFarmers = await User.countDocuments({
            role: "farmer",
        });

        // 3. Registered buyers
        const registeredBuyers = await User.countDocuments({
            role: "buyer",
        });

        const now = new Date();

        const ongoingAuctions = await Auction.countDocuments({
            isDeleted: { $ne: true },
            auctionEndTime: { $gt: now },
        });

        const istNow = new Date(
            now.toLocaleString("en-US", {
                timeZone: "Asia/Kolkata",
            })
        );

        const day = istNow.getDay();

        istNow.setDate(
            istNow.getDate() - (day === 0 ? 6 : day - 1)
        );

        istNow.setHours(0, 0, 0, 0);

        const startOfWeek = new Date(
            istNow.getTime() - (5.5 * 60 * 60 * 1000)
        );

        const auctionTrends = await Auction.aggregate([
            {
                $match: {
                    isDeleted: { $ne: true },
                    createdAt: { $gte: startOfWeek, $lte: now },
                },
            },
            {
                $group: {
                    _id: {
                        $dayOfWeek: "$createdAt",
                    },
                    total: { $sum: 1 },
                },
            },
        ]);

        const weeklyAuctionTrends = [
            { day: "Monday", total: 0 },
            { day: "Tuesday", total: 0 },
            { day: "Wednesday", total: 0 },
            { day: "Thursday", total: 0 },
            { day: "Friday", total: 0 },
            { day: "Saturday", total: 0 },
            { day: "Sunday", total: 0 },
        ];

        auctionTrends.forEach((item) => {
            const index = item._id === 1 ? 6 : item._id - 2;
            weeklyAuctionTrends[index].total = item.total;
        });

        return res.status(200).json({
            success: true,
            dashboard: {
                ongoing: ongoingAuctions,
                totalAuctions,
                registeredFarmers,
                registeredBuyers,
                weeklyAuctionTrends,
            },
        });

    } catch (error) {
        console.log("Admin dashboard stats error:", error);
        throw error;
    }
};
