const Branch = require("../models/Branch");

// ========================================
// GET ACTIVE BRANCHES
// ========================================

const getBranches = async (req, res) => {
    try {
        const branches = await Branch.find({
            isActive: true,
        })
            .sort({
                name: 1,
            });

        return res.status(200).json({
            message: "Branches fetched successfully",
            branches,
        });

    } catch (error) {
        console.error(
            "Get branches error:",
            error
        );

        return res.status(500).json({
            message:
                "Server error while fetching branches",
        });
    }
};

// ========================================
// CREATE BRANCH
// OWNER ONLY
// ========================================

const createBranch = async (req, res) => {
    try {
        const {
            name,
            type,
        } = req.body;

        if (!name || !type) {
            return res.status(400).json({
                message:
                    "Branch name and type are required",
            });
        }

        const branchName =
            name.trim();

        const branchType =
            type.trim();

        const existingBranch =
            await Branch.findOne({
                name: {
                    $regex: `^${branchName.replace(
                        /[.*+?^${}()|[\]\\]/g,
                        "\\$&"
                    )}$`,
                    $options: "i",
                },
            });

        if (existingBranch) {
            return res.status(400).json({
                message:
                    "Branch already exists",
            });
        }

        const branch =
            await Branch.create({
                name: branchName,
                type: branchType,
                isActive: true,
            });

        return res.status(201).json({
            message:
                "Branch created successfully",
            branch,
        });

    } catch (error) {
        console.error(
            "Create branch error:",
            error
        );

        return res.status(500).json({
            message:
                "Server error while creating branch",
        });
    }
};

// ========================================
// EXPORT
// ========================================

module.exports = {
    getBranches,
    createBranch,
};