const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const {
    checkout,
    getMyOrders,
    getOrderById
} = require("../controllers/orderController");

const router = express.Router();

// Every order route needs a logged-in user
router.use(protect);

router.post("/checkout", checkout);
router.get("/my-orders", getMyOrders);

// Keep this last: "/:id" matches anything, including "my-orders"
router.get("/:id", getOrderById);

module.exports = router;
