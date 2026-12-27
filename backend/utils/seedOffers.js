// Adds the shop's first promo codes to the database.
// Run it once from the backend folder:  node utils/seedOffers.js
// It is safe to run again: codes that already exist are left alone.

require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Offer = require("../models/Offer");

const firstOffers = [
    { code: "SCENT15", discount: 15, desc: "Welcome 15% Off" },
    { code: "LUXURY25", discount: 25, desc: "Selected Fragrances Special" }
];

const seedOffers = async () => {
    await connectDB();

    try {
        for (const offer of firstOffers) {
            if (await Offer.findOne({ code: offer.code })) {
                console.log(`${offer.code} already exists`);
            } else {
                await Offer.create(offer);
                console.log(`${offer.code} added`);
            }
        }
    } catch (error) {
        console.error("Could not add the promo codes:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

seedOffers();
