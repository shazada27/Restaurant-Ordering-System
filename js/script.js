/* =========================================================
   Quick Bite Restaurant - Interactive Ordering System
   Web Technologies, Assignment 4 (CLO3)

   Pricing model:
     meal price = sum( item price x item quantity )   (lines added with the Add to order buttons)
     subtotal   = meal price x number of meals
     final bill = subtotal - discount + delivery charges
   ========================================================= */

// ---------- Menu data (array of objects) ----------
const MENU = [
  {
    category: "Burger",
    options: [
      { name: "Zinger", price: 450 },
      { name: "Beef", price: 550 },
      { name: "Chicken", price: 350 },
      { name: "None", price: 0 },
    ],
  },
  {
    category: "Pizza",
    options: [
      { name: "Small", price: 600 },
      { name: "Medium", price: 950 },
      { name: "Large", price: 1400 },
      { name: "None", price: 0 },
    ],
  },
  {
    category: "Fries",
    options: [
      { name: "Regular", price: 150 },
      { name: "Loaded", price: 350 },
      { name: "Cheese", price: 300 },
      { name: "None", price: 0 },
    ],
  },
  {
    category: "Beverage",
    options: [
      { name: "Pepsi", price: 100 },
      { name: "Juice", price: 200 },
      { name: "Shake", price: 300 },
      { name: "None", price: 0 },
    ],
  },
  {
    category: "Dessert",
    options: [
      { name: "Ice Cream", price: 250 },
      { name: "Brownie", price: 300 },
      { name: "Cake", price: 350 },
      { name: "None", price: 0 },
    ],
  },
  {
    category: "Sauce",
    options: [
      { name: "Garlic", price: 50 },
      { name: "Mayo", price: 40 },
      { name: "BBQ", price: 60 },
      { name: "None", price: 0 },
    ],
  },
];

const IMAGES = {
  Burger: "images/burger.svg",
  Pizza: "images/pizza.svg",
  Fries: "images/fries.svg",
  Beverage: "images/drink.svg",
  Dessert: "images/dessert.svg",
  Sauce: "images/sauce.svg",
};
const iconImg = (cat) =>
  `<img src="${IMAGES[cat]}" alt="" width="64" height="64">`;

// ---------- Pricing rules (data, not hardcoded results) ----------
const DISCOUNT_TIERS = [
  // checked from highest to lowest
  { min: 4000, rate: 0.15 },
  { min: 2000, rate: 0.1 },
];
const DELIVERY_CHARGE = 200;
const MIN_QTY = 1;
const MAX_QTY = 10;

// ---------- DOM references ----------
const customerForm = document.getElementById("customerForm");
const nameInput = document.getElementById("customerName");
const contactInput = document.getElementById("contactNumber");
const typeSelect = document.getElementById("orderType");
const menuSection = document.getElementById("menuSection");
const menuContainer = document.getElementById("menuContainer");
const quantityInput = document.getElementById("quantity");
const subtotalEl = document.getElementById("liveSubtotal");
const menuAlert = document.getElementById("menuAlert");
const customerBadge = document.getElementById("customerBadge");
const placeOrderBtn = document.getElementById("placeOrderBtn");
const resetBtn = document.getElementById("resetBtn");
const modalBody = document.getElementById("modalBody");
const confirmBtn = document.getElementById("confirmBtn");
const modifyBtn = document.getElementById("modifyBtn");
const thankSection = document.getElementById("thankSection");
const heroEl = document.getElementById("hero");
const customerSection = document.getElementById("customerSection");
const trayList = document.getElementById("trayList");
const trayTotals = document.getElementById("trayTotals");
const meterFill = document.getElementById("meterFill");
const meterText = document.getElementById("meterText");
const meterTicks = document.getElementById("meterTicks");
const modalEl = document.getElementById("orderModal");
const orderModal = new bootstrap.Modal(modalEl);

let customer = null; // validated customer details
let orderConfirmed = false;
let lastOrder = null;

// ---------- Helpers ----------
const formatMoney = (n) => n.toLocaleString("en-US");

function setError(input, errorId, message) {
  const box = document.getElementById(errorId);
  if (message) {
    input.classList.add("is-invalid");
    box.textContent = message;
  } else {
    input.classList.remove("is-invalid");
    box.textContent = "";
  }
}

function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// Turns any typed value into a whole number between MIN_QTY and MAX_QTY
function sanitizeQty(value) {
  const n = parseInt(value, 10);
  if (Number.isNaN(n)) return MIN_QTY;
  return Math.min(MAX_QTY, Math.max(MIN_QTY, n));
}

// ---------- Part B: build the menu dynamically ----------
function renderMenu() {
  menuContainer.innerHTML = "";
  MENU.forEach((item, catIndex) => {
    const col = document.createElement("div");
    col.className = "col-12 col-md-6";

    let tiles = "";
    item.options.forEach((opt, optIndex) => {
      const id = `${item.category.toLowerCase()}-${optIndex}`;
      const checked = opt.name === "None" ? "checked" : "";
      tiles += `
        <label class="option-tile" for="${id}">
          <input class="menu-radio" type="radio" name="cat-${catIndex}" id="${id}" value="${optIndex}" ${checked}>
          <span>
            <span class="opt-name">${opt.name}</span>
            <span class="opt-price">Rs. ${formatMoney(opt.price)}</span>
          </span>
        </label>`;
    });

    col.innerHTML = `
      <article class="category-card" id="card-${catIndex}">
        <div class="card-art">${iconImg(item.category)}</div>
        <div class="card-head">
          <h3>${item.category} <span class="in-order" id="in-${catIndex}"></span></h3>
          <span class="line-total empty" id="line-${catIndex}">Not selected</span>
        </div>
        <fieldset class="options">
          <legend class="visually-hidden">${item.category} options</legend>
          ${tiles}
        </fieldset>
        <div class="qty-row">
          <span class="qty-label">Quantity</span>
          <div class="stepper">
            <button type="button" class="step-btn" data-cat="${catIndex}" data-dir="-1" aria-label="Decrease ${item.category} quantity" disabled>&minus;</button>
            <input type="number" class="item-qty" id="qty-${catIndex}" data-cat="${catIndex}"
                   min="${MIN_QTY}" max="${MAX_QTY}" step="1" value="${MIN_QTY}"
                   aria-label="${item.category} quantity" disabled>
            <button type="button" class="step-btn" data-cat="${catIndex}" data-dir="1" aria-label="Increase ${item.category} quantity" disabled>+</button>
          </div>
        </div>
        <button type="button" class="btn btn-add" data-cat="${catIndex}" disabled>Add to order</button>
      </article>`;
    menuContainer.appendChild(col);
  });
}

// What is currently picked with the radio buttons + stepper in each category (not yet added)
function getPending() {
  return MENU.map((item, catIndex) => {
    const checked = document.querySelector(
      `input[name="cat-${catIndex}"]:checked`,
    );
    const opt =
      item.options[checked ? Number(checked.value) : item.options.length - 1];
    const qty =
      opt.name === "None"
        ? 0
        : sanitizeQty(document.getElementById(`qty-${catIndex}`).value);
    return {
      category: item.category,
      name: opt.name,
      price: opt.price,
      qty: qty,
    };
  });
}

// The order itself: every line the customer has added (can hold several items per category)
let cart = []; // [{ category, name, price, qty }]

// Sorts order lines into menu order
function sortLines(lines) {
  const pos = (l) => {
    const c = MENU.findIndex((m) => m.category === l.category);
    return c * 10 + MENU[c].options.findIndex((o) => o.name === l.name);
  };
  return [...lines].sort((a, b) => pos(a) - pos(b));
}

// Lines already added to the order, in menu order
function getSelections() {
  return sortLines(cart);
}

// Added lines PLUS whatever is currently picked but not yet added (used for the live subtotal)
function getOrderLines() {
  const lines = cart.map((l) => ({ ...l }));
  getPending().forEach((p) => {
    if (p.name === "None") return;
    const line = lines.find(
      (l) => l.category === p.category && l.name === p.name,
    );
    if (line) line.qty = Math.min(MAX_QTY, line.qty + p.qty);
    else
      lines.push({
        category: p.category,
        name: p.name,
        price: p.price,
        qty: p.qty,
        pending: true,
      });
  });
  return sortLines(lines);
}

function pushToCart(p) {
  const line = cart.find((l) => l.category === p.category && l.name === p.name);
  if (line) line.qty = Math.min(MAX_QTY, line.qty + p.qty);
  else
    cart.push({
      category: p.category,
      name: p.name,
      price: p.price,
      qty: p.qty,
    });
}

// Sets a category back to None / quantity 1 so another item can be picked
function clearPending(catIndex) {
  document.querySelector(
    `input[name="cat-${catIndex}"][value="${MENU[catIndex].options.length - 1}"]`,
  ).checked = true;
  document.getElementById(`qty-${catIndex}`).value = MIN_QTY;
}

function addToOrder(catIndex) {
  const p = getPending()[catIndex];
  if (p.name === "None") return;
  pushToCart(p);
  showToast(`Added ${p.qty} \u00D7 ${p.name} to your order`);
  clearPending(catIndex);
  updateSubtotal();
}

// Locks in every selection that is picked but not yet added (used by Place Order)
function commitPending() {
  getPending().forEach((p, i) => {
    if (p.name === "None") return;
    pushToCart(p);
    clearPending(i);
  });
}

let toastTimer;
function showToast(message) {
  const t = document.getElementById("toast");
  t.textContent = message;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 1800);
}

// Number of meals: valid whole number 1..10, otherwise 0
function getMeals() {
  const raw = quantityInput.value.trim();
  const n = Number(raw);
  if (raw === "" || !Number.isInteger(n) || n < MIN_QTY || n > MAX_QTY)
    return 0;
  return n;
}

function validateMeals() {
  if (getMeals() === 0) {
    setError(
      quantityInput,
      "qtyError",
      `Enter a whole number from ${MIN_QTY} to ${MAX_QTY}.`,
    );
    return false;
  }
  setError(quantityInput, "qtyError", "");
  return true;
}

// Enables/disables each stepper and Add button, and updates preview + "in order" badges
function refreshCards() {
  getPending().forEach((s, i) => {
    const hasItem = s.name !== "None";
    const input = document.getElementById(`qty-${i}`);
    input.disabled = !hasItem;
    document.querySelectorAll(`.step-btn[data-cat="${i}"]`).forEach((b) => {
      b.disabled = !hasItem;
    });
    document.querySelector(`.btn-add[data-cat="${i}"]`).disabled = !hasItem;
    if (!hasItem) input.value = MIN_QTY;

    const line = document.getElementById(`line-${i}`);
    line.textContent = hasItem
      ? `Rs. ${formatMoney(s.price * s.qty)}`
      : "Not selected";
    line.classList.toggle("empty", !hasItem);

    const inOrder = cart
      .filter((l) => l.category === s.category)
      .reduce((n, l) => n + l.qty, 0);
    document.getElementById(`in-${i}`).textContent = inOrder
      ? `${inOrder} in order`
      : "";
    document
      .getElementById(`card-${i}`)
      .classList.toggle("has-item", inOrder > 0);
  });
}

// Replays a short CSS animation class on an element
function flash(el, cls) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth; // restart the animation
  el.classList.add(cls);
}

// ---------- Live tray (receipt + discount meter) ----------
function buildMeterTicks() {
  const top = DISCOUNT_TIERS[0].min;
  meterTicks.innerHTML = DISCOUNT_TIERS.map(
    (t) =>
      `<span class="tick" style="left:${(t.min / top) * 100}%"><em>${Math.round(t.rate * 100)}%</em></span>`,
  ).join("");
}

function renderTray() {
  const chosen = getOrderLines();
  const meals = getMeals();

  trayList.innerHTML = chosen.length
    ? chosen
        .map(
          (s) => `
        <li class="${s.pending ? "is-pending" : ""}">
          <span class="t-icon">${iconImg(s.category)}</span>
          <span class="t-name">${escapeHTML(s.name)} <small>${s.category} &middot; Rs. ${formatMoney(s.price)} each</small></span>
          ${
            s.pending
              ? '<span class="t-tag">not added yet</span>'
              : `<span class="t-ctrl">
            <button type="button" data-act="dec" data-cat="${s.category}" data-name="${escapeHTML(s.name)}" aria-label="Decrease ${escapeHTML(s.name)}">&minus;</button>
            <b>${s.qty}</b>
            <button type="button" data-act="inc" data-cat="${s.category}" data-name="${escapeHTML(s.name)}" aria-label="Increase ${escapeHTML(s.name)}">+</button>
          </span>`
          }
          <span class="t-price">Rs. ${formatMoney(s.price * s.qty)}</span>
          ${s.pending ? "" : `<button type="button" class="t-remove" data-act="remove" data-cat="${s.category}" data-name="${escapeHTML(s.name)}" aria-label="Remove ${escapeHTML(s.name)}">&times;</button>`}
        </li>`,
        )
        .join("")
    : '<li class="tray-empty">Your tray is empty. Pick an item from the menu.</li>';

  const bill = calculateBill();
  let totals = "";
  if (meals > 1)
    totals += `<div><dt>Number of meals</dt><dd>&times; ${meals}</dd></div>`;
  totals += `<div><dt>Subtotal</dt><dd>Rs. ${formatMoney(bill.subtotal)}</dd></div>`;
  if (bill.discount > 0)
    totals += `<div class="saving"><dt>Discount (${Math.round(bill.rate * 100)}%)</dt><dd>&minus;${formatMoney(bill.discount)}</dd></div>`;
  if (bill.delivery > 0)
    totals += `<div><dt>Delivery</dt><dd>${formatMoney(bill.delivery)}</dd></div>`;
  totals += `<div class="grand"><dt>Total</dt><dd>Rs. ${formatMoney(bill.finalBill)}</dd></div>`;
  trayTotals.innerHTML = totals;

  // discount progress meter
  const top = DISCOUNT_TIERS[0].min;
  meterFill.style.width = Math.min(100, (bill.subtotal / top) * 100) + "%";
  const next = [...DISCOUNT_TIERS]
    .sort((a, b) => a.min - b.min)
    .find((t) => t.min > bill.subtotal);
  meterText.textContent = next
    ? `Add Rs. ${formatMoney(next.min - bill.subtotal)} more to get ${Math.round(next.rate * 100)}% off`
    : `${Math.round(bill.rate * 100)}% discount unlocked!`;
  meterFill.classList.toggle("done", !next);
}

// ---------- Part B: live subtotal ----------
function calculateMealPrice() {
  let total = 0;
  getOrderLines().forEach((s) => {
    total += s.price * s.qty;
  });
  return total;
}

function calculateSubtotal() {
  return calculateMealPrice() * getMeals();
}

function updateSubtotal() {
  validateMeals();
  refreshCards();
  subtotalEl.textContent = `Rs. ${formatMoney(calculateSubtotal())}`;
  flash(subtotalEl, "bump");
  renderTray();
  menuAlert.classList.add("d-none");
}

// ---------- Part C: bill calculation ----------
function getDiscountRate(subtotal) {
  for (const tier of DISCOUNT_TIERS) {
    if (subtotal >= tier.min) return tier.rate;
  }
  return 0;
}

function calculateBill() {
  const meals = getMeals();
  const subtotal = calculateSubtotal();
  const rate = getDiscountRate(subtotal);
  const discount = Math.round(subtotal * rate);
  const delivery =
    customer && customer.orderType === "Home Delivery" ? DELIVERY_CHARGE : 0;
  const finalBill = subtotal - discount + delivery;
  return { meals, subtotal, rate, discount, delivery, finalBill };
}

// ---------- Part A: customer form validation ----------
function validateCustomer() {
  let valid = true;
  const name = nameInput.value.trim();
  const contact = contactInput.value.trim();
  const type = typeSelect.value;

  if (name === "") {
    setError(nameInput, "nameError", "Customer name is required.");
    valid = false;
  } else if (!/^[A-Za-z][A-Za-z .'-]{1,49}$/.test(name)) {
    setError(nameInput, "nameError", "Use letters only (2 to 50 characters).");
    valid = false;
  } else {
    setError(nameInput, "nameError", "");
  }

  // Pakistani mobile: 03XX-XXXXXXX or 03XXXXXXXXX
  if (contact === "") {
    setError(contactInput, "contactError", "Contact number is required.");
    valid = false;
  } else if (!/^03\d{2}-?\d{7}$/.test(contact)) {
    setError(
      contactInput,
      "contactError",
      "Enter a valid number like 0300-1234567.",
    );
    valid = false;
  } else {
    setError(contactInput, "contactError", "");
  }

  if (type === "") {
    setError(typeSelect, "typeError", "Please select an order type.");
    valid = false;
  } else {
    setError(typeSelect, "typeError", "");
  }
  return valid;
}

customerForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!validateCustomer()) return;

  customer = {
    name: nameInput.value.trim(),
    contact: contactInput.value.trim(),
    orderType: typeSelect.value,
  };
  customerBadge.textContent = `${customer.name} \u2022 ${customer.orderType}`;
  menuSection.classList.remove("d-none");
  menuSection.scrollIntoView({ behavior: "smooth" });
});

[nameInput, contactInput, typeSelect].forEach((el) => {
  el.addEventListener("input", () => el.classList.remove("is-invalid"));
});

// ---------- Part B events (event delegation on the menu) ----------
menuContainer.addEventListener("change", (e) => {
  if (e.target.classList.contains("item-qty")) {
    e.target.value = sanitizeQty(e.target.value); // clean up typed values
  }
  updateSubtotal();
  const card = e.target.closest(".category-card");
  flash(card, "pulse");
  flash(card && card.querySelector(".card-art img"), "hop");
});

menuContainer.addEventListener("input", (e) => {
  if (e.target.classList.contains("item-qty")) updateSubtotal();
});

menuContainer.addEventListener("click", (e) => {
  const addBtn = e.target.closest(".btn-add");
  if (addBtn && !addBtn.disabled) {
    addToOrder(Number(addBtn.dataset.cat));
    return;
  }
  const btn = e.target.closest(".step-btn");
  if (!btn || btn.disabled) return;
  const input = document.getElementById(`qty-${btn.dataset.cat}`);
  input.value = sanitizeQty(sanitizeQty(input.value) + Number(btn.dataset.dir));
  updateSubtotal();
  flash(input, "bump");
});

quantityInput.addEventListener("input", updateSubtotal);

// Tray: change quantity of an added line or remove it
trayList.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const line = cart.find(
    (l) => l.category === b.dataset.cat && l.name === b.dataset.name,
  );
  if (!line) return;
  if (b.dataset.act === "remove") cart = cart.filter((l) => l !== line);
  else line.qty = sanitizeQty(line.qty + (b.dataset.act === "inc" ? 1 : -1));
  updateSubtotal();
});

function resetOrder() {
  cart = [];
  renderMenu();
  quantityInput.value = 1;
  setError(quantityInput, "qtyError", "");
  updateSubtotal();
}
resetBtn.addEventListener("click", resetOrder);

// ---------- Part D: modal ----------
function showAlert(message) {
  menuAlert.textContent = message;
  menuAlert.classList.remove("d-none");
  menuAlert.scrollIntoView({ behavior: "smooth", block: "center" });
}

placeOrderBtn.addEventListener("click", () => {
  if (!customer) {
    showAlert("Please fill in your details and click Start order first.");
    return;
  }
  if (!validateMeals()) {
    showAlert("Fix the number of meals before placing the order.");
    return;
  }

  commitPending(); // anything picked but not yet added is included
  const chosen = getSelections();
  if (chosen.length === 0) {
    showAlert(
      "Your order is empty. Every category is set to None, so choose at least one item.",
    );
    return;
  }
  updateSubtotal();
  menuAlert.classList.add("d-none");
  buildModal(chosen);
  orderModal.show();
});

function buildModal(chosen) {
  const bill = calculateBill();

  let rows = "";
  chosen.forEach((s, i) => {
    rows += `
      <tr>
        <td>${i + 1}</td>
        <td>${s.category}</td>
        <td>${escapeHTML(s.name)}</td>
        <td class="text-end">${formatMoney(s.price)}</td>
        <td class="text-end">${s.qty}</td>
        <td class="text-end">${formatMoney(s.price * s.qty * bill.meals)}</td>
      </tr>`;
  });

  const discountLabel =
    bill.rate > 0 ? `Discount (${Math.round(bill.rate * 100)}%)` : "Discount";
  const discountValue =
    bill.discount > 0 ? `\u2212${formatMoney(bill.discount)}` : "0";

  modalBody.innerHTML = `
    <div class="summary-meta">
      <div><span class="label">Customer</span><span class="value">${escapeHTML(customer.name)}</span></div>
      <div><span class="label">Contact</span><span class="value">${escapeHTML(customer.contact)}</span></div>
      <div><span class="label">Order type</span><span class="value">${customer.orderType}</span></div>
      <div><span class="label">Meals</span><span class="value">${bill.meals}</span></div>
    </div>
    <div class="table-responsive">
      <table class="table table-bordered summary-table mb-2">
        <thead>
          <tr><th>#</th><th>Category</th><th>Selected item</th><th class="text-end">Unit price</th><th class="text-end">Qty per meal</th><th class="text-end">Total price</th></tr>
        </thead>
        <tbody>
          ${rows}
          <tr><td colspan="5" class="text-end fw-bold">Subtotal</td><td class="text-end">${formatMoney(bill.subtotal)}</td></tr>
          <tr><td colspan="5" class="text-end fw-bold">${discountLabel}</td><td class="text-end">${discountValue}</td></tr>
          <tr><td colspan="5" class="text-end fw-bold">Delivery charges</td><td class="text-end">${formatMoney(bill.delivery)}</td></tr>
          <tr class="total-row"><td colspan="5" class="text-end">Final payable amount</td><td class="text-end">Rs. ${formatMoney(bill.finalBill)}</td></tr>
        </tbody>
      </table>
    </div>
    <p class="small text-muted mb-0">Total price = unit price &times; quantity per meal &times; number of meals.</p>
    `;

  lastOrder = { bill: bill, lines: chosen, customer: { ...customer } }; // snapshot for the thank-you page
}

// Modify Order: data-bs-dismiss closes the modal and every selection stays as it was.

// Confirm Order: close the modal, then show the thank-you page at the top
confirmBtn.addEventListener("click", () => {
  orderConfirmed = true;
  orderModal.hide();
});

modalEl.addEventListener("hidden.bs.modal", () => {
  if (!orderConfirmed) return;
  orderConfirmed = false;
  showThankYou(lastOrder);
  // clear the form and the order, ready for the next customer
  customerForm.reset();
  customer = null;
  menuSection.classList.add("d-none");
  resetOrder();
});

function showThankYou(order) {
  const { bill, lines, customer: c } = order;
  const orderNo = "QB-" + String(Date.now()).slice(-6);

  const items = lines
    .map(
      (s) => `
      <li><span>${s.qty * bill.meals} &times; ${escapeHTML(s.name)} <small>${s.category}</small></span>
          <span>Rs. ${formatMoney(s.price * s.qty * bill.meals)}</span></li>`,
    )
    .join("");
  const discountRow =
    bill.discount > 0
      ? `<li class="saving"><span>Discount (${Math.round(bill.rate * 100)}%)</span><span>&minus;${formatMoney(bill.discount)}</span></li>`
      : "";
  const deliveryRow =
    bill.delivery > 0
      ? `<li><span>Delivery charges</span><span>${formatMoney(bill.delivery)}</span></li>`
      : "";

  thankSection.innerHTML = `
    <div class="thank-card">
      <span class="check-badge big" aria-hidden="true">\u2713</span>
      <h2>Thank you, ${escapeHTML(c.name)}!</h2>
      <p class="lead mb-1"><strong>Your order has been confirmed.</strong></p>
      <p class="text-muted">Your ${c.orderType.toLowerCase()} order is being prepared. Order number: <strong>${orderNo}</strong></p>
      <ul class="thank-receipt">
        ${items}
        <li class="sub"><span>Subtotal</span><span>${formatMoney(bill.subtotal)}</span></li>
        ${discountRow}${deliveryRow}
        <li class="grand"><span>Total payable</span><span>Rs. ${formatMoney(bill.finalBill)}</span></li>
      </ul>
      <button type="button" class="btn btn-brand btn-lg" id="newOrderAgain">Place a new order</button>
    </div>`;

  heroEl.classList.add("d-none");
  customerSection.classList.add("d-none");
  thankSection.classList.remove("d-none");
  showToast("Order confirmed!");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

thankSection.addEventListener("click", (e) => {
  if (!e.target.closest("#newOrderAgain")) return;
  thankSection.classList.add("d-none");
  heroEl.classList.remove("d-none");
  customerSection.classList.remove("d-none");
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// ---------- Init ----------
buildMeterTicks();
renderMenu();
updateSubtotal();
