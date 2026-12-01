
// Check whether the user is logged in
const token = localStorage.getItem("pawstopToken");
const userData = localStorage.getItem("pawstopUser");

if (!token || !userData) {
    window.location.href = "login.html";
}

const user = JSON.parse(userData || "{}");

const welcomeUser = document.getElementById("welcomeUser");

if (welcomeUser) {
    welcomeUser.textContent = `Welcome, ${user.fullName}!`;
}

// Page elements
const addPetBtn = document.getElementById("addPetBtn");
const petFormSection = document.getElementById("petFormSection");
const cancelPetBtn = document.getElementById("cancelPetBtn");
const petForm = document.getElementById("petForm");
const petsGrid = document.getElementById("petsGrid");
const logoutBtn = document.getElementById("logoutBtn");
const saveButton = petForm.querySelector('button[type="submit"]');

let editingPetId = null;

// Open the Add Pet form
addPetBtn.addEventListener("click", function() {
    editingPetId = null;
    petForm.reset();

    petFormSection.querySelector("h2").textContent = "Add a New Pet 🐾";
    saveButton.textContent = "Save Pet";

    petFormSection.hidden = false;
    petForm.scrollIntoView({ behavior: "smooth" });
});

// Close the form
cancelPetBtn.addEventListener("click", function() {
    petForm.reset();
    editingPetId = null;

    petFormSection.querySelector("h2").textContent = "Add a New Pet 🐾";
    saveButton.textContent = "Save Pet";

    petFormSection.hidden = true;
});

// Load pets from the database
async function loadPets() {
    try {
        petsGrid.innerHTML = "<p>Loading your pets...</p>";

        const response = await fetch("http://localhost:5000/api/pets", {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load pets.");
        }

        petsGrid.innerHTML = "";

        if (!data.pets || data.pets.length === 0) {
            petsGrid.innerHTML = "<p>You haven't added any pets yet.</p>";
            return;
        }

        data.pets.forEach(function(pet) {
            const petCard = document.createElement("div");
            petCard.className = "pet-card";

            const petEmoji = {
                Dog: "🐶",
                Cat: "🐱",
                Rabbit: "🐰",
                Bird: "🐦"
            };

            const emoji = petEmoji[pet.species] || "🐾";

            const age = pet.age_years !== null
                ? `${pet.age_years} years`
                : "Not specified";

            const weight = pet.weight_kg !== null
                ? `${pet.weight_kg} kg`
                : "Not specified";

            petCard.innerHTML = `
                <div class="pet-image">${emoji}</div>

                <div class="pet-details">
                    <h2></h2>
                    <p class="pet-type"></p>

                    <div class="pet-info">
                        <span>Age: ${age}</span>
                        <span>Weight: ${weight}</span>
                    </div>

                    <p class="pet-note"></p>

                    <div class="pet-actions">
                        <button class="edit-btn" type="button">Edit</button>
                        <button class="delete-btn" type="button">Delete</button>
                    </div>
                </div>
            `;

            petCard.querySelector("h2").textContent = pet.pet_name;

            petCard.querySelector(".pet-type").textContent =
                pet.breed || pet.species;

            petCard.querySelector(".pet-note").textContent =
                pet.special_requirements || "No special requirements added.";

            // Edit button
            petCard.querySelector(".edit-btn").addEventListener("click", function() {
                editPet(pet);
            });

            // Delete button
            petCard.querySelector(".delete-btn").addEventListener("click", function() {
                deletePet(pet.pet_id, pet.pet_name);
            });

            petsGrid.appendChild(petCard);
        });

    } catch (error) {
        console.error("Load pets error:", error);

        petsGrid.innerHTML =
            "<p>Unable to load pets. Please refresh the page.</p>";
    }
}

// Edit an existing pet
function editPet(pet) {
    editingPetId = pet.pet_id;

    document.getElementById("petName").value = pet.pet_name;
    document.getElementById("species").value = pet.species;
    document.getElementById("breed").value = pet.breed || "";
    document.getElementById("age").value = pet.age_years ?? "";
    document.getElementById("weight").value = pet.weight_kg ?? "";
    document.getElementById("size").value = pet.size || "";
    document.getElementById("requirements").value =
        pet.special_requirements || "";

    petFormSection.querySelector("h2").textContent = "Edit Pet Details 🐾";
    saveButton.textContent = "Update Pet";

    petFormSection.hidden = false;
    petForm.scrollIntoView({ behavior: "smooth" });
}

// Delete a pet
async function deletePet(petId, petName) {
    const confirmed = confirm(
        `Are you sure you want to delete ${petName}?`
    );

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(
            `http://localhost:5000/api/pets/${petId}`,
            {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to delete pet.");
        }

        alert("Pet deleted successfully!");

        await loadPets();

    } catch (error) {
        console.error("Delete pet error:", error);
        alert(error.message || "Unable to delete pet.");
    }
}

// Add or update a pet
petForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const pet = {
        petName: document.getElementById("petName").value.trim(),
        species: document.getElementById("species").value,
        breed: document.getElementById("breed").value.trim(),
        age: document.getElementById("age").value,
        weight: document.getElementById("weight").value,
        size: document.getElementById("size").value,
        requirements: document.getElementById("requirements").value.trim()
    };

    try {
        saveButton.disabled = true;
        saveButton.textContent = editingPetId ? "Updating..." : "Saving...";

        const isEditing = editingPetId !== null;

        const url = isEditing
            ? `http://localhost:5000/api/pets/${editingPetId}`
            : "http://localhost:5000/api/pets";

        const response = await fetch(url, {
            method: isEditing ? "PUT" : "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(pet)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to save pet.");
        }

        alert(data.message);

        petForm.reset();
        petFormSection.hidden = true;
        editingPetId = null;

        petFormSection.querySelector("h2").textContent = "Add a New Pet 🐾";
        saveButton.textContent = "Save Pet";

        await loadPets();

    } catch (error) {
        console.error("Save pet error:", error);

        alert(error.message || "Unable to connect to the server.");

    } finally {
        saveButton.disabled = false;
        saveButton.textContent = editingPetId ? "Update Pet" : "Save Pet";
    }
});

// Logout functionality
logoutBtn.addEventListener("click", function() {
    localStorage.removeItem("pawstopToken");
    localStorage.removeItem("pawstopUser");

    window.location.href = "login.html";
});

// Load pets when the page opens
loadPets();
