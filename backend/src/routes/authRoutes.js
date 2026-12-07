const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const router = express.Router();

function signToken(user) {
    return jwt.sign(
        { uid: user._id.toString(), role: user.role },
        process.env.JWT_SECRET || "dev-only-change-me",
        { expiresIn: "7d" }
    );
}

router.post("/register", async (req, res) => {
    try {
        const name = String(req.body.name || "").trim();
        const email = String(req.body.email || "").trim().toLowerCase();
        const password = String(req.body.password || "");

        if (!name || !email || password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Name, a valid email, and a password of at least 8 characters are required."
            });
        }

        const existing = await User.findOne({ email });
        if (existing) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        const user = await User.create({
            name,
            email,
            password: await bcrypt.hash(password, 10),
            role: "customer"
        });

        res.status(201).json({
            success: true,
            message: "Account created. Please log in.",
            user: user.toProfile()
        });
    } catch (error) {
        console.error("Register error:", error.message);
        res.status(500).json({
            success: false,
            message: "Could not create the account."
        });
    }
});

router.post("/login", async (req, res) => {
    try {
        const email = String(req.body.email || "").trim().toLowerCase();
        const password = String(req.body.password || "");
        const user = await User.findOne({ email });

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        res.json({
            success: true,
            token: signToken(user),
            user: user.toProfile()
        });
    } catch (error) {
        console.error("Login error:", error.message);
        res.status(500).json({
            success: false,
            message: "Could not sign in."
        });
    }
});

module.exports = router;
