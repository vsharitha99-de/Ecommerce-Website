const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
    {
        productId: { type: String, required: true },
        name: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true, min: 1 },
        subtotal: { type: Number, required: true }
    },
    { _id: false }
);

const orderSchema = new mongoose.Schema(
    {
        ownerUid: { type: String, required: true, index: true },
        customerEmail: { type: String, default: "" },
        items: { type: [orderItemSchema], required: true },
        total: { type: Number, required: true },
        totalAmount: { type: Number, required: true },
        shipping_address: {
            full_name: String,
            phone: String,
            address: String,
            city: String,
            state: String,
            pincode: String
        },
        payment_method: { type: String, default: "" },
        status: {
            type: String,
            enum: ["pending", "processing", "shipped", "delivered", "cancelled"],
            default: "pending"
        }
    },
    { timestamps: true }
);

orderSchema.methods.toClient = function toClient() {
    return {
        id: this._id.toString(),
        ownerUid: this.ownerUid,
        customerEmail: this.customerEmail,
        items: this.items,
        total: this.total,
        totalAmount: this.totalAmount,
        shipping_address: this.shipping_address,
        payment_method: this.payment_method,
        status: this.status,
        createdAt: this.createdAt,
        updatedAt: this.updatedAt
    };
};

module.exports = mongoose.model("Order", orderSchema);
