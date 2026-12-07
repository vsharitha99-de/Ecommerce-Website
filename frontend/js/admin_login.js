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
            const profile = await loginUser(email, password);

            if (!profile || profile.role !== "admin") {
                await logoutUser();
                showStatus(message, "This account is not an admin.", "error");
                setBusy(form, false);
                return;
            }

            const session = {
                uid: profile.uid,
                email: profile.email || email,
                name: profile.name || "",
                role: "admin"
            };
            setCachedProfile(session);
            sessionStorage.setItem("adminSession", JSON.stringify(session));
            location.href = "dashboard.html";
        } catch (error) {
            showStatus(message, error.message || "Could not sign in.", "error");
            setBusy(form, false);
        }
    });
}
