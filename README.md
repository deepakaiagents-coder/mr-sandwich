# Mr. Sandwich 🍔

Production-ready food ordering platform — customer app, admin dashboard, real backend API, and persistent database.

**Your Favourite Sandwich. Made Fresh.**

## Features

### Customer App
- Register / Login / Profile management
- Browse menu with search, filters, and sorting
- Product customization (bread, size, add-ons, sauces)
- Shopping cart with server-side pricing
- Coupon system with server-side validation
- Address management with delivery zone checks
- Checkout (Cash on Delivery + Online payment via Razorpay)
- Order tracking with visual timeline
- Order history and reorder
- Favorites and notifications
- Mobile-first responsive UI with bottom navigation
- PWA installable

### Admin Dashboard
- Dashboard with today's sales, orders, and stats
- Order management with status updates
- Menu management (categories, products, customizations)
- Customer management
- Coupon management
- Delivery zone configuration
- Analytics with revenue charts
- Restaurant settings
- Audit logs

### Backend
- Express.js REST API with JWT authentication
- Role-based access control (Customer, Admin, Staff)
- Prisma ORM with SQLite (production: PostgreSQL)
- Server-side price calculation (never trust client prices)
- Razorpay payment integration with webhook verification
- Rate limiting, helmet security headers, input validation
- Notification service abstraction
- Structured logging

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TypeScript, Vite, React Router |
| Backend | Node.js, Express, TypeScript |
| Database | SQLite (dev) / PostgreSQL (production) |
| ORM | Prisma |
| Auth | JWT + bcrypt |
| Payments | Razorpay (India) |

## Quick Start

### Prerequisites
- Node.js 18+
- npm

### Installation

```bash
# Clone and install
cd mr-sandwich
npm run install:all

# Setup database
cd backend
cp .env.example .env
npx prisma migrate dev
npx prisma db seed
```

### Development

```bash
# From project root — runs backend (port 4000) + frontend (port 5173)
npm run dev

# Or separately:
npm run dev:backend
npm run dev:frontend
```

### Production Build

```bash
npm run build
cd backend && npm start
```

## Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@mrsandwich.com | password123 |
| Customer | customer@test.com | password123 |
| Staff | staff@mrsandwich.com | password123 |

## Environment Variables

See `backend/.env.example` for all variables:

```
DATABASE_URL=file:./dev.db
JWT_SECRET=your-secret
PORT=4000
FRONTEND_URL=http://localhost:5173
RAZORPAY_KEY_ID=your-key
RAZORPAY_KEY_SECRET=your-secret
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register customer |
| POST | /api/auth/login | Login |
| GET | /api/products | List products (search/filter) |
| GET | /api/categories | List categories |
| GET | /api/cart | Get cart (auth) |
| POST | /api/orders | Place order (auth) |
| GET | /api/orders | Order history (auth) |
| GET | /api/admin/dashboard | Admin stats (admin) |
| PATCH | /api/admin/orders/:id/status | Update order status |

Full API documentation in source code under `backend/src/routes/`.

## Project Structure

```
mr-sandwich/
├── backend/
│   ├── prisma/          # Schema, migrations, seed
│   └── src/
│       ├── routes/      # API routes
│       ├── services/    # Business logic
│       ├── middleware/  # Auth, errors
│       └── utils/       # Helpers
├── frontend/
│   └── src/
│       ├── pages/       # Customer + Admin pages
│       ├── components/  # Reusable UI
│       ├── contexts/    # Auth, Cart state
│       └── services/    # API client
└── shared/              # Shared types
```

## Deployment

Designed for modern cloud deployment:
- Frontend: Vercel, Netlify, or any static host
- Backend: Railway, Render, AWS, or any Node.js host
- Database: PostgreSQL (update DATABASE_URL)
- Payments: Configure Razorpay keys in production

---

Built with [BrainDaemon](https://braindaemon.com)
