const mongoose = require("mongoose");

// A perfume a customer mixed in the Perfume Lab.
// Only the recipe is saved. The price and harmony score are worked out
// each time, so they are always up to date.
const blendSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        name: { type: String, required: true, trim: true, maxlength: 22 },
        top: { type: [String], required: true },
        heart: { type: [String], required: true },
        base: { type: [String], required: true },
        size: { type: Number, required: true }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Blend", blendSchema);
