const mongoose = require("mongoose");
const blendRecipeSchema = require("./blendRecipeSchema");

// One line in the cart: a shop product OR a Perfume Lab blend, and how many
const cartItemSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        // A product is needed unless this line is a custom blend
        required: function () {
            return !this.blend;
        }
    },
    blend: { type: blendRecipeSchema },
    quantity: {
        type: Number,
        required: true,
        min: [1, "Quantity must be at least 1"],
        validate: {
            validator: Number.isInteger,
            message: "Quantity must be a whole number"
        }
    }
});

// The whole cart: who owns it, and the list of items
const cartSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true
        },
        items: [cartItemSchema]
    },
    { timestamps: true }
);

module.exports = mongoose.model("Cart", cartSchema);
