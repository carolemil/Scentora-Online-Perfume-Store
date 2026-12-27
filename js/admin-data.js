/* =========================================
   SCENTORA ADMIN - SHARED DATA
   Loaded first on every admin page.

   Orders and promo codes are saved in the browser for now. When the site
   is connected to the backend, the functions in part 1 are the ones to
   change to /api/admin/orders and /api/admin/offers.
========================================= */

const ORDERS_KEY = "scentoraOrders";
const OFFERS_KEY = "scentora_offers";
const OVERRIDES_KEY = "scentora_admin_overrides";

const DEFAULT_OFFERS = [
    { code: "SCENT15", discount: 15, desc: "Welcome 15% Off" },
    { code: "LUXURY25", discount: 25, desc: "Selected Fragrances Special" }
];

// The path an order follows, and the button that moves it on
const NEXT_STEP = {
    pending: { status: "processing", label: "Start preparing" },
    processing: { status: "shipped", label: "Mark as shipped" },
    shipped: { status: "delivered", label: "Mark as delivered" }
};

const STATUS_NAMES = {
    pending: "Pending",
    processing: "Processing",
    shipped: "Shipped",
    delivered: "Delivered",
    cancelled: "Cancelled"
};

// =====================================
// 1. READING AND SAVING
// =====================================
function readList(key) {
    try {
        const list = JSON.parse(localStorage.getItem(key));
        return Array.isArray(list) ? list.filter(Boolean) : null;
    } catch {
        return null;
    }
}

function getOrders() {
    return readList(ORDERS_KEY) || [];
}

function getOffers() {
    return readList(OFFERS_KEY) || DEFAULT_OFFERS;
}

function saveOffers(offers) {
    localStorage.setItem(OFFERS_KEY, JSON.stringify(offers));
}

// Same rules as the backend: delivered means paid, and
// delivered or cancelled orders can't change any more
function changeOrderStatus(id, status) {
    const orders = getOrders();
    const order = orders.find((item) => item._id === id);
    if (!order || !NEXT_STEP[order.status]) return false;

    order.status = status;
    if (status === "delivered") order.paymentStatus = "paid";

    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    return true;
}

// The shop's fragrances, including the admin's additions and deletions
function countFragrances() {
    const original = typeof products !== "undefined" ? products : [];
    let changes = {};
    try {
        changes = JSON.parse(localStorage.getItem(OVERRIDES_KEY)) || {};
    } catch {
        // Unreadable changes are ignored
    }
    const deleted = (changes.deletedIds || []).map(String);
    return [...original, ...(changes.added || [])]
        .filter((item) => !deleted.includes(String(item.id))).length;
}

// =====================================
// 2. SMALL HELPERS
// =====================================
function money(amount) {
    return `${Number(amount || 0).toLocaleString("en-US")} EGP`;
}

function shortDate(date) {
    return new Date(date).toLocaleString("en-GB", {
        day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"
    });
}

// Customers type their own names and addresses, so never show them as HTML
function safe(text) {
    const codes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(text ?? "").replace(/[&<>"']/g, (letter) => codes[letter]);
}

function countItems(order) {
    const total = order.items.reduce((sum, item) => sum + item.quantity, 0);
    return `${total} ${total === 1 ? "item" : "items"}`;
}

// Asks first when the change can't be undone, then saves it
function moveOrder(id, status) {
    if (status === "cancelled" && !confirm("Cancel this order? This can't be undone.")) return false;
    if (status === "delivered" && !confirm("Mark as delivered and paid? This can't be undone.")) return false;
    return changeOrderStatus(id, status);
}

// =====================================
// 3. SIDE MENU
// =====================================
function updateMenu() {
    const waiting = getOrders().filter((order) => order.status === "pending").length;
    const badge = document.getElementById("pendingBadge");
    badge.textContent = waiting;
    badge.hidden = waiting === 0;
}

document.getElementById("logoutButton").addEventListener("click", () => {
    sessionStorage.removeItem("scentoraAdminLoggedIn");
    localStorage.removeItem("scentoraAdminLoggedIn");
    window.location.href = "admin-login.html";
});

// Save the starting codes once, so the cart and the admin use the same list
if (!readList(OFFERS_KEY)) saveOffers(DEFAULT_OFFERS);

updateMenu();
window.addEventListener("storage", updateMenu);
