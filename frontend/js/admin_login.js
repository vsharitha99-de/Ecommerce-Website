const form = document.getElementById("adminLoginForm");

if (form) {
    const message = document.getElementById("loginMessage");

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        setBusy(form, true);
        showStatus(message, "Checking admin credentials…");

        try {
            const snapshot = await db.collection("admin")
                .where("email", "==", email)
                .where("password", "==", password)
                .where("role", "==", "admin")
                .get();

            if (snapshot.empty) {
                showStatus(message, "Invalid admin email or password.", "error");
                setBusy(form, false);
                return;
            }

            const adminData = snapshot.docs[0].data();

            setCachedProfile({
                email: adminData.email,
                password: adminData.password,
                role: "admin"
            });

            location.href = "dashboard.html";

        } catch (error) {
            showStatus(message, error.message, "error");
            setBusy(form, false);
        }
    });
}