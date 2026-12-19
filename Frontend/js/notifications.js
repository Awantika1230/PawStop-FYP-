
const NOTIFICATION_API = "https://localhost:5000/api/notifications";

(function () {
    const token = localStorage.getItem("pawstopToken");

    if (!token) {
        return;
    }

    const bell = document.getElementById("notificationBell");
    const countBadge = document.getElementById("notificationCount");
    const panel = document.getElementById("notificationPanel");
    const list = document.getElementById("notificationList");
    const markAllButton = document.getElementById("markAllReadBtn");

    // This script only runs on pages containing the notification interface.
    if (!bell || !countBadge || !panel || !list || !markAllButton) {
        return;
    }

    let previousNotificationIds = new Set();
    let firstLoad = true;
    let isLoading = false;

    function getHeaders() {
        return {
            Authorization: `Bearer ${localStorage.getItem("pawstopToken")}`
        };
    }

    function updateCount(count) {
        countBadge.textContent = count;
        countBadge.hidden = count <= 0;
    }

    function formatDate(date) {
        if (!date) return "";

        const parsedDate = new Date(date);

        return Number.isNaN(parsedDate.getTime())
            ? ""
            : parsedDate.toLocaleString();
    }

    // Show a small message when a new notification arrives.
    function showNotificationToast(title, message) {
        let toast = document.getElementById("pawstopNotificationToast");

        if (!toast) {
            toast = document.createElement("div");
            toast.id = "pawstopNotificationToast";
            toast.className = "pawstop-notification-toast";
            document.body.appendChild(toast);
        }

        toast.innerHTML = "";

        const heading = document.createElement("strong");
        heading.textContent = title;

        const text = document.createElement("p");
        text.textContent = message;

        toast.appendChild(heading);
        toast.appendChild(text);

        toast.classList.add("show");

        clearTimeout(toast.hideTimer);

        toast.hideTimer = setTimeout(() => {
            toast.classList.remove("show");
        }, 5000);
    }

    // Display notifications in the dropdown.
    function displayNotifications(notifications) {
        list.innerHTML = "";

        if (!notifications || notifications.length === 0) {
            list.textContent = "You have no notifications.";
            return;
        }

        notifications.forEach(notification => {
            const item = document.createElement("div");

            item.className = Number(notification.is_read) === 1
                ? "notification-item"
                : "notification-item unread";

            const title = document.createElement("h4");
            title.textContent = notification.title;

            const message = document.createElement("p");
            message.textContent = notification.message;

            const date = document.createElement("small");
            date.textContent = formatDate(notification.created_at);

            item.appendChild(title);
            item.appendChild(message);
            item.appendChild(date);

            if (Number(notification.is_read) === 0) {
                const readButton = document.createElement("button");

                readButton.type = "button";
                readButton.className = "mark-read-btn";
                readButton.textContent = "Mark as read";

                readButton.addEventListener("click", () => {
                    markNotificationRead(notification.notification_id);
                });

                item.appendChild(readButton);
            }

            list.appendChild(item);
        });
    }

    // Fetch notifications belonging to the currently logged-in user.
    async function loadNotifications() {
        if (isLoading) return;

        isLoading = true;

        try {
            const response = await fetch(NOTIFICATION_API, {
                headers: getHeaders()
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to load notifications.");
            }

            const notifications = data.notifications || [];

            // Detect newly created notifications.
            if (!firstLoad) {
                notifications.forEach(notification => {
                    const id = Number(notification.notification_id);

                    if (!previousNotificationIds.has(id)) {
                        showNotificationToast(
                            notification.title,
                            notification.message
                        );
                    }
                });
            }

            previousNotificationIds = new Set(
                notifications.map(notification =>
                    Number(notification.notification_id)
                )
            );

            firstLoad = false;

            updateCount(Number(data.unreadCount) || 0);

            // Refresh dropdown contents if it is currently open.
            if (!panel.hidden) {
                displayNotifications(notifications);
            }

        } catch (error) {
            console.error("Notification loading error:", error);
        } finally {
            isLoading = false;
        }
    }

    // Mark one notification as read.
    async function markNotificationRead(id) {
        try {
            const response = await fetch(
                `${NOTIFICATION_API}/${id}/read`,
                {
                    method: "PATCH",
                    headers: getHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to update notification.");
            }

            await loadNotifications();

        } catch (error) {
            console.error(error);
            alert(error.message);
        }
    }

    // Mark all notifications as read.
    async function markAllNotificationsRead() {
        try {
            const response = await fetch(
                `${NOTIFICATION_API}/read-all`,
                {
                    method: "PATCH",
                    headers: getHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to update notifications.");
            }

            await loadNotifications();

        } catch (error) {
            console.error(error);
            alert(error.message);
        }
    }

    // Open or close the notification dropdown.
    bell.addEventListener("click", async () => {
        const opening = panel.hidden;

        panel.hidden = !opening;

        bell.setAttribute("aria-expanded", String(opening));

        if (opening) {
            try {
                const response = await fetch(NOTIFICATION_API, {
                    headers: getHeaders()
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Unable to load notifications.");
                }

                displayNotifications(data.notifications || []);
                updateCount(Number(data.unreadCount) || 0);

            } catch (error) {
                console.error(error);
                list.textContent = "Unable to load notifications.";
            }
        }
    });

    markAllButton.addEventListener("click", markAllNotificationsRead);

    // Close dropdown when clicking outside.
    document.addEventListener("click", event => {
        const wrapper = bell.closest(".notification-wrapper");

        if (wrapper && !wrapper.contains(event.target)) {
            panel.hidden = true;
            bell.setAttribute("aria-expanded", "false");
        }
    });

    // Initial notification load.
    loadNotifications();

    // Check for new notifications every 5 seconds.
    const notificationTimer = setInterval(loadNotifications, 5000);

    // Stop checking when the page is closed.
    window.addEventListener("beforeunload", () => {
        clearInterval(notificationTimer);
    });

})();
