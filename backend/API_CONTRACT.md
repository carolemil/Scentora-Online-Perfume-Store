
# SCENTORA - SHARED BACKEND API CONTRACT

**Project:** Scentora - Online Perfume Store  
**Course:** SWE230  
**Document:** Shared Backend API Contract  
**Version:** 1.3  
**Date:** December 2026  
**Backend:** Node.js, Express.js, MongoDB, Mongoose

---

# 1. PROJECT OVERVIEW

Scentora is an online perfume store that allows customers to:
- Create accounts and log in.
- Browse perfumes.
- Search and filter products.
- Add products to their shopping cart.
- Update cart quantities.
- Place orders.
- Mix their own perfume in the Perfume Lab and save it.
- Apply promo codes.
- Choose Cash on Delivery (COD).
- View their order history.
- Update their profiles.

Administrators can:
- Manage products.
- View all orders.
- Update order statuses.
- Manage promo codes.
- View dashboard statistics.

The backend provides RESTful APIs to connect the frontend with MongoDB.

# 2. TECHNOLOGY STACK

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | Backend framework |
| MongoDB Atlas | Database |
| Mongoose | MongoDB object modeling |
| bcryptjs | Password hashing |
| JSON Web Token | Authentication |
| dotenv | Environment variables |
| cors | Cross-origin requests |

# 3. TEAM RESPONSIBILITIES

## 3.1 Carol - Authentication & Users

Responsible for:
- User model.
- User registration.
- User login.
- Password hashing using bcryptjs.
- Password verification.
- JWT generation.
- JWT verification.
- Authentication middleware.
- Admin authorization middleware.
- Get user profile.
- Update user profile.
- Protecting private routes.

Files:
- models/User.js
- controllers/authController.js
- controllers/userController.js
- routes/authRoutes.js
- routes/userRoutes.js
- middleware/authMiddleware.js
- validators/authValidator.js

## 3.2 Mariam - Products & Shop

Responsible for:
- Product model.
- Get all products.
- Get one product by ID.
- Product categories.
- Search products.
- Filter products.
- Add products.
- Update products.
- Delete products.
- Product input validation.
- Admin-only product management.

Files:
- models/Product.js
- controllers/productController.js
- routes/productRoutes.js
- validators/productValidator.js

## 3.3 Shahd - Cart, Checkout & Admin

Responsible for:
- Cart model.
- Get cart.
- Add products to cart.
- Remove products from cart.
- Update product quantities.
- Clear cart.
- Order model.
- Checkout.
- Cash on Delivery.
- Create orders.
- View customer order history.
- View order details.
- Admin order management.
- Update order statuses.
- Offer model (promo codes).
- Promo code management.
- Perfume Lab and saved blends.
- Dashboard statistics.

Files:
- models/Cart.js
- models/Order.js
- models/Offer.js
- models/Blend.js
- controllers/cartController.js
- controllers/orderController.js
- controllers/offerController.js
- controllers/blendController.js
- controllers/adminController.js
- routes/cartRoutes.js
- routes/orderRoutes.js
- routes/offerRoutes.js
- routes/blendRoutes.js
- utils/perfumeLab.js
- utils/storeSettings.js
- utils/seedOffers.js
- models/blendRecipeSchema.js
- tests/shahd.test.js
- routes/adminRoutes.js

# 4. DATABASE DESIGN

All models must use Mongoose.

Use ObjectId references when connecting documents.

## 4.1 User Model

File: models/User.js

Fields:

| Field | Type | Rules |
|---|---|---|
| name | String | Required |
| email | String | Required, unique |
| password | String | Required, hashed |
| phone | String | Optional |
| address | String | Optional |
| role | String | customer or admin |
| createdAt | Date | Automatic |
| updatedAt | Date | Automatic |

Role values:
- customer
- admin

Default role: customer.

Important:
- Email must be unique.
- Password must be hashed before saving.
- Never store plain-text passwords.
- Never return password hashes.
- Public registration must not allow users to select admin role.

## 4.2 Product Model

File: models/Product.js

Fields:

| Field | Type | Rules |
|---|---|---|
| name | String | Required |
| brand | String | Required |
| description | String | Required |
| price | Number | Required, greater than zero |
| category | String | Required |
| image | String | Required |
| stock | Number | Required, zero or greater |
| createdAt | Date | Automatic |
| updatedAt | Date | Automatic |

Category values:
- women
- men
- unisex

Important:
- Price cannot be negative.
- Stock cannot be negative.
- Product must have a valid category.
- Only admins can add, edit, or delete products.

## 4.3 Cart Model

File: models/Cart.js

Fields:

| Field | Type | Rules |
|---|---|---|
| user | ObjectId | Reference to User, unique |
| items | Array | Product items |
| items.product | ObjectId | Reference to Product, empty for a blend |
| items.blend | Object | Perfume Lab recipe, empty for a product |
| items.quantity | Number | Positive integer |
| createdAt | Date | Automatic |
| updatedAt | Date | Automatic |

Example:

{
  "user": "USER_OBJECT_ID",
  "items": [
    {
      "product": "PRODUCT_OBJECT_ID",
      "quantity": 2
    },
    {
      "product": "ANOTHER_PRODUCT_ID",
      "quantity": 1
    }
  ]
}

Rules:
- Each customer has one cart.
- Each item is a Product or a Perfume Lab blend.
- Adding an existing product increases its quantity.
- Quantity must be a positive integer.
- Cart belongs to the authenticated user.

## 4.4 Order Model

File: models/Order.js

Fields:

| Field | Type | Rules |
|---|---|---|
| user | ObjectId | Reference to User |
| items | Array | Ordered products |
| items.product | ObjectId | Reference to Product, empty for a blend |
| items.blend | Object | Perfume Lab recipe, empty for a product |
| items.name | String | Product name snapshot |
| items.price | Number | Price at purchase |
| items.quantity | Number | Purchased quantity |
| subtotal | Number | Sum of price x quantity, calculated by backend |
| promoCode | String | Optional, code used at checkout |
| discountAmount | Number | Calculated by backend, 0 if no promo code |
| deliveryFee | Number | 75 EGP, added by backend |
| totalPrice | Number | subtotal - discountAmount + deliveryFee, calculated by backend |
| paymentMethod | String | COD |
| paymentStatus | String | pending or paid |
| status | String | Order status |
| deliveryAddress | String | Required |
| contactPhone | String | Required |
| createdAt | Date | Automatic |
| updatedAt | Date | Automatic |

Order status values:
- pending
- processing
- shipped
- delivered
- cancelled

Payment status values:
- pending
- paid

Payment method:
- COD only.

Important:
- Save product name and price at the time of purchase.
- Do not calculate order totals on the frontend.
- Promo codes reduce the subtotal only. They never reduce the delivery fee.
- COD orders start with paymentStatus = pending.
- Order status starts with pending.

## 4.5 Offer Model

File: models/Offer.js

Fields:

| Field | Type | Rules |
|---|---|---|
| code | String | Required, unique, saved in uppercase |
| discount | Number | Required, percentage from 1 to 90 |
| desc | String | Optional |
| active | Boolean | Default true |
| createdAt | Date | Automatic |
| updatedAt | Date | Automatic |

Important:
- Only admins can add, edit, or delete offers.
- Only active offers can be used at checkout.

## 4.6 Blend Model

File: models/Blend.js

A perfume a customer mixed in the Perfume Lab.

Fields:

| Field | Type | Rules |
|---|---|---|
| user | ObjectId | Reference to User |
| name | String | Required, up to 22 characters |
| top | Array of String | 1 or 2 note names |
| heart | Array of String | 1 or 2 note names |
| base | Array of String | 1 or 2 note names |
| size | Number | 30, 50, or 100 (ml) |
| createdAt | Date | Automatic |
| updatedAt | Date | Automatic |

Important:
- Price and harmony score are not saved. The backend calculates them each time.
- Notes, prices, and score rules are in utils/perfumeLab.js and must match js/lab.js.

# 5. API RESPONSE STANDARD

All modules must use the same response structure.

## 5.1 Success Response

{
  "success": true,
  "message": "Operation completed successfully",
  "data": {}
}

## 5.2 Error Response

{
  "success": false,
  "message": "Something went wrong"
}

## 5.3 HTTP Status Codes

| Code | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 400 | Invalid input |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Resource not found |
| 409 | Conflict, such as duplicate email |
| 500 | Internal server error |

Rules:
- Always return JSON.
- Use meaningful messages.
- Do not expose passwords, tokens, database credentials, or internal stack traces.
- Use the correct HTTP status code.

# 6. AUTHENTICATION API - CAROL

Base path: /api/auth

## 6.1 Register

POST /api/auth/register

Access: Public

Request:

{
  "name": "Customer Name",
  "email": "customer@example.com",
  "password": "Password123",
  "phone": "01000000000",
  "address": "Customer Address"
}

Validation:
- Name is required.
- Email must be valid.
- Email must not already exist.
- Password must meet the agreed minimum length.
- Role is assigned as customer by default.

Success:
- HTTP 201
- Return safe user information.
- Do not return password.

## 6.2 Login

POST /api/auth/login

Access: Public

Request:

{
  "email": "customer@example.com",
  "password": "Password123"
}

Validation:
- Email is required.
- Password is required.
- Credentials must be valid.

Success response:

{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "JWT_TOKEN",
    "user": {
      "id": "USER_OBJECT_ID",
      "name": "Customer Name",
      "email": "customer@example.com",
      "role": "customer"
    }
  }
}

## 6.3 User Profile

GET /api/users/profile

Access: Authenticated users.

Returns the currently logged-in user's profile.

PUT /api/users/profile

Access: Authenticated users.

Allows the user to update permitted profile fields:
- name
- phone
- address

Users must not update their own role through this endpoint.

# 7. AUTHENTICATION MIDDLEWARE - CAROL

Carol must provide:

## protect

Responsibilities:
- Read Authorization header.
- Verify JWT.
- Identify the user.
- Attach the user to req.user.
- Reject missing or invalid tokens.

## adminOnly

Responsibilities:
- Check req.user.role.
- Allow only admin users.
- Return 403 for customers.

Protected route example:

router.get("/profile", protect, getProfile);

Admin route example:

router.post(
  "/products",
  protect,
  adminOnly,
  createProduct
);

Other modules must reuse these shared middlewares.

# 8. PRODUCTS API - MARIAM

Base path: /api/products

## 8.1 Get All Products

GET /api/products

Access: Public

Returns all available products.

Optional query parameters:
- category
- search
- minPrice
- maxPrice
- page
- limit

Example:

GET /api/products?category=women&page=1&limit=10

## 8.2 Get Product by ID

GET /api/products/:id

Access: Public

Returns one product.

## 8.3 Get Products by Category

GET /api/products/category/:category

Access: Public

Supported categories:
- women
- men
- unisex

## 8.4 Search Products

GET /api/products/search?q=rose

Access: Public

Search should support product names and brands.

## 8.5 Add Product

POST /api/products

Access: Admin

Request:

{
  "name": "Rose Elegance",
  "brand": "Scentora",
  "description": "Elegant floral perfume",
  "price": 1500,
  "category": "women",
  "image": "image-url",
  "stock": 20
}

## 8.6 Update Product

PUT /api/products/:id

Access: Admin

Updates permitted product fields.

## 8.7 Delete Product

DELETE /api/products/:id

Access: Admin

Deletes a product by ID.

# 9. CART API - SHAHD

Base path: /api/cart

All endpoints require customer authentication.

## 9.1 Get Cart

GET /api/cart

Returns the authenticated customer's cart:
- items, each with id, quantity, and either product or blend
- subtotal, deliveryFee, and totalPrice (before any promo code)

The add, update, remove, and clear endpoints return the same data.

## 9.2 Add Product or Blend

POST /api/cart/add

Request:

{
  "productId": "PRODUCT_OBJECT_ID",
  "quantity": 2
}

Rules:
- Product must exist.
- Quantity must be a positive integer.
- Check stock availability.
- If product already exists, increase its quantity.

To add a Perfume Lab blend, send blend instead of productId:

{
  "blend": {
    "name": "Desert Rain",
    "top": ["Mint"],
    "heart": ["Lavender"],
    "base": ["Oud"],
    "size": 50
  },
  "quantity": 1
}

- Blends are made to order, so they have no stock. The limit is 10 of the same blend.
- The backend calculates the blend's price.

## 9.3 Update Quantity

PUT /api/cart/update/:id

id is a product ID or a cart item ID. Blends only have a cart item ID.

Request:

{
  "quantity": 3
}

Rules:
- Item must exist in cart.
- Quantity must be positive.
- Quantity cannot exceed available stock.

## 9.4 Remove Product

DELETE /api/cart/remove/:id

id is a product ID or a cart item ID.

Removes one item from cart.

## 9.5 Clear Cart

DELETE /api/cart/clear

Removes all items from the customer's cart.

# 10. ORDERS AND CHECKOUT API - SHAHD

Base path: /api/orders

All customer order endpoints require authentication.

## 10.1 Checkout

POST /api/orders/checkout

Access: Authenticated customer.

Request:

{
  "deliveryAddress": "Customer Address",
  "contactPhone": "01000000000",
  "promoCode": "SCENT15"
}

promoCode is optional.

Payment method is always COD.

The frontend must not send a trusted totalPrice, discount, or delivery fee.

Checkout process:

1. Verify customer authentication.
2. Retrieve customer's cart.
3. Check cart is not empty.
4. Verify every product exists.
5. Check available stock.
6. Calculate subtotal using database prices.
7. If a promo code was sent, check that it exists and is active, then calculate the discount from the subtotal only.
8. Add the delivery fee and calculate totalPrice.
9. Create order.
10. Save product name and price snapshots.
11. Set paymentMethod to COD.
12. Set paymentStatus to pending.
13. Set status to pending.
14. Update product stock.
15. Clear the cart.
16. Return created order.

Use MongoDB transactions where supported so order creation, stock updates, and cart clearing succeed or fail together.

## 10.2 Get My Orders

GET /api/orders/my-orders

Access: Authenticated customer.

Returns only the logged-in customer's orders.

## 10.3 Get Order Details

GET /api/orders/:id

Access: Order owner or admin.

Customers can only view their own orders.

Admins can view any order.

## 10.4 Get Active Offers

GET /api/offers

Access: Public

Returns active promo codes, used by the cart page.

## 10.5 Saved Blends

All blend endpoints require authentication. Customers can only access their own blends.

GET /api/blends

Returns the customer's saved blends with price and harmony score.

POST /api/blends

Request:

{
  "name": "Desert Rain",
  "top": ["Mint"],
  "heart": ["Lavender"],
  "base": ["Oud"],
  "size": 50
}

Rules:
- 1 or 2 notes per layer.
- Up to 20 saved blends per customer.
- Price, harmony score, and owner sent by the frontend are ignored.

DELETE /api/blends/:id

Deletes one of the customer's blends.

# 11. ADMIN API - SHAHD

Base path: /api/admin

All endpoints require:

protect + adminOnly

## 11.1 Get All Orders

GET /api/admin/orders

Returns all customer orders.

## 11.2 Update Order Status

PUT /api/admin/orders/:id/status

Request:

{
  "status": "processing"
}

Allowed statuses:
- pending
- processing
- shipped
- delivered
- cancelled

Only admins can update order status.

Status rules:
- Setting an order to delivered also sets paymentStatus to paid, because COD is collected on delivery.
- Setting an order to cancelled puts its items back in stock.
- Delivered and cancelled orders are final and cannot be changed.

## 11.3 Dashboard Statistics

GET /api/admin/stats

Suggested statistics:
- Total products.
- Total customers.
- Total orders.
- Total revenue from completed/paid orders.
- Active orders (pending, processing, or shipped).
- Pending orders.
- Delivered orders.
- Active offers.

## 11.4 Manage Offers

GET /api/admin/offers

POST /api/admin/offers

PUT /api/admin/offers/:id

DELETE /api/admin/offers/:id

Request for POST and PUT:

{
  "code": "SCENT15",
  "discount": 15,
  "desc": "Welcome 15% Off",
  "active": true
}

# 12. CHECKOUT AND PAYMENT RULES

Scentora supports Cash on Delivery only.

Rules:
- No online payment gateway is required.
- paymentMethod must be COD.
- paymentStatus starts as pending.
- Customer pays when the order is delivered.
- paymentStatus becomes paid when an admin marks the order as delivered.
- Backend calculates all totals.
- Delivery fee is 75 EGP per order.
- Promo code discounts apply to products only, never to the delivery fee.
- Backend checks product stock.
- Backend saves order snapshots.
- Cart is cleared only after successful checkout.

# 13. VALIDATION RULES

All modules must validate incoming data.

General rules:
- Required fields cannot be empty.
- Email must have valid format.
- Password must meet the agreed minimum length.
- Price must be greater than zero.
- Stock cannot be negative.
- Quantity must be a positive integer.
- MongoDB IDs must be valid.
- Category must be one of the supported categories.
- Order status must be one of the allowed statuses.
- Reject unexpected or unauthorized fields.

Never trust data just because it came from the frontend.

# 14. SECURITY RULES

- Hash passwords using bcryptjs.
- Never store plain-text passwords.
- Use JWT for authentication.
- Verify tokens on protected routes.
- Use adminOnly for administrator operations.
- Customers can access only their own carts and orders.
- Never expose password hashes.
- Never expose JWT secrets.
- Never commit .env.
- Never commit node_modules.
- Validate all incoming data.
- Do not trust user IDs or prices sent by the frontend.
- Use appropriate HTTP status codes.
- Avoid exposing internal server errors.

# 15. PROJECT FOLDER STRUCTURE

backend/
│
├── config/
│   └── db.js
│
├── controllers/
│
├── middleware/
│   ├── errorMiddleware.js
│   └── notFoundMiddleware.js
│
├── models/
│
├── routes/
│
├── utils/
│
├── validators/
│
├── app.js
├── server.js
├── package.json
├── package-lock.json
├── .env.example
└── API_CONTRACT.md

Each teammate must create their files inside the correct folders.

# 16. CODING CONVENTIONS

| Element | Convention | Example |
|---|---|---|
| Model names | PascalCase | User.js |
| Controller files | camelCase | authController.js |
| Route files | camelCase | authRoutes.js |
| Middleware files | camelCase | authMiddleware.js |
| Variables | camelCase | userId |
| Functions | camelCase | getProfile |
| Database fields | camelCase | createdAt |
| API URLs | lowercase | /api/products |

Use:
- CommonJS require/module.exports.
- Async/await for asynchronous operations.
- Consistent response format.
- Meaningful variable and function names.
- Clear separation between routes, controllers, models, and validators.

# 17. SHARED APP ROUTE REGISTRATION

Each module must export an Express Router.

During integration, app.js will register:

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/offers", offerRoutes);
app.use("/api/blends", blendRoutes);
app.use("/api/admin", adminRoutes);

Carol coordinates final route registration.

Do not overwrite app.js without coordinating with the team.

# 18. GIT WORKFLOW

Branches:

| Team member | Branch |
|---|---|
| Carol | carol |
| Shahd | shahd |
| Mariam | mariam |

Rules:

1. Work on your assigned branch.
2. Pull latest main before starting.
3. Do not commit directly to main.
4. Commit only your assigned module.
5. Push your branch to GitHub.
6. Create a Pull Request into main.
7. Review and test before merging.
8. Coordinate before modifying shared files.
9. Never commit .env or node_modules.

Example commands:

git checkout main
git pull origin main
git checkout carol

For each teammate, replace carol with their own branch name.

# 19. MODULE INTEGRATION RULES

- All modules must follow this document.
- Do not create duplicate models.
- Do not create duplicate authentication middleware.
- Keep API endpoint names consistent.
- Use the same response format.
- Coordinate changes to shared database fields.
- Coordinate modifications to app.js.
- Test each module independently.
- Test integrated endpoints before frontend connection.

# 20. TESTING CHECKLIST

## Authentication
- Register successfully.
- Reject duplicate email.
- Reject invalid login.
- Hash passwords.
- Generate JWT.
- Reject missing or invalid tokens.
- Reject customer access to admin routes.

## Products
- Retrieve all products.
- Retrieve a single product.
- Search products.
- Filter by category.
- Reject invalid product data.
- Prevent customer product management.

## Cart
- Add product.
- Increase existing product quantity.
- Update quantity.
- Remove product.
- Clear cart.
- Reject unavailable stock.
- Keep carts separated by customer.

## Orders and Checkout
- Reject empty cart.
- Reject insufficient stock.
- Calculate correct total.
- Apply a valid promo code to the subtotal only.
- Reject an invalid or inactive promo code.
- Add the delivery fee.
- Save COD payment method.
- Save product price snapshots.
- Save delivery details.
- Clear cart after successful checkout.
- Prevent customers from accessing other customers' orders.

## Perfume Lab
- Save, list, and delete a blend.
- Reject unknown notes and sizes.
- Prevent customers from seeing or deleting other customers' blends.

## Admin
- View all orders.
- Update order status.
- Add, edit, and delete promo codes.
- View dashboard statistics.
- Reject customer access.

# 21. FINAL TEAM AGREEMENT

All three team members agree to:

- Follow this shared API contract.
- Follow assigned responsibilities.
- Use the same database field names.
- Use the same API response structure.
- Reuse shared authentication middleware.
- Coordinate changes before modifying shared files.
- Test before integration.
- Use Pull Requests to merge into main.

Any changes to this contract must be discussed and agreed upon by the team before implementation.

---

END OF SCENTORA SHARED BACKEND API CONTRACT
    