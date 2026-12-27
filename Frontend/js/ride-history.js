
const API_URL = "https://localhost:5000/api/rides";

const token = localStorage.getItem("pawstopToken");
const userData = localStorage.getItem("pawstopUser");

if (!token || !userData) {
    window.location.href = "login.html";
}

const user = JSON.parse(userData || "{}");

document.getElementById("welcomeUser").textContent =
    `Welcome, ${user.fullName || "User"}!`;

// Authentication headers
function getAuthHeaders() {
    return {
        Authorization: `Bearer ${token}`
    };
}

// Logout
document.getElementById("logoutBtn").addEventListener("click", function () {
    localStorage.removeItem("pawstopToken");
    localStorage.removeItem("pawstopUser");
    window.location.href = "login.html";
});

// Format date
function formatDate(dateValue) {
    if (!dateValue) return "Not specified";

    const date = new Date(dateValue);

    if (isNaN(date.getTime())) return "Not specified";

    return date.toLocaleString();
}

// Capitalise text
function formatText(value) {
    if (!value) return "Not specified";

    return String(value)
        .replace(/_/g, " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

// Load ride history

async function loadRideHistory() {
    const ridesContainer = document.getElementById("ridesContainer");

    ridesContainer.innerHTML =
        '<p class="loading-message">Loading your ride history...</p>';

    try {
        const response = await fetch(API_URL, {
            headers: getAuthHeaders()
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load ride history.");
        }

        // Backend returns requests, not rides
        const rides = data.requests || [];

        displayRides(rides);

    } catch (error) {
        console.error("Ride history error:", error);

        ridesContainer.innerHTML = `
            <div class="empty-state">
                <h2>Unable to load ride history</h2>
                <p>${error.message}</p>
                <p>Please refresh the page and try again.</p>
            </div>
        `;
    }
}


// Display rides

function displayRides(rides) {
    const ridesContainer = document.getElementById("ridesContainer");

    const selectedStatus =
        document.getElementById("statusFilter").value;

    const filteredRides = rides.filter(ride => {
        if (selectedStatus === "all") return true;

        return String(ride.status || "").toLowerCase() === selectedStatus;
    });

    ridesContainer.innerHTML = "";

    if (filteredRides.length === 0) {
        ridesContainer.innerHTML = `
            <div class="empty-state">
                <h2>No rides found 🐾</h2>
                <p>There are no ride requests matching this filter.</p>
                <a href="booking.html">Book a Ride</a>
            </div>
        `;
        return;
    }

    filteredRides.forEach(function (ride) {
        const card = document.createElement("article");
        card.className = "ride-card";

        const status = String(ride.status || "unknown").toLowerCase();

        const statusClass = [
            "pending", "accepted", "completed", "cancelled"
        ].includes(status) ? `status-${status}` : "status-default";

        // Header
        const header = document.createElement("div");
        header.className = "ride-card-header";

        const heading = document.createElement("div");

        const title = document.createElement("h2");
        title.textContent = `Ride Request #${ride.requestId}`;

        const date = document.createElement("p");
        date.className = "ride-date";
        date.textContent = `Requested: ${formatDate(ride.createdAt)}`;

        heading.appendChild(title);
        heading.appendChild(date);

        const statusBadge = document.createElement("span");
        statusBadge.className = `status ${statusClass}`;
        statusBadge.textContent = formatText(status);

        header.appendChild(heading);
        header.appendChild(statusBadge);
        card.appendChild(header);

        // Pickup and destination
        const details = document.createElement("div");
        details.className = "ride-details";

        details.appendChild(createDetailBox(
            "📍 Pickup Location",
            ride.pickupAddress
        ));

        details.appendChild(createDetailBox(
            "🏁 Destination",
            ride.destinationAddress
        ));

        card.appendChild(details);

        // Ride type and urgency
        const rideInfo = document.createElement("div");
        rideInfo.className = "ride-details";

        rideInfo.appendChild(createDetailBox(
            "🚗 Ride Type",
            formatText(ride.rideType)
        ));

        rideInfo.appendChild(createDetailBox(
            "⚡ Urgency",
            formatText(ride.urgencyLevel)
        ));

        card.appendChild(rideInfo);

        // Pets
        const petSection = document.createElement("div");
        petSection.className = "pet-list";

        const petHeading = document.createElement("h3");
        petHeading.textContent = "🐾 Travelling Pets";

        const petTags = document.createElement("div");
        petTags.className = "pet-tags";

        (ride.pets || []).forEach(function (pet) {
            const tag = document.createElement("span");
            tag.className = "pet-tag";
            tag.textContent = `${pet.petName} (${pet.species})`;

            petTags.appendChild(tag);
        });

        if (!ride.pets || ride.pets.length === 0) {
            petTags.textContent = "Pet details unavailable";
        }

        petSection.appendChild(petHeading);
        petSection.appendChild(petTags);
        card.appendChild(petSection);

        // Additional information
        const extra = document.createElement("div");
        extra.className = "ride-extra";

        const pickupTime = document.createElement("p");
        pickupTime.textContent =
            `Preferred Pickup: ${formatDate(ride.requestedPickupTime)}`;

        const instructions = document.createElement("p");
        instructions.textContent =
            `Special Instructions: ${ride.specialInstructions || "None"}`;

        extra.appendChild(pickupTime);
        extra.appendChild(instructions);

        card.appendChild(extra);

        // Cancel pending rides
        if (status === "pending") {
            const cancelButton = document.createElement("button");

            cancelButton.type = "button";
            cancelButton.className = "cancel-ride-btn";
            cancelButton.textContent = "Cancel Ride";

            cancelButton.addEventListener("click", function () {
                cancelRide(ride.requestId, cancelButton);
            });

            card.appendChild(cancelButton);
        }

        ridesContainer.appendChild(card);
    });
}

// Create detail box safely
function createDetailBox(label, value) {
    const box = document.createElement("div");
    box.className = "detail-box";

    const small = document.createElement("small");
    small.textContent = label;

    const paragraph = document.createElement("p");
    paragraph.textContent = value || "Not specified";

    box.appendChild(small);
    box.appendChild(paragraph);

    return box;
}

// Cancel ride
async function cancelRide(requestId, button) {
    const confirmed = confirm(
        "Are you sure you want to cancel this ride request?"
    );

    if (!confirmed) return;

    try {
        button.disabled = true;
        button.textContent = "Cancelling...";

        const response = await fetch(
            `${API_URL}/${requestId}/cancel`,
            {
                method: "PUT",
                headers: getAuthHeaders()
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to cancel ride.");
        }

        alert(data.message || "Ride cancelled successfully!");

        await loadRideHistory();

    } catch (error) {
        console.error("Cancel ride error:", error);

        alert(error.message);

        button.disabled = false;
        button.textContent = "Cancel Ride";
    }
}

// Filter rides
document.getElementById("statusFilter").addEventListener(
    "change",
    loadRideHistory
);

// Refresh button
document.getElementById("refreshBtn").addEventListener(
    "click",
    loadRideHistory
);

// Load rides when page opens
loadRideHistory();
