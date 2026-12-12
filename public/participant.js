const API_URL = "/api";

async function viewMyRegistrations() {
    const container = document.getElementById("my-registrations");

    if (!container) return;

    const token = localStorage.getItem("token");

    if (!token) {
        container.textContent = "Please login first.";
        return;
    }

    try {
        const response = await fetch(${API_URL}/registrations/my, {
            headers: {
                "Authorization": Bearer ${token}
            }
        });

        if (!response.ok) {
            throw new Error("Unable to load registrations");
        }

        const registrations = await response.json();
        container.innerHTML = "";

        registrations.forEach(item => {
            const p = document.createElement("p");
            p.textContent = item.event?.title || "Registered Event";
            container.appendChild(p);
        });

    } catch (error) {
        container.textContent = "Registrations could not be loaded.";
    }
}

viewMyRegistrations();
