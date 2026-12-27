const mongoose = require("mongoose");
const blendRecipeSchema = require("./blendRecipeSchema");

// A perfume a customer mixed in the Perfume Lab and saved.
// Only the recipe is saved. The price and harmony score are worked out
// each time, so they are always up to date.
const blendSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    { timestamps: true }
);

// Adds name, top, heart, base and size
blendSchema.add(blendRecipeSchema.obj);

module.exports = mongoose.model("Blend", blendSchema);
