async function loadProductDetails() {
    const message = document.getElementById("productMessage");
    const container = document.getElementById("productDetails");
    const id = new URLSearchParams(location.search).get("id");
    if (!id) return showStatus(message, "No product was selected.", "error");
    try {
        const product = await getProductById(id);
        if (!product) return showStatus(message, "Product not found.", "error");
        const media = document.createElement("div"); media.className = "product-detail-media";
        media.appendChild(buildImage(product));
        const info = document.createElement("div"); info.className = "product-detail-info";
        const title = document.createElement("h1"); title.textContent = productName(product);
        const category = document.createElement("p"); category.textContent = product.category || "";
        const price = document.createElement("h2"); price.textContent = formatPrice(product.price);
        const description = document.createElement("p"); description.textContent = product.description || "No description available.";
        const stock = document.createElement("p"); stock.textContent = Number(product.stock) > 0 ? `${product.stock} in stock` : "Stock not specified";
        const button = document.createElement("button"); button.className = "button"; button.type = "button"; button.textContent = "Add to cart";
        button.disabled = Number(product.stock) <= 0;
        const status = document.createElement("p"); status.className = "message"; status.setAttribute("role", "status");
        button.addEventListener("click", () => {
            const result = addProductToCart(product);
            showStatus(status, result.added ? "Added to your cart." : result.reason, result.added ? "success" : "error");
        });
        const cartLink = document.createElement("a"); cartLink.href = "cart.html"; cartLink.className = "detail-cart-link"; cartLink.textContent = "View cart";
        info.append(title, category, price, description, stock, button, cartLink, status);
        container.replaceChildren(media, info); showStatus(message, "");
    } catch (error) { showStatus(message, `Could not load this product: ${error.message}`, "error"); }
}
document.addEventListener("DOMContentLoaded", loadProductDetails);
