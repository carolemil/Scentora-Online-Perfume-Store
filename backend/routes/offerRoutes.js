const express = require("express");
const { getActiveOffers } = require("../controllers/offerController");

const router = express.Router();

// Public: the cart page shows these codes to everyone
router.get("/", getActiveOffers);

module.exports = router;
