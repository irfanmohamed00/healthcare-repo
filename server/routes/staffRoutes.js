const express = require("express");

const {
    createStaff,
    getStaff,
    editStaff,
    changeStaffPassword,
    toggleStaffStatus,
    deleteStaff,
} = require("../controllers/staffController");

const {
    protect,
    ownerOnly,
} = require("../middleware/authMiddleware");

const router = express.Router();

// ========================================
// CREATE STAFF
// OWNER ONLY
// ========================================

router.post(
    "/",
    protect,
    ownerOnly,
    createStaff
);

// ========================================
// GET ALL STAFF
// OWNER ONLY
// ========================================

router.get(
    "/",
    protect,
    ownerOnly,
    getStaff
);

// ========================================
// EDIT STAFF
// OWNER ONLY
// ========================================

router.put(
    "/:id",
    protect,
    ownerOnly,
    editStaff
);

// ========================================
// CHANGE STAFF PASSWORD
// OWNER ONLY
// ========================================

router.put(
    "/:id/password",
    protect,
    ownerOnly,
    changeStaffPassword
);

// ========================================
// ACTIVATE / DEACTIVATE STAFF
// OWNER ONLY
// ========================================

router.patch(
    "/:id/status",
    protect,
    ownerOnly,
    toggleStaffStatus
);

// ========================================
// DELETE STAFF
// OWNER ONLY
// ========================================

router.delete(
    "/:id",
    protect,
    ownerOnly,
    deleteStaff
);

module.exports = router;