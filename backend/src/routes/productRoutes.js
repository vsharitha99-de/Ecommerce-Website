const express = require("express");
const Product = require("../models/Product");
const { verifyToken, requireAdmin } = require("../middleware/auth");

const router = express.Router();

router.get("/", async (req, res) => {
    try {
        const products = await Product.find().sort({ createdAt: -1 });
        res.json({
            success: true,
            products: products.map(product => product.toClient())
        });
    } catch (error) {
        console.error("Get products error:", error.message);
        res.status(500).json({ success: false, message: "Could not fetch products." });
    }
});

router.get("/:id", async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found." });
        }
        res.json({ success: true, product: product.toClient() });
    } catch (error) {
        console.error("Get product error:", error.message);
        res.status(500).json({ success: false, message: "Could not fetch product." });
    }
});

router.post("/", verifyToken, requireAdmin, async (req, res) => {
    try {
        const { name, description, category, image_url, price, stock } = req.body;
        if (!name || price === undefined || stock === undefined) {
            return res.status(400).json({
                success: false,
                message: "Name, price and stock are required."
            });
        }

        const numericPrice = Number(price);
        const numericStock = Number(stock);
        if (!Number.isFinite(numericPrice) || numericPrice < 0 ||
            !Number.isInteger(numericStock) || numericStock < 0) {
            return res.status(400).json({
                success: false,
                message: "Price and stock must be valid non-negative numbers."
            });
        }

        const product = await Product.create({
            name,
            description: description || "",
            category: category || "",
            image_url: image_url || "",
            price: numericPrice,
            stock: numericStock
        });

        res.status(201).json({
            success: true,
            message: "Product added successfully.",
            productId: product._id.toString()
        });
    } catch (error) {
        console.error("Add product error:", error.message);
        res.status(500).json({ success: false, message: "Could not add product." });
    }
});

router.put("/:id", verifyToken, requireAdmin, async (req, res) => {
    try {
        const { name, description, category, image_url, price, stock } = req.body;
        const updates = {};

        if (name !== undefined) updates.name = name;
        if (description !== undefined) updates.description = description;
        if (category !== undefined) updates.category = category;
        if (image_url !== undefined) updates.image_url = image_url;

        if (price !== undefined) {
            const numericPrice = Number(price);
            if (!Number.isFinite(numericPrice) || numericPrice < 0) {
                return res.status(400).json({ success: false, message: "Price must be a non-negative number." });
            }
            updates.price = numericPrice;
        }

        if (stock !== undefined) {
            const numericStock = Number(stock);
            if (!Number.isInteger(numericStock) || numericStock < 0) {
                return res.status(400).json({ success: false, message: "Stock must be a non-negative integer." });
            }
            updates.stock = numericStock;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ success: false, message: "No product fields provided to update." });
        }

        const product = await Product.findByIdAndUpdate(req.params.id, updates, { new: true });
        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found." });
        }

        res.json({ success: true, message: "Product updated successfully." });
    } catch (error) {
        console.error("Update product error:", error.message);
        res.status(500).json({ success: false, message: "Could not update product." });
    }
});

router.delete("/:id", verifyToken, requireAdmin, async (req, res) => {
    try {
        const product = await Product.findByIdAndDelete(req.params.id);
        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found." });
        }
        res.json({ success: true, message: "Product deleted successfully." });
    } catch (error) {
        console.error("Delete product error:", error.message);
        res.status(500).json({ success: false, message: "Could not delete product." });
    }
});

module.exports = router;
