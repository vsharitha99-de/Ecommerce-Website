const express = require("express");
const Product = require("../models/Product");
const Order = require("../models/Order");
const User = require("../models/User");
const { verifyToken, requireAdmin } = require("../middleware/auth");

const router = express.Router();

router.use(verifyToken, requireAdmin);

router.get("/dashboard", async (req, res) => {
    try {
        const [totalProducts, totalOrders, totalUsers, orders] = await Promise.all([
            Product.countDocuments(),
            Order.countDocuments(),
            User.countDocuments(),
            Order.find()
        ]);

        const totalRevenue = orders
            .filter(order => order.status !== "cancelled")
            .reduce((total, order) => total + (Number(order.totalAmount) || 0), 0);

        const pendingOrders = orders.filter(order => order.status === "pending").length;

        res.json({
            success: true,
            dashboard: {
                totalProducts,
                totalOrders,
                totalUsers,
                pendingOrders,
                totalRevenue
            }
        });
    } catch (error) {
        console.error("Admin dashboard error:", error.message);
        res.status(500).json({ success: false, message: "Could not load dashboard statistics." });
    }
});

module.exports = router;
