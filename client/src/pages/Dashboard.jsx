import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    Area,
    CartesianGrid,
    ComposedChart,
    Legend,
    Line,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

import "./Dashboard.css";


// ========================================
// API
// ========================================

const API_URL =
    `${import.meta.env.VITE_API_URL}/api/daily-entry`;

const DEALER_CREDIT_API_URL =
    `${import.meta.env.VITE_API_URL}/api/dealer-credit`;

// ========================================
// HELPERS
// ========================================

const currency = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN")}`;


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


const formatDealerDate = (value) => {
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


const isSameDay = (a, b) =>
    new Date(a).toDateString() ===
    new Date(b).toDateString();


// ========================================
// ICONS
// ========================================

function IconIncome(props) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            {...props}
        >
            <path
                d="M4 17l5-5 4 4 7-8"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            />

            <path
                d="M14 8h6v6"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}


function IconExpense(props) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            {...props}
        >
            <path
                d="M4 7l5 5 4-4 7 8"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            />

            <path
                d="M14 16h6v-6"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}


function IconProfit(props) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            {...props}
        >
            <path
                d="M12 21s-7-4.35-9.5-9A5.5 5.5 0 0112 6.5 5.5 5.5 0 0121.5 12c-2.5 4.65-9.5 9-9.5 9z"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinejoin="round"
            />

            <path
                d="M8.5 12h2l1.3 3 2-6 1.2 3H17"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}


function IconClients(props) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            {...props}
        >
            <circle
                cx="9"
                cy="8.5"
                r="3"
                stroke="currentColor"
                strokeWidth="1.7"
            />

            <path
                d="M3.5 19c.7-3.2 3-5 5.5-5s4.8 1.8 5.5 5"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
            />

            <circle
                cx="17"
                cy="9"
                r="2.4"
                stroke="currentColor"
                strokeWidth="1.6"
            />

            <path
                d="M15.5 19c.4-2.3 1.6-3.8 3.5-4.3"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
            />
        </svg>
    );
}


function IconEntries(props) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            {...props}
        >
            <rect
                x="4.5"
                y="3.5"
                width="15"
                height="17"
                rx="2.5"
                stroke="currentColor"
                strokeWidth="1.7"
            />

            <path
                d="M8 9h8M8 12.5h8M8 16h5"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
            />
        </svg>
    );
}


function IconBell(props) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            {...props}
        >
            <path
                d="M6 10.5a6 6 0 0112 0c0 4 1.5 5.5 1.5 5.5H4.5S6 14.5 6 10.5z"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinejoin="round"
            />

            <path
                d="M10 19a2 2 0 004 0"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
            />
        </svg>
    );
}


// ========================================
// DASHBOARD
// ========================================

export default function Dashboard() {

    const navigate = useNavigate();


    // ========================================
    // DAILY ENTRIES
    // ========================================

    const [entries, setEntries] =
        useState([]);

    const [status, setStatus] =
        useState("loading");


    // ========================================
    // DEALER CREDITS
    // ========================================

    const [dealerCredits, setDealerCredits] =
        useState([]);

    const [dealerStatus, setDealerStatus] =
        useState("loading");

    const [dealerError, setDealerError] =
        useState("");


    // ========================================
    // FETCH DAILY ENTRIES
    // ========================================

    useEffect(() => {

        let ignore = false;


        async function loadEntries() {

            try {

                setStatus("loading");


                const response =
                    await fetch(API_URL);


                if (!response.ok) {

                    throw new Error(
                        "Failed to fetch daily entries"
                    );

                }


                const result =
                    await response.json();


                if (ignore) return;


                let records = [];


                if (Array.isArray(result)) {

                    records = result;

                } else if (
                    Array.isArray(result.data)
                ) {

                    records = result.data;

                } else if (
                    Array.isArray(result.entries)
                ) {

                    records = result.entries;

                }


                setEntries(records);

                setStatus("ready");


            } catch (error) {

                console.error(
                    "Dashboard fetch error:",
                    error
                );


                if (!ignore) {

                    setEntries([]);

                    setStatus("error");

                }

            }

        }


        loadEntries();


        return () => {
            ignore = true;
        };

    }, []);


    // ========================================
    // FETCH DEALER CREDITS
    // ========================================

    useEffect(() => {

        let ignore = false;


        async function loadDealerCredits() {

            try {

                setDealerStatus("loading");

                setDealerError("");


                const token =
                    localStorage.getItem(
                        "token"
                    );


                if (!token) {

                    throw new Error(
                        "Login session not found. Please login again."
                    );

                }


                const response =
                    await fetch(
                        DEALER_CREDIT_API_URL,
                        {
                            method: "GET",

                            headers: {
                                Authorization:
                                    `Bearer ${token}`,

                                "Content-Type":
                                    "application/json",
                            },
                        }
                    );


                const result =
                    await response.json();


                console.log(
                    "Dealer Credit Status:",
                    response.status
                );


                console.log(
                    "Dealer Credit Response:",
                    result
                );


                if (!response.ok) {

                    throw new Error(
                        result.message ||
                        "Failed to fetch dealer credits"
                    );

                }


                let records = [];


                if (Array.isArray(result)) {

                    records = result;

                } else if (
                    Array.isArray(
                        result.dealerCredits
                    )
                ) {

                    records =
                        result.dealerCredits;

                } else if (
                    Array.isArray(result.data)
                ) {

                    records = result.data;

                } else if (
                    Array.isArray(result.credits)
                ) {

                    records = result.credits;

                }


                if (!ignore) {

                    setDealerCredits(
                        records
                    );

                    setDealerStatus(
                        "ready"
                    );

                }


            } catch (error) {

                console.error(
                    "Dealer credit fetch error:",
                    error
                );


                if (!ignore) {

                    setDealerCredits([]);

                    setDealerError(
                        error.message ||
                        "Unable to load dealer credits"
                    );

                    setDealerStatus(
                        "error"
                    );

                }

            }

        }


        loadDealerCredits();


        return () => {
            ignore = true;
        };

    }, []);


    // ========================================
    // SORT ENTRIES
    // ========================================

    const sortedEntries =
        useMemo(
            () =>
                [...entries].sort(
                    (a, b) =>
                        new Date(b.date) -
                        new Date(a.date)
                ),
            [entries]
        );


    // ========================================
    // DAILY TOTALS
    // ========================================

    const totals =
        useMemo(
            () =>
                entries.reduce(
                    (acc, entry) => {

                        acc.income +=
                            Number(
                                entry.totalIncome
                            ) || 0;


                        acc.expense +=
                            Number(
                                entry.totalExpense
                            ) || 0;


                        acc.clients +=
                            Number(
                                entry.totalClients
                            ) || 0;


                        return acc;

                    },
                    {
                        income: 0,
                        expense: 0,
                        clients: 0,
                    }
                ),
            [entries]
        );


    const netProfit =
        totals.income -
        totals.expense;


    // ========================================
    // DEALER TOTALS
    // ========================================

    const dealerTotals =
        useMemo(
            () =>
                dealerCredits.reduce(
                    (acc, credit) => {

                        acc.credit +=
                            Number(
                                credit.creditAmount
                            ) || 0;


                        acc.paid +=
                            Number(
                                credit.paidAmount
                            ) || 0;


                        acc.outstanding +=
                            Number(
                                credit.outstandingAmount
                            ) || 0;


                        return acc;

                    },
                    {
                        credit: 0,
                        paid: 0,
                        outstanding: 0,
                    }
                ),
            [dealerCredits]
        );


    // ========================================
    // DEALER ALERTS
    // ========================================

    const dealerAlerts =
        useMemo(() => {

            const today =
                new Date();

            today.setHours(
                0,
                0,
                0,
                0
            );


            return dealerCredits

                .filter(
                    (credit) =>
                        Number(
                            credit.outstandingAmount
                        ) > 0 &&
                        credit.dueDate
                )

                .map((credit) => {

                    const due =
                        new Date(
                            credit.dueDate
                        );


                    due.setHours(
                        0,
                        0,
                        0,
                        0
                    );


                    const days =
                        Math.ceil(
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


                    return {
                        ...credit,
                        daysUntilDue:
                            days,
                    };

                })

                .filter(
                    (credit) =>
                        credit.daysUntilDue <=
                        10
                )

                .sort(
                    (a, b) =>
                        a.daysUntilDue -
                        b.daysUntilDue
                );

        }, [dealerCredits]);


    const dealerAlertCount =
        dealerAlerts.length;


    // ========================================
    // TODAY'S ENTRY
    // ========================================

    const todayEntry =
        useMemo(
            () =>
                sortedEntries.find(
                    (entry) =>
                        isSameDay(
                            entry.date,
                            new Date()
                        )
                ),
            [sortedEntries]
        );


    // ========================================
    // CHART DATA
    // ========================================

    const trendData =
        useMemo(
            () =>
                [...sortedEntries]
                    .slice(0, 7)
                    .reverse()
                    .map((entry) => {

                        const income =
                            Number(
                                entry.totalIncome
                            ) || 0;


                        const expense =
                            Number(
                                entry.totalExpense
                            ) || 0;


                        return {

                            date:
                                formatDate(
                                    entry.date
                                ).replace(
                                    /, \d{4}$/,
                                    ""
                                ),

                            income,

                            expense,

                            profit:
                                income -
                                expense,

                        };

                    }),
            [sortedEntries]
        );


    // ========================================
    // RECENT ENTRIES
    // ========================================

    const recentEntries =
        sortedEntries.slice(
            0,
            8
        );


    // ========================================
    // SUMMARY CARDS
    // ========================================

    const summaryCards = [

        {
            key: "income",

            label:
                "Total Income",

            value:
                currency(
                    totals.income
                ),

            tone: "green",

            icon:
                IconIncome,
        },


        {
            key: "expense",

            label:
                "Total Expenses",

            value:
                currency(
                    totals.expense
                ),

            tone: "red",

            icon:
                IconExpense,
        },


        {
            key: "profit",

            label:
                "Net Profit",

            value:
                currency(
                    netProfit
                ),

            tone: "teal",

            icon:
                IconProfit,
        },


        {
            key: "clients",

            label:
                "Total Clients",

            value:
                totals.clients.toLocaleString(
                    "en-IN"
                ),

            tone: "navy",

            icon:
                IconClients,
        },


        {
            key: "entries",

            label:
                "Daily Entries",

            value:
                entries.length.toLocaleString(
                    "en-IN"
                ),

            tone: "slate",

            icon:
                IconEntries,
        },

    ];


    const today =
        new Date();


    // ========================================
    // UI
    // ========================================

    return (

        <div className="dash">


            {/* =================================
                HEADER
            ================================= */}

            <header
                className="dash-header"
            >

                <div
                    className="dash-header-left"
                >

                    <p
                        className="dash-eyebrow"
                    >
                        Welcome back
                    </p>


                    <h1>
                        Owner Dashboard
                    </h1>


                    <p
                        className="dash-date"
                    >
                        {today.toLocaleDateString(
                            "en-IN",
                            {
                                weekday:
                                    "long",

                                day:
                                    "numeric",

                                month:
                                    "long",

                                year:
                                    "numeric",
                            }
                        )}
                    </p>

                </div>


                <div
                    className="dash-header-right"
                >

                    <button
                        type="button"
                        className="dash-icon-btn"
                        aria-label="Notifications"
                    >

                        <IconBell />

                        <span
                            className="dash-badge-dot"
                        />

                    </button>


                    <div
                        className="dash-profile"
                    >

                        <div
                            className="dash-avatar"
                        >
                            O
                        </div>


                        <div
                            className="dash-profile-text"
                        >

                            <strong>
                                Owner
                            </strong>

                            <span>
                                Administrator
                            </span>

                        </div>

                    </div>

                </div>

            </header>


            {/* =================================
                DAILY ENTRY ERROR
            ================================= */}

            {status === "error" && (

                <div
                    className="dash-alert"
                >
                    Couldn't reach the daily
                    entry service. Confirm the
                    backend is running on port
                    5000, then refresh this page.
                </div>

            )}


            {/* =================================
                SUMMARY CARDS
            ================================= */}

            <section
                className="dash-cards"
                aria-label="Business summary"
            >

                {summaryCards.map(
                    ({
                        key,
                        label,
                        value,
                        tone,
                        icon: Icon,
                    }) => (

                        <article
                            key={key}
                            className={`dash-card tone-${tone}`}
                        >

                            <div
                                className="dash-card-icon"
                            >

                                <Icon />

                            </div>


                            <div
                                className="dash-card-body"
                            >

                                <span
                                    className="dash-card-label"
                                >
                                    {label}
                                </span>


                                <strong
                                    className="dash-card-value"
                                >

                                    {status ===
                                    "loading"
                                        ? "—"
                                        : value}

                                </strong>

                            </div>

                        </article>

                    )
                )}

            </section>


            {/* =================================
                DEALER CREDIT OVERVIEW
            ================================= */}

            <section
                className="dash-dealer"
            >

                <div
                    className="dash-dealer-head"
                >

                    <div>

                        <p
                            className="dash-eyebrow"
                        >
                            Business Payable
                        </p>


                        <h2>
                            Dealer Credits
                        </h2>


                        <p
                            className="dash-dealer-subtitle"
                        >
                            Track credit received from
                            dealers and outstanding
                            payments.
                        </p>

                    </div>


                    <div
                        className="dash-dealer-actions"
                    >

                        <button
                            type="button"
                            className="dash-manage-dealer-button"
                            onClick={() =>
                                navigate(
                                    "/dealer-credits"
                                )
                            }
                        >
                            Manage Dealer Credits
                        </button>


                        <div
                            className="dash-dealer-alert"
                        >

                            <strong>
                                {dealerAlertCount}
                            </strong>


                            <span>
                                Payment Alerts
                            </span>

                        </div>

                    </div>

                </div>


                {dealerStatus ===
                "loading" ? (

                    <p
                        className="dash-empty"
                    >
                        Loading dealer
                        credits&hellip;
                    </p>

                ) : dealerStatus ===
                  "error" ? (

                    <div
                        className="dash-dealer-error"
                    >

                        <strong>
                            Couldn't load
                            dealer credits
                        </strong>


                        <p>
                            {dealerError}
                        </p>

                    </div>

                ) : (

                    <>

                        {/* =====================
                            DEALER SUMMARY
                        ===================== */}

                        <div
                            className="dash-dealer-summary"
                        >

                            <div
                                className="dash-dealer-summary-card"
                            >

                                <span>
                                    Total Credit
                                </span>


                                <strong>
                                    {currency(
                                        dealerTotals.credit
                                    )}
                                </strong>

                            </div>


                            <div
                                className="dash-dealer-summary-card paid"
                            >

                                <span>
                                    Total Paid
                                </span>


                                <strong>
                                    {currency(
                                        dealerTotals.paid
                                    )}
                                </strong>

                            </div>


                            <div
                                className="dash-dealer-summary-card outstanding"
                            >

                                <span>
                                    Outstanding
                                </span>


                                <strong>
                                    {currency(
                                        dealerTotals.outstanding
                                    )}
                                </strong>

                            </div>

                        </div>


                        {/* =====================
                            DEALER TABLE
                        ===================== */}

                        {dealerCredits.length ===
                        0 ? (

                            <div
                                className="dash-empty"
                            >
                                No dealer credit
                                records found.
                            </div>

                        ) : (

                            <div
                                className="dash-dealer-table-wrap"
                            >

                                <table
                                    className="dash-dealer-table"
                                >

                                    <thead>

                                        <tr>

                                            <th>
                                                Dealer
                                            </th>

                                            <th>
                                                Credit Date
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

                                        </tr>

                                    </thead>


                                    <tbody>

                                        {dealerCredits
                                            .slice(
                                                0,
                                                8
                                            )
                                            .map(
                                                (
                                                    credit
                                                ) => (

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
                                                            {formatDealerDate(
                                                                credit.creditDate
                                                            )}
                                                        </td>


                                                        <td>
                                                            {currency(
                                                                credit.creditAmount
                                                            )}
                                                        </td>


                                                        <td
                                                            className="dash-dealer-paid"
                                                        >
                                                            {currency(
                                                                credit.paidAmount
                                                            )}
                                                        </td>


                                                        <td
                                                            className="dash-dealer-outstanding"
                                                        >
                                                            {currency(
                                                                credit.outstandingAmount
                                                            )}
                                                        </td>


                                                        <td>
                                                            {formatDealerDate(
                                                                credit.dueDate
                                                            )}
                                                        </td>


                                                        <td>

                                                            <span
                                                                className={`dash-dealer-status ${String(
                                                                    credit.status ||
                                                                    "Pending"
                                                                )
                                                                    .toLowerCase()
                                                                    .replace(
                                                                        /\s+/g,
                                                                        "-"
                                                                    )}`}
                                                            >
                                                                {
                                                                    credit.status ||
                                                                    "Pending"
                                                                }
                                                            </span>

                                                        </td>

                                                    </tr>

                                                )
                                            )}

                                    </tbody>

                                </table>

                            </div>

                        )}


                        {/* =====================
                            PAYMENT ALERTS
                        ===================== */}

                        {dealerAlerts.length >
                            0 && (

                            <div
                                className="dash-dealer-alert-list"
                            >

                                <h3>
                                    Payment Attention
                                </h3>


                                {dealerAlerts
                                    .slice(
                                        0,
                                        5
                                    )
                                    .map(
                                        (
                                            credit
                                        ) => {

                                            let message;


                                            if (
                                                credit.daysUntilDue <
                                                0
                                            ) {

                                                message =
                                                    `${Math.abs(
                                                        credit.daysUntilDue
                                                    )} day(s) overdue`;

                                            } else if (
                                                credit.daysUntilDue ===
                                                0
                                            ) {

                                                message =
                                                    "Due today";

                                            } else {

                                                message =
                                                    `Due in ${credit.daysUntilDue} day(s)`;

                                            }


                                            return (

                                                <div
                                                    className={`dash-dealer-alert-row ${
                                                        credit.daysUntilDue <
                                                        0
                                                            ? "overdue"
                                                            : credit.daysUntilDue ===
                                                              0
                                                            ? "today"
                                                            : "soon"
                                                    }`}
                                                    key={`alert-${credit._id}`}
                                                >

                                                    <div>

                                                        <strong>
                                                            {
                                                                credit.dealerName
                                                            }
                                                        </strong>


                                                        <span>
                                                            {message}
                                                        </span>

                                                    </div>


                                                    <strong>
                                                        {currency(
                                                            credit.outstandingAmount
                                                        )}
                                                    </strong>

                                                </div>

                                            );

                                        }
                                    )}

                            </div>

                        )}

                    </>

                )}

            </section>


            {/* =================================
                BUSINESS OVERVIEW
            ================================= */}

            <section
                className="dash-vitals"
            >

                <div
                    className="dash-vitals-head"
                >

                    <div>

                        <p
                            className="dash-eyebrow"
                        >
                            Business Overview
                        </p>


                        <h2>
                            Income, expenses &amp;
                            profit trend
                        </h2>

                    </div>


                    <svg
                        className="dash-vitals-pulse"
                        viewBox="0 0 160 28"
                        aria-hidden="true"
                    >

                        <polyline
                            points="0,14 28,14 36,3 44,25 52,14 160,14"
                        />

                    </svg>

                </div>


                {status === "loading" ? (

                    <p
                        className="dash-empty"
                    >
                        Loading trend&hellip;
                    </p>

                ) : trendData.length ===
                  0 ? (

                    <p
                        className="dash-empty"
                    >
                        No entries yet — record
                        a daily entry to see
                        trends here.
                    </p>

                ) : (

                    <ResponsiveContainer
                        width="100%"
                        height={300}
                    >

                        <ComposedChart
                            data={trendData}
                            margin={{
                                top: 10,
                                right: 16,
                                left: 0,
                                bottom: 0,
                            }}
                        >

                            <defs>

                                <linearGradient
                                    id="incomeFill"
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                >

                                    <stop
                                        offset="0%"
                                        stopColor="#16a34a"
                                        stopOpacity={
                                            0.35
                                        }
                                    />


                                    <stop
                                        offset="100%"
                                        stopColor="#16a34a"
                                        stopOpacity={
                                            0
                                        }
                                    />

                                </linearGradient>

                            </defs>


                            <CartesianGrid
                                stroke="#e4e9f0"
                                vertical={false}
                            />


                            <XAxis
                                dataKey="date"
                                tick={{
                                    fill:
                                        "#64748b",
                                    fontSize:
                                        12,
                                }}
                                axisLine={false}
                                tickLine={false}
                            />


                            <YAxis
                                tick={{
                                    fill:
                                        "#64748b",
                                    fontSize:
                                        12,
                                }}
                                axisLine={false}
                                tickLine={false}
                                width={54}
                                tickFormatter={(
                                    value
                                ) =>
                                    `₹${value}`
                                }
                            />


                            <Tooltip
                                formatter={(
                                    value
                                ) =>
                                    currency(
                                        value
                                    )
                                }
                                contentStyle={{
                                    borderRadius:
                                        12,
                                    border:
                                        "1px solid #e4e9f0",
                                }}
                            />


                            <Legend
                                wrapperStyle={{
                                    fontSize: 13,
                                }}
                            />


                            <Area
                                type="monotone"
                                dataKey="income"
                                name="Income"
                                stroke="#16a34a"
                                fill="url(#incomeFill)"
                                strokeWidth={2.2}
                            />


                            <Line
                                type="monotone"
                                dataKey="expense"
                                name="Expenses"
                                stroke="#e4572e"
                                strokeWidth={2.2}
                                dot={{
                                    r: 3,
                                }}
                            />


                            <Line
                                type="monotone"
                                dataKey="profit"
                                name="Profit"
                                stroke="#0b6570"
                                strokeWidth={2.2}
                                dot={{
                                    r: 3,
                                }}
                            />

                        </ComposedChart>

                    </ResponsiveContainer>

                )}

            </section>


            {/* =================================
                EXPENSES + RECENT ENTRIES
            ================================= */}

            <div
                className="dash-split"
            >


                {/* TODAY'S EXPENSES */}

                <section
                    className="dash-expenses"
                >

                    <h2>
                        Today's Expenses
                    </h2>


                    {status ===
                    "loading" ? (

                        <p
                            className="dash-empty"
                        >
                            Loading&hellip;
                        </p>

                    ) : !todayEntry ||
                      !todayEntry.expenses ||
                      todayEntry.expenses
                          .length === 0 ? (

                        <p
                            className="dash-empty"
                        >
                            No expenses recorded
                            for today yet.
                        </p>

                    ) : (

                        <>

                            <ul
                                className="dash-expense-list"
                            >

                                {todayEntry.expenses.map(
                                    (
                                        expense,
                                        index
                                    ) => (

                                        <li
                                            key={`${expense.name}-${index}`}
                                        >

                                            <span>
                                                {
                                                    expense.name ||
                                                    "Unnamed expense"
                                                }
                                            </span>


                                            <span>
                                                {currency(
                                                    expense.amount
                                                )}
                                            </span>

                                        </li>

                                    )
                                )}

                            </ul>


                            <div
                                className="dash-expense-total"
                            >

                                <span>
                                    Total Expense
                                </span>


                                <strong>
                                    {currency(
                                        todayEntry.totalExpense
                                    )}
                                </strong>

                            </div>

                        </>

                    )}

                </section>


                {/* RECENT DAILY ENTRIES */}

                <section
                    className="dash-recent"
                >

                    <h2>
                        Recent Daily Entries
                    </h2>


                    {status ===
                    "loading" ? (

                        <p
                            className="dash-empty"
                        >
                            Loading&hellip;
                        </p>

                    ) : recentEntries.length ===
                      0 ? (

                        <p
                            className="dash-empty"
                        >
                            Entries will appear
                            here once you save a
                            daily record.
                        </p>

                    ) : (

                        <div
                            className="dash-table-wrap"
                        >

                            <table
                                className="dash-table"
                            >

                                <thead>

                                    <tr>

                                        <th>
                                            Date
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
                                            Net Profit
                                        </th>

                                        <th>
                                            Status
                                        </th>

                                    </tr>

                                </thead>


                                <tbody>

                                    {recentEntries.map(
                                        (
                                            entry
                                        ) => {

                                            const income =
                                                Number(
                                                    entry.totalIncome
                                                ) || 0;


                                            const expense =
                                                Number(
                                                    entry.totalExpense
                                                ) || 0;


                                            const profit =
                                                income -
                                                expense;


                                            return (

                                                <tr
                                                    key={
                                                        entry._id ||
                                                        entry.date
                                                    }
                                                >

                                                    <td>
                                                        {formatDate(
                                                            entry.date
                                                        )}
                                                    </td>


                                                    <td>
                                                        {
                                                            entry.totalClients
                                                        }
                                                    </td>


                                                    <td
                                                        className="tone-text-green"
                                                    >
                                                        {currency(
                                                            income
                                                        )}
                                                    </td>


                                                    <td
                                                        className="tone-text-red"
                                                    >
                                                        {currency(
                                                            expense
                                                        )}
                                                    </td>


                                                    <td
                                                        className="tone-text-teal"
                                                    >
                                                        {currency(
                                                            profit
                                                        )}
                                                    </td>


                                                    <td>

                                                        <span
                                                            className={`dash-status ${
                                                                profit >=
                                                                0
                                                                    ? "is-profit"
                                                                    : "is-loss"
                                                            }`}
                                                        >

                                                            {profit >=
                                                            0
                                                                ? "Profit"
                                                                : "Loss"}

                                                        </span>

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

            </div>

        </div>
    );
}