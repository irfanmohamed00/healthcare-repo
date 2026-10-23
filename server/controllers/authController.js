const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// ========================================
// LOGIN
// ========================================

const login = async (req, res) => {
    try {
        const { username, password } = req.body;

        // Check required fields
        if (!username || !password) {
            return res.status(400).json({
                message: "Username and password are required",
            });
        }

        // Find user
        const user = await User.findOne({ username });

        if (!user) {
            return res.status(401).json({
                message: "Invalid username or password",
            });
        }

        // Check active status
        if (!user.isActive) {
            return res.status(403).json({
                message: "This account is inactive",
            });
        }

        // Compare password
        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Invalid username or password",
            });
        }

        // Create JWT
        const token = jwt.sign(
            {
                id: user._id,
                role: user.role,
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d",
            }
        );

        res.status(200).json({
            message: "Login successful",

            token,

            user: {
                id: user._id,
                name: user.name,
                username: user.username,
                role: user.role,
            },
        });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            message: "Server error during login",
        });
    }
};

// ========================================
// CHANGE PASSWORD
// ========================================

const changePassword = async (req, res) => {
    try {
        const {
            currentPassword,
            newPassword,
            confirmPassword,
        } = req.body;

        // ========================================
        // CHECK LOGIN
        // ========================================

        if (!req.user || !req.user.id) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }

        // ========================================
        // CHECK REQUIRED FIELDS
        // ========================================

        if (
            !currentPassword ||
            !newPassword ||
            !confirmPassword
        ) {
            return res.status(400).json({
                message:
                    "Current password, new password and confirm password are required",
            });
        }

        // ========================================
        // CHECK NEW PASSWORD
        // ========================================

        if (newPassword.length < 6) {
            return res.status(400).json({
                message:
                    "New password must be at least 6 characters long",
            });
        }

        // ========================================
        // CONFIRM PASSWORD
        // ========================================

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                message:
                    "New password and confirm password do not match",
            });
        }

        // ========================================
        // FIND LOGGED-IN USER
        // ========================================

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found",
            });
        }

        // ========================================
        // OWNER ONLY
        // ========================================

        if (user.role !== "owner") {
            return res.status(403).json({
                message:
                    "Only the owner can change the owner password",
            });
        }

        // ========================================
        // CHECK ACTIVE ACCOUNT
        // ========================================

        if (!user.isActive) {
            return res.status(403).json({
                message: "This account is inactive",
            });
        }

        // ========================================
        // VERIFY CURRENT PASSWORD
        // ========================================

        const isCurrentPasswordValid =
            await bcrypt.compare(
                currentPassword,
                user.password
            );

        if (!isCurrentPasswordValid) {
            return res.status(401).json({
                message:
                    "Current password is incorrect",
            });
        }

        // ========================================
        // PREVENT SAME PASSWORD
        // ========================================

        const isSamePassword =
            await bcrypt.compare(
                newPassword,
                user.password
            );

        if (isSamePassword) {
            return res.status(400).json({
                message:
                    "New password must be different from current password",
            });
        }

        // ========================================
        // HASH NEW PASSWORD
        // ========================================

        const hashedPassword =
            await bcrypt.hash(
                newPassword,
                10
            );

        user.password =
            hashedPassword;

        await user.save();

        // ========================================
        // RESPONSE
        // ========================================

        return res.status(200).json({
            message:
                "Password changed successfully",
        });

    } catch (error) {
        console.error(
            "Change password error:",
            error
        );

        return res.status(500).json({
            message:
                "Server error while changing password",
        });
    }
};

// ========================================
// EXPORTS
// ========================================

module.exports = {
    login,
    changePassword,
};