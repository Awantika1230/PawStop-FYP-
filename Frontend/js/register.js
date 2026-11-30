
const registerForm = document.getElementById("registerForm");

registerForm.addEventListener("submit", function(event) {
    event.preventDefault();

    // Get values from the form
    const fullName = document.getElementById("fullName").value.trim();
    const email = document.getElementById("email").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    const message = document.getElementById("message");

    // Check password length
    // Strong password validation
    const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

    if (!passwordPattern.test(password)) {
        message.textContent =
            "Password must have at least 8 characters, one uppercase letter, one lowercase letter, one number and one special character.";

        message.style.color = "red";
        return;
    }

    // Check password confirmation
    if (password !== confirmPassword) {
        message.textContent = "Passwords do not match!";
        message.style.color = "red";
        return;
    }

    // Temporary success message
    message.textContent = "Form validation successful!";
    message.style.color = "green";

    console.log({
        fullName,
        email,
        phone
    });
});
