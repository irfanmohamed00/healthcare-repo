const dns = require("dns");
dns.setServers(["1.1.1.1", "1.0.0.1"]);

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const User = require("./models/User");

async function createOwner() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB connected");

        const existingOwner = await User.findOne({
            role: "owner",
        });

        if (existingOwner) {
            console.log("Owner account already exists.");
            process.exit(0);
        }

        const hashedPassword = await bcrypt.hash(
            "Owner@123",
            10
        );

        const owner = await User.create({
            name: "Owner",
            username: "owner",
            password: hashedPassword,
            role: "owner",
            isActive: true,
        });

        console.log("Owner created successfully");
        console.log("Username:", owner.username);
        console.log("Password: Owner@123");

        process.exit(0);

    } catch (error) {
        console.error("Error creating owner:", error);
        process.exit(1);
    }
}

createOwner();