const API_BASE = "http://localhost:5000";

const STORAGE_KEYS = {
    cart: "shopease_cart",
    user: "shopease_user",
    token: "shopease_token"
};

const ORDER_STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"];
const DEFAULT_CURRENCY = "INR";
