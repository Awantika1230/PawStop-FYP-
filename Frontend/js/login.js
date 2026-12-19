
const loginForm = document.getElementById("loginForm");

const termsModal = document.getElementById("termsModal");
const termsScroll = document.getElementById("termsScroll");
const agreeTerms = document.getElementById("agreeTerms");
const declineTerms = document.getElementById("declineTerms");
const closeTerms = document.getElementById("closeTerms");
const scrollInstruction = document.getElementById("scrollInstruction");

let loggedInToken = null;
let loggedInUser = null;

// Check whether the user has scrolled to the bottom
function checkScrollPosition() {

    const isAtBottom =
        termsScroll.scrollTop + termsScroll.clientHeight >=
        termsScroll.scrollHeight - 5;

    agreeTerms.disabled = !isAtBottom;

    if (isAtBottom) {
        scrollInstruction.textContent =
            "You can now accept the updated agreement.";
    } else {
        scrollInstruction.textContent =
            "Please scroll to the bottom to enable the acceptance button.";
    }
}

// Open Terms popup
function openTermsPopup() {

    termsModal.hidden = false;
    termsModal.style.display = "flex";

    termsScroll.scrollTop = 0;

    agreeTerms.disabled = true;

    checkScrollPosition();
}

// Close popup and cancel login
function cancelAgreement() {

    termsModal.hidden = true;
    termsModal.style.display = "none";

    localStorage.removeItem("pawstopToken");
    localStorage.removeItem("pawstopUser");

    loggedInToken = null;
    loggedInUser = null;

    document.getElementById("message").textContent =
        "You must accept the updated agreement to continue using PawStop.";

    document.getElementById("message").style.color = "red";
}

// Continue to the correct dashboard
async function continueToDashboard() {

    const message = document.getElementById("message");

    if (loggedInUser.role === "driver") {

        message.textContent = "Checking your driver profile...";
        message.style.color = "blue";

        const profileResponse = await fetch(
            "https://localhost:5000/api/drivers/profile",
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${loggedInToken}`
                }
            }
        );

        if (profileResponse.ok) {

            message.textContent =
                "Welcome back! Opening your dashboard...";

            setTimeout(() => {
                window.location.href = "driver-dashboard.html";
            }, 1000);

        } else if (profileResponse.status === 404) {

            message.textContent =
                "Please complete your driver profile.";

            setTimeout(() => {
                window.location.href = "driver.html";
            }, 1000);

        } else {

            throw new Error(
                "Unable to check your driver profile. Please try again."
            );
        }

    } else {

        message.textContent = "Opening your dashboard...";

        setTimeout(() => {
            window.location.href = "dashboard.html";
        }, 1000);
    }
}

// Scroll event
termsScroll.addEventListener("scroll", checkScrollPosition);

// Agree button
agreeTerms.addEventListener("click", async function() {

    if (!loggedInToken) {
        return;
    }

    try {

        agreeTerms.disabled = true;
        agreeTerms.textContent = "Saving...";

        const response = await fetch(
            "https://localhost:5000/api/auth/accept-terms",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${loggedInToken}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to save agreement.");
        }

        termsModal.hidden = true;
        termsModal.style.display = "none";

        agreeTerms.textContent = "I Agree";

        document.getElementById("message").textContent =
            "Agreement accepted successfully!";

        document.getElementById("message").style.color = "green";

        await continueToDashboard();

    } catch (error) {

        console.error("Agreement error:", error);

        document.getElementById("message").textContent = error.message;
        document.getElementById("message").style.color = "red";

        agreeTerms.disabled = false;
        agreeTerms.textContent = "I Agree";
    }
});

// Decline and close buttons
declineTerms.addEventListener("click", cancelAgreement);
closeTerms.addEventListener("click", cancelAgreement);


// Login form
loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const message = document.getElementById("message");

    try {

        message.textContent = "Logging in...";
        message.style.color = "blue";

        const response = await fetch(
            "https://localhost:5000/api/auth/login",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    password
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Login failed.");
        }

        loggedInToken = data.token;
        loggedInUser = data.user;

        localStorage.setItem("pawstopToken", data.token);
        localStorage.setItem(
            "pawstopUser",
            JSON.stringify(data.user)
        );

        message.textContent = data.message;
        message.style.color = "green";

        // Check whether the user needs to accept updated terms
        if (data.requiresAgreement === true) {

            openTermsPopup();
            return;
        }

        // User already accepted current agreement
        await continueToDashboard();

    } catch (error) {

        console.error("Login error:", error);

        message.textContent =
            error.message || "Unable to connect to the server.";

        message.style.color = "red";
    }
});
