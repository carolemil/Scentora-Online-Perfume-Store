const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Order = require("../models/Order");
const Offer = require("../models/Offer");
const Product = require("../models/Product");

const { DELIVERY_FEE } = require("../utils/storeSettings");
const { findBlendProblem, getPrice } = require("../utils/perfumeLab");

// Sends an error in the format from the API contract
const sendError = (res, statusCode, message) => {
    return res.status(statusCode).json({ success: false, message });
};

// An error we expect, e.g. "Your cart is empty".
// Throwing it during checkout cancels everything done so far.
const checkoutError = (statusCode, message) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

// Does all the checkout work. Everything here uses the same "session",
// so MongoDB saves all of the changes or none of them.
const placeOrder = async (userId, details, session) => {
    // 1. Get the cart, with the latest product details from the database
    const cart = await Cart.findOne({ user: userId })
        .session(session)
        .populate("items.product");

    if (!cart || cart.items.length === 0) {
        throw checkoutError(400, "Your cart is empty");
    }

    // 2. Check every product and blend, and add up the price
    let subtotal = 0;
    const orderItems = [];

    for (const { product, blend, quantity } of cart.items) {
        // Perfume Lab blends are made to order, so they have no stock
        if (blend) {
            if (findBlendProblem(blend)) {
                throw checkoutError(400, `${blend.name} uses a note that is no longer available. Please review your cart.`);
            }

            const price = getPrice(blend);
            subtotal += price * quantity;
            orderItems.push({ blend, name: blend.name, price, quantity });
            continue;
        }

        if (!product) {
            throw checkoutError(400, "A product in your cart is no longer available. Please review your cart.");
        }
        if (quantity > product.stock) {
            throw checkoutError(400, `Only ${product.stock} of ${product.name} left in stock`);
        }

        subtotal += product.price * quantity;
        orderItems.push({
            product: product._id,
            name: product.name,
            price: product.price,
            quantity
        });
    }

    // 3. Promo code: takes money off the products only, never the delivery fee
    let discountAmount = 0;
    if (details.promoCode) {
        const offer = await Offer.findOne({
            code: details.promoCode,
            active: true
        }).session(session);

        if (!offer) {
            throw checkoutError(400, "Invalid promo code");
        }
        discountAmount = Math.round(subtotal * (offer.discount / 100));
    }

    // 4. Save the order
    const [order] = await Order.create(
        [
            {
                user: userId,
                items: orderItems,
                subtotal,
                promoCode: details.promoCode,
                discountAmount,
                deliveryFee: DELIVERY_FEE,
                totalPrice: subtotal - discountAmount + DELIVERY_FEE,
                deliveryAddress: details.deliveryAddress,
                contactPhone: details.contactPhone
            }
        ],
        { session }
    );

    // 5. Reduce the stock, but only if there is still enough
    for (const item of orderItems) {
        if (item.blend) continue;

        const result = await Product.updateOne(
            { _id: item.product, stock: { $gte: item.quantity } },
            { $inc: { stock: -item.quantity } },
            { session }
        );
        if (result.modifiedCount === 0) {
            throw checkoutError(400, `${item.name} just sold out`);
        }
    }

    // 6. Empty the cart
    await Cart.updateOne({ _id: cart._id }, { items: [] }, { session });

    return order;
};

// ---------- POST /api/orders/checkout ----------
const checkout = async (req, res) => {
    const body = req.body || {};

    // Turns anything that isn't text into an empty string
    const cleanText = (value) => (typeof value === "string" ? value.trim() : "");

    const details = {
        deliveryAddress: cleanText(body.deliveryAddress),
        contactPhone: cleanText(body.contactPhone),
        promoCode: cleanText(body.promoCode).toUpperCase() || null
    };

    if (details.deliveryAddress.length < 5) {
        return sendError(res, 400, "Please enter your full delivery address");
    }
    if (details.contactPhone.length < 8) {
        return sendError(res, 400, "Please enter a valid phone number");
    }

    const session = await mongoose.startSession();
    try {
        let order;
        // If anything inside fails, MongoDB undoes all of it
        await session.withTransaction(async () => {
            order = await placeOrder(req.user.id, details, session);
        });

        return res.status(201).json({
            success: true,
            message: "Order placed successfully",
            data: { order }
        });
    } catch (error) {
        if (error.statusCode) {
            return sendError(res, error.statusCode, error.message);
        }
        throw error; // unexpected problem: the error middleware handles it
    } finally {
        await session.endSession();
    }
};

// ---------- GET /api/orders/my-orders ----------
const getMyOrders = async (req, res) => {
    // Only this customer's orders, newest first
    const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });

    return res.status(200).json({
        success: true,
        message: "Orders retrieved successfully",
        data: { orders }
    });
};

// ---------- GET /api/orders/:id ----------
const getOrderById = async (req, res) => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
        return sendError(res, 400, "Invalid order ID");
    }

    const order = await Order.findById(id);
    if (!order) {
        return sendError(res, 404, "Order not found");
    }

    // Customers can only open their own orders. Admins can open any order.
    const isOwner = order.user.equals(req.user.id);
    const isAdmin = req.user.role === "admin";
    if (!isOwner && !isAdmin) {
        return sendError(res, 403, "You are not allowed to view this order");
    }

    // Add the customer's name and email for the order page
    await order.populate("user", "name email");

    return res.status(200).json({
        success: true,
        message: "Order retrieved successfully",
        data: { order }
    });
};

module.exports = {
    checkout,
    getMyOrders,
    getOrderById
};
