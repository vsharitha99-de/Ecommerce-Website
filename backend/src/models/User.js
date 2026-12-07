const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        password: { type: String, required: true },
        phone: { type: String, default: "" },
        address: { type: String, default: "" },
        role: { type: String, enum: ["customer", "admin"], default: "customer" }
    },
    { timestamps: true }
);

userSchema.methods.toProfile = function toProfile() {
    return {
        id: this._id.toString(),
        uid: this._id.toString(),
        name: this.name,
        email: this.email,
        phone: this.phone || "",
        address: this.address || "",
        role: this.role
    };
};

module.exports = mongoose.model("User", userSchema);
