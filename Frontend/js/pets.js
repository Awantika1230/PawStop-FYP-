
// API configuration
const API_URL = "https://localhost:5000/api/pets";
const SERVER_URL = "https://localhost:5000";

// Check whether the user is logged in
const token = localStorage.getItem("pawstopToken");
const userData = localStorage.getItem("pawstopUser");

if (!token || !userData) {
    window.location.href = "login.html";
}

const user = JSON.parse(userData || "{}");

// Display logged-in user's name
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

// Image elements
const petImageInput = document.getElementById("petImage");
const petImagePreviewContainer = document.getElementById("petImagePreviewContainer");
const petImagePreview = document.getElementById("petImagePreview");
const petImagePreviewLabel = document.getElementById("petImagePreviewLabel");
const petImagePreviewMessage = document.getElementById("petImagePreviewMessage");

let editingPetId = null;
let currentPreviewUrl = null;


// Display a selected image or existing pet image
function showImagePreview(imageUrl, message = "") {

    if (currentPreviewUrl) {
        URL.revokeObjectURL(currentPreviewUrl);
        currentPreviewUrl = null;
    }

    petImagePreviewContainer.hidden = false;
    petImagePreview.src = imageUrl;
    petImagePreview.hidden = false;
    petImagePreviewLabel.textContent = "Image Preview";
    petImagePreviewMessage.textContent = message;
}


// Clear image preview
function clearImagePreview() {

    if (currentPreviewUrl) {
        URL.revokeObjectURL(currentPreviewUrl);
        currentPreviewUrl = null;
    }

    petImagePreview.src = "";
    petImagePreview.hidden = true;
    petImagePreviewContainer.hidden = true;
    petImagePreviewMessage.textContent = "";
}


// Reset the complete form
function resetPetForm() {

    petForm.reset();

    editingPetId = null;

    clearImagePreview();

    petFormSection.querySelector("h2").textContent =
        "Add a New Pet 🐾";

    saveButton.textContent = "Save Pet";
    saveButton.disabled = false;
}


// Open Add Pet form
addPetBtn.addEventListener("click", function() {

    resetPetForm();

    petFormSection.hidden = false;

    petForm.scrollIntoView({
        behavior: "smooth"
    });
});


// Close the form
cancelPetBtn.addEventListener("click", function() {

    resetPetForm();

    petFormSection.hidden = true;
});


// Handle image selection and preview
petImageInput.addEventListener("change", function() {

    const file = petImageInput.files[0];

    if (!file) {
        clearImagePreview();
        return;
    }

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    // Check image type
    if (!allowedTypes.includes(file.type)) {

        alert("Please select a JPG, PNG or WEBP image.");

        petImageInput.value = "";
        clearImagePreview();

        return;
    }

    // Check image size (5 MB)
    const maximumSize = 5 * 1024 * 1024;

    if (file.size > maximumSize) {

        alert("Image size must not exceed 5 MB.");

        petImageInput.value = "";
        clearImagePreview();

        return;
    }

    // Create temporary image preview
    currentPreviewUrl = URL.createObjectURL(file);

    showImagePreview(
        currentPreviewUrl,
        "Selected picture: " + file.name
    );
});


// Get the correct image URL
function getPetImageUrl(imagePath) {

    if (!imagePath) {
        return null;
    }

    if (imagePath.startsWith("http://") ||
        imagePath.startsWith("https://")) {
        return imagePath;
    }

    return SERVER_URL + imagePath;
}


// Load pets from the database
async function loadPets() {

    try {

        petsGrid.innerHTML = "<p>Loading your pets...</p>";

        const response = await fetch(API_URL, {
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

            petsGrid.innerHTML =
                "<p>You haven't added any pets yet.</p>";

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

            // Create card image area
            const imageContainer = document.createElement("div");
            imageContainer.className = "pet-image";

            const imageUrl = getPetImageUrl(pet.pet_image);

            if (imageUrl) {

                const image = document.createElement("img");

                image.src = imageUrl;
                image.alt = `${pet.pet_name} picture`;
                image.className = "pet-card-image";

                // Display emoji if image cannot load
                image.addEventListener("error", function() {
                    imageContainer.textContent = emoji;
                });

                imageContainer.appendChild(image);

            } else {

                imageContainer.textContent = emoji;
            }

            // Create pet details
            const details = document.createElement("div");
            details.className = "pet-details";

            const petName = document.createElement("h2");
            petName.textContent = pet.pet_name;

            const petType = document.createElement("p");
            petType.className = "pet-type";
            petType.textContent = pet.breed || pet.species;

            const petInfo = document.createElement("div");
            petInfo.className = "pet-info";

            const ageInfo = document.createElement("span");
            ageInfo.textContent = `Age: ${age}`;

            const weightInfo = document.createElement("span");
            weightInfo.textContent = `Weight: ${weight}`;

            petInfo.appendChild(ageInfo);
            petInfo.appendChild(weightInfo);

            const petNote = document.createElement("p");
            petNote.className = "pet-note";

            petNote.textContent =
                pet.special_requirements ||
                "No special requirements added.";

            // Create action buttons
            const actions = document.createElement("div");
            actions.className = "pet-actions";

            const editButton = document.createElement("button");
            editButton.className = "edit-btn";
            editButton.type = "button";
            editButton.textContent = "Edit";

            const deleteButton = document.createElement("button");
            deleteButton.className = "delete-btn";
            deleteButton.type = "button";
            deleteButton.textContent = "Delete";

            actions.appendChild(editButton);
            actions.appendChild(deleteButton);

            // Assemble card
            details.appendChild(petName);
            details.appendChild(petType);
            details.appendChild(petInfo);
            details.appendChild(petNote);
            details.appendChild(actions);

            petCard.appendChild(imageContainer);
            petCard.appendChild(details);

            // Edit button
            editButton.addEventListener("click", function() {
                editPet(pet);
            });

            // Delete button
            deleteButton.addEventListener("click", function() {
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

    // Clear any previously selected file
    petImageInput.value = "";

    // Show existing pet picture if available
    clearImagePreview();

    if (pet.pet_image) {

        const imageUrl = getPetImageUrl(pet.pet_image);

        showImagePreview(
            imageUrl,
            "Current pet picture. Select a new picture to replace it."
        );
    }

    petFormSection.querySelector("h2").textContent =
        "Edit Pet Details 🐾";

    saveButton.textContent = "Update Pet";

    petFormSection.hidden = false;

    petForm.scrollIntoView({
        behavior: "smooth"
    });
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
            `${API_URL}/${petId}`,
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

    const petName = document.getElementById("petName").value.trim();
    const species = document.getElementById("species").value;

    if (!petName || !species) {
        alert("Pet name and species are required.");
        return;
    }

    // Create FormData for text fields and optional image
    const formData = new FormData();

    formData.append("petName", petName);
    formData.append(
        "species",
        species
    );

    formData.append(
        "breed",
        document.getElementById("breed").value.trim()
    );

    formData.append(
        "age",
        document.getElementById("age").value
    );

    formData.append(
        "weight",
        document.getElementById("weight").value
    );

    formData.append(
        "size",
        document.getElementById("size").value
    );

    formData.append(
        "requirements",
        document.getElementById("requirements").value.trim()
    );

    // Attach image only if a new one was selected
    const imageFile = petImageInput.files[0];

    if (imageFile) {
        formData.append("petImage", imageFile);
    }

    try {

        saveButton.disabled = true;

        saveButton.textContent = editingPetId
            ? "Updating..."
            : "Saving...";

        const isEditing = editingPetId !== null;

        const url = isEditing
            ? `${API_URL}/${editingPetId}`
            : API_URL;

        const response = await fetch(url, {

            method: isEditing ? "PUT" : "POST",

            headers: {
                Authorization: `Bearer ${token}`
            },

            // Do not manually set Content-Type.
            // The browser adds the multipart boundary automatically.
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to save pet.");
        }

        alert(data.message);

        resetPetForm();

        petFormSection.hidden = true;

        await loadPets();

    } catch (error) {

        console.error("Save pet error:", error);

        alert(error.message || "Unable to connect to the server.");

    } finally {

        saveButton.disabled = false;

        saveButton.textContent = editingPetId
            ? "Update Pet"
            : "Save Pet";
    }
});


// Logout functionality
logoutBtn.addEventListener("click", function() {

    localStorage.removeItem("pawstopToken");
    localStorage.removeItem("pawstopUser");

    window.location.href = "login.html";
});


// Clean up temporary image preview
window.addEventListener("beforeunload", function() {

    if (currentPreviewUrl) {
        URL.revokeObjectURL(currentPreviewUrl);
    }
});


// Load pets when the page opens
loadPets();
