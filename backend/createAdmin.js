
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { connectDB } from "./config/db.js";
import { User } from "./models/user.js";

dotenv.config();

const createAdmin = async () => {
    try {
        await connectDB();

        const existingAdmin = await User.findOne({ role: "admin" });

        if (existingAdmin) {
            console.log("Admin account already exists!");
            process.exit(0);
        }

        const name = "Admin";
        const email = "admin@agri2bid.com";
        const password = "kathiyawad";

        const hashedPassword = await bcrypt.hash(password, 10);

        await User.create({
            name,
            email,
            password: hashedPassword,
            role: "admin",
        });

        console.log("Admin account created successfully!");
        console.log("Email:", email);
        console.log("Change the temporary password after first login.");

        process.exit(0);
    } catch (error) {
        console.log("Admin creation error:", error);
        process.exit(1);
    }
};

createAdmin();
