import { useNavigate } from "react-router-dom";
import "./StaffDashboard.css";

function StaffDashboard() {
    const navigate = useNavigate();

    // =========================
    // LOGOUT
    // =========================
    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        navigate("/login", { replace: true });
    };

    return (
        <main className="staff-dashboard">

            {/* =========================
                HEADER
            ========================= */}

            <header
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "16px 24px",
                    marginBottom: "20px",
                    background: "#102a43",
                    borderRadius: "12px",
                    color: "white",
                }}
            >

                <div>
                    <strong
                        style={{
                            fontSize: "18px",
                        }}
                    >
                        Staff Portal
                    </strong>

                    <div
                        style={{
                            fontSize: "12px",
                            marginTop: "3px",
                            opacity: 0.75,
                        }}
                    >
                        Healthcare Business System
                    </div>
                </div>

                <button
                    type="button"
                    onClick={handleLogout}
                    style={{
                        border: "none",
                        borderRadius: "9px",
                        padding: "10px 16px",
                        background: "#dc2626",
                        color: "white",
                        fontWeight: "700",
                        cursor: "pointer",
                    }}
                >
                    🚪 Logout
                </button>

            </header>


            {/* =========================
                HERO
            ========================= */}

            <section className="staff-hero">

                <div>
                    <span className="staff-hero-label">
                        TODAY'S WORK
                    </span>

                    <h1>
                        Record today's business activity
                    </h1>

                    <p>
                        Manage daily business records and
                        dealer credit information.
                    </p>
                </div>

                <button
                    className="staff-daily-button"
                    onClick={() =>
                        navigate("/daily-entry")
                    }
                >
                    + Daily Entry
                </button>

            </section>


            {/* =========================
                ACTION CARDS
            ========================= */}

            <section className="staff-action-grid">

                {/* =========================
                    DAILY ENTRY
                ========================= */}

                <div className="staff-action-card">

                    <div className="staff-action-icon daily-icon">
                        ₹
                    </div>

                    <div className="staff-action-content">

                        <span className="staff-card-label">
                            DAILY ENTRY
                        </span>

                        <h2>
                            Record Business
                        </h2>

                        <p>
                            Enter today's income,
                            clients and individual
                            business expenses.
                        </p>

                        <button
                            className="staff-primary-button"
                            onClick={() =>
                                navigate(
                                    "/daily-entry"
                                )
                            }
                        >
                            Open Daily Entry →
                        </button>

                    </div>

                </div>


                {/* =========================
                    DEALER CREDIT
                ========================= */}

                <div className="staff-action-card">

                    <div className="staff-action-icon credit-icon">
                        ₹
                    </div>

                    <div className="staff-action-content">

                        <span className="staff-card-label">
                            BUSINESS PAYABLE
                        </span>

                        <h2>
                            Dealer Credit
                        </h2>

                        <p>
                            Record credit received
                            from dealers and suppliers.
                        </p>

                        <div className="staff-button-group">

                            <button
                                className="staff-primary-button"
                                onClick={() =>
                                    navigate(
                                        "/dealer-credit"
                                    )
                                }
                            >
                                + Add Dealer Credit
                            </button>

                            <button
                                className="staff-secondary-button"
                                onClick={() =>
                                    navigate(
                                        "/dealer-credits"
                                    )
                                }
                            >
                                View Dealer Credits →
                            </button>

                        </div>

                    </div>

                </div>

            </section>


            {/* =========================
                INFORMATION CARD
            ========================= */}

            <section className="staff-info-section">

                <div className="staff-info-card">

                    <div className="staff-info-icon">
                        ✓
                    </div>

                    <div>

                        <h3>
                            Keep today's records updated
                        </h3>

                        <p>
                            Daily entries and dealer
                            credits are automatically
                            saved to the business system.
                            The owner can review these
                            records from the Owner Dashboard.
                        </p>

                    </div>

                </div>

            </section>

        </main>
    );
}

export default StaffDashboard;