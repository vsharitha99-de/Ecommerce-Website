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
            const result = await auth.signInWithEmailAndPassword(email, password);
            const snap = await db.collection("users").doc(result.user.uid).get();
            const profile = snap.exists ? snap.data() : null;

            if (!profile || profile.role !== "admin") {
                await auth.signOut();
                setCachedProfile(null);
                sessionStorage.removeItem("adminSession");
                showStatus(message, "This account is not an admin. In Firestore, set this user's role to admin.", "error");
                setBusy(form, false);
                return;
            }

            const session = {
                uid: result.user.uid,
                email: result.user.email || email,
                name: profile.name || profile.displayName || "",
                role: "admin"
            };
            setCachedProfile(session);
            sessionStorage.setItem("adminSession", JSON.stringify(session));
            location.href = "dashboard.html";
        } catch (error) {
            const code = error?.code || "";
            const text = code === "auth/invalid-credential"
                || code === "auth/wrong-password"
                || code === "auth/user-not-found"
                || code === "auth/invalid-email"
                ? "Invalid admin email or password."
                : (error.message || "Could not sign in.");
            showStatus(message, text, "error");
            setBusy(form, false);
        }
    });
}
