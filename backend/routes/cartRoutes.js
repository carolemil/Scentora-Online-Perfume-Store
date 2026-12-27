const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const {
    getCart,
    addToCart,
    updateCartItem,
    removeFromCart,
    clearCart
} = require("../controllers/cartController");

const router = express.Router();

// Every cart route needs a logged-in customer
router.use(protect);

// ":id" can be a product's ID or a cart item's ID (blends have no product ID)
router.get("/", getCart);
router.post("/add", addToCart);
router.put("/update/:id", updateCartItem);
router.delete("/remove/:id", removeFromCart);
router.delete("/clear", clearCart);

module.exports = router;
