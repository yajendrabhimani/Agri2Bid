import { configDotenv } from 'dotenv'
import express from 'express'
import { connectDB } from './config/db.js'
import dotenv from "dotenv"
import mongoose from 'mongoose'
import { userRoute } from './routes/user.route.js'
import cors from 'cors'

const app = express()
const port = 3000

dotenv.config()

connectDB()

app.use(express.json())
app.use(cors())

app.use('/user', userRoute)

app.get('/', (req, res) => {
    res.send('Hello World from agri2bid!')
})

app.listen(port, () => {
    console.log(`Example app listening on port ${port}`)
})