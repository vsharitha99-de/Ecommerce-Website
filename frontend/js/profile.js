function addDetail(list, label, value) {
    const term = document.createElement("dt"); term.textContent = label;
    const desc = document.createElement("dd"); desc.textContent = value || "—";
    list.append(term, desc);
}
document.addEventListener("DOMContentLoaded", () => {
    const message = document.getElementById("profileMessage");
    const details = document.getElementById("profileDetails");
    const actions = document.getElementById("profileActions");
    auth.onAuthStateChanged(async user => {
        if (!user) { showLink(message, "Please log in to view your profile.", "Log in", loginLink("profile.html")); return; }
        try {
            const profile = await loadUserProfile(user);
            showStatus(message, "");
            details.replaceChildren();
            addDetail(details, "Name", profile.name || user.displayName);
            addDetail(details, "Email", user.email);
            addDetail(details, "Account type", profile.role === "admin" ? "Administrator" : "Customer");
            actions.hidden = false;
        } catch (error) { showStatus(message, `Could not load your profile: ${error.message}`, "error"); }
    });
    document.getElementById("profileLogout")?.addEventListener("click", async () => { await logoutUser(); location.href = "login.html"; });
});
