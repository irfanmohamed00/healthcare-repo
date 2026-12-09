const mongoose = require("mongoose");

const cleanupLogSchema = new mongoose.Schema(
    {
        // One cleanup record per calendar cycle, e.g. 2026-12
        cycleKey: {
            type: String,
            required: true,
            unique: true,
            index: true,
        },

        targetMonth: {
            type: String,
            required: true,
        },

        targetMonthLabel: {
            type: String,
            required: true,
        },

        status: {
            type: String,
            enum: ["completed"],
            default: "completed",
        },

        dailyEntriesDeleted: {
            type: Number,
            default: 0,
        },

        fullyPaidDealerCreditsDeleted: {
            type: Number,
            default: 0,
        },

        completedAt: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("CleanupLog", cleanupLogSchema);