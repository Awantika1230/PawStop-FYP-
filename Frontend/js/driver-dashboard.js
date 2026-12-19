
// ==========================================
// PawStop - Driver Dashboard
// ==========================================

// Check login status
const token = localStorage.getItem("pawstopToken");
const userData = localStorage.getItem("pawstopUser");

if (!token || !userData) {
    window.location.href = "login.html";
}

// ==========================================
// Display Welcome Message
// ==========================================

try {
    const user = JSON.parse(userData);

    document.getElementById("welcomeUser").textContent =
        `Welcome, ${user.fullName}!`;

    document.getElementById("welcomeHeading").textContent =
        `Welcome back, ${user.fullName}!`;

} catch (error) {

    console.error("Unable to read user information:", error);

    localStorage.removeItem("pawstopToken");
    localStorage.removeItem("pawstopUser");

    window.location.href = "login.html";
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
// Load Driver Dashboard Information
// ==========================================

async function loadDriverDashboard() {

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

                alert("Please complete your driver profile first.");

                window.location.href = "driver.html";

                return;
            }

            throw new Error(
                result.message || "Unable to load driver information."
            );

        }

        const driver = result.driver;

        // ==========================================
        // Profile Summary
        // ==========================================

        document.getElementById("profileStatus").textContent =
            "Complete";

        document.getElementById("vehicleType").textContent =
            driver.vehicleType || "-";

        document.getElementById("acceptedAnimals").textContent =
            driver.acceptedSpecies.join(", ") || "-";

        document.getElementById("emergencyStatus").textContent =
            driver.emergencyWillingness === "yes"
                ? "Yes"
                : driver.emergencyWillingness === "no"
                    ? "No"
                    : "Case by case";

        // ==========================================
        // Driver Profile Details
        // ==========================================

        document.getElementById("driverName").textContent =
            driver.fullName || "-";

        document.getElementById("driverPhone").textContent =
            driver.phone || "-";

        document.getElementById("driverExperience").textContent =
            driver.experience || "-";

        document.getElementById("driverLicense").textContent =
            driver.licenseNumber || "-";

        // ==========================================
        // Vehicle Information
        // ==========================================

        document.getElementById("vehicleTypeDetail").textContent =
            driver.vehicleType || "-";

        document.getElementById("vehicleModel").textContent =
            driver.vehicleModel || "-";

        document.getElementById("registrationNumber").textContent =
            driver.registrationNumber || "-";

        document.getElementById("availableSeats").textContent =
            driver.availableSeats ?? "-";

        document.getElementById("petCapacity").textContent =
            driver.petCapacity ?? "-";

        // ==========================================
        // Pet Transportation Preferences
        // ==========================================

        document.getElementById("acceptedSpeciesDetail").textContent =
            driver.acceptedSpecies.join(", ") || "None selected";

        document.getElementById("acceptedSizes").textContent =
            driver.acceptedSizes.join(", ") || "None selected";

        // Transportation facilities
        const facilities = [];

        if (driver.carrierAvailable) {
            facilities.push("Pet Carrier");
        }

        if (driver.seatBeltAvailable) {
            facilities.push("Seat Belt");
        }

        if (driver.extraSpace) {
            facilities.push("Extra Space");
        }

        document.getElementById("facilities").textContent =
            facilities.length > 0
                ? facilities.join(", ")
                : "No facilities selected";

        // ==========================================
        // Emergency & Rescue Preferences
        // ==========================================

        const willingness = {
            yes: "Yes",
            no: "No",
            case: "Case by case"
        };

        document.getElementById("emergencyWillingness").textContent =
            willingness[driver.emergencyWillingness] || "-";

        document.getElementById("emergencyTypes").textContent =
            driver.emergencyTypes.length > 0
                ? driver.emergencyTypes.join(", ")
                : "None selected";

        document.getElementById("emergencyNotes").textContent =
            driver.emergencyNotes || "No additional notes";

        // ==========================================
        // Driver Availability
        // ==========================================

        const availabilityToggle =
        document.getElementById("availabilityToggle");

        const availabilityText =
            document.getElementById("availabilityText");

        availabilityToggle.checked = Boolean(Number(driver.isAvailable));

        availabilityText.textContent = availabilityToggle.checked
            ? "Available for rides"
            : "Currently unavailable";

        // Save availability when the toggle changes
        availabilityToggle.addEventListener("change", async function () {

            const newAvailability = availabilityToggle.checked;

            availabilityToggle.disabled = true;
            availabilityText.textContent = "Updating...";

            try {

                const response = await fetch(
                    "https://localhost:5000/api/drivers/availability",
                    {
                        method: "PATCH",
                        headers: {
                            "Content-Type": "application/json",
                            "Authorization": `Bearer ${token}`
                        },
                        body: JSON.stringify({
                            isAvailable: newAvailability
                        })
                    }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message || "Could not update availability."
                    );
                }

                availabilityToggle.checked = result.isAvailable;

                availabilityText.textContent = result.isAvailable
                    ? "Available for rides"
                    : "Currently unavailable";

                alert(result.message);

            } catch (error) {

                console.error("Availability update error:", error);

                // Restore the previous status if update fails
                availabilityToggle.checked = !newAvailability;

                availabilityText.textContent = availabilityToggle.checked
                    ? "Available for rides"
                    : "Currently unavailable";

                alert(error.message);

            } finally {

                availabilityToggle.disabled = false;

            }

        });

        console.log("Driver dashboard loaded successfully!", driver);

    } catch (error) {

        console.error("Dashboard loading error:", error);

        alert(error.message || "Unable to load your dashboard.");

    }

}

// Load dashboard
if (token) {
    loadDriverDashboard();
}
