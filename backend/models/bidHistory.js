import mongoose from "mongoose";

const bidHistorySchema = new mongoose.Schema(
    {
        auction: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Auction",
            required: true,
        },

        buyer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        amount: {
            type: Number,
            required: true,
            min: 0.01,
        },
    },
    {
        timestamps: true,
    }
);

export const BidHistory = mongoose.model(
    "BidHistory",
    bidHistorySchema
);