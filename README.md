# ShopEasy

ShopEasy is a demo e-commerce storefront with a React client and an Express API. It supports product browsing, a shopping cart, account sign-in, order history, cash on delivery, and online checkout through Razorpay.

## Features

- Browse, search, filter by category, and sort products by price or rating.
- Manage a cart and submit orders with cash on delivery or Razorpay.
- Register and sign in with email/password, or use Google sign-in.
- View orders, update the payment method for eligible pending orders, retry online payment, and cancel eligible unpaid orders.
- Switch between light and dark themes.
- Import and periodically refresh demo products from DummyJSON.

This is a demonstration project. Imported products and prices are sample data, not a live retail catalogue.

## Technology

- **Client:** React 18, Vite, CSS
- **API:** Node.js, Express
- **Database:** MongoDB with Mongoose
- **Authentication:** signed, HTTP-only session cookie; Google Identity Services for Google sign-in
- **Payments:** Razorpay Checkout

## Project layout

```text
client/
  src/
    App.jsx              Storefront, cart, checkout, orders, and sign-in UI
    api.js               Client API requests
    razorpay.js          Razorpay Checkout integration
    styles.css           Application styles
  .env.example           Client environment variable example
  package.json
server/
  config/                Database connection
  middleware/            Authentication and authorization
  models/                User, product, and order schemas
  routes/                Authentication, product, order, and payment APIs
  services/              DummyJSON product import
  utils/                 Session and password utilities
  .env.example           Server environment variable example
  package.json
```

## Requirements

- Node.js **22 or newer**
- npm
- MongoDB, local or hosted
- A Google OAuth 2.0 Web client ID to enable Google sign-in
- Razorpay API keys to enable online payments

The storefront can also run without Google or Razorpay credentials; those integrations will be unavailable until configured.

## Local setup

Run the API and client in separate terminals.

### 1. Configure and start the API

```powershell
cd server
npm install
Copy-Item .env.example .env
```

Edit `server/.env` and set at least:

| Variable | Description |
| --- | --- |
| `PORT` | API port; defaults to `5000`. |
| `CLIENT_URL` | Client origin allowed by CORS; defaults to `http://localhost:5173`. |
| `MONGO_URI` | MongoDB connection string; defaults to `mongodb://localhost:27017/shopeasy`. |
| `JWT_SECRET` | Session signing secret; use a random value at least 32 characters long. |
| `DISABLE_DUMMYJSON_SYNC` | Set to `true` to disable importing and refreshing demo products. |

Then start the API:

```powershell
npm run dev
```

Use `npm start` for the non-watch server command.

### 2. Configure and start the client

In another terminal:

```powershell
cd client
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). The Vite development server proxies `/api` requests to `http://localhost:5000`.

### 3. Optional integrations

**Google sign-in**

1. Create a Google OAuth 2.0 client of type **Web application**.
2. Add the client origin (for local development, `http://localhost:5173`) to its authorized JavaScript origins.
3. Set the same client ID in both environments:
   - `GOOGLE_CLIENT_ID` in `server/.env`
   - `VITE_GOOGLE_CLIENT_ID` in `client/.env`
4. Restart the API and Vite client after changing environment variables.

The API verifies Google's ID token and requires a verified email address before creating or signing into an account.

**Razorpay**

- Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `server/.env`.
- Set `VITE_RAZORPAY_KEY_ID` in `client/.env` to the matching public key ID.
- Use Razorpay test credentials during development. Do not expose the key secret in the client.

## Product catalogue

When the API starts, it imports products from DummyJSON into MongoDB and refreshes the catalogue every 24 hours. Imported products are upserted using their source and external ID to avoid creating duplicates. The importer maps sample prices to approximate INR using a fixed multiplier; these are not live exchange-rate or real retail prices.

To disable automatic importing, set `DISABLE_DUMMYJSON_SYNC=true` in `server/.env`. The API also provides `POST /api/products/seed/demo` to insert or update a small set of sample products.

## API overview

API responses generally use a JSON object with a `success` field and, when applicable, `data` and `message`. Protected routes require the ShopEasy session cookie created by sign-in.

| Method | Path | Purpose | Access |
| --- | --- | --- | --- |
| `GET` | `/` | API health/welcome response | Public |
| `POST` | `/api/auth/register` | Create an email/password account | Public |
| `POST` | `/api/auth/login` | Sign in with email/password | Public |
| `POST` | `/api/auth/google` | Verify a Google credential and sign in | Public |
| `GET` | `/api/auth/me` | Return the signed-in user | Session |
| `POST` | `/api/auth/logout` | Clear the session cookie | Public |
| `GET` | `/api/products` | List products; supports `search`, `category`, and `sort` query parameters | Public |
| `GET` | `/api/products/:id` | Get a product | Public |
| `POST` | `/api/products` | Create a product | Admin session |
| `POST` | `/api/products/seed/demo` | Seed sample products | Public |
| `GET` | `/api/orders` | List the signed-in user's orders | Session |
| `POST` | `/api/orders` | Create an order | Session |
| `GET` | `/api/orders/:id` | Get one of the signed-in user's orders | Session |
| `POST` | `/api/orders/:id/razorpay-order` | Start or resume online payment | Session |
| `POST` | `/api/orders/verify-payment` | Verify a Razorpay payment | Session |
| `PATCH` | `/api/orders/:id/payment-method` | Change payment method on an eligible pending order | Session |
| `POST` | `/api/orders/:id/cancel` | Cancel an eligible unpaid order and release its stock | Session |

The server also mounts `/api/payments/create-order` and `/api/payments/verify` routes. The current storefront uses the order-based Razorpay routes listed above.

Product sorting values are `price_asc`, `price_desc`, and `rating`; the default order is newest first. Product listing is limited to 100 results.

New users have the `customer` role by default. There is no admin UI or role-management endpoint; an administrator role must be assigned directly in MongoDB before using the product-creation endpoint.

## Order and payment behavior

- The API calculates order totals from current database prices rather than trusting prices sent by the client.
- Stock is reserved when an order is created and restored when an eligible unpaid order is cancelled.
- Online payments are verified by the API before being marked paid.
- Cash-on-delivery orders do not go through the Razorpay payment flow.

## Development commands

| Directory | Command | Description |
| --- | --- | --- |
| `client` | `npm run dev` | Start Vite development server |
| `client` | `npm run build` | Create a production client build in `client/dist` |
| `client` | `npm run preview` | Preview a production build |
| `server` | `npm run dev` | Start API with Nodemon |
| `server` | `npm start` | Start API with Node.js |

No automated test script is currently defined in the package manifests.

## Security and configuration notes

- Keep `.env` files private; `.gitignore` excludes them. Use `.env.example` as a template and never commit real credentials.
- Use a unique, random `JWT_SECRET` of at least 32 characters.
- In production, serve the client and API over HTTPS and set `CLIENT_URL` to the deployed client origin.
- The session cookie is HTTP-only and uses the `secure` flag in production.
- Configure production OAuth origins and production Razorpay credentials separately from local development.
