const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema({
    amount: {
        type: Number,
        required: true,
        min: 0,
    },

    paymentDate: {
        type: Date,
        required: true,
    },

    notes: {
        type: String,
        trim: true,
        default: "",
    },
}, {
    timestamps: true,
});


const dealerCreditSchema = new mongoose.Schema({

    // =========================
    // DEALER
    // =========================

    dealerName: {
        type: String,
        required: true,
        trim: true,
    },

    branch: {
        type: String,
        trim: true,
        default: "",
    },


    // =========================
    // PURCHASE INFORMATION
    // =========================

    purchaseDetails: {
        type: String,
        trim: true,
        default: "",
    },

    purchaseAmount: {
        type: Number,
        min: 0,
        default: 0,
    },

    purchaseDate: {
        type: Date,
        default: null,
    },


    // =========================
    // CREDIT INFORMATION
    // =========================

    creditAmount: {
        type: Number,
        required: true,
        min: 0,
    },

    creditDate: {
        type: Date,
        required: true,
    },

    dueDate: {
        type: Date,
        required: true,
    },


    // =========================
    // PAYMENT INFORMATION
    // =========================

    paidAmount: {
        type: Number,
        default: 0,
        min: 0,
    },

    outstandingAmount: {
        type: Number,
        default: 0,
        min: 0,
    },

    status: {
        type: String,
        enum: [
            "Pending",
            "Partially Paid",
            "Paid",
            "Overdue",
        ],
        default: "Pending",
    },


    // =========================
    // NOTES
    // =========================

    notes: {
        type: String,
        trim: true,
        default: "",
    },


    // =========================
    // PAYMENTS
    // =========================

    payments: {
        type: [paymentSchema],
        default: [],
    },


    // =========================
    // CREATED BY
    // =========================

    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: false,
    },

}, {
    timestamps: true,
});


// =========================
// INDEXES
// =========================

dealerCreditSchema.index({ branch: 1 });
dealerCreditSchema.index({ creditDate: 1 });
dealerCreditSchema.index({ status: 1 });
dealerCreditSchema.index({ createdBy: 1 });
dealerCreditSchema.index({ purchaseDate: 1 });


module.exports = mongoose.model(
    "DealerCredit",
    dealerCreditSchema
);