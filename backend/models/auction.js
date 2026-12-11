import mongoose from "mongoose";

const auctionSchema = new mongoose.Schema(
    {
        farmer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true

        },

        cropName: {
            type: String,
            required: true,
            trim: true,
        },

        category: {
            type: String,
            required: true,
            enum: ["grains", "vegetable", "fruits", "pulses", "Other"],
        },

        photos: {
            type: [String],
            required: true,
            validate: {
                validator: function (photos) {
                    return photos.length >= 3 && photos.length <= 5;
                },
                message: "upload between 3 and 5 photos",
            },
        },





        quantity: {
            type: Number,
            required: true,
            min: 0.01,
        },

        unit: {
            type: String,
            enum: ["kg", "quintal", "tonne"],
            required: true,
        },

        startingPrice: {
            type: Number,
            required: true,
            min: 0.01,
        },

        currentBid: {
            type: Number,
            default: 0
        },

        location: {
            type: String,
            required: true,
        },

        variety: {
            type: String,
            trim: true,
        },

        description: {
            type: String,
            required: true,
        },

        harvestDate: {
            type: Date,
        },

        auctionEndTime: {
            type: Date,
            required: true,
        },

        status: {
            type: String,
            enum: ["active", "closed", "sold"],
            default: "active",
        },

        isDeleted: {
            type: Boolean,
            default: false,
        },

        winner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },

        winningBid: {
            type: Number,
            default: 0,
        },

        completedAuctions: {
            type: Number,
            default: 0,
        },
    },

    {
        timestamps: true
    }
)


export const Auction = mongoose.model("Auction", auctionSchema);