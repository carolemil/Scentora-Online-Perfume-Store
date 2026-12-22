const mongoose = require("mongoose");

// A promo code, e.g. SCENT15 = 15% off the products (not the delivery fee)
const offerSchema = new mongoose.Schema(
    {
        code: {
            type: String,
            required: true,
            unique: true,
            uppercase: true,
            trim: true
        },
        // Percentage off, same limits as the admin offers page
        discount: { type: Number, required: true, min: 1, max: 90 },
        desc: { type: String, default: "", trim: true },
        active: { type: Boolean, default: true }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Offer", offerSchema);
