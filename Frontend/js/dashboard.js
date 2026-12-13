
const API_URL = "http://localhost:5000/api/pets";
const NOTIFICATION_API = "http://localhost:5000/api/notifications";
const SERVER_URL = "http://localhost:5000";

// Check login
const token = localStorage.getItem("pawstopToken");
const userData = localStorage.getItem("pawstopUser");

if (!token || !userData) {
    window.location.href = "login.html";
}

const user = JSON.parse(userData || "{}");

// Display username
const welcomeUser = document.getElementById("welcomeUser");

if (welcomeUser) {
    welcomeUser.textContent = `Welcome, ${user.fullName || "User"}!`;
}

// Common request headers
function getAuthHeaders() {
    return {
        Authorization: `Bearer ${token}`
    };
}

// Logout
const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
        localStorage.removeItem("pawstopToken");
        localStorage.removeItem("pawstopUser");
        window.location.href = "login.html";
    });
}


// -----------------------------
// PET DASHBOARD
// -----------------------------

function getPetEmoji(species) {
    const emojis = {
        Dog: "🐶",
        Cat: "🐱",
        Rabbit: "🐰",
        Bird: "🐦"
    };

    return emojis[species] || "🐾";
}

function getPetImageUrl(imagePath) {
    if (!imagePath) return null;

    if (
        imagePath.startsWith("http://") ||
        imagePath.startsWith("https://")
    ) {
        return imagePath;
    }

    return SERVER_URL + imagePath;
}

async function loadDashboardPets() {
    const dashboardPets = document.getElementById("dashboardPets");

    if (!dashboardPets) return;

    try {
        const response = await fetch(API_URL, {
            headers: getAuthHeaders()
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load pets.");
        }

        dashboardPets.innerHTML = "";

        if (!data.pets || data.pets.length === 0) {
            dashboardPets.innerHTML = `
                <div class="empty-state">
                    <span>🐾</span>
                    <h3>You haven't added any pets yet!</h3>
                    <p>Add your pet to make booking rides easier.</p>
                    <a href="pets.html" class="primary-btn">
                        + Add Your Pet
                    </a>
                </div>
            `;
            return;
        }

        const petsToShow = data.pets.slice(0, 3);

        petsToShow.forEach(function (pet) {
            const card = document.createElement("div");
            card.className = "dashboard-pet-card";

            const imageContainer = document.createElement("div");
            imageContainer.className = "dashboard-pet-image";

            const imageUrl = getPetImageUrl(pet.pet_image);

            if (imageUrl) {
                const image = document.createElement("img");
                image.src = imageUrl;
                image.alt = `${pet.pet_name} picture`;

                image.addEventListener("error", function () {
                    imageContainer.textContent = getPetEmoji(pet.species);
                });

                imageContainer.appendChild(image);
            } else {
                imageContainer.textContent = getPetEmoji(pet.species);
            }

            const details = document.createElement("div");
            details.className = "dashboard-pet-details";

            const name = document.createElement("h3");
            name.textContent = pet.pet_name;

            const species = document.createElement("p");
            species.textContent = pet.species;

            const breed = document.createElement("p");
            breed.textContent = pet.breed || "Breed not specified";

            const viewButton = document.createElement("a");
            viewButton.href = "pets.html";
            viewButton.className = "dashboard-pet-button";
            viewButton.textContent = "Manage Pet";

            details.appendChild(name);
            details.appendChild(species);
            details.appendChild(breed);
            details.appendChild(viewButton);

            card.appendChild(imageContainer);
            card.appendChild(details);

            dashboardPets.appendChild(card);
        });

        if (data.pets.length > 3) {
            const remaining = document.createElement("p");
            remaining.className = "more-pets-message";
            remaining.textContent =
                `You have ${data.pets.length - 3} more pet(s).`;

            dashboardPets.appendChild(remaining);
        }

    } catch (error) {
        console.error("Dashboard pets error:", error);

        dashboardPets.innerHTML =
            "<p>Unable to load your pets. Please refresh the page.</p>";
    }
}


// -----------------------------
// INITIAL PAGE LOAD
// -----------------------------

loadDashboardPets();
loadNotifications();
