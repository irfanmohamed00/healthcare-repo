const API_URL = import.meta.env.VITE_API_URL;

export async function apiFetch(endpoint, options = {}) {
    // Check internet first
    if (!navigator.onLine) {
        throw new Error(
            "No internet connection. Please check your internet and try again."
        );
    }

    try {
        const response = await fetch(
            `${API_URL}${endpoint}`,
            {
                ...options,
                headers: {
                    "Content-Type": "application/json",
                    ...(options.headers || {}),
                },
            }
        );

        let data = {};

        try {
            data = await response.json();
        } catch {
            data = {};
        }

        // JWT expired / unauthorized
        if (response.status === 401) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");

            window.location.href = "/login";

            throw new Error(
                data.message || "Session expired. Please login again."
            );
        }

        // Permission
        if (response.status === 403) {
            throw new Error(
                data.message ||
                "You don't have permission to perform this action."
            );
        }

        // Not found
        if (response.status === 404) {
            throw new Error(
                data.message || "Requested data was not found."
            );
        }

        // Server error
        if (response.status >= 500) {
            throw new Error(
                "Server temporarily unavailable. Please try again."
            );
        }

        // Other API errors
        if (!response.ok) {
            throw new Error(
                data.message || "Something went wrong. Please try again."
            );
        }

        return data;

    } catch (error) {

        // Don't replace our own meaningful messages
        if (
            error.message ===
                "No internet connection. Please check your internet and try again." ||
            error.message ===
                "Server temporarily unavailable. Please try again." ||
            error.message ===
                "You don't have permission to perform this action." ||
            error.message ===
                "Requested data was not found."
        ) {
            throw error;
        }

        // Network / fetch failure
        if (
            error instanceof TypeError ||
            error.message === "Failed to fetch"
        ) {
            throw new Error(
                "Unable to connect to the server. Please check your internet connection and try again."
            );
        }

        throw error;
    }
}