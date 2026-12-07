const mongoose = require("mongoose");

async function connectDb() {
    const uri = process.env.MONGODB_URI;

    if (!uri) {
        console.error("MONGODB_URI is missing. Add it to backend/.env before using the API.");
        return false;
    }

    await mongoose.connect(uri);
    console.log("MongoDB connected.");
    return true;
}

module.exports = { connectDb };
