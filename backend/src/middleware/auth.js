const jwt = require("jsonwebtoken");
const User = require("../models/User");

function getSecret() {
    return process.env.JWT_SECRET || "dev-only-change-me";
}

async function verifyToken(req, res, next) {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication token is required."
            });
        }

        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, getSecret());
        const user = await User.findById(decoded.uid);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired authentication token."
            });
        }

        req.user = {
            uid: user._id.toString(),
            email: user.email,
            role: user.role
        };

        next();
    } catch (error) {
        console.error("Authentication error:", error.message);
        return res.status(401).json({
            success: false,
            message: "Invalid or expired authentication token."
        });
    }
}

function requireAdmin(req, res, next) {
    if (req.user?.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Administrator access required."
        });
    }

    next();
}

module.exports = {
    verifyToken,
    requireAdmin
};
