# 🛒 ShopEasy – MERN Stack E-Commerce Application

ShopEasy is a full-stack demonstration e-commerce storefront built using the MERN stack. It provides a user-friendly shopping experience with product browsing, search and filtering, user authentication, shopping cart management, order history, Cash on Delivery (COD), and secure online payments through Razorpay.

## 🌐 Live Demo

🚀 **Live Website:** [ShopEasy – Visit Store](https://shopeasy-frontend-ipl5.onrender.com)

⚙️ **Backend API:** [ShopEasy Backend](https://shopeasy-backend-10xn.onrender.com)

💻 **GitHub Repository:** [SHOPEASY](https://github.com/dheeraj11011/SHOPEASY)

## ✨ Features

### 🛍️ Shopping Experience
- Browse a collection of products.
- Search products by name.
- Filter products by category.
- Sort products by price and rating.
- View product details and pricing.
- Add products to the shopping cart.
- Manage cart quantities and items.

### 🔐 Authentication
- User registration with email and password.
- Secure email/password login.
- Google Sign-In integration.
- HTTP-only session cookies.
- Protected user routes.
- User account management.

### 📦 Order Management
- Place orders using Cash on Delivery.
- Place orders using Razorpay online payments.
- View order history.
- View individual order details.
- Retry online payments for eligible orders.
- Change payment methods for eligible pending orders.
- Cancel eligible unpaid orders.

### 💳 Payment Integration
- Razorpay Checkout integration.
- Server-side payment order creation.
- Payment signature verification.
- Cash on Delivery support.
- Secure handling of payment credentials.

### 🎨 User Interface
- Responsive user interface.
- Light and dark theme support.
- Modern shopping experience.
- Interactive cart and checkout interface.

### 🔄 Product Management
- Import demonstration products from DummyJSON.
- Automatically refresh imported products every 24 hours.
- Store products in MongoDB.
- Prevent duplicate imports using source identifiers.

> **Note:** ShopEasy is a demonstration project. Imported products and prices are sample data, not a live retail catalogue.

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 18, Vite, JavaScript |
| Styling | HTML5, CSS3 |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | Google Identity Services, HTTP-only session cookies |
| Password Security | Password hashing |
| Payments | Razorpay Checkout |
| Product Data | DummyJSON API |
| Deployment | Render |
| Version Control | Git, GitHub |

## 📁 Project Structure

```text
SHOPEASY/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   ├── api.js
│   │   ├── icons.jsx
│   │   ├── main.jsx
│   │   ├── razorpay.js
│   │   ├── styles.css
│   │   └── theme.js
│   │
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── config/
│   │   └── db.js
│   │
│   ├── middleware/
│   │   └── auth.js
│   │
│   ├── models/
│   │   ├── User.js
│   │   ├── Product.js
│   │   └── Order.js
│   │
│   ├── routes/
│   │   ├── auth.js
│   │   ├── products.js
│   │   ├── orders.js
│   │   └── payment.js
│   │
│   ├── services/
│   │   └── productImporter.js
│   │
│   ├── utils/
│   │   └── authCrypto.js
│   │
│   ├── .env.example
│   ├── index.js
│   └── package.json
│
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## ⚙️ Installation and Setup

### Prerequisites

Make sure you have installed:

- Node.js 22 or newer
- npm
<<<<<<< HEAD
- MongoDB, local or hosted
- A Firebase project configured for email/password, Google sign-in, and TOTP MFA
- Razorpay API keys to enable online payments
=======
- MongoDB (local or MongoDB Atlas)
- Git
- Google OAuth Web Client ID (optional)
- Razorpay API credentials (optional)
>>>>>>> 9fe604b2f818867ea9fb6b8c829d596b29b67530

### 1. Clone the Repository

```bash
git clone https://github.com/dheeraj11011/SHOPEASY.git
```

Navigate to the project directory:

```bash
cd SHOPEASY
```

### 2. Backend Setup

Navigate to the server folder:

```bash
cd server
```

Install dependencies:

```bash
npm install
```

Create the environment file:

```powershell
Copy-Item .env.example .env
```

Open `server/.env` and configure the required environment variables.

### 3. Backend Environment Variables

| Variable | Description |
|---|---|
| `PORT` | API port. Defaults to 5000 locally. |
| `CLIENT_URL` | Frontend origin allowed by CORS. |
| `MONGO_URI` | MongoDB connection string. |
| `JWT_SECRET` | Session signing secret of at least 32 characters. |
| `GOOGLE_CLIENT_ID` | Google OAuth Web Client ID. |
| `RAZORPAY_KEY_ID` | Razorpay public Key ID. |
| `RAZORPAY_KEY_SECRET` | Razorpay secret key. |
| `DISABLE_DUMMYJSON_SYNC` | Set to `true` to disable automatic product importing. |

Start the backend development server:

```bash
npm run dev
```

For production-style local execution:

```bash
npm start
```

The backend normally runs at:

```text
http://localhost:5000
```

### 4. Frontend Setup

Open a new terminal and navigate to the client folder:

```bash
cd client
```

Install dependencies:

```bash
npm install
```

Create the frontend environment file:

```powershell
Copy-Item .env.example .env
```

Configure `client/.env`:

| Variable | Description |
|---|---|
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth Web Client ID. |
| `VITE_RAZORPAY_KEY_ID` | Razorpay public Key ID. |

Start the frontend:

```bash
npm run dev
```

Open the URL displayed by Vite, normally:

```text
http://localhost:5173
```

<<<<<<< HEAD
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
=======
The Vite development server proxies `/api` requests to the backend at `http://localhost:5000`.

## 🔑 Optional Integrations

### Google Sign-In
>>>>>>> 9fe604b2f818867ea9fb6b8c829d596b29b67530

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Create an OAuth 2.0 Client ID of type Web application.
3. Add the frontend origin to Authorized JavaScript origins.

For local development:

```text
http://localhost:5173
```

For the deployed application:

```text
https://shopeasy-frontend-ipl5.onrender.com
```

4. Configure the same Google Client ID in both environments:

Backend:

<<<<<<< HEAD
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
=======
```env
GOOGLE_CLIENT_ID=your_google_client_id
```
>>>>>>> 9fe604b2f818867ea9fb6b8c829d596b29b67530

Frontend:

```env
VITE_GOOGLE_CLIENT_ID=your_google_client_id
```

5. Restart the development servers after changing environment variables.

The backend verifies Google's ID token and requires a verified email address before signing in or creating an account.

### Razorpay Payment Integration

1. Create an account at [Razorpay](https://razorpay.com/).
2. Obtain your API Key ID and Key Secret.
3. Configure the backend:

```env
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
```

4. Configure the frontend:

```env
VITE_RAZORPAY_KEY_ID=your_razorpay_key_id
```

5. Use Razorpay test credentials during development.

**Important:** Never expose `RAZORPAY_KEY_SECRET` in frontend code or upload it to GitHub.

## 🗄️ Product Catalogue

ShopEasy imports demonstration products from DummyJSON into MongoDB.

- Products are imported when the API starts.
- The catalogue refreshes every 24 hours.
- Imported products are updated using their source and external ID to avoid duplicates.
- Sample prices are converted to approximate INR using a fixed multiplier.
- These prices are not live exchange rates or actual retail prices.

To disable automatic product importing:

```env
DISABLE_DUMMYJSON_SYNC=true
```

The API also provides:

```http
POST /api/products/seed/demo
```

This endpoint inserts or updates a small collection of sample products.

## 🔌 API Documentation

The backend provides RESTful APIs for authentication, products, orders and payments.

Most API responses use a JSON structure containing:

- `success`
- `data`
- `message`

Protected endpoints require the ShopEasy session cookie.

### Authentication APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login with email and password |
| POST | `/api/auth/google` | Google authentication |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/logout` | Logout user |

### Product APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/products` | Get all products |
| GET | `/api/products/:id` | Get product details |
| POST | `/api/products` | Create a product (Admin) |
| POST | `/api/products/seed/demo` | Insert sample products |

Product listing supports:

- `search`
- `category`
- `sort`

Available sorting options:

```text
price_asc
price_desc
rating
```

The default sorting order is newest first. Product listing is limited to 100 results.

### Order APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/orders` | Get user orders |
| POST | `/api/orders` | Create an order |
| GET | `/api/orders/:id` | Get order details |
| POST | `/api/orders/:id/razorpay-order` | Create or resume Razorpay payment |
| POST | `/api/orders/verify-payment` | Verify payment |
| PATCH | `/api/orders/:id/payment-method` | Update eligible pending order payment method |
| POST | `/api/orders/:id/cancel` | Cancel eligible unpaid order |

### Additional Payment APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/payments/create-order` | Create a payment |
| POST | `/api/payments/verify` | Verify a payment |

## 📦 Order and Payment Workflow

- Order totals are calculated on the backend using current database prices.
- Stock is reserved when an order is created.
- Stock is restored when an eligible unpaid order is cancelled.
- Online payments are verified by the backend before an order is marked as paid.
- Cash-on-Delivery orders do not require Razorpay checkout.
- Eligible pending orders can have their payment method changed.

## 🚀 Deployment

ShopEasy is deployed using Render.

**Frontend – Render Static Site**

https://shopeasy-frontend-ipl5.onrender.com

**Backend – Render Web Service**

https://shopeasy-backend-10xn.onrender.com

**Deployment configuration:**

| Setting | Frontend | Backend |
|---|---|---|
| Hosting | Render Static Site | Render Web Service |
| Root Directory | `client` | `server` |
| Build Command | `npm install && npm run build` | `npm install` |
| Publish Directory | `dist` | Not applicable |
| Start Command | Not applicable | `npm start` |

### Production Environment Configuration

Configure production environment variables through the Render dashboard.

Backend:

- `NODE_ENV=production`
- `MONGO_URI`
- `JWT_SECRET`
- `GOOGLE_CLIENT_ID`
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `CLIENT_URL=https://shopeasy-frontend-ipl5.onrender.com`

Frontend:

- `VITE_GOOGLE_CLIENT_ID`
- `VITE_RAZORPAY_KEY_ID`

The frontend uses `/api` requests, which are routed to the backend using Render rewrite rules.

Keep production credentials private.

## 🔒 Security Notes

- Environment files are excluded from Git using `.gitignore`.
- Use `.env.example` as a configuration template.
- Never commit actual passwords, API secrets or database credentials.
- Use a unique, random JWT secret of at least 32 characters.
- Passwords are stored using password hashing.
- Authentication uses signed HTTP-only session cookies.
- Production cookies use the secure flag.
- Google ID tokens are verified by the backend.
- Payment verification is performed by the backend.
- Use HTTPS for production deployments.

## 💻 Development Commands

| Directory | Command | Description |
|---|---|---|
| Client | `npm install` | Install frontend dependencies |
| Client | `npm run dev` | Start Vite development server |
| Client | `npm run build` | Build production frontend |
| Client | `npm run preview` | Preview production build |
| Server | `npm install` | Install backend dependencies |
| Server | `npm run dev` | Start backend with Nodemon |
| Server | `npm start` | Start backend using Node.js |

No automated test script is currently defined in the package manifests.

## ⚠️ Project Limitations

<<<<<<< HEAD
- Keep `.env` files private; `.gitignore` excludes them. Use `.env.example` as a template and never commit real credentials.
- Use a unique, random `JWT_SECRET` of at least 32 characters.
- In production, serve the client and API over HTTPS and set `CLIENT_URL` to the deployed client origin.
- The session cookie is HTTP-only and uses the `secure` flag in production.
- Configure Firebase authorized domains and production Razorpay credentials for each deployment environment.
=======
- This is a demonstration e-commerce application, not a production retail marketplace.
- Products and prices imported from DummyJSON are sample data.
- Razorpay online payments require valid API credentials.
- Google Sign-In requires a configured OAuth Web Client ID.
- There is no admin UI or role-management endpoint.
- An administrator role must be assigned directly in MongoDB before using the product-creation endpoint.
- Production integrations must be configured separately from local development.

## 👨‍💻 Author

**Dheeraj Kotla**

GitHub: [@dheeraj11011](https://github.com/dheeraj11011)

Project Repository: [ShopEasy – GitHub](https://github.com/dheeraj11011/SHOPEASY)

---

## ⭐ Support

If you find this project interesting, consider giving the repository a star!

**Thank you for checking out ShopEasy!**
>>>>>>> 9fe604b2f818867ea9fb6b8c829d596b29b67530
