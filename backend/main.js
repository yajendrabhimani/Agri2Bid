import "dotenv/config";
import express from 'express'
import { connectDB } from './config/db.js'

import mongoose from 'mongoose'
import { userRoute } from './routes/user.route.js'
import { auctionRoute } from './routes/auction.route.js'
import { buyerRoute } from "./routes/buyer.route.js";

import path from "path";
import cors from 'cors'
import { errorHandler } from "./middleware/errorHandler.js";
import { startAuctionCron } from "./jobs/auctionCron.js";
import adminRoute from "./routes/admin.route.js";

const app = express()
const port = 7000



connectDB()
startAuctionCron();

app.use(express.json())
app.use(cors())


app.use('/user', userRoute)
app.use("/admin", adminRoute);
app.use('/auction', auctionRoute)
app.use("/uploads", express.static(process.env.UPLOAD_DIR));
app.use("/buyer", buyerRoute);
app.use("/admin", adminRoute);

app.use(errorHandler);

app.get('/', (req, res) => {
    res.send('Hello World from agri2bid!')
})

app.use(cors({
    origin: (origin, cb) =>
        cb(null, !origin || /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+):5173$/.test(origin)),
    credentials: true,
}));

app.listen(port, () => {
    console.log(`Example app listening on port ${port}`)
})