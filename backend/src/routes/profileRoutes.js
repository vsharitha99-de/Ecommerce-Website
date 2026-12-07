const express = require("express");
const User = require("../models/User");
const { verifyToken } = require("../middleware/auth");

const router = express.Router();

router.get("/me", verifyToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.uid);
        if (!user) {
            return res.status(404).json({ success: false, message: "User profile not found." });
        }
        res.json({ success: true, profile: user.toProfile() });
    } catch (error) {
        console.error("Get profile error:", error.message);
        res.status(500).json({ success: false, message: "Could not retrieve profile." });
    }
});

router.put("/me", verifyToken, async (req, res) => {
    try {
        const updates = {};
        if (req.body.name !== undefined) updates.name = req.body.name;
        if (req.body.phone !== undefined) updates.phone = req.body.phone;
        if (req.body.address !== undefined) updates.address = req.body.address;

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ success: false, message: "No profile details provided." });
        }

        const user = await User.findByIdAndUpdate(req.user.uid, updates, { new: true });
        if (!user) {
            return res.status(404).json({ success: false, message: "User profile not found." });
        }

        res.json({ success: true, message: "Profile updated successfully.", profile: user.toProfile() });
    } catch (error) {
        console.error("Update profile error:", error.message);
        res.status(500).json({ success: false, message: "Could not update profile." });
    }
});

module.exports = router;
