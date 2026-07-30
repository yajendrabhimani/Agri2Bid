import express from 'express'
import { User } from '../models/user.js'
import { userLoginZodSchema } from '../zodValidation/user.zod.js'
import jwt from 'jsonwebtoken'
// import { success } from 'zod'    

export const loginUser = async (req, res) => {

    try {
        console.log("login data is ", req.body)

        const user = await User.create({ ...req.body })

        return res.status(202).json({
            success: true,
            user
        })
    }
    catch (error) {
        return res.status(404).json({
            success: false,
            error: error.message,
            stack: error.stack
        })
    }
}