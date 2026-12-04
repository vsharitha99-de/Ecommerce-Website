
const express = require("express");
const router = express.Router();

const { db } = require("../config/firebase");
const { verifyToken, requireAdmin } = require("../middleware/auth");

// All routes in this file require administrator access
router.use(verifyToken, requireAdmin);

// GET admin dashboard statistics
router.get("/dashboard", async (req, res) => {
    try {
        const [productsSnapshot, ordersSnapshot, usersSnapshot] =
            await Promise.all([
                db.collection("products").get(),
                db.collection("orders").get(),
                db.collection("users").get()
            ]);

        const products = productsSnapshot.docs.map(doc => doc.data());
        const orders = ordersSnapshot.docs.map(doc => doc.data());

        const totalRevenue = orders
            .filter(order => order.status !== "cancelled")
            .reduce((total, order) => {
                return total + (Number(order.totalAmount) || 0);
            }, 0);

        const pendingOrders = orders.filter(
            order => order.status === "pending"
        ).length;

        res.json({
            success: true,
            dashboard: {
                totalProducts: productsSnapshot.size,
                totalOrders: ordersSnapshot.size,
                totalUsers: usersSnapshot.size,
                pendingOrders,
                totalRevenue
            }
        });

    } catch (error) {
        console.error("Admin dashboard error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not load dashboard statistics."
        });
    }
});

module.exports = router;
