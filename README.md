# ShopEase ecommerce website

ShopEase is a small online store. The browser shows the pages. An Express server checks logins and saves products, orders, and users in MongoDB.

An intern can run the shop on one computer without Firebase. Accounts created on the old Firebase deployment are not in this database. People register again after MongoDB is connected.

## Directory tree

```text
Ecommerce-Website/
├── README.md
├── frontend/                         Static shop pages
│   ├── index.html                    Home
│   ├── products.html                 Product list
│   ├── product.html                  One product
│   ├── cart.html                     Cart and checkout
│   ├── login.html                    Customer login
│   ├── register.html                 Create account
│   ├── orders.html                   My orders
│   ├── profile.html                  My profile
│   ├── css/
│   │   ├── style.css                 Shared layout
│   │   ├── products.css              Product pages
│   │   ├── cart.css                  Cart
│   │   ├── auth.css                  Login and register
│   │   └── admin.css                 Admin pages
│   ├── js/
│   │   ├── config.js                 API address and storage keys
│   │   ├── api.js                    All HTTP calls to the backend
│   │   ├── auth.js                   Login and register forms
│   │   ├── nav.js                    Header links and cart count
│   │   ├── products.js               Product list page
│   │   ├── product.js                Product detail page
│   │   ├── cart.js                   Cart stored in the browser
│   │   ├── orders.js                 Customer order list
│   │   ├── profile.js                Profile page
│   │   ├── admin_login.js            Admin sign-in
│   │   ├── admin_dashboard.js        Add a product, counts
│   │   ├── admin_orders.js           Update order status
│   │   └── manage_products.js        Edit and delete products
│   └── admin/
│       ├── admin_login.html
│       ├── dashboard.html
│       ├── manage_products.html
│       └── orders.html
└── backend/                          Express API
    ├── .env                          Secrets. Not committed.
    ├── .gitignore
    ├── package.json                  npm start and npm run dev
    └── src/
        ├── server.js                 App entry. Mounts every route.
        ├── config/db.js              MongoDB connection
        ├── middleware/auth.js        Checks the login token and admin role
        ├── models/
        │   ├── User.js               name, email, password hash, role
        │   ├── Product.js            name, price, stock, image
        │   └── Order.js              items, total, address, status
        └── routes/
            ├── authRoutes.js         POST /api/auth/register and /login
            ├── productRoutes.js      Product list and admin edits
            ├── profileRoutes.js      GET and PUT /api/profile/me
            ├── orderRoutes.js        Place an order, list orders
            └── adminRoutes.js        GET /api/admin/dashboard
```

## How a click becomes a saved order

```mermaid
flowchart TD
    A[Browser page in frontend] --> B[frontend/js/api.js]
    B --> C{Token in localStorage?}
    C -->|yes| D[Send Authorization Bearer token]
    C -->|no| E[Send JSON only]
    D --> F[Express server.js]
    E --> F
    F --> G[Route file under backend/src/routes]
    G --> H{Route needs login?}
    H -->|yes| I[middleware/auth.js verifies JWT]
    H -->|no| J[Mongoose model]
    I --> K{Admin route?}
    K -->|yes and role is admin| J
    K -->|not admin| L[403 response]
    J --> M[(MongoDB ecommerce database)]
    M --> N[JSON response]
    N --> A
```

## Request path in words

1. The HTML page loads `config.js`, then `api.js`, then the page script.
2. `config.js` sets the API to `http://127.0.0.1:5000`.
3. `api.js` calls that server with `fetch`. After login it stores `shopease_token` in `localStorage` and sends it as `Authorization: Bearer ...`.
4. `server.js` allows browser calls with CORS, reads JSON, and sends the URL to a route file.
5. Protected routes run `verifyToken`. Admin routes also run `requireAdmin`.
6. The route uses a Mongoose model. Mongoose talks to the `ecommerce` database.
7. The route returns `{ success: true, ... }` or an error message. The page script shows that message.

## Folder guide

### `frontend/`

These files are plain HTML, CSS, and JavaScript. There is no React app and no `package.json` in this folder. A small static server only hosts the files.

| Page | Script | What it does |
| --- | --- | --- |
| `index.html` | `nav.js` | Store home and header |
| `products.html` | `products.js` | Loads `GET /api/products` |
| `product.html` | `product.js` | Loads one product |
| `cart.html` | `cart.js` | Cart stays in the browser until checkout |
| `login.html`, `register.html` | `auth.js` | Create account or sign in |
| `orders.html` | `orders.js` | Orders for the signed-in user |
| `profile.html` | `profile.js` | Name, email, and role |
| `admin/*.html` | `admin_*.js`, `manage_products.js` | Admin catalog and orders |

`css/` only changes appearance. Business rules are not in the CSS.

The cart key is `shopease_cart`. The cart is not in MongoDB until the customer places the order.

### `backend/src/server.js`

This file starts the API.

| URL | Route file |
| --- | --- |
| `GET /` | Welcome JSON |
| `GET /health` | `{ "status": "OK" }` |
| `/api/auth` | `authRoutes.js` |
| `/api/products` | `productRoutes.js` |
| `/api/profile` | `profileRoutes.js` |
| `/api/orders` | `orderRoutes.js` |
| `/api/admin` | `adminRoutes.js` |

`npm run dev` runs `node --watch src/server.js`, so saving a backend file restarts the process.

### `backend/src/config/db.js`

Reads `MONGODB_URI` from `backend/.env` and calls `mongoose.connect`. If the variable is missing, the process still starts and later database calls fail. A bad password or a broken URI stops startup. The database name in the URI is `ecommerce`. Mongoose creates that database on the first successful save.

### Models

| Model | Collection | Important fields |
| --- | --- | --- |
| `User` | `users` | `name`, `email`, `password` (bcrypt hash), `role` (`customer` or `admin`) |
| `Product` | `products` | `name`, `description`, `category`, `image_url`, `price`, `stock` |
| `Order` | `orders` | `ownerUid`, `items`, `total`, `shipping_address`, `status` |

Order status is one of `pending`, `processing`, `shipped`, `delivered`, `cancelled`.

### Auth

`POST /api/auth/register` stores a customer. The password must be at least 8 characters. The hash is created with bcrypt. The plain password is never stored.

`POST /api/auth/login` checks the password and returns a JWT plus the profile. The token expires in 7 days. `JWT_SECRET` in `.env` signs the token.

`middleware/auth.js` reads the Bearer token, loads the user, and sets `req.user`. `requireAdmin` allows the request only when `role` is `admin`.

New accounts are customers. To make an admin, open the user in MongoDB Atlas and set `role` to `admin`, then sign in again.

### Orders

`POST /api/orders` requires a logged-in user. The server loads each product, checks stock, subtracts the quantity, and saves the order with the price from the database. The browser cart is cleared only after that request succeeds.

## Run it locally

Install Node.js 22. Create a free MongoDB Atlas cluster, a database user, and allow your IP address.

Create `backend/.env`. Do not commit this file. Replace the password and host with the Atlas values. Do not leave the characters `<db_password>` in the line.

```text
PORT=5000
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster0.example.mongodb.net/ecommerce?retryWrites=true&w=majority
JWT_SECRET=a-long-private-string
```

Terminal 1, backend:

```powershell
cd backend
npm install
npm run dev
```

Wait for `MongoDB connected.` and `Server running on port 5000`. Open `http://127.0.0.1:5000/health` and expect `{"status":"OK"}`.

Terminal 2, frontend:

```powershell
cd frontend
npx --yes serve -p 5500
```

Open `http://localhost:5500`.

On Windows, the shop must call `http://127.0.0.1:5000`, which is already set in `frontend/js/config.js`. Opening the HTML file directly from the disk often causes `Failed to fetch`. Use the frontend server instead.

## See data in Atlas

1. Open the cluster and choose **Browse Collections**.
2. Open the database `ecommerce`.
3. `users`, `products`, and `orders` appear after the first successful save of each type.

## What an intern should not change by accident

- Do not commit `backend/.env` or a database password.
- Do not point `API_BASE` at `localhost` on Windows if `127.0.0.1` already works.
- Product price and stock on an order come from MongoDB, not from the cart price alone.
- Customer pages and admin pages share `api.js`. A change there affects login, products, and orders together.
