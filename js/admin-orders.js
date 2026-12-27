/* =========================================
   SCENTORA ADMIN - ORDERS
========================================= */

const orderList = document.getElementById("orderList");
const orderTabs = document.getElementById("orderTabs");
const orderSearch = document.getElementById("orderSearch");

// The dashboard links here with ?status=pending, for example
const askedStatus = new URLSearchParams(window.location.search).get("status");
let currentStatus = STATUS_NAMES[askedStatus] ? askedStatus : "all";

function itemLine(item) {
    const recipe = item.blend
        ? [...item.blend.top, ...item.blend.heart, ...item.blend.base].join(", ")
        : "";
    const blend = item.blend ? `<small>Custom blend, ${safe(item.blend.size)} ml: ${safe(recipe)}</small>` : "";

    return `
        <tr>
            <td>${item.quantity} × ${safe(item.name)}${blend}</td>
            <td>${money(item.price * item.quantity)}</td>
        </tr>`;
}

function orderRow(order, isOpen) {
    const next = NEXT_STEP[order.status];
    const discount = order.discountAmount > 0
        ? `<tr><td>Promo code ${safe(order.promoCode)}</td><td>−${money(order.discountAmount)}</td></tr>`
        : "";
    const actions = next
        ? `<button type="button" class="btn btn-main" data-status="${next.status}">${next.label}</button>
           <button type="button" class="btn btn-danger" data-status="cancelled">Cancel order</button>`
        : `<p class="soft">This order is ${STATUS_NAMES[order.status].toLowerCase()}, so it can't be changed.</p>`;

    return `
        <details class="order" data-id="${safe(order._id)}" ${isOpen ? "open" : ""}>
            <summary>
                <span class="soft">${safe(order.orderNumber)}</span>
                <strong class="cut">${safe(order.user.name)}</strong>
                <span class="soft order-date">${shortDate(order.createdAt)}</span>
                <span class="order-total">${money(order.totalPrice)}</span>
                <span class="order-status"><span class="status is-${order.status}">${STATUS_NAMES[order.status]}</span></span>
            </summary>
            <div class="order-body">
                <div>
                    <h3>${countItems(order)}</h3>
                    <table class="lines">
                        ${order.items.map(itemLine).join("")}
                        ${discount}
                        <tr><td>Delivery</td><td>${money(order.deliveryFee)}</td></tr>
                        <tr class="sum"><td>Total, cash on delivery</td><td>${money(order.totalPrice)}</td></tr>
                    </table>
                </div>
                <div>
                    <h3>Deliver to</h3>
                    <address>
                        ${safe(order.user.name)}<br>
                        ${safe(order.deliveryAddress)}<br>
                        ${safe(order.contactPhone)}<br>
                        ${safe(order.user.email)}
                    </address>
                    <p class="soft">${order.paymentStatus === "paid" ? "Paid" : "Not paid yet"}</p>
                </div>
                <div class="order-actions">${actions}</div>
            </div>
        </details>`;
}

function showOrders() {
    const orders = getOrders();

    // Tabs, each with its number of orders
    orderTabs.innerHTML = ["all", ...Object.keys(STATUS_NAMES)].map((status) => {
        const count = status === "all" ? orders.length : orders.filter((order) => order.status === status).length;
        return `<button type="button" class="tab" data-tab="${status}" aria-pressed="${status === currentStatus}">
                    ${status === "all" ? "All" : STATUS_NAMES[status]} ${count}
                </button>`;
    }).join("");

    // Keep the orders that match the tab and the search
    const words = orderSearch.value.trim().toLowerCase();
    const matches = orders.filter((order) => {
        const text = `${order.orderNumber} ${order.user.name} ${order.user.email} ${order.contactPhone}`.toLowerCase();
        return (currentStatus === "all" || order.status === currentStatus) && text.includes(words);
    });

    if (orders.length === 0) {
        orderList.innerHTML = `
            <div class="empty">
                <h3>No orders yet</h3>
                <p class="soft">When a customer checks out, their order appears here.</p>
                <a href="shops.html" class="btn">Open the shop</a>
            </div>`;
        return;
    }
    if (matches.length === 0) {
        orderList.innerHTML = `
            <div class="empty">
                <h3>No matching orders</h3>
                <p class="soft">Try another status or clear the search.</p>
            </div>`;
        return;
    }

    // Remember which orders were open before drawing the list again
    const open = [...orderList.querySelectorAll("details[open]")].map((row) => row.dataset.id);
    orderList.innerHTML = matches.map((order) => orderRow(order, open.includes(order._id))).join("");
}

orderTabs.addEventListener("click", (event) => {
    const tab = event.target.closest("[data-tab]");
    if (!tab) return;
    currentStatus = tab.dataset.tab;
    showOrders();
    orderTabs.querySelector('[aria-pressed="true"]').focus();
});

orderList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-status]");
    if (!button) return;
    const id = button.closest(".order").dataset.id;
    if (moveOrder(id, button.dataset.status)) {
        showOrders();
        updateMenu();
    }
});

orderSearch.addEventListener("input", showOrders);
window.addEventListener("storage", showOrders);

showOrders();
