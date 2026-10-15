import { z } from "zod";

export const createAuctionSchema = z.object({
    cropName: z.string().trim().min(2),
    category: z.enum(["grains", "vegetable", "fruits", "pulses", "other"]),
    quantity: z.coerce.number().positive("quentity must be a positive"),
    unit: z.enum(["kg", "quintal", "tonne"]),
    startingPrice: z.coerce.number().positive("price must be a positive"),
    location: z.string().trim().min(2, "location is required"),
    description: z.string().trim().min(2, "Description is required"),
    auctionEndTime: z.coerce.date(),
    variety: z.string().trim().optional(),
    harvestDate: z.coerce.date().optional(),



});