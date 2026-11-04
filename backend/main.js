import "dotenv/config";
import express from 'express'
import { connectDB } from './config/db.js'

import mongoose from 'mongoose'
import { userRoute } from './routes/user.route.js'
import { auctionRoute } from './routes/auction.route.js'

import path from "path";
import cors from 'cors'
import { errorHandler } from "./middleware/errorHandler.js";


const app = express()
const port = 3000



connectDB()

app.use(express.json())
app.use(cors())


app.use('/user', userRoute)
app.use('/auction', auctionRoute)
app.use("/uploads", express.static(process.env.UPLOAD_DIR));
app.use(errorHandler);

app.get('/', (req, res) => {
    res.send('Hello World from agri2bid!')
})

app.listen(port, () => {
    console.log(`Example app listening on port ${port}`)
})