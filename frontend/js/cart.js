// Cart is stored locally in this browser. Orders are saved to Firestore at checkout.
function getCart() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.cart) || "[]"); }
    catch { return []; }
}
function saveCart(cart) {
    localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
    window.dispatchEvent(new Event("shopease-cart-changed"));
}
function addProductToCart(product) {
    const id = productId(product);
    if (!id) return { added: false, reason: "Product ID is missing." };
    if (Number(product.stock) <= 0) return { added: false, reason: "This product is out of stock." };
    const cart = getCart();
    const existing = cart.find(item => String(item.id) === String(id));
    if (existing) existing.quantity += 1;
    else cart.push({
        id: String(id), name: productName(product), price: Number(product.price) || 0,
        image_url: productImageUrl(product), quantity: 1
    });
    saveCart(cart);
    return { added: true };
}
function changeCartQuantity(id, quantity) {
    const cart = getCart().map(item => item.id === id ? { ...item, quantity: Math.max(1, Number(quantity) || 1) } : item);
    saveCart(cart);
}
function removeCartItem(id) { saveCart(getCart().filter(item => item.id !== id)); }

function renderCart() {
    const container = document.getElementById("cartItems");
    if (!container) return;
    const message = document.getElementById("cartNotice");
    const cart = getCart();
    container.replaceChildren();
    if (!cart.length) {
        container.textContent = "Your cart is empty. Browse products to add items.";
        document.getElementById("cartTotal").textContent = formatPrice(0);
        document.getElementById("checkoutSection").hidden = true;
        return;
    }
    cart.forEach(item => {
        const row = document.createElement("article");
        row.className = "cart-item";
        const title = document.createElement("h3");
        title.textContent = item.name;
        const price = document.createElement("p");
        price.textContent = `${formatPrice(item.price)} each`;
        const quantity = document.createElement("input");
        quantity.type = "number"; quantity.min = "1"; quantity.step = "1";
        quantity.value = item.quantity; quantity.setAttribute("aria-label", `Quantity for ${item.name}`);
        quantity.addEventListener("change", () => { changeCartQuantity(item.id, quantity.value); renderCart(); });
        const remove = document.createElement("button");
        remove.type = "button"; remove.className = "button secondary"; remove.textContent = "Remove";
        remove.addEventListener("click", () => { removeCartItem(item.id); renderCart(); });
        const subtotal = document.createElement("strong");
        subtotal.textContent = formatPrice(item.price * item.quantity);
        row.append(title, price, quantity, subtotal, remove);
        container.appendChild(row);
    });
    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    document.getElementById("cartTotal").textContent = formatPrice(total);
    document.getElementById("checkoutSection").hidden = false;
    showStatus(message, "");
    const hint = document.getElementById("loginHint");
    if (!isLoggedIn()) showLink(hint, "Please log in before placing an order.", "Log in", loginLink("cart.html"));
    else showStatus(hint, "Cash on delivery is available.");
}

async function submitCheckout(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const message = document.getElementById("cartMessage");
    const button = document.getElementById("placeOrderButton");
    if (!auth.currentUser) {
        showLink(message, "Please log in to place your order.", "Log in", loginLink("cart.html"));
        return;
    }
    const cart = getCart();
    if (!cart.length) return showStatus(message, "Your cart is empty.", "error");
    const shipping_address = {
        full_name: document.getElementById("fullName").value.trim(),
        phone: document.getElementById("phone").value.trim(),
        address: document.getElementById("address").value.trim(),
        city: document.getElementById("city").value.trim(),
        state: document.getElementById("state").value.trim(),
        pincode: document.getElementById("pincode").value.trim()
    };
    if (Object.values(shipping_address).some(value => !value)) {
        return showStatus(message, "Please complete all shipping details.", "error");
    }
    button.disabled = true;
    showStatus(message, "Placing your order…");
    try {
        const items = cart.map(item => ({
            productId: item.id, name: item.name, price: Number(item.price),
            quantity: Number(item.quantity), subtotal: Number(item.price) * Number(item.quantity)
        }));
        const total = items.reduce((sum, item) => sum + item.subtotal, 0);
        const id = await createOrder({
            items, total, shipping_address,
            payment_method: document.getElementById("paymentMethod").value
        });
        saveCart([]);
        form.reset();
        renderCart();
        showStatus(message, `Order placed successfully. Your order number is ${id}.`, "success");
    } catch (error) {
        showStatus(message, error.message || "Could not place order.", "error");
    } finally { button.disabled = false; }
}

document.addEventListener("DOMContentLoaded", () => {
    renderCart();
    auth.onAuthStateChanged(() => renderCart());
    document.getElementById("checkoutForm")?.addEventListener("submit", submitCheckout);
});
