const express = require("express");
const { protect, adminOnly } = require("../middleware/authMiddleware");
const {
    getAllOrders,
    updateOrderStatus,
    getStats
} = require("../controllers/adminController");
const {
    getAllOffers,
    createOffer,
    updateOffer,
    deleteOffer
} = require("../controllers/offerController");

const router = express.Router();

// Every admin route needs a logged-in admin
router.use(protect, adminOnly);

// Dashboard
router.get("/stats", getStats);

// Orders
router.get("/orders", getAllOrders);
router.put("/orders/:id/status", updateOrderStatus);

// Promo codes
router.get("/offers", getAllOffers);
router.post("/offers", createOffer);
router.put("/offers/:id", updateOffer);
router.delete("/offers/:id", deleteOffer);

module.exports = router;
