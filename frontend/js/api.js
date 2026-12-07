let currentUserProfile = null;
const authListeners = new Set();

class AppError extends Error {
    constructor(message, code = "") {
        super(message);
        this.name = "AppError";
        this.code = code;
    }
}

function getToken() {
    return localStorage.getItem(STORAGE_KEYS.token) || "";
}

function getCachedProfile() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.user) || "null"); }
    catch { return null; }
}

function setCachedProfile(profile) {
    currentUserProfile = profile || null;
    if (profile) localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(profile));
    else localStorage.removeItem(STORAGE_KEYS.user);
}

function notifyAuth() {
    authListeners.forEach(listener => listener(auth.currentUser));
    window.dispatchEvent(new Event("shopease-auth-changed"));
}

const auth = {
    get currentUser() {
        const profile = getUser();
        if (!getToken() || !profile) return null;
        return {
            uid: profile.uid || profile.id,
            email: profile.email || "",
            displayName: profile.name || ""
        };
    },
    onAuthStateChanged(listener) {
        authListeners.add(listener);
        listener(auth.currentUser);
        return () => authListeners.delete(listener);
    }
};

async function apiRequest(path, options = {}) {
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success === false) {
        throw new AppError(data.message || "Request failed.", String(response.status));
    }
    return data;
}

async function loadUserProfile() {
    if (!getToken()) {
        setCachedProfile(null);
        return null;
    }
    const data = await apiRequest("/api/profile/me");
    setCachedProfile(data.profile);
    return data.profile;
}

function getUser() {
    return currentUserProfile || getCachedProfile();
}
function isLoggedIn() {
    return Boolean(getToken() && getUser());
}
function isAdmin() {
    return Boolean(getUser() && getUser().role === "admin");
}

function showStatus(element, text, type = "") {
    if (!element) return;
    element.textContent = text || "";
    element.classList.remove("error", "success");
    if (type) element.classList.add(type);
}
function showLink(element, text, linkText, href) {
    showStatus(element, text);
    const link = document.createElement("a");
    link.href = href;
    link.textContent = linkText;
    element?.appendChild(link);
}
function loginLink(nextPage) {
    return `login.html?next=${encodeURIComponent(nextPage)}`;
}
function setBusy(form, busy) {
    const button = form?.querySelector("button[type='submit']");
    if (button) button.disabled = busy;
}
function getNextPage(fallback) {
    const next = new URLSearchParams(location.search).get("next");
    return /^[a-z0-9_-]+\.html$/i.test(next || "") ? next : fallback;
}
function formatPrice(value) {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: DEFAULT_CURRENCY }).format(Number(value) || 0);
}
function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}
function productId(product) { return product.id || product._id; }
function productName(product) { return product.name || product.title || "Product"; }
function productImageUrl(product) { return product.image_url || product.image || ""; }
function buildImage(product) {
    const url = productImageUrl(product);
    const box = document.createElement("div");
    box.className = "product-image-placeholder";
    if (!url) return box;
    const img = document.createElement("img");
    img.className = "product-image";
    img.src = url;
    img.alt = productName(product);
    img.loading = "lazy";
    img.onerror = () => img.replaceWith(box);
    return img;
}
function requireAdmin(loginPage = "admin_login.html") {
    if (!isLoggedIn() || !isAdmin()) {
        location.replace(loginPage);
        return false;
    }
    return true;
}
function handleAdminAuthError(error, loginPage = "admin_login.html") {
    if (error?.code === "401" || error?.code === "403") {
        location.replace(loginPage);
        return true;
    }
    return false;
}

async function loginUser(email, password) {
    const data = await apiRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
    });
    localStorage.setItem(STORAGE_KEYS.token, data.token);
    setCachedProfile(data.user);
    notifyAuth();
    return data.user;
}

async function registerUser(name, email, password) {
    await apiRequest("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, password })
    });
}

async function logoutUser() {
    localStorage.removeItem(STORAGE_KEYS.token);
    setCachedProfile(null);
    sessionStorage.removeItem("adminSession");
    notifyAuth();
}

async function getProducts() {
    const data = await apiRequest("/api/products");
    return data.products || [];
}
async function getProductById(id) {
    try {
        const data = await apiRequest(`/api/products/${encodeURIComponent(id)}`);
        return data.product;
    } catch (error) {
        if (error.code === "404") return null;
        throw error;
    }
}
async function addProduct(data) {
    const result = await apiRequest("/api/products", { method: "POST", body: JSON.stringify(data) });
    return result.productId;
}
async function updateProduct(id, data) {
    await apiRequest(`/api/products/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(data) });
}
async function deleteProduct(id) {
    await apiRequest(`/api/products/${encodeURIComponent(id)}`, { method: "DELETE" });
}
async function createOrder(data) {
    const result = await apiRequest("/api/orders", { method: "POST", body: JSON.stringify(data) });
    return result.orderId;
}
async function getMyOrders() {
    const data = await apiRequest("/api/orders/my-orders");
    return data.orders || [];
}
async function getAllOrders() {
    const data = await apiRequest("/api/orders");
    return data.orders || [];
}
async function setOrderStatus(id, status) {
    if (!ORDER_STATUSES.includes(status)) throw new AppError("Invalid order status.");
    await apiRequest(`/api/orders/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status })
    });
}

if (getToken()) {
    loadUserProfile()
        .catch(error => console.error("Could not load user profile:", error))
        .finally(notifyAuth);
}
