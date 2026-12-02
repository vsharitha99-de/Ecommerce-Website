const productList = document.getElementById("productList");
const manageMessage = document.getElementById("manageMessage");
const refreshButton = document.getElementById("refreshButton");

function buildEditForm(product) {
    const form = document.createElement("form"); form.className = "product-edit-form";
    const fields = [
        ["name", "Product name", "text", product.name || ""],
        ["description", "Description", "text", product.description || ""],
        ["price", "Price", "number", product.price ?? 0],
        ["stock", "Stock", "number", product.stock ?? 0],
        ["category", "Category", "text", product.category || ""],
        ["image_url", "Image URL", "url", product.image_url || product.image || ""]
    ];
    fields.forEach(([id, labelText, type, value]) => {
        const label = document.createElement("label"); label.textContent = labelText;
        const input = document.createElement("input"); input.name = id; input.type = type; input.value = value;
        if (id === "price") { input.min = "0.01"; input.step = "0.01"; }
        if (id === "stock") { input.min = "0"; input.step = "1"; }
        label.appendChild(input); form.appendChild(label);
    });
    const save = document.createElement("button"); save.type = "submit"; save.textContent = "Save changes";
    const cancel = document.createElement("button"); cancel.type = "button"; cancel.textContent = "Cancel"; cancel.className = "secondary";
    cancel.addEventListener("click", loadProducts); form.append(save, cancel);
    form.addEventListener("submit", async event => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(form).entries());
        data.price = Number(data.price); data.stock = Number(data.stock);
        if (!data.name || !Number.isFinite(data.price) || data.price <= 0 || !Number.isInteger(data.stock) || data.stock < 0)
            return showStatus(manageMessage, "Check the product name, price and stock.", "error");
        save.disabled = true;
        try { await updateProduct(product.id, data); showStatus(manageMessage, "Product updated.", "success"); await loadProducts(); }
        catch (error) { showStatus(manageMessage, error.message, "error"); save.disabled = false; }
    });
    return form;
}
function buildProductCard(product) {
    const card = document.createElement("article"); card.className = "product-card";
    const title = document.createElement("h3"); title.textContent = productName(product);
    const description = document.createElement("p"); description.textContent = product.description || "No description";
    const price = document.createElement("p"); price.textContent = `Price: ${formatPrice(product.price)}`;
    const stock = document.createElement("p"); stock.textContent = `Stock: ${product.stock ?? "—"}`;
    const edit = document.createElement("button"); edit.type = "button"; edit.textContent = "Edit";
    const del = document.createElement("button"); del.type = "button"; del.className = "danger"; del.textContent = "Delete product";
    edit.addEventListener("click", () => card.replaceChildren(buildEditForm(product)));
    del.addEventListener("click", async () => {
        if (!confirm(`Delete ${productName(product)}?`)) return;
        del.disabled = true;
        try { await deleteProduct(product.id); showStatus(manageMessage, "Product deleted.", "success"); await loadProducts(); }
        catch (error) { showStatus(manageMessage, error.message, "error"); del.disabled = false; }
    });
    card.append(title, description, price, stock, edit, del); return card;
}
async function loadProducts() {
    if (!productList) return;
    productList.textContent = "Loading products…";
    try {
        const products = await getProducts();
        if (!products.length) { productList.textContent = "No products added yet."; return; }
        productList.replaceChildren(...products.map(buildProductCard));
    } catch (error) { productList.textContent = error.message; }
}
refreshButton?.addEventListener("click", () => { showStatus(manageMessage, ""); loadProducts(); });
document.getElementById("logoutButton")?.addEventListener("click", async () => { await logoutUser(); location.href = "admin_login.html"; });
auth.onAuthStateChanged(async user => {
    if (!user) return location.replace("admin_login.html");
    const profile = await loadUserProfile(user);
    if (profile.role !== "admin") { await logoutUser(); return location.replace("admin_login.html"); }
    loadProducts();
});
