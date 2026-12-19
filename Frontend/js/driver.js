
// ==========================================
// PawStop - Driver Management
// ==========================================

// Check login status
const token = localStorage.getItem("pawstopToken");
const userData = localStorage.getItem("pawstopUser");

// Track whether the driver profile already exists
let driverProfileExists = false;

if (!token || !userData) {
    window.location.href = "login.html";
}

// Display logged-in user's name
if (userData) {
    try {
        const user = JSON.parse(userData);

        const welcomeUser = document.getElementById("welcomeUser");

        if (welcomeUser) {
            welcomeUser.textContent = `Welcome, ${user.fullName}!`;
        }
    } catch (error) {
        console.error("Unable to read user information:", error);
        localStorage.removeItem("pawstopUser");
        localStorage.removeItem("pawstopToken");
        window.location.href = "login.html";
    }
}

// ==========================================
// Logout Functionality
// ==========================================

const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
        localStorage.removeItem("pawstopToken");
        localStorage.removeItem("pawstopUser");
        window.location.href = "login.html";
    });
}


// ==========================================
// Multi-select Dropdown Display
// ==========================================

function updateMultiSelectSummary(dropdownId, summaryId, checkboxName, defaultText) {

    const dropdown = document.getElementById(dropdownId);
    const summary = document.getElementById(summaryId);

    if (!dropdown || !summary) return;

    const checkboxes = dropdown.querySelectorAll(
        `input[name="${checkboxName}"]:checked`
    );

    const selectedValues = Array.from(checkboxes).map(input => {
        return input.parentElement.textContent.trim();
    });

    summary.textContent = selectedValues.length > 0
        ? selectedValues.join(", ")
        : defaultText;
}

// Update dropdown headings whenever an option changes
function setupMultiSelectDropdowns() {

    const dropdownSettings = [
        {
            dropdown: "speciesDropdown",
            summary: "speciesSummary",
            name: "species",
            placeholder: "Choose animal species"
        },
        {
            dropdown: "sizesDropdown",
            summary: "sizesSummary",
            name: "petSizes",
            placeholder: "Choose pet sizes"
        },
        {
            dropdown: "emergencyDropdown",
            summary: "emergencySummary",
            name: "emergencyTypes",
            placeholder: "Choose emergency ride types"
        }
    ];

    dropdownSettings.forEach(item => {

        const dropdown = document.getElementById(item.dropdown);

        if (!dropdown) return;

        dropdown.querySelectorAll('input[type="checkbox"]').forEach(input => {

            input.addEventListener("change", () => {

                updateMultiSelectSummary(
                    item.dropdown,
                    item.summary,
                    item.name,
                    item.placeholder
                );

            });

        });

    });

    // Display the initial selections
    dropdownSettings.forEach(item => {

        updateMultiSelectSummary(
            item.dropdown,
            item.summary,
            item.name,
            item.placeholder
        );

    });
}

setupMultiSelectDropdowns();


// ==========================================
// Driver Form
// ==========================================

const driverForm = document.getElementById("driverForm");
const driverMessage = document.getElementById("driverMessage");

if (driverForm) {

    driverForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        // Get selected animal species
        const selectedSpecies = document.querySelectorAll(
            'input[name="species"]:checked'
        );

        // Get selected pet sizes
        const selectedSizes = document.querySelectorAll(
            'input[name="petSizes"]:checked'
        );

        // Get emergency willingness
        const emergencyWillingness = document.querySelector(
            'input[name="emergencyWillingness"]:checked'
        );

        // Validate animal selection
        if (selectedSpecies.length === 0) {
            showMessage("Please select at least one animal species.", "error");
            return;
        }

        // Validate pet size selection
        if (selectedSizes.length === 0) {
            showMessage("Please select at least one pet size.", "error");
            return;
        }

        // Validate emergency preference
        if (!emergencyWillingness) {
            showMessage(
                "Please select your emergency transportation preference.",
                "error"
            );
            return;
        }

        // Get vehicle information
        const availableSeats = Number(
            document.getElementById("availableSeats").value
        );

        const petCapacity = Number(
            document.getElementById("petCapacity").value
        );

        const maxPetWeight = document.getElementById("maxPetWeight").value;

        if (availableSeats < 1 || petCapacity < 1) {
            showMessage(
                "Please enter valid vehicle and pet capacity values.",
                "error"
            );
            return;
        }

        if (maxPetWeight !== "" && Number(maxPetWeight) <= 0) {
            showMessage(
                "Maximum pet weight must be greater than zero.",
                "error"
            );
            return;
        }

        // Get selected emergency ride types
        const selectedEmergencyTypes = document.querySelectorAll(
            'input[name="emergencyTypes"]:checked'
        );

        // Collect driver information
        const driverData = {

            fullName: document.getElementById("driverName").value.trim(),

            phone: document.getElementById("driverPhone").value.trim(),

            licenseNumber: document.getElementById("licenseNumber").value.trim(),

            experience: document.getElementById("experience").value,

            vehicleType: document.getElementById("vehicleType").value,

            vehicleModel: document.getElementById("vehicleModel").value.trim(),

            registrationNumber: document.getElementById("registrationNumber").value.trim(),

            availableSeats: availableSeats,

            petCapacity: petCapacity,

            maxPetWeight: maxPetWeight === "" ? null : Number(maxPetWeight),

            acceptedSpecies: Array.from(selectedSpecies).map(item => item.value),

            acceptedSizes: Array.from(selectedSizes).map(item => item.value),

            carrierAvailable: document.getElementById("carrierAvailable").checked,

            seatBeltAvailable: document.getElementById("seatBeltAvailable").checked,

            extraSpace: document.getElementById("extraSpace").checked,

            driverNotes: document.getElementById("driverNotes").value.trim(),

            emergencyWillingness: emergencyWillingness.value,

            emergencyTypes: Array.from(selectedEmergencyTypes).map(item => item.value),

            emergencyNotes: document.getElementById("emergencyNotes").value.trim(),

            isAvailable: document.getElementById("driverAvailable").checked
        };

        // Choose POST or PUT depending on profile existence
        const requestMethod = driverProfileExists ? "PUT" : "POST";

        try {

            showMessage(
                driverProfileExists
                    ? "Updating your driver profile..."
                    : "Saving your driver profile...",
                "success"
            );

            const response = await fetch(
                "https://localhost:5000/api/drivers/profile",
                {
                    method: requestMethod,

                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },

                    body: JSON.stringify(driverData)
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Unable to save driver profile."
                );
            }

            // Profile now exists after a successful save/update
            driverProfileExists = true;

            console.log("Driver profile saved:", result);

            showMessage(
                result.message || "Driver profile saved successfully!",
                "success"
            );

            // Redirect to dashboard after creating the first profile
            if (requestMethod === "POST") {

                showMessage(
                    "Driver profile created successfully! Opening your dashboard...",
                    "success"
                );

                setTimeout(() => {
                    window.location.href = "driver-dashboard.html";
                }, 1500);

            }

        } catch (error) {

            console.error("Driver profile error:", error);

            showMessage(
                error.message || "Something went wrong. Please try again.",
                "error"
            );
        }

    });
}

// ==========================================
// Message Function
// ==========================================

function showMessage(message, type) {

    if (!driverMessage) return;

    driverMessage.textContent = message;
    driverMessage.className = type;
    driverMessage.style.display = "block";

}

// ==========================================
// Reset Form
// ==========================================

if (driverForm) {

    driverForm.addEventListener("reset", function () {

        if (driverMessage) {
            driverMessage.textContent = "";
            driverMessage.className = "";
            driverMessage.style.display = "none";
        }

    });

}

// ==========================================
// Load Existing Driver Profile
// ==========================================

async function loadDriverProfile() {

    try {

        const response = await fetch(
            "https://localhost:5000/api/drivers/profile",
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const result = await response.json();

        if (!response.ok) {

            if (response.status === 404) {
                driverProfileExists = false;
                console.log("No existing driver profile found.");
                return;
            }

            throw new Error(
                result.message || "Unable to load driver profile."
            );
        }

        const driver = result.driver;

        // Mark profile as existing
        driverProfileExists = true;

        // Driver information
        document.getElementById("driverName").value = driver.fullName || "";
        document.getElementById("driverPhone").value = driver.phone || "";
        document.getElementById("licenseNumber").value = driver.licenseNumber || "";
        document.getElementById("experience").value = driver.experience || "";

        // Vehicle information
        document.getElementById("vehicleType").value = driver.vehicleType || "";
        document.getElementById("vehicleModel").value = driver.vehicleModel || "";
        document.getElementById("registrationNumber").value = driver.registrationNumber || "";
        document.getElementById("availableSeats").value = driver.availableSeats ?? "";
        document.getElementById("petCapacity").value = driver.petCapacity ?? "";
        document.getElementById("maxPetWeight").value = driver.maxPetWeight ?? "";

        // Accepted animal species
        document.querySelectorAll('input[name="species"]').forEach(input => {
            input.checked = driver.acceptedSpecies.includes(input.value);
        });

        // Accepted pet sizes
        document.querySelectorAll('input[name="petSizes"]').forEach(input => {
            input.checked = driver.acceptedSizes.includes(input.value);
        });

        // Transportation facilities
        document.getElementById("carrierAvailable").checked =
            Boolean(driver.carrierAvailable);

        document.getElementById("seatBeltAvailable").checked =
            Boolean(driver.seatBeltAvailable);

        document.getElementById("extraSpace").checked =
            Boolean(driver.extraSpace);

        document.getElementById("driverNotes").value =
            driver.driverNotes || "";

        // Emergency transportation preference
        document.querySelectorAll(
            'input[name="emergencyWillingness"]'
        ).forEach(input => {
            input.checked = input.value === driver.emergencyWillingness;
        });

        // Emergency ride types
        document.querySelectorAll(
            'input[name="emergencyTypes"]'
        ).forEach(input => {
            input.checked = driver.emergencyTypes.includes(input.value);
        });

        document.getElementById("emergencyNotes").value =
            driver.emergencyNotes || "";

        // Driver availability
        document.getElementById("driverAvailable").checked =
            Boolean(driver.isAvailable);

        // Refresh multi-select dropdown headings
        updateMultiSelectSummary(
            "speciesDropdown",
            "speciesSummary",
            "species",
            "Choose animal species"
        );

        updateMultiSelectSummary(
            "sizesDropdown",
            "sizesSummary",
            "petSizes",
            "Choose pet sizes"
        );

        updateMultiSelectSummary(
            "emergencyDropdown",
            "emergencySummary",
            "emergencyTypes",
            "Choose emergency ride types"
        );

        console.log("Existing driver profile loaded:", driver);

    } catch (error) {

        console.error("Load driver profile error:", error);

        showMessage(
            error.message || "Unable to load your driver profile.",
            "error"
        );
    }
}

// Load saved profile when the page opens
if (driverForm && token) {
    loadDriverProfile();
}
