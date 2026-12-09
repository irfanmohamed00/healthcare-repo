import { useCallback, useEffect, useMemo, useState } from "react";
import "./OwnerDashboard.css";
import { apiFetch } from "../api/apiClient";    

import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import * as XLSX from "xlsx";
import {
    Document,
    Packer,
    Paragraph,
    Table,
    TableRow,
    TableCell,
    HeadingLevel,
} from "docx";

// ========================================
// API
// ========================================

const DEALER_CREDIT_API = "/api/dealer-credit";
const DAILY_ENTRY_API = "/api/daily-entry";
const STAFF_API = "/api/staff";

// ========================================
// HELPERS
// ========================================

const formatCurrency = (value) => {
    return `₹${Number(value || 0).toLocaleString("en-IN")}`;
};

const formatDate = (value) => {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "-";
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const getMonthKey = (value) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return `${date.getFullYear()}-${String(
        date.getMonth() + 1
    ).padStart(2, "0")}`;
};

const formatMonthName = (value) => {
    if (!value) return "";

    const [year, month] =
        value.split("-");

    const date = new Date(
        Number(year),
        Number(month) - 1,
        1
    );

    return date.toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
    });
};

const getStatusClass = (status) => {
    return String(status || "Pending")
        .toLowerCase()
        .replace(/\s+/g, "-");
};

// ========================================
// OWNER DASHBOARD
// ========================================

function OwnerDashboard() {

    // ========================================
    // OWNER NAVIGATION
    // ========================================

    const [activePage, setActivePage] =
        useState("overview");

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/login";
    };

    // ========================================
    // DEALER CREDIT STATE
    // ========================================

    const [credits, setCredits] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    // ========================================
    // DEALER CREDIT PAGINATION
    // ========================================

    const [dealerPage, setDealerPage] =
        useState(1);

    const [dealerPageSize, setDealerPageSize] =
        useState(50);

    const [dealerPagination, setDealerPagination] =
        useState({
            page: 1,
            limit: 50,
            total: 0,
            totalPages: 0,
        });

    const [dealerSummary, setDealerSummary] =
        useState({
            totalCredits: 0,
            totalCredit: 0,
            totalPaid: 0,
            totalOutstanding: 0,
        });

    // ========================================
    // DAILY ENTRY STATE
    // ========================================

    const [dailyEntries, setDailyEntries] =
        useState([]);

    const [dailyLoading, setDailyLoading] =
        useState(true);

    const [dailyError, setDailyError] =
        useState("");

    // Daily Entry pagination
    const [dailyPage, setDailyPage] = useState(1);
    const [dailyPageSize, setDailyPageSize] = useState(50);
    const [dailyPagination, setDailyPagination] = useState({
        page: 1, limit: 50, total: 0, totalPages: 0
    });

    // Monthly report data is loaded separately so the Daily page
    // never downloads the entire collection.
    const [monthlyEntries, setMonthlyEntries] = useState([]);
    const [monthlyLoading, setMonthlyLoading] = useState(false);

    // ========================================
    // MONTHLY REPORT
    // ========================================

    const [selectedMonth, setSelectedMonth] =
        useState(
            getMonthKey(new Date())
        );

    const [selectedBranch, setSelectedBranch] =
        useState("all");

    // ========================================
    // DEALER CREDIT BRANCH FILTER
    // ========================================

    const [selectedDealerBranch, setSelectedDealerBranch] =
        useState("all");

    // Search dealer records by dealer name.
    const [dealerSearch, setDealerSearch] =
        useState("");

    // ========================================
    // DEALER PAYMENT
    // ========================================

    const [selectedCredit, setSelectedCredit] =
        useState(null);

    const [paymentAmount, setPaymentAmount] =
        useState("");

    const [paymentDate, setPaymentDate] =
        useState(
            new Date()
                .toISOString()
                .slice(0, 10)
        );

    const [paymentNotes, setPaymentNotes] =
        useState("");

    const [paymentLoading, setPaymentLoading] =
        useState(false);

    // ========================================
    // PAYMENT HISTORY
    // ========================================

    const [historyCredit, setHistoryCredit] =
        useState(null);

    // ========================================
    // OWNER DAILY ENTRY MANAGEMENT
    // ========================================

    const [selectedDailyEntry, setSelectedDailyEntry] =
        useState(null);

    const [dailyEntryMode, setDailyEntryMode] =
        useState(null);

    const [dailyActionLoading, setDailyActionLoading] =
        useState(false);

    // ========================================
    // STAFF MANAGEMENT
    // ========================================

    const [staffList, setStaffList] =
        useState([]);

    const [staffLoading, setStaffLoading] =
        useState(true);

    const [staffError, setStaffError] =
        useState("");

    const [staffModalOpen, setStaffModalOpen] =
        useState(false);

    const [staffModalMode, setStaffModalMode] =
        useState("create");

    const [selectedStaff, setSelectedStaff] =
        useState(null);

    const [staffName, setStaffName] =
        useState("");

    const [staffUsername, setStaffUsername] =
        useState("");

    const [staffPassword, setStaffPassword] =
        useState("");

    const [staffBranch, setStaffBranch] =
        useState("");

    // ========================================
    // BRANCH MANAGEMENT
    // ========================================

   // ========================================
// BRANCH LIST
// BRANCHES ARE AUTOMATICALLY CREATED
// FROM STAFF ASSIGNMENTS
// ========================================

const [dealerBranches, setDealerBranches] =
    useState([]);

    const [staffSaving, setStaffSaving] =
        useState(false);

    const [passwordStaff, setPasswordStaff] =
        useState(null);

    const [newStaffPassword, setNewStaffPassword] =
        useState("");

    const [passwordSaving, setPasswordSaving] =
        useState(false);

    // ========================================
    // OWNER PASSWORD CHANGE
    // ========================================

    const [ownerCurrentPassword, setOwnerCurrentPassword] =
        useState("");

    const [ownerNewPassword, setOwnerNewPassword] =
        useState("");

    const [ownerConfirmPassword, setOwnerConfirmPassword] =
        useState("");

    const [ownerPasswordSaving, setOwnerPasswordSaving] =
        useState(false);

    const [showOwnerPasswords, setShowOwnerPasswords] =
        useState(false);

    // ========================================
    // EDIT DAILY ENTRY
    // ========================================

    const [editDailyDate, setEditDailyDate] =
        useState("");

    const [editDailyClients, setEditDailyClients] =
        useState("");

    const [editDailyIncome, setEditDailyIncome] =
        useState("");

    const [editDailyExpenses, setEditDailyExpenses] =
        useState([]);

    const [editDailyNotes, setEditDailyNotes] =
        useState("");

    // ========================================
    // LOAD DEALER CREDITS
    // ========================================

    const loadDealerCredits = useCallback(async (
    requestedPage = 1,
    requestedLimit = 50,
    requestedBranch = "all",
    requestedSearch = ""
) => {
    try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("token");

        if (!token) {
            setError(
                "Login session not found. Please login again."
            );

            setCredits([]);

            setDealerSummary({
                totalCredits: 0,
                totalCredit: 0,
                totalPaid: 0,
                totalOutstanding: 0,
            });

            return;
        }

        const safePage = Math.max(
            1,
            Number(requestedPage) || 1
        );

        const safeLimit = Math.min(
            100,
            Math.max(
                1,
                Number(requestedLimit) || 50
            )
        );

        const params = new URLSearchParams();

        params.set(
            "page",
            String(safePage)
        );

        params.set(
            "limit",
            String(safeLimit)
        );

        if (
            requestedBranch &&
            requestedBranch !== "all"
        ) {
            params.set(
                "branch",
                requestedBranch
            );
        }

        if (requestedSearch.trim()) {
            params.set("search", requestedSearch.trim());
        }

        const data = await apiFetch(
            `${DEALER_CREDIT_API}?${params.toString()}`,
            {
                method: "GET",
                headers: {
                    Authorization:
                        `Bearer ${token}`,
                },
            }
        );

        let dealerCredits = [];

        if (Array.isArray(data)) {
            dealerCredits = data;
        } else if (
            Array.isArray(data.dealerCredits)
        ) {
            dealerCredits =
                data.dealerCredits;
        } else if (
            Array.isArray(data.credits)
        ) {
            dealerCredits =
                data.credits;
        } else if (
            Array.isArray(data.data)
        ) {
            dealerCredits =
                data.data;
        }

        setCredits(dealerCredits);

        if (
            data.summary &&
            typeof data.summary === "object"
        ) {
            setDealerSummary({
                totalCredits:
                    Number(
                        data.summary.totalCredits || 0
                    ),

                totalCredit:
                    Number(
                        data.summary.totalCredit || 0
                    ),

                totalPaid:
                    Number(
                        data.summary.totalPaid || 0
                    ),

                totalOutstanding:
                    Number(
                        data.summary.totalOutstanding || 0
                    ),
            });
        } else {
            setDealerSummary({
                totalCredits:
                    dealerCredits.length,

                totalCredit:
                    dealerCredits.reduce(
                        (sum, credit) =>
                            sum +
                            Number(
                                credit.creditAmount || 0
                            ),
                        0
                    ),

                totalPaid:
                    dealerCredits.reduce(
                        (sum, credit) =>
                            sum +
                            Number(
                                credit.paidAmount || 0
                            ),
                        0
                    ),

                totalOutstanding:
                    dealerCredits.reduce(
                        (sum, credit) =>
                            sum +
                            Number(
                                credit.outstandingAmount || 0
                            ),
                        0
                    ),
            });
        }

        if (
            data.pagination &&
            typeof data.pagination === "object"
        ) {
            setDealerPagination({
                page:
                    Number(
                        data.pagination.page ||
                        safePage
                    ),

                limit:
                    Number(
                        data.pagination.limit ||
                        safeLimit
                    ),

                total:
                    Number(
                        data.pagination.total || 0
                    ),

                totalPages:
                    Number(
                        data.pagination.totalPages || 0
                    ),
            });
        } else {
            setDealerPagination({
                page: safePage,
                limit: safeLimit,
                total: dealerCredits.length,
                totalPages:
                    Math.ceil(
                        dealerCredits.length /
                        safeLimit
                    ),
            });
        }

        if (
            Array.isArray(data.branches)
        ) {
            setDealerBranches(
                Array.from(
                    new Set(
                        data.branches
                            .map((branch) =>
                                String(
                                    branch || ""
                                ).trim()
                            )
                            .filter(Boolean)
                    )
                ).sort((a, b) =>
                    a.localeCompare(b)
                )
            );
        }

    } catch (error) {
        console.error(
            "Dealer credit loading error:",
            error
        );

        setError(
            error.message ||
            "Unable to load dealer details."
        );

        setCredits([]);

        setDealerSummary({
            totalCredits: 0,
            totalCredit: 0,
            totalPaid: 0,
            totalOutstanding: 0,
        });

        setDealerPagination({
            page:
                Number(requestedPage) || 1,

            limit:
                Number(requestedLimit) || 50,

            total: 0,
            totalPages: 0,
        });

    } finally {
        setLoading(false);
    }
}, []);

    // ========================================
    // LOAD DAILY ENTRIES
    // ========================================

   const loadDailyEntries = useCallback(async (
    requestedPage = 1,
    requestedLimit = 50
) => {
    try {
        setDailyLoading(true);
        setDailyError("");

        const token =
            localStorage.getItem("token");

        if (!token) {
            throw new Error(
                "Login session not found. Please login again."
            );
        }

        const safePage = Math.max(
            1,
            Number(requestedPage) || 1
        );

        const safeLimit = Math.min(
            100,
            Math.max(
                1,
                Number(requestedLimit) || 50
            )
        );

        const params =
            new URLSearchParams();

        params.set(
            "page",
            String(safePage)
        );

        params.set(
            "limit",
            String(safeLimit)
        );

        const data = await apiFetch(
            `${DAILY_ENTRY_API}?${params.toString()}`,
            {
                method: "GET",
                headers: {
                    Authorization:
                        `Bearer ${token}`,
                },
            }
        );

        let entries = [];

        if (Array.isArray(data)) {
            entries = data;
        } else if (
            Array.isArray(data.data)
        ) {
            entries = data.data;
        } else if (
            Array.isArray(data.entries)
        ) {
            entries = data.entries;
        } else if (
            Array.isArray(data.dailyEntries)
        ) {
            entries =
                data.dailyEntries;
        }

        setDailyEntries(entries);

        if (
            data.pagination &&
            typeof data.pagination === "object"
        ) {
            setDailyPagination({
                page:
                    Number(
                        data.pagination.page ||
                        safePage
                    ),

                limit:
                    Number(
                        data.pagination.limit ||
                        safeLimit
                    ),

                total:
                    Number(
                        data.pagination.total || 0
                    ),

                totalPages:
                    Number(
                        data.pagination.totalPages || 0
                    ),
            });
        } else {
            setDailyPagination({
                page: safePage,
                limit: safeLimit,
                total: entries.length,
                totalPages:
                    Math.ceil(
                        entries.length /
                        safeLimit
                    ),
            });
        }

    } catch (error) {
        console.error(
            "Daily entry loading error:",
            error
        );

        setDailyError(
            error.message ||
            "Unable to load daily entries."
        );

        setDailyEntries([]);

        setDailyPagination({
            page:
                Number(requestedPage) || 1,

            limit:
                Number(requestedLimit) || 50,

            total: 0,
            totalPages: 0,
        });

    } finally {
        setDailyLoading(false);
    }
}, []);

    const loadMonthlyEntries = useCallback(async () => {
        try {
            setMonthlyLoading(true);

            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error(
                    "Login session not found. Please login again."
                );
            }

            // The backend intentionally caps each page at 100 records.
            // Fetch every page so older months and earlier dates are not
            // silently omitted from the Monthly Report dropdown/report.
            const pageSize = 100;
            const allEntries = [];
            let page = 1;
            let totalPages = 1;

            do {
                const params = new URLSearchParams();
                params.set("page", String(page));
                params.set("limit", String(pageSize));

                if (selectedBranch && selectedBranch !== "all") {
                    params.set("branch", selectedBranch);
                }

                const data = await apiFetch(
                    `${DAILY_ENTRY_API}?${params.toString()}`,
                    {
                        method: "GET",
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                );

                let entries = [];

                if (Array.isArray(data)) {
                    entries = data;
                } else if (Array.isArray(data.data)) {
                    entries = data.data;
                } else if (Array.isArray(data.entries)) {
                    entries = data.entries;
                } else if (Array.isArray(data.dailyEntries)) {
                    entries = data.dailyEntries;
                }

                allEntries.push(...entries);

                const reportedTotalPages = Number(
                    data?.pagination?.totalPages
                );

                if (Number.isFinite(reportedTotalPages) && reportedTotalPages > 0) {
                    totalPages = reportedTotalPages;
                } else {
                    // Legacy API response without pagination metadata.
                    totalPages = entries.length < pageSize ? page : page + 1;
                }

                page += 1;
            } while (page <= totalPages);

            setMonthlyEntries(allEntries);
        } catch (error) {
            console.error(
                "Monthly report loading error:",
                error
            );
            setMonthlyEntries([]);
        } finally {
            setMonthlyLoading(false);
        }
    }, [selectedBranch]);
    // LOAD STAFF
    // OWNER ONLY
    // ========================================

   const loadStaff = useCallback(async () => {
    try {
        setStaffLoading(true);
        setStaffError("");

        const token =
            localStorage.getItem("token");

        if (!token) {
            setStaffError(
                "Login session not found. Please login again."
            );

            setStaffList([]);

            return;
        }

        const data = await apiFetch(
            STAFF_API,
            {
                method: "GET",
                headers: {
                    Authorization:
                        `Bearer ${token}`,
                },
            }
        );

        const staff =
            Array.isArray(data)
                ? data
                : Array.isArray(data.staff)
                    ? data.staff
                    : Array.isArray(data.data)
                        ? data.data
                        : [];

        setStaffList(staff);

    } catch (error) {
        console.error(
            "Staff loading error:",
            error
        );

        setStaffError(
            error.message ||
            "Unable to load staff."
        );

        setStaffList([]);

    } finally {
        setStaffLoading(false);
    }
}, []);

    // ========================================
    // LOAD BRANCHES
    // OWNER ONLY
    // ========================================

   
    // ========================================
    // LOAD DASHBOARD
    // ========================================

    // Monthly cleanup reminder / completion notice (owner dashboard only).
    // This GET endpoint only reads status; it never starts deletion.
    useEffect(() => {
        let cancelled = false;

        const checkCleanupStatus = async () => {
            try {
                const token = localStorage.getItem("token");
                if (!token) return;

                const status = await apiFetch("/api/cleanup/status", {
                    method: "GET",
                    headers: { Authorization: `Bearer ${token}` },
                });

                if (cancelled) return;

                const today = new Date().toLocaleDateString("en-CA", {
                    timeZone: "Asia/Kolkata",
                });

                if (status.reminderDue) {
                    const reminderKey = `cleanup-reminder-${today}`;
                    if (localStorage.getItem(reminderKey) !== "shown") {
                        window.alert(
                            `MONTHLY DATA CLEANUP REMINDER\n\n` +
                            `Scheduled cleanup date: ${status.scheduledDate}\n` +
                            `Data month: ${status.targetMonthLabel}\n\n` +
                            `On the scheduled date, all Daily Entry records from ${status.targetMonthLabel} will be permanently deleted. ` +
                            `Only fully paid Dealer Credit records from that month will be deleted. ` +
                            `Unpaid and partially paid credits will be kept.\n\n` +
                            `No records have been deleted by this reminder.`
                        );
                        localStorage.setItem(reminderKey, "shown");
                    }
                }

                if (status.latestRun?.completedAt) {
                    const completedDate = new Date(status.latestRun.completedAt)
                        .toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
                    const completionKey = `cleanup-completed-${status.latestRun.cycleKey}`;
                    if (localStorage.getItem(completionKey) !== "shown") {
                        window.alert(
                            `MONTHLY DATA CLEANUP COMPLETED\n\n` +
                            `Data month: ${status.latestRun.targetMonthLabel}\n` +
                            `Completed: ${completedDate}\n\n` +
                            `Daily entries deleted: ${status.latestRun.dailyEntriesDeleted}\n` +
                            `Fully paid Dealer Credits deleted: ${status.latestRun.fullyPaidDealerCreditsDeleted}\n\n` +
                            `Unpaid and partially paid Dealer Credits were preserved.`
                        );
                        localStorage.setItem(completionKey, "shown");
                    }
                }
            } catch (error) {
                console.error("Monthly cleanup status check failed:", error);
            }
        };

        checkCleanupStatus();
        return () => { cancelled = true; };
    }, []);

    // Initial dashboard data. The loaders are stable callbacks,
    // so this effect runs once when the dashboard mounts.
    // Initial dashboard data load is intentional.
   
    useEffect(() => {
        loadDealerCredits(1, 50, "all");
        loadDailyEntries(1, 50);
        loadStaff();
    }, [loadDealerCredits, loadDailyEntries, loadStaff]);

    // Reload daily entries when the daily page/pagination changes.
  
    useEffect(() => {
        if (activePage === "daily") {
            loadDailyEntries(dailyPage, dailyPageSize);
        }
    }, [
        activePage,
        dailyPage,
        dailyPageSize,
        loadDailyEntries,
    ]);

    // Reload monthly report when its page/filter changes.
    
    useEffect(() => {
        if (activePage === "monthly") {
            loadMonthlyEntries();
        }
    }, [activePage, loadMonthlyEntries]);

    // Reload dealer credits from MongoDB whenever the
    // owner changes branch or dealer pagination.
    // Reload dealer credits when the dealer page/filter changes.
 
    useEffect(() => {
        if (activePage !== "dealer") {
            return;
        }

        const timer = setTimeout(() => {
            loadDealerCredits(
                dealerPage,
                dealerPageSize,
                selectedDealerBranch,
                dealerSearch
            );
        }, dealerSearch.trim() ? 300 : 0);

        return () => clearTimeout(timer);
    }, [
        activePage,
        selectedDealerBranch,
        dealerPage,
        dealerPageSize,
        dealerSearch,
        loadDealerCredits,
    ]);

   const refreshDashboard = async () => {
    await Promise.all([
        loadDealerCredits(
            dealerPage,
            dealerPageSize,
            selectedDealerBranch,
            dealerSearch
        ),
        loadDailyEntries(dailyPage, dailyPageSize),
        loadStaff(),
    ]);
};

    // ========================================
    // DEALER PAYMENT
    // ========================================

    const openPayment = (credit) => {
        setSelectedCredit(credit);

        setPaymentAmount("");

        setPaymentDate(
            new Date()
                .toISOString()
                .slice(0, 10)
        );

        setPaymentNotes("");
    };

    const closePayment = () => {
        if (paymentLoading) return;

        setSelectedCredit(null);
        setPaymentAmount("");
        setPaymentNotes("");
    };

    const handlePayment = async (e) => {
        e.preventDefault();

        if (!selectedCredit) return;

        const amount =
            Number(paymentAmount);

        if (!amount || amount <= 0) {
            alert(
                "Enter a valid payment amount."
            );

            return;
        }

        if (
            amount >
            Number(
                selectedCredit.outstandingAmount
            )
        ) {
            alert(
                `Payment cannot exceed ${formatCurrency(
                    selectedCredit.outstandingAmount
                )}`
            );

            return;
        }

        try {
            setPaymentLoading(true);

            const token =
                localStorage.getItem("token");

            const data = await apiFetch(
                `${DEALER_CREDIT_API}/${selectedCredit._id}/payment`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        paymentAmount: amount,
                        paymentDate,
                        notes: paymentNotes.trim(),
                    }),
                }
            );

            alert(
                "Payment recorded successfully."
            );

            closePayment();

            await loadDealerCredits(dealerPage, dealerPageSize, selectedDealerBranch, dealerSearch);

        } catch (error) {

            console.error(error);

            alert(
                "Server connection failed."
            );

        } finally {
            setPaymentLoading(false);
        }
    };

    // ========================================
    // PAYMENT HISTORY
    // ========================================

    const openHistory = (credit) => {
        setHistoryCredit(credit);
    };

    const closeHistory = () => {
        setHistoryCredit(null);
    };

    // ========================================
    // VIEW DAILY ENTRY
    // ========================================

    const handleViewDailyEntry = (
        entry
    ) => {
        setSelectedDailyEntry(entry);
        setDailyEntryMode("view");
    };

    // ========================================
    // EDIT DAILY ENTRY
    // ========================================

    const handleEditDailyEntry = (
        entry
    ) => {

        setSelectedDailyEntry(entry);

        setEditDailyDate(
            entry.date
                ? new Date(entry.date)
                    .toISOString()
                    .slice(0, 10)
                : ""
        );

        setEditDailyClients(
            entry.totalClients ?? ""
        );

        setEditDailyIncome(
            entry.totalIncome ?? ""
        );

        setEditDailyExpenses(
            Array.isArray(
                entry.expenses
            )
                ? entry.expenses.map(
                    (expense) => ({
                        name:
                            expense.name ||
                            "",

                        amount:
                            expense.amount ??
                            "",
                    })
                )
                : []
        );

        setEditDailyNotes(
            entry.notes || ""
        );

        setDailyEntryMode("edit");
    };

    // ========================================
    // CLOSE DAILY MODAL
    // ========================================

    const closeDailyEntryModal = () => {

        if (dailyActionLoading) {
            return;
        }

        setSelectedDailyEntry(null);
        setDailyEntryMode(null);
    };

    // ========================================
    // ADD EXPENSE
    // ========================================

    const addEditExpense = () => {

        setEditDailyExpenses([
            ...editDailyExpenses,
            {
                name: "",
                amount: "",
            },
        ]);
    };

    // ========================================
    // REMOVE EXPENSE
    // ========================================

    const removeEditExpense = (
        index
    ) => {

        setEditDailyExpenses(
            editDailyExpenses.filter(
                (_, expenseIndex) =>
                    expenseIndex !== index
            )
        );
    };

    // ========================================
    // UPDATE EXPENSE NAME
    // ========================================

    const updateEditExpenseName = (
        index,
        value
    ) => {

        setEditDailyExpenses(
            editDailyExpenses.map(
                (
                    expense,
                    expenseIndex
                ) =>
                    expenseIndex === index
                        ? {
                            ...expense,
                            name: value,
                        }
                        : expense
            )
        );
    };

    // ========================================
    // UPDATE EXPENSE AMOUNT
    // ========================================

    const updateEditExpenseAmount = (
        index,
        value
    ) => {

        setEditDailyExpenses(
            editDailyExpenses.map(
                (
                    expense,
                    expenseIndex
                ) =>
                    expenseIndex === index
                        ? {
                            ...expense,
                            amount: value,
                        }
                        : expense
            )
        );
    };

    // ========================================
    // EDIT DAILY ENTRY - SAVE
    // ========================================

    const handleSaveDailyEntryEdit =
        async () => {

            if (
                !selectedDailyEntry?._id
            ) {
                return;
            }

            const clients =
                Number(
                    editDailyClients
                );

            const income =
                Number(
                    editDailyIncome
                );

            if (
                !editDailyDate
            ) {
                alert(
                    "Please select a date."
                );

                return;
            }

            if (
                !Number.isFinite(
                    clients
                ) ||
                clients < 0
            ) {
                alert(
                    "Enter a valid client count."
                );

                return;
            }

            if (
                !Number.isFinite(
                    income
                ) ||
                income < 0
            ) {
                alert(
                    "Enter a valid income."
                );

                return;
            }

            const cleanedExpenses =
                editDailyExpenses
                    .filter(
                        (expense) =>
                            String(
                                expense.name ||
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

            if (invalidExpense) {
                alert(
                    "Please enter valid expense amounts."
                );

                return;
            }

            try {

                setDailyActionLoading(
                    true
                );

                const token =
                    localStorage.getItem(
                        "token"
                    );

                await apiFetch(
                    `${DAILY_ENTRY_API}/${selectedDailyEntry._id}`,
                    {
                        method: "PUT",
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                        body: JSON.stringify({
                            date: editDailyDate,
                            totalClients: clients,
                            totalIncome: income,
                            expenses: cleanedExpenses,
                            notes: editDailyNotes.trim(),
                        }),
                    }
                );

                alert(
                    "Daily entry updated successfully."
                );

                setSelectedDailyEntry(null);
                setDailyEntryMode(null);

                await loadDailyEntries(dailyPage, dailyPageSize);

            } catch (error) {

                console.error(
                    "Edit daily entry error:",
                    error
                );

                alert(
                    error.message ||
                    "Failed to update daily entry."
                );

            } finally {

                setDailyActionLoading(
                    false
                );
            }
        };

    // ========================================
    // DELETE DAILY ENTRY
    // ========================================

    const handleDeleteDailyEntry =
        async (entry) => {

            if (!entry?._id) {
                return;
            }

            const confirmed =
                window.confirm(
                    `Are you sure you want to delete the daily entry for ${formatDate(
                        entry.date
                    )}?`
                );

            if (!confirmed) {
                return;
            }

            try {

                setDailyActionLoading(
                    true
                );

                const token =
                    localStorage.getItem(
                        "token"
                    );

                await apiFetch(
                    `${DAILY_ENTRY_API}/${entry._id}`,
                    {
                        method: "DELETE",
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                );

                alert(
                    "Daily entry deleted successfully."
                );

                setSelectedDailyEntry(null);
                setDailyEntryMode(null);

                await loadDailyEntries(dailyPage, dailyPageSize);

            } catch (error) {

                console.error(
                    "Delete daily entry error:",
                    error
                );

                alert(
                    error.message ||
                    "Failed to delete daily entry."
                );

            } finally {

                setDailyActionLoading(
                    false
                );
            }
        };

    // ========================================
    // STAFF MANAGEMENT
    // OWNER ONLY
    // ========================================

    const resetStaffForm = () => {
        setStaffName("");
        setStaffUsername("");
        setStaffPassword("");
        setStaffBranch("");
        setSelectedStaff(null);
        setStaffModalMode("create");
    };

    const openCreateStaff = () => {
        resetStaffForm();
        setStaffModalOpen(true);
    };

    const openEditStaff = (staff) => {
        setSelectedStaff(staff);
        setStaffName(staff.name || "");
        setStaffUsername(staff.username || "");
        setStaffBranch(staff.branch || "");
        setStaffPassword("");
        setStaffModalMode("edit");
        setStaffModalOpen(true);
    };

    const closeStaffModal = () => {
        if (staffSaving) return;
        setStaffModalOpen(false);
        resetStaffForm();
    };

    const handleSaveStaff = async (e) => {
        e.preventDefault();

        if (
            !staffName.trim() ||
            !staffUsername.trim() ||
            !staffBranch.trim()
        ) {
            alert(
                "Name, username and branch are required."
            );
            return;
        }

        if (
            staffModalMode === "create" &&
            (!staffPassword ||
                staffPassword.length < 6)
        ) {
            alert(
                "Password must be at least 6 characters."
            );
            return;
        }

        try {
            setStaffSaving(true);

            const token =
                localStorage.getItem("token");

            const isEdit =
                staffModalMode === "edit";

            await apiFetch(
                isEdit
                    ? `${STAFF_API}/${selectedStaff._id}`
                    : STAFF_API,
                {
                    method: isEdit ? "PUT" : "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify(
                        isEdit
                            ? {
                                name: staffName.trim(),
                                username: staffUsername.trim(),
                                branch: staffBranch.trim(),
                            }
                            : {
                                name: staffName.trim(),
                                username: staffUsername.trim(),
                                password: staffPassword,
                                branch: staffBranch.trim(),
                            }
                    ),
                }
            );

            alert(
                isEdit
                    ? "Staff updated successfully."
                    : "Staff created successfully."
            );

            setStaffModalOpen(false);
            resetStaffForm();
            await loadStaff();
        } catch (error) {
            console.error(
                "Save staff error:",
                error
            );
            alert(
                error.message ||
                "Unable to save staff."
            );
        } finally {
            setStaffSaving(false);
        }
    };

    // ========================================
    // BUILD BRANCH LIST
    // FROM STAFF + DAILY ENTRIES + DEALER API
    //
    // Derived with useMemo instead of setState inside
    // an effect. This keeps branch data in sync without
    // triggering React set-state-in-effect lint errors.
    // ========================================

    const branchList = useMemo(() => {
        const branches = new Set();

        staffList.forEach((staff) => {
            const branch = String(staff.branch || "").trim();

            if (branch) {
                branches.add(branch);
            }
        });

        dailyEntries.forEach((entry) => {
            const branch = String(
                entry.branch ||
                entry.createdBy?.branch ||
                ""
            ).trim();

            if (branch) {
                branches.add(branch);
            }
        });

        dealerBranches.forEach((branch) => {
            const cleanBranch = String(branch || "").trim();

            if (cleanBranch) {
                branches.add(cleanBranch);
            }
        });

        return Array.from(branches).sort((a, b) =>
            a.localeCompare(b)
        );
    }, [staffList, dailyEntries, dealerBranches]);

    const handleToggleStaff = async (staff) => {
        const action =
            staff.isActive
                ? "deactivate"
                : "activate";

        if (
            !window.confirm(
                `Are you sure you want to ${action} ${staff.name}?`
            )
        ) {
            return;
        }

        try {
            const token =
                localStorage.getItem("token");

            await apiFetch(
                `${STAFF_API}/${staff._id}/status`,
                {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            await loadStaff();

        } catch (error) {
            console.error(
                "Toggle staff error:",
                error
            );
            alert(
                error.message ||
                "Unable to change staff status."
            );
        }
    };

    const handleDeleteStaff = async (staff) => {
        if (
            !window.confirm(
                `Delete staff account "${staff.name}"? This cannot be undone.`
            )
        ) {
            return;
        }

        try {
            const token =
                localStorage.getItem("token");

            await apiFetch(
                `${STAFF_API}/${staff._id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            alert(
                "Staff deleted successfully."
            );

            await loadStaff();
        } catch (error) {
            console.error(
                "Delete staff error:",
                error
            );
            alert(
                error.message ||
                "Unable to delete staff."
            );
        }
    };

    const openPasswordModal = (staff) => {
        setPasswordStaff(staff);
        setNewStaffPassword("");
    };

    const closePasswordModal = () => {
        if (passwordSaving) return;
        setPasswordStaff(null);
        setNewStaffPassword("");
    };

    const handleChangeStaffPassword = async (e) => {
        e.preventDefault();

        if (
            !newStaffPassword ||
            newStaffPassword.length < 6
        ) {
            alert(
                "Password must be at least 6 characters."
            );
            return;
        }

        try {
            setPasswordSaving(true);

            const token =
                localStorage.getItem("token");

            await apiFetch(
                `${STAFF_API}/${passwordStaff._id}/password`,
                {
                    method: "PUT",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        password: newStaffPassword,
                    }),
                }
            );

            alert(
                "Staff password changed successfully."
            );

            closePasswordModal();
        } catch (error) {
            console.error(
                "Change staff password error:",
                error
            );
            alert(
                error.message ||
                "Unable to change password."
            );
        } finally {
            setPasswordSaving(false);
        }
    };

    // ========================================
    // CHANGE OWNER PASSWORD
    // ========================================

    const resetOwnerPasswordForm = () => {
        setOwnerCurrentPassword("");
        setOwnerNewPassword("");
        setOwnerConfirmPassword("");
        setShowOwnerPasswords(false);
    };

    const handleChangeOwnerPassword = async (e) => {
        e.preventDefault();

        if (ownerPasswordSaving) {
            return;
        }

        if (
            !ownerCurrentPassword ||
            !ownerNewPassword ||
            !ownerConfirmPassword
        ) {
            alert(
                "Current password, new password and confirm password are required."
            );
            return;
        }

        if (ownerNewPassword.length < 6) {
            alert(
                "New password must be at least 6 characters."
            );
            return;
        }

        if (
            ownerNewPassword !==
            ownerConfirmPassword
        ) {
            alert(
                "New password and confirm password do not match."
            );
            return;
        }

        try {
            setOwnerPasswordSaving(true);

            const token =
                localStorage.getItem("token");

            if (!token) {
                alert(
                    "Login session not found. Please login again."
                );
                return;
            }

            await apiFetch(
                "/api/auth/change-password",
                {
                    method: "PUT",
                    headers: {
                        Authorization:
                            `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        currentPassword:
                            ownerCurrentPassword,

                        newPassword:
                            ownerNewPassword,

                        confirmPassword:
                            ownerConfirmPassword,
                    }),
                }
            );

            alert(
                "Owner password changed successfully."
            );

            resetOwnerPasswordForm();

        } catch (error) {
            console.error(
                "Owner password change error:",
                error
            );

            alert(
                error.message ||
                "Unable to change owner password."
            );
        } finally {
            setOwnerPasswordSaving(false);
        }
    };

    // ========================================
    // TODAY
    // ========================================

    const todayEntry =
        useMemo(() => {

            const today =
                new Date();

            return dailyEntries.find(
                (entry) => {

                    if (!entry.date) {
                        return false;
                    }

                    const entryDate =
                        new Date(
                            entry.date
                        );

                    return (
                        entryDate.toDateString() ===
                        today.toDateString()
                    );
                }
            );

        }, [dailyEntries]);

    // ========================================
    // TODAY TOTALS
    // ========================================

    const todayTotals =
        useMemo(() => {

            if (!todayEntry) {
                return {
                    clients: 0,
                    income: 0,
                    expense: 0,
                    profit: 0,
                };
            }

            const income =
                Number(
                    todayEntry.totalIncome ||
                    0
                );

            const expense =
                Number(
                    todayEntry.totalExpense ||
                    0
                );

            return {
                clients:
                    Number(
                        todayEntry.totalClients ||
                        0
                    ),

                income,

                expense,

                profit:
                    income - expense,
            };

        }, [todayEntry]);

    // ========================================
    // MONTHLY ENTRIES
    // ========================================

    const selectedMonthEntries =
        useMemo(() => {

            return monthlyEntries
                .filter(
                    (entry) =>
                        getMonthKey(
                            entry.date
                        ) ===
                        selectedMonth
                )
                .filter(
                    (entry) => {

                        if (
                            selectedBranch ===
                            "all"
                        ) {
                            return true;
                        }

                        const entryBranch =
                            entry.branch ||
                            entry.createdBy?.branch ||
                            "";

                        return (
                            String(
                                entryBranch
                            ).trim() ===
                            String(
                                selectedBranch
                            ).trim()
                        );
                    }
                )
                .sort(
                    (a, b) =>
                        new Date(a.date) -
                        new Date(b.date)
                );

        }, [
            monthlyEntries,
            selectedMonth,
            selectedBranch,
        ]);

    // ========================================
    // MONTHLY TOTALS
    // ========================================

    const monthlyTotals =
        useMemo(() => {

            return selectedMonthEntries.reduce(
                (
                    totals,
                    entry
                ) => {

                    totals.clients +=
                        Number(
                            entry.totalClients ||
                            0
                        );

                    totals.income +=
                        Number(
                            entry.totalIncome ||
                            0
                        );

                    totals.expense +=
                        Number(
                            entry.totalExpense ||
                            0
                        );

                    return totals;

                },
                {
                    clients: 0,
                    income: 0,
                    expense: 0,
                }
            );

        }, [
            selectedMonthEntries,
        ]);

    const monthlyProfit =
        monthlyTotals.income -
        monthlyTotals.expense;

    const reportBranchLabel =
        selectedBranch === "all"
            ? "All Branches"
            : selectedBranch;

    // ========================================
// MONTHLY REPORT EXPORTS
// ========================================

// ----------------------------------------
// EXPORT PDF
// ----------------------------------------

const exportMonthlyPDF = () => {
    if (selectedMonthEntries.length === 0) {
        alert("No records available for this month.");
        return;
    }

    const doc = new jsPDF();

    const reportMonth =
        formatMonthName(selectedMonth);

    // Title
    doc.setFontSize(18);
    doc.text(
        "Healthcare Business - Monthly Report",
        14,
        20
    );

    doc.setFontSize(12);
    doc.text(
        `Report Month: ${reportMonth}`,
        14,
        30
    );

    doc.text(
        `Branch: ${reportBranchLabel}`,
        14,
        38
    );

    // Summary
    doc.setFontSize(11);

    doc.text(
        `Total Clients: ${monthlyTotals.clients}`,
        14,
        48
    );

    doc.text(
        `Total Income: ${formatCurrency(
            monthlyTotals.income
        )}`,
        14,
        56
    );

    doc.text(
        `Total Expenses: ${formatCurrency(
            monthlyTotals.expense
        )}`,
        14,
        64
    );

    doc.text(
        `Total Profit: ${formatCurrency(
            monthlyProfit
        )}`,
        14,
        72
    );

    // Table
    const tableRows =
        selectedMonthEntries.map(
            (entry) => {

                const income =
                    Number(
                        entry.totalIncome || 0
                    );

                const expense =
                    Number(
                        entry.totalExpense || 0
                    );

                const profit =
                    income - expense;

                return [
                    formatDate(entry.date),

                    entry.createdBy?.name ||
                    "Old Entry",

                    Number(
                        entry.totalClients || 0
                    ),

                    formatCurrency(income),

                    formatCurrency(expense),

                    formatCurrency(profit),

                    profit >= 0
                        ? "Profit"
                        : "Loss",
                ];
            }
        );

    autoTable(doc, {
        startY: 75,

        head: [[
            "Date",
            "Staff",
            "Clients",
            "Income",
            "Expenses",
            "Profit",
            "Status",
        ]],

        body: tableRows,

        styles: {
            fontSize: 8,
        },

        headStyles: {
            fontSize: 8,
            fontStyle: "bold",
        },

        margin: {
            top: 78,
            left: 14,
            right: 14,
        },
    });

    doc.save(
        `Monthly-Report-${selectedMonth}-${selectedBranch}.pdf`
    );
};


// ----------------------------------------
// EXPORT EXCEL
// ----------------------------------------

const exportMonthlyExcel = () => {
    if (selectedMonthEntries.length === 0) {
        alert("No records available for this month.");
        return;
    }

    const reportMonth =
        formatMonthName(selectedMonth);

    const summaryRows = [
        ["Healthcare Business - Monthly Report"],
        ["Report Month", reportMonth],
        ["Branch", reportBranchLabel],
        [],
        ["Total Clients", monthlyTotals.clients],
        ["Total Income", monthlyTotals.income],
        ["Total Expenses", monthlyTotals.expense],
        ["Total Profit", monthlyProfit],
        [],
    ];

    const tableRows =
        selectedMonthEntries.map(
            (entry) => {

                const income =
                    Number(
                        entry.totalIncome || 0
                    );

                const expense =
                    Number(
                        entry.totalExpense || 0
                    );

                const profit =
                    income - expense;

                return {
                    Date: formatDate(
                        entry.date
                    ),

                    Staff:
                        entry.createdBy?.name ||
                        "Old Entry",

                    Username:
                        entry.createdBy?.username ||
                        "",

                    Clients:
                        Number(
                            entry.totalClients || 0
                        ),

                    Income: income,

                    Expenses: expense,

                    Profit: profit,

                    Status:
                        profit >= 0
                            ? "Profit"
                            : "Loss",
                };
            }
        );

    const worksheet =
        XLSX.utils.aoa_to_sheet(
            summaryRows
        );

    XLSX.utils.sheet_add_json(
        worksheet,
        tableRows,
        {
            origin: "A10",
        }
    );

    worksheet["!cols"] = [
        { wch: 16 },
        { wch: 22 },
        { wch: 20 },
        { wch: 12 },
        { wch: 16 },
        { wch: 16 },
        { wch: 16 },
        { wch: 12 },
    ];

    const workbook =
        XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Monthly Report"
    );

    XLSX.writeFile(
        workbook,
        `Monthly-Report-${selectedMonth}-${selectedBranch}.xlsx`
    );
};


// ----------------------------------------
// EXPORT WORD
// ----------------------------------------

const exportMonthlyWord = async () => {
    if (selectedMonthEntries.length === 0) {
        alert("No records available for this month.");
        return;
    }

    const reportMonth =
        formatMonthName(selectedMonth);

    const tableRows = [
        new TableRow({
            children: [
                new TableCell({
                    children: [
                        new Paragraph("Date"),
                    ],
                }),

                new TableCell({
                    children: [
                        new Paragraph("Staff"),
                    ],
                }),

                new TableCell({
                    children: [
                        new Paragraph("Clients"),
                    ],
                }),

                new TableCell({
                    children: [
                        new Paragraph("Income"),
                    ],
                }),

                new TableCell({
                    children: [
                        new Paragraph("Expenses"),
                    ],
                }),

                new TableCell({
                    children: [
                        new Paragraph("Profit"),
                    ],
                }),

                new TableCell({
                    children: [
                        new Paragraph("Status"),
                    ],
                }),
            ],
        }),
    ];

    selectedMonthEntries.forEach(
        (entry) => {

            const income =
                Number(
                    entry.totalIncome || 0
                );

            const expense =
                Number(
                    entry.totalExpense || 0
                );

            const profit =
                income - expense;

            tableRows.push(
                new TableRow({
                    children: [
                        new TableCell({
                            children: [
                                new Paragraph(
                                    formatDate(
                                        entry.date
                                    )
                                ),
                            ],
                        }),

                        new TableCell({
                            children: [
                                new Paragraph(
                                    entry.createdBy?.name ||
                                    "Old Entry"
                                ),
                            ],
                        }),

                        new TableCell({
                            children: [
                                new Paragraph(
                                    String(
                                        entry.totalClients ||
                                        0
                                    )
                                ),
                            ],
                        }),

                        new TableCell({
                            children: [
                                new Paragraph(
                                    formatCurrency(
                                        income
                                    )
                                ),
                            ],
                        }),

                        new TableCell({
                            children: [
                                new Paragraph(
                                    formatCurrency(
                                        expense
                                    )
                                ),
                            ],
                        }),

                        new TableCell({
                            children: [
                                new Paragraph(
                                    formatCurrency(
                                        profit
                                    )
                                ),
                            ],
                        }),

                        new TableCell({
                            children: [
                                new Paragraph(
                                    profit >= 0
                                        ? "Profit"
                                        : "Loss"
                                ),
                            ],
                        }),
                    ],
                })
            );
        }
    );

    const wordDocument =
        new Document({
            sections: [
                {
                    children: [
                        new Paragraph({
                            text:
                                "Healthcare Business - Monthly Report",
                            heading:
                                HeadingLevel.HEADING_1,
                        }),

                        new Paragraph(
                            `Report Month: ${reportMonth}`
                        ),

                        new Paragraph(
                            `Branch: ${reportBranchLabel}`
                        ),

                        new Paragraph(
                            `Total Clients: ${monthlyTotals.clients}`
                        ),

                        new Paragraph(
                            `Total Income: ${formatCurrency(
                                monthlyTotals.income
                            )}`
                        ),

                        new Paragraph(
                            `Total Expenses: ${formatCurrency(
                                monthlyTotals.expense
                            )}`
                        ),

                        new Paragraph(
                            `Total Profit: ${formatCurrency(
                                monthlyProfit
                            )}`
                        ),

                        new Paragraph(""),

                        new Table({
                            rows: tableRows,
                            width: {
                                size: 100,
                                type: "pct",
                            },
                        }),
                    ],
                },
            ],
        });

    const blob =
        await Packer.toBlob(
            wordDocument
        );

    const url =
        URL.createObjectURL(blob);

    const link =
        document.createElement("a");

    link.href = url;

    link.download =
        `Monthly-Report-${selectedMonth}-${selectedBranch}.docx`;

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    URL.revokeObjectURL(url);
};    

    // ========================================
    // AVAILABLE MONTHS
    // ========================================

    const availableMonths =
        useMemo(() => {

            const months =
                new Set();

            monthlyEntries.forEach(
                (entry) => {

                    const month =
                        getMonthKey(
                            entry.date
                        );

                    if (month) {
                        months.add(
                            month
                        );
                    }
                }
            );

            months.add(
                getMonthKey(
                    new Date()
                )
            );

            return Array.from(
                months
            ).sort(
                (a, b) =>
                    b.localeCompare(a)
            );

        }, [monthlyEntries]);

    // ========================================
    // FILTERED DEALER CREDITS
    // ========================================
    //
    // IMPORTANT:
    // The backend has already applied the branch filter
    // and pagination. Do not filter the full 15,000+
    // records in the browser.

    const filteredDealerCredits =
        credits;

    // ========================================
    // DEALER TOTALS
    // ========================================
    //
    // These values are calculated by MongoDB for the
    // complete filtered collection, not only the current
    // page.

    const totalCredit =
        Number(
            dealerSummary.totalCredit || 0
        );

    const totalPaid =
        Number(
            dealerSummary.totalPaid || 0
        );

    const totalOutstanding =
        Number(
            dealerSummary.totalOutstanding || 0
        );

    // ========================================
    // DUE DATE
    // ========================================

    const getDaysUntilDue = (
        dueDate
    ) => {

        if (!dueDate) {
            return null;
        }

        const today =
            new Date();

        today.setHours(
            0,
            0,
            0,
            0
        );

        const due =
            new Date(
                dueDate
            );

        if (
            Number.isNaN(
                due.getTime()
            )
        ) {
            return null;
        }

        due.setHours(
            0,
            0,
            0,
            0
        );

        return Math.ceil(
            (
                due.getTime() -
                today.getTime()
            ) /
            (
                1000 *
                60 *
                60 *
                24
            )
        );
    };

    // ========================================
    // DEALER ALERTS
    // ========================================

    const overdueCredits =
        filteredDealerCredits.filter(
            (credit) => {

                const days =
                    getDaysUntilDue(
                        credit.dueDate
                    );

                return (
                    Number(
                        credit.outstandingAmount ||
                        0
                    ) > 0 &&
                    days !== null &&
                    days < 0
                );
            }
        );

    const dueTodayCredits =
        filteredDealerCredits.filter(
            (credit) => {

                const days =
                    getDaysUntilDue(
                        credit.dueDate
                    );

                return (
                    Number(
                        credit.outstandingAmount ||
                        0
                    ) > 0 &&
                    days === 0
                );
            }
        );

    const dueSoonCredits =
        filteredDealerCredits.filter(
            (credit) => {

                const days =
                    getDaysUntilDue(
                        credit.dueDate
                    );

                return (
                    Number(
                        credit.outstandingAmount ||
                        0
                    ) > 0 &&
                    days !== null &&
                    days > 0 &&
                    days <= 10
                );
            }
        );

    const totalAlerts =
        overdueCredits.length +
        dueTodayCredits.length +
        dueSoonCredits.length;

    // ========================================
    // DEALER PAGINATION ACTIONS
    // ========================================

    const dealerTotalPages =
        Number(
            dealerPagination.totalPages || 0
        );

    const dealerTotalRecords =
        Number(
            dealerPagination.total || 0
        );

    const dealerCurrentPage =
        Number(
            dealerPagination.page ||
            dealerPage ||
            1
        );

    const dealerFirstRecord =
        dealerTotalRecords === 0
            ? 0
            : (
                (
                    dealerCurrentPage - 1
                ) *
                dealerPageSize
            ) + 1;

    const dealerLastRecord =
        dealerTotalRecords === 0
            ? 0
            : Math.min(
                dealerCurrentPage *
                dealerPageSize,
                dealerTotalRecords
            );

    const goToDealerPage = (
        nextPage
    ) => {
        const safePage =
            Math.max(
                1,
                Math.min(
                    Number(nextPage) || 1,
                    dealerTotalPages || 1
                )
            );

        if (
            safePage === dealerCurrentPage
        ) {
            return;
        }

        setDealerPage(
            safePage
        );
    };

    const handleDealerPageSizeChange = (
        value
    ) => {
        const nextLimit =
            Math.min(
                100,
                Math.max(
                    1,
                    Number(value) || 50
                )
            );

        setDealerPageSize(
            nextLimit
        );

        setDealerPage(1);
    };

    // ========================================
    // DAILY PAGINATION ACTIONS
    // ========================================

    const dailyTotalRecords = Number(dailyPagination.total || 0);
    const dailyTotalPages = Number(dailyPagination.totalPages || 0);
    const dailyCurrentPage = Number(dailyPagination.page || dailyPage || 1);
    const dailyFirstRecord = dailyTotalRecords === 0 ? 0 : ((dailyCurrentPage - 1) * dailyPageSize) + 1;
    const dailyLastRecord = dailyTotalRecords === 0 ? 0 : Math.min(dailyCurrentPage * dailyPageSize, dailyTotalRecords);

    const goToDailyPage = (nextPage) => {
        const safePage = Math.max(1, Math.min(Number(nextPage) || 1, dailyTotalPages || 1));
        if (safePage !== dailyCurrentPage) setDailyPage(safePage);
    };

    const handleDailyPageSizeChange = (value) => {
        const nextLimit = Math.min(100, Math.max(1, Number(value) || 50));
        setDailyPageSize(nextLimit);
        setDailyPage(1);
    };

    // ========================================
    // RENDER
    // ========================================

    return (
        <main
            className="owner-dashboard owner-dashboard-layout"
            style={{
                minHeight: "100vh",
                padding: 0,
                display: "flex",
                alignItems: "stretch",
                background: "#f5f7fa",
            }}
        >

            <style>{`
                .owner-sidebar {
                    width: 250px;
                    min-width: 250px;
                    min-height: 100vh;
                    position: sticky;
                    top: 0;
                    align-self: flex-start;
                    padding: 24px 16px;
                    background: #102a43;
                    color: white;
                    box-sizing: border-box;
                }
                .owner-sidebar-brand {
                    padding: 8px 12px 24px;
                    border-bottom: 1px solid rgba(255,255,255,.12);
                    margin-bottom: 18px;
                }
                .owner-sidebar-brand span {
                    display: block;
                    font-size: 10px;
                    font-weight: 800;
                    letter-spacing: 1.5px;
                    color: rgba(255,255,255,.58);
                    margin-bottom: 6px;
                }
                .owner-sidebar-brand strong {
                    font-size: 20px;
                }
                .owner-nav {
                    display: flex;
                    flex-direction: column;
                    gap: 7px;
                }
                .owner-nav-button {
                    width: 100%;
                    border: 1px solid transparent;
                    border-radius: 11px;
                    padding: 12px 13px;
                    background: transparent;
                    color: rgba(255,255,255,.78);
                    display: flex;
                    align-items: center;
                    gap: 11px;
                    text-align: left;
                    font-size: 13px;
                    font-weight: 700;
                    cursor: pointer;
                    transition: .18s ease;
                }
                .owner-nav-button:hover {
                    background: rgba(255,255,255,.08);
                    color: white;
                }
                .owner-nav-button.active {
                    background: #0f9d8c;
                    color: white;
                    box-shadow: 0 8px 18px rgba(0,0,0,.12);
                }
                .owner-nav-icon {
                    width: 28px;
                    height: 28px;
                    border-radius: 8px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: rgba(255,255,255,.09);
                    font-size: 15px;
                    flex-shrink: 0;
                }
                .owner-sidebar-bottom {
                    margin-top: 28px;
                    padding-top: 18px;
                    border-top: 1px solid rgba(255,255,255,.12);
                }
                .owner-main-content {
                    flex: 1;
                    min-width: 0;
                    padding: 30px;
                    box-sizing: border-box;
                }
                .owner-page-title {
                    margin: 0 0 22px;
                    color: #102a43;
                    font-size: 13px;
                    font-weight: 800;
                    letter-spacing: .7px;
                    text-transform: uppercase;
                }

                @media (max-width: 800px) {
                    .owner-summary-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                        gap: 12px !important;
                    }

                    .owner-summary-card {
                        min-width: 0 !important;
                        padding: 18px 14px !important;
                    }

                    .owner-summary-card strong {
                        font-size: 22px !important;
                    }
                }

                @media (max-width: 800px) {
                    .owner-dashboard-layout { display: block !important; }
                    .owner-sidebar {
                        position: sticky;
                        top: 0;
                        z-index: 50;
                        width: 100%;
                        min-width: 0;
                        min-height: auto;
                        padding: 12px;
                    }
                    .owner-sidebar-brand { display: none; }
                    .owner-nav {
                        flex-direction: row;
                        overflow-x: auto;
                        padding-bottom: 2px;
                    }
                    .owner-nav-button {
                        width: auto;
                        min-width: max-content;
                        padding: 9px 11px;
                    }
                    .owner-sidebar-bottom { display: none; }
                    .owner-main-content { padding: 18px 14px; }
                }
            `}</style>

            <aside className="owner-sidebar">
                <div className="owner-sidebar-brand">
                    <span>OWNER PANEL</span>
                    <strong>Business Dashboard</strong>
                </div>

                <nav className="owner-nav">
                    {[
                        ["overview", "🏠", "Overview"],
                        ["daily", "📅", "Daily Entry"],
                        ["monthly", "📊", "Monthly Report"],
                        ["dealer", "💳", "Dealer Credit"],
                        ["staff", "👥", "Staff Management"],
                        ["security", "🔐", "Change Password"],
                        ["alerts", "🔔", "Payment Alerts"],
                    ].map(([page, icon, label]) => (
                        <button
                            key={page}
                            type="button"
                            className={`owner-nav-button ${activePage === page ? "active" : ""}`}
                            onClick={() => setActivePage(page)}
                        >
                            <span className="owner-nav-icon">{icon}</span>
                            <span>{label}</span>
                        </button>
                    ))}
                </nav>

                <div className="owner-sidebar-bottom">
                    <button
                        type="button"
                        className="owner-nav-button"
                        onClick={handleLogout}
                    >
                        <span className="owner-nav-icon">🚪</span>
                        <span>Logout</span>
                    </button>
                </div>
            </aside>

            <div className="owner-main-content">

                <div className="owner-page-title">
                    {activePage === "overview" && "Business Overview"}
                    {activePage === "daily" && "Daily Entry"}
                    {activePage === "monthly" && "Monthly Report"}
                    {activePage === "dealer" && "Dealer Credit"}
                    {activePage === "staff" && "Staff Management"}
                    {activePage === "security" && "Change Password"}
                    {activePage === "alerts" && "Payment Alerts"}
                </div>

            {/* =====================================
                HERO
            ===================================== */}

            <section className="owner-hero" style={{ display: activePage === "overview" ? "flex" : "none" }}>

                <div>

                    <span className="owner-label">
                        OWNER DASHBOARD
                    </span>

                    <h1>
                        Business Overview
                    </h1>

                    <p>
                        Monitor daily business
                        performance, monthly reports,
                        dealer credits and payments.
                    </p>

                </div>

                <button
                    className="owner-refresh"
                    onClick={
                        refreshDashboard
                    }
                >
                    ↻ Refresh
                </button>

            </section>

            {/* =====================================
                ERROR
            ===================================== */}

            {error && (
                <div className="owner-error">
                    {error}
                </div>
            )}

            {dailyError && (
                <div className="owner-error">
                    Daily Entry:{" "}
                    {dailyError}
                </div>
            )}

            {/* =====================================
                TODAY'S BUSINESS
            ===================================== */}

            <section className="owner-section" style={{ display: activePage === "overview" ? "block" : "none" }}>

                <div className="owner-section-header">

                    <div>

                        <span>
                            TODAY
                        </span>

                        <h2>
                            Today's Business
                        </h2>

                        <p>
                            Current business
                            performance for today.
                        </p>

                    </div>

                </div>

                {dailyLoading ? (

                    <div className="owner-empty">
                        Loading today's business...
                    </div>

                ) : (

                    <div
                        className="owner-summary-grid"
                        style={{
                            margin: 0,
                        }}
                    >

                        <div className="owner-summary-card">

                            <span>
                                Clients
                            </span>

                            <strong>
                                {
                                    todayTotals.clients.toLocaleString(
                                        "en-IN"
                                    )
                                }
                            </strong>

                        </div>

                        <div className="owner-summary-card">

                            <span>
                                Income
                            </span>

                            <strong className="paid-value">
                                {formatCurrency(
                                    todayTotals.income
                                )}
                            </strong>

                        </div>

                        <div className="owner-summary-card">

                            <span>
                                Expenses
                            </span>

                            <strong className="outstanding-value">
                                {formatCurrency(
                                    todayTotals.expense
                                )}
                            </strong>

                        </div>

                        <div className="owner-summary-card">

                            <span>
                                Profit
                            </span>

                            <strong
                                className={
                                    todayTotals.profit >= 0
                                        ? "paid-value"
                                        : "outstanding-value"
                                }
                            >
                                {formatCurrency(
                                    todayTotals.profit
                                )}
                            </strong>

                        </div>

                    </div>

                )}

            </section>

            {/* =====================================
                OVERVIEW PAYMENT ALERTS
            ===================================== */}

            <section
                className="owner-section"
                style={{
                    display:
                        activePage === "overview"
                            ? "block"
                            : "none",
                }}
            >

                <div className="owner-section-header">

                    <div>

                        <span>
                            PAYMENT MONITORING
                        </span>

                        <h2>
                            Payment Alerts
                        </h2>

                        <p>
                            Quick view of dealer payments
                            that need attention.
                        </p>

                    </div>

                    <button
                        type="button"
                        onClick={() =>
                            setActivePage("alerts")
                        }
                        style={{
                            border: "none",
                            borderRadius: "10px",
                            padding: "10px 14px",
                            background: "#102a43",
                            color: "white",
                            fontWeight: "700",
                            cursor: "pointer",
                        }}
                    >
                        View All Alerts →
                    </button>

                </div>

                <div
                    className="owner-summary-grid"
                    style={{ margin: 0 }}
                >

                    <div className="owner-summary-card">
                        <span>Overdue</span>
                        <strong
                            className={
                                overdueCredits.length > 0
                                    ? "outstanding-value"
                                    : "paid-value"
                            }
                        >
                            {overdueCredits.length}
                        </strong>
                    </div>

                    <div className="owner-summary-card">
                        <span>Due Today</span>
                        <strong>{dueTodayCredits.length}</strong>
                    </div>

                    <div className="owner-summary-card">
                        <span>Due Soon</span>
                        <strong>{dueSoonCredits.length}</strong>
                    </div>

                    <div className="owner-summary-card alert-summary">
                        <span>Total Alerts</span>
                        <strong>{totalAlerts}</strong>
                    </div>

                </div>

            </section>

            {/* =====================================
                DAILY ENTRY
            ===================================== */}

            <section
                className="owner-section"
                style={{
                    display:
                        activePage === "daily"
                            ? "block"
                            : "none",
                }}
            >

                <div className="owner-section-header">

                    <div>

                        <span>
                            DAILY ENTRY
                        </span>

                        <h2>
                            Daily Business Records
                        </h2>

                        <p>
                            View, edit and delete existing
                            daily business entries.
                        </p>

                    </div>

                    <button
                        type="button"
                        className="owner-refresh"
                        onClick={() => loadDailyEntries(dailyPage, dailyPageSize)}
                        disabled={dailyLoading}
                    >
                        ↻ {dailyLoading ? "Loading..." : "Refresh"}
                    </button>

                </div>

                {dailyLoading ? (

                    <div className="owner-empty">
                        Loading daily entries...
                    </div>

                ) : dailyEntries.length === 0 ? (

                    <div className="owner-empty">
                        No daily entries found.
                    </div>

                ) : (

                    <div className="owner-credit-table-wrapper">

                        <table className="owner-credit-table">

                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Staff</th>
                                    <th>Clients</th>
                                    <th>Income</th>
                                    <th>Expenses</th>
                                    <th>Profit</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>

                                {dailyEntries
                                    .slice()
                                    .sort(
                                        (a, b) =>
                                            new Date(b.date) -
                                            new Date(a.date)
                                    )
                                    .map((entry) => {

                                        const income =
                                            Number(
                                                entry.totalIncome || 0
                                            );

                                        const expense =
                                            Number(
                                                entry.totalExpense || 0
                                            );

                                        const profit =
                                            income - expense;

                                        return (
                                            <tr key={entry._id}>

                                                <td>
                                                    <strong>
                                                        {formatDate(entry.date)}
                                                    </strong>
                                                </td>

                                                <td>
                                                    <div>
                                                        <strong>
                                                            {entry.createdBy?.name || "Old Entry"}
                                                        </strong>

                                                        {entry.createdBy?.username && (
                                                            <div
                                                                style={{
                                                                    fontSize: "11px",
                                                                    color: "#64748b",
                                                                    marginTop: "3px",
                                                                }}
                                                            >
                                                                {entry.createdBy.username}
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>

                                                <td>
                                                    {Number(
                                                        entry.totalClients || 0
                                                    )}
                                                </td>

                                                <td>
                                                    {formatCurrency(income)}
                                                </td>

                                                <td>
                                                    {formatCurrency(expense)}
                                                </td>

                                                <td>
                                                    <strong
                                                        className={
                                                            profit >= 0
                                                                ? "paid-value"
                                                                : "outstanding-value"
                                                        }
                                                    >
                                                        {formatCurrency(profit)}
                                                    </strong>
                                                </td>

                                                <td>

                                                    <div
                                                        style={{
                                                            display: "flex",
                                                            gap: "6px",
                                                            flexWrap: "wrap",
                                                        }}
                                                    >

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleViewDailyEntry(entry)
                                                            }
                                                            style={{
                                                                border: "none",
                                                                borderRadius: "8px",
                                                                padding: "8px 10px",
                                                                background: "#64748b",
                                                                color: "white",
                                                                fontSize: "11px",
                                                                fontWeight: "700",
                                                                cursor: "pointer",
                                                            }}
                                                        >
                                                            👁 View
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleEditDailyEntry(entry)
                                                            }
                                                            style={{
                                                                border: "none",
                                                                borderRadius: "8px",
                                                                padding: "8px 10px",
                                                                background: "#2563eb",
                                                                color: "white",
                                                                fontSize: "11px",
                                                                fontWeight: "700",
                                                                cursor: "pointer",
                                                            }}
                                                        >
                                                            ✏️ Edit
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleDeleteDailyEntry(entry)
                                                            }
                                                            disabled={dailyActionLoading}
                                                            style={{
                                                                border: "none",
                                                                borderRadius: "8px",
                                                                padding: "8px 10px",
                                                                background: "#dc2626",
                                                                color: "white",
                                                                fontSize: "11px",
                                                                fontWeight: "700",
                                                                cursor: "pointer",
                                                                opacity:
                                                                    dailyActionLoading
                                                                        ? 0.6
                                                                        : 1,
                                                            }}
                                                        >
                                                            🗑 Delete
                                                        </button>

                                                    </div>

                                                </td>

                                            </tr>
                                        );
                                    })}

                            </tbody>

                        </table>

                    </div>

                )}

                {!dailyLoading && dailyTotalRecords > 0 && (
                    <div
                        style={{
                            marginTop: "18px",
                            padding: "14px 0 4px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "14px",
                            flexWrap: "wrap",
                        }}
                    >
                        <div style={{ color: "#64748b", fontSize: "13px", fontWeight: "600" }}>
                            Showing <strong>{dailyFirstRecord}</strong> to{" "}
                            <strong>{dailyLastRecord}</strong> of{" "}
                            <strong>{dailyTotalRecords.toLocaleString("en-IN")}</strong> daily records
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                            <label style={{ fontSize: "12px", color: "#64748b", fontWeight: "700" }}>
                                Per page
                            </label>

                            <select
                                value={dailyPageSize}
                                onChange={(e) => handleDailyPageSizeChange(e.target.value)}
                                style={{
                                    padding: "8px 10px",
                                    border: "1px solid #cbd5e1",
                                    borderRadius: "8px",
                                    background: "white",
                                    color: "#102a43",
                                    fontWeight: "700",
                                }}
                            >
                                <option value="25">25</option>
                                <option value="50">50</option>
                                <option value="100">100</option>
                            </select>

                            <button
                                type="button"
                                onClick={() => goToDailyPage(dailyCurrentPage - 1)}
                                disabled={dailyCurrentPage <= 1 || dailyLoading}
                                style={{
                                    border: "1px solid #cbd5e1",
                                    borderRadius: "8px",
                                    padding: "8px 12px",
                                    background: dailyCurrentPage <= 1 ? "#f1f5f9" : "white",
                                    color: dailyCurrentPage <= 1 ? "#94a3b8" : "#102a43",
                                    fontWeight: "800",
                                    cursor: dailyCurrentPage <= 1 ? "not-allowed" : "pointer",
                                }}
                            >
                                ←
                            </button>

                            <span
                                style={{
                                    minWidth: "100px",
                                    textAlign: "center",
                                    padding: "8px 12px",
                                    borderRadius: "8px",
                                    background: "#eefcf9",
                                    color: "#087f72",
                                    fontWeight: "800",
                                    fontSize: "13px",
                                }}
                            >
                                Page {dailyCurrentPage} of {dailyTotalPages}
                            </span>

                            <button
                                type="button"
                                onClick={() => goToDailyPage(dailyCurrentPage + 1)}
                                disabled={dailyCurrentPage >= dailyTotalPages || dailyLoading}
                                style={{
                                    border: "1px solid #cbd5e1",
                                    borderRadius: "8px",
                                    padding: "8px 12px",
                                    background: dailyCurrentPage >= dailyTotalPages ? "#f1f5f9" : "white",
                                    color: dailyCurrentPage >= dailyTotalPages ? "#94a3b8" : "#102a43",
                                    fontWeight: "800",
                                    cursor: dailyCurrentPage >= dailyTotalPages ? "not-allowed" : "pointer",
                                }}
                            >
                                →
                            </button>
                        </div>
                    </div>
                )}

            </section>

            {/* =====================================
                MONTHLY REPORT
            ===================================== */}

            <section className="owner-section" style={{ display: activePage === "monthly" ? "block" : "none" }}>

                <div className="owner-section-header">

                    <div>

                        <span>
                            MONTHLY REPORT
                        </span>

                        <h2>
                            Monthly Business Report
                        </h2>

                        <p>
                            Select a month to view
                            monthly totals and
                            date-wise records.
                        </p>

                    </div>
                    </div>

                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                            flexWrap: "wrap",
                            justifyContent: "flex-end",
                        }}
                    >

    <label
        style={{
            fontSize: "13px",
            fontWeight: "700",
            color: "#183b56",
        }}
    >
        Month
    </label>

    <select
        value={selectedMonth}
        onChange={(e) =>
            setSelectedMonth(
                e.target.value
            )
        }
        style={{
            padding: "10px 14px",
            border:
                "1px solid #d6e0e7",
            borderRadius: "10px",
            background: "white",
            color: "#102a43",
            fontWeight: "600",
            cursor: "pointer",
        }}
    >

        {availableMonths.map(
            (month) => (
                <option
                    key={month}
                    value={month}
                >
                    {formatMonthName(
                        month
                    )}
                </option>
            )
        )}

    </select>

    <label
        style={{
            fontSize: "13px",
            fontWeight: "700",
            color: "#183b56",
        }}
    >
        Branch
    </label>

    <select
        value={selectedBranch}
        onChange={(e) =>
            setSelectedBranch(
                e.target.value
            )
        }
        style={{
            padding: "10px 14px",
            border:
                "1px solid #d6e0e7",
            borderRadius: "10px",
            background: "white",
            color: "#102a43",
            fontWeight: "600",
            cursor: "pointer",
            minWidth: "150px",
        }}
    >
        <option value="all">
            All Branches
        </option>

        {branchList.map(
            (branch) => (
                <option
                    key={branch}
                    value={branch}
                >
                    {branch}
                </option>
            )
        )}
    </select>

    <button
        type="button"
        onClick={exportMonthlyPDF}
        style={{
            border: "none",
            borderRadius: "9px",
            padding: "10px 13px",
            background: "#dc2626",
            color: "white",
            fontWeight: "700",
            cursor: "pointer",
        }}
    >
        📄 PDF
    </button>

    <button
        type="button"
        onClick={exportMonthlyWord}
        style={{
            border: "none",
            borderRadius: "9px",
            padding: "10px 13px",
            background: "#2563eb",
            color: "white",
            fontWeight: "700",
            cursor: "pointer",
        }}
    >
        📝 Word
    </button>

    <button
        type="button"
        onClick={exportMonthlyExcel}
        style={{
            border: "none",
            borderRadius: "9px",
            padding: "10px 13px",
            background: "#15803d",
            color: "white",
            fontWeight: "700",
            cursor: "pointer",
        }}
    >
        📊 Excel
    </button>

</div>   

                {monthlyLoading && (
                    <div className="owner-empty" style={{ marginBottom: "18px" }}>
                        Loading monthly report...
                    </div>
                )}

                <div
                    style={{
                        marginBottom: "18px",
                        padding: "14px 18px",
                        borderRadius: "12px",
                        background: "#f8fafc",
                        color: "#183b56",
                        fontWeight: "700",
                    }}
                >
                    Report for{" "}
                    {formatMonthName(
                        selectedMonth
                    )}
                    {" • "}
                    {reportBranchLabel}
                </div>

                {/* MONTHLY TOTALS */}

                <div
                    className="owner-summary-grid"
                    style={{
                        margin: 0,
                        marginBottom: "25px",
                    }}
                >

                    <div className="owner-summary-card">

                        <span>
                            Monthly Clients
                        </span>

                        <strong>
                            {
                                monthlyTotals.clients.toLocaleString(
                                    "en-IN"
                                )
                            }
                        </strong>

                    </div>

                    <div className="owner-summary-card">

                        <span>
                            Monthly Income
                        </span>

                        <strong className="paid-value">
                            {formatCurrency(
                                monthlyTotals.income
                            )}
                        </strong>

                    </div>

                    <div className="owner-summary-card">

                        <span>
                            Monthly Expenses
                        </span>

                        <strong className="outstanding-value">
                            {formatCurrency(
                                monthlyTotals.expense
                            )}
                        </strong>

                    </div>

                    <div className="owner-summary-card">

                        <span>
                            Monthly Profit
                        </span>

                        <strong
                            className={
                                monthlyProfit >= 0
                                    ? "paid-value"
                                    : "outstanding-value"
                            }
                        >
                            {formatCurrency(
                                monthlyProfit
                            )}
                        </strong>

                    </div>

                </div>

                {/* DATE-WISE REPORT */}

                <h3
                    style={{
                        color: "#102a43",
                        marginBottom: "15px",
                    }}
                >
                    Date-wise Report
                </h3>

                {selectedMonthEntries.length === 0 ? (

                    <div className="owner-empty">

                        No records found for{" "}
                        {formatMonthName(
                            selectedMonth
                        )}

                    </div>

                ) : (

                    <div
                        className="owner-credit-table-wrapper"
                    >

                        <table
                            className="owner-credit-table"
                        >

                            <thead>

                                <tr>

                                    <th>
                                        Date
                                    </th>

                                    <th>
                                        Staff
                                    </th>

                                    <th>
                                        Clients
                                    </th>

                                    <th>
                                        Income
                                    </th>

                                    <th>
                                        Expenses
                                    </th>

                                    <th>
                                        Profit
                                    </th>

                                    <th>
                                        Status
                                    </th>

                                    <th>
                                        Action
                                    </th>

                                </tr>

                            </thead>

                            <tbody>

                                {selectedMonthEntries.map(
                                    (entry) => {

                                        const income =
                                            Number(
                                                entry.totalIncome ||
                                                0
                                            );

                                        const expense =
                                            Number(
                                                entry.totalExpense ||
                                                0
                                            );

                                        const profit =
                                            income -
                                            expense;

                                        return (

                                            <tr
                                                key={
                                                    entry._id
                                                }
                                            >

                                                <td>
                                                    <strong>
                                                        {formatDate(
                                                            entry.date
                                                        )}
                                                    </strong>
                                                </td>

                                                <td>
                                                    <div>
                                                        <strong>
                                                            {entry.createdBy?.name || "Old Entry"}
                                                        </strong>

                                                        {entry.createdBy?.username && (
                                                            <div
                                                                style={{
                                                                    fontSize: "11px",
                                                                    color: "#64748b",
                                                                    marginTop: "3px",
                                                                }}
                                                            >
                                                                {entry.createdBy.username}
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>



                                                <td>
                                                    {
                                                        Number(
                                                            entry.totalClients ||
                                                            0
                                                        )
                                                    }
                                                </td>

                                                <td>
                                                    {formatCurrency(
                                                        income
                                                    )}
                                                </td>

                                                <td>
                                                    {formatCurrency(
                                                        expense
                                                    )}
                                                </td>

                                                <td>

                                                    <strong
                                                        className={
                                                            profit >= 0
                                                                ? "paid-value"
                                                                : "outstanding-value"
                                                        }
                                                    >
                                                        {formatCurrency(
                                                            profit
                                                        )}
                                                    </strong>

                                                </td>

                                                <td>

                                                    <span
                                                        className={`owner-status ${
                                                            profit >= 0
                                                                ? "paid"
                                                                : "overdue"
                                                        }`}
                                                    >
                                                        {
                                                            profit >= 0
                                                                ? "Profit"
                                                                : "Loss"
                                                        }
                                                    </span>

                                                </td>

                                                <td>

                                                    <div
                                                        style={{
                                                            display:
                                                                "flex",
                                                            gap:
                                                                "6px",
                                                            flexWrap:
                                                                "wrap",
                                                        }}
                                                    >

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleViewDailyEntry(
                                                                    entry
                                                                )
                                                            }
                                                            style={{
                                                                border:
                                                                    "none",
                                                                borderRadius:
                                                                    "8px",
                                                                padding:
                                                                    "8px 10px",
                                                                background:
                                                                    "#64748b",
                                                                color:
                                                                    "white",
                                                                fontSize:
                                                                    "11px",
                                                                fontWeight:
                                                                    "700",
                                                                cursor:
                                                                    "pointer",
                                                            }}
                                                        >
                                                            👁 View
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleEditDailyEntry(
                                                                    entry
                                                                )
                                                            }
                                                            style={{
                                                                border:
                                                                    "none",
                                                                borderRadius:
                                                                    "8px",
                                                                padding:
                                                                    "8px 10px",
                                                                background:
                                                                    "#2563eb",
                                                                color:
                                                                    "white",
                                                                fontSize:
                                                                    "11px",
                                                                fontWeight:
                                                                    "700",
                                                                cursor:
                                                                    "pointer",
                                                            }}
                                                        >
                                                            ✏️ Edit
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleDeleteDailyEntry(
                                                                    entry
                                                                )
                                                            }
                                                            disabled={
                                                                dailyActionLoading
                                                            }
                                                            style={{
                                                                border:
                                                                    "none",
                                                                borderRadius:
                                                                    "8px",
                                                                padding:
                                                                    "8px 10px",
                                                                background:
                                                                    "#dc2626",
                                                                color:
                                                                    "white",
                                                                fontSize:
                                                                    "11px",
                                                                fontWeight:
                                                                    "700",
                                                                cursor:
                                                                    "pointer",
                                                                opacity:
                                                                    dailyActionLoading
                                                                        ? 0.6
                                                                        : 1,
                                                            }}
                                                        >
                                                            🗑 Delete
                                                        </button>

                                                    </div>

                                                </td>

                                            </tr>

                                        );
                                    }
                                )}

                            </tbody>

                        </table>

                    </div>

                )}

            </section>

            {/* =====================================
                STAFF MANAGEMENT
            ===================================== */}

            <section className="owner-section" style={{ display: activePage === "staff" ? "block" : "none" }}>

                <div className="owner-section-header">

                    <div>
                        <span>
                            OWNER CONTROL
                        </span>

                        <h2>
                            Staff Management
                        </h2>

                        <p>
                            Create and manage staff
                            accounts, branches and
                            passwords.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={openCreateStaff}
                        style={{
                            border: "none",
                            borderRadius: "10px",
                            padding: "11px 16px",
                            background: "#0f9d8c",
                            color: "white",
                            fontWeight: "700",
                            cursor: "pointer",
                        }}
                    >
                        + Add Staff
                    </button>

                </div>

                {staffError && (
                    <div className="owner-error">
                        Staff: {staffError}
                    </div>
                )}

                {staffLoading ? (
                    <div className="owner-empty">
                        Loading staff...
                    </div>
                ) : staffList.length === 0 ? (
                    <div className="owner-empty">
                        No staff accounts found.
                        Click "Add Staff" to create
                        the first staff account.
                    </div>
                ) : (
                    <div className="owner-credit-table-wrapper">

                        <table className="owner-credit-table">

                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Username</th>
                                    <th>Branch</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>

                                {staffList.map((staff) => (
                                    <tr key={staff._id}>

                                        <td>
                                            <strong>
                                                {staff.name}
                                            </strong>
                                        </td>

                                        <td>
                                            {staff.username}
                                        </td>

                                        <td>
                                            {staff.branch || "-"}
                                        </td>

                                        <td>
                                            <span
                                                className={`owner-status ${
                                                    staff.isActive
                                                        ? "paid"
                                                        : "overdue"
                                                }`}
                                            >
                                                {staff.isActive
                                                    ? "Active"
                                                    : "Inactive"}
                                            </span>
                                        </td>

                                        <td>

                                            <div
                                                style={{
                                                    display:
                                                        "flex",
                                                    gap: "6px",
                                                    flexWrap:
                                                        "wrap",
                                                }}
                                            >

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        openEditStaff(
                                                            staff
                                                        )
                                                    }
                                                    style={{
                                                        border:
                                                            "none",
                                                        borderRadius:
                                                            "8px",
                                                        padding:
                                                            "8px 10px",
                                                        background:
                                                            "#2563eb",
                                                        color:
                                                            "white",
                                                        fontSize:
                                                            "11px",
                                                        fontWeight:
                                                            "700",
                                                        cursor:
                                                            "pointer",
                                                    }}
                                                >
                                                    ✏️ Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        openPasswordModal(
                                                            staff
                                                        )
                                                    }
                                                    style={{
                                                        border:
                                                            "none",
                                                        borderRadius:
                                                            "8px",
                                                        padding:
                                                            "8px 10px",
                                                        background:
                                                            "#7c3aed",
                                                        color:
                                                            "white",
                                                        fontSize:
                                                            "11px",
                                                        fontWeight:
                                                            "700",
                                                        cursor:
                                                            "pointer",
                                                    }}
                                                >
                                                    🔑 Password
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleToggleStaff(
                                                            staff
                                                        )
                                                    }
                                                    style={{
                                                        border:
                                                            "none",
                                                        borderRadius:
                                                            "8px",
                                                        padding:
                                                            "8px 10px",
                                                        background:
                                                            staff.isActive
                                                                ? "#f59e0b"
                                                                : "#16a34a",
                                                        color:
                                                            "white",
                                                        fontSize:
                                                            "11px",
                                                        fontWeight:
                                                            "700",
                                                        cursor:
                                                            "pointer",
                                                    }}
                                                >
                                                    {staff.isActive
                                                        ? "Disable"
                                                        : "Activate"}
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleDeleteStaff(
                                                            staff
                                                        )
                                                    }
                                                    style={{
                                                        border:
                                                            "none",
                                                        borderRadius:
                                                            "8px",
                                                        padding:
                                                            "8px 10px",
                                                        background:
                                                            "#dc2626",
                                                        color:
                                                            "white",
                                                        fontSize:
                                                            "11px",
                                                        fontWeight:
                                                            "700",
                                                        cursor:
                                                            "pointer",
                                                    }}
                                                >
                                                    🗑 Delete
                                                </button>

                                            </div>

                                        </td>

                                    </tr>
                                ))}

                            </tbody>

                        </table>

                    </div>
                )}

            </section>

            {/* =====================================
                OWNER CHANGE PASSWORD
            ===================================== */}

            <section
                className="owner-section"
                style={{
                    display:
                        activePage === "security"
                            ? "block"
                            : "none",
                }}
            >
                <div className="owner-section-header">
                    <div>
                        <span>
                            ACCOUNT SECURITY
                        </span>

                        <h2>
                            Change Owner Password
                        </h2>

                        <p>
                            Update the password used to
                            sign in to the owner account.
                        </p>
                    </div>
                </div>

                <form
                    className="payment-form"
                    onSubmit={handleChangeOwnerPassword}
                    style={{
                        maxWidth: "560px",
                        background: "white",
                        borderRadius: "14px",
                        padding: "24px",
                        boxSizing: "border-box",
                        border: "1px solid #e2e8f0",
                    }}
                >
                    <div
                        style={{
                            padding: "14px",
                            marginBottom: "18px",
                            borderRadius: "10px",
                            background: "#f8fafc",
                            color: "#64748b",
                            fontSize: "13px",
                            lineHeight: "1.5",
                        }}
                    >
                        For security, enter your current
                        password before choosing a new one.
                    </div>

                    <div className="payment-field">
                        <label>
                            Current Password
                        </label>

                        <div
                            style={{
                                position: "relative",
                            }}
                        >
                            <input
                                type={
                                    showOwnerPasswords
                                        ? "text"
                                        : "password"
                                }
                                value={
                                    ownerCurrentPassword
                                }
                                onChange={(e) =>
                                    setOwnerCurrentPassword(
                                        e.target.value
                                    )
                                }
                                placeholder="Enter current password"
                                autoComplete="current-password"
                                required
                                style={{
                                    paddingRight: "82px",
                                }}
                            />

                            <button
                                type="button"
                                onClick={() =>
                                    setShowOwnerPasswords(
                                        !showOwnerPasswords
                                    )
                                }
                                style={{
                                    position: "absolute",
                                    right: "8px",
                                    top: "50%",
                                    transform:
                                        "translateY(-50%)",
                                    border: "none",
                                    background:
                                        "transparent",
                                    color: "#2563eb",
                                    fontSize: "12px",
                                    fontWeight: "700",
                                    cursor: "pointer",
                                    padding: "6px",
                                }}
                            >
                                {showOwnerPasswords
                                    ? "Hide"
                                    : "Show"}
                            </button>
                        </div>
                    </div>

                    <div className="payment-field">
                        <label>
                            New Password
                        </label>

                        <input
                            type={
                                showOwnerPasswords
                                    ? "text"
                                    : "password"
                            }
                            value={
                                ownerNewPassword
                            }
                            onChange={(e) =>
                                setOwnerNewPassword(
                                    e.target.value
                                )
                            }
                            placeholder="Minimum 6 characters"
                            minLength="6"
                            autoComplete="new-password"
                            required
                        />
                    </div>

                    <div className="payment-field">
                        <label>
                            Confirm New Password
                        </label>

                        <input
                            type={
                                showOwnerPasswords
                                    ? "text"
                                    : "password"
                            }
                            value={
                                ownerConfirmPassword
                            }
                            onChange={(e) =>
                                setOwnerConfirmPassword(
                                    e.target.value
                                )
                            }
                            placeholder="Re-enter new password"
                            minLength="6"
                            autoComplete="new-password"
                            required
                        />
                    </div>

                    <div
                        style={{
                            marginTop: "8px",
                            padding: "12px 14px",
                            borderRadius: "10px",
                            background: "#eefcf9",
                            color: "#087f72",
                            fontSize: "12px",
                            lineHeight: "1.5",
                        }}
                    >
                        Password must be at least 6
                        characters and must be different
                        from your current password.
                    </div>

                    <div className="payment-actions">
                        <button
                            type="button"
                            className="payment-cancel-button"
                            onClick={
                                resetOwnerPasswordForm
                            }
                            disabled={
                                ownerPasswordSaving
                            }
                        >
                            Clear
                        </button>

                        <button
                            type="submit"
                            className="payment-save-button"
                            disabled={
                                ownerPasswordSaving
                            }
                        >
                            {ownerPasswordSaving
                                ? "Changing..."
                                : "Change Password"}
                        </button>
                    </div>
                </form>
            </section>

            {/* =====================================
                DEALER CREDIT BRANCH FILTER
            ===================================== */}

            {activePage === "dealer" && (
                <section
                    className="owner-section"
                    style={{
                        display: "block",
                        marginBottom: "18px",
                    }}
                >
                    <div
                        className="owner-section-header"
                        style={{
                            alignItems: "center",
                        }}
                    >
                        <div>
                            <span>
                                DEALER CREDIT
                            </span>

                            <h2>
                                Branch Filter
                            </h2>

                            <p>
                                Select a branch to view
                                branch-wise dealer credit.
                            </p>
                        </div>

                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "10px",
                            }}
                        >
                            <label
                                htmlFor="dealer-branch-filter"
                                style={{
                                    fontWeight: "700",
                                    color: "#183b56",
                                    fontSize: "13px",
                                }}
                            >
                                Branch
                            </label>

                            <select
                                id="dealer-branch-filter"
                                value={selectedDealerBranch}
                                onChange={(e) => {
                                    setDealerPage(1);
                                    setSelectedDealerBranch(
                                        e.target.value
                                    );
                                }}
                                style={{
                                    padding: "11px 15px",
                                    minWidth: "200px",
                                    border: "1px solid #cbd5e1",
                                    borderRadius: "10px",
                                    background: "white",
                                    color: "#102a43",
                                    fontWeight: "700",
                                    fontSize: "13px",
                                    cursor: "pointer",
                                    outline: "none",
                                }}
                            >
                                <option value="all">
                                    All Branches
                                </option>

                                {branchList.map(
                                    (branch) => (
                                        <option
                                            key={branch}
                                            value={branch}
                                        >
                                            {branch}
                                        </option>
                                    )
                                )}
                            </select>
                        </div>
                    </div>
                </section>
            )}

            {/* =====================================
                DEALER SUMMARY
            ===================================== */}

            <section className="owner-summary-grid" style={{ display: activePage === "dealer" ? "grid" : "none" }}>

                <div className="owner-summary-card">

                    <span>
                        Total Dealer Credit
                    </span>

                    <strong>
                        {formatCurrency(
                            totalCredit
                        )}
                    </strong>

                </div>

                <div className="owner-summary-card">

                    <span>
                        Dealer Paid
                    </span>

                    <strong className="paid-value">
                        {formatCurrency(
                            totalPaid
                        )}
                    </strong>

                </div>

                <div className="owner-summary-card">

                    <span>
                        Dealer Outstanding
                    </span>

                    <strong className="outstanding-value">
                        {formatCurrency(
                            totalOutstanding
                        )}
                    </strong>

                </div>

              <div
    className="owner-summary-card alert-summary"
    style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        gap: "8px",
    }}
>
    <span>
        Payment Alerts
    </span>

    <strong>
        {totalAlerts}
    </strong>

    <div
        style={{
            width: "100%",
            display: "flex",
            flexDirection: "column",
            gap: "4px",
            fontSize: "12px",
            color: "#64748b",
        }}
    >
        <span>
            🔴 Overdue:{" "}
            <strong>
                {overdueCredits.length}
            </strong>
        </span>

        <span>
            🟠 Due Today:{" "}
            <strong>
                {dueTodayCredits.length}
            </strong>
        </span>

        <span>
            🟡 Due Soon:{" "}
            <strong>
                {dueSoonCredits.length}
            </strong>
        </span>
    </div>

    <button
        type="button"
        onClick={() =>
            setActivePage("alerts")
        }
        style={{
            marginTop: "6px",
            border: "none",
            borderRadius: "8px",
            padding: "9px 12px",
            background: "#102a43",
            color: "white",
            fontSize: "12px",
            fontWeight: "700",
            cursor: "pointer",
        }}
    >
        View Payment Alerts →
    </button>
</div>

            </section>

            {/* =====================================
                DEALER ALERTS
            ===================================== */}

            <section className="owner-section" style={{ display: activePage === "alerts" ? "block" : "none" }}>

                <div className="owner-section-header">

                    <div>

                        <span>
                            PAYMENT MONITORING
                        </span>

                        <h2>
                            Dealer Payment Alerts
                        </h2>

                        <p>
                            Payments requiring
                            owner's attention.
                            Alerts are calculated from
                            the currently loaded dealer page.
                        </p>

                    </div>

                    <div className="alert-count">
                        {totalAlerts} Alerts
                    </div>

                </div>

                {loading ? (

                    <div className="owner-empty">
                        Loading dealer information...
                    </div>

                ) : totalAlerts === 0 ? (

                    <div className="owner-success">

                        <div className="success-icon">
                            ✓
                        </div>

                        <div>

                            <strong>
                                No payment alerts
                            </strong>

                            <p>
                                No dealer payments are
                                overdue or due within
                                the next 10 days.
                            </p>

                        </div>

                    </div>

                ) : (

                    <div className="owner-alert-list">

                        {overdueCredits.length > 0 && (

                            <div>

                                <h3
                                    className="alert-heading overdue-heading"
                                >
                                    🔴 Overdue
                                </h3>

                                {overdueCredits.map(
                                    (credit) => (

                                        <div
                                            className="owner-alert overdue"
                                            key={
                                                credit._id
                                            }
                                        >

                                            <div className="owner-alert-icon">
                                                !
                                            </div>

                                            <div className="owner-alert-main">

                                                <strong>
                                                    {
                                                        credit.dealerName
                                                    }
                                                </strong>

                                                <span>
                                                    Due:{" "}
                                                    {formatDate(
                                                        credit.dueDate
                                                    )}
                                                </span>

                                            </div>

                                            <div className="owner-alert-amount">

                                                <strong>
                                                    {formatCurrency(
                                                        credit.outstandingAmount
                                                    )}
                                                </strong>

                                            </div>

                                        </div>

                                    )
                                )}

                            </div>

                        )}

                        {dueTodayCredits.length > 0 && (

                            <div>

                                <h3
                                    className="alert-heading today-heading"
                                >
                                    🟠 Due Today
                                </h3>

                                {dueTodayCredits.map(
                                    (credit) => (

                                        <div
                                            className="owner-alert today"
                                            key={
                                                credit._id
                                            }
                                        >

                                            <div className="owner-alert-icon">
                                                !
                                            </div>

                                            <div className="owner-alert-main">

                                                <strong>
                                                    {
                                                        credit.dealerName
                                                    }
                                                </strong>

                                                <span>
                                                    Due Today
                                                </span>

                                            </div>

                                            <div className="owner-alert-amount">

                                                <strong>
                                                    {formatCurrency(
                                                        credit.outstandingAmount
                                                    )}
                                                </strong>

                                            </div>

                                        </div>

                                    )
                                )}

                            </div>

                        )}

                        {dueSoonCredits.length > 0 && (

                            <div>

                                <h3
                                    className="alert-heading soon-heading"
                                >
                                    🟡 Due Within 10 Days
                                </h3>

                                {dueSoonCredits.map(
                                    (credit) => (

                                        <div
                                            className="owner-alert soon"
                                            key={
                                                credit._id
                                            }
                                        >

                                            <div className="owner-alert-icon">
                                                !
                                            </div>

                                            <div className="owner-alert-main">

                                                <strong>
                                                    {
                                                        credit.dealerName
                                                    }
                                                </strong>

                                                <span>
                                                    Due:{" "}
                                                    {formatDate(
                                                        credit.dueDate
                                                    )}
                                                </span>

                                            </div>

                                            <div className="owner-alert-amount">

                                                <strong>
                                                    {formatCurrency(
                                                        credit.outstandingAmount
                                                    )}
                                                </strong>

                                            </div>

                                        </div>

                                    )
                                )}

                            </div>

                        )}

                    </div>

                )}

            </section>

            {/* =====================================
                DEALER DETAILS
            ===================================== */}

            <section className="owner-section" style={{ display: activePage === "dealer" ? "block" : "none" }}>

                <div className="owner-section-header">

                    <div>

                        <span>
                            DEALER CREDIT
                        </span>

                        <h2>
                            Dealer Details
                        </h2>

                        <p>
                            Current dealer credit,
                            payments and outstanding
                            information.
                        </p>

                    </div>

                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                            flexWrap: "wrap",
                        }}
                    >
                        <label
                            htmlFor="dealer-search-input"
                            style={{
                                fontWeight: "700",
                                color: "#183b56",
                                fontSize: "13px",
                            }}
                        >
                            Search Dealer
                        </label>

                        <input
                            id="dealer-search-input"
                            type="search"
                            value={dealerSearch}
                            onChange={(e) => {
                                setDealerSearch(e.target.value);
                                setDealerPage(1);
                            }}
                            placeholder="Enter dealer name..."
                            style={{
                                padding: "10px 14px",
                                minWidth: "220px",
                                border: "1px solid #cbd5e1",
                                borderRadius: "10px",
                                background: "white",
                                color: "#102a43",
                                outline: "none",
                            }}
                        />

                        {dealerSearch && (
                            <button
                                type="button"
                                onClick={() => {
                                    setDealerSearch("");
                                    setDealerPage(1);
                                }}
                                style={{
                                    padding: "10px 12px",
                                    border: "1px solid #cbd5e1",
                                    borderRadius: "10px",
                                    background: "white",
                                    cursor: "pointer",
                                }}
                            >
                                Clear
                            </button>
                        )}

                        <label
                            htmlFor="dealer-branch-filter-details"
                            style={{
                                fontWeight: "700",
                                color: "#183b56",
                                fontSize: "13px",
                            }}
                        >
                            Branch
                        </label>

                        <select
                            id="dealer-branch-filter-details"
                            value={selectedDealerBranch}
                            onChange={(e) =>
                                setSelectedDealerBranch(
                                    e.target.value
                                )
                            }
                            style={{
                                padding: "10px 14px",
                                minWidth: "180px",
                                border: "1px solid #cbd5e1",
                                borderRadius: "10px",
                                background: "white",
                                color: "#102a43",
                                fontWeight: "700",
                                cursor: "pointer",
                                outline: "none",
                            }}
                        >
                            <option value="all">
                                All Branches
                            </option>

                            {branchList.map(
                                (branch) => (
                                    <option
                                        key={branch}
                                        value={branch}
                                    >
                                        {branch}
                                    </option>
                                )
                            )}
                        </select>
                    </div>

                </div>

                {loading ? (

                    <div className="owner-empty">
                        Loading dealer details...
                    </div>

                ) : filteredDealerCredits.length === 0 ? (

                    <div className="owner-empty">
                        {dealerSearch.trim()
                            ? `No dealer records found for "${dealerSearch.trim()}".`
                            : "No dealer records available."}
                    </div>

                ) : (

                    <div
                        className="owner-credit-table-wrapper"
                    >

                        <table
                            className="owner-credit-table"
                        >

                            <thead>

                                <tr>

                                    <th>
                                        Dealer
                                    </th>

                                    <th>
                                        Purchase Date
                                    </th>

                                    <th>
                                        Branch
                                    </th>

                                    <th>
                                        Credit
                                    </th>

                                    <th>
                                        Paid
                                    </th>

                                    <th>
                                        Outstanding
                                    </th>

                                    <th>
                                        Due Date
                                    </th>

                                    <th>
                                        Status
                                    </th>

                                    <th>
                                        Action
                                    </th>

                                </tr>

                            </thead>

                            <tbody>

                                {filteredDealerCredits.map(
                                    (credit) => (

                                        <tr
                                            key={
                                                credit._id
                                            }
                                        >

                                            <td>

                                                <strong>
                                                    {
                                                        credit.dealerName
                                                    }
                                                </strong>

                                            </td>

                                            <td>
                                                {formatDate(
                                                    credit.purchaseDate
                                                )}
                                            </td>

                                            <td>
                                                {credit.branch ||
                                                    credit.createdBy?.branch ||
                                                    "Unassigned"}
                                            </td>

                                            <td>
                                                {formatCurrency(
                                                    credit.creditAmount
                                                )}
                                            </td>

                                            <td>
                                                {formatCurrency(
                                                    credit.paidAmount
                                                )}
                                            </td>

                                            <td className="table-outstanding">

                                                {formatCurrency(
                                                    credit.outstandingAmount
                                                )}

                                            </td>

                                            <td>
                                                {formatDate(
                                                    credit.dueDate
                                                )}
                                            </td>

                                            <td>

                                                <span
                                                    className={`owner-status ${getStatusClass(
                                                        credit.status
                                                    )}`}
                                                >
                                                    {
                                                        credit.status ||
                                                        "Pending"
                                                    }
                                                </span>

                                            </td>

                                            <td>

                                                <div
                                                    className="owner-action-buttons"
                                                >

                                                    <button
                                                        className="owner-history-button"
                                                        onClick={() =>
                                                            openHistory(
                                                                credit
                                                            )
                                                        }
                                                    >
                                                        History
                                                    </button>

                                                    {Number(
                                                        credit.outstandingAmount ||
                                                        0
                                                    ) > 0 ? (

                                                        <button
                                                            className="owner-payment-button"
                                                            onClick={() =>
                                                                openPayment(
                                                                    credit
                                                                )
                                                            }
                                                        >
                                                            Record Payment
                                                        </button>

                                                    ) : (

                                                        <span className="owner-paid-label">
                                                            ✓ Fully Paid
                                                        </span>

                                                    )}

                                                </div>

                                            </td>

                                        </tr>

                                    )
                                )}

                            </tbody>

                        </table>

                    </div>

                )}

                {activePage === "dealer" &&
                    !loading &&
                    dealerTotalRecords > 0 && (

                        <div
                            style={{
                                marginTop: "18px",
                                padding: "14px 0 4px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: "14px",
                                flexWrap: "wrap",
                            }}
                        >

                            <div
                                style={{
                                    color: "#64748b",
                                    fontSize: "13px",
                                    fontWeight: "600",
                                }}
                            >
                                Showing{" "}
                                <strong>
                                    {dealerFirstRecord}
                                </strong>{" "}
                                to{" "}
                                <strong>
                                    {dealerLastRecord}
                                </strong>{" "}
                                of{" "}
                                <strong>
                                    {dealerTotalRecords.toLocaleString(
                                        "en-IN"
                                    )}
                                </strong>{" "}
                                dealer records
                            </div>

                            <div
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "8px",
                                    flexWrap: "wrap",
                                }}
                            >

                                <label
                                    style={{
                                        fontSize: "12px",
                                        color: "#64748b",
                                        fontWeight: "700",
                                    }}
                                >
                                    Per page
                                </label>

                                <select
                                    value={dealerPageSize}
                                    onChange={(e) =>
                                        handleDealerPageSizeChange(
                                            e.target.value
                                        )
                                    }
                                    style={{
                                        padding: "8px 10px",
                                        border:
                                            "1px solid #cbd5e1",
                                        borderRadius: "8px",
                                        background: "white",
                                        color: "#102a43",
                                        fontWeight: "700",
                                        cursor: "pointer",
                                    }}
                                >
                                    <option value="25">
                                        25
                                    </option>

                                    <option value="50">
                                        50
                                    </option>

                                    <option value="100">
                                        100
                                    </option>
                                </select>

                                <button
                                    type="button"
                                    onClick={() =>
                                        goToDealerPage(
                                            dealerCurrentPage - 1
                                        )
                                    }
                                    disabled={
                                        dealerCurrentPage <= 1 ||
                                        loading
                                    }
                                    style={{
                                        border:
                                            "1px solid #cbd5e1",
                                        borderRadius: "8px",
                                        padding: "8px 12px",
                                        background:
                                            dealerCurrentPage <= 1
                                                ? "#f1f5f9"
                                                : "white",
                                        color:
                                            dealerCurrentPage <= 1
                                                ? "#94a3b8"
                                                : "#102a43",
                                        fontWeight: "800",
                                        cursor:
                                            dealerCurrentPage <= 1
                                                ? "not-allowed"
                                                : "pointer",
                                    }}
                                >
                                    ←
                                </button>

                                <span
                                    style={{
                                        minWidth: "100px",
                                        textAlign: "center",
                                        padding: "8px 12px",
                                        borderRadius: "8px",
                                        background: "#eefcf9",
                                        color: "#087f72",
                                        fontWeight: "800",
                                        fontSize: "13px",
                                    }}
                                >
                                    Page{" "}
                                    {dealerCurrentPage}{" "}
                                    of{" "}
                                    {dealerTotalPages}
                                </span>

                                <button
                                    type="button"
                                    onClick={() =>
                                        goToDealerPage(
                                            dealerCurrentPage + 1
                                        )
                                    }
                                    disabled={
                                        dealerCurrentPage >=
                                            dealerTotalPages ||
                                        loading
                                    }
                                    style={{
                                        border:
                                            "1px solid #cbd5e1",
                                        borderRadius: "8px",
                                        padding: "8px 12px",
                                        background:
                                            dealerCurrentPage >=
                                            dealerTotalPages
                                                ? "#f1f5f9"
                                                : "white",
                                        color:
                                            dealerCurrentPage >=
                                            dealerTotalPages
                                                ? "#94a3b8"
                                                : "#102a43",
                                        fontWeight: "800",
                                        cursor:
                                            dealerCurrentPage >=
                                            dealerTotalPages
                                                ? "not-allowed"
                                                : "pointer",
                                    }}
                                >
                                    →
                                </button>

                            </div>

                        </div>
                    )}

            </section>

            {/* =====================================
                VIEW DAILY ENTRY MODAL
            ===================================== */}

            {selectedDailyEntry &&
                dailyEntryMode === "view" && (

                    <div
                        className="payment-modal-overlay"
                        onClick={
                            closeDailyEntryModal
                        }
                    >

                        <div
                            className="payment-modal"
                            style={{
                                maxWidth:
                                    "600px",
                            }}
                            onClick={(e) =>
                                e.stopPropagation()
                            }
                        >

                            <div className="payment-modal-header">

                                <div>

                                    <span>
                                        DAILY ENTRY
                                    </span>

                                    <h2>
                                        Daily Entry Details
                                    </h2>

                                </div>

                                <button
                                    className="payment-close-button"
                                    onClick={
                                        closeDailyEntryModal
                                    }
                                >
                                    ×
                                </button>

                            </div>

                            <div
                                style={{
                                    padding:
                                        "24px 28px",
                                }}
                            >

                                <div
                                    style={{
                                        display:
                                            "grid",
                                        gridTemplateColumns:
                                            "1fr 1fr",
                                        gap:
                                            "14px",
                                        marginBottom:
                                            "22px",
                                    }}
                                >

                                    <div
                                        style={{
                                            padding:
                                                "15px",
                                            borderRadius:
                                                "12px",
                                            background:
                                                "#f8fafc",
                                        }}
                                    >

                                        <span
                                            style={{
                                                display:
                                                    "block",
                                                color:
                                                    "#64748b",
                                                fontSize:
                                                    "11px",
                                                marginBottom:
                                                    "5px",
                                            }}
                                        >
                                            Date
                                        </span>

                                        <strong>
                                            {formatDate(
                                                selectedDailyEntry.date
                                            )}
                                        </strong>

                                    </div>

                                    <div
                                        style={{
                                            padding:
                                                "15px",
                                            borderRadius:
                                                "12px",
                                            background:
                                                "#f8fafc",
                                        }}
                                    >

                                        <span
                                            style={{
                                                display:
                                                    "block",
                                                color:
                                                    "#64748b",
                                                fontSize:
                                                    "11px",
                                                marginBottom:
                                                    "5px",
                                            }}
                                        >
                                            Entered By
                                        </span>

                                        <strong>
                                            {selectedDailyEntry.createdBy?.name ||
                                                "Old Entry"}
                                        </strong>

                                        {selectedDailyEntry.createdBy?.username && (
                                            <div
                                                style={{
                                                    color:
                                                        "#64748b",
                                                    fontSize:
                                                        "11px",
                                                    marginTop:
                                                        "4px",
                                                }}
                                            >
                                                {selectedDailyEntry.createdBy.username}
                                            </div>
                                        )}

                                    </div>

                                    <div
                                        style={{
                                            padding:
                                                "15px",
                                            borderRadius:
                                                "12px",
                                            background:
                                                "#f8fafc",
                                        }}
                                    >

                                        <span
                                            style={{
                                                display:
                                                    "block",
                                                color:
                                                    "#64748b",
                                                fontSize:
                                                    "11px",
                                                marginBottom:
                                                    "5px",
                                            }}
                                        >
                                            Clients
                                        </span>

                                        <strong>
                                            {
                                                selectedDailyEntry.totalClients
                                            }
                                        </strong>

                                    </div>

                                    <div
                                        style={{
                                            padding:
                                                "15px",
                                            borderRadius:
                                                "12px",
                                            background:
                                                "#f0fdf4",
                                        }}
                                    >

                                        <span
                                            style={{
                                                display:
                                                    "block",
                                                color:
                                                    "#64748b",
                                                fontSize:
                                                    "11px",
                                                marginBottom:
                                                    "5px",
                                            }}
                                        >
                                            Income
                                        </span>

                                        <strong
                                            style={{
                                                color:
                                                    "#15803d",
                                            }}
                                        >
                                            {formatCurrency(
                                                selectedDailyEntry.totalIncome
                                            )}
                                        </strong>

                                    </div>

                                    <div
                                        style={{
                                            padding:
                                                "15px",
                                            borderRadius:
                                                "12px",
                                            background:
                                                "#fff7ed",
                                        }}
                                    >

                                        <span
                                            style={{
                                                display:
                                                    "block",
                                                color:
                                                    "#64748b",
                                                fontSize:
                                                    "11px",
                                                marginBottom:
                                                    "5px",
                                            }}
                                        >
                                            Total Expense
                                        </span>

                                        <strong
                                            style={{
                                                color:
                                                    "#c2410c",
                                            }}
                                        >
                                            {formatCurrency(
                                                selectedDailyEntry.totalExpense
                                            )}
                                        </strong>

                                    </div>

                                </div>

                                <h3
                                    style={{
                                        color:
                                            "#102a43",
                                        marginBottom:
                                            "12px",
                                    }}
                                >
                                    Individual Expenses
                                </h3>

                                {Array.isArray(
                                    selectedDailyEntry.expenses
                                ) &&
                                selectedDailyEntry
                                    .expenses
                                    .length > 0 ? (

                                    <div>

                                        {selectedDailyEntry.expenses.map(
                                            (
                                                expense,
                                                index
                                            ) => (

                                                <div
                                                    key={
                                                        expense._id ||
                                                        index
                                                    }
                                                    style={{
                                                        display:
                                                            "flex",
                                                        justifyContent:
                                                            "space-between",
                                                        padding:
                                                            "13px 14px",
                                                        marginBottom:
                                                            "8px",
                                                        border:
                                                            "1px solid #e2e8f0",
                                                        borderRadius:
                                                            "10px",
                                                    }}
                                                >

                                                    <span>
                                                        {
                                                            expense.name
                                                        }
                                                    </span>

                                                    <strong>
                                                        {formatCurrency(
                                                            expense.amount
                                                        )}
                                                    </strong>

                                                </div>

                                            )
                                        )}

                                        <div
                                            style={{
                                                display:
                                                    "flex",
                                                justifyContent:
                                                    "space-between",
                                                padding:
                                                    "15px",
                                                marginTop:
                                                    "12px",
                                                borderRadius:
                                                    "10px",
                                                background:
                                                    "#f8fafc",
                                                fontWeight:
                                                    "800",
                                            }}
                                        >

                                            <span>
                                                Total Expense
                                            </span>

                                            <strong>
                                                {formatCurrency(
                                                    selectedDailyEntry.totalExpense
                                                )}
                                            </strong>

                                        </div>

                                    </div>

                                ) : (

                                    <div
                                        style={{
                                            padding:
                                                "18px",
                                            borderRadius:
                                                "10px",
                                            background:
                                                "#f8fafc",
                                            color:
                                                "#64748b",
                                        }}
                                    >
                                        No individual
                                        expenses recorded.
                                    </div>

                                )}

                                <div
                                    style={{
                                        marginTop:
                                            "18px",
                                        padding:
                                            "18px",
                                        borderRadius:
                                            "12px",
                                        background:
                                            "#eefcf9",
                                        display:
                                            "flex",
                                        justifyContent:
                                            "space-between",
                                    }}
                                >

                                    <strong>
                                        Profit
                                    </strong>

                                    <strong
                                        style={{
                                            color:
                                                "#087f72",
                                        }}
                                    >
                                        {formatCurrency(
                                            Number(
                                                selectedDailyEntry.totalIncome ||
                                                0
                                            ) -
                                            Number(
                                                selectedDailyEntry.totalExpense ||
                                                0
                                            )
                                        )}
                                    </strong>

                                </div>

                                {selectedDailyEntry.notes && (

                                    <div
                                        style={{
                                            marginTop:
                                                "18px",
                                        }}
                                    >

                                        <strong>
                                            Notes
                                        </strong>

                                        <p
                                            style={{
                                                color:
                                                    "#64748b",
                                                lineHeight:
                                                    "1.6",
                                            }}
                                        >
                                            {
                                                selectedDailyEntry.notes
                                            }
                                        </p>

                                    </div>

                                )}

                                <div
                                    style={{
                                        display:
                                            "flex",
                                        justifyContent:
                                            "flex-end",
                                        gap:
                                            "10px",
                                        marginTop:
                                            "24px",
                                    }}
                                >

                                    <button
                                        className="payment-cancel-button"
                                        onClick={
                                            closeDailyEntryModal
                                        }
                                    >
                                        Close
                                    </button>

                                    <button
                                        className="payment-save-button"
                                        onClick={() =>
                                            handleEditDailyEntry(
                                                selectedDailyEntry
                                            )
                                        }
                                    >
                                        ✏️ Edit
                                    </button>

                                </div>

                            </div>

                        </div>

                    </div>

                )}

            {/* =====================================
                EDIT DAILY ENTRY MODAL
            ===================================== */}

            {selectedDailyEntry &&
                dailyEntryMode === "edit" && (

                    <div
                        className="payment-modal-overlay"
                        onClick={
                            closeDailyEntryModal
                        }
                    >

                        <div
                            className="payment-modal"
                            style={{
                                maxWidth:
                                    "650px",
                            }}
                            onClick={(e) =>
                                e.stopPropagation()
                            }
                        >

                            <div className="payment-modal-header">

                                <div>

                                    <span>
                                        OWNER ACTION
                                    </span>

                                    <h2>
                                        Edit Daily Entry
                                    </h2>

                                </div>

                                <button
                                    className="payment-close-button"
                                    onClick={
                                        closeDailyEntryModal
                                    }
                                >
                                    ×
                                </button>

                            </div>

                            <div
                                className="payment-form"
                            >

                                <div className="payment-field">

                                    <label>
                                        Date
                                    </label>

                                    <input
                                        type="date"
                                        value={
                                            editDailyDate
                                        }
                                        onChange={(e) =>
                                            setEditDailyDate(
                                                e.target.value
                                            )
                                        }
                                    />

                                </div>

                                <div className="payment-field">

                                    <label>
                                        Total Clients
                                    </label>

                                    <input
                                        type="number"
                                        min="0"
                                        value={
                                            editDailyClients
                                        }
                                        onChange={(e) =>
                                            setEditDailyClients(
                                                e.target.value
                                            )
                                        }
                                    />

                                </div>

                                <div className="payment-field">

                                    <label>
                                        Total Income
                                    </label>

                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={
                                            editDailyIncome
                                        }
                                        onChange={(e) =>
                                            setEditDailyIncome(
                                                e.target.value
                                            )
                                        }
                                    />

                                </div>

                                <div
                                    style={{
                                        display:
                                            "flex",
                                        justifyContent:
                                            "space-between",
                                        alignItems:
                                            "center",
                                        marginBottom:
                                            "12px",
                                    }}
                                >

                                    <label
                                        style={{
                                            color:
                                                "#183b56",
                                            fontSize:
                                                "13px",
                                            fontWeight:
                                                "700",
                                        }}
                                    >
                                        Expenses
                                    </label>

                                    <button
                                        type="button"
                                        onClick={
                                            addEditExpense
                                        }
                                        style={{
                                            border:
                                                "none",
                                            borderRadius:
                                                "8px",
                                            padding:
                                                "8px 12px",
                                            background:
                                                "#0f9d8c",
                                            color:
                                                "white",
                                            fontSize:
                                                "12px",
                                            fontWeight:
                                                "700",
                                            cursor:
                                                "pointer",
                                        }}
                                    >
                                        + Add Expense
                                    </button>

                                </div>

                                {editDailyExpenses.length ===
                                0 ? (

                                    <div
                                        style={{
                                            padding:
                                                "15px",
                                            marginBottom:
                                                "15px",
                                            background:
                                                "#f8fafc",
                                            borderRadius:
                                                "10px",
                                            color:
                                                "#64748b",
                                            fontSize:
                                                "13px",
                                        }}
                                    >
                                        No expenses.
                                        Click "Add
                                        Expense" to
                                        add one.
                                    </div>

                                ) : (

                                    editDailyExpenses.map(
                                        (
                                            expense,
                                            index
                                        ) => (

                                            <div
                                                key={
                                                    index
                                                }
                                                style={{
                                                    display:
                                                        "grid",
                                                    gridTemplateColumns:
                                                        "1fr 150px 45px",
                                                    gap:
                                                        "8px",
                                                    marginBottom:
                                                        "10px",
                                                }}
                                            >

                                                <input
                                                    type="text"
                                                    placeholder="Expense name"
                                                    value={
                                                        expense.name
                                                    }
                                                    onChange={(
                                                        e
                                                    ) =>
                                                        updateEditExpenseName(
                                                            index,
                                                            e.target.value
                                                        )
                                                    }
                                                />

                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    placeholder="Amount"
                                                    value={
                                                        expense.amount
                                                    }
                                                    onChange={(
                                                        e
                                                    ) =>
                                                        updateEditExpenseAmount(
                                                            index,
                                                            e.target.value
                                                        )
                                                    }
                                                />

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        removeEditExpense(
                                                            index
                                                        )
                                                    }
                                                    style={{
                                                        border:
                                                            "none",
                                                        borderRadius:
                                                            "8px",
                                                        background:
                                                            "#fee2e2",
                                                        color:
                                                            "#dc2626",
                                                        fontSize:
                                                            "18px",
                                                        cursor:
                                                            "pointer",
                                                    }}
                                                >
                                                    ×
                                                </button>

                                            </div>

                                        )
                                    )

                                )}

                                <div
                                    style={{
                                        margin:
                                            "15px 0",
                                        padding:
                                            "14px",
                                        background:
                                            "#f8fafc",
                                        borderRadius:
                                            "10px",
                                        display:
                                            "flex",
                                        justifyContent:
                                            "space-between",
                                    }}
                                >

                                    <strong>
                                        New Total Expense
                                    </strong>

                                    <strong
                                        style={{
                                            color:
                                                "#d97706",
                                        }}
                                    >
                                        {formatCurrency(
                                            editDailyExpenses.reduce(
                                                (
                                                    total,
                                                    expense
                                                ) =>
                                                    total +
                                                    Number(
                                                        expense.amount ||
                                                        0
                                                    ),
                                                0
                                            )
                                        )}
                                    </strong>

                                </div>

                                <div className="payment-field">

                                    <label>
                                        Notes
                                    </label>

                                    <textarea
                                        rows="3"
                                        value={
                                            editDailyNotes
                                        }
                                        onChange={(e) =>
                                            setEditDailyNotes(
                                                e.target.value
                                            )
                                        }
                                    />

                                </div>

                                <div className="payment-actions">

                                    <button
                                        type="button"
                                        className="payment-cancel-button"
                                        onClick={
                                            closeDailyEntryModal
                                        }
                                        disabled={
                                            dailyActionLoading
                                        }
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="button"
                                        className="payment-save-button"
                                        onClick={
                                            handleSaveDailyEntryEdit
                                        }
                                        disabled={
                                            dailyActionLoading
                                        }
                                    >
                                        {dailyActionLoading
                                            ? "Saving..."
                                            : "Save Changes"}
                                    </button>

                                </div>

                            </div>

                        </div>

                    </div>

                )}

            {/* =====================================
                CREATE / EDIT STAFF MODAL
            ===================================== */}

            {staffModalOpen && (
                <div
                    className="payment-modal-overlay"
                    onClick={closeStaffModal}
                >

                    <div
                        className="payment-modal"
                        style={{
                            maxWidth: "520px",
                        }}
                        onClick={(e) =>
                            e.stopPropagation()
                        }
                    >

                        <div className="payment-modal-header">

                            <div>
                                <span>
                                    OWNER CONTROL
                                </span>

                                <h2>
                                    {staffModalMode === "edit"
                                        ? "Edit Staff"
                                        : "Create Staff"}
                                </h2>
                            </div>

                            <button
                                className="payment-close-button"
                                onClick={closeStaffModal}
                            >
                                ×
                            </button>

                        </div>

                        <form
                            className="payment-form"
                            onSubmit={handleSaveStaff}
                        >

                            <div className="payment-field">
                                <label>
                                    Staff Name
                                </label>

                                <input
                                    type="text"
                                    value={staffName}
                                    onChange={(e) =>
                                        setStaffName(
                                            e.target.value
                                        )
                                    }
                                    placeholder="Enter staff name"
                                    required
                                />
                            </div>

                            <div className="payment-field">
                                <label>
                                    Username
                                </label>

                                <input
                                    type="text"
                                    value={staffUsername}
                                    onChange={(e) =>
                                        setStaffUsername(
                                            e.target.value
                                        )
                                    }
                                    placeholder="Enter login username"
                                    required
                                />
                            </div>

                            {staffModalMode === "create" && (
                                <div className="payment-field">
                                    <label>
                                        Password
                                    </label>

                                    <input
                                        type="password"
                                        value={staffPassword}
                                        onChange={(e) =>
                                            setStaffPassword(
                                                e.target.value
                                            )
                                        }
                                        placeholder="Minimum 6 characters"
                                        minLength="6"
                                        required
                                    />
                                </div>
                            )}

                          <div className="payment-field">

    <label>
        Assigned Branch
    </label>

    <input
        type="text"
        value={staffBranch}
        onChange={(e) =>
            setStaffBranch(e.target.value)
        }
        placeholder="Enter branch name (e.g. Trichy)"
        required
    />

    <small
        style={{
            display: "block",
            marginTop: "6px",
            color: "#64748b",
        }}
    >
        Enter the branch name for this staff member.
    </small>

</div>
                            <div className="payment-actions">

                                <button
                                    type="button"
                                    className="payment-cancel-button"
                                    onClick={closeStaffModal}
                                    disabled={staffSaving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="payment-save-button"
                                    disabled={staffSaving}
                                >
                                    {staffSaving
                                        ? "Saving..."
                                        : staffModalMode === "edit"
                                            ? "Save Changes"
                                            : "Create Staff"}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>
            )}

            {/* =====================================
                CHANGE STAFF PASSWORD MODAL
            ===================================== */}

            {passwordStaff && (
                <div
                    className="payment-modal-overlay"
                    onClick={closePasswordModal}
                >

                    <div
                        className="payment-modal"
                        style={{
                            maxWidth: "480px",
                        }}
                        onClick={(e) =>
                            e.stopPropagation()
                        }
                    >

                        <div className="payment-modal-header">

                            <div>
                                <span>
                                    STAFF ACCOUNT
                                </span>

                                <h2>
                                    Change Password
                                </h2>
                            </div>

                            <button
                                className="payment-close-button"
                                onClick={closePasswordModal}
                            >
                                ×
                            </button>

                        </div>

                        <form
                            className="payment-form"
                            onSubmit={
                                handleChangeStaffPassword
                            }
                        >

                            <div
                                style={{
                                    padding: "14px",
                                    borderRadius: "10px",
                                    background: "#f8fafc",
                                    marginBottom: "15px",
                                }}
                            >
                                Changing password for{" "}
                                <strong>
                                    {passwordStaff.name}
                                </strong>
                            </div>

                            <div className="payment-field">
                                <label>
                                    New Password
                                </label>

                                <input
                                    type="password"
                                    value={
                                        newStaffPassword
                                    }
                                    onChange={(e) =>
                                        setNewStaffPassword(
                                            e.target.value
                                        )
                                    }
                                    placeholder="Minimum 6 characters"
                                    minLength="6"
                                    required
                                />
                            </div>

                            <div className="payment-actions">

                                <button
                                    type="button"
                                    className="payment-cancel-button"
                                    onClick={
                                        closePasswordModal
                                    }
                                    disabled={
                                        passwordSaving
                                    }
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="payment-save-button"
                                    disabled={
                                        passwordSaving
                                    }
                                >
                                    {passwordSaving
                                        ? "Saving..."
                                        : "Change Password"}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>
            )}

            {/* =====================================
                RECORD DEALER PAYMENT MODAL
            ===================================== */}

            {selectedCredit && (

                <div
                    className="payment-modal-overlay"
                    onClick={
                        closePayment
                    }
                >

                    <div
                        className="payment-modal"
                        onClick={(e) =>
                            e.stopPropagation()
                        }
                    >

                        <div className="payment-modal-header">

                            <div>

                                <span>
                                    DEALER PAYMENT
                                </span>

                                <h2>
                                    Record Payment
                                </h2>

                            </div>

                            <button
                                className="payment-close-button"
                                onClick={
                                    closePayment
                                }
                            >
                                ×
                            </button>

                        </div>

                        <div
                            className="payment-dealer-info"
                        >

                            <div>

                                <span>
                                    Dealer
                                </span>

                                <strong>
                                    {
                                        selectedCredit.dealerName
                                    }
                                </strong>

                            </div>

                            <div>

                                <span>
                                    Outstanding
                                </span>

                                <strong className="payment-outstanding">
                                    {formatCurrency(
                                        selectedCredit.outstandingAmount
                                    )}
                                </strong>

                            </div>

                        </div>

                        <form
                            className="payment-form"
                            onSubmit={
                                handlePayment
                            }
                        >

                            <div className="payment-field">

                                <label>
                                    Payment Amount
                                </label>

                                <input
                                    type="number"
                                    min="1"
                                    max={
                                        selectedCredit.outstandingAmount
                                    }
                                    step="0.01"
                                    placeholder="Enter payment amount"
                                    value={
                                        paymentAmount
                                    }
                                    onChange={(e) =>
                                        setPaymentAmount(
                                            e.target.value
                                        )
                                    }
                                    required
                                />

                            </div>

                            <div className="payment-field">

                                <label>
                                    Payment Date
                                </label>

                                <input
                                    type="date"
                                    value={
                                        paymentDate
                                    }
                                    onChange={(e) =>
                                        setPaymentDate(
                                            e.target.value
                                        )
                                    }
                                    required
                                />

                            </div>

                            <div className="payment-field">

                                <label>
                                    Notes
                                </label>

                                <textarea
                                    rows="3"
                                    placeholder="Example: Cash payment..."
                                    value={
                                        paymentNotes
                                    }
                                    onChange={(e) =>
                                        setPaymentNotes(
                                            e.target.value
                                        )
                                    }
                                />

                            </div>

                            <div className="payment-actions">

                                <button
                                    type="button"
                                    className="payment-cancel-button"
                                    onClick={
                                        closePayment
                                    }
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="payment-save-button"
                                    disabled={
                                        paymentLoading
                                    }
                                >
                                    {paymentLoading
                                        ? "Saving..."
                                        : "Save Payment"}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

            {/* =====================================
                PAYMENT HISTORY MODAL
            ===================================== */}

            {historyCredit && (

                <div
                    className="payment-modal-overlay"
                    onClick={
                        closeHistory
                    }
                >

                    <div
                        className="payment-history-modal"
                        onClick={(e) =>
                            e.stopPropagation()
                        }
                    >

                        <div className="payment-modal-header">

                            <div>

                                <span>
                                    PAYMENT HISTORY
                                </span>

                                <h2>
                                    {
                                        historyCredit.dealerName
                                    }
                                </h2>

                            </div>

                            <button
                                className="payment-close-button"
                                onClick={
                                    closeHistory
                                }
                            >
                                ×
                            </button>

                        </div>

                        <div
                            className="payment-history-summary"
                        >

                            <div>

                                <span>
                                    Total Credit
                                </span>

                                <strong>
                                    {formatCurrency(
                                        historyCredit.creditAmount
                                    )}
                                </strong>

                            </div>

                            <div>

                                <span>
                                    Total Paid
                                </span>

                                <strong className="history-paid">
                                    {formatCurrency(
                                        historyCredit.paidAmount
                                    )}
                                </strong>

                            </div>

                            <div>

                                <span>
                                    Outstanding
                                </span>

                                <strong className="history-outstanding">
                                    {formatCurrency(
                                        historyCredit.outstandingAmount
                                    )}
                                </strong>

                            </div>

                        </div>

                        <div
                            className="payment-history-content"
                        >

                            <h3>
                                Recorded Payments
                            </h3>

                            {historyCredit.payments &&
                            historyCredit.payments.length >
                                0 ? (

                                historyCredit.payments
                                    .slice()
                                    .reverse()
                                    .map(
                                        (
                                            payment,
                                            index
                                        ) => (

                                            <div
                                                className="owner-payment-history-row"
                                                key={
                                                    payment._id ||
                                                    index
                                                }
                                            >

                                                <div className="owner-payment-number">
                                                    {index + 1}
                                                </div>

                                                <div className="owner-payment-details">

                                                    <strong>
                                                        {formatCurrency(
                                                            payment.amount
                                                        )}
                                                    </strong>

                                                    <span>
                                                        Date:{" "}
                                                        {formatDate(
                                                            payment.paymentDate
                                                        )}

                                                        {payment.notes
                                                            ? ` • ${payment.notes}`
                                                            : ""}
                                                    </span>

                                                </div>

                                            </div>

                                        )
                                    )

                            ) : (

                                <div
                                    className="owner-no-payment-history"
                                >

                                    <div>
                                        ₹
                                    </div>

                                    <strong>
                                        No payment history
                                    </strong>

                                    <p>
                                        No individual
                                        payment records
                                        are available
                                        for this dealer.
                                    </p>

                                </div>

                            )}

                        </div>

                    </div>

                </div>

            )}

                    </div>
</main>
    );
}

export default OwnerDashboard;