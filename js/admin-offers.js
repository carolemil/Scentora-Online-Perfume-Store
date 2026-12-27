/* =========================================
   SCENTORA ADMIN - PROMO CODES
========================================= */

const offerList = document.getElementById("offerList");
const offerForm = document.getElementById("offerForm");
const codeInput = document.getElementById("offerCode");
const discountInput = document.getElementById("offerDiscount");
const descInput = document.getElementById("offerDesc");
const offerError = document.getElementById("offerError");

// The code being edited, or null when adding a new one
let editing = null;

function showOffers() {
    const offers = getOffers();

    if (offers.length === 0) {
        offerList.innerHTML = `
            <div class="empty">
                <h3>No promo codes</h3>
                <p class="soft">Add one with the form, and customers can use it at checkout.</p>
            </div>`;
        return;
    }

    offerList.innerHTML = offers.map((offer) => {
        const isOn = offer.active !== false;
        return `
            <div class="code-row ${isOn ? "" : "is-off"}" data-code="${safe(offer.code)}">
                <span class="code-off">${safe(offer.discount)}%</span>
                <div>
                    <p class="code-name cut">${safe(offer.code)}</p>
                    <p class="soft cut">${safe(offer.desc || "No description")}</p>
                </div>
                <button type="button" class="switch" role="switch" aria-checked="${isOn}" data-action="switch"
                    aria-label="${safe(offer.code)} is ${isOn ? "on" : "off"}">${isOn ? "On" : "Off"}</button>
                <div class="row-actions">
                    <button type="button" class="btn" data-action="edit">Edit</button>
                    <button type="button" class="btn btn-danger" data-action="delete">Delete</button>
                </div>
            </div>`;
    }).join("");
}

function setForm(offer) {
    editing = offer ? offer.code : null;
    codeInput.value = offer ? offer.code : "";
    discountInput.value = offer ? offer.discount : "";
    descInput.value = offer ? offer.desc || "" : "";
    offerError.textContent = "";

    document.getElementById("offerFormTitle").textContent = offer ? `Edit ${offer.code}` : "New promo code";
    document.getElementById("saveOffer").textContent = offer ? "Save changes" : "Add code";
    document.getElementById("cancelOffer").hidden = !offer;
}

offerList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const code = button.closest(".code-row").dataset.code;
    const offers = getOffers();
    const offer = offers.find((item) => item.code === code);
    if (!offer) return;

    if (button.dataset.action === "switch") {
        offer.active = offer.active === false;
        saveOffers(offers);
        showOffers();
        offerList.querySelector(`[data-code="${CSS.escape(code)}"] .switch`).focus();
    }
    if (button.dataset.action === "edit") {
        setForm(offer);
        codeInput.focus();
    }
    if (button.dataset.action === "delete" && confirm(`Delete promo code "${code}"?`)) {
        saveOffers(offers.filter((item) => item.code !== code));
        if (editing === code) setForm(null);
        showOffers();
    }
});

offerForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const code = codeInput.value.trim().toUpperCase();
    const discount = Number(discountInput.value);
    const desc = descInput.value.trim();
    const offers = getOffers();

    // The same rules as the backend
    if (!/^\S+$/.test(code)) {
        offerError.textContent = "Enter a code without spaces, such as SCENT20.";
        codeInput.focus();
        return;
    }
    if (!Number.isInteger(discount) || discount < 1 || discount > 90) {
        offerError.textContent = "Enter a whole number from 1 to 90.";
        discountInput.focus();
        return;
    }
    if (offers.some((offer) => offer.code === code && offer.code !== editing)) {
        offerError.textContent = `${code} already exists. Edit it, or choose another code.`;
        codeInput.focus();
        return;
    }

    const existing = offers.find((offer) => offer.code === editing);
    if (existing) {
        Object.assign(existing, { code, discount, desc });
    } else {
        offers.push({ code, discount, desc, active: true });
    }

    saveOffers(offers);
    setForm(null);
    showOffers();
});

document.getElementById("cancelOffer").addEventListener("click", () => setForm(null));
window.addEventListener("storage", showOffers);

showOffers();
