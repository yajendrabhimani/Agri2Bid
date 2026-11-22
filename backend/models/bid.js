
import mongoose from "mongoose";

const bidSchema = new mongoose.Schema(
    {
        auction: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Auction",
            required: true,
            unique: true,
        },

        bids: [
            {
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

                createdAt: {
                    type: Date,
                    default: Date.now,
                },
            },
        ],
        totalBids: {
            type: Number,
            default: 0,
            min: 0,
        },
    },


    {
        timestamps: true,
    }
);

export const Bid = mongoose.model("Bid", bidSchema);
