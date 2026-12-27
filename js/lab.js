/* =========================================
   SCENTORA PERFUME LAB
   Used only by lab.html. It shares one thing with
   the shop: the "scentoraCart" bag in localStorage.

   The notes, prices and score rules are also in
   backend/utils/perfumeLab.js. If you change one, change both.
========================================= */

document.addEventListener("DOMContentLoaded", () => {
    const CART_KEY = "scentoraCart";
    const SAVED_KEY = "scentoraSavedBlends";
    const DRAFT_KEY = "scentoraLabDraft";
    const USER_KEY = "scentoraCurrentUser";
    const REDIRECT_KEY = "scentoraRedirectAfterLogin";
    const MAX_PER_LAYER = 2;
    const MAX_SAVED = 20;
    const EMPTY_COLOUR = "#EFE7DA";

    // =====================================
    // 1. DATA - change notes and prices here
    // =====================================

    // The scent wheel. Families next to each other blend most easily,
    // and the last one joins back to the first.
    const WHEEL = ["Fresh", "Citrus", "Fruity", "Floral", "Sweet", "Spicy", "Woody"];

    // Points for two notes, by how many steps apart their families are
    const POINTS = [85, 100, 80, 55];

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

    const LAYERS = ["top", "heart", "base"];

    // =====================================
    // 2. WHAT THE CUSTOMER HAS CHOSEN
    // =====================================
    const chosen = { top: [], heart: [], base: [] };
    let size = SIZES[1];
    let currentTip = null;

    const byId = (id) => document.getElementById(id);

    // =====================================
    // 3. CALCULATIONS
    // =====================================
    const isComplete = (blend) => LAYERS.every((layer) => blend[layer].length > 0);

    // Steps between two families, going the short way round the wheel
    function stepsApart(familyA, familyB) {
        const gap = Math.abs(WHEEL.indexOf(familyA) - WHEEL.indexOf(familyB));
        return Math.min(gap, WHEEL.length - gap);
    }

    // Average points between every note in one layer and every note in another
    function layerScore(notesA, notesB) {
        let total = 0;
        notesA.forEach((a) => {
            notesB.forEach((b) => {
                total += POINTS[stepsApart(a.family, b.family)];
            });
        });
        return total / (notesA.length * notesB.length);
    }

    // Layers that are smelled together count more: top meets heart, heart meets base
    function harmonyOf(blend) {
        return Math.round(
            layerScore(blend.top, blend.heart) * 0.4 +
            layerScore(blend.heart, blend.base) * 0.4 +
            layerScore(blend.top, blend.base) * 0.2
        );
    }

    // Bottle price plus the notes, rounded to the nearest 50 EGP
    function priceOf(blend, bottle = size) {
        const notes = LAYERS.flatMap((layer) => blend[layer]);
        const notesPrice = notes.reduce((sum, note) => sum + note.price, 0);
        return Math.round((bottle.basePrice + notesPrice * bottle.scale) / 50) * 50;
    }

    // Tries swapping each chosen note for every other one, and keeps the best swap
    function findBestSwap() {
        const now = harmonyOf(chosen);
        let best = null;

        LAYERS.forEach((layer) => {
            chosen[layer].forEach((oldNote, position) => {
                NOTES[layer].forEach((newNote) => {
                    if (chosen[layer].includes(newNote)) return;

                    const notes = [...chosen[layer]];
                    notes[position] = newNote;
                    const score = harmonyOf({ ...chosen, [layer]: notes });

                    if (score >= now + 5 && (!best || score > best.score)) {
                        best = { layer, notes, oldNote, newNote, score };
                    }
                });
            });
        });

        return best;
    }

    function describe(score) {
        if (score >= 90) return "Beautifully balanced. These notes flow into each other.";
        if (score >= 78) return "Well matched, with a little contrast.";
        return "Bold and unusual. These notes stand out from each other.";
    }

    // =====================================
    // 4. BOTTLE DRAWING
    // =====================================

    // The average colour of a layer's notes
    function layerColour(layer) {
        const notes = chosen[layer];
        if (notes.length === 0) return EMPTY_COLOUR;

        const average = [1, 3, 5].map((start) => {
            const sum = notes.reduce((total, note) => total + parseInt(note.colour.slice(start, start + 2), 16), 0);
            return Math.round(sum / notes.length).toString(16).padStart(2, "0");
        });
        return `#${average.join("")}`;
    }

    function bottleSVG() {
        return `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 220" width="170" height="220" role="img" aria-label="Your perfume bottle">
                <defs>
                    <linearGradient id="labLiquid" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0.08" stop-color="${layerColour("top")}"/>
                        <stop offset="0.5" stop-color="${layerColour("heart")}"/>
                        <stop offset="0.92" stop-color="${layerColour("base")}"/>
                    </linearGradient>
                </defs>
                <rect x="60" y="6" width="50" height="40" rx="5" fill="#AD8754"/>
                <rect x="66" y="6" width="7" height="40" fill="#C9A878"/>
                <rect x="70" y="46" width="30" height="14" fill="#E9DDCB"/>
                <path d="M46 60H124Q152 60 152 88V192Q152 212 132 212H38Q18 212 18 192V88Q18 60 46 60Z" fill="#FBF8F2" stroke="#C9B49A" stroke-width="2"/>
                <path d="M28 92H142V188Q142 202 128 202H42Q28 202 28 188Z" fill="url(#labLiquid)"/>
                <rect x="36" y="98" width="7" height="92" rx="3.5" fill="#FFFFFF" opacity="0.4"/>
                <rect x="50" y="128" width="70" height="40" rx="2" fill="#FFFDF8" stroke="#AD8754"/>
                <text x="85" y="145" text-anchor="middle" font-family="Georgia, serif" font-size="11" fill="#302219">scentora</text>
                <text x="85" y="159" text-anchor="middle" font-family="Arial, sans-serif" font-size="8" fill="#49352A">LAB · ${size.ml} ml</text>
            </svg>`;
    }

    // Changing only the colours lets the liquid fade smoothly
    function updateBottle() {
        const stops = document.querySelectorAll("#labBottle stop");
        LAYERS.forEach((layer, i) => stops[i].setAttribute("stop-color", layerColour(layer)));
        document.querySelector("#labBottle text:last-of-type").textContent = `LAB · ${size.ml} ml`;
    }

    // =====================================
    // 5. SHOWING EVERYTHING ON THE PAGE
    // =====================================
    function buildButtons() {
        LAYERS.forEach((layer) => {
            byId(`${layer}Notes`).innerHTML = NOTES[layer].map((note, i) => `
                <button type="button" class="lab-note" data-layer="${layer}" data-index="${i}" aria-pressed="false">
                    <span class="lab-dot" style="background:${note.colour}"></span>
                    <span>
                        <span class="lab-note-name">${note.name}</span>
                        <span class="lab-note-family">${note.family}</span>
                    </span>
                </button>`).join("");
        });

        byId("sizeOptions").innerHTML = SIZES.map((option, i) => `
            <button type="button" class="lab-size" data-size="${i}">${option.ml} ml</button>`).join("");
    }

    function update() {
        document.querySelectorAll(".lab-note").forEach((button) => {
            const { layer, index } = button.dataset;
            button.setAttribute("aria-pressed", String(chosen[layer].includes(NOTES[layer][index])));
        });
        document.querySelectorAll(".lab-size").forEach((button) => {
            button.setAttribute("aria-pressed", String(SIZES[button.dataset.size] === size));
        });

        updateBottle();

        const ready = isComplete(chosen);
        byId("addBlendButton").disabled = !ready;
        byId("saveBlendButton").disabled = !ready;
        byId("labAdded").textContent = "";

        currentTip = ready ? findBestSwap() : null;
        byId("labTip").hidden = !currentTip;

        if (!ready) {
            byId("harmonyScore").textContent = "–";
            byId("harmonyBar").style.width = "0";
            byId("harmonyText").textContent = "Choose at least one note from each layer.";
            byId("labPrice").textContent = "–";
            return;
        }

        const score = harmonyOf(chosen);
        byId("harmonyScore").textContent = `${score}%`;
        byId("harmonyBar").style.width = `${score}%`;
        byId("harmonyText").textContent = describe(score);
        byId("labPrice").textContent = `${priceOf(chosen).toLocaleString("en-US")} EGP`;

        if (currentTip) {
            byId("labTipText").textContent =
                `Swap ${currentTip.oldNote.name} for ${currentTip.newNote.name} to reach ${currentTip.score}%.`;
        }
    }

    // =====================================
    // 6. SHOPPING BAG
    // =====================================
    function readCart() {
        try {
            const saved = JSON.parse(localStorage.getItem(CART_KEY));
            return Array.isArray(saved) ? saved : [];
        } catch {
            return [];
        }
    }

    function updateBagCount() {
        const count = readCart().reduce((sum, item) => sum + (item.qty || item.quantity || 1), 0);
        byId("labBagCount").textContent = count;
    }

    // Keeps only letters, numbers, spaces and hyphens, because other
    // pages place the name straight into their HTML
    function cleanName(text) {
        const name = text.replace(/[^\p{L}\p{M}\p{N} -]/gu, "").replace(/\s+/g, " ").trim();
        return name || "My Signature";
    }

    function addToBag() {
        if (!isComplete(chosen)) return;

        const name = cleanName(byId("blendName").value);
        const recipe = LAYERS.map((layer) => chosen[layer].map((note) => note.name).sort());
        const id = `blend-${size.ml}-${recipe.flat().join("-")}-${name}`.replace(/\s+/g, "_");

        const cart = readCart();
        const existing = cart.find((item) => item.id === id);

        if (existing) {
            // The bag page may have saved the amount as "qty" as well
            const amount = (existing.qty || existing.quantity || 1) + 1;
            existing.quantity = amount;
            if (existing.qty) existing.qty = amount;
        } else {
            cart.push({
                id,
                name,
                brand: "Perfume Lab",
                price: priceOf(chosen),
                category: `Custom blend · ${size.ml} ml · ${recipe.flat().join(", ")}`,
                image: `data:image/svg+xml,${encodeURIComponent(bottleSVG().trim())}`,
                quantity: 1,
                blend: { top: recipe[0], heart: recipe[1], base: recipe[2], size: size.ml }
            });
        }

        const message = byId("labAdded");
        try {
            localStorage.setItem(CART_KEY, JSON.stringify(cart));
        } catch {
            message.textContent = "Your bag couldn't be saved. Please try again.";
            return;
        }

        updateBagCount();
        message.textContent = `${name} is in your bag. `;
        const link = document.createElement("a");
        link.href = "cart.html";
        link.textContent = "View bag";
        message.append(link);
    }

    // =====================================
    // 7. SAVED BLENDS
    // Saved in the browser for now, like the bag. When the site is connected
    // to the backend, only the two functions below need to use /api/blends.
    // =====================================
    function readJSON(store, key) {
        try {
            return JSON.parse(store.getItem(key));
        } catch {
            return null;
        }
    }

    const currentUser = () => readJSON(localStorage, USER_KEY);

    function readSaved() {
        const everyone = readJSON(localStorage, SAVED_KEY) || {};
        const mine = everyone[currentUser()?.email];
        return Array.isArray(mine) ? mine.filter((item) => item && item.name) : [];
    }

    function writeSaved(blends) {
        const everyone = readJSON(localStorage, SAVED_KEY) || {};
        everyone[currentUser().email] = blends;
        localStorage.setItem(SAVED_KEY, JSON.stringify(everyone));
    }

    // A blend as plain names, e.g. { top: ["Rose"] }, ready to be saved
    function toRecipe() {
        const recipe = { name: cleanName(byId("blendName").value), size: size.ml };
        LAYERS.forEach((layer) => { recipe[layer] = chosen[layer].map((note) => note.name).sort(); });
        return recipe;
    }

    // The opposite: turns saved names back into notes. Returns null if one no longer exists.
    function fromRecipe(recipe) {
        const bottle = SIZES.find((option) => option.ml === recipe?.size);
        const blend = {};

        for (const layer of LAYERS) {
            const names = Array.isArray(recipe?.[layer]) ? recipe[layer] : [];
            blend[layer] = names.map((name) => NOTES[layer].find((note) => note.name === name));
            if (blend[layer].includes(undefined)) return null;
        }
        return bottle && isComplete(blend) ? { blend, bottle } : null;
    }

    function openRecipe(recipe) {
        const found = fromRecipe(recipe);
        if (!found) return false;

        LAYERS.forEach((layer) => { chosen[layer] = found.blend[layer]; });
        size = found.bottle;
        byId("blendName").value = recipe.name;
        update();
        return true;
    }

    function saveBlend() {
        if (!isComplete(chosen)) return;
        const message = byId("labAdded");
        const recipe = toRecipe();

        // Not logged in: keep the mix safe, log in, then come back to it
        if (!currentUser()?.email) {
            try {
                sessionStorage.setItem(DRAFT_KEY, JSON.stringify(recipe));
                localStorage.setItem(REDIRECT_KEY, "lab.html");
            } catch {
                // Logging in still works, the mix just won't be remembered
            }
            window.location.href = "login.html";
            return;
        }

        const saved = readSaved();
        if (saved.some((item) => JSON.stringify(item) === JSON.stringify(recipe))) {
            message.textContent = "You've already saved this blend.";
            return;
        }
        if (saved.length >= MAX_SAVED) {
            message.textContent = `You can save up to ${MAX_SAVED} blends. Delete one first.`;
            return;
        }

        try {
            writeSaved([recipe, ...saved]);
        } catch {
            message.textContent = "Your blend couldn't be saved. Please try again.";
            return;
        }
        message.textContent = `${recipe.name} is saved to your blends.`;
        showSaved();
    }

    // Creates one element with text. Safer than innerHTML for names people type.
    function make(tag, text) {
        const element = document.createElement(tag);
        element.textContent = text;
        return element;
    }

    function showSaved() {
        const message = byId("savedMessage");
        const list = byId("savedList");
        list.replaceChildren();

        if (!currentUser()?.email) {
            message.textContent = "Log in to save your blends and come back to them later.";
            return;
        }

        const saved = readSaved();
        message.textContent = saved.length === 0
            ? "Nothing saved yet. Mix a perfume, then choose Save this blend."
            : "Open a blend to change it or add it to your bag.";

        saved.forEach((recipe, position) => {
            const found = fromRecipe(recipe);
            const card = document.createElement("article");
            card.className = "lab-saved-card";

            const notes = LAYERS.flatMap((layer) => recipe[layer] || []).join(", ");
            const details = found
                ? `${recipe.size} ml · ${priceOf(found.blend, found.bottle).toLocaleString("en-US")} EGP · ${harmonyOf(found.blend)}% harmony`
                : "One of these notes is no longer available.";
            card.append(make("h3", recipe.name), make("p", notes), make("p", details));

            const actions = document.createElement("div");
            actions.className = "lab-saved-actions";

            if (found) {
                const open = make("button", "Open");
                open.type = "button";
                open.setAttribute("aria-label", `Open ${recipe.name}`);
                open.addEventListener("click", () => {
                    openRecipe(recipe);
                    document.querySelector(".lab-container").scrollIntoView();
                });
                actions.append(open);
            }

            const remove = make("button", "Delete");
            remove.type = "button";
            remove.setAttribute("aria-label", `Delete ${recipe.name}`);
            remove.addEventListener("click", () => {
                if (!confirm(`Delete "${recipe.name}"?`)) return;
                writeSaved(readSaved().filter((item, i) => i !== position));
                showSaved();
            });
            actions.append(remove);

            card.append(actions);
            list.append(card);
        });
    }

    // After logging in, bring back the mix the customer was making
    function restoreDraft() {
        const draft = readJSON(sessionStorage, DRAFT_KEY);
        if (!draft) return;
        sessionStorage.removeItem(DRAFT_KEY);

        if (openRecipe(draft) && currentUser()?.email) {
            byId("labAdded").textContent = "Your mix is back. You can save it now.";
        }
    }

    // =====================================
    // 8. CLICKS
    // =====================================
    document.querySelector(".lab-layers").addEventListener("click", (event) => {
        const button = event.target.closest(".lab-note");
        if (!button) return;

        const { layer, index } = button.dataset;
        const note = NOTES[layer][index];

        if (chosen[layer].includes(note)) {
            chosen[layer] = chosen[layer].filter((item) => item !== note);
        } else {
            // A third note replaces the oldest one
            chosen[layer] = [...chosen[layer], note].slice(-MAX_PER_LAYER);
        }
        update();
    });

    byId("sizeOptions").addEventListener("click", (event) => {
        const button = event.target.closest(".lab-size");
        if (!button) return;
        size = SIZES[button.dataset.size];
        update();
    });

    byId("labTipButton").addEventListener("click", () => {
        if (!currentTip) return;
        chosen[currentTip.layer] = currentTip.notes;
        update();
        // The button may have just disappeared, so move on to the next step
        if (byId("labTip").hidden) byId("blendName").focus();
    });

    byId("surpriseButton").addEventListener("click", () => {
        LAYERS.forEach((layer) => {
            chosen[layer] = [NOTES[layer][Math.floor(Math.random() * NOTES[layer].length)]];
        });
        update();
    });

    byId("resetButton").addEventListener("click", () => {
        LAYERS.forEach((layer) => { chosen[layer] = []; });
        size = SIZES[1];
        byId("blendName").value = "";
        update();
    });

    byId("addBlendButton").addEventListener("click", addToBag);
    byId("saveBlendButton").addEventListener("click", saveBlend);

    // If the bag changes in another tab, keep the number right
    window.addEventListener("storage", updateBagCount);
    window.addEventListener("storage", showSaved);
    window.addEventListener("pageshow", updateBagCount);

    // =====================================
    // 9. START
    // =====================================
    buildButtons();
    byId("labBottle").innerHTML = bottleSVG();
    update();
    updateBagCount();
    showSaved();
    restoreDraft();
});
