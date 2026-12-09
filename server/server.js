const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dns = require("dns");

require("dotenv").config();

// ========================================
// MODELS
// ========================================

const DailyEntry =
    require("./models/DailyEntry");

const DealerCredit =
    require("./models/DealerCredit");

const CleanupLog =
    require("./models/CleanupLog");

const { protect, ownerOnly } =
    require("./middleware/authMiddleware");

// ========================================
// DNS
// ========================================

dns.setServers([
    "8.8.8.8",
    "1.1.1.1",
]);

// ========================================
// ROUTES
// ========================================

const dailyEntryRoutes =
    require("./routes/dailyEntryRoutes");

const authRoutes =
    require("./routes/authRoutes");

const staffRoutes =
    require("./routes/staffRoutes");

const dealerCreditRoutes =
    require("./routes/dealerCreditRoutes");

const branchRoutes =
    require("./routes/branchRoutes");

// ========================================
// APP
// ========================================

const app = express();

// ========================================
// MIDDLEWARE
// ========================================

// ----------------------------------------
// CORS
// ----------------------------------------

const allowedOrigins = [
    "http://localhost:5173",
    "http://localhost:5174",
    "https://mufarish.com",
    "https://www.mufarish.com",
];
app.use(
    cors({
        origin: function (origin, callback) {

            // Allow requests without an origin
            // such as Postman or server-to-server requests
            if (!origin) {
                return callback(null, true);
            }

            if (allowedOrigins.includes(origin)) {
                return callback(null, true);
            }

            return callback(
                new Error("Not allowed by CORS")
            );
        },
    })
);

// ----------------------------------------
// JSON
// ----------------------------------------

app.use(
    express.json()
);

// ========================================
// API ROUTES
// ========================================

// ----------------------------------------
// Authentication
// ----------------------------------------

app.use(
    "/api/auth",
    authRoutes
);

// ----------------------------------------
// Daily Entry
// ----------------------------------------

app.use(
    "/api/daily-entry",
    dailyEntryRoutes
);

// ----------------------------------------
// Staff Management
// ----------------------------------------

app.use(
    "/api/staff",
    staffRoutes
);

// ----------------------------------------
// Dealer Credit
// ----------------------------------------

app.use(
    "/api/dealer-credit",
    dealerCreditRoutes
);

// ----------------------------------------
// Branch Management
// ----------------------------------------

app.use(
    "/api/branches",
    branchRoutes
);

// ========================================
// ROOT ROUTE
// ========================================

app.get(
    "/",
    (req, res) => {

        res.status(200).json({

            message:
                "Healthcare Business System API is running",

        });

    }
);

// ========================================
// HEALTH CHECK
// ========================================

app.get(
    "/health",
    (req, res) => {

        res.status(200).json({

            status: "ok",

            message:
                "Healthcare Business System is healthy",

            database:
                mongoose.connection.readyState === 1
                    ? "connected"
                    : "disconnected",

        });
    }
);

// ========================================
// MONTHLY DATA CLEANUP (ASIA/KOLKATA)
// ========================================

const TIME_ZONE = "Asia/Kolkata";

const getIndiaDateParts = (date = new Date()) => {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(date);

    const values = Object.fromEntries(
        parts.map((part) => [part.type, part.value])
    );

    return {
        year: Number(values.year),
        month: Number(values.month),
        day: Number(values.day),
    };
};

const getMonthInfo = (now = new Date()) => {
    const { year, month, day } = getIndiaDateParts(now);
    const currentMonthStart = new Date(Date.UTC(year, month - 1, 1));
    const targetMonthDate = new Date(Date.UTC(year, month - 5, 1));
    const nextMonthDate = new Date(Date.UTC(year, month - 4, 1));

    // India is UTC+05:30. MongoDB stores Date values in UTC.
    const toIndiaMidnightUtc = (date) =>
        new Date(date.getTime() - (5 * 60 + 30) * 60 * 1000);

    const targetYear = targetMonthDate.getUTCFullYear();
    const targetMonth = targetMonthDate.getUTCMonth() + 1;
    const monthKey = `${targetYear}-${String(targetMonth).padStart(2, "0")}`;
    const monthLabel = new Intl.DateTimeFormat("en-IN", {
        month: "long",
        year: "numeric",
        timeZone: TIME_ZONE,
    }).format(new Date(Date.UTC(targetYear, targetMonth - 1, 15)));

    return {
        currentYear: year,
        currentMonth: month,
        currentDay: day,
        targetMonth: monthKey,
        targetMonthLabel: monthLabel,
        start: toIndiaMidnightUtc(targetMonthDate),
        end: toIndiaMidnightUtc(nextMonthDate),
        scheduledDate: `${year}-${String(month).padStart(2, "0")}-01`,
        daysUntilCleanup: Math.ceil(
            (toIndiaMidnightUtc(currentMonthStart).getTime() -
                toIndiaMidnightUtc(new Date(Date.UTC(year, month - 1, day))).getTime()) /
                (24 * 60 * 60 * 1000)
        ),
    };
};

const cleanupOldData = async () => {
    const info = getMonthInfo();
    const cycleKey = `${info.currentYear}-${String(info.currentMonth).padStart(2, "0")}`;

    try {
        const existing = await CleanupLog.findOne({ cycleKey }).lean();
        if (existing?.status === "completed") {
            return existing;
        }

        // Cleanup is due from the first day of the month. If the server was
        // offline on day 1, the first successful startup/check catches up.
        if (info.currentDay < 1) return null;

        console.log("Monthly cleanup started", {
            cycleKey,
            targetMonth: info.targetMonth,
            rangeStart: info.start.toISOString(),
            rangeEnd: info.end.toISOString(),
        });

        // Daily entries are deleted independently from dealer credits.
        const dailyResult = await DailyEntry.deleteMany({
            date: { $gte: info.start, $lt: info.end },
        });

        // Only fully paid credits are eligible. creditDate determines month;
        // embedded payment history is removed with its parent credit document.
        const creditResult = await DealerCredit.deleteMany({
            creditDate: { $gte: info.start, $lt: info.end },
            status: "Paid",
            outstandingAmount: { $lte: 0 },
            $expr: { $gte: ["$paidAmount", "$creditAmount"] },
        });

        const log = await CleanupLog.findOneAndUpdate(
            { cycleKey },
            {
                $set: {
                    cycleKey,
                    targetMonth: info.targetMonth,
                    targetMonthLabel: info.targetMonthLabel,
                    status: "completed",
                    dailyEntriesDeleted: dailyResult.deletedCount || 0,
                    fullyPaidDealerCreditsDeleted: creditResult.deletedCount || 0,
                    completedAt: new Date(),
                },
            },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        console.log("Monthly cleanup completed", {
            targetMonth: info.targetMonth,
            dailyEntriesDeleted: log.dailyEntriesDeleted,
            fullyPaidDealerCreditsDeleted: log.fullyPaidDealerCreditsDeleted,
        });
        return log;
    } catch (error) {
        console.error("Monthly cleanup failed:", error);
        throw error;
    }
};

// Owner-only read endpoint. Opening the dashboard never triggers deletion.
app.get("/api/cleanup/status", protect, ownerOnly, async (req, res) => {
    try {
        const info = getMonthInfo();
        const lastDayOfMonth = new Date(
            Date.UTC(info.currentYear, info.currentMonth, 0)
        ).getUTCDate();
        const reminderWindow = info.currentDay >= lastDayOfMonth - 1;

        // The reminder is for the next month's scheduled cleanup, shown
        // only during the final two calendar days before the 1st.
        const reminderInfo = reminderWindow
            ? getMonthInfo(new Date(Date.UTC(info.currentYear, info.currentMonth, 1)))
            : info;
        const reminderCycleKey = `${reminderInfo.currentYear}-${String(reminderInfo.currentMonth).padStart(2, "0")}`;
        const reminderCycleRun = await CleanupLog.findOne({
            cycleKey: reminderCycleKey,
        }).lean();
        const latestRun = await CleanupLog.findOne({ status: "completed" })
            .sort({ completedAt: -1 })
            .lean();

        res.json({
            reminderDue: reminderWindow && !reminderCycleRun,
            targetMonth: reminderInfo.targetMonth,
            targetMonthLabel: reminderInfo.targetMonthLabel,
            scheduledDate: reminderInfo.scheduledDate,
            latestRun,
        });
    } catch (error) {
        console.error("Cleanup status error:", error);
        res.status(500).json({ message: "Unable to load cleanup status." });
    }
});

// ========================================
// ERROR HANDLER
// ========================================

app.use(
    (
        err,
        req,
        res,
        _next
    ) => {

        console.error(
            "Server Error:",
            err
        );

        res.status(500).json({

            message:
                "Internal server error",

        });

    }
);

// ========================================
// MONGODB CONNECTION
// ========================================

const PORT =
    process.env.PORT || 5000;

const MONGODB_URI =
    process.env.MONGODB_URI;

// ========================================
// CHECK MONGODB URI
// ========================================

if (!MONGODB_URI) {

    console.error(
        "MONGODB_URI is not defined in .env"
    );

    process.exit(1);

}

// ========================================
// CONNECT TO MONGODB
// ========================================

mongoose

    .connect(
        MONGODB_URI
    )

    .then(
        async () => {

            console.log(
                "MongoDB connected successfully"
            );

            // Check once on startup, then hourly. The cycle log prevents
            // a second cleanup in the same calendar month.
            await cleanupOldData();
            setInterval(cleanupOldData, 60 * 60 * 1000);

            console.log("Monthly cleanup scheduler enabled (Asia/Kolkata).");

            // ========================================
            // START SERVER
            // ========================================

 app.listen(
    PORT,
    "0.0.0.0",
    () => {
        console.log(
            `Server running on 0.0.0.0:${PORT}`
        );
    }
);

        }
    )

    .catch(
        (error) => {

            console.error(
                "MongoDB connection failed:",
                error
            );

            process.exit(1);

        }
    );