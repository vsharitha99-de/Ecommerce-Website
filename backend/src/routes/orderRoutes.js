
const express = require("express");
const router = express.Router();

const { db, admin } = require("../config/firebase");
const { verifyToken, requireAdmin } = require("../middleware/auth");

// GET orders belonging to the logged-in customer
router.get("/my-orders", verifyToken, async (req, res) => {
    try {
        const snapshot = await db.collection("orders")
            .where("ownerUid", "==", req.user.uid)
            .get();

        const orders = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        orders.sort((a, b) => {
            const dateA = a.createdAt?.toDate?.()?.getTime() || 0;
            const dateB = b.createdAt?.toDate?.()?.getTime() || 0;
            return dateB - dateA;
        });

        res.json({
            success: true,
            orders
        });

    } catch (error) {
        console.error("Get customer orders error:", error.message);
        res.status(500).json({
            success: false,
            message: "Could not retrieve orders."
        });
    }
});

// GET all orders (admin only)
router.get("/", verifyToken, requireAdmin, async (req, res) => {
    try {
        const snapshot = await db.collection("orders").get();

        const orders = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        orders.sort((a, b) => {
            const dateA = a.createdAt?.toDate?.()?.getTime() || 0;
            const dateB = b.createdAt?.toDate?.()?.getTime() || 0;
            return dateB - dateA;
        });

        res.json({
            success: true,
            orders
        });

    } catch (error) {
        console.error("Get all orders error:", error.message);
        res.status(500).json({
            success: false,
            message: "Could not retrieve orders."
        });
    }
});

// UPDATE order status (admin only)
router.patch("/:id/status", verifyToken, requireAdmin, async (req, res) => {
    try {
        const { status } = req.body;

        const allowedStatuses = [
            "pending",
            "processing",
            "shipped",
            "delivered",
            "cancelled"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status."
            });
        }

        const orderRef = db.collection("orders").doc(req.params.id);
        const orderDoc = await orderRef.get();

        if (!orderDoc.exists) {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        await orderRef.update({
            status,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        res.json({
            success: true,
            message: "Order status updated successfully."
        });

    } catch (error) {
        console.error("Update order status error:", error.message);
        res.status(500).json({
            success: false,
            message: "Could not update order status."
        });
    }
});

module.exports = router;
