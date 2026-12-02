let categoriesLoaded = false;
let latestRequest = 0;

function buildProductCard(product, message) {
    const card = document.createElement("article"); card.className = "product-card";
    const link = document.createElement("a");
    link.href = `product.html?id=${encodeURIComponent(productId(product))}`;
    link.appendChild(buildImage(product));
    const heading = document.createElement("h2");
    const titleLink = document.createElement("a"); titleLink.href = link.href;
    titleLink.textContent = productName(product); heading.appendChild(titleLink);
    const description = document.createElement("p"); description.className = "product-description";
    description.textContent = product.description || "Product details";
    const stock = document.createElement("p"); stock.className = "stock-note";
    const inStock = Number(product.stock) > 0;
    stock.textContent = inStock ? `${product.stock} in stock` : "Stock not specified";
    const bottom = document.createElement("div"); bottom.className = "product-card-bottom";
    const price = document.createElement("span"); price.className = "product-price"; price.textContent = formatPrice(product.price);
    const button = document.createElement("button"); button.className = "button"; button.type = "button";
    button.textContent = "Add to cart"; button.disabled = Number(product.stock) <= 0;
    button.addEventListener("click", () => {
        const result = addProductToCart(product);
        showStatus(message, result.added ? `${productName(product)} added to cart.` : result.reason, result.added ? "success" : "error");
    });
    bottom.append(price, button); card.append(link, heading, description, stock, bottom);
    return card;
}
function fillCategories(products) {
    const select = document.getElementById("categoryFilter");
    if (!select || categoriesLoaded) return;
    [...new Set(products.map(p => p.category).filter(Boolean))].sort().forEach(category => {
        const option = document.createElement("option"); option.value = category; option.textContent = category; select.appendChild(option);
    });
    categoriesLoaded = true;
}
async function loadProducts() {
    const grid = document.getElementById("productGrid");
    const message = document.getElementById("productsMessage");
    if (!grid) return;
    const request = ++latestRequest;
    try {
        const all = await getProducts();
        if (request !== latestRequest) return;
        fillCategories(all);
        const q = (document.getElementById("searchInput")?.value || "").trim().toLowerCase();
        const category = document.getElementById("categoryFilter")?.value || "";
        const products = all.filter(p =>
            (!category || p.category === category) &&
            (!q || `${productName(p)} ${p.description || ""} ${p.category || ""}`.toLowerCase().includes(q))
        );
        showStatus(message, products.length ? "" : "No matching products found.");
        grid.replaceChildren(...products.map(p => buildProductCard(p, message)));
    } catch (error) {
        showStatus(message, `Could not load products: ${error.message}`, "error");
        grid.replaceChildren();
    }
}
document.addEventListener("DOMContentLoaded", () => {
    let timer;
    document.getElementById("searchInput")?.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(loadProducts, 250); });
    document.getElementById("categoryFilter")?.addEventListener("change", loadProducts);
    document.getElementById("filterForm")?.addEventListener("submit", e => { e.preventDefault(); loadProducts(); });
    document.getElementById("clearFilters")?.addEventListener("click", () => {
        document.getElementById("searchInput").value = "";
        document.getElementById("categoryFilter").value = "";
        loadProducts();
    });
    loadProducts();
});
