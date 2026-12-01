const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const activeSessionSchema = new Schema(
    {
        sessionId: {
            type: String,
            required: true,
        },
        createdAt: {
            type: Date,
            default: Date.now,
        },
        expiresAt: {
            type: Date,
            required: true,
        },
    },
    { _id: false }
);

const userSchema = new Schema({
    fullName: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100,
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        maxlength: 254,
    },
    password: {
        type: String,
        required: true,
        select: false,
    },
    securityQuestion: {
        type: String,
        required: true,
        trim: true,
    },
    securityAnswer: {
        type: String,
        required: true,
        select: false,
    },
    activeSessions: {
        type: [activeSessionSchema],
        default: [],
        select: false,
    },
    createdOn: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model("User", userSchema);