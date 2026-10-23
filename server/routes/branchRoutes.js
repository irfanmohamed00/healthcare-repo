const express = require("express");

const {
    getBranches,
    createBranch,
} = require("../controllers/branchController");

const router = express.Router();

// ========================================
// GET ACTIVE BRANCHES
// ========================================

router.get(
    "/",
    getBranches
);

// ========================================
// CREATE BRANCH
// ========================================

router.post(
    "/",
    createBranch
);

module.exports = router;