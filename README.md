Quick Bite Restaurant - Interactive Ordering System

Web Technologies (BSCS Semester 5) - Assignment #4

A responsive restaurant ordering app built with HTML, Bootstrap 5 and vanilla JavaScript.

Features
Part A: Customer form (name, contact, order type) with validation, plus a Start Order button.
Part B: Six menu categories rendered from a JavaScript array, radio buttons, a quantity stepper for each chosen item, number of meals (1 to 10), live subtotal, Place Order and Reset.
Part C: Discounts (0% / 10% / 15%), Rs. 200 delivery for Home Delivery, and blocking when every category is None.
Part D: Bootstrap modal filled dynamically with the order summary, Modify Order and Confirm Order buttons.
Project structure
index.html
css/style.css
js/script.js
Run locally

Open index.html in a browser. No build step is needed.

Deploy (GitHub Pages)

Repository Settings > Pages > Source: main branch, / (root). Submit the generated URL.

Where to change a calculation rule

In js/script.js, edit DISCOUNT_TIERS and DELIVERY_CHARGE at the top of the file.

How ordering works

Pick one option with the radio buttons, set its quantity (1 to 10) and click Add to order. Repeat to add more items, including several from the same category (for example 1 Ice Cream and 2 Brownies). Lines in the tray can be adjusted or removed. meal price = sum(item price x quantity), then subtotal = meal price x number of meals.