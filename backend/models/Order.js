const mongoose = require("mongoose");
const blendRecipeSchema = require("./blendRecipeSchema");

// One product (or Perfume Lab blend) in the order.
// Name and price are copied here, so old orders stay the same
// even if the product is changed or deleted later.
const orderItemSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            // A product is needed unless this line is a custom blend
            required: function () {
                return !this.blend;
            }
        },
        // The full recipe, so the shop knows how to make it
        blend: { type: blendRecipeSchema },
        name: { type: String, required: true },
        price: { type: Number, required: true, min: 0 },
        quantity: {
            type: Number,
            required: true,
            min: [1, "Quantity must be at least 1"],
            validate: {
                validator: Number.isInteger,
                message: "Quantity must be a whole number"
            }
        }
    },
    { _id: false }
);

const orderSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        items: {
            type: [orderItemSchema],
            validate: {
                validator: (items) => items.length > 0,
                message: "An order must have at least one item"
            }
        },

        // ----- Money (all calculated by the backend) -----
        // totalPrice = subtotal - discountAmount + deliveryFee
        // The promo code never reduces the delivery fee.
        subtotal: { type: Number, required: true, min: 0 },
        promoCode: { type: String, default: null },
        discountAmount: { type: Number, default: 0, min: 0 },
        deliveryFee: { type: Number, required: true, min: 0 },
        totalPrice: { type: Number, required: true, min: 0 },

        // ----- Payment -----
        paymentMethod: { type: String, enum: ["COD"], default: "COD" },
        paymentStatus: {
            type: String,
            enum: ["pending", "paid"],
            default: "pending"
        },

        // ----- Progress of the order -----
        status: {
            type: String,
            enum: ["pending", "processing", "shipped", "delivered", "cancelled"],
            default: "pending"
        },

        // ----- Delivery details -----
        deliveryAddress: { type: String, required: true, trim: true },
        contactPhone: { type: String, required: true, trim: true }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Order", orderSchema);
