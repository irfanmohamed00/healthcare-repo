import { useState } from "react";
import "./DealerCredit.css";
import { apiFetch } from "../api/apiClient";

function DealerCredit() {
    const today = new Date().toISOString().slice(0, 10);

    const [formData, setFormData] = useState({
        dealerName: "",
        purchaseDate: today,
        creditAmount: "",
        creditDate: today,
        dueDate: "",
        notes: "",
    });

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    // ========================================
    // HANDLE INPUT CHANGE
    // ========================================

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // ========================================
    // SUBMIT DEALER CREDIT
    // ========================================

    const handleSubmit = async (e) => {
        e.preventDefault();

        setMessage("");
        setError("");

        // ========================================
        // VALIDATION
        // ========================================

        if (!formData.dealerName.trim()) {
            setError("Please enter dealer name.");
            return;
        }

        if (!formData.purchaseDate) {
            setError("Please select purchase date.");
            return;
        }

        if (
            formData.creditAmount === "" ||
            Number(formData.creditAmount) < 0
        ) {
            setError("Please enter a valid credit amount.");
            return;
        }

        if (!formData.creditDate) {
            setError("Please select credit date.");
            return;
        }

        if (!formData.dueDate) {
            setError("Please select due date.");
            return;
        }

        if (
            new Date(formData.dueDate) <
            new Date(formData.creditDate)
        ) {
            setError("Due date cannot be before credit date.");
            return;
        }

        try {
            setLoading(true);

            const token = localStorage.getItem("token");

            if (!token) {
                setError(
                    "Your session has expired. Please login again."
                );
                return;
            }

            // ========================================
            // API REQUEST
            // ========================================

            await apiFetch("/api/dealer-credit", {
                method: "POST",

                headers: {
                    Authorization: `Bearer ${token}`,
                },

                body: JSON.stringify({
                    dealerName:
                        formData.dealerName.trim(),

                    // ONLY PURCHASE INFORMATION
                    purchaseDate:
                        formData.purchaseDate,

                    // CREDIT INFORMATION
                    creditAmount:
                        Number(formData.creditAmount),

                    creditDate:
                        formData.creditDate,

                    dueDate:
                        formData.dueDate,

                    notes:
                        formData.notes.trim(),
                }),
            });

            // ========================================
            // SUCCESS MESSAGE
            // ========================================

            setMessage(
                "Dealer purchase and credit saved successfully."
            );

            // ========================================
            // RESET FORM
            // ========================================

            const resetToday =
                new Date()
                    .toISOString()
                    .slice(0, 10);

            setFormData({
                dealerName: "",
                purchaseDate: resetToday,
                creditAmount: "",
                creditDate: resetToday,
                dueDate: "",
                notes: "",
            });

        } catch (err) {
            setError(
                err.message ||
                "Failed to save dealer credit."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="dealer-credit-page">

            {/* =====================================
                HEADER
            ===================================== */}

            <header className="dealer-credit-header">

                <div>

                    <span className="dealer-credit-label">
                        BUSINESS PAYABLE
                    </span>

                    <h1>
                        Dealer Credit
                    </h1>

                    <p>
                        Record dealer purchases and credit information.
                    </p>

                </div>

            </header>


            <form onSubmit={handleSubmit}>

                {/* =====================================
                    DEALER DETAILS
                ===================================== */}

                <section className="dealer-card">

                    <h2>
                        Dealer Details
                    </h2>

                    <div className="dealer-grid">

                        <div className="dealer-field">

                            <label>
                                Dealer Name
                            </label>

                            <input
                                type="text"
                                name="dealerName"
                                placeholder="Enter dealer name"
                                value={formData.dealerName}
                                onChange={handleChange}
                                required
                            />

                        </div>

                    </div>

                </section>


                {/* =====================================
                    PURCHASE DATE
                ===================================== */}

                <section className="dealer-card">

                    <h2>
                        Purchase Details
                    </h2>

                    <div className="dealer-grid">

                        <div className="dealer-field">

                            <label>
                                Purchase Date
                            </label>

                            <input
                                type="date"
                                name="purchaseDate"
                                value={formData.purchaseDate}
                                onChange={handleChange}
                                required
                            />

                        </div>

                    </div>

                </section>


                {/* =====================================
                    CREDIT DETAILS
                ===================================== */}

                <section className="dealer-card">

                    <h2>
                        Credit Details
                    </h2>

                    <div className="dealer-grid">

                        {/* CREDIT AMOUNT */}

                        <div className="dealer-field">

                            <label>
                                Credit Amount
                            </label>

                            <input
                                type="number"
                                name="creditAmount"
                                placeholder="Amount owed to dealer"
                                min="0"
                                step="0.01"
                                value={formData.creditAmount}
                                onChange={handleChange}
                                required
                            />

                            <small>
                                Amount currently payable to the dealer.
                            </small>

                        </div>


                        {/* CREDIT DATE */}

                        <div className="dealer-field">

                            <label>
                                Credit Date
                            </label>

                            <input
                                type="date"
                                name="creditDate"
                                value={formData.creditDate}
                                onChange={handleChange}
                                required
                            />

                        </div>


                        {/* DUE DATE */}

                        <div className="dealer-field">

                            <label>
                                Due Date
                            </label>

                            <input
                                type="date"
                                name="dueDate"
                                value={formData.dueDate}
                                onChange={handleChange}
                                required
                            />

                        </div>

                    </div>

                </section>


                {/* =====================================
                    NOTES
                ===================================== */}

                <section className="dealer-card">

                    <h2>
                        Notes
                    </h2>

                    <div className="dealer-field">

                        <textarea
                            name="notes"
                            placeholder="Additional notes (optional)"
                            rows="4"
                            value={formData.notes}
                            onChange={handleChange}
                        />

                    </div>

                </section>


                {/* =====================================
                    ERROR MESSAGE
                ===================================== */}

                {error && (
                    <div
                        style={{
                            marginTop: "15px",
                            padding: "12px",
                            borderRadius: "8px",
                            background: "#fee2e2",
                            color: "#991b1b",
                        }}
                    >
                        {error}
                    </div>
                )}


                {/* =====================================
                    SUCCESS MESSAGE
                ===================================== */}

                {message && (
                    <div
                        style={{
                            marginTop: "15px",
                            padding: "12px",
                            borderRadius: "8px",
                            background: "#dcfce7",
                            color: "#166534",
                        }}
                    >
                        {message}
                    </div>
                )}


                {/* =====================================
                    ACTION BUTTON
                ===================================== */}

                <div
                    style={{
                        display: "flex",
                        justifyContent: "flex-end",
                        marginTop: "20px",
                    }}
                >

                    <button
                        type="submit"
                        disabled={loading}
                        className="staff-primary-button"
                    >
                        {loading
                            ? "Saving..."
                            : "Save Dealer Purchase"}
                    </button>

                </div>

            </form>

        </div>
    );
}

export default DealerCredit;