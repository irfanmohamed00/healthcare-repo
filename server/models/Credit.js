const mongoose = require("mongoose");

const creditSchema = new mongoose.Schema(
    {
        branch: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Branch",
            required: true,
        },

        dealer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Dealer",
            required: true,
        },

        invoiceNumber: {
            type: String,
            required: true,
            trim: true,
        },

        invoiceDate: {
            type: Date,
            required: true,
        },

        creditAmount: {
            type: Number,
            required: true,
            min: 0,
        },

        dueDate: {
            type: Date,
            required: true,
        },

        paidDate: {
            type: Date,
            default: null,
        },

        status: {
            type: String,
            enum: ["Pending", "Paid"],
            default: "Pending",
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("Credit", creditSchema);