# Gatherly — Event & Ticket Management Platform

[![Next.js](https://img.shields.io/badge/Next.js-16.5.0-black?style=flat&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2.6-blue?style=flat&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3-blue?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8?style=flat&logo=tailwind-css)](https://tailwindcss.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16+-336791?style=flat&logo=postgresql)](https://www.postgresql.org/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-0.45.2-C5F74F?style=flat&logo=drizzle)](https://orm.drizzle.team/)
[![Stripe](https://img.shields.io/badge/Stripe-Payments-635bff?style=flat&logo=stripe)](https://stripe.com/)

**Gatherly** is a full-stack event discovery, interactive seat reservation, and automated ticketing platform inspired by **BookMyShow**. Built with Next.js 16 (App Router), React 19, TypeScript, PostgreSQL, and Drizzle ORM, it delivers an end-to-end booking workflow for attendees alongside venue management, custom seat layouts, attendee rosters, and analytics for organizers and admins.

The codebase spans **92 API route handlers**, a **32-table PostgreSQL schema** with Row-Level Security (RLS) policies, an **11-provider payment registry** with server-side cryptographic verification, **PDFKit + QR/barcode digital ticketing**, **TOTP multi-factor authentication**, and **108 seeded events** across 10 entertainment categories.

---

## Table of Contents

- [Event Catalog (108 Seeded Events)](#event-catalog-108-seeded-events)
- [Key Features](#key-features)
  - [For Attendees](#for-attendees)
  - [For Organizers & Admins](#for-organizers--admins)
  - [Security & Data Integrity](#security--data-integrity)
- [System Architecture](#system-architecture)
- [Payment Gateway Engine](#payment-gateway-engine)
- [Tech Stack](#tech-stack)
- [Database Schema (32 Tables)](#database-schema-32-tables)
- [Available Seed Scripts](#available-seed-scripts)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation & Setup](#installation--setup)
  - [Environment Configuration](#environment-configuration)
  - [Push Schema, RLS & Seed Events](#push-schema-rls--seed-events)
- [Project Structure](#project-structure)
- [Available Scripts & Testing](#available-scripts--testing)
- [Documentation & Academic Deliverables](#documentation--academic-deliverables)
- [License](#license)

---

## Event Catalog (108 Seeded Events)

The database seed scripts populate **108 events** spanning **10 categories** (`Movies`, `Stream`, `Activities`, `Plays`, `Music`, `Sports`, `Food`, `Comedy`, `Tech`, and `Business`), modeled after national and Surat regional BookMyShow listings:

```text
Total Seeded Events: 108
├── Movies: 28 (National blockbusters & Surat multiplex releases)
├── Stream: 22 (Online streaming premieres & specials)
├── Activities: 18 (Theme parks, water parks, VR zones & riverfront attractions)
├── Plays: 12 (Gujarati & Hindi theatre productions)
├── Music: 11 (Stadium concerts & live music festivals)
├── Sports: 6 (Marathons, cricket & kabaddi tournaments)
├── Food: 4 (Food carnivals & culinary festivals)
├── Comedy: 3 (Stand-up comedy specials & open mics)
└── Tech & Business: 4 (2 Tech + 2 Business summits & startup mixers)
```

---

## Key Features

### For Attendees
- **Multi-Category Discovery & Search:** Browse and filter across 10 categories with URL-synchronized search and category parameters.
- **INR Native Pricing & Transparent Fee Breakdown:** Formatted rupee pricing (`src/lib/format.ts`) with server-computed platform fee (`₹5`), convenience fee (`₹25`), `18%` GST on fees, coupon discounts, and wallet deductions.
- **Interactive Seat Reservation Map:** Grid-based seat selection (`Standard`, `Premium`, `VIP`, and `Accessible` tiers) with live availability and transactional **10-minute temporary seat holds** (up to 8 seats per hold) with automatic expiry release.
- **Multi-Gateway Checkout:** Supports Stripe, Razorpay, Cashfree, PhonePe, PayPal, PayU, CCAvenue, Gatherly Wallet, Bank Transfer, Box Office (`cash_on_event`), and Free Ticket flows.
- **Automated Digital Passes & Receipts:** Server-generated A4 vector **PDF tickets and receipts** (`PDFKit`) embedded with scannable **QR codes** (`qrcode`) and Code-39 SVG barcodes (`src/lib/barcode.ts`), dispatched via email (`Nodemailer`).
- **Self-Service & Engagement:** Booking management (`/bookings`), ticket downloads (`/tickets/[reference]`), ticket transfers, waitlists, wishlists/favorites, event reviews, comments, likes, follows, loyalty points, referrals, and gift cards.

### For Organizers & Admins
- **Organizer & Admin Dashboards:** Track ticket sales, revenue analytics, capacities, and user/event administration (`/dashboard`, `/admin`).
- **Event & Venue Management:** Create events, manage venues (`/venues`), and configure custom row/column seat layouts with VIP rows and accessible seats.
- **Live Attendee Rosters & CSV Export:** Inspect attendee lists and download CSV exports protected against CSV formula injection.
- **AI & Marketing Helpers:** Event description, SEO metadata, banner suggestion, and concierge helpers (`src/lib/ai-service.ts`), plus coupon and reminder management.
- **Automated Refunds & Cancellations:** Transaction-safe cancellations and inventory restoration.

### Security & Data Integrity
- **Session & Token Security:** Short-lived `HS256` JWT access tokens + rotating SHA-256-hashed refresh tokens stored in `httpOnly`, `SameSite=Lax` cookies (`Secure` in production/HTTPS), with no auth tokens persisted in `localStorage`.
- **Password & MFA Hardening:** `bcryptjs` (cost factor `12`) enforcing a `12–72` byte password policy, plus TOTP Multi-Factor Authentication with `AES-256-GCM` encrypted secrets (`enc:v1:`), replay protection, and SHA-256-hashed backup codes (including post-OAuth MFA challenge enforcement).
- **Role-Based Access Control (RBAC) & Ownership Checks:** Strict server-side authorization across attendee, organizer, and admin routes, preventing BOLA/IDOR on tickets, invoices, receipts, refunds, attendees, layouts, and analytics.
- **Network & Request Protection (`src/proxy.ts`):** Endpoint-scoped sliding-window rate limiting across `/api/:path*`, strict CORS origin allowlisting, and CSRF `Origin` / `Sec-Fetch-Site` checks on state-mutating requests.
- **Input, Upload & Database Hardening:** Magic-byte + MIME + extension validation with UUID filenames (`src/lib/secure-upload.ts`), HTML/URL/redirect/CSV sanitization (`src/lib/sanitize.ts`), `productionBrowserSourceMaps: false`, and PostgreSQL Row-Level Security (RLS) policies ([drizzle/0001_enable_rls.sql](drizzle/0001_enable_rls.sql)) paired with `withUserRlsContext()`.

---

## System Architecture

```mermaid
graph TD
    Client["Client Browser (React 19 / Next.js)"] -->|"HTTPS / JSON"| Proxy["src/proxy.ts (Rate Limit, CORS, CSRF)"]
    Proxy --> AppRouter["Next.js 16 App Router (92 API Routes)"]

    subgraph "Application & Security Layer"
        AppRouter --> AuthRBAC["JWT / Refresh / TOTP MFA / RBAC"]
        AuthRBAC --> EventsAPI["Events, Venues & Analytics API"]
        AuthRBAC --> SeatSvc["Seat Reservation Engine (10-min TTL)"]
        AuthRBAC --> PaymentSvc["Payment Service & Provider Registry"]
        AuthRBAC --> TicketGen["PDFKit, QRCode, Barcode & Sanitizer"]
    end

    subgraph "Payment Gateway Engine (11 Providers)"
        PaymentSvc --> Gateways["Stripe | Razorpay | Cashfree | PhonePe | PayPal | PayU | CCAvenue"]
        PaymentSvc --> LedgerFlows["Gatherly Wallet | Bank Transfer | Box Office | Free Pass"]
    end

    subgraph "Data & Persistence Layer"
        EventsAPI --> DrizzleORM["Drizzle ORM 0.45.2"]
        SeatSvc --> DrizzleORM
        PaymentSvc --> DrizzleORM
        DrizzleORM --> Postgres[("PostgreSQL 16+ (32 Tables + RLS)")]
    end

    subgraph "Notification & Delivery"
        TicketGen --> Nodemailer["SMTP / Nodemailer"]
    end
```

---

## Payment Gateway Engine

Gatherly uses a centralized [`PaymentProviderRegistry`](src/lib/payments/registry.ts) across **11 registered providers**, calculating totals server-side and enforcing fail-closed verification before confirming paid bookings:

| Provider ID | Display Name | Verification / Settlement Mechanism | Supported Currencies |
|---|---|---|---|
| `stripe` | Stripe Checkout | Hosted Checkout Session (`stripe.checkout.sessions.retrieve`) & webhook signature | `USD`, `INR`, `EUR`, `GBP` |
| `razorpay` | Razorpay Checkout | Official Orders API + HMAC-SHA256 signature & webhook verification | `INR` |
| `cashfree` | Cashfree Payments | PG Orders API + timestamped HMAC-SHA256 webhook & order status check | `INR` |
| `phonepe` | PhonePe Payment Gateway | Standard PG flow + SHA-256 Base64 payload checksum (`###saltIndex`) | `INR` |
| `paypal` | PayPal Checkout | PayPal v2 REST Orders API capture & webhook verification | `USD`, `EUR`, `GBP`, `INR` |
| `payu` | PayU Hosted Checkout | Hosted form flow + SHA-512 forward/reverse hash verification | `INR` |
| `ccavenue` | CCAvenue PG | AES-128-CBC encrypted checkout/response & order status check | `INR` |
| `wallet` | Gatherly Wallet | ACID transactional internal wallet balance debit | `INR` |
| `bank_transfer` | Direct Bank Transfer | Virtual escrow reference (`NEFT/RTGS/IMPS`); requires settlement reconciliation | `INR` |
| `cash_on_event` | Pay at Box Office | Reservation token (`BOX-*`); requires gate counter settlement verification | `INR` |
| `free` | Free Ticket Registration | Server-verified zero-amount registration | `INR`, `USD` |

---

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Framework** | Next.js `16.5.0` (App Router) | Server Components, API routes, proxy middleware |
| **UI Library** | React `19.2.6` | Interactive client & server UI rendering |
| **Language** | TypeScript `5.9.3` | End-to-end static typing across frontend, APIs, and schema |
| **Styling & Motion** | Tailwind CSS `4.1.17`, Framer Motion `12.43.0`, Lucide React | Responsive UI styling, animations, and icons |
| **State Management** | Zustand `5.0.14` | Client authentication & UI state (in-memory, no token persistence) |
| **Database & ORM** | PostgreSQL (`pg 8.20.0`), Drizzle ORM `0.45.2`, Drizzle Kit `0.31.10` | Relational persistence, migrations, and RLS-scoped transactions |
| **Auth & Security** | `jsonwebtoken 9.0.3`, `bcryptjs 3.0.3`, Node `crypto` | JWT/refresh tokens, bcrypt (cost 12), AES-256-GCM MFA, HMACs |
| **Payments** | Stripe SDK `22.4.0` + REST/Crypto Gateway Integrations | Multi-gateway checkout, refunds, and webhook verification |
| **Ticketing & Email** | `pdfkit 0.19.1`, `qrcode 1.5.4`, `nodemailer 10.6.3` | A4 PDF tickets/receipts, QR passes, and email attachments |

---

## Database Schema (32 Tables)

Defined in [`src/db/schema.ts`](src/db/schema.ts) with PostgreSQL RLS policies in [`drizzle/0001_enable_rls.sql`](drizzle/0001_enable_rls.sql):

- **Identity & Auth (3):** `users`, `refresh_tokens`, `sessions`
- **Venues & Spatial Seating (3):** `venues`, `seat_layouts`, `seat_reservations`
- **Events & Social Engagement (6):** `events`, `reviews`, `follows`, `favorites`, `event_likes`, `event_comments`
- **Ticketing & Bookings (3):** `bookings`, `ticket_transfers`, `waitlist`
- **Payments & Financial Ledger (9):** `orders`, `payments`, `transactions`, `saved_payment_methods`, `payment_logs`, `webhook_logs`, `invoices`, `receipts`, `refunds`
- **Loyalty & Promotions (5):** `coupons`, `gift_cards`, `loyalty_points`, `memberships`, `referrals`
- **Operations & Alerts (3):** `audit_logs`, `notifications`, `push_subscriptions`

---

## Available Seed Scripts

All seed scripts are located in [`src/db/`](src/db/) and run via `tsx`:

| Command | Script | Seeded Events | Notes |
|---|---|---|---|
| `npm run db:seed:bms` | `src/db/bookmyshow-seed.ts` | 33 events | National movies, concerts, plays, sports & activities |
| `npm run db:seed:surat` | `src/db/bookmyshow-surat-seed.ts` | 24 events | Surat movies, concerts, festivals & local shows |
| `npm run db:seed:stream` | `src/db/bookmyshow-stream-seed.ts` | 20 events | Online streaming premieres & specials |
| `npm run db:seed:plays` | `src/db/bookmyshow-surat-plays-seed.ts` | 7 events | Gujarati & Hindi theatre plays |
| `npm run db:seed:activities` | `src/db/bookmyshow-surat-activities-seed.ts` | 10 events | Theme parks, water parks & VR activities |
| `npm run db:seed` | `src/db/seed.ts` | 14 events | Sample multi-category events + `organizer@demo.com` & `attendee@demo.com` |

> **Security Note:** Seed scripts refuse to execute when `NODE_ENV=production` and contain no hardcoded default passwords. To set a known password for seeded demo users in local development, export `DEMO_SEED_PASSWORD` before running `npm run db:seed` (otherwise a random password hash is generated).

---

## Getting Started

### Prerequisites
- **Node.js**: v20.x or higher
- **PostgreSQL**: v16+ local instance or cloud PostgreSQL (e.g., [Neon](https://neon.tech/))

### Installation & Setup

```bash
# 1. Clone the repository
git clone https://github.com/meet-patel12/Gatherly-Event-Ticket-Management-Platform.git
cd Gatherly-Event-Ticket-Management-Platform

# 2. Install dependencies
npm install

# 3. Create .env in the project root (see Environment Configuration below)
```

### Environment Configuration

Create a `.env` file in the project root and configure the required variables:

```env
# Database (PostgreSQL / Neon)
DATABASE_URL="postgresql://postgres:password@127.0.0.1:5432/event_management?sslmode=verify-full&channel_binding=require"

# Security & Origin Configuration
JWT_SECRET="replace-with-at-least-48-random-bytes"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
CORS_ALLOWED_ORIGINS="http://localhost:3000"
CRON_SECRET="replace-with-random-secret"

# Payment Environment ("sandbox" | "production")
PAYMENT_ENVIRONMENT="sandbox"
```

Additional optional variables configure Stripe (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`), Razorpay (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`), Cashfree (`CASHFREE_APP_ID`, `CASHFREE_SECRET_KEY`), PhonePe (`PHONEPE_MERCHANT_ID`, `PHONEPE_SALT_KEY`, `PHONEPE_SALT_INDEX`), PayPal (`PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`), PayU (`PAYU_MERCHANT_KEY`, `PAYU_MERCHANT_SALT`), CCAvenue (`CCAVENUE_MERCHANT_ID`, `CCAVENUE_ACCESS_CODE`, `CCAVENUE_WORKING_KEY`), SMTP email (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`), OAuth providers, and `DEMO_SEED_PASSWORD` (for local seeding).

### Push Schema, RLS & Seed Events

```bash
# 1. Push Drizzle schema to PostgreSQL
npm run db:push

# 2. (Optional / Production) Apply Row-Level Security policies with a non-BYPASSRLS DB role
psql "$DATABASE_URL" -f drizzle/0001_enable_rls.sql

# 3. Seed events across categories (non-production only)
npm run db:seed
npm run db:seed:bms
npm run db:seed:surat
npm run db:seed:stream
npm run db:seed:plays
npm run db:seed:activities

# 4. Start development server
npm run dev
```

Visit `http://localhost:3000` in your browser.

---

## Project Structure

```text
├── docs/                       # Architecture, API, DB diagram & deployment docs
├── drizzle/                    # SQL migrations & Row-Level Security (0001_enable_rls.sql)
├── public/uploads/             # Uploaded media assets (UUID-named images)
├── src/
│   ├── app/                    # Next.js 16 App Router pages & 92 API route handlers
│   │   ├── api/                # Auth, checkout, payments, webhooks, events, seats, venues, admin, AI
│   │   ├── admin/              # Admin management portal
│   │   ├── bookings/           # Attendee bookings & confirmation pages
│   │   ├── checkout/           # Multi-gateway checkout & failure recovery pages
│   │   ├── dashboard/          # Organizer analytics & event management dashboard
│   │   ├── events/             # Event discovery, details & interactive seat map
│   │   ├── profile/            # Profile & TOTP MFA security settings
│   │   ├── tickets/            # Shareable digital ticket view
│   │   └── venues/             # Venue listings & layout views
│   ├── components/             # UI primitives, seat picker, AI concierge, social/review modals
│   ├── db/                     # Drizzle client, 32-table schema.ts & category seeders
│   ├── lib/                    # Auth, JWT, TOTP, PDF/QR/Barcode, seat holds, payments/, security utils
│   ├── store/                  # Zustand auth store
│   └── proxy.ts                # /api/:path* rate limiting, CORS allowlist & CSRF guards
└── test/                       # node:test suites (payment gateways, system suite, security regression)
```

---

## Available Scripts & Testing

| Command | Action |
|---|---|
| `npm run dev` | Starts Next.js development server |
| `npm run build` | Builds optimized production bundle (`npx next build --webpack` also supported on Windows environments where symlink creation is restricted) |
| `npm run start` | Starts production Next.js server |
| `npm run typecheck` | Runs TypeScript strict check (`tsc --noEmit`) |
| `npm run lint` | Runs ESLint across the repository |
| `npm test` | Runs automated test suites (`node --test test/*.test.mjs`) covering payment crypto/fees, core heuristics, and security invariants |
| `npm run db:push` | Pushes Drizzle schema definitions to PostgreSQL |
| `npm run db:seed*` | Runs non-production category seeders (`db:seed`, `db:seed:bms`, `db:seed:surat`, `db:seed:stream`, `db:seed:plays`, `db:seed:activities`) |

---

## Documentation & Academic Deliverables

- **Architecture & Technical Docs:** [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md), [`docs/DATABASE_DIAGRAM.md`](docs/DATABASE_DIAGRAM.md), [`docs/DEPLOYMENT_GUIDE.md`](docs/DEPLOYMENT_GUIDE.md)
- **Testing & Security Audit Report:** [`testing_report.md`](testing_report.md)
- **Academic Project Report:** [`report.md`](report.md)
- **Platform Knowledge Base & Changelog:** [`brain.md`](brain.md), [`CHANGELOG.md`](CHANGELOG.md)
- **Presentation Assets:** [`presentation.html`](presentation.html), [`Gatherly_Project_Presentation.pdf`](Gatherly_Project_Presentation.pdf) (generated via [`generate_pdf.js`](generate_pdf.js))

---

## License

Licensed under the [MIT License](LICENSE). Developed for educational and academic evaluation purposes as a College Mini Project.
