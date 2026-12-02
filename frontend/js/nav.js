function readCartCount() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.cart) || "[]")
            .reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
    } catch { return 0; }
}
function updateCartCount() {
    document.querySelectorAll("#cartCount").forEach(el => el.textContent = readCartCount());
}
function refreshNav() {
    const loggedIn = isLoggedIn();
    const admin = isAdmin();
    const currentPage = location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll("[data-auth]").forEach(el => {
        const rule = el.dataset.auth;
        el.hidden = rule === "in" ? !loggedIn : rule === "out" ? loggedIn : rule === "admin" ? !admin : false;
    });
    document.querySelectorAll(".site-header nav a[href]").forEach(link => {
        if (link.getAttribute("href") === currentPage) link.setAttribute("aria-current", "page");
    });
    updateCartCount();
}
document.addEventListener("DOMContentLoaded", () => {
    refreshNav();
    document.getElementById("logoutLink")?.addEventListener("click", async event => {
        event.preventDefault();
        await logoutUser();
        location.href = "login.html";
    });
});
window.addEventListener("storage", refreshNav);
window.addEventListener("shopease-auth-changed", refreshNav);
window.addEventListener("shopease-cart-changed", updateCartCount);
