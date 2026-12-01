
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
            // Save the authentication token
            localStorage.setItem("pawstopToken", data.token);

            // Save user information
            localStorage.setItem("pawstopUser", JSON.stringify(data.user));

            message.textContent = data.message;
            message.style.color = "green";

            // Redirect to home page after successful login
            setTimeout(() => {
                window.location.href = "dashboard.html";
            }, 1500);

        } else {
            message.textContent = data.message;
            message.style.color = "red";
        }

    } catch (error) {
        console.error("Login error:", error);

        message.textContent =
            "Unable to connect to the server. Please try again.";
        message.style.color = "red";
    }
});
