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
// AUTOMATIC 4-MONTH CLEANUP
// ========================================

const cleanupOldData =
    async () => {

        try {

            // ========================================
            // CURRENT DATE
            // ========================================

            const cutoffDate =
                new Date();

            // ========================================
            // EXACTLY 4 CALENDAR MONTHS AGO
            // ========================================

            cutoffDate.setMonth(
                cutoffDate.getMonth() - 4
            );

            console.log(
                "========================================"
            );

            console.log(
                "Automatic cleanup check started"
            );

            console.log(
                "Cutoff date:",
                cutoffDate.toISOString()
            );

            // ========================================
            // DELETE OLD DAILY ENTRIES
            // ========================================

            const dailyResult =
                await DailyEntry.deleteMany({

                    date: {
                        $lt:
                            cutoffDate,
                    },

                });

            // ========================================
            // DELETE OLD DEALER CREDITS
            // ========================================

            const creditResult =
                await DealerCredit.deleteMany({

                    creditDate: {
                        $lt:
                            cutoffDate,
                    },

                });

            // ========================================
            // SHOW RESULT
            // ========================================

            console.log(
                "Old Daily Entries deleted:",
                dailyResult.deletedCount
            );

            console.log(
                "Old Dealer Credits deleted:",
                creditResult.deletedCount
            );

            if (
                dailyResult.deletedCount === 0 &&
                creditResult.deletedCount === 0
            ) {

                console.log(
                    "No data older than 4 months. Nothing deleted."
                );

            } else {

                console.log(
                    "Old data cleanup completed successfully."
                );

            }

            console.log(
                "========================================"
            );

        } catch (error) {

            console.error(
                "Automatic cleanup error:",
                error
            );

        }
    };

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

            // ========================================
            // RUN CLEANUP ON SERVER START
            // ========================================

            await cleanupOldData();

            // ========================================
            // RUN CLEANUP EVERY 24 HOURS
            // ========================================

            setInterval(
                cleanupOldData,
                24 * 60 * 60 * 1000
            );

            console.log(
                "Automatic 4-month cleanup enabled."
            );

            console.log(
                "Cleanup will run every 24 hours."
            );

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