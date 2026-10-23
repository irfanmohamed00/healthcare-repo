const express = require("express");

const {
    createDealerCredit,
    getDealerCredits,
    recordDealerPayment,

    editDealerCredit,
    deleteDealerCredit,

    editDealerPayment,
    deleteDealerPayment,
} = require("../controllers/dealerCreditController");

const {
    protect,
} = require("../middleware/authMiddleware");

const router = express.Router();


// ========================================
// CREATE DEALER CREDIT
// STAFF + OWNER
// ========================================

router.post(
    "/",
    protect,
    createDealerCredit
);


// ========================================
// GET DEALER CREDITS
// STAFF + OWNER
// ========================================

router.get(
    "/",
    protect,
    getDealerCredits
);


// ========================================
// EDIT DEALER CREDIT
// STAFF + OWNER
// ========================================

router.put(
    "/:id",
    protect,
    editDealerCredit
);


// ========================================
// DELETE DEALER CREDIT
// STAFF + OWNER
// ========================================

router.delete(
    "/:id",
    protect,
    deleteDealerCredit
);


// ========================================
// RECORD DEALER PAYMENT
// STAFF + OWNER
// ========================================

router.post(
    "/:id/payment",
    protect,
    recordDealerPayment
);


// ========================================
// EDIT DEALER PAYMENT
// STAFF + OWNER
// ========================================

router.put(
    "/:id/payment/:paymentId",
    protect,
    editDealerPayment
);


// ========================================
// DELETE DEALER PAYMENT
// OWNER ONLY
// ========================================

router.delete(
    "/:id/payment/:paymentId",
    protect,
    deleteDealerPayment
);


module.exports = router;