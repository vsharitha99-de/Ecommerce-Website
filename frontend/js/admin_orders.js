const orderList = document.getElementById("orderList");
const ordersMessage = document.getElementById("ordersMessage");
const ORDER_STATUS_OPTIONS = ["pending", "processing", "shipped", "delivered", "cancelled"];

function textLine(text) { const p = document.createElement("p"); p.textContent = text; return p; }
function buildOrderCard(order) {
    const card = document.createElement("article"); card.className = "product-card";
    const heading = document.createElement("h3"); heading.textContent = `Order #${order.id.slice(-8).toUpperCase()}`;
    const address = order.shipping_address || {};
    const items = document.createElement("ul");
    (order.items || []).forEach(item => { const li = document.createElement("li"); li.textContent = `${item.name} × ${item.quantity} — ${formatPrice(item.subtotal)}`; items.appendChild(li); });
    card.append(heading, textLine(`Placed: ${formatDate(order.createdAt) || "—"}`),
        textLine(`Customer: ${address.full_name || "—"} · ${order.customerEmail || ""}`),
        textLine(`Ship to: ${[address.address,address.city,address.state,address.pincode].filter(Boolean).join(", ") || "—"}`),
        items, textLine(`Total: ${formatPrice(order.total)} · Payment: ${order.payment_method || "—"}`));
    const current = order.status || "pending";
    const select = document.createElement("select"); select.setAttribute("aria-label", "Order status");
    ORDER_STATUS_OPTIONS.forEach(value => { const opt = document.createElement("option"); opt.value = value; opt.textContent = value; opt.selected = value === current; select.appendChild(opt); });
    const save = document.createElement("button"); save.type = "button"; save.textContent = "Update status";
    const status = document.createElement("p"); status.className = "status-message"; status.setAttribute("role", "status");
    save.addEventListener("click", async () => {
        if (select.value === current) return showStatus(status, "Status is unchanged.");
        save.disabled = true;
        try { await setOrderStatus(order.id, select.value); showStatus(ordersMessage, "Order status updated.", "success"); await loadOrders(); }
        catch (error) { showStatus(status, error.message, "error"); save.disabled = false; }
    });
    card.append(textLine(`Current status: ${current}`), select, save, status);
    return card;
}
async function loadOrders() {
    if (!orderList) return;
    orderList.textContent = "Loading orders…";
    try {
        const orders = await getAllOrders();
        if (!orders.length) { orderList.textContent = "No orders have been placed yet."; return; }
        orderList.replaceChildren(...orders.map(buildOrderCard));
    } catch (error) { orderList.textContent = error.message; }
}
document.getElementById("refreshButton")?.addEventListener("click", () => { showStatus(ordersMessage, ""); loadOrders(); });
document.getElementById("logoutButton")?.addEventListener("click", async () => { await logoutUser(); location.href = "admin_login.html"; });
auth.onAuthStateChanged(async user => {
    if (!user) return location.replace("admin_login.html");
    const profile = await loadUserProfile(user);
    if (profile.role !== "admin") { await logoutUser(); return location.replace("admin_login.html"); }
    loadOrders();
});
