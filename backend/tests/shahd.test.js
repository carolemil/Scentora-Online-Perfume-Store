// Checks the cart, orders, admin, promo codes and Perfume Lab with the REAL database.
// Run it from the backend folder:  node tests/shahd.test.js
//
// It needs the .env file, User.js and authMiddleware.js.
// Until models/Product.js exists, it uses a temporary copy, so run it again after that.
// It makes its own test customers, products and codes, and deletes them at the end.
// It does not need the routes in app.js, because it starts its own small server.

require("dotenv").config();

const fs = require("fs");
const path = require("path");

if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    console.log("MONGO_URI or JWT_SECRET is missing. Check your .env file.");
    process.exit(1);
}

const express = require("express");
const mongoose = require("mongoose");

// If Mariam's Product.js isn't here yet, use a simple model with the same
// fields as the API contract. This only happens inside this test.
const usingTemporaryProduct = !fs.existsSync(path.join(__dirname, "../models/Product.js"));
if (usingTemporaryProduct) {
    const text = { type: String, required: true };
    const number = { type: Number, required: true, min: 0 };
    const TemporaryProduct = mongoose.model("Product", new mongoose.Schema({
        name: text, brand: text, description: text, category: text, image: text,
        price: number, stock: number
    }, { timestamps: true }));

    const Module = require("module");
    const realLoad = Module._load;
    Module._load = (file, ...rest) =>
        file.endsWith("models/Product") ? TemporaryProduct : realLoad(file, ...rest);
}

const connectDB = require("../config/db");
const errorMiddleware = require("../middleware/errorMiddleware");
const generateToken = require("../utils/generateToken");
const Blend = require("../models/Blend");
const Cart = require("../models/Cart");
const Offer = require("../models/Offer");
const Order = require("../models/Order");
const Product = require("../models/Product");
const User = require("../models/User");

const app = express();
app.use(express.json());
app.use("/api/cart", require("../routes/cartRoutes"));
app.use("/api/orders", require("../routes/orderRoutes"));
app.use("/api/offers", require("../routes/offerRoutes"));
app.use("/api/blends", require("../routes/blendRoutes"));
app.use("/api/admin", require("../routes/adminRoutes"));
app.use(errorMiddleware);

const runId = Date.now().toString(36).toUpperCase();
const delivery = { deliveryAddress: "12 Test Street, Cairo", contactPhone: "01000000000" };
const recipe = { name: "Test Blend", top: ["Mint"], heart: ["Lavender"], base: ["Oud"], size: 50 };

let address;
let passed = 0;
let failed = 0;

// Prints PASS or FAIL
const check = (name, isRight, details = "") => {
    if (isRight) {
        passed++;
        console.log(`PASS  ${name}`);
    } else {
        failed++;
        console.log(`FAIL  ${name}  ${details}`);
    }
};

// Sends a request like the website would, as the given user
const send = async (user, method, url, body) => {
    const headers = { "Content-Type": "application/json" };
    if (user) headers.Authorization = `Bearer ${generateToken(user.id)}`;

    const response = await fetch(address + url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
    });
    const result = await response.json();
    return { code: response.status, message: result.message, data: result.data };
};

const stockOf = async (product) => (await Product.findById(product.id)).stock;

const runChecks = async ({ mona, omar, admin, rose, oud }) => {
    let r;

    // ----- Cart -----
    r = await send(null, "GET", "/api/cart");
    check("Cart: must be logged in", r.code === 401, r.message);

    r = await send(mona, "POST", "/api/cart/add", { productId: rose.id, quantity: 1 });
    check("Cart: add a product", r.code === 200 && r.data.items.length === 1, r.message);

    r = await send(mona, "POST", "/api/cart/add", { productId: rose.id, quantity: 1 });
    check("Cart: adding it again increases the quantity", r.data?.items[0].quantity === 2, r.message);

    r = await send(mona, "POST", "/api/cart/add", { productId: rose.id, quantity: 99 });
    check("Cart: more than the stock is rejected", r.code === 400, r.message);

    r = await send(mona, "POST", "/api/cart/add", { blend: { ...recipe, price: 1 }, quantity: 1 });
    const blendItem = r.data?.items.find((item) => item.blend);
    check("Cart: add a blend, at the real price", blendItem?.blend.price === 1700, r.message);

    r = await send(mona, "PUT", `/api/cart/update/${blendItem?.id}`, { quantity: 2 });
    check("Cart: update a quantity", r.code === 200, r.message);
    check("Cart: totals are correct", r.data?.subtotal === 5400 && r.data?.totalPrice === 5475, JSON.stringify(r.data));

    r = await send(omar, "GET", "/api/cart");
    check("Cart: customers have separate carts", r.data?.items.length === 0, r.message);

    // ----- Checkout -----
    r = await send(omar, "POST", "/api/orders/checkout", delivery);
    check("Checkout: an empty cart is rejected", r.code === 400, r.message);

    r = await send(mona, "POST", "/api/orders/checkout", { ...delivery, promoCode: "NOT-REAL" });
    check("Checkout: a wrong promo code is rejected", r.code === 400, r.message);

    // Break the last step on purpose. The transaction must undo everything.
    const realUpdateOne = Cart.updateOne;
    Cart.updateOne = () => Promise.reject(new Error("Test failure"));
    r = await send(mona, "POST", "/api/orders/checkout", delivery);
    Cart.updateOne = realUpdateOne;
    const leftovers = await Order.countDocuments({ user: mona._id });
    check(
        "Checkout: if it fails halfway, nothing is saved",
        r.code === 500 && leftovers === 0 && (await stockOf(rose)) === 5,
        r.message
    );

    r = await send(mona, "POST", "/api/orders/checkout", { ...delivery, promoCode: `T${runId}`, totalPrice: 1 });
    const order = r.data?.order;
    check("Checkout: order placed", r.code === 201, r.message);
    check(
        "Checkout: 10% off the products only, plus 75 delivery",
        order?.discountAmount === 540 && order?.totalPrice === 4935,
        JSON.stringify(order)
    );
    check("Checkout: stock goes down", (await stockOf(rose)) === 3);

    r = await send(mona, "GET", "/api/cart");
    check("Checkout: the cart is emptied", r.data?.items.length === 0, r.message);

    // ----- Viewing orders -----
    r = await send(mona, "GET", "/api/orders/my-orders");
    check("Orders: the customer sees their order", r.data?.orders.length === 1, r.message);

    r = await send(omar, "GET", `/api/orders/${order?._id}`);
    check("Orders: another customer can't open it", r.code === 403, r.message);

    // ----- Admin -----
    r = await send(mona, "GET", "/api/admin/orders");
    check("Admin: customers are blocked", r.code === 403, r.message);

    r = await send(admin, "GET", "/api/admin/orders");
    const seen = r.data?.orders.find((item) => item._id === order?._id);
    check("Admin: sees the order and the customer's name", seen?.user?.name === "Test Mona", r.message);

    const before = (await send(admin, "GET", "/api/admin/stats")).data;
    r = await send(admin, "PUT", `/api/admin/orders/${order?._id}/status`, { status: "delivered" });
    check("Admin: delivered marks the order as paid", r.data?.order.paymentStatus === "paid", r.message);

    const after = (await send(admin, "GET", "/api/admin/stats")).data;
    check("Admin: revenue goes up", after?.totalRevenue >= before?.totalRevenue + 4935, JSON.stringify(after));

    await send(omar, "POST", "/api/cart/add", { productId: oud.id, quantity: 2 });
    r = await send(omar, "POST", "/api/orders/checkout", delivery);
    const second = r.data?.order?._id;
    const stockAfterOrder = await stockOf(oud);
    r = await send(admin, "PUT", `/api/admin/orders/${second}/status`, { status: "cancelled" });
    check(
        "Admin: cancelling returns the stock",
        r.code === 200 && stockAfterOrder === 1 && (await stockOf(oud)) === 3,
        r.message
    );

    r = await send(admin, "PUT", `/api/admin/orders/${second}/status`, { status: "cancelled" });
    check("Admin: an order can't be cancelled twice", r.code === 400, r.message);

    // ----- Promo codes -----
    r = await send(admin, "POST", "/api/admin/offers", { code: `X${runId}`, discount: 20 });
    const offerId = r.data?.offer?._id;
    check("Offers: add a code", r.code === 201, r.message);

    r = await send(admin, "POST", "/api/admin/offers", { code: `x${runId}`, discount: 30 });
    check("Offers: the same code twice is rejected", r.code === 409, r.message);

    await send(admin, "PUT", `/api/admin/offers/${offerId}`, { active: false });
    r = await send(null, "GET", "/api/offers");
    check(
        "Offers: a switched-off code is hidden from customers",
        r.code === 200 && !r.data.offers.some((offer) => offer.code === `X${runId}`),
        r.message
    );

    r = await send(admin, "DELETE", `/api/admin/offers/${offerId}`);
    check("Offers: delete a code", r.code === 200, r.message);

    // ----- Perfume Lab -----
    r = await send(mona, "POST", "/api/blends", recipe);
    const blendId = r.data?.blend.id;
    check("Lab: save a blend", r.code === 201 && r.data.blend.harmony === 94, r.message);

    r = await send(omar, "DELETE", `/api/blends/${blendId}`);
    check("Lab: another customer can't delete it", r.code === 404, r.message);

    r = await send(mona, "DELETE", `/api/blends/${blendId}`);
    check("Lab: the owner can delete it", r.code === 200, r.message);
};

const run = async () => {
    await connectDB();
    const server = app.listen(0);
    address = `http://localhost:${server.address().port}`;

    const users = [];
    const products = [];

    try {
        // Make sure "unique" rules are ready before testing them
        await Promise.all([Cart.init(), Offer.init()]);

        for (const [name, role] of [["Mona", "customer"], ["Omar", "customer"], ["Admin", "admin"]]) {
            users.push(await User.create({
                name: `Test ${name}`,
                email: `test-${name}-${runId}@example.com`,
                password: "Password123",
                role
            }));
        }
        for (const [name, price, stock] of [["Rose", 1000, 5], ["Oud", 2000, 3]]) {
            products.push(await Product.create({
                name: `Test ${name} ${runId}`,
                brand: "Scentora",
                description: "Made by the test, safe to delete",
                price,
                category: "unisex",
                image: "assets/images/in1.jpg",
                stock
            }));
        }
        await Offer.create({ code: `T${runId}`, discount: 10 });

        const [mona, omar, admin] = users;
        const [rose, oud] = products;
        await runChecks({ mona, omar, admin, rose, oud });
    } catch (error) {
        failed++;
        console.log("STOPPED:", error.message);
    } finally {
        // Delete only what this test made
        const userIds = users.map((user) => user._id);
        const productIds = products.map((product) => product._id);
        await Order.deleteMany({ user: { $in: userIds } });
        await Cart.deleteMany({ user: { $in: userIds } });
        await Blend.deleteMany({ user: { $in: userIds } });
        await Offer.deleteMany({ code: { $in: [`T${runId}`, `X${runId}`] } });
        await Product.deleteMany({ _id: { $in: productIds } });
        await User.deleteMany({ _id: { $in: userIds } });

        server.close();
        await mongoose.disconnect();
    }

    console.log(`\n${passed} passed, ${failed} failed`);
    if (usingTemporaryProduct) {
        console.log("Product.js isn't here yet, so a temporary copy was used. Run this again once it is.");
    }
    process.exitCode = failed > 0 ? 1 : 0;
};

run();
