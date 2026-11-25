import cron from "node-cron";
import { Auction } from "../models/auction.js";
import { Bid } from "../models/bid.js";



export const startAuctionCron = () => {
    cron.schedule("* * * * *", async () => {
        try {
            const expiredAuctions = await Auction.find({
                status: "active",
                auctionEndTime: { $lte: new Date() },
                isDeleted: { $ne: true },
            });

            for (const auction of expiredAuctions) {
                const bidHistory = await Bid.findOne({
                    auction: auction._id,
                });

                const highestBid = bidHistory?.bids?.[0];

                if (highestBid) {
                    auction.winner = highestBid.buyer;
                    auction.winningBid = highestBid.amount;
                    auction.status = "sold";
                } else {
                    auction.winner = null;
                    auction.winningBid = 0;
                    auction.status = "closed";
                }

                await auction.save();
            }

            console.log("Auction closing check completed");
        } catch (error) {
            console.log("Auction cron error:", error);
        }
    });
};
