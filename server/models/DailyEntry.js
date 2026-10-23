const mongoose = require("mongoose");

// ========================================
// EXPENSE SCHEMA
// ========================================

const expenseSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },

        amount: {
            type: Number,
            required: true,
            min: 0,
        },
    },
    {
        _id: true,
    }
);

// ========================================
// DAILY ENTRY SCHEMA
// ========================================

const dailyEntrySchema = new mongoose.Schema(
    {
        // ========================================
        // DATE
        // ========================================

        date: {
            type: Date,
            required: true,
        },

        // ========================================
        // TOTAL CLIENTS
        // ========================================

        totalClients: {
            type: Number,
            required: true,
            min: 0,
        },

        // ========================================
        // TOTAL INCOME
        // ========================================

        totalIncome: {
            type: Number,
            required: true,
            min: 0,
        },

        // ========================================
        // EXPENSES
        // ========================================

        expenses: {
            type: [expenseSchema],
            default: [],
        },

        // ========================================
        // TOTAL EXPENSE
        // ========================================

        totalExpense: {
            type: Number,
            required: true,
            min: 0,
        },

        // ========================================
        // NOTES
        // ========================================

        notes: {
            type: String,
            trim: true,
        },

        // ========================================
        // BRANCH
        // ========================================

        branch: {
            type: String,
            trim: true,
            default: "",
        },

        // ========================================
        // CREATED BY
        // ========================================

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: false,
        },
    },

    {
        timestamps: true,
    }
);

// ========================================
// INDEXES
// ========================================

dailyEntrySchema.index({
    branch: 1,
});

dailyEntrySchema.index({
    date: 1,
});

dailyEntrySchema.index({
    createdBy: 1,
});

// ========================================
// EXPORT
// ========================================

module.exports =
    mongoose.model(
        "DailyEntry",
        dailyEntrySchema
    );