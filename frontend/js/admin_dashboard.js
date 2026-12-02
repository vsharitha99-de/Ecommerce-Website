
const productForm = document.getElementById("productForm");
const productMessage = document.getElementById("productMessage");
const totalProducts = document.getElementById("totalProducts");

async function refreshDashboardCount() {
    try {
        const products = await getProducts();

        if (totalProducts) {
            totalProducts.textContent = products.length;
        }
    } catch (error) {
        showStatus(productMessage, error.message, "error");
    }
}

async function checkAdminAccess() {
    const adminSession = sessionStorage.getItem("adminSession");

    if (!adminSession) {
        location.replace("admin_login.html");
        return false;
    }

    try {
        const admin = JSON.parse(adminSession);

        if (!admin.email || admin.role !== "admin") {
            throw new Error("Invalid admin session.");
        }

        const snapshot = await db.collection("admin")
            .where("email", "==", admin.email)
            .where("role", "==", "admin")
            .get();

        if (snapshot.empty) {
            sessionStorage.removeItem("adminSession");
            setCachedProfile(null);
            location.replace("admin_login.html");
            return false;
        }

        setCachedProfile({
            email: admin.email,
            role: "admin"
        });

        await refreshDashboardCount();

        return true;

    } catch (error) {
        sessionStorage.removeItem("adminSession");
        setCachedProfile(null);
        console.error("Admin verification failed:", error);
        location.replace("admin_login.html");
        return false;
    }
}

if (productForm) {
    productForm.addEventListener("submit", async event => {
        event.preventDefault();

        const adminSession = sessionStorage.getItem("adminSession");

        if (!adminSession) {
            return location.replace("admin_login.html");
        }

        const data = {
            name: document.getElementById("name").value.trim(),
            description: document.getElementById("description").value.trim(),
            price: Number(document.getElementById("price").value),
            stock: Number(document.getElementById("stock").value),
            category: document.getElementById("category").value.trim(),
            image_url: document.getElementById("image_url").value.trim()
        };

        if (
            !data.name ||
            !Number.isFinite(data.price) ||
            data.price <= 0 ||
            !Number.isInteger(data.stock) ||
            data.stock < 0
        ) {
            return showStatus(
                productMessage,
                "Enter a product name, valid price and whole-number stock.",
                "error"
            );
        }

        const button = productForm.querySelector("button[type='submit']");

        button.disabled = true;
        showStatus(productMessage, "Adding product…");

        try {
            await addProduct(data);

            productForm.reset();

            showStatus(
                productMessage,
                "Product added successfully.",
                "success"
            );

            await refreshDashboardCount();

        } catch (error) {
            showStatus(productMessage, error.message, "error");
        } finally {
            button.disabled = false;
        }
    });
}

document.getElementById("logoutButton")?.addEventListener("click", () => {
    sessionStorage.removeItem("adminSession");
    setCachedProfile(null);
    location.replace("admin_login.html");
});

checkAdminAccess();
