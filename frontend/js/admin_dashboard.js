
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

function waitForAuthUser() {
    if (auth.currentUser) return Promise.resolve(auth.currentUser);
    return new Promise(resolve => {
        const unsubscribe = auth.onAuthStateChanged(user => {
            unsubscribe();
            resolve(user);
        });
    });
}

async function checkAdminAccess() {
    try {
        const user = await waitForAuthUser();
        if (!user) {
            location.replace("admin_login.html");
            return false;
        }

        const snap = await db.collection("users").doc(user.uid).get();
        const profile = snap.exists ? snap.data() : null;

        if (!profile || profile.role !== "admin") {
            sessionStorage.removeItem("adminSession");
            setCachedProfile(null);
            location.replace("admin_login.html");
            return false;
        }

        const session = {
            uid: user.uid,
            email: user.email || profile.email || "",
            name: profile.name || profile.displayName || "",
            role: "admin"
        };
        setCachedProfile(session);
        sessionStorage.setItem("adminSession", JSON.stringify(session));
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

document.getElementById("logoutButton")?.addEventListener("click", async () => {
    sessionStorage.removeItem("adminSession");
    await logoutUser();
    location.replace("admin_login.html");
});

checkAdminAccess();
