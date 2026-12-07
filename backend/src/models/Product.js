const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        description: { type: String, default: "" },
        category: { type: String, default: "" },
        image_url: { type: String, default: "" },
        price: { type: Number, required: true, min: 0 },
        stock: { type: Number, required: true, min: 0 }
    },
    { timestamps: true }
);

productSchema.methods.toClient = function toClient() {
    return {
        id: this._id.toString(),
        name: this.name,
        description: this.description,
        category: this.category,
        image_url: this.image_url,
        price: this.price,
        stock: this.stock,
        createdAt: this.createdAt,
        updatedAt: this.updatedAt
    };
};

module.exports = mongoose.model("Product", productSchema);
