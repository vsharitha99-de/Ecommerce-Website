const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;


const loginForm = document.getElementById("loginForm");

if (loginForm) {
    const message = document.getElementById("loginMessage");

    loginForm.addEventListener("submit", async event => {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        if (!EMAIL_PATTERN.test(email)) {
            return showStatus(message, "Enter a valid email address.", "error");
        }

        if (!password) {
            return showStatus(message, "Enter your password.", "error");
        }

        setBusy(loginForm, true);
        showStatus(message, "Signing in…");

        try {
            const profile = await loginUser(email, password);

            if (profile?.role === "admin") {
                sessionStorage.setItem("adminSession", JSON.stringify({
                    uid: profile.uid,
                    email: profile.email || email,
                    name: profile.name || "",
                    role: "admin"
                }));
                location.href = "admin/dashboard.html";
                return;
            }

            location.href = getNextPage("index.html");

        } catch (error) {
            showStatus(message, error.message || "Could not sign in.", "error");
            setBusy(loginForm, false);
        }
    });
}


const registerForm = document.getElementById("registerForm");
if (registerForm) {
    const message = document.getElementById("registerMessage");
    registerForm.addEventListener("submit", async event => {
        event.preventDefault();
        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        if (!name) return showStatus(message, "Enter your name.", "error");
        if (!EMAIL_PATTERN.test(email)) return showStatus(message, "Enter a valid email address.", "error");
        if (password.length < 8) return showStatus(message, "Password must contain at least 8 characters.", "error");
        setBusy(registerForm, true);
        showStatus(message, "Creating your account…");
        try {
            await registerUser(name, email, password);
            showStatus(message, "Account created. Please log in.", "success");
            registerForm.reset();
            setTimeout(() => location.href = "login.html", 1000);
        } catch (error) {
            showStatus(message, error.message || "Could not create the account.", "error");
            setBusy(registerForm, false);
        }
    });
}
