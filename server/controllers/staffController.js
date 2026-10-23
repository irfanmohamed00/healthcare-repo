const User = require("../models/User");
const bcrypt = require("bcryptjs");

// ========================================
// CREATE STAFF
// OWNER ONLY
// ========================================

const createStaff = async (req, res) => {
    try {
        const {
            name,
            username,
            password,
            branch,
        } = req.body;

        // ========================================
        // VALIDATION
        // ========================================

        if (
            !name ||
            !username ||
            !password ||
            !branch
        ) {
            return res.status(400).json({
                message:
                    "Name, username, password and branch are required",
            });
        }

        const cleanName =
            String(name).trim();

        const cleanUsername =
            String(username).trim();

        const cleanBranch =
            String(branch).trim();

        if (!cleanName) {
            return res.status(400).json({
                message:
                    "Staff name cannot be empty",
            });
        }

        if (!cleanUsername) {
            return res.status(400).json({
                message:
                    "Username cannot be empty",
            });
        }

        if (!cleanBranch) {
            return res.status(400).json({
                message:
                    "Branch cannot be empty",
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message:
                    "Password must be at least 6 characters",
            });
        }

        // ========================================
        // CHECK USERNAME
        // ========================================

        const existingUser =
            await User.findOne({
                username:
                    cleanUsername,
            });

        if (existingUser) {
            return res.status(400).json({
                message:
                    "Username already exists",
            });
        }

        // ========================================
        // HASH PASSWORD
        // ========================================

        const hashedPassword =
            await bcrypt.hash(
                password,
                10
            );

        // ========================================
        // CREATE STAFF
        // ========================================
        //
        // IMPORTANT:
        // Branch is stored directly as text.
        //
        // Example:
        // "Trichy"
        // "Chennai"
        // "Madurai"
        //
        // No Branch collection is required.
        // ========================================

        const staff =
            await User.create({
                name:
                    cleanName,

                username:
                    cleanUsername,

                password:
                    hashedPassword,

                role:
                    "staff",

                branch:
                    cleanBranch,

                isActive:
                    true,
            });

        return res.status(201).json({
            message:
                "Staff created successfully",

            staff: {
                id:
                    staff._id,

                name:
                    staff.name,

                username:
                    staff.username,

                role:
                    staff.role,

                branch:
                    staff.branch,

                isActive:
                    staff.isActive,
            },
        });

    } catch (error) {
        console.error(
            "Create staff error:",
            error
        );

        return res.status(500).json({
            message:
                "Server error while creating staff",

            error:
                error.message,
        });
    }
};

// ========================================
// GET ALL STAFF
// OWNER ONLY
// ========================================

const getStaff = async (
    req,
    res
) => {
    try {
        const staff =
            await User.find({
                role:
                    "staff",
            })
                .select(
                    "-password"
                )
                .sort({
                    createdAt:
                        -1,
                });

        return res.status(200).json({
            message:
                "Staff fetched successfully",

            staff,
        });

    } catch (error) {
        console.error(
            "Get staff error:",
            error
        );

        return res.status(500).json({
            message:
                "Server error while fetching staff",

            error:
                error.message,
        });
    }
};

// ========================================
// EDIT STAFF
// OWNER ONLY
// ========================================

const editStaff = async (
    req,
    res
) => {
    try {
        const {
            id,
        } = req.params;

        const {
            name,
            username,
            branch,
            isActive,
        } = req.body;

        // ========================================
        // FIND STAFF
        // ========================================

        const staff =
            await User.findOne({
                _id:
                    id,

                role:
                    "staff",
            });

        if (!staff) {
            return res.status(404).json({
                message:
                    "Staff member not found",
            });
        }

        // ========================================
        // UPDATE USERNAME
        // ========================================

        if (
            username !== undefined
        ) {
            const cleanUsername =
                String(
                    username
                ).trim();

            if (!cleanUsername) {
                return res.status(400).json({
                    message:
                        "Username cannot be empty",
                });
            }

            if (
                cleanUsername !==
                staff.username
            ) {
                const existingUser =
                    await User.findOne({
                        username:
                            cleanUsername,

                        _id: {
                            $ne:
                                id,
                        },
                    });

                if (existingUser) {
                    return res.status(400).json({
                        message:
                            "Username already exists",
                    });
                }

                staff.username =
                    cleanUsername;
            }
        }

        // ========================================
        // UPDATE NAME
        // ========================================

        if (
            name !== undefined
        ) {
            const cleanName =
                String(
                    name
                ).trim();

            if (!cleanName) {
                return res.status(400).json({
                    message:
                        "Staff name cannot be empty",
                });
            }

            staff.name =
                cleanName;
        }

        // ========================================
        // UPDATE BRANCH
        // ========================================
        //
        // Branch is simply stored as text.
        //
        // No Branch model.
        // No Branch collection.
        // No branch validation.
        // ========================================

        if (
            branch !== undefined
        ) {
            const cleanBranch =
                String(
                    branch
                ).trim();

            if (!cleanBranch) {
                return res.status(400).json({
                    message:
                        "Branch cannot be empty",
                });
            }

            staff.branch =
                cleanBranch;
        }

        // ========================================
        // UPDATE STATUS
        // ========================================

        if (
            isActive !== undefined
        ) {
            staff.isActive =
                Boolean(
                    isActive
                );
        }

        await staff.save();

        return res.status(200).json({
            message:
                "Staff updated successfully",

            staff: {
                id:
                    staff._id,

                name:
                    staff.name,

                username:
                    staff.username,

                role:
                    staff.role,

                branch:
                    staff.branch,

                isActive:
                    staff.isActive,
            },
        });

    } catch (error) {
        console.error(
            "Edit staff error:",
            error
        );

        return res.status(500).json({
            message:
                "Server error while editing staff",

            error:
                error.message,
        });
    }
};

// ========================================
// CHANGE STAFF PASSWORD
// OWNER ONLY
// ========================================

const changeStaffPassword =
    async (
        req,
        res
    ) => {
        try {
            const {
                id,
            } = req.params;

            const {
                password,
            } = req.body;

            if (
                !password ||
                password.length < 6
            ) {
                return res.status(400).json({
                    message:
                        "Password must be at least 6 characters",
                });
            }

            const staff =
                await User.findOne({
                    _id:
                        id,

                    role:
                        "staff",
                });

            if (!staff) {
                return res.status(404).json({
                    message:
                        "Staff member not found",
                });
            }

            const hashedPassword =
                await bcrypt.hash(
                    password,
                    10
                );

            staff.password =
                hashedPassword;

            await staff.save();

            return res.status(200).json({
                message:
                    "Staff password changed successfully",
            });

        } catch (error) {
            console.error(
                "Change staff password error:",
                error
            );

            return res.status(500).json({
                message:
                    "Server error while changing staff password",

                error:
                    error.message,
            });
        }
    };

// ========================================
// TOGGLE STAFF STATUS
// OWNER ONLY
// ========================================

const toggleStaffStatus =
    async (
        req,
        res
    ) => {
        try {
            const {
                id,
            } = req.params;

            const staff =
                await User.findOne({
                    _id:
                        id,

                    role:
                        "staff",
                });

            if (!staff) {
                return res.status(404).json({
                    message:
                        "Staff member not found",
                });
            }

            staff.isActive =
                !staff.isActive;

            await staff.save();

            return res.status(200).json({
                message:
                    staff.isActive
                        ? "Staff account activated"
                        : "Staff account deactivated",

                isActive:
                    staff.isActive,
            });

        } catch (error) {
            console.error(
                "Toggle staff status error:",
                error
            );

            return res.status(500).json({
                message:
                    "Server error while changing staff status",

                error:
                    error.message,
            });
        }
    };

// ========================================
// DELETE STAFF
// OWNER ONLY
// ========================================

const deleteStaff = async (
    req,
    res
) => {
    try {
        const {
            id,
        } = req.params;

        const staff =
            await User.findOne({
                _id:
                    id,

                role:
                    "staff",
            });

        if (!staff) {
            return res.status(404).json({
                message:
                    "Staff member not found",
            });
        }

        await User.findByIdAndDelete(
            id
        );

        return res.status(200).json({
            message:
                "Staff deleted successfully",
        });

    } catch (error) {
        console.error(
            "Delete staff error:",
            error
        );

        return res.status(500).json({
            message:
                "Server error while deleting staff",

            error:
                error.message,
        });
    }
};

// ========================================
// EXPORT
// ========================================

module.exports = {
    createStaff,
    getStaff,
    editStaff,
    changeStaffPassword,
    toggleStaffStatus,
    deleteStaff,
};