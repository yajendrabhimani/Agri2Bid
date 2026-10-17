import mongoose from "mongoose";

const bidSchema = new mongoose.Schema(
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

bidSchema.index({ auction: 1, amount: -1 });

export const Bid = mongoose.model("Bid", bidSchema);