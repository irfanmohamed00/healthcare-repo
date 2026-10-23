const DealerCredit = require("../models/DealerCredit");
const User = require("../models/User");

// ========================================
// GET LOGGED-IN USER
// ========================================

const getLoggedInUser = async (req) => {
    if (!req.user || !req.user.id) {
        return null;
    }

    return await User.findById(req.user.id);
};

// ========================================
// CALCULATE STATUS
// ========================================

const calculateStatus = (
    creditAmount,
    paidAmount,
    dueDate
) => {
    const credit = Number(creditAmount) || 0;
    const paid = Number(paidAmount) || 0;

    const outstanding = Math.max(
        0,
        credit - paid
    );

    if (outstanding === 0) {
        return "Paid";
    }

    if (paid > 0) {
        return "Partially Paid";
    }

    if (dueDate) {
        const today = new Date();

        today.setHours(0, 0, 0, 0);

        const due = new Date(dueDate);

        due.setHours(0, 0, 0, 0);

        if (due < today) {
            return "Overdue";
        }
    }

    return "Pending";
};

// ========================================
// GET PAYMENT TOTAL
// ========================================

const getPaymentsTotal = (payments) => {
    if (!Array.isArray(payments)) {
        return 0;
    }

    return payments.reduce(
        (sum, payment) => {
            return (
                sum +
                Number(payment.amount || 0)
            );
        },
        0
    );
};

// ========================================
// GET USER BRANCH
// ========================================

const getUserBranch = (user) => {
    return String(
        user?.branch || ""
    ).trim();
};

// ========================================
// CHECK BRANCH ACCESS
// ========================================

const canAccessCredit = (
    user,
    dealerCredit
) => {
    if (user.role === "owner") {
        return true;
    }

    if (user.role === "staff") {
        const userBranch =
            getUserBranch(user);

        const creditBranch =
            String(
                dealerCredit.branch || ""
            ).trim();

        return (
            userBranch !== "" &&
            userBranch === creditBranch
        );
    }

    return false;
};

// ========================================
// CREATE DEALER CREDIT
// ========================================

const createDealerCredit =
    async (req, res) => {
        try {
            const {
                dealerName,

                // Purchase information
                purchaseDate,

                // Credit information
                creditAmount,
                creditDate,
                dueDate,

                notes,
            } = req.body;

            const user =
                await getLoggedInUser(req);

            if (!user) {
                return res.status(401).json({
                    message:
                        "Logged-in user not found",
                });
            }

            // ========================================
            // REQUIRED FIELD VALIDATION
            // ========================================

            if (
                !dealerName ||
                !creditAmount ||
                !creditDate ||
                !dueDate ||
                !purchaseDate
            ) {
                return res.status(400).json({
                    message:
                        "Dealer name, purchase date, credit amount, credit date and due date are required",
                });
            }

            // ========================================
            // PURCHASE DATE VALIDATION
            // ========================================

            const purchaseDateValue =
                new Date(purchaseDate);

            if (
                Number.isNaN(
                    purchaseDateValue.getTime()
                )
            ) {
                return res.status(400).json({
                    message:
                        "Invalid purchase date",
                });
            }

            // ========================================
            // CREDIT AMOUNT
            // ========================================

            const amount =
                Number(creditAmount);

            if (
                !Number.isFinite(amount) ||
                amount <= 0
            ) {
                return res.status(400).json({
                    message:
                        "Credit amount must be greater than 0",
                });
            }

            // ========================================
            // CREDIT DATES
            // ========================================

            const creditDateValue =
                new Date(creditDate);

            const dueDateValue =
                new Date(dueDate);

            if (
                Number.isNaN(
                    creditDateValue.getTime()
                ) ||
                Number.isNaN(
                    dueDateValue.getTime()
                )
            ) {
                return res.status(400).json({
                    message:
                        "Invalid credit date or due date",
                });
            }

            if (
                dueDateValue <
                creditDateValue
            ) {
                return res.status(400).json({
                    message:
                        "Due date cannot be before credit date",
                });
            }

            // ========================================
            // STAFF BRANCH
            // ========================================

            const userBranch =
                getUserBranch(user);

            if (
                user.role === "staff" &&
                !userBranch
            ) {
                return res.status(400).json({
                    message:
                        "No branch is assigned to this staff account",
                });
            }

            // ========================================
            // CREDIT BRANCH
            // ========================================

            const creditBranch =
                user.role === "staff"
                    ? userBranch
                    : String(
                        req.body.branch || ""
                    ).trim();

            if (
                user.role === "owner" &&
                !creditBranch
            ) {
                return res.status(400).json({
                    message:
                        "Branch is required when owner creates a dealer credit",
                });
            }

            // ========================================
            // CREATE RECORD
            // ========================================

            const dealerCredit =
                await DealerCredit.create({

                    dealerName:
                        dealerName.trim(),

                    branch:
                        creditBranch,

                    // Purchase date only
                    purchaseDate:
                        purchaseDateValue,

                    // Credit information
                    creditAmount:
                        amount,

                    creditDate:
                        creditDateValue,

                    dueDate:
                        dueDateValue,

                    paidAmount: 0,

                    outstandingAmount:
                        amount,

                    status:
                        calculateStatus(
                            amount,
                            0,
                            dueDateValue
                        ),

                    notes:
                        String(
                            notes || ""
                        ).trim(),

                    payments: [],

                    createdBy:
                        user._id,
                });

            return res.status(201).json({
                message:
                    "Dealer credit created successfully",

                dealerCredit,
            });

        } catch (error) {
            console.error(
                "Create dealer credit error:",
                error
            );

            return res.status(500).json({
                message:
                    "Server error while creating dealer credit",

                error:
                    error.message,
            });
        }
    };

// ========================================
// GET DEALER CREDITS
// WITH PAGINATION + BRANCH FILTER
// ========================================

const getDealerCredits =
    async (req, res) => {
        try {
            const user =
                await getLoggedInUser(req);

            if (!user) {
                return res.status(401).json({
                    message:
                        "Logged-in user not found",
                });
            }

            // ========================================
            // PAGINATION
            // ========================================

            let page =
                Number(req.query.page) || 1;

            let limit =
                Number(req.query.limit) || 50;

            page = Math.max(1, page);

            limit = Math.min(
                Math.max(1, limit),
                100
            );

            const skip =
                (page - 1) * limit;

            // ========================================
            // BRANCH FILTER
            // ========================================

            const selectedBranch =
                String(
                    req.query.branch || ""
                ).trim();

            let query = {};

            // ========================================
            // STAFF
            // ========================================

            if (
                user.role === "staff"
            ) {
                const staffBranch =
                    getUserBranch(user);

                if (!staffBranch) {
                    return res.status(400).json({
                        message:
                            "No branch is assigned to this staff account",
                    });
                }

                query.branch =
                    staffBranch;
            }

            // ========================================
            // OWNER BRANCH FILTER
            // ========================================

            if (
                user.role === "owner" &&
                selectedBranch
            ) {
                query.branch =
                    selectedBranch;
            }

            // ========================================
            // TOTAL COUNT
            // ========================================

            const total =
                await DealerCredit.countDocuments(
                    query
                );

            const totalPages =
                Math.ceil(
                    total / limit
                );

            // ========================================
            // GET RECORDS
            // ========================================

            const credits =
                await DealerCredit
                    .find(query)
                    .populate(
                        "createdBy",
                        "name username branch"
                    )
                    .sort({
                        createdAt: -1,
                    })
                    .skip(skip)
                    .limit(limit)
                    .lean();

            // ========================================
            // UPDATE DISPLAY STATUS
            // ========================================

            const formattedCredits =
                credits.map(
                    (credit) => {

                        const calculatedStatus =
                            calculateStatus(
                                credit.creditAmount,
                                credit.paidAmount,
                                credit.dueDate
                            );

                        return {
                            ...credit,

                            status:
                                calculatedStatus,
                        };
                    }
                );

            // ========================================
            // SUMMARY
            // ========================================

            const summaryResult =
                await DealerCredit.aggregate([
                    {
                        $match:
                            query,
                    },

                    {
                        $group: {
                            _id: null,

                            totalCredits: {
                                $sum: 1,
                            },

                            totalCredit: {
                                $sum:
                                    "$creditAmount",
                            },

                            totalPaid: {
                                $sum:
                                    "$paidAmount",
                            },

                            totalOutstanding: {
                                $sum:
                                    "$outstandingAmount",
                            },
                        },
                    },
                ]);

            const summary =
                summaryResult[0] || {
                    totalCredits: 0,
                    totalCredit: 0,
                    totalPaid: 0,
                    totalOutstanding: 0,
                };

            // ========================================
            // BRANCH LIST
            // ========================================

            let branchQuery = {};

            if (
                user.role === "staff"
            ) {
                branchQuery.branch =
                    getUserBranch(user);
            }

            const branches =
                await DealerCredit.distinct(
                    "branch",
                    branchQuery
                );

            const cleanBranches =
                branches
                    .map((branch) =>
                        String(
                            branch || ""
                        ).trim()
                    )
                    .filter(Boolean)
                    .sort(
                        (a, b) =>
                            a.localeCompare(b)
                    );

            // ========================================
            // RESPONSE
            // ========================================

            return res.status(200).json({

                dealerCredits:
                    formattedCredits,

                pagination: {
                    page,
                    limit,
                    total,
                    totalPages,
                },

                summary: {
                    totalCredits:
                        summary.totalCredits ||
                        0,

                    totalCredit:
                        summary.totalCredit ||
                        0,

                    totalPaid:
                        summary.totalPaid ||
                        0,

                    totalOutstanding:
                        summary.totalOutstanding ||
                        0,
                },

                branches:
                    cleanBranches,
            });

        } catch (error) {
            console.error(
                "Get dealer credits error:",
                error
            );

            return res.status(500).json({
                message:
                    "Server error while fetching dealer credits",

                error:
                    error.message,
            });
        }
    };

// ========================================
// EDIT DEALER CREDIT
// ========================================

const editDealerCredit =
    async (req, res) => {
        try {
            const { id } =
                req.params;

            const {
                dealerName,

                // Purchase information
                purchaseDate,

                // Credit information
                creditAmount,
                creditDate,
                dueDate,

                notes,
            } = req.body;

            const user =
                await getLoggedInUser(req);

            if (!user) {
                return res.status(401).json({
                    message:
                        "Logged-in user not found",
                });
            }

            // ========================================
            // BASIC VALIDATION
            // ========================================

            if (
                !dealerName ||
                !creditAmount ||
                !creditDate ||
                !dueDate ||
                !purchaseDate
            ) {
                return res.status(400).json({
                    message:
                        "Dealer name, purchase date, credit amount, credit date and due date are required",
                });
            }

            // ========================================
            // PURCHASE DATE VALIDATION
            // ========================================

            const purchaseDateValue =
                new Date(purchaseDate);

            if (
                Number.isNaN(
                    purchaseDateValue.getTime()
                )
            ) {
                return res.status(400).json({
                    message:
                        "Invalid purchase date",
                });
            }

            // ========================================
            // CREDIT AMOUNT
            // ========================================

            const amount =
                Number(creditAmount);

            if (
                !Number.isFinite(amount) ||
                amount <= 0
            ) {
                return res.status(400).json({
                    message:
                        "Credit amount must be greater than 0",
                });
            }

            // ========================================
            // CREDIT DATES
            // ========================================

            const creditDateValue =
                new Date(creditDate);

            const dueDateValue =
                new Date(dueDate);

            if (
                Number.isNaN(
                    creditDateValue.getTime()
                ) ||
                Number.isNaN(
                    dueDateValue.getTime()
                )
            ) {
                return res.status(400).json({
                    message:
                        "Invalid credit date or due date",
                });
            }

            if (
                dueDateValue <
                creditDateValue
            ) {
                return res.status(400).json({
                    message:
                        "Due date cannot be before credit date",
                });
            }

            // ========================================
            // FIND CREDIT
            // ========================================

            const dealerCredit =
                await DealerCredit.findById(
                    id
                );

            if (!dealerCredit) {
                return res.status(404).json({
                    message:
                        "Dealer credit not found",
                });
            }

            // ========================================
            // BRANCH ACCESS
            // ========================================

            if (
                !canAccessCredit(
                    user,
                    dealerCredit
                )
            ) {
                return res.status(403).json({
                    message:
                        "You cannot edit a dealer credit from another branch",
                });
            }

            // ========================================
            // CHECK PAID AMOUNT
            // ========================================

            const paidAmount =
                Number(
                    dealerCredit.paidAmount ||
                    0
                );

            if (
                paidAmount > amount
            ) {
                return res.status(400).json({
                    message:
                        "Credit amount cannot be less than the amount already paid",
                });
            }

            // ========================================
            // UPDATE DEALER
            // ========================================

            dealerCredit.dealerName =
                dealerName.trim();

            // ========================================
            // UPDATE PURCHASE DATE
            // ========================================

            dealerCredit.purchaseDate =
                purchaseDateValue;

            // ========================================
            // UPDATE CREDIT
            // ========================================

            dealerCredit.creditAmount =
                amount;

            dealerCredit.creditDate =
                creditDateValue;

            dealerCredit.dueDate =
                dueDateValue;

            dealerCredit.notes =
                String(
                    notes || ""
                ).trim();

            dealerCredit.outstandingAmount =
                Math.max(
                    0,
                    amount -
                        paidAmount
                );

            dealerCredit.status =
                calculateStatus(
                    amount,
                    paidAmount,
                    dueDateValue
                );

            await dealerCredit.save();

            return res.status(200).json({
                message:
                    "Dealer credit updated successfully",

                dealerCredit,
            });

        } catch (error) {
            console.error(
                "Edit dealer credit error:",
                error
            );

            return res.status(500).json({
                message:
                    "Server error while editing dealer credit",

                error:
                    error.message,
            });
        }
    };

// ========================================
// DELETE DEALER CREDIT
// ========================================

const deleteDealerCredit =
    async (req, res) => {
        try {
            const { id } =
                req.params;

            const user =
                await getLoggedInUser(req);

            if (!user) {
                return res.status(401).json({
                    message:
                        "Logged-in user not found",
                });
            }

            const dealerCredit =
                await DealerCredit.findById(
                    id
                );

            if (!dealerCredit) {
                return res.status(404).json({
                    message:
                        "Dealer credit not found",
                });
            }

            if (
                !canAccessCredit(
                    user,
                    dealerCredit
                )
            ) {
                return res.status(403).json({
                    message:
                        "You cannot delete a dealer credit from another branch",
                });
            }

            await DealerCredit.findByIdAndDelete(
                id
            );

            return res.status(200).json({
                message:
                    "Dealer credit deleted successfully",
            });

        } catch (error) {
            console.error(
                "Delete dealer credit error:",
                error
            );

            return res.status(500).json({
                message:
                    "Server error while deleting dealer credit",

                error:
                    error.message,
            });
        }
    };

// ========================================
// RECORD DEALER PAYMENT
// ========================================

const recordDealerPayment =
    async (req, res) => {
        try {
            const { id } =
                req.params;

            const {
                paymentAmount,
                paymentDate,
                notes,
            } = req.body;

            const user =
                await getLoggedInUser(req);

            if (!user) {
                return res.status(401).json({
                    message:
                        "Logged-in user not found",
                });
            }

            const amount =
                Number(paymentAmount);

            if (
                !Number.isFinite(amount) ||
                amount <= 0
            ) {
                return res.status(400).json({
                    message:
                        "Payment amount must be greater than 0",
                });
            }

            const dealerCredit =
                await DealerCredit.findById(
                    id
                );

            if (!dealerCredit) {
                return res.status(404).json({
                    message:
                        "Dealer credit not found",
                });
            }

            if (
                !canAccessCredit(
                    user,
                    dealerCredit
                )
            ) {
                return res.status(403).json({
                    message:
                        "You cannot record payment for another branch",
                });
            }

            const outstanding =
                Number(
                    dealerCredit.outstandingAmount ||
                    0
                );

            if (
                outstanding <= 0
            ) {
                return res.status(400).json({
                    message:
                        "This dealer credit is already fully paid",
                });
            }

            if (
                amount > outstanding
            ) {
                return res.status(400).json({
                    message:
                        `Payment cannot exceed outstanding amount of ₹${outstanding.toLocaleString(
                            "en-IN"
                        )}`,
                });
            }

            const finalPaymentDate =
                paymentDate
                    ? new Date(paymentDate)
                    : new Date();

            if (
                Number.isNaN(
                    finalPaymentDate.getTime()
                )
            ) {
                return res.status(400).json({
                    message:
                        "Invalid payment date",
                });
            }

            dealerCredit.payments =
                dealerCredit.payments || [];

            dealerCredit.payments.push({
                amount,

                paymentDate:
                    finalPaymentDate,

                notes:
                    String(
                        notes || ""
                    ).trim(),
            });

            const paymentsTotal =
                getPaymentsTotal(
                    dealerCredit.payments
                );

            const oldPaidAmount =
                Number(
                    dealerCredit.paidAmount ||
                    0
                );

            const previousPaymentTotal =
                paymentsTotal - amount;

            const legacyPaid =
                Math.max(
                    0,
                    oldPaidAmount -
                        previousPaymentTotal
                );

            const newPaidAmount =
                legacyPaid +
                paymentsTotal;

            const newOutstandingAmount =
                Math.max(
                    0,
                    Number(
                        dealerCredit.creditAmount
                    ) -
                        newPaidAmount
                );

            dealerCredit.paidAmount =
                newPaidAmount;

            dealerCredit.outstandingAmount =
                newOutstandingAmount;

            dealerCredit.status =
                calculateStatus(
                    dealerCredit.creditAmount,
                    newPaidAmount,
                    dealerCredit.dueDate
                );

            await dealerCredit.save();

            return res.status(200).json({
                message:
                    "Dealer payment recorded successfully",

                dealerCredit,
            });

        } catch (error) {
            console.error(
                "Record dealer payment error:",
                error
            );

            return res.status(500).json({
                message:
                    "Server error while recording dealer payment",

                error:
                    error.message,
            });
        }
    };

// ========================================
// EDIT DEALER PAYMENT
// ========================================

const editDealerPayment =
    async (req, res) => {
        try {
            const {
                id,
                paymentId,
            } = req.params;

            const {
                paymentAmount,
                paymentDate,
                notes,
            } = req.body;

            const user =
                await getLoggedInUser(req);

            if (!user) {
                return res.status(401).json({
                    message:
                        "Logged-in user not found",
                });
            }

            const amount =
                Number(paymentAmount);

            if (
                !Number.isFinite(amount) ||
                amount <= 0
            ) {
                return res.status(400).json({
                    message:
                        "Payment amount must be greater than 0",
                });
            }

            const dealerCredit =
                await DealerCredit.findById(
                    id
                );

            if (!dealerCredit) {
                return res.status(404).json({
                    message:
                        "Dealer credit not found",
                });
            }

            if (
                !canAccessCredit(
                    user,
                    dealerCredit
                )
            ) {
                return res.status(403).json({
                    message:
                        "You cannot edit payment for another branch",
                });
            }

            dealerCredit.payments =
                dealerCredit.payments || [];

            const payment =
                dealerCredit.payments.id(
                    paymentId
                );

            if (!payment) {
                return res.status(404).json({
                    message:
                        "Payment not found",
                });
            }

            const oldPaymentsTotal =
                getPaymentsTotal(
                    dealerCredit.payments
                );

            const oldPaidAmount =
                Number(
                    dealerCredit.paidAmount ||
                    0
                );

            const legacyPaid =
                Math.max(
                    0,
                    oldPaidAmount -
                        oldPaymentsTotal
                );

            const newPaymentsTotal =
                oldPaymentsTotal -
                Number(
                    payment.amount || 0
                ) +
                amount;

            const newPaidAmount =
                legacyPaid +
                newPaymentsTotal;

            const creditAmount =
                Number(
                    dealerCredit.creditAmount
                );

            if (
                newPaidAmount >
                creditAmount
            ) {
                return res.status(400).json({
                    message:
                        `Payment cannot make total paid exceed credit amount of ₹${creditAmount.toLocaleString(
                            "en-IN"
                        )}`,
                });
            }

            payment.amount =
                amount;

            if (paymentDate) {
                const newDate =
                    new Date(paymentDate);

                if (
                    Number.isNaN(
                        newDate.getTime()
                    )
                ) {
                    return res.status(400).json({
                        message:
                            "Invalid payment date",
                    });
                }

                payment.paymentDate =
                    newDate;
            }

            payment.notes =
                String(
                    notes || ""
                ).trim();

            dealerCredit.paidAmount =
                newPaidAmount;

            dealerCredit.outstandingAmount =
                Math.max(
                    0,
                    creditAmount -
                        newPaidAmount
                );

            dealerCredit.status =
                calculateStatus(
                    creditAmount,
                    newPaidAmount,
                    dealerCredit.dueDate
                );

            await dealerCredit.save();

            return res.status(200).json({
                message:
                    "Dealer payment updated successfully",

                dealerCredit,
            });

        } catch (error) {
            console.error(
                "Edit dealer payment error:",
                error
            );

            return res.status(500).json({
                message:
                    "Server error while editing dealer payment",

                error:
                    error.message,
            });
        }
    };

// ========================================
// DELETE DEALER PAYMENT
// OWNER ONLY
// ========================================

const deleteDealerPayment =
    async (req, res) => {
        try {
            const {
                id,
                paymentId,
            } = req.params;

            const user =
                await getLoggedInUser(req);

            if (!user) {
                return res.status(401).json({
                    message:
                        "Logged-in user not found",
                });
            }

            if (
                user.role !== "owner"
            ) {
                return res.status(403).json({
                    message:
                        "Only the owner can delete dealer payments",
                });
            }

            const dealerCredit =
                await DealerCredit.findById(
                    id
                );

            if (!dealerCredit) {
                return res.status(404).json({
                    message:
                        "Dealer credit not found",
                });
            }

            dealerCredit.payments =
                dealerCredit.payments || [];

            const payment =
                dealerCredit.payments.id(
                    paymentId
                );

            if (!payment) {
                return res.status(404).json({
                    message:
                        "Payment not found",
                });
            }

            const oldPaymentsTotal =
                getPaymentsTotal(
                    dealerCredit.payments
                );

            const oldPaidAmount =
                Number(
                    dealerCredit.paidAmount ||
                    0
                );

            const legacyPaid =
                Math.max(
                    0,
                    oldPaidAmount -
                        oldPaymentsTotal
                );

            payment.deleteOne();

            const newPaymentsTotal =
                getPaymentsTotal(
                    dealerCredit.payments
                );

            const newPaidAmount =
                legacyPaid +
                newPaymentsTotal;

            const creditAmount =
                Number(
                    dealerCredit.creditAmount
                );

            dealerCredit.paidAmount =
                newPaidAmount;

            dealerCredit.outstandingAmount =
                Math.max(
                    0,
                    creditAmount -
                        newPaidAmount
                );

            dealerCredit.status =
                calculateStatus(
                    creditAmount,
                    newPaidAmount,
                    dealerCredit.dueDate
                );

            await dealerCredit.save();

            return res.status(200).json({
                message:
                    "Dealer payment deleted successfully",

                dealerCredit,
            });

        } catch (error) {
            console.error(
                "Delete dealer payment error:",
                error
            );

            return res.status(500).json({
                message:
                    "Server error while deleting dealer payment",

                error:
                    error.message,
            });
        }
    };

// ========================================
// EXPORTS
// ========================================

module.exports = {
    createDealerCredit,
    getDealerCredits,
    editDealerCredit,
    deleteDealerCredit,
    recordDealerPayment,
    editDealerPayment,
    deleteDealerPayment,
};