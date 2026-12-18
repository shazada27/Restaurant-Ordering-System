/* =========================================================
   Quick Bite Restaurant - Interactive Ordering System
   Web Technologies, Assignment 4 (CLO3)
   ========================================================= */

// ---------- Menu data (array of objects) ----------
const MENU = [
  { category: 'Burger',   options: [ { name: 'Zinger', price: 450 },  { name: 'Beef', price: 550 },     { name: 'Chicken', price: 350 }, { name: 'None', price: 0 } ] },
  { category: 'Pizza',    options: [ { name: 'Small', price: 600 },   { name: 'Medium', price: 950 },   { name: 'Large', price: 1400 },  { name: 'None', price: 0 } ] },
  { category: 'Fries',    options: [ { name: 'Regular', price: 150 }, { name: 'Loaded', price: 350 },   { name: 'Cheese', price: 300 },  { name: 'None', price: 0 } ] },
  { category: 'Beverage', options: [ { name: 'Pepsi', price: 100 },   { name: 'Juice', price: 200 },    { name: 'Shake', price: 300 },   { name: 'None', price: 0 } ] },
  { category: 'Dessert',  options: [ { name: 'Ice Cream', price: 250 }, { name: 'Brownie', price: 300 }, { name: 'Cake', price: 350 },   { name: 'None', price: 0 } ] },
  { category: 'Sauce',    options: [ { name: 'Garlic', price: 50 },   { name: 'Mayo', price: 40 },      { name: 'BBQ', price: 60 },      { name: 'None', price: 0 } ] }
];

// ---------- Pricing rules (kept as data, not hardcoded results) ----------
const DISCOUNT_TIERS = [            // checked from highest to lowest
  { min: 4000, rate: 0.15 },
  { min: 2000, rate: 0.10 }
];
const DELIVERY_CHARGE = 200;
const MIN_QTY = 1;
const MAX_QTY = 10;

// ---------- DOM references ----------
const customerForm   = document.getElementById('customerForm');
const nameInput      = document.getElementById('customerName');
const contactInput   = document.getElementById('contactNumber');
const typeSelect     = document.getElementById('orderType');
const menuSection    = document.getElementById('menuSection');
const menuContainer  = document.getElementById('menuContainer');
const quantityInput  = document.getElementById('quantity');
const subtotalEl     = document.getElementById('liveSubtotal');
const menuAlert      = document.getElementById('menuAlert');
const customerBadge  = document.getElementById('customerBadge');
const placeOrderBtn  = document.getElementById('placeOrderBtn');
const resetBtn       = document.getElementById('resetBtn');
const modalBody      = document.getElementById('modalBody');
const modalFooter    = document.getElementById('modalFooter');
const confirmBtn     = document.getElementById('confirmBtn');
const modifyBtn      = document.getElementById('modifyBtn');
const newOrderBtn    = document.getElementById('newOrderBtn');
const modalEl        = document.getElementById('orderModal');
const orderModal     = new bootstrap.Modal(modalEl);

let customer = null;   // stores validated customer details
let orderConfirmed = false;

// ---------- Helpers ----------
const formatMoney = (n) => n.toLocaleString('en-US');

function setError(input, errorId, message) {
  const box = document.getElementById(errorId);
  if (message) {
    input.classList.add('is-invalid');
    box.textContent = message;
  } else {
    input.classList.remove('is-invalid');
    box.textContent = '';
  }
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---------- Part B: build the menu dynamically ----------
function renderMenu() {
  menuContainer.innerHTML = '';
  MENU.forEach((item, catIndex) => {
    const col = document.createElement('div');
    col.className = 'col-12 col-md-6 col-lg-4';

    let html = `<fieldset class="category-card"><legend>${item.category}</legend>`;
    item.options.forEach((opt, optIndex) => {
      const id = `${item.category.toLowerCase()}-${optIndex}`;
      const checked = opt.name === 'None' ? 'checked' : '';
      html += `
        <div class="form-check">
          <input class="form-check-input menu-radio" type="radio"
                 name="cat-${catIndex}" id="${id}" value="${optIndex}" ${checked}>
          <label class="form-check-label" for="${id}">
            ${opt.name} <span class="price">(Rs. ${formatMoney(opt.price)})</span>
          </label>
        </div>`;
    });
    html += '</fieldset>';
    col.innerHTML = html;
    menuContainer.appendChild(col);
  });
}

// Returns the list of selected items: [{category, name, price}, ...]
function getSelections() {
  return MENU.map((item, catIndex) => {
    const checked = document.querySelector(`input[name="cat-${catIndex}"]:checked`);
    const opt = item.options[checked ? Number(checked.value) : item.options.length - 1];
    return { category: item.category, name: opt.name, price: opt.price };
  });
}

// Returns a valid quantity, or 0 if invalid
function getQuantity() {
  const raw = quantityInput.value.trim();
  const qty = Number(raw);
  if (raw === '' || !Number.isInteger(qty) || qty < MIN_QTY || qty > MAX_QTY) return 0;
  return qty;
}

function validateQuantity() {
  if (getQuantity() === 0) {
    setError(quantityInput, 'qtyError', `Enter a whole number from ${MIN_QTY} to ${MAX_QTY}.`);
    return false;
  }
  setError(quantityInput, 'qtyError', '');
  return true;
}

// ---------- Part B: live subtotal ----------
function calculateSubtotal() {
  const qty = getQuantity();
  let mealPrice = 0;
  getSelections().forEach((s) => { mealPrice += s.price; });
  return mealPrice * qty;
}

function updateSubtotal() {
  validateQuantity();
  subtotalEl.textContent = `Rs. ${formatMoney(calculateSubtotal())}`;
  menuAlert.classList.add('d-none');
}

// ---------- Part C: bill calculation ----------
function getDiscountRate(subtotal) {
  for (const tier of DISCOUNT_TIERS) {
    if (subtotal >= tier.min) return tier.rate;
  }
  return 0;
}

function calculateBill() {
  const qty = getQuantity();
  const subtotal = calculateSubtotal();
  const rate = getDiscountRate(subtotal);
  const discount = Math.round(subtotal * rate);
  const delivery = customer.orderType === 'Home Delivery' ? DELIVERY_CHARGE : 0;
  const finalBill = subtotal - discount + delivery;
  return { qty, subtotal, rate, discount, delivery, finalBill };
}

// ---------- Part A: customer form validation ----------
function validateCustomer() {
  let valid = true;
  const name = nameInput.value.trim();
  const contact = contactInput.value.trim();
  const type = typeSelect.value;

  if (name === '') {
    setError(nameInput, 'nameError', 'Customer name is required.'); valid = false;
  } else if (!/^[A-Za-z][A-Za-z .'-]{1,49}$/.test(name)) {
    setError(nameInput, 'nameError', 'Use letters only (2 to 50 characters).'); valid = false;
  } else {
    setError(nameInput, 'nameError', '');
  }

  // Pakistani mobile: 03XX-XXXXXXX or 03XXXXXXXXX
  if (contact === '') {
    setError(contactInput, 'contactError', 'Contact number is required.'); valid = false;
  } else if (!/^03\d{2}-?\d{7}$/.test(contact)) {
    setError(contactInput, 'contactError', 'Enter a valid number like 0300-1234567.'); valid = false;
  } else {
    setError(contactInput, 'contactError', '');
  }

  if (type === '') {
    setError(typeSelect, 'typeError', 'Please select an order type.'); valid = false;
  } else {
    setError(typeSelect, 'typeError', '');
  }

  return valid;
}

customerForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validateCustomer()) return;

  customer = {
    name: nameInput.value.trim(),
    contact: contactInput.value.trim(),
    orderType: typeSelect.value
  };
  customerBadge.textContent = `${customer.name} \u2022 ${customer.orderType}`;
  menuSection.classList.remove('d-none');
  menuSection.scrollIntoView({ behavior: 'smooth' });
});

// Clear error styling as the user fixes fields
[nameInput, contactInput, typeSelect].forEach((el) => {
  el.addEventListener('input', () => el.classList.remove('is-invalid'));
});

// ---------- Part B events ----------
menuContainer.addEventListener('change', updateSubtotal);
quantityInput.addEventListener('input', updateSubtotal);

function resetOrder() {
  renderMenu();
  quantityInput.value = 1;
  setError(quantityInput, 'qtyError', '');
  menuAlert.classList.add('d-none');
  updateSubtotal();
}
resetBtn.addEventListener('click', resetOrder);

// ---------- Part D: modal ----------
function showAlert(message) {
  menuAlert.textContent = message;
  menuAlert.classList.remove('d-none');
}

placeOrderBtn.addEventListener('click', () => {
  if (!customer) { showAlert('Please fill in your details and click Start order first.'); return; }
  if (!validateQuantity()) { showAlert('Fix the number of meals before placing the order.'); return; }

  const selections = getSelections();
  const chosen = selections.filter((s) => s.name !== 'None');
  if (chosen.length === 0) {
    showAlert('Select at least one item. Every category is currently set to None.');
    return;
  }
  menuAlert.classList.add('d-none');
  buildModal(chosen);
  orderModal.show();
});

function buildModal(chosen) {
  const bill = calculateBill();

  let rows = '';
  chosen.forEach((s, i) => {
    rows += `
      <tr>
        <td>${i + 1}</td>
        <td>${s.category}</td>
        <td>${escapeHTML(s.name)}</td>
        <td class="text-end">${formatMoney(s.price)}</td>
        <td class="text-end">${formatMoney(s.price * bill.qty)}</td>
      </tr>`;
  });

  const discountLabel = bill.rate > 0 ? `Discount (${Math.round(bill.rate * 100)}%)` : 'Discount';
  const discountValue = bill.discount > 0 ? `\u2212${formatMoney(bill.discount)}` : '0';

  modalBody.innerHTML = `
    <div class="summary-meta mb-3">
      <p><strong>Customer:</strong> ${escapeHTML(customer.name)}</p>
      <p><strong>Contact:</strong> ${escapeHTML(customer.contact)}</p>
      <p><strong>Order type:</strong> ${customer.orderType}</p>
      <p><strong>Meals:</strong> ${bill.qty}</p>
    </div>
    <div class="table-responsive">
      <table class="table table-bordered summary-table align-middle mb-0">
        <thead>
          <tr><th>#</th><th>Category</th><th>Selected item</th><th class="text-end">Unit price</th><th class="text-end">Total price</th></tr>
        </thead>
        <tbody>
          ${rows}
          <tr><td colspan="4" class="text-end fw-semibold">Subtotal</td><td class="text-end">${formatMoney(bill.subtotal)}</td></tr>
          <tr><td colspan="4" class="text-end fw-semibold">${discountLabel}</td><td class="text-end">${discountValue}</td></tr>
          <tr><td colspan="4" class="text-end fw-semibold">Delivery charges</td><td class="text-end">${formatMoney(bill.delivery)}</td></tr>
          <tr class="total-row"><td colspan="4" class="text-end">Final payable amount</td><td class="text-end">Rs. ${formatMoney(bill.finalBill)}</td></tr>
        </tbody>
      </table>
    </div>
    <div id="confirmMessage"></div>`;

  // show the review buttons for a fresh summary
  modifyBtn.classList.remove('d-none');
  confirmBtn.classList.remove('d-none');
  newOrderBtn.classList.add('d-none');
}

// Modify Order: the Bootstrap data-bs-dismiss closes the modal and the
// selections stay untouched, so the customer returns to the same choices.

confirmBtn.addEventListener('click', () => {
  document.getElementById('confirmMessage').innerHTML = `
    <div class="alert alert-success confirm-message mt-3 mb-0" role="alert">
      <strong>Order confirmed!</strong> Thank you, ${escapeHTML(customer.name)}.
      Your ${customer.orderType.toLowerCase()} order is being prepared.
    </div>`;
  // after confirming, only the "Start new order" button remains
  modifyBtn.classList.add('d-none');
  confirmBtn.classList.add('d-none');
  newOrderBtn.classList.remove('d-none');
  orderConfirmed = true;
});

// Start a fresh order after confirmation
newOrderBtn.addEventListener('click', () => {
  orderModal.hide();
});

// When the modal finishes closing after a confirmed order, clear everything
modalEl.addEventListener('hidden.bs.modal', () => {
  if (!orderConfirmed) return;
  orderConfirmed = false;
  customerForm.reset();
  customer = null;
  menuSection.classList.add('d-none');
  resetOrder();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// ---------- Init ----------
renderMenu();
updateSubtotal();
