import { useState } from "react";
import "./DailyEntry.css";
import { apiFetch } from "../api/apiClient";

function DailyEntry() {
    const [date, setDate] = useState(
        new Date().toISOString().slice(0, 10)
    );

    const [totalClients, setTotalClients] = useState("");
    const [totalIncome, setTotalIncome] = useState("");

    const [expenses, setExpenses] = useState([
        {
            id: Date.now(),
            name: "",
            amount: "",
        },
    ]);

    const [notes, setNotes] = useState("");
    const [feedback, setFeedback] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    // ================================
    // TOTAL EXPENSE
    // ================================

    const totalExpense = expenses.reduce(
        (total, expense) =>
            total + (Number(expense.amount) || 0),
        0
    );

    // ================================
    // ADD EXPENSE
    // ================================

    const addExpense = () => {
        setExpenses([
            ...expenses,
            {
                id: Date.now(),
                name: "",
                amount: "",
            },
        ]);
    };

    // ================================
    // UPDATE EXPENSE
    // ================================

    const updateExpense = (id, field, value) => {
        setExpenses(
            expenses.map((expense) =>
                expense.id === id
                    ? {
                          ...expense,
                          [field]: value,
                      }
                    : expense
            )
        );
    };

    // ================================
    // REMOVE EXPENSE
    // ================================

    const removeExpense = (id) => {
        setExpenses(
            expenses.filter(
                (expense) => expense.id !== id
            )
        );
    };

    // ================================
    // RESET FORM
    // ================================

    const resetForm = () => {
        setTotalClients("");
        setTotalIncome("");

        setExpenses([
            {
                id: Date.now(),
                name: "",
                amount: "",
            },
        ]);

        setNotes("");
    };

    // ================================
    // SAVE DAILY ENTRY
    // ================================

    const handleSubmit = async (event) => {
        event.preventDefault();

        setFeedback(null);
        setSubmitting(true);

        try {
            const token =
                localStorage.getItem("token");

            // No login session
            if (!token) {
                localStorage.removeItem("user");
                window.location.replace("/login");
                return;
            }

            // Only keep useful expenses
            const validExpenses = expenses
                .filter(
                    (expense) =>
                        expense.name.trim() !== "" ||
                        Number(expense.amount) > 0
                )
                .map((expense) => ({
                    name: expense.name.trim(),
                    amount:
                        Number(expense.amount) || 0,
                }));

            const payload = {
                date,

                totalClients:
                    Number(totalClients) || 0,

                totalIncome:
                    Number(totalIncome) || 0,

                expenses: validExpenses,

                totalExpense,

                notes: notes.trim(),
            };

            // ================================
            // COMMON API HANDLER
            // ================================

            await apiFetch("/api/daily-entry", {
                method: "POST",

                headers: {
                    Authorization:
                        `Bearer ${token}`,
                },

                body: JSON.stringify(payload),
            });

            // ================================
            // SUCCESS
            // ================================

            setFeedback({
                type: "success",
                message:
                    "Daily entry saved successfully!",
            });

            resetForm();

        } catch (error) {
            console.error(
                "Daily entry error:",
                error
            );

            // ================================
            // ERROR
            // ================================

            setFeedback({
                type: "error",
                message:
                    error.message ||
                    "Unable to save the entry. Please try again.",
            });

        } finally {
            setSubmitting(false);
        }
    };

    // ================================
    // UI
    // ================================

    return (
        <main className="daily-entry">

            <section className="daily-entry-header">

                <p className="eyebrow">
                    BUSINESS RECORD
                </p>

                <h1>Daily Entry</h1>

                <p>
                    Record today's business
                    information
                </p>

            </section>

            {/* FEEDBACK */}

            {feedback && (
                <div
                    className={`feedback ${feedback.type}`}
                >
                    {feedback.message}
                </div>
            )}

            <form
                className="daily-entry-form"
                onSubmit={handleSubmit}
            >

                {/* ========================= */}
                {/* OVERVIEW */}
                {/* ========================= */}

                <section className="entry-card">

                    <div className="card-heading">

                        <span>TODAY</span>

                        <h2>Overview</h2>

                    </div>

                    <label>
                        Date

                        <input
                            type="date"
                            value={date}
                            onChange={(event) =>
                                setDate(
                                    event.target.value
                                )
                            }
                            required
                        />
                    </label>

                    <label>
                        Total Clients

                        <input
                            type="number"
                            min="0"
                            value={totalClients}
                            onChange={(event) =>
                                setTotalClients(
                                    event.target.value
                                )
                            }
                            placeholder="Enter total clients"
                            required
                        />
                    </label>

                    <label>
                        Total Income

                        <div className="currency-input">

                            <span>₹</span>

                            <input
                                type="number"
                                min="0"
                                value={totalIncome}
                                onChange={(event) =>
                                    setTotalIncome(
                                        event.target.value
                                    )
                                }
                                placeholder="Enter total income"
                                required
                            />

                        </div>

                    </label>

                </section>

                {/* ========================= */}
                {/* EXPENSES */}
                {/* ========================= */}

                <section className="entry-card">

                    <div className="section-header">

                        <div className="card-heading">

                            <span>
                                DAILY COSTS
                            </span>

                            <h2>Expenses</h2>

                        </div>

                        <button
                            type="button"
                            className="add-expense-button"
                            onClick={addExpense}
                        >
                            + Add Expense
                        </button>

                    </div>

                    {expenses.map((expense) => (

                        <div
                            className="expense-row"
                            key={expense.id}
                        >

                            <input
                                type="text"
                                placeholder="Expense name"
                                value={expense.name}
                                onChange={(event) =>
                                    updateExpense(
                                        expense.id,
                                        "name",
                                        event.target.value
                                    )
                                }
                            />

                            <div className="currency-input">

                                <span>₹</span>

                                <input
                                    type="number"
                                    min="0"
                                    placeholder="Amount"
                                    value={expense.amount}
                                    onChange={(event) =>
                                        updateExpense(
                                            expense.id,
                                            "amount",
                                            event.target.value
                                        )
                                    }
                                />

                            </div>

                            {expenses.length > 1 && (

                                <button
                                    type="button"
                                    className="remove-expense"
                                    onClick={() =>
                                        removeExpense(
                                            expense.id
                                        )
                                    }
                                >
                                    Remove
                                </button>

                            )}

                        </div>

                    ))}

                    <div className="expense-total">

                        <span>
                            Total Expenses
                        </span>

                        <strong>
                            ₹{totalExpense}
                        </strong>

                    </div>

                </section>

                {/* ========================= */}
                {/* NOTES */}
                {/* ========================= */}

                <section className="entry-card">

                    <div className="card-heading">

                        <span>
                            ADDITIONAL
                        </span>

                        <h2>Notes</h2>

                    </div>

                    <textarea
                        rows="4"
                        value={notes}
                        onChange={(event) =>
                            setNotes(
                                event.target.value
                            )
                        }
                        placeholder="Add notes if required"
                    />

                </section>

                {/* ========================= */}
                {/* SAVE */}
                {/* ========================= */}

                <button
                    type="submit"
                    className="save-entry-button"
                    disabled={submitting}
                >
                    {submitting
                        ? "Saving..."
                        : "Save Daily Entry"}
                </button>

            </form>

        </main>
    );
}

export default DailyEntry;