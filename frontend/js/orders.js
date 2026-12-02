async function loadMyOrders() {
    const list = document.getElementById("ordersList");
    const message = document.getElementById("ordersMessage");
    if (!auth.currentUser) {
        showLink(message, "Please log in to view your orders.", "Log in", loginLink("orders.html"));
        return;
    }
    try {
        const orders = await getMyOrders();
        if (!orders.length) { showStatus(message, "You have not placed any orders yet."); list.replaceChildren(); return; }
        showStatus(message, "");
        list.replaceChildren(...orders.map(order => {
            const card = document.createElement("article"); card.className = "product-card";
            const heading = document.createElement("h2"); heading.textContent = `Order #${order.id.slice(-8).toUpperCase()}`;
            const date = document.createElement("p"); date.textContent = `Placed: ${formatDate(order.createdAt) || "—"}`;
            const status = document.createElement("p"); status.textContent = `Status: ${order.status || "pending"}`;
            const items = document.createElement("ul");
            (order.items || []).forEach(item => { const li = document.createElement("li"); li.textContent = `${item.name} × ${item.quantity} — ${formatPrice(item.subtotal)}`; items.appendChild(li); });
            const total = document.createElement("strong"); total.textContent = `Total: ${formatPrice(order.total)}`;
            card.append(heading, date, status, items, total); return card;
        }));
    } catch (error) { showStatus(message, `Could not load orders: ${error.message}`, "error"); }
}
document.addEventListener("DOMContentLoaded", () => {
    auth.onAuthStateChanged(user => { if (user) loadMyOrders(); else showLink(document.getElementById("ordersMessage"), "Please log in to view your orders.", "Log in", loginLink("orders.html")); });
});
