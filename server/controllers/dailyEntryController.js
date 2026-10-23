const DailyEntry = require("../models/DailyEntry");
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

const canAccessEntry = (
    user,
    entry
) => {

    // OWNER CAN ACCESS ALL BRANCHES
    if (user.role === "owner") {
        return true;
    }

    // STAFF CAN ACCESS ONLY THEIR BRANCH
    if (user.role === "staff") {

        const userBranch =
            getUserBranch(user);

        const entryBranch =
            String(
                entry.branch || ""
            ).trim();

        return (
            userBranch !== "" &&
            userBranch === entryBranch
        );
    }

    return false;
};

// ========================================
// CREATE DAILY ENTRY
// ========================================

const createDailyEntry = async (
    req,
    res
) => {

    try {

        const {
            date,
            totalClients,
            totalIncome,
            expenses,
            notes,
        } = req.body;

        const user =
            await getLoggedInUser(req);

        if (!user) {
            return res.status(401).json({
                message:
                    "Logged-in user not found.",
            });
        }

        const userBranch =
            getUserBranch(user);

        // STAFF MUST HAVE BRANCH
        if (
            user.role === "staff" &&
            !userBranch
        ) {
            return res.status(400).json({
                message:
                    "No branch is assigned to this staff account.",
            });
        }

        // ========================================
        // CLIENTS
        // ========================================

        const clients =
            Number(totalClients);

        if (
            !Number.isFinite(clients) ||
            clients < 0
        ) {
            return res.status(400).json({
                message:
                    "Total clients must be a valid number.",
            });
        }

        // ========================================
        // INCOME
        // ========================================

        const income =
            Number(totalIncome);

        if (
            !Number.isFinite(income) ||
            income < 0
        ) {
            return res.status(400).json({
                message:
                    "Total income must be a valid number.",
            });
        }

        // ========================================
        // EXPENSES
        // ========================================

        const expenseList =
            Array.isArray(expenses)
                ? expenses
                : [];

        const cleanedExpenses =
            expenseList
                .filter(
                    (expense) =>
                        String(
                            expense?.name || ""
                        ).trim() !== ""
                )
                .map(
                    (expense) => ({
                        name:
                            String(
                                expense.name
                            ).trim(),

                        amount:
                            Number(
                                expense.amount ||
                                0
                            ),
                    })
                );

        const invalidExpense =
            cleanedExpenses.find(
                (expense) =>
                    !Number.isFinite(
                        expense.amount
                    ) ||
                    expense.amount < 0
            );

        if (invalidExpense) {
            return res.status(400).json({
                message:
                    "Expense amounts must be valid numbers.",
            });
        }

        // ========================================
        // TOTAL EXPENSE
        // ========================================

        const totalExpense =
            cleanedExpenses.reduce(
                (
                    total,
                    expense
                ) => {

                    return (
                        total +
                        expense.amount
                    );

                },
                0
            );

        // ========================================
        // CREATE
        // ========================================

        const dailyEntry =
            await DailyEntry.create({

                date,

                totalClients:
                    clients,

                totalIncome:
                    income,

                expenses:
                    cleanedExpenses,

                totalExpense,

                notes:
                    String(
                        notes || ""
                    ).trim(),

                // Branch comes from
                // logged-in user
                branch:
                    userBranch,

                createdBy:
                    user._id,
            });

        return res.status(201).json({

            message:
                "Daily entry saved successfully!",

            data:
                dailyEntry,

        });

    } catch (error) {

        console.error(
            "Create Daily Entry Error:",
            error
        );

        return res.status(500).json({

            message:
                "Failed to save daily entry",

            error:
                error.message,

        });
    }
};

// ========================================
// GET DAILY ENTRIES
// PAGINATION + BRANCH + DATE FILTER
// ========================================

const getDailyEntries = async (
    req,
    res
) => {

    try {

        const user =
            await getLoggedInUser(req);

        if (!user) {
            return res.status(401).json({
                message:
                    "Logged-in user not found.",
            });
        }

        // ========================================
        // PAGINATION
        // ========================================

        let page =
            Number(
                req.query.page
            ) || 1;

        let limit =
            Number(
                req.query.limit
            ) || 50;

        // Minimum page = 1
        page =
            Math.max(
                1,
                page
            );

        // Daily-entry requests are capped at 100 records.
        // Monthly report requests can return up to 1000 records.
        const maxLimit = req.query.month ? 1000 : 100;
        limit = Math.min(Math.max(1, limit), maxLimit);

        const skip =
            (page - 1) *
            limit;

        // ========================================
        // QUERY
        // ========================================

        const query = {};

        // ========================================
        // START DATE
        // ========================================

        if (
            req.query.startDate
        ) {

            const startDate =
                new Date(
                    `${req.query.startDate}T00:00:00.000Z`
                );

            if (
                !Number.isNaN(
                    startDate.getTime()
                )
            ) {

                query.date = {
                    ...(query.date || {}),
                    $gte:
                        startDate,
                };
            }
        }

        // ========================================
        // END DATE
        // ========================================

        if (
            req.query.endDate
        ) {

            const endDate =
                new Date(
                    `${req.query.endDate}T23:59:59.999Z`
                );

            if (
                !Number.isNaN(
                    endDate.getTime()
                )
            ) {

                query.date = {
                    ...(query.date || {}),
                    $lte:
                        endDate,
                };
            }
        }

        // ========================================
        // STAFF BRANCH
        // ========================================

        if (
            user.role === "staff"
        ) {

            const staffBranch =
                getUserBranch(user);

            if (!staffBranch) {

                return res.status(400).json({
                    message:
                        "No branch is assigned to this staff account.",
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
            req.query.branch &&
            String(
                req.query.branch
            ).trim() !== "" &&
            req.query.branch !== "all"
        ) {

            query.branch =
                String(
                    req.query.branch
                ).trim();
        }

        // ========================================
        // AVAILABLE MONTHS
        // Ignore date/month filters when discovering
        // months, but preserve the user's branch access.
        // ========================================

       
        // ========================================
        // AVAILABLE MONTHS
        // Ignore date/month filters when discovering
        // months, but preserve the user's branch access.
        // ========================================

        const monthQuery = { ...query };
        delete monthQuery.date;

        const monthResults = await DailyEntry.aggregate([
            { $match: monthQuery },
            {
                $group: {
                    _id: {
                        $dateToString: {
                            format: "%Y-%m",
                            date: "$date",
                            timezone: "UTC",
                        },
                    },
                },
            },
            { $sort: { _id: -1 } },
        ]);

        const availableMonths = monthResults
            .map((item) => item._id)
            .filter(Boolean);

        // ========================================
        // SELECTED MONTH FILTER
        // Monthly selection takes priority over
        // startDate/endDate filters.
        // ========================================

        if (req.query.month !== undefined && req.query.month !== "") {
            const match = String(req.query.month).match(/^(\d{4})-(0[1-9]|1[0-2])$/);

            if (!match) {
                return res.status(400).json({
                    message: "Invalid month. Use YYYY-MM format.",
                });
            }

            const year = Number(match[1]);
            const monthNumber = Number(match[2]);
            const monthStart = new Date(Date.UTC(year, monthNumber - 1, 1));
            const nextMonthStart = new Date(Date.UTC(year, monthNumber, 1));

            query.date = {
                $gte: monthStart,
                $lt: nextMonthStart,
            };
        }

        // ========================================
        // TOTAL RECORD COUNT
        // ========================================

        const total =
            await DailyEntry.countDocuments(
                query
            );

        const totalPages =
            Math.ceil(
                total / limit
            );

        // ========================================
        // GET ONLY CURRENT PAGE
        // ========================================

        const entries =
            await DailyEntry
                .find(query)
                .populate(
                    "createdBy",
                    "name username role branch"
                )
                .sort({
                    date: -1,
                    createdAt: -1,
                })
                .skip(skip)
                .limit(limit)
                .lean();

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
            await DailyEntry.distinct(
                "branch",
                branchQuery
            );

        const cleanBranches =
            branches
                .map(
                    (branch) =>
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
        // SUMMARY
        // CALCULATED BY MONGODB
        // ========================================

        const summaryResult =
            await DailyEntry.aggregate([
                {
                    $match:
                        query,
                },

                {
                    $group: {

                        _id: null,

                        totalEntries: {
                            $sum: 1,
                        },

                        totalClients: {
                            $sum:
                                "$totalClients",
                        },

                        totalIncome: {
                            $sum:
                                "$totalIncome",
                        },

                        totalExpense: {
                            $sum:
                                "$totalExpense",
                        },

                    },
                },
            ]);

        const summary =
            summaryResult[0] || {

                totalEntries:
                    0,

                totalClients:
                    0,

                totalIncome:
                    0,

                totalExpense:
                    0,
            };

        // ========================================
        // RESPONSE
        // ========================================

                return res.status(200).json({
            message: "Daily entries fetched successfully",
            data: entries,
            pagination: {
                page,
                limit,
                total,
                totalPages,
            },
            summary: {
                totalEntries: summary.totalEntries || 0,
                totalClients: summary.totalClients || 0,
                totalIncome: summary.totalIncome || 0,
                totalExpense: summary.totalExpense || 0,
            },
            branches: cleanBranches,
            availableMonths,
        });
    } catch (error) {

        console.error(
            "Get Daily Entries Error:",
            error
        );

        return res.status(500).json({

            message:
                "Failed to fetch daily entries",

            error:
                error.message,

        });
    }
};

// ========================================
// GET ONE DAILY ENTRY
// ========================================

const getDailyEntryById =
    async (
        req,
        res
    ) => {

        try {

            const user =
                await getLoggedInUser(req);

            if (!user) {

                return res.status(401).json({
                    message:
                        "Logged-in user not found.",
                });
            }

            const entry =
                await DailyEntry
                    .findById(
                        req.params.id
                    )
                    .populate(
                        "createdBy",
                        "name username role branch"
                    );

            if (!entry) {

                return res.status(404).json({
                    message:
                        "Daily entry not found",
                });
            }

            // STAFF BRANCH SECURITY

            if (
                !canAccessEntry(
                    user,
                    entry
                )
            ) {

                return res.status(403).json({
                    message:
                        "You do not have access to this branch entry.",
                });
            }

            return res.status(200).json({

                message:
                    "Daily entry fetched successfully",

                data:
                    entry,

            });

        } catch (error) {

            console.error(
                "Get Daily Entry Error:",
                error
            );

            return res.status(500).json({

                message:
                    "Failed to fetch daily entry",

                error:
                    error.message,

            });
        }
    };

// ========================================
// UPDATE DAILY ENTRY
// ========================================

const updateDailyEntry =
    async (
        req,
        res
    ) => {

        try {

            const {
                id,
            } = req.params;

            const {
                date,
                totalClients,
                totalIncome,
                expenses,
                notes,
            } = req.body;

            const user =
                await getLoggedInUser(
                    req
                );

            if (!user) {

                return res.status(401).json({
                    message:
                        "Logged-in user not found.",
                });
            }

            const entry =
                await DailyEntry.findById(
                    id
                );

            if (!entry) {

                return res.status(404).json({
                    message:
                        "Daily entry not found",
                });
            }

            // BRANCH SECURITY

            if (
                !canAccessEntry(
                    user,
                    entry
                )
            ) {

                return res.status(403).json({
                    message:
                        "You cannot edit an entry from another branch.",
                });
            }

            const clients =
                Number(
                    totalClients
                );

            if (
                !Number.isFinite(
                    clients
                ) ||
                clients < 0
            ) {

                return res.status(400).json({
                    message:
                        "Total clients must be a valid number.",
                });
            }

            const income =
                Number(
                    totalIncome
                );

            if (
                !Number.isFinite(
                    income
                ) ||
                income < 0
            ) {

                return res.status(400).json({
                    message:
                        "Total income must be a valid number.",
                });
            }

            const expenseList =
                Array.isArray(
                    expenses
                )
                    ? expenses
                    : [];

            const cleanedExpenses =
                expenseList
                    .filter(
                        (expense) =>
                            String(
                                expense?.name ||
                                ""
                            ).trim() !== ""
                    )
                    .map(
                        (expense) => ({

                            name:
                                String(
                                    expense.name
                                ).trim(),

                            amount:
                                Number(
                                    expense.amount ||
                                    0
                                ),

                        })
                    );

            const invalidExpense =
                cleanedExpenses.find(
                    (expense) =>
                        !Number.isFinite(
                            expense.amount
                        ) ||
                        expense.amount < 0
                );

            if (
                invalidExpense
            ) {

                return res.status(400).json({
                    message:
                        "Expense amounts must be valid numbers.",
                });
            }

            const totalExpense =
                cleanedExpenses.reduce(
                    (
                        total,
                        expense
                    ) => {

                        return (
                            total +
                            expense.amount
                        );

                    },
                    0
                );

            entry.date =
                date;

            entry.totalClients =
                clients;

            entry.totalIncome =
                income;

            entry.expenses =
                cleanedExpenses;

            entry.totalExpense =
                totalExpense;

            entry.notes =
                String(
                    notes || ""
                ).trim();

            // IMPORTANT:
            // branch and createdBy
            // are NOT changed.

            await entry.save();

            const updatedEntry =
                await DailyEntry
                    .findById(
                        id
                    )
                    .populate(
                        "createdBy",
                        "name username role branch"
                    );

            return res.status(200).json({

                message:
                    "Daily entry updated successfully",

                data:
                    updatedEntry,

            });

        } catch (error) {

            console.error(
                "Update Daily Entry Error:",
                error
            );

            return res.status(500).json({

                message:
                    "Failed to update daily entry",

                error:
                    error.message,

            });
        }
    };

// ========================================
// DELETE DAILY ENTRY
// ========================================

const deleteDailyEntry =
    async (
        req,
        res
    ) => {

        try {

            const {
                id,
            } = req.params;

            const user =
                await getLoggedInUser(
                    req
                );

            if (!user) {

                return res.status(401).json({
                    message:
                        "Logged-in user not found.",
                });
            }

            const entry =
                await DailyEntry.findById(
                    id
                );

            if (!entry) {

                return res.status(404).json({
                    message:
                        "Daily entry not found",
                });
            }

            // BRANCH SECURITY

            if (
                !canAccessEntry(
                    user,
                    entry
                )
            ) {

                return res.status(403).json({
                    message:
                        "You cannot delete an entry from another branch.",
                });
            }

            await DailyEntry.findByIdAndDelete(
                id
            );

            return res.status(200).json({

                message:
                    "Daily entry deleted successfully",

            });

        } catch (error) {

            console.error(
                "Delete Daily Entry Error:",
                error
            );

            return res.status(500).json({

                message:
                    "Failed to delete daily entry",

                error:
                    error.message,

            });
        }
    };

// ========================================
// EXPORTS
// ========================================

module.exports = {

    createDailyEntry,

    getDailyEntries,

    getDailyEntryById,

    updateDailyEntry,

    deleteDailyEntry,

};