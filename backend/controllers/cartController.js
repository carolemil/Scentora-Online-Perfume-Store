const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const { DELIVERY_FEE } = require("../utils/storeSettings");
const { findBlendProblem, cleanBlend, getHarmony, getPrice } = require("../utils/perfumeLab");

// Blends are made to order, so they have a limit instead of a stock number
const MAX_BLEND_QUANTITY = 10;

// ---------- Small helpers used by the functions below ----------

// Sends an error in the format from the API contract
const sendError = (res, statusCode, message) => {
    return res.status(statusCode).json({ success: false, message });
};

// Sends the cart, with the totals before any promo code
const sendItems = (res, items, message) => {
    const subtotal = items.reduce((sum, item) => {
        const price = item.blend ? item.blend.price : item.product.price;
        return sum + price * item.quantity;
    }, 0);
    const deliveryFee = items.length > 0 ? DELIVERY_FEE : 0;

    return res.status(200).json({
        success: true,
        message,
        data: { items, subtotal, deliveryFee, totalPrice: subtotal + deliveryFee }
    });
};

// Looks up the latest product details, then sends the cart back
const sendCart = async (res, cart, message) => {
    await cart.populate("items.product", "name brand price image category stock");

    // Take out products an admin has deleted, and blends with discontinued notes
    const items = cart.items.filter((item) =>
        item.blend ? !findBlendProblem(item.blend) : item.product
    );
    if (items.length < cart.items.length) {
        cart.items = items;
        await cart.save();
    }

    const list = items.map((item) => {
        if (!item.blend) {
            return { id: item.id, product: item.product, quantity: item.quantity };
        }
        const blend = {
            ...item.blend.toObject(),
            price: getPrice(item.blend),
            harmony: getHarmony(item.blend)
        };
        return { id: item.id, blend, quantity: item.quantity };
    });

    return sendItems(res, list, message);
};

const isValidId = (id) => mongoose.isValidObjectId(id);
const isValidQuantity = (quantity) => Number.isInteger(quantity) && quantity >= 1;

// Finds an item by its product's ID or by its own ID
const findItem = (cart, id) => {
    return cart?.items.find((item) => item.product?.equals(id) || item._id.equals(id));
};

// Two blends are the same if every detail matches
const isSameBlend = (a, b) => {
    return ["name", "size", "top", "heart", "base"].every(
        (key) => String(a[key]) === String(b[key])
    );
};

// Returns a message if there isn't enough of a product, or too many of a blend
const findQuantityProblem = (quantity, product) => {
    if (product) {
        return quantity > product.stock ? `Only ${product.stock} in stock` : null;
    }
    return quantity > MAX_BLEND_QUANTITY
        ? `You can order up to ${MAX_BLEND_QUANTITY} of the same blend`
        : null;
};

// ---------- GET /api/cart ----------
const getCart = async (req, res) => {
    const cart = await Cart.findOne({ user: req.user.id });

    // A customer who has never added anything has no cart yet
    if (!cart) {
        return sendItems(res, [], "Cart is empty");
    }

    return sendCart(res, cart, "Cart retrieved successfully");
};

// ---------- POST /api/cart/add ----------
// Send { productId, quantity } for a product, or { blend, quantity } for a blend
const addToCart = async (req, res) => {
    const { productId, blend, quantity } = req.body || {};

    if (!isValidQuantity(quantity)) {
        return sendError(res, 400, "Quantity must be a positive whole number");
    }

    // 1. Work out what is being added
    let product = null;
    let newItem;

    if (blend) {
        const problem = findBlendProblem(blend);
        if (problem) {
            return sendError(res, 400, problem);
        }
        newItem = { blend: cleanBlend(blend), quantity };
    } else {
        if (!isValidId(productId)) {
            return sendError(res, 400, "Invalid product ID");
        }
        product = await Product.findById(productId);
        if (!product) {
            return sendError(res, 404, "Product not found");
        }
        newItem = { product: product._id, quantity };
    }

    // 2. Use the customer's cart, or start a new one
    let cart = await Cart.findOne({ user: req.user.id });
    if (!cart) {
        cart = new Cart({ user: req.user.id, items: [] });
    }

    // 3. If it's already in the cart, increase the quantity
    const existingItem = cart.items.find((item) =>
        product
            ? item.product?.equals(product._id)
            : item.blend && isSameBlend(item.blend, newItem.blend)
    );
    const newQuantity = existingItem ? existingItem.quantity + quantity : quantity;

    const problem = findQuantityProblem(newQuantity, product);
    if (problem) {
        return sendError(res, 400, problem);
    }

    if (existingItem) {
        existingItem.quantity = newQuantity;
    } else {
        cart.items.push(newItem);
    }

    await cart.save();
    return sendCart(res, cart, blend ? "Blend added to cart" : "Product added to cart");
};

// ---------- PUT /api/cart/update/:id ----------
const updateCartItem = async (req, res) => {
    const { id } = req.params;
    const { quantity } = req.body || {};

    if (!isValidId(id)) {
        return sendError(res, 400, "Invalid item ID");
    }
    if (!isValidQuantity(quantity)) {
        return sendError(res, 400, "Quantity must be a positive whole number");
    }

    const cart = await Cart.findOne({ user: req.user.id });
    const item = findItem(cart, id);
    if (!item) {
        return sendError(res, 404, "This item is not in your cart");
    }

    let product = null;
    if (!item.blend) {
        product = await Product.findById(item.product);
        if (!product) {
            return sendError(res, 404, "Product not found");
        }
    }

    const problem = findQuantityProblem(quantity, product);
    if (problem) {
        return sendError(res, 400, problem);
    }

    item.quantity = quantity;
    await cart.save();
    return sendCart(res, cart, "Cart updated successfully");
};

// ---------- DELETE /api/cart/remove/:id ----------
const removeFromCart = async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return sendError(res, 400, "Invalid item ID");
    }

    const cart = await Cart.findOne({ user: req.user.id });
    const item = findItem(cart, id);
    if (!item) {
        return sendError(res, 404, "This item is not in your cart");
    }

    // Keep every item except the one being removed
    cart.items = cart.items.filter((cartItem) => cartItem !== item);
    await cart.save();
    return sendCart(res, cart, "Item removed from cart");
};

// ---------- DELETE /api/cart/clear ----------
const clearCart = async (req, res) => {
    await Cart.updateOne({ user: req.user.id }, { items: [] });
    return sendItems(res, [], "Cart cleared successfully");
};

module.exports = {
    getCart,
    addToCart,
    updateCartItem,
    removeFromCart,
    clearCart
};
