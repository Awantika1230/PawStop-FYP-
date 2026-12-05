
const registerForm = document.getElementById("registerForm");

registerForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const fullName = document.getElementById("fullName").value.trim();
    const email = document.getElementById("email").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const role = document.getElementById("role").value;
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    const message = document.getElementById("message");

    // Check account type
    if (!role) {
        message.textContent = "Please select an account type.";
        message.style.color = "red";
        return;
    }

    const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

    // Password validation
    if (!passwordPattern.test(password)) {
        message.textContent =
            "Password must have at least 8 characters, one uppercase letter, one lowercase letter, one number and one special character.";
        message.style.color = "red";
        return;
    }

    // Confirm password validation
    if (password !== confirmPassword) {
        message.textContent = "Passwords do not match!";
        message.style.color = "red";
        return;
    }

    // Send registration details to backend
    try {
        message.textContent = "Registering...";
        message.style.color = "blue";

        const response = await fetch("http://localhost:5000/api/auth/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                fullName,
                email,
                phone,
                password,
                role
            })
        });

        const data = await response.json();

        if (response.ok) {
            message.textContent = data.message;
            message.style.color = "green";

            registerForm.reset();

        } else {
            message.textContent = data.message;
            message.style.color = "red";
        }

    } catch (error) {
        console.error("Registration error:", error);

        message.textContent =
            "Unable to connect to the server. Please try again.";
        message.style.color = "red";
    }
});
