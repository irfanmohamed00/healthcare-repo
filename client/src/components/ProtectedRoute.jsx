import { Navigate } from "react-router-dom";

function ProtectedRoute({ children, allowedRoles }) {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");

    if (!token || !userData) {
        return <Navigate to="/login" replace />;
    }

    const user = JSON.parse(userData);

    if (
        allowedRoles &&
        !allowedRoles.includes(user.role)
    ) {
        if (user.role === "owner") {
            return <Navigate to="/" replace />;
        }

        if (user.role === "staff") {
            return (
                <Navigate
                    to="/staff-dashboard"
                    replace
                />
            );
        }

        return <Navigate to="/login" replace />;
    }

    return children;
}

export default ProtectedRoute;