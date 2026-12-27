const mongoose = require("mongoose");

// The recipe of a Perfume Lab blend. The Blend, Cart and Order models all use it.
const blendRecipeSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true, maxlength: 22 },
        top: { type: [String], required: true },
        heart: { type: [String], required: true },
        base: { type: [String], required: true },
        size: { type: Number, required: true } // ml
    },
    { _id: false }
);

module.exports = blendRecipeSchema;
