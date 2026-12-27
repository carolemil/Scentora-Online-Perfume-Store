const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const { getMyBlends, saveBlend, deleteBlend } = require("../controllers/blendController");

const router = express.Router();

// Every blend route needs a logged-in customer
router.use(protect);

router.get("/", getMyBlends);
router.post("/", saveBlend);
router.delete("/:id", deleteBlend);

module.exports = router;
