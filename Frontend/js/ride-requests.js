
// ==========================================
// PawStop - Driver Ride Requests
// ==========================================

// Check login status
const token = localStorage.getItem("pawstopToken");
const userData = localStorage.getItem("pawstopUser");

if (!token || !userData) {
    window.location.href = "login.html";
}

// API base URL
const API_URL = "https://localhost:5000/api/drivers";

// HTML elements
const requestsList = document.getElementById("requestsList");
const loadingMessage = document.getElementById("loadingMessage");
const errorMessage = document.getElementById("errorMessage");
const emptyMessage = document.getElementById("emptyMessage");

const requestCount = document.getElementById("requestCount");
const urgentCount = document.getElementById("urgentCount");

const refreshBtn = document.getElementById("refreshBtn");
const logoutBtn = document.getElementById("logoutBtn");


// ==========================================
// Display Logged-in Driver
// ==========================================

try {
    const user = JSON.parse(userData);

    document.getElementById("welcomeUser").textContent =
        `Welcome, ${user.fullName}!`;

} catch (error) {
    console.error("User information error:", error);

    localStorage.removeItem("pawstopToken");
    localStorage.removeItem("pawstopUser");

    window.location.href = "login.html";
}


// ==========================================
// Logout
// ==========================================

logoutBtn.addEventListener("click", () => {

    localStorage.removeItem("pawstopToken");
    localStorage.removeItem("pawstopUser");

    window.location.href = "login.html";

});


// ==========================================
// Load Available Ride Requests
// ==========================================

async function loadRideRequests() {

    loadingMessage.hidden = false;
    errorMessage.hidden = true;
    emptyMessage.hidden = true;

    requestsList.innerHTML = "";

    refreshBtn.disabled = true;

    loadingMessage.textContent =
        "Loading suitable ride requests...";

    try {

        const response = await fetch(
            `${API_URL}/ride-requests`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Unable to load ride requests."
            );
        }

        const requests = result.requests || [];

        loadingMessage.hidden = true;

        requestCount.textContent = requests.length;

        urgentCount.textContent = requests.filter(
            request => request.urgencyLevel === "urgent"
        ).length;

        if (requests.length === 0) {

            emptyMessage.hidden = false;

            return;
        }

        requests.forEach(request => {

            const card = createRequestCard(request);

            requestsList.appendChild(card);

        });

        console.log("Ride requests loaded successfully.", requests);

    } catch (error) {

        console.error("Ride request loading error:", error);

        loadingMessage.hidden = true;

        errorMessage.textContent = error.message;
        errorMessage.hidden = false;

    } finally {

        refreshBtn.disabled = false;

    }

}


// ==========================================
// Create Ride Request Card
// ==========================================

function createRequestCard(request) {

    const card = document.createElement("article");

    card.className = "request-card";

    const urgencyClass =
        request.urgencyLevel === "urgent" ? "urgent" : "";

    const urgencyText =
        request.urgencyLevel === "urgent"
            ? "Urgent Request"
            : "Normal Request";

    const petsHTML = request.pets.map(pet => {

        return `
            <div class="pet-item">

                <p class="pet-name">
                    🐾 ${escapeHTML(pet.petName)}
                </p>

                <div class="pet-grid">

                    <div class="pet-detail">
                        <span>Species</span>
                        <strong>${escapeHTML(pet.species)}</strong>
                    </div>

                    <div class="pet-detail">
                        <span>Breed</span>
                        <strong>${escapeHTML(pet.breed || "Not specified")}</strong>
                    </div>

                    <div class="pet-detail">
                        <span>Size</span>
                        <strong>${escapeHTML(pet.size || "Not specified")}</strong>
                    </div>

                    <div class="pet-detail">
                        <span>Weight</span>
                        <strong>${escapeHTML(pet.weightKg || "Not specified")} kg</strong>
                    </div>

                </div>

                ${pet.specialRequirements ? `
                    <p class="special-instructions">
                        <strong>Special Requirements:</strong>
                        ${escapeHTML(pet.specialRequirements)}
                    </p>
                ` : ""}

            </div>
        `;

    }).join("");

    const pickupTime = request.requestedPickupTime
        ? formatDate(request.requestedPickupTime)
        : "Flexible";

    card.innerHTML = `

        <div class="request-header">

            <h2>Request #${request.requestId}</h2>

            <span class="urgency-badge ${urgencyClass}">
                ${urgencyText}
            </span>

        </div>

        <div class="ride-details">

            <div class="ride-detail">
                <span>Pet Owner</span>
                <strong>${escapeHTML(request.ownerName)}</strong>
            </div>

            <div class="ride-detail">
                <span>Pickup Location</span>
                <strong>📍 ${escapeHTML(request.pickupAddress)}</strong>
            </div>

            <div class="ride-detail">
                <span>Destination</span>
                <strong>🏁 ${escapeHTML(request.destinationAddress)}</strong>
            </div>

            <div class="ride-detail">
                <span>Ride Type</span>
                <strong>${escapeHTML(request.rideType)}</strong>
            </div>

            <div class="ride-detail">
                <span>Requested Pickup Time</span>
                <strong>${escapeHTML(pickupTime)}</strong>
            </div>

        </div>

        <div class="pet-section">

            <h3>Pet Information (${request.pets.length})</h3>

            ${petsHTML}

        </div>

        ${request.specialInstructions ? `
            <div class="special-instructions">
                <strong>Owner's Instructions:</strong>
                ${escapeHTML(request.specialInstructions)}
            </div>
        ` : ""}

        <div class="request-actions">

            <button class="accept-btn" data-action="accept">
                Accept Request
            </button>

            <button class="reject-btn" data-action="reject">
                Reject Request
            </button>

        </div>

    `;

    // Accept button
    card.querySelector('[data-action="accept"]')
        .addEventListener("click", () => {

            respondToRequest(request.requestId, "accept", card);

        });

    // Reject button
    card.querySelector('[data-action="reject"]')
        .addEventListener("click", () => {

            respondToRequest(request.requestId, "reject", card);

        });

    return card;

}


// ==========================================
// Accept or Reject Ride Request
// ==========================================

async function respondToRequest(requestId, action, card) {

    const actionText =
        action === "accept" ? "accept" : "reject";

    const confirmed = confirm(
        `Are you sure you want to ${actionText} ride request #${requestId}?`
    );

    if (!confirmed) {
        return;
    }

    const buttons = card.querySelectorAll("button");

    buttons.forEach(button => button.disabled = true);

    try {

        const response = await fetch(
            `${API_URL}/ride-requests/${requestId}/${action}`,
            {
                method: "PATCH",

                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || `Could not ${actionText} this request.`
            );
        }

        alert(result.message);

        // Reload requests after successful action
        await loadRideRequests();

    } catch (error) {

        console.error(`${actionText} request error:`, error);

        alert(error.message);

        buttons.forEach(button => button.disabled = false);

    }

}


// ==========================================
// Format Pickup Date and Time
// ==========================================

function formatDate(dateValue) {

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "Not specified";
    }

    return date.toLocaleString();

}


// ==========================================
// Escape HTML to Protect Displayed Data
// ==========================================

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];

    });

}


// ==========================================
// Refresh Requests
// ==========================================

refreshBtn.addEventListener("click", loadRideRequests);


// ==========================================
// Initial Page Load
// ==========================================

loadRideRequests();
