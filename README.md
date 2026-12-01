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
- A Firebase project configured for email/password, Google sign-in, and TOTP MFA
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

**Two-factor authentication (authenticator app)**

Authentication uses Firebase Authentication. Email/password and Google are first factors; a time-based one-time password (TOTP) from an authenticator app is required as the second factor. No phone number or SMS is used.

1. In Firebase Console, enable **Email/Password** and **Google** sign-in providers.
2. Upgrade Firebase Authentication to **Firebase Authentication with Identity Platform**, then enable TOTP multi-factor authentication. See the [Firebase TOTP MFA setup guide](https://firebase.google.com/docs/auth/web/totp-mfa).
3. Add `localhost` and your deployed client host to Firebase Authentication's authorized domains.
4. Register a Firebase web app and copy its settings into `client/.env` using the `VITE_FIREBASE_*` names from `client/.env.example`.
5. Create a Firebase Admin service account for the same project. Set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` in `server/.env`, or place its JSON key at `server/config/serviceAccountKey.json`. Keep the key private; this path is git-ignored.
6. Set a strong `JWT_SECRET`, then restart both the API and Vite client.

On first sign-in, ShopEasy displays a setup key for the user to add to an authenticator app; the user enters the app's current code to finish enrollment. Email/password accounts must verify their email before enrollment. Later email/password and Google sign-ins require a fresh authenticator code. The backend verifies Firebase ID tokens and only creates a ShopEasy session after confirming the TOTP second-factor claim.

Existing accounts that enrolled SMS before this change must have their old phone factor removed before they can enroll TOTP. A project admin can use the Firebase Admin SDK to update that user's multi-factor enrollment; set `multiFactor.enrolledFactors` to `null` or an empty array to remove all existing factors. See [Firebase's guide to managing MFA users](https://firebase.google.com/docs/auth/admin/manage-mfa-users). The app no longer sends SMS codes or accepts phone as a second factor.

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
| `POST` | `/api/auth/register` | Legacy email/password API; returns `403` while Firebase handles registration | Not used by client |
| `POST` | `/api/auth/login` | Legacy email/password API; returns `403` while Firebase handles sign-in | Not used by client |
| `POST` | `/api/auth/google` | Verify a Firebase ID token with completed TOTP MFA and create a ShopEasy session | Public |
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
- Configure Firebase authorized domains and production Razorpay credentials for each deployment environment.
