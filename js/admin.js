/* =========================================
   SCENTORA ADMIN - DASHBOARD
========================================= */

function showDashboard() {
    const orders = getOrders();
    const withStatus = (status) => orders.filter((order) => order.status === status);

    // Order stages
    ["pending", "processing", "shipped", "delivered"].forEach((status) => {
        document.getElementById(`${status}Count`).textContent = withStatus(status).length;
    });

    // Orders waiting for the admin, oldest first
    const waiting = withStatus("pending").reverse();
    const list = document.getElementById("todoList");

    if (waiting.length === 0) {
        list.innerHTML = orders.length === 0
            ? `<div class="empty">
                   <h3>No orders yet</h3>
                   <p class="soft">When a customer checks out, their order appears here.</p>
                   <a href="shops.html" class="btn">Open the shop</a>
               </div>`
            : `<div class="empty">
                   <h3>You're all caught up</h3>
                   <p class="soft">No new orders are waiting to be prepared.</p>
                   <a href="admin-orders.html" class="btn">See all orders</a>
               </div>`;
    } else {
        list.innerHTML = waiting.slice(0, 6).map((order) => `
            <div class="todo-row">
                <div>
                    <p><strong>${safe(order.user.name)}</strong></p>
                    <p class="soft">${safe(order.items.map((item) => `${item.quantity} × ${item.name}`).join(", "))}</p>
                </div>
                <strong>${money(order.totalPrice)}</strong>
                <button type="button" class="btn btn-main" data-id="${safe(order._id)}">Start preparing</button>
            </div>`).join("");
    }

    const extra = waiting.length - 6;
    document.getElementById("todoMore").hidden = extra <= 0;
    document.getElementById("todoMore").textContent = `See ${extra} more in Orders`;

    // Shop numbers. Revenue only counts orders that have been paid.
    const paid = orders.filter((order) => order.paymentStatus === "paid");
    const revenue = paid.reduce((sum, order) => sum + order.totalPrice, 0);
    const activeOffers = getOffers().filter((offer) => offer.active !== false).length;

    document.getElementById("revenue").textContent = money(revenue);
    document.getElementById("orderCount").textContent = orders.length;
    document.getElementById("fragranceCount").textContent = countFragrances();
    document.getElementById("offerCount").textContent = activeOffers;
}

document.getElementById("todoList").addEventListener("click", (event) => {
    const button = event.target.closest("[data-id]");
    if (!button) return;
    moveOrder(button.dataset.id, "processing");
    showDashboard();
    updateMenu();
});

// Refresh when coming back to this tab, or when another tab changes something
window.addEventListener("focus", showDashboard);
window.addEventListener("storage", showDashboard);

showDashboard();
