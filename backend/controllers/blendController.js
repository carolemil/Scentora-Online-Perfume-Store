const mongoose = require("mongoose");
const Blend = require("../models/Blend");
const { findRecipeProblem, getHarmony, getPrice } = require("../utils/perfumeLab");

const MAX_BLENDS = 20;

// Sends an error in the format from the API contract
const sendError = (res, statusCode, message) => {
    return res.status(statusCode).json({ success: false, message });
};

// Adds the price and harmony score to a saved blend.
// If its notes are no longer sold, both are null.
const withDetails = (blend) => {
    const available = findRecipeProblem(blend) === null;

    return {
        id: blend.id,
        name: blend.name,
        top: blend.top,
        heart: blend.heart,
        base: blend.base,
        size: blend.size,
        price: available ? getPrice(blend) : null,
        harmony: available ? getHarmony(blend) : null,
        createdAt: blend.createdAt
    };
};

// ---------- GET /api/blends ----------
const getMyBlends = async (req, res) => {
    const blends = await Blend.find({ user: req.user.id }).sort({ createdAt: -1 });

    return res.status(200).json({
        success: true,
        message: "Blends retrieved successfully",
        data: { blends: blends.map(withDetails) }
    });
};

// ---------- POST /api/blends ----------
const saveBlend = async (req, res) => {
    const { name, top, heart, base, size } = req.body || {};

    // Letters, numbers, spaces and hyphens only, up to 22 characters
    if (typeof name !== "string" || !/^[\p{L}\p{M}\p{N} -]{1,22}$/u.test(name.trim())) {
        return sendError(res, 400, "Name must be 1 to 22 letters, numbers, spaces or hyphens");
    }

    const recipe = { top, heart, base, size };
    const problem = findRecipeProblem(recipe);
    if (problem) {
        return sendError(res, 400, problem);
    }

    const count = await Blend.countDocuments({ user: req.user.id });
    if (count >= MAX_BLENDS) {
        return sendError(res, 400, `You can save up to ${MAX_BLENDS} blends. Delete one first.`);
    }

    // The owner is always the logged-in customer, never what the website sends
    const blend = await Blend.create({ user: req.user.id, name: name.trim(), ...recipe });

    return res.status(201).json({
        success: true,
        message: "Blend saved successfully",
        data: { blend: withDetails(blend) }
    });
};

// ---------- DELETE /api/blends/:id ----------
const deleteBlend = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
        return sendError(res, 400, "Invalid blend ID");
    }

    // Looking for the owner too means nobody can delete someone else's blend
    const blend = await Blend.findOneAndDelete({ _id: id, user: req.user.id });
    if (!blend) {
        return sendError(res, 404, "Blend not found");
    }

    return res.status(200).json({
        success: true,
        message: "Blend deleted successfully",
        data: {}
    });
};

module.exports = { getMyBlends, saveBlend, deleteBlend };
