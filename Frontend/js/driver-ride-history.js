
const API_URL = "https://localhost:5000/api/drivers/ride-history";
const STATUS_API_URL = "https://localhost:5000/api/drivers/ride-requests";

const token = localStorage.getItem("pawstopToken");
const userData = localStorage.getItem("pawstopUser");

// Check login
if (!token || !userData) {
    window.location.href = "login.html";
}

const user = JSON.parse(userData || "{}");

// Welcome message
document.getElementById("welcomeUser").textContent =
    `Welcome, ${user.fullName || "Driver"}!`;

// Authentication headers
function getAuthHeaders() {
    return {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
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

// Format text
function formatText(value) {
    if (!value) return "Not specified";

    return String(value)
        .replace(/_/g, " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

// Load driver ride history
async function loadRideHistory() {
    const ridesContainer = document.getElementById("ridesContainer");

    ridesContainer.innerHTML =
        '<p class="loading-message">Loading your ride history...</p>';

    try {
        const response = await fetch(API_URL, {
            method: "GET",
            headers: getAuthHeaders()
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Unable to load ride history."
            );
        }

        const rides = data.rides || [];

        displayRides(rides);

    } catch (error) {
        console.error("Driver ride history error:", error);

        ridesContainer.innerHTML = `
            <div class="empty-state">
                <h2>Unable to load ride history</h2>
                <p class="error-message">${escapeHTML(error.message)}</p>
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
                <p>You don't have any rides matching this filter.</p>
            </div>
        `;
        return;
    }

    filteredRides.forEach(ride => {
        const card = document.createElement("article");
        card.className = "ride-card";

        const status = String(ride.status || "unknown").toLowerCase();
       
        const statusClass = [
            "accepted",
            "in_progress",
            "completed",
            "cancelled"
        ].includes(status) ? `status-${status}` : "status-default";

        // Card header
        const header = document.createElement("div");
        header.className = "ride-card-header";

        const heading = document.createElement("div");

        const title = document.createElement("h2");
        title.textContent = `Ride Request #${ride.request_id}`;

        const date = document.createElement("p");
        date.className = "ride-date";
        date.textContent =
            `Requested: ${formatDate(ride.created_at)}`;

        heading.appendChild(title);
        heading.appendChild(date);

        const badge = document.createElement("span");
        badge.className = `status ${statusClass}`;
        badge.textContent = formatText(status);

        header.appendChild(heading);
        header.appendChild(badge);

        card.appendChild(header);

        // Pickup and destination
        const locations = document.createElement("div");
        locations.className = "ride-details";

        locations.appendChild(createDetailBox(
            "📍 Pickup Location",
            ride.pickup_address
        ));

        locations.appendChild(createDetailBox(
            "🏁 Destination",
            ride.destination_address
        ));

        card.appendChild(locations);

        // Ride type and urgency
        const rideInfo = document.createElement("div");
        rideInfo.className = "ride-details";

        rideInfo.appendChild(createDetailBox(
            "🚗 Ride Type",
            formatText(ride.ride_type)
        ));

        rideInfo.appendChild(createDetailBox(
            "⚡ Urgency",
            formatText(ride.urgency_level)
        ));

        card.appendChild(rideInfo);

        // Owner information
        const ownerSection = document.createElement("div");
        ownerSection.className = "owner-section";

        const ownerHeading = document.createElement("h3");
        ownerHeading.textContent = "👤 Pet Owner";

        const ownerName = document.createElement("p");
        ownerName.textContent =
            `Name: ${ride.owner_name || "Not available"}`;

        const ownerPhone = document.createElement("p");
        ownerPhone.textContent =
            `Phone: ${ride.owner_phone || "Not available"}`;

        ownerSection.appendChild(ownerHeading);
        ownerSection.appendChild(ownerName);
        ownerSection.appendChild(ownerPhone);

        card.appendChild(ownerSection);

        // Pet information
        const petSection = document.createElement("div");
        petSection.className = "pet-list";

        const petHeading = document.createElement("h3");
        petHeading.textContent = "🐾 Travelling Pets";

        const petTags = document.createElement("div");
        petTags.className = "pet-tags";

        (ride.pets || []).forEach(pet => {
            const tag = document.createElement("span");
            tag.className = "pet-tag";

            tag.textContent =
                `${pet.pet_name} (${pet.species})`;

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
            `Preferred Pickup: ${formatDate(ride.requested_pickup_time)}`;

        const instructions = document.createElement("p");
        instructions.textContent =
            `Special Instructions: ${ride.special_instructions || "None"}`;

        extra.appendChild(pickupTime);
        extra.appendChild(instructions);

        card.appendChild(extra);

        // Ride status action buttons
        const actionSection = document.createElement("div");
        actionSection.className = "ride-actions";

        if (status === "accepted") {
           
            const startButton = document.createElement("button");
            startButton.className = "ride-action-btn start-ride-btn";
            startButton.textContent = "Start Ride";

            startButton.addEventListener("click", () => {
                updateRideStatus(ride.request_id, "start", startButton);
            });

            actionSection.appendChild(startButton);
        }

        if (status === "in_progress") {
            const completeButton = document.createElement("button");
            completeButton.className = "ride-action-btn complete-ride-btn";
            completeButton.textContent = "Complete Ride";

            completeButton.addEventListener("click", () => {
                updateRideStatus(ride.request_id, "complete", completeButton);
            });

            actionSection.appendChild(completeButton);
        }

        if (status === "completed") {
            const completedMessage = document.createElement("p");
            completedMessage.className = "completed-message";
            completedMessage.textContent = "✓ This ride has been completed.";

            actionSection.appendChild(completedMessage);
        }

        if (actionSection.children.length > 0) {
            card.appendChild(actionSection);
        }

        ridesContainer.appendChild(card);
    });
}

// Update ride status
async function updateRideStatus(rideId, action, button) {
    const actionName = action === "start" ? "start this ride" : "complete this ride";

    const confirmed = window.confirm(
        `Are you sure you want to ${actionName}?`
    );

    if (!confirmed) return;

    const originalText = button.textContent;

    button.disabled = true;
    button.textContent = "Updating...";

    try {
        const response = await fetch(
            `${STATUS_API_URL}/${rideId}/${action}`,
            {
                method: "PATCH",
                headers: getAuthHeaders()
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Unable to update ride status."
            );
        }

        alert(data.message);

        // Reload ride history to display the new status
        await loadRideHistory();

    } catch (error) {
        console.error("Ride status update error:", error);

        alert(error.message);

        button.disabled = false;
        button.textContent = originalText;
    }
}

// Create detail box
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

// Escape error messages before displaying them
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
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
