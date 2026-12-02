// Shared Firebase/Firestore helpers. Load firebase-init.js and config.js first.
let currentUserProfile = null;

class AppError extends Error {
    constructor(message, code = "") {
        super(message);
        this.name = "AppError";
        this.code = code;
    }
}

function getCurrentUser() {
    return auth.currentUser;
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

async function loadUserProfile(user = auth.currentUser) {
    if (!user) {
        setCachedProfile(null);
        return null;
    }
    const ref = db.collection("users").doc(user.uid);
    const snap = await ref.get();
    let profile;
    if (snap.exists) {
        profile = { uid: user.uid, email: user.email || "", ...snap.data() };
    } else {
        profile = { uid: user.uid, email: user.email || "", name: user.displayName || "", role: "customer" };
        await ref.set(profile, { merge: true });
    }
    setCachedProfile(profile);
    return profile;
}

function getUser() {
    return currentUserProfile || getCachedProfile();
}
function isLoggedIn() {
    return Boolean(auth.currentUser);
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
    const date = value?.toDate ? value.toDate() : new Date(value);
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
    if (!auth.currentUser || !isAdmin()) {
        location.replace(loginPage);
        return false;
    }
    return true;
}
function handleAdminAuthError(error, loginPage = "admin_login.html") {
    if (error?.code === "permission-denied" || error?.code === "unauthenticated") {
        location.replace(loginPage);
        return true;
    }
    return false;
}

async function logoutUser() {
    await auth.signOut();
    setCachedProfile(null);
}

async function getProducts() {
    const snap = await db.collection("products").get();
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
        .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
}
async function getProductById(id) {
    const snap = await db.collection("products").doc(String(id)).get();
    return snap.exists ? { id: snap.id, ...snap.data() } : null;
}
async function addProduct(data) {
    const ref = await db.collection("products").add({
        ...data, price: Number(data.price), stock: Number(data.stock),
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    return ref.id;
}
async function updateProduct(id, data) {
    await db.collection("products").doc(String(id)).update({
        ...data, price: Number(data.price), stock: Number(data.stock),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
}
async function deleteProduct(id) {
    await db.collection("products").doc(String(id)).delete();
}
async function createOrder(data) {
    const ref = await db.collection("orders").add({
        ...data,
        ownerUid: auth.currentUser.uid,
        customerEmail: auth.currentUser.email || "",
        status: "pending",
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    return ref.id;
}
async function getMyOrders() {
    const snap = await db.collection("orders").where("ownerUid", "==", auth.currentUser.uid).get();
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
        .sort((a,b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
}
async function getAllOrders() {
    const snap = await db.collection("orders").get();
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
        .sort((a,b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
}
async function setOrderStatus(id, status) {
    if (!ORDER_STATUSES.includes(status)) throw new AppError("Invalid order status.");
    await db.collection("orders").doc(String(id)).update({ status, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
}

// Keep navigation in sync with Firebase Auth, including after a page refresh.
auth.onAuthStateChanged(async user => {
    try { await loadUserProfile(user); }
    catch (error) { console.error("Could not load user profile:", error); }
    window.dispatchEvent(new Event("shopease-auth-changed"));
});
