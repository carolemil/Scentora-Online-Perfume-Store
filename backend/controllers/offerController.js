const mongoose = require("mongoose");
const Offer = require("../models/Offer");

// Sends an error in the format from the API contract
const sendError = (res, statusCode, message) => {
    return res.status(statusCode).json({ success: false, message });
};

// Checks the offer details. Returns a message if something is wrong.
const findProblem = ({ code, discount, desc, active }) => {
    if (typeof code !== "string" || !/^\S+$/.test(code)) {
        return "Promo code is required and can't contain spaces";
    }
    if (!Number.isInteger(discount) || discount < 1 || discount > 90) {
        return "Discount must be a whole number from 1 to 90";
    }
    if (typeof desc !== "string") {
        return "Description must be text";
    }
    if (typeof active !== "boolean") {
        return "Active must be true or false";
    }
    return null;
};

const cleanCode = (code) => (typeof code === "string" ? code.trim().toUpperCase() : code);

// MongoDB uses error code 11000 when a unique value already exists
const isDuplicate = (error) => error.code === 11000;

// ---------- GET /api/offers (public) ----------
const getActiveOffers = async (req, res) => {
    const offers = await Offer.find({ active: true }, "code discount desc");

    return res.status(200).json({
        success: true,
        message: "Offers retrieved successfully",
        data: { offers }
    });
};

// ---------- GET /api/admin/offers ----------
const getAllOffers = async (req, res) => {
    const offers = await Offer.find().sort({ createdAt: -1 });

    return res.status(200).json({
        success: true,
        message: "Offers retrieved successfully",
        data: { offers }
    });
};

// ---------- POST /api/admin/offers ----------
const createOffer = async (req, res) => {
    const { code, discount, desc = "", active = true } = req.body || {};
    const details = { code: cleanCode(code), discount, desc, active };

    const problem = findProblem(details);
    if (problem) {
        return sendError(res, 400, problem);
    }

    try {
        const offer = await Offer.create(details);
        return res.status(201).json({
            success: true,
            message: "Offer created successfully",
            data: { offer }
        });
    } catch (error) {
        if (isDuplicate(error)) {
            return sendError(res, 409, "This promo code already exists");
        }
        throw error;
    }
};

// ---------- PUT /api/admin/offers/:id ----------
const updateOffer = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
        return sendError(res, 400, "Invalid offer ID");
    }

    const offer = await Offer.findById(id);
    if (!offer) {
        return sendError(res, 404, "Offer not found");
    }

    // Anything that wasn't sent keeps its old value
    const {
        code = offer.code,
        discount = offer.discount,
        desc = offer.desc,
        active = offer.active
    } = req.body || {};
    const details = { code: cleanCode(code), discount, desc, active };

    const problem = findProblem(details);
    if (problem) {
        return sendError(res, 400, problem);
    }

    try {
        offer.set(details);
        await offer.save();
        return res.status(200).json({
            success: true,
            message: "Offer updated successfully",
            data: { offer }
        });
    } catch (error) {
        if (isDuplicate(error)) {
            return sendError(res, 409, "This promo code already exists");
        }
        throw error;
    }
};

// ---------- DELETE /api/admin/offers/:id ----------
const deleteOffer = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
        return sendError(res, 400, "Invalid offer ID");
    }

    const offer = await Offer.findByIdAndDelete(id);
    if (!offer) {
        return sendError(res, 404, "Offer not found");
    }

    return res.status(200).json({
        success: true,
        message: "Offer deleted successfully",
        data: {}
    });
};

module.exports = {
    getActiveOffers,
    getAllOffers,
    createOffer,
    updateOffer,
    deleteOffer
};
