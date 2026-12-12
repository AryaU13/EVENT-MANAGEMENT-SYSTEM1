const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../public")));

// DATABASE CONNECTION
async function connectDB() {
    if (mongoose.connection.readyState === 1) {
        return;
    }

    if (!process.env.MONGODB_URI) {
        throw new Error("MONGODB_URI is missing");
    }

    await mongoose.connect(process.env.MONGODB_URI);
}

// USER MODEL
const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ["participant", "admin"],
        default: "participant"
    }
}, { timestamps: true });

const User = mongoose.models.User ||
    mongoose.model("User", userSchema);

// EVENT MODEL
const eventSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    description: String,
    date: String,
    venue: String,
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    }
}, { timestamps: true });

const Event = mongoose.models.Event ||
    mongoose.model("Event", eventSchema);

// JWT AUTHENTICATION
function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            message: "Please login first"
        });
    }

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch (error) {
        return res.status(403).json({
            message: "Invalid or expired token"
        });
    }
}

// ADMIN AUTHENTICATION
function adminOnly(req, res, next) {
    if (req.user.role !== "admin") {
        return res.status(403).json({
            message: "Admin access required"
        });
    }

    next();
}

// HOME / HEALTH API
app.get("/api", (req, res) => {
    res.json({
        message: "Welcome to EventEase Backend!"
    });
});

// USER REGISTRATION
app.post("/api/auth/register", async (req, res) => {
    try {
        await connectDB();

        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters"
            });
        }

        const existingUser = await User.findOne({
            email: email.toLowerCase()
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            role: "participant"
        });

        res.status(201).json({
            message: "Registration successful",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        res.status(500).json({
            message: "Registration failed"
        });
    }
});

// USER LOGIN
app.post("/api/auth/login", async (req, res) => {
    try {
        await connectDB();

        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const user = await User.findOne({
            email: email.toLowerCase()
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing");
        }

        const token = jwt.sign(
            {
                id: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.json({
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        res.status(500).json({
            message: "Login failed"
        });
    }
});

// GET ALL EVENTS
app.get("/api/events", async (req, res) => {
    try {
        await connectDB();

        const events = await Event.find().sort({
            createdAt: -1
        });

        res.json({ events });

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch events"
        });
    }
});

// GET LOGGED-IN USER
app.get("/api/auth/me", authenticateToken, async (req, res) => {
    try {
        await connectDB();

        const user = await User.findById(req.user.id)
            .select("-password");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.json({ user });

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch user"
        });
    }
});

// ADMIN: CREATE EVENT
app.post(
    "/api/events",
    authenticateToken,
    adminOnly,
    async (req, res) => {
        try {
            await connectDB();

            const { title, description, date, venue } = req.body;

            if (!title) {
                return res.status(400).json({
                    message: "Event title is required"
                });
            }

            const event = await Event.create({
                title,
                description,
                date,
                venue,
                createdBy: req.user.id
            });

            res.status(201).json({
                message: "Event created successfully",
                event
            });

        } catch (error) {
            res.status(500).json({
                message: "Unable to create event"
            });
        }
    }
);

// START LOCAL SERVER
if (require.main === module) {
    const PORT = process.env.PORT || 3000;

    app.listen(PORT, () => {
        console.log(EventEase running on port ${PORT});
    });
}

// EXPORT FOR DEPLOYMENT
module.exports = app;
