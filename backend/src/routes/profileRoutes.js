
const express = require("express");
const router = express.Router();

const { db, admin } = require("../config/firebase");
const { verifyToken } = require("../middleware/auth");

// GET logged-in user's profile
router.get("/me", verifyToken, async (req, res) => {
    try {
        const userRef = db.collection("users").doc(req.user.uid);
        const userDoc = await userRef.get();

        if (!userDoc.exists) {
            return res.status(404).json({
                success: false,
                message: "User profile not found."
            });
        }

        res.json({
            success: true,
            profile: {
                id: userDoc.id,
                ...userDoc.data()
            }
        });

    } catch (error) {
        console.error("Get profile error:", error.message);
        res.status(500).json({
            success: false,
            message: "Could not retrieve profile."
        });
    }
});

// UPDATE logged-in user's profile
router.put("/me", verifyToken, async (req, res) => {
    try {
        const { name, phone, address } = req.body;

        const updates = {
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        };

        if (name !== undefined) updates.name = name;
        if (phone !== undefined) updates.phone = phone;
        if (address !== undefined) updates.address = address;

        if (Object.keys(updates).length === 1) {
            return res.status(400).json({
                success: false,
                message: "No profile details provided."
            });
        }

        const userRef = db.collection("users").doc(req.user.uid);
        const userDoc = await userRef.get();

        if (!userDoc.exists) {
            return res.status(404).json({
                success: false,
                message: "User profile not found."
            });
        }

        await userRef.update(updates);

        res.json({
            success: true,
            message: "Profile updated successfully."
        });

    } catch (error) {
        console.error("Update profile error:", error.message);
        res.status(500).json({
            success: false,
            message: "Could not update profile."
        });
    }
});

module.exports = router;
