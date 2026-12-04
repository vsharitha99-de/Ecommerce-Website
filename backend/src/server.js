
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const { db, auth } = require("./config/firebase");

// Import route files
const productRoutes = require("./routes/productRoutes");
const profileRoutes = require("./routes/profileRoutes");
const orderRoutes = require("./routes/orderRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Welcome route
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Ecommerce backend is running"
    });
});

// Health check
app.get("/health", (req, res) => {
    res.json({
        status: "OK"
    });
});

// Firebase connection test
app.get("/firebase-test", async (req, res) => {
    try {
        await db.listCollections();

        res.json({
            success: true,
            message: "Firebase Firestore connected successfully!",
            authentication: auth ? "Initialized" : "Not initialized"
        });

    } catch (error) {
        console.error("Firebase test error:", error.message);

        res.status(500).json({
            success: false,
            message: "Firebase connection failed"
        });
    }
});

// Connect API routes
app.use("/api/products", productRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);

// Handle unknown routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found."
    });
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});
