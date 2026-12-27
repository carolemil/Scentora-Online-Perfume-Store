// The Perfume Lab rules: notes, prices and the harmony score.
// js/lab.js on the website has the same lists. If you change one, change both.

// The scent wheel. Families next to each other blend most easily,
// and the last one joins back to the first.
const WHEEL = ["Fresh", "Citrus", "Fruity", "Floral", "Sweet", "Spicy", "Woody"];

// Points for two notes, by how many steps apart their families are
const POINTS = [85, 100, 80, 55];

const MAX_PER_LAYER = 2;
const LAYERS = ["top", "heart", "base"];

// "price" is what the note adds to a 50 ml bottle, in EGP
const NOTES = {
    top: [
        { name: "Bergamot", family: "Citrus", colour: "#D9C75A", price: 100 },
        { name: "Mandarin", family: "Citrus", colour: "#EE9A4D", price: 50 },
        { name: "Green Apple", family: "Fruity", colour: "#A9C46C", price: 50 },
        { name: "Mint", family: "Fresh", colour: "#8CC7A8", price: 50 },
        { name: "Sea Salt", family: "Fresh", colour: "#9DC3D1", price: 100 },
        { name: "Pink Pepper", family: "Spicy", colour: "#D98484", price: 100 }
    ],
    heart: [
        { name: "Rose", family: "Floral", colour: "#DB8FA0", price: 200 },
        { name: "Jasmine", family: "Floral", colour: "#F0DFA6", price: 200 },
        { name: "Orange Blossom", family: "Floral", colour: "#F3C79A", price: 150 },
        { name: "Lavender", family: "Fresh", colour: "#A99BCB", price: 100 },
        { name: "Peach", family: "Fruity", colour: "#F2AE8C", price: 100 },
        { name: "Cinnamon", family: "Spicy", colour: "#B5683F", price: 100 }
    ],
    base: [
        { name: "Vanilla", family: "Sweet", colour: "#E6CD9A", price: 150 },
        { name: "Amber", family: "Sweet", colour: "#C98A3B", price: 200 },
        { name: "Sandalwood", family: "Woody", colour: "#BC9670", price: 250 },
        { name: "Oud", family: "Woody", colour: "#6A4430", price: 350 },
        { name: "Vetiver", family: "Woody", colour: "#8C8B5C", price: 200 },
        { name: "Leather", family: "Spicy", colour: "#80503A", price: 200 }
    ]
};

// "scale" makes the notes cost less or more in smaller or bigger bottles
const SIZES = [
    { ml: 30, basePrice: 800, scale: 0.7 },
    { ml: 50, basePrice: 1200, scale: 1 },
    { ml: 100, basePrice: 1900, scale: 1.5 }
];

// Turns note names, e.g. ["Rose"], into full note details
const getNotes = (blend, layer) =>
    blend[layer].map((name) => NOTES[layer].find((note) => note.name === name));

// Checks a recipe. Returns a message if something is wrong.
const findRecipeProblem = (blend) => {
    for (const layer of LAYERS) {
        const names = blend[layer];

        if (!Array.isArray(names) || names.length < 1 || names.length > MAX_PER_LAYER) {
            return `Choose 1 or ${MAX_PER_LAYER} ${layer} notes`;
        }
        if (new Set(names).size !== names.length) {
            return `The same ${layer} note was chosen twice`;
        }
        if (getNotes(blend, layer).includes(undefined)) {
            return `Unknown ${layer} note`;
        }
    }

    if (!SIZES.some((size) => size.ml === blend.size)) {
        return "Unknown bottle size";
    }
    return null;
};

// Checks a whole blend: its name and its recipe
const findBlendProblem = (blend) => {
    // Letters, numbers, spaces and hyphens only, up to 22 characters
    if (typeof blend.name !== "string" || !/^[\p{L}\p{M}\p{N} -]{1,22}$/u.test(blend.name.trim())) {
        return "Name must be 1 to 22 letters, numbers, spaces or hyphens";
    }
    return findRecipeProblem(blend);
};

// Keeps only the details we expect, with the notes in alphabetical order,
// so the same mix always looks the same. Use it after findBlendProblem.
const cleanBlend = ({ name, top, heart, base, size }) => ({
    name: name.trim(),
    top: [...top].sort(),
    heart: [...heart].sort(),
    base: [...base].sort(),
    size
});

// Steps between two families, going the short way round the wheel
const stepsApart = (familyA, familyB) => {
    const gap = Math.abs(WHEEL.indexOf(familyA) - WHEEL.indexOf(familyB));
    return Math.min(gap, WHEEL.length - gap);
};

// Average points between every note in one layer and every note in another
const layerScore = (notesA, notesB) => {
    let total = 0;
    for (const a of notesA) {
        for (const b of notesB) {
            total += POINTS[stepsApart(a.family, b.family)];
        }
    }
    return total / (notesA.length * notesB.length);
};

// Layers that are smelled together count more
const getHarmony = (blend) => {
    const [top, heart, base] = LAYERS.map((layer) => getNotes(blend, layer));
    return Math.round(
        layerScore(top, heart) * 0.4 +
        layerScore(heart, base) * 0.4 +
        layerScore(top, base) * 0.2
    );
};

// Bottle price plus the notes, rounded to the nearest 50 EGP
const getPrice = (blend) => {
    const size = SIZES.find((option) => option.ml === blend.size);
    const notes = LAYERS.flatMap((layer) => getNotes(blend, layer));
    const notesPrice = notes.reduce((sum, note) => sum + note.price, 0);
    return Math.round((size.basePrice + notesPrice * size.scale) / 50) * 50;
};

module.exports = { findRecipeProblem, findBlendProblem, cleanBlend, getHarmony, getPrice };
