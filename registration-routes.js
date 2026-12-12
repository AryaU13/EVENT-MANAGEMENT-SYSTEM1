const express = require("express");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

const router = express.Router();

const Registration = require("mongoose").models.Registration ||
    require("./registration");

async function connectDB() {
    if (mongoose.connection.readyState !== 1) {
        await mongoose.connect(process.env.MONGODB_URI);
    }
}

// Authentication
function authenticateToken(req, res, next) {
    const header = req.headers.authorization;
    const token = header && header.split(" ")[1];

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

// REGISTER FOR AN EVENT
router.post("/", authenticateToken, async (req, res) => {
    try {
        await connectDB();

        if (req.user.role !== "participant") {
            return res.status(403).json({
                message: "Only participants can register"
            });
        }

        const { eventId } = req.body;

        if (!mongoose.Types.ObjectId.isValid(eventId)) {
            return res.status(400).json({
                message: "Invalid event ID"
            });
        }

        const Event = mongoose.model("Event");

        const event = await Event.findById(eventId);

        if (!event) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        const registration = await Registration.create({
            user: req.user.id,
            event: eventId
        });

        res.status(201).json({
            message: "Event registration successful",
            registration
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Already registered for this event"
            });
        }

        res.status(500).json({
            message: "Registration failed"
        });
    }
});

// VIEW MY REGISTRATIONS
router.get("/mine", authenticateToken, async (req, res) => {
    try {
        await connectDB();

        const registrations = await Registration.find({
            user: req.user.id
        }).populate("event");

        res.json({ registrations });

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch registrations"
        });
    }
});

// CANCEL REGISTRATION
router.delete("/:id", authenticateToken, async (req, res) => {
    try {
        await connectDB();

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid registration ID"
            });
        }

        const registration = await Registration.findOneAndDelete({
            _id: req.params.id,
            user: req.user.id
        });

        if (!registration) {
            return res.status(404).json({
                message: "Registration not found"
            });
        }

        res.json({
            message: "Registration cancelled successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Cancellation failed"
        });
    }
});

module.exports = router;
