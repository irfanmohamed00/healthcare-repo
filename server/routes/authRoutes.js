const express = require("express");

const {
    login,
    changePassword,
} = require("../controllers/authController");

const {
    protect,
    ownerOnly,
} = require("../middleware/authMiddleware");

const router = express.Router();


// ========================================
// LOGIN
// POST /api/auth/login
// ========================================

router.post(
    "/login",
    login
);


// ========================================
// CHANGE OWNER PASSWORD
// PUT /api/auth/change-password
// ========================================

router.put(
    "/change-password",
    protect,
    ownerOnly,
    changePassword
);


module.exports = router;