
const loginForm = document.getElementById("loginForm");

loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const message = document.getElementById("message");

    try {
        message.textContent = "Logging in...";
        message.style.color = "blue";

        const response = await fetch("http://localhost:5000/api/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email,
                password
            })
        });

        const data = await response.json();

        if (response.ok) {

            // Save authentication token
            localStorage.setItem("pawstopToken", data.token);

            // Save user information
            localStorage.setItem("pawstopUser", JSON.stringify(data.user));

            message.textContent = data.message;
            message.style.color = "green";

            // Redirect according to user role
            if (data.user.role === "driver") {

                message.textContent = "Checking your driver profile...";

                // Check whether the driver already has a profile
                const profileResponse = await fetch(
                    "http://localhost:5000/api/drivers/profile",
                    {
                        method: "GET",
                        headers: {
                            "Authorization": `Bearer ${data.token}`
                        }
                    }
                );

                if (profileResponse.ok) {

                    // Existing driver
                    message.textContent = "Welcome back! Opening your dashboard...";
                    message.style.color = "green";

                    setTimeout(() => {
                        window.location.href = "driver-dashboard.html";
                    }, 1000);

                } else if (profileResponse.status === 404) {

                    // New driver without a profile
                    message.textContent = "Please complete your driver profile.";
                    message.style.color = "green";

                    setTimeout(() => {
                        window.location.href = "driver.html";
                    }, 1000);

                } else {

                    // Profile check failed for another reason
                    throw new Error("Unable to check your driver profile. Please try again.");
                }

            } else {

                // Pet owners and other non-driver roles
                setTimeout(() => {
                    window.location.href = "dashboard.html";
                }, 1000);

            }

        } else {

            message.textContent = data.message;
            message.style.color = "red";

        }

    } catch (error) {

        console.error("Login error:", error);

        message.textContent =
            error.message || "Unable to connect to the server. Please try again.";

        message.style.color = "red";

    }
});
