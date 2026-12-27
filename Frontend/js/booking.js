
const API_URL = "https://localhost:5000/api";
const SERVER_URL = "https://localhost:5000";

// Check login
const token = localStorage.getItem("pawstopToken");
const userData = localStorage.getItem("pawstopUser");

if (!token || !userData) {
    window.location.href = "login.html";
}

const user = JSON.parse(userData || "{}");

// Display username
document.getElementById("welcomeUser").textContent =
    `Welcome, ${user.fullName || "User"}!`;

// Logout
document.getElementById("logoutBtn").addEventListener("click", function () {
    localStorage.removeItem("pawstopToken");
    localStorage.removeItem("pawstopUser");
    window.location.href = "login.html";
});

// Get authentication headers
function getAuthHeaders() {
    return {
        Authorization: `Bearer ${token}`
    };
}

// Display booking message
function showBookingMessage(message, type) {
    const bookingMessage = document.getElementById("bookingMessage");

    bookingMessage.textContent = message;
    bookingMessage.className = `booking-message ${type}`;
}

// Pet emoji
function getPetEmoji(species) {
    const emojis = {
        Dog: "🐶",
        Cat: "🐱",
        Rabbit: "🐰",
        Bird: "🐦"
    };

    return emojis[species] || "🐾";
}

// Load owner's pets
async function loadPets() {
    const petsContainer = document.getElementById("petsContainer");

    try {
        const response = await fetch(`${API_URL}/pets`, {
            headers: getAuthHeaders()
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load pets.");
        }

        petsContainer.innerHTML = "";

        if (!data.pets || data.pets.length === 0) {
            petsContainer.innerHTML = `
                <p>You have not added any pets yet.
                <a href="pets.html">Add a pet first</a>.</p>
            `;
            document.getElementById("bookRideBtn").disabled = true;
            return;
        }

        data.pets.forEach(function (pet) {
            const label = document.createElement("label");
            label.className = "pet-option";

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.name = "petIds";
            checkbox.value = pet.pet_id;

            const details = document.createElement("span");

            const name = document.createElement("strong");
            name.textContent = `${getPetEmoji(pet.species)} ${pet.pet_name}`;

            const species = document.createElement("small");
            species.textContent = pet.species;

            details.appendChild(name);
            details.appendChild(species);

            label.appendChild(checkbox);
            label.appendChild(details);

            petsContainer.appendChild(label);
        });

    } catch (error) {
        console.error("Load pets error:", error);

        petsContainer.textContent =
            "Unable to load your pets. Please refresh the page.";

        document.getElementById("bookRideBtn").disabled = true;
    }
}

// Submit booking
document.getElementById("bookingForm").addEventListener("submit", async function (event) {
    event.preventDefault();

    const selectedPets = Array.from(
        document.querySelectorAll('input[name="petIds"]:checked')
    ).map(function (checkbox) {
        return Number(checkbox.value);
    });

    const pickupAddress =
        document.getElementById("pickupAddress").value.trim();

    const destinationAddress =
        document.getElementById("destinationAddress").value.trim();

    const rideType =
        document.getElementById("rideType").value;

    const urgencyLevel =
        document.getElementById("urgencyLevel").value;

    const pickupTime =
        document.getElementById("pickupTime").value;

    const specialInstructions =
        document.getElementById("specialInstructions").value.trim();

    if (selectedPets.length === 0) {
        showBookingMessage("Please select at least one pet.", "error");
        return;
    }

    if (!pickupAddress || !destinationAddress) {
        showBookingMessage("Please enter both journey addresses.", "error");
        return;
    }

    const bookingData = {
        petIds: selectedPets,
        pickupAddress: pickupAddress,
        destinationAddress: destinationAddress,
        rideType: rideType,
        urgencyLevel: urgencyLevel,
        specialInstructions: specialInstructions
    };

    if (pickupTime) {
        bookingData.requestedPickupTime =
            new Date(pickupTime).toISOString();
    }

    const bookRideBtn = document.getElementById("bookRideBtn");

    try {
        bookRideBtn.disabled = true;
        bookRideBtn.textContent = "Submitting Booking...";

        showBookingMessage("Please wait while we submit your booking.", "");

        const response = await fetch(`${API_URL}/rides`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...getAuthHeaders()
            },
            body: JSON.stringify(bookingData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Booking could not be completed.");
        }

        showBookingMessage(
            data.message || "Your ride has been booked successfully!",
            "success"
        );

        document.getElementById("bookingForm").reset();

    } catch (error) {
        console.error("Booking error:", error);

        showBookingMessage(error.message, "error");

    } finally {
        bookRideBtn.disabled = false;
        bookRideBtn.textContent = "Confirm Ride Booking";
    }
});

// Load pets when page opens
loadPets();
