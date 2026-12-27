let cart = JSON.parse(localStorage.getItem('scentoraCart')) || [];
let activeDiscount = 0;
let activePromoCode = '';

// Check localStorage first, fall back to static products.js
function getCatalog() {
  return typeof products !== 'undefined' ? products : [];
}

function getAvailableOffers() {
  const saved = JSON.parse(localStorage.getItem('scentora_offers'));
  if (Array.isArray(saved)) {
    return saved.filter(o => o && o.code && o.active !== false);
  }
  return [
    { code: 'SCENT15', discount: 15 },
    { code: 'LUXURY25', discount: 25 }
  ];
}

function getCurrentUser() {
  const raw = localStorage.getItem('scentoraCurrentUser');
  if (!raw || raw === 'null' || raw === 'false' || raw === 'undefined') {
    return null;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

// Toggle nav auth links and auto-fill delivery fields if logged in
function syncAuthUI() {
  const user = getCurrentUser();
  const loginLink = document.querySelector('.login-link');
  const joinBtn = document.querySelector('.nav-actions .nav-button');

  if (loginLink) {
    if (user) {
      loginLink.textContent = 'Log Out';
      loginLink.href = '#';
      loginLink.onclick = (e) => {
        e.preventDefault();
        localStorage.removeItem('scentoraCurrentUser');
        window.location.reload();
      };
    } else {
      loginLink.textContent = 'Login';
      loginLink.href = 'login.html';
      loginLink.onclick = null;
    }
  }

  if (joinBtn) {
    joinBtn.style.display = user ? 'none' : 'inline-block';
  }

  if (user && typeof user === 'object') {
    const nameField = document.getElementById('cust-name');
    const emailField = document.getElementById('cust-email');
    const phoneField = document.getElementById('cust-phone');

    if (nameField && !nameField.value && user.name) {
      nameField.value = user.name;
    }
    if (emailField && !emailField.value && user.email) {
      emailField.value = user.email;
    }
    if (phoneField && !phoneField.value && user.phone) {
      phoneField.value = user.phone;
    }
  }
}

function saveAndRender() {
  localStorage.setItem('scentoraCart', JSON.stringify(cart));
  renderCart();
  renderRecommendations();
}

function addSuggestedItem(productId) {
  const catalog = getCatalog();
  const product = catalog.find(item => String(item.id) === String(productId));
  if (!product) return;

  const existing = cart.find(item => String(item.id) === String(productId) || item.name === product.name);
  if (existing) {
    const updated = (existing.qty || existing.quantity || 1) + 1;
    existing.qty = updated;
    existing.quantity = updated;
  } else {
    cart.push({
      ...product,
      id: String(product.id),
      brand: product.brand || 'Scentora',
      qty: 1,
      quantity: 1
    });
  }
  saveAndRender();
}

function updateQty(index, change) {
  const current = cart[index].qty || cart[index].quantity || 1;
  const updated = current + change;
  if (updated <= 0) {
    cart.splice(index, 1);
  } else {
    cart[index].qty = updated;
    cart[index].quantity = updated;
  }
  saveAndRender();
}

function removeItem(index) {
  cart.splice(index, 1);
  saveAndRender();
}

document.getElementById('clear-cart-btn').addEventListener('click', () => {
  cart = [];
  activeDiscount = 0;
  activePromoCode = '';
  document.getElementById('promo-msg').innerText = '';
  saveAndRender();
});

document.getElementById('apply-promo-btn').addEventListener('click', () => {
  const codeInput = document.getElementById('promo-input').value.trim().toUpperCase();
  const promoMsg = document.getElementById('promo-msg');
  const offers = getAvailableOffers();

  const matched = offers.find(o => o.code.toUpperCase() === codeInput);
  if (matched) {
    activeDiscount = Number(matched.discount) || 0;
    activePromoCode = matched.code.toUpperCase();
    promoMsg.innerText = `Code "${activePromoCode}" applied (${activeDiscount}% OFF)!`;
    promoMsg.style.color = '#2e7d32';
  } else {
    activeDiscount = 0;
    activePromoCode = '';
    promoMsg.innerText = 'Invalid promo code. Check active offers in Admin.';
    promoMsg.style.color = '#a93226';
  }
  renderCart();
});

// Display modal with the highest available discount code
function checkAndShowPromoPopup() {
  const offers = getAvailableOffers();
  if (!offers || offers.length === 0) return;

  const bestOffer = [...offers].sort((a, b) => Number(b.discount) - Number(a.discount))[0];
  if (!bestOffer || !bestOffer.code) return;

  const popup = document.getElementById('promo-popup');
  const textEl = document.getElementById('promo-popup-text');
  const applyBtn = document.getElementById('apply-popup-promo-btn');
  const closeBtn = document.getElementById('close-promo-popup');
  const dismissBtn = document.getElementById('dismiss-promo-popup');

  textEl.innerHTML = `Use <strong>${bestOffer.code.toUpperCase()}</strong> for <strong>${bestOffer.discount}%</strong> off your order.`;
  popup.style.display = 'flex';

  const closeModal = () => {
    popup.style.display = 'none';
  };

  closeBtn.onclick = closeModal;
  dismissBtn.onclick = closeModal;
  popup.onclick = (e) => {
    if (e.target === popup) closeModal();
  };

  applyBtn.onclick = () => {
    document.getElementById('promo-input').value = bestOffer.code.toUpperCase();
    document.getElementById('apply-promo-btn').click();
    closeModal();
  };
}

// Enter is done
const checkoutInputs = Array.from(document.querySelectorAll('#checkout-form input'));
checkoutInputs.forEach((input, idx) => {
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (idx < checkoutInputs.length - 1) {
        checkoutInputs[idx + 1].focus();
      } else {
        document.getElementById('checkout-form').requestSubmit();
      }
    }
  });
});

function renderCart() {
  const list = document.getElementById('cart-items-list');
  const countEl = document.getElementById('item-count');
  list.innerHTML = '';

  let subtotal = 0;
  let totalItems = 0;

  if (cart.length === 0) {
    list.innerHTML = `
      <div class="empty-bag">
        <p>Your Scentora shopping bag is currently empty.</p>
      </div>
    `;
  }

  cart.forEach((item, index) => {
    const qty = item.qty || item.quantity || 1;
    const unitPrice = Number(item.price) || 0;
    const itemTotal = unitPrice * qty;
    subtotal += itemTotal;
    totalItems += qty;

    list.innerHTML += `
      <div class="cart-item">
        <div class="item-details">
          <h3>${item.name}</h3>
          <p class="item-meta">${item.category || 'Signature Fragrance'} · ${unitPrice.toLocaleString()} EGP each</p>
        </div>

        <div class="qty-controls">
          <button type="button" onclick="updateQty(${index}, -1)">−</button>
          <span>${qty}</span>
          <button type="button" onclick="updateQty(${index}, 1)">+</button>
        </div>

        <div class="item-price-block">
          <div class="item-subtotal">${itemTotal.toLocaleString()} EGP</div>
          <button type="button" class="btn-remove" onclick="removeItem(${index})">Remove</button>
        </div>
      </div>
    `;
  });

  const discountVal = Math.round(subtotal * (activeDiscount / 100));
  const shipping = subtotal > 0 ? 75 : 0;
  const total = Math.max(0, subtotal - discountVal + shipping);

  countEl.innerText = totalItems;
  document.getElementById('subtotal').innerText = `${subtotal.toLocaleString()} EGP`;
  document.getElementById('shipping').innerText = `${shipping.toLocaleString()} EGP`;
  document.getElementById('total').innerText = `${total.toLocaleString()} EGP`;

  const discountRow = document.getElementById('discount-row');
  if (activeDiscount > 0 && subtotal > 0) {
    discountRow.style.display = 'flex';
    document.getElementById('discount-label').innerText = activePromoCode;
    document.getElementById('discount-amount').innerText = `-${discountVal.toLocaleString()} EGP`;
  } else {
    discountRow.style.display = 'none';
  }
}

// Show up to 3 catalog items not currently in the cart
function renderRecommendations() {
  const grid = document.getElementById('recommendations-grid');
  const wrapper = document.getElementById('recommendations-wrapper');
  const catalog = getCatalog();

  const suggestions = catalog
    .filter(prod => !cart.some(item => String(item.id) === String(prod.id) || item.name === prod.name))
    .slice(0, 3);

  if (suggestions.length === 0) {
    wrapper.style.display = 'none';
    return;
  }

  wrapper.style.display = 'block';
  grid.innerHTML = '';

  suggestions.forEach(prod => {
    const prodPrice = Number(prod.price) || 0;
    grid.innerHTML += `
      <div class="rec-card">
        <img src="${prod.image}" alt="${prod.name}" onerror="this.onerror=null;this.src='https://placehold.co/300x300/f4ede2/75563f?text=Scentora';">
        <div class="rec-info">
          <span class="rec-cat">${prod.category}</span>
          <h4>${prod.name}</h4>
          <p class="rec-price">${prodPrice.toLocaleString()} EGP</p>
        </div>
        <button type="button" class="rec-add-btn" onclick="addSuggestedItem('${prod.id}')">+ Add to Bag</button>
      </div>
    `;
  });
}

// Adds the order to the list on the admin orders page.
// It has the same shape as an order from the backend.
function saveOrderForAdmin(summary, phone) {
  const items = cart.map(item => ({
    name: item.name,
    price: Number(item.price) || 0,
    quantity: item.qty || item.quantity || 1,
    blend: item.blend
  }));
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discountAmount = Math.round(subtotal * (activeDiscount / 100));
  const deliveryFee = 75;

  const order = {
    _id: String(Date.now()),
    orderNumber: summary.orderNumber,
    user: { name: summary.name, email: summary.email },
    items,
    subtotal,
    promoCode: activePromoCode || null,
    discountAmount,
    deliveryFee,
    totalPrice: subtotal - discountAmount + deliveryFee,
    paymentMethod: 'COD',
    paymentStatus: 'pending',
    status: 'pending',
    deliveryAddress: summary.address,
    contactPhone: phone,
    createdAt: new Date().toISOString()
  };

  try {
    const saved = JSON.parse(localStorage.getItem('scentoraOrders'));
    const orders = Array.isArray(saved) ? saved : [];
    localStorage.setItem('scentoraOrders', JSON.stringify([order, ...orders]));
  } catch (err) {
    console.warn('Scentora: the order could not be added to the admin list.', err);
  }
}

document.getElementById('checkout-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const errorEl = document.getElementById('error-msg');
  errorEl.innerText = '';

  // Redirect unauthenticated users to login, saving return path
  if (!getCurrentUser()) {
    alert('Please log in to your account to complete checkout.');
    localStorage.setItem('scentoraRedirectAfterLogin', 'cart.html');
    window.location.href = 'login.html';
    return;
  }

  const nameInput = document.getElementById('cust-name');
  const emailInput = document.getElementById('cust-email');
  const phoneInput = document.getElementById('cust-phone');
  const addressInput = document.getElementById('cust-address');

  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  const phone = phoneInput.value.trim();
  const address = addressInput.value.trim();

  if (cart.length === 0) {
    errorEl.innerText = 'Your bag is empty. Add a perfume before checking out.';
    return;
  }
  if (name.length < 3) {
    errorEl.innerText = 'Please enter your full name.';
    nameInput.focus();
    return;
  }
  if (!email.includes('@') || !email.includes('.')) {
    errorEl.innerText = 'Please enter a valid email address.';
    emailInput.focus();
    return;
  }
  if (phone.length < 8) {
    errorEl.innerText = 'Please enter a valid phone number.';
    phoneInput.focus();
    return;
  }
  if (address.length < 5) {
    errorEl.innerText = 'Please enter your full delivery address.';
    addressInput.focus();
    return;
  }

  const orderSummary = {
    orderNumber: '#SCN-' + Math.floor(1000 + Math.random() * 9000),
    name,
    email,
    address,
    itemsSummary: cart.map(i => `${i.name} (x${i.qty || i.quantity || 1})`).join(', '),
    total: document.getElementById('total').innerText
  };
  localStorage.setItem('scentora_last_order', JSON.stringify(orderSummary));
  saveOrderForAdmin(orderSummary, phone);

  cart = [];
  localStorage.setItem('scentoraCart', JSON.stringify(cart));
  window.location.href = 'order-confirmation.html';
});

syncAuthUI();
renderCart();
renderRecommendations();
checkAndShowPromoPopup();