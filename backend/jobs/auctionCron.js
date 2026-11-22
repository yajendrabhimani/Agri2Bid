import cron from "node-cron";
import { Auction } from "../models/auction.js";
import { Bid } from "../models/bid.js";

export const startAuctionCron = () => {
    cron.schedule("* * * * *", async () => {
        try {
            // Find expired active auctions
            const expiredAuctions = await Auction.find({
                status: "active",
                auctionEndTime: { $lte: new Date() },
            });

            // Process each expired auction
            for (const auction of expiredAuctions) {

                // Find the highest bid
                const bidHistory = await Bid.findOne({
                    auction: auction._id,
                });

                const highestBid = bidHistory?.bids?.[0];

                if (highestBid) {
                    // Auction has bids: declare winner
                    auction.winner = highestBid.buyer;
                    auction.winningBid = highestBid.amount;
                    auction.status = "sold";
                } else {
                    // Auction has no bids: close without winner
                    auction.winner = null;
                    auction.winningBid = 0;
                    auction.status = "closed";
                }

                await auction.save();
            }

            console.log("Auction closing check completed");

        } catch (error) {
            console.error("Auction cron error:", error);
        }
    });
};