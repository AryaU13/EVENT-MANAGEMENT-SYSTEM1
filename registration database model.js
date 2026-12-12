const mongoose = require("mongoose");

const registrationSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    event: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Event",
        required: true
    },
    registeredAt: {
        type: Date,
        default: Date.now
    }
});

// One registration per participant per event
registrationSchema.index(
    { user: 1, event: 1 },
    { unique: true }
);

const Registration =
    mongoose.models.Registration ||
    mongoose.model("Registration", registrationSchema);

module.exports = Registration
