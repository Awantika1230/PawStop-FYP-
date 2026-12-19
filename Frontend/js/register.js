
const registerForm = document.getElementById("registerForm");

const termsModal = document.getElementById("termsModal");
const termsScroll = document.getElementById("termsScroll");

const openTerms = document.getElementById("openTerms");
const closeTerms = document.getElementById("closeTerms");
const declineTerms = document.getElementById("declineTerms");
const agreeTerms = document.getElementById("agreeTerms");

const termsAcceptedCheckbox = document.getElementById("termsAccepted");
const scrollInstruction = document.getElementById("scrollInstruction");

let agreementAccepted = false;

// Open Terms popup
openTerms.addEventListener("click", function(event) {
    event.preventDefault();

    termsModal.hidden = false;

    // Start reading from the top
    termsScroll.scrollTop = 0;

    agreeTerms.disabled = true;

    scrollInstruction.textContent =
        "Please scroll to the bottom to enable the acceptance button.";

    checkScrollPosition();

    closeTerms.focus();
});

// Check whether user has reached the bottom
function checkScrollPosition() {

    const reachedBottom =
        termsScroll.scrollTop + termsScroll.clientHeight >=
        termsScroll.scrollHeight - 5;

    if (reachedBottom) {
        agreeTerms.disabled = false;

        scrollInstruction.textContent =
            "You have reached the end. You may now accept the agreement.";
    }
}

termsScroll.addEventListener("scroll", checkScrollPosition);

// Close popup without accepting
function closeTermsPopup() {
    termsModal.hidden = true;
}

closeTerms.addEventListener("click", closeTermsPopup);
declineTerms.addEventListener("click", closeTermsPopup);

// Accept agreement
agreeTerms.addEventListener("click", function() {

    agreementAccepted = true;

    termsAcceptedCheckbox.checked = true;

    closeTermsPopup();
});

// Close popup if user clicks outside the content
termsModal.addEventListener("click", function(event) {
    if (event.target === termsModal) {
        closeTermsPopup();
    }
});

// Registration form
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
        message.textContent = "Please select your account type.";
        message.style.color = "red";
        return;
    }

    // Check agreement acceptance
    if (!agreementAccepted || !termsAcceptedCheckbox.checked) {
        message.textContent =
            "Please read and accept the Guidelines & Terms of Agreement.";

        message.style.color = "red";

        return;
    }

    // Password validation
    const passwordPattern =
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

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

    // Send registration details
    try {

        message.textContent = "Registering...";
        message.style.color = "blue";

        const response = await fetch(
            "https://localhost:5000/api/auth/register",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    fullName,
                    email,
                    phone,
                    password,
                    role,
                    termsAccepted: agreementAccepted
                })
            }
        );

        const data = await response.json();

        if (response.ok) {

            message.textContent = data.message;
            message.style.color = "green";

            registerForm.reset();

            agreementAccepted = false;
            termsAcceptedCheckbox.checked = false;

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
