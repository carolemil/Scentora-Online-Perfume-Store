const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Product = require("../models/Product");

// ---------- Small helpers used by the functions below ----------

// Sends an error in the format from the API contract
const sendError = (res, statusCode, message) => {
    return res.status(statusCode).json({ success: false, message });
};

// Sends the cart back with full product details instead of only IDs
const sendCart = async (res, cart, message) => {
    await cart.populate("items.product", "name brand price image category stock");

    // If an admin deleted a product from the shop, take it out of the cart too
    const items = cart.items.filter((item) => item.product !== null);
    if (items.length < cart.items.length) {
        cart.items = items;
        await cart.save();
    }

    return res.status(200).json({
        success: true,
        message,
        data: { items }
    });
};

const isValidId = (id) => mongoose.isValidObjectId(id);
const isValidQuantity = (quantity) => Number.isInteger(quantity) && quantity >= 1;

// ---------- GET /api/cart ----------
const getCart = async (req, res) => {
    const cart = await Cart.findOne({ user: req.user.id });

    // A customer who has never added anything has no cart yet
    if (!cart) {
        return res.status(200).json({
            success: true,
            message: "Cart is empty",
            data: { items: [] }
        });
    }

    return sendCart(res, cart, "Cart retrieved successfully");
};

// ---------- POST /api/cart/add ----------
const addToCart = async (req, res) => {
    const { productId, quantity } = req.body || {};

    if (!isValidId(productId)) {
        return sendError(res, 400, "Invalid product ID");
    }
    if (!isValidQuantity(quantity)) {
        return sendError(res, 400, "Quantity must be a positive whole number");
    }

    const product = await Product.findById(productId);
    if (!product) {
        return sendError(res, 404, "Product not found");
    }

    // Use the customer's cart, or start a new one
    let cart = await Cart.findOne({ user: req.user.id });
    if (!cart) {
        cart = new Cart({ user: req.user.id, items: [] });
    }

    // Is this product already in the cart?
    const existingItem = cart.items.find((item) => item.product.equals(productId));
    const newQuantity = existingItem ? existingItem.quantity + quantity : quantity;

    if (newQuantity > product.stock) {
        return sendError(res, 400, `Only ${product.stock} in stock`);
    }

    if (existingItem) {
        existingItem.quantity = newQuantity;
    } else {
        cart.items.push({ product: productId, quantity });
    }

    await cart.save();
    return sendCart(res, cart, "Product added to cart");
};

// ---------- PUT /api/cart/update/:productId ----------
const updateCartItem = async (req, res) => {
    const { productId } = req.params;
    const { quantity } = req.body || {};

    if (!isValidId(productId)) {
        return sendError(res, 400, "Invalid product ID");
    }
    if (!isValidQuantity(quantity)) {
        return sendError(res, 400, "Quantity must be a positive whole number");
    }

    const cart = await Cart.findOne({ user: req.user.id });
    const item = cart?.items.find((cartItem) => cartItem.product.equals(productId));
    if (!item) {
        return sendError(res, 404, "Product is not in your cart");
    }

    const product = await Product.findById(productId);
    if (!product) {
        return sendError(res, 404, "Product not found");
    }
    if (quantity > product.stock) {
        return sendError(res, 400, `Only ${product.stock} in stock`);
    }

    item.quantity = quantity;
    await cart.save();
    return sendCart(res, cart, "Cart updated successfully");
};

// ---------- DELETE /api/cart/remove/:productId ----------
const removeFromCart = async (req, res) => {
    const { productId } = req.params;

    if (!isValidId(productId)) {
        return sendError(res, 400, "Invalid product ID");
    }

    const cart = await Cart.findOne({ user: req.user.id });
    const item = cart?.items.find((cartItem) => cartItem.product.equals(productId));
    if (!item) {
        return sendError(res, 404, "Product is not in your cart");
    }

    // Keep every item except the one being removed
    cart.items = cart.items.filter((cartItem) => !cartItem.product.equals(productId));
    await cart.save();
    return sendCart(res, cart, "Product removed from cart");
};

// ---------- DELETE /api/cart/clear ----------
const clearCart = async (req, res) => {
    await Cart.updateOne({ user: req.user.id }, { items: [] });

    return res.status(200).json({
        success: true,
        message: "Cart cleared successfully",
        data: { items: [] }
    });
};

module.exports = {
    getCart,
    addToCart,
    updateCartItem,
    removeFromCart,
    clearCart
};
