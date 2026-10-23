const express = require("express");

const {
    createDailyEntry,
    getDailyEntries,
    getDailyEntryById,
    updateDailyEntry,
    deleteDailyEntry,
} = require("../controllers/dailyEntryController");

const {
    protect,
} = require("../middleware/authMiddleware");

const router = express.Router();


// ========================================
// CREATE
// STAFF + OWNER
// ========================================

router.post(
    "/",
    protect,
    createDailyEntry
);


// ========================================
// GET ALL
// OWNER = ALL
// STAFF = OWN
// ========================================

router.get(
    "/",
    protect,
    getDailyEntries
);


// ========================================
// GET ONE
// ========================================

router.get(
    "/:id",
    protect,
    getDailyEntryById
);


// ========================================
// UPDATE
// ========================================

router.put(
    "/:id",
    protect,
    updateDailyEntry
);


// ========================================
// DELETE
// ========================================

router.delete(
    "/:id",
    protect,
    deleteDailyEntry
);


module.exports = router;