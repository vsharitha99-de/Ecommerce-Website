
const { auth, db } = require("../config/firebase");

// Verify Firebase user login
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

        const decodedToken = await auth.verifyIdToken(token);

        req.user = decodedToken;

        next();

    } catch (error) {
        console.error("Authentication error:", error.message);

        return res.status(401).json({
            success: false,
            message: "Invalid or expired authentication token."
        });
    }
}

// Verify administrator role from Firestore
async function requireAdmin(req, res, next) {
    try {
        const userDoc = await db.collection("users")
            .doc(req.user.uid)
            .get();

        if (!userDoc.exists || userDoc.data().role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Administrator access required."
            });
        }

        next();

    } catch (error) {
        console.error("Admin verification error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not verify administrator access."
        });
    }
}

module.exports = {
    verifyToken,
    requireAdmin
};
