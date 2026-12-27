const mongoose = require("mongoose");
const Order = require("../models/Order");
const Offer = require("../models/Offer");
const Product = require("../models/Product");
const User = require("../models/User");

const ALLOWED_STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"];
const ACTIVE_STATUSES = ["pending", "processing", "shipped"];

// Sends an error in the format from the API contract
const sendError = (res, statusCode, message) => {
    return res.status(statusCode).json({ success: false, message });
};

// ---------- GET /api/admin/orders ----------
const getAllOrders = async (req, res) => {
    // Every order, newest first, with the customer's name and email
    const orders = await Order.find()
        .sort({ createdAt: -1 })
        .populate("user", "name email");

    return res.status(200).json({
        success: true,
        message: "Orders retrieved successfully",
        data: { orders }
    });
};

// ---------- PUT /api/admin/orders/:id/status ----------
const updateOrderStatus = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
        return sendError(res, 400, "Invalid order ID");
    }
    if (!ALLOWED_STATUSES.includes(status)) {
        return sendError(res, 400, `Status must be one of: ${ALLOWED_STATUSES.join(", ")}`);
    }

    const session = await mongoose.startSession();
    try {
        let order;
        let problem;

        // All or nothing: the status and the stock change together
        await session.withTransaction(async () => {
            problem = null;
            order = await Order.findById(id).session(session);

            if (!order) {
                problem = [404, "Order not found"];
                return;
            }
            // Finished orders can't change, so stock is never returned twice
            if (!ACTIVE_STATUSES.includes(order.status)) {
                problem = [400, `This order is already ${order.status} and can't be changed`];
                return;
            }

            order.status = status;

            // Cash on delivery: delivered means the customer has paid
            if (status === "delivered") {
                order.paymentStatus = "paid";
            }

            // Cancelled: put the perfumes back in stock
            if (status === "cancelled") {
                for (const item of order.items) {
                    // Perfume Lab blends are made to order, so they have no stock
                    if (item.blend) continue;

                    await Product.updateOne(
                        { _id: item.product },
                        { $inc: { stock: item.quantity } },
                        { session }
                    );
                }
            }

            await order.save({ session });
        });

        if (problem) {
            return sendError(res, problem[0], problem[1]);
        }

        return res.status(200).json({
            success: true,
            message: `Order marked as ${status}`,
            data: { order }
        });
    } finally {
        await session.endSession();
    }
};

// ---------- GET /api/admin/stats ----------
const getStats = async (req, res) => {
    // Ask the database for all the numbers at the same time
    const [
        totalProducts,
        totalCustomers,
        totalOrders,
        activeOrders,
        pendingOrders,
        deliveredOrders,
        activeOffers,
        revenue
    ] = await Promise.all([
        Product.countDocuments(),
        User.countDocuments({ role: "customer" }),
        Order.countDocuments(),
        Order.countDocuments({ status: { $in: ACTIVE_STATUSES } }),
        Order.countDocuments({ status: "pending" }),
        Order.countDocuments({ status: "delivered" }),
        Offer.countDocuments({ active: true }),
        // Add up totalPrice, but only for orders that have been paid
        Order.aggregate([
            { $match: { paymentStatus: "paid" } },
            { $group: { _id: null, total: { $sum: "$totalPrice" } } }
        ])
    ]);

    return res.status(200).json({
        success: true,
        message: "Statistics retrieved successfully",
        data: {
            totalProducts,
            totalCustomers,
            totalOrders,
            activeOrders,
            pendingOrders,
            deliveredOrders,
            activeOffers,
            // No paid orders yet means there is nothing to add up
            totalRevenue: revenue.length > 0 ? revenue[0].total : 0
        }
    });
};

module.exports = {
    getAllOrders,
    updateOrderStatus,
    getStats
};
