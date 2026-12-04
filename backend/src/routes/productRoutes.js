
const express = require("express");
const router = express.Router();

const { db, admin } = require("../config/firebase");
const { verifyToken, requireAdmin } = require("../middleware/auth");

// GET all products
router.get("/", async (req, res) => {
    try {
        const snapshot = await db.collection("products").get();

        const products = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        res.json({
            success: true,
            products
        });

    } catch (error) {
        console.error("Get products error:", error.message);
        res.status(500).json({
            success: false,
            message: "Could not fetch products."
        });
    }
});

// GET one product
router.get("/:id", async (req, res) => {
    try {
        const doc = await db.collection("products")
            .doc(req.params.id)
            .get();

        if (!doc.exists) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        res.json({
            success: true,
            product: { id: doc.id, ...doc.data() }
        });

    } catch (error) {
        console.error("Get product error:", error.message);
        res.status(500).json({
            success: false,
            message: "Could not fetch product."
        });
    }
});

// ADD product (admin only)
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

        const product = {
            name,
            description: description || "",
            category: category || "",
            image_url: image_url || "",
            price: numericPrice,
            stock: numericStock,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        };

        const ref = await db.collection("products").add(product);

        res.status(201).json({
            success: true,
            message: "Product added successfully.",
            productId: ref.id
        });

    } catch (error) {
        console.error("Add product error:", error.message);
        res.status(500).json({
            success: false,
            message: "Could not add product."
        });
    }
});

// UPDATE product (admin only)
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
                return res.status(400).json({
                    success: false,
                    message: "Price must be a non-negative number."
                });
            }
            updates.price = numericPrice;
        }

        if (stock !== undefined) {
            const numericStock = Number(stock);
            if (!Number.isInteger(numericStock) || numericStock < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Stock must be a non-negative integer."
                });
            }
            updates.stock = numericStock;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No product fields provided to update."
            });
        }

        updates.updatedAt = admin.firestore.FieldValue.serverTimestamp();

        const ref = db.collection("products").doc(req.params.id);
        const doc = await ref.get();

        if (!doc.exists) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        await ref.update(updates);

        res.json({
            success: true,
            message: "Product updated successfully."
        });

    } catch (error) {
        console.error("Update product error:", error.message);
        res.status(500).json({
            success: false,
            message: "Could not update product."
        });
    }
});

// DELETE product (admin only)
router.delete("/:id", verifyToken, requireAdmin, async (req, res) => {
    try {
        const ref = db.collection("products").doc(req.params.id);
        const doc = await ref.get();

        if (!doc.exists) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        await ref.delete();

        res.json({
            success: true,
            message: "Product deleted successfully."
        });

    } catch (error) {
        console.error("Delete product error:", error.message);
        res.status(500).json({
            success: false,
            message: "Could not delete product."
        });
    }
});

module.exports = router;
