const API_URL = "/api";

// HTML Elements
const authModal = document.getElementById("authModal");
const authTitle = document.getElementById("authTitle");
const authForm = document.getElementById("authForm");
const nameWrap = document.getElementById("nameWrap");
const authSubmit = document.getElementById("authSubmit");
const eventGrid = document.getElementById("eventGrid");

// Open Login
document.getElementById("loginOpen").addEventListener("click", () => {
    openAuth("login");
});

// Open Registration
document.getElementById("registerOpen").addEventListener("click", () => {
    openAuth("register");
});

// Close Modal
document.getElementById("modalClose").addEventListener("click", () => {
    authModal.classList.add("hidden");
});

// Open Authentication Modal
function openAuth(type) {
    authModal.classList.remove("hidden");

    if (type === "register") {
        authTitle.textContent = "Create Account";
        authSubmit.textContent = "Sign Up";
        nameWrap.classList.remove("hidden");
        nameWrap.querySelector("input").required = true;
    } else {
        authTitle.textContent = "Login";
        authSubmit.textContent = "Login";
        nameWrap.classList.add("hidden");
        nameWrap.querySelector("input").required = false;
    }
}

// Login and Registration
authForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const formData = new FormData(authForm);

    const isRegister = !nameWrap.classList.contains("hidden");

    const data = {
        email: formData.get("email"),
        password: formData.get("password")
    };

    if (isRegister) {
        data.name = formData.get("name");
    }

    try {
        const response = await fetch(
            ${API_URL}/auth/${isRegister ? "register" : "login"},
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(data)
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Something went wrong");
        }

        if (result.token) {
            localStorage.setItem("eventeaseToken", result.token);
        }

        alert(result.message || "Success!");
        authModal.classList.add("hidden");
        authForm.reset();

        loadEvents();

    } catch (error) {
        alert(error.message);
    }
});

// Load Events
async function loadEvents() {
    try {
        const response = await fetch(${API_URL}/events);
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to load events");
        }

        const events = result.events || [];

        if (events.length === 0) {
            eventGrid.textContent = "No events available right now.";
            return;
        }

        eventGrid.innerHTML = events.map(event => `
            <div class="event-card">
                <h3>${escapeHTML(event.title)}</h3>
                <p>${escapeHTML(event.description || "")}</p>
                <p><strong>Date:</strong> ${escapeHTML(event.date || "Not announced")}</p>
                <p><strong>Venue:</strong> ${escapeHTML(event.venue || "Not announced")}</p>
            </div>
        `).join("");

    } catch (error) {
        eventGrid.textContent = "Events will appear here once the backend is connected.";
        console.error(error);
    }
}

// Safe HTML Text
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// Start Website
loadEvents();
