const express = require("express");
const Order = require("../models/Order");
const Product = require("../models/Product");
const { verifyToken, requireAdmin } = require("../middleware/auth");

const router = express.Router();
const allowedStatuses = ["pending", "processing", "shipped", "delivered", "cancelled"];

router.post("/", verifyToken, async (req, res) => {
    try {
        const items = Array.isArray(req.body.items) ? req.body.items : [];
        const shipping = req.body.shipping_address || {};

        if (!items.length) {
            return res.status(400).json({ success: false, message: "Your cart is empty." });
        }

        const requiredAddress = ["full_name", "phone", "address", "city", "state", "pincode"];
        if (requiredAddress.some(field => !String(shipping[field] || "").trim())) {
            return res.status(400).json({ success: false, message: "Please complete all shipping details." });
        }

        const orderItems = [];
        for (const item of items) {
            const quantity = Number(item.quantity);
            if (!Number.isInteger(quantity) || quantity < 1) {
                return res.status(400).json({ success: false, message: "Each item needs a valid quantity." });
            }

            const product = await Product.findById(item.productId);
            if (!product) {
                return res.status(404).json({ success: false, message: "A product in the cart was not found." });
            }
            if (product.stock < quantity) {
                return res.status(400).json({ success: false, message: `${product.name} does not have enough stock.` });
            }

            product.stock -= quantity;
            await product.save();

            orderItems.push({
                productId: product._id.toString(),
                name: product.name,
                price: product.price,
                quantity,
                subtotal: product.price * quantity
            });
        }

        const total = orderItems.reduce((sum, item) => sum + item.subtotal, 0);
        const order = await Order.create({
            ownerUid: req.user.uid,
            customerEmail: req.user.email,
            items: orderItems,
            total,
            totalAmount: total,
            shipping_address: shipping,
            payment_method: req.body.payment_method || "",
            status: "pending"
        });

        res.status(201).json({
            success: true,
            message: "Order placed successfully.",
            orderId: order._id.toString(),
            order: order.toClient()
        });
    } catch (error) {
        console.error("Place order error:", error.message);
        res.status(500).json({ success: false, message: "Could not place the order." });
    }
});

router.get("/my-orders", verifyToken, async (req, res) => {
    try {
        const orders = await Order.find({ ownerUid: req.user.uid }).sort({ createdAt: -1 });
        res.json({ success: true, orders: orders.map(order => order.toClient()) });
    } catch (error) {
        console.error("Get customer orders error:", error.message);
        res.status(500).json({ success: false, message: "Could not retrieve orders." });
    }
});

router.get("/", verifyToken, requireAdmin, async (req, res) => {
    try {
        const orders = await Order.find().sort({ createdAt: -1 });
        res.json({ success: true, orders: orders.map(order => order.toClient()) });
    } catch (error) {
        console.error("Get all orders error:", error.message);
        res.status(500).json({ success: false, message: "Could not retrieve orders." });
    }
});

router.patch("/:id/status", verifyToken, requireAdmin, async (req, res) => {
    try {
        const { status } = req.body;
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid order status." });
        }

        const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true });
        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found." });
        }

        res.json({ success: true, message: "Order status updated successfully." });
    } catch (error) {
        console.error("Update order status error:", error.message);
        res.status(500).json({ success: false, message: "Could not update order status." });
    }
});

module.exports = router;
