import { BrowserRouter, Routes, Route } from "react-router-dom";

// ========================================
// PAGES
// ========================================

import Login from "./pages/Login";

import DailyEntry from "./pages/DailyEntry";

import StaffManagement from "./pages/StaffManagement";

import StaffDashboard from "./staff/StaffDashboard";

import DealerCredit from "./pages/DealerCredit";

import DealerCreditList from "./pages/DealerCreditList";

import OwnerDashboard from "./owner/OwnerDashboard";

import ProtectedRoute from "./components/ProtectedRoute";


// ========================================
// APP
// ========================================

function App() {
    return (
        <BrowserRouter>

            <Routes>

                {/* ========================================
                    PUBLIC
                ======================================== */}

                <Route
                    path="/login"
                    element={<Login />}
                />


                {/* ========================================
                    OWNER DASHBOARD
                    ONLY ONE OWNER DASHBOARD
                ======================================== */}

                <Route
                    path="/"
                    element={
                        <ProtectedRoute
                            allowedRoles={["owner"]}
                        >
                            <OwnerDashboard />
                        </ProtectedRoute>
                    }
                />


                {/* ========================================
                    OWNER - STAFF MANAGEMENT
                ======================================== */}

                <Route
                    path="/staff-management"
                    element={
                        <ProtectedRoute
                            allowedRoles={["owner"]}
                        >
                            <StaffManagement />
                        </ProtectedRoute>
                    }
                />


                {/* ========================================
                    STAFF DASHBOARD
                ======================================== */}

                <Route
                    path="/staff-dashboard"
                    element={
                        <ProtectedRoute
                            allowedRoles={["staff"]}
                        >
                            <StaffDashboard />
                        </ProtectedRoute>
                    }
                />


                {/* ========================================
                    STAFF - DAILY ENTRY
                ======================================== */}

                <Route
                    path="/daily-entry"
                    element={
                        <ProtectedRoute
                            allowedRoles={["staff"]}
                        >
                            <DailyEntry />
                        </ProtectedRoute>
                    }
                />


                {/* ========================================
                    STAFF - ADD DEALER CREDIT
                ======================================== */}

                <Route
                    path="/dealer-credit"
                    element={
                        <ProtectedRoute
                            allowedRoles={["staff"]}
                        >
                            <DealerCredit />
                        </ProtectedRoute>
                    }
                />


                {/* ========================================
                    STAFF - DEALER CREDIT LIST
                ======================================== */}

                <Route
                    path="/dealer-credits"
                    element={
                        <ProtectedRoute
                            allowedRoles={["staff"]}
                        >
                            <DealerCreditList />
                        </ProtectedRoute>
                    }
                />


            </Routes>

        </BrowserRouter>
    );
}


export default App;