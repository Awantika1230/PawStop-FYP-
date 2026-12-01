// Check whether the user is logged in
const token = localStorage.getItem("pawstopToken");
const userData = localStorage.getItem("pawstopUser");

// Redirect to login if no authentication details exist
if (!token || !userData) {
    window.location.href = "login.html";
} else {
    // Display the logged-in user's name
    const user = JSON.parse(userData);

    const welcomeUser = document.getElementById("welcomeUser");

    if (welcomeUser) {
        welcomeUser.textContent = `Welcome, ${user.fullName}!`;
    }
}

// Logout functionality
const logoutBtn = document.getElementById("logoutBtn");

logoutBtn.addEventListener("click", function() {
    // Remove saved login information
    localStorage.removeItem("pawstopToken");
    localStorage.removeItem("pawstopUser");

    // Redirect to login page
    window.location.href = "login.html";
});
