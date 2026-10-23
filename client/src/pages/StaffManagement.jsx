import { useState } from "react";
import "./StaffManagement.css";
import { apiFetch } from "../api/apiClient";

function StaffManagement() {
    const [formData, setFormData] = useState({
        name: "",
        username: "",
        password: "",
        branch: "",
    });

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    // ========================================
    // HANDLE INPUT
    // ========================================

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });

        setMessage("");
    };

    // ========================================
    // CREATE STAFF
    // ========================================

    const handleSubmit = async (e) => {
        e.preventDefault();

        setMessage("");

        // ----------------------------------------
        // VALIDATION
        // ----------------------------------------

        if (!formData.branch.trim()) {
            setMessage(
                "Please enter the staff branch."
            );
            return;
        }

        try {
            setLoading(true);

            const token =
                localStorage.getItem("token");

            // ----------------------------------------
            // LOGIN CHECK
            // ----------------------------------------

            if (!token) {
                localStorage.removeItem("user");

                window.location.replace("/login");

                return;
            }

            // ----------------------------------------
            // CREATE STAFF
            // ----------------------------------------

            const data = await apiFetch(
                "/api/staff",
                {
                    method: "POST",

                    headers: {
                        Authorization:
                            `Bearer ${token}`,
                    },

                    body: JSON.stringify({
                        name:
                            formData.name.trim(),

                        username:
                            formData.username.trim(),

                        password:
                            formData.password,

                        branch:
                            formData.branch.trim(),
                    }),
                }
            );

            // ----------------------------------------
            // SUCCESS
            // ----------------------------------------

            setMessage(
                `Staff account "${data.staff.username}" created successfully for ${data.staff.branch}.`
            );

            // ----------------------------------------
            // CLEAR FORM
            // ----------------------------------------

            setFormData({
                name: "",
                username: "",
                password: "",
                branch: "",
            });

        } catch (error) {
            console.error(
                "Create staff error:",
                error
            );

            setMessage(
                error.message ||
                "Unable to create staff account. Please try again."
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="staff-management-page">

            {/* ========================================
                HEADER
            ======================================== */}

            <div className="staff-management-header">

                <div>

                    <span className="staff-management-label">
                        TEAM MANAGEMENT
                    </span>

                    <h1>
                        Staff Management
                    </h1>

                    <p>
                        Create and manage staff accounts
                        for your business.
                    </p>

                </div>

            </div>

            {/* ========================================
                MAIN GRID
            ======================================== */}

            <div className="staff-management-grid">

                {/* ========================================
                    CREATE STAFF
                ======================================== */}

                <section className="staff-form-card">

                    <div className="staff-card-heading">

                        <div className="staff-form-icon">
                            +
                        </div>

                        <div>

                            <h2>
                                Add New Staff
                            </h2>

                            <p>
                                Create login credentials
                                and assign a branch.
                            </p>

                        </div>

                    </div>

                    <form
                        onSubmit={handleSubmit}
                    >

                        {/* STAFF NAME */}

                        <div className="staff-input-group">

                            <label>
                                Staff Name
                            </label>

                            <input
                                type="text"
                                name="name"
                                placeholder="Enter staff name"
                                value={
                                    formData.name
                                }
                                onChange={
                                    handleChange
                                }
                                required
                            />

                        </div>

                        {/* USERNAME */}

                        <div className="staff-input-group">

                            <label>
                                Username
                            </label>

                            <input
                                type="text"
                                name="username"
                                placeholder="Enter username"
                                value={
                                    formData.username
                                }
                                onChange={
                                    handleChange
                                }
                                required
                            />

                        </div>

                        {/* PASSWORD */}

                        <div className="staff-input-group">

                            <label>
                                Temporary Password
                            </label>

                            <input
                                type="password"
                                name="password"
                                placeholder="Create temporary password"
                                value={
                                    formData.password
                                }
                                onChange={
                                    handleChange
                                }
                                required
                                minLength={6}
                            />

                        </div>

                        {/* BRANCH */}

                        <div className="staff-input-group">

                            <label>
                                Assigned Branch
                            </label>

                            <input
                                type="text"
                                name="branch"
                                placeholder="Example: Trichy"
                                value={
                                    formData.branch
                                }
                                onChange={
                                    handleChange
                                }
                                required
                            />

                            <small>
                                Enter the branch name
                                for this staff member.
                            </small>

                        </div>

                        {/* CREATE BUTTON */}

                        <button
                            type="submit"
                            className="staff-create-button"
                            disabled={loading}
                        >
                            {loading
                                ? "Creating..."
                                : "Create Staff Account"}
                        </button>

                    </form>

                    {/* MESSAGE */}

                    {message && (
                        <div className="staff-message">
                            {message}
                        </div>
                    )}

                </section>

                {/* ========================================
                    INFORMATION
                ======================================== */}

                <section className="staff-info-card">

                    <span className="staff-info-label">
                        STAFF ACCESS
                    </span>

                    <h2>
                        What can staff do?
                    </h2>

                    <p>
                        Staff accounts have access only
                        to the operational features they
                        need.
                    </p>

                    {/* DAILY ENTRY */}

                    <div className="staff-permission">

                        <span>
                            ✓
                        </span>

                        <div>

                            <strong>
                                Daily Entry
                            </strong>

                            <p>
                                Record daily income,
                                clients and expenses
                                for their assigned branch.
                            </p>

                        </div>

                    </div>

                    {/* CREDIT ENTRY */}

                    <div className="staff-permission">

                        <span>
                            ✓
                        </span>

                        <div>

                            <strong>
                                Credit Entry
                            </strong>

                            <p>
                                Record dealer credit
                                information and payments
                                for their assigned branch.
                            </p>

                        </div>

                    </div>

                    {/* BRANCH ACCESS */}

                    <div className="staff-permission">

                        <span>
                            ✓
                        </span>

                        <div>

                            <strong>
                                Branch Access
                            </strong>

                            <p>
                                Staff can work only with
                                data belonging to their
                                assigned branch.
                            </p>

                        </div>

                    </div>

                    {/* OWNER DASHBOARD */}

                    <div className="staff-permission disabled">

                        <span>
                            ×
                        </span>

                        <div>

                            <strong>
                                Owner Dashboard
                            </strong>

                            <p>
                                Staff cannot access
                                owner-only information.
                            </p>

                        </div>

                    </div>

                </section>

            </div>

        </div>
    );
}

export default StaffManagement;