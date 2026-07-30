import express from 'express'
import { loginUser } from '../controller/user.controller.js';

const userRoute = express.Router();

// userRoute.post('/', registerUser)

userRoute.post('/login', loginUser)

export { userRoute } 
