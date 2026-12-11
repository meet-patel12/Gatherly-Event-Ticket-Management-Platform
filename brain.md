# Gatherly - System Brain & Architectural Knowledge Base

> **Platform:** Gatherly (Event Discovery & Automated Ticketing Platform)  
> **Architecture Reference:** BookMyShow India  
> **Core Framework:** Next.js 16.2.6 (App Router) + React 19.2.6  
> **Database:** PostgreSQL 16 (Neon Serverless) via Drizzle ORM 0.45.2  
> **Total Active Events:** 108 Live Events across 10 Categories  
> **Primary Currencies:** Indian Rupee (₹ INR) stored in Paisa / Cents (Integer)  

---

## 1. System Philosophy & Architecture Principles

Gatherly is designed around five core engineering principles:

1. **Zero Simulation:** Payment processing, seat locking, and ticket generation must execute real server-side state machines. Client-side fake timeouts or mock confirmation loops are strictly rejected.
2. **Type Safety Across Boundaries:** From database column definitions in Drizzle ORM to API route handlers and React 19 UI components, all data structures are strictly typed using TypeScript 5.9.3.
3. **Atomic Concurrency Control:** In high-concurrency ticket sales, inventory decrement and seat holds must execute via conditional SQL queries (`WHERE tickets_remaining >= $count`) to prevent race conditions and overselling.
4. **Stateless Security:** User authentication relies on cryptographically signed JSON Web Tokens (JWT) stored exclusively in tamper-proof `httpOnly`, `SameSite: Lax` cookies.
5. **Real-World Catalog Fidelity:** Event data, posters, and venue hierarchies reflect authentic Indian entertainment platforms (BookMyShow), featuring cinema multiplexes, OTT streaming premieres, live stadium concerts, Gujarati theatre, and theme parks.

---

## 2. Directory & Component Topography

```
gatherly/
├── docs/                             # System documentation and diagrams
├── drizzle/                          # Generated Drizzle SQL migrations
├── public/                           # Static assets, logos, and uploaded posters
├── src/
│   ├── app/                          # Next.js 16 App Router (RSC + Client Components)
│   │   ├── (auth)/                   # Authentication route group (login, register)
│   │   ├── api/                      # RESTful Route Handlers
│   │   │   ├── auth/                 # Login, register, logout, me, refresh
│   │   │   ├── events/               # CRUD for events, categories, search
│   │   │   │   └── [id]/seats/       # Seat reservation, lock, and release API
│   │   │   ├── checkout/             # Payment order creation and cryptographic confirmation
│   │   │   ├── bookings/             # User ticket booking history & details
│   │   │   ├── tickets/              # PDF pass generator and download endpoint
│   │   │   └── webhooks/             # Stripe & Razorpay webhook listener endpoints
│   │   ├── bookings/                 # Attendee "My Tickets" self-service portal
│   │   ├── checkout/                 # Payment selector, gateway redirect, and confirmation
│   │   │   └── failure/              # Payment recovery and seat restoration screen
│   │   ├── dashboard/                # Organizer management portal
│   │   │   └── events/[id]/attendees # Live guest roster & check-in table
│   │   ├── events/[id]/              # Single event view, showtimes, interactive seat map
│   │   ├── layout.tsx                # Root layout with theme provider and global navigation
│   │   └── page.tsx                  # Home discovery page (hero, category filter, cards)
│   ├── components/                   # Reusable UI component library
│   │   ├── ui/                       # Buttons, inputs, modals, cards, badges, skeletons
│   │   ├── EventCard.tsx             # Responsive event card with poster and category pill
│   │   ├── CategoryFilter.tsx        # Horizontal pill selector with URL query synchronization
│   │   ├── SeatMap.tsx               # Interactive SVG/grid seat selection map
│   │   └── Navbar.tsx                # Dynamic navigation bar with user auth state
│   ├── db/                           # Database access layer
│   │   ├── index.ts                  # Neon PostgreSQL connection pool & Drizzle client
│   │   ├── schema.ts                 # Complete 28-table schema definitions & relationships
│   │   ├── seed.ts                   # Core demo accounts and base event seeds
│   │   ├── bookmyshow-seed.ts        # 33 National blockbuster movies & mega-concerts
│   │   ├── bookmyshow-surat-seed.ts  # 24 Surat multiplex releases, festivals & food carnivals
│   │   ├── bookmyshow-stream-seed.ts # 20 Online streaming events scraped from BMS Stream
│   │   ├── bookmyshow-surat-plays-seed.ts # 7 Gujarati & Hindi theatre plays
│   │   └── bookmyshow-surat-activities-seed.ts # 10 Theme parks, water parks & adventures
│   ├── lib/                          # Core service libraries
│   │   ├── payments/                 # Modular multi-gateway payment engine
│   │   │   ├── providers/            # Stripe, Razorpay, Cashfree, PhonePe, PayPal, Wallet
│   │   │   ├── registry.ts           # Dynamic gateway provider registry
│   │   │   └── types.ts              # Payment schemas, order models, and status enums
│   │   ├── auth.ts                   # Password hashing, JWT signing, and cookie extraction
│   │   ├── seat-service.ts           # Seat locking, reservation holds, and release worker
│   │   ├── pdf.ts                    # PDFKit vector pass generator
│   │   ├── qr.ts                     # High-density QR code buffer generator
│   │   ├── email.ts                  # Nodemailer SMTP transport for ticket dispatch
│   │   └── format.ts                 # Currency and date/time formatting utilities
│   └── store/                        # Client state management
│       └── authStore.ts              # Zustand store for user identity and auth status
├── test/                             # Automated test suites
│   ├── real-payment-gateways.test.mjs# Live payment gateway compliance tests
│   └── system-suite.test.mjs         # End-to-end booking and seat integrity tests
├── .env.example                      # Environment configuration template
├── package.json                      # Scripts, dependencies, and metadata
├── report.md                         # Academic Mini Project Report
├── README.md                         # Project overview and quick start guide
└── brain.md                          # This system brain file
```

---

## 3. Database Blueprint (28 Tables)

The database schema in [`src/db/schema.ts`](src/db/schema.ts) provides complete relational integrity with foreign key cascades:

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : has
    USERS ||--o{ SESSIONS : maintains
    USERS ||--o{ EVENTS : organizes
    USERS ||--o{ BOOKINGS : reserves
    USERS ||--o{ ORDERS : places
    USERS ||--o{ REVIEWS : writes
    VENUES ||--o{ SEAT_LAYOUTS : contains
    VENUES ||--o{ EVENTS : hosts
    SEAT_LAYOUTS ||--o{ SEAT_RESERVATIONS : maps
    EVENTS ||--o{ SEAT_RESERVATIONS : allocates
    EVENTS ||--o{ BOOKINGS : generates
    ORDERS ||--o{ PAYMENTS : settles
    BOOKINGS ||--o{ INVOICES : generates
    BOOKINGS ||--o{ RECEIPTS : confirms
    BOOKINGS ||--o{ TICKET_TRANSFERS : initiates
```

### Table Dictionary:

1. **`users`**: Identity store. Fields: `id`, `name`, `email`, `passwordHash`, `role` (`attendee` | `organizer` | `admin`), `avatarUrl`, `isEmailVerified`, `mfaEnabled`, `walletBalanceCents`, `createdAt`.
2. **`refresh_tokens`**: Hashed long-lived tokens for seamless session refresh.
3. **`sessions`**: Active device sessions with IP addresses and user agent strings.
4. **`venues`**: Physical facilities with city, state, capacity, coordinates, and amenities.
5. **`seat_layouts`**: Matrix layout definitions specifying rows, cols, VIP rows, and accessibility.
6. **`seat_reservations`**: Granular seat records with `status` (`available` | `reserved` | `booked`), user ownership, and 7-minute lease expiration.
7. **`events`**: Entertainment programming. Fields: `title`, `description`, `category`, `location`, `startsAt`, `endsAt`, `ticketPriceCents`, `capacity`, `ticketsRemaining`, `imageUrl`, `organizerId`, `venueId`, `seatLayoutId`.
8. **`bookings`**: Verified ticket orders with unique cryptographic booking references, total amount, ticket counts, and status.
9. **`orders`**: Transactional checkout sessions holding payment method, currency, fee breakdown, and payment intent.
10. **`payments`**: Transaction records containing gateway transaction IDs, payment state (`completed`, `failed`, `pending`), and raw provider logs.
11. **`payment_logs`**: Immutable audit logs of all incoming payment callbacks.
12. **`webhook_logs`**: Idempotent webhook receipt logging to prevent replay attacks.
13. **`receipts`**: Customer payment receipts with sequential receipt numbers.
14. **`invoices`**: Tax invoices with PDF URLs and sequential invoice numbers.
15. **`refunds`**: Reversal records tracking refunded amounts, reasons, and inventory release.
16. **`coupons`**: Discount codes supporting percentage or fixed-amount subtractions with usage limits.
17. **`ticket_transfers`**: Safe peer-to-peer ticket transfer protocol with recipient claim tokens.
18. **`waitlist`**: FIFO waitlist queue for sold-out events with automated allocation upon cancellations.
19. **`reviews`**: 1-to-5 star attendee ratings and written feedback.
20. **`event_likes`**: Social engagement counters.
21. **`event_comments`**: Moderated discussion threads on event detail pages.
22. **`favorites`**: User-saved bookmarks for upcoming events.
23. **`saved_payment_methods`**: Tokenized payment methods for repeat checkout.
24. **`follows`**: Social follow graph between attendees and organizers.
25. **`referrals`**: Viral acquisition tracking with bonus credit disbursement.
26. **`loyalty_points`**: Gamified booking rewards engine.
27. **`gift_cards`**: Prepaid digital voucher codes.
28. **`memberships`**: VIP tier subscriptions granting early-bird booking windows.

---

## 4. Event Catalog & Scraped Dataset Specifications

The database currently holds **108 active events** across 10 functional categories:

```
Category Distribution
├── 🎬 Movies: 28 (Multiplex releases, IMAX presentations, regional cinema)
├── 📺 Stream: 22 (BookMyShow Stream online releases with 4K/HDR badges)
├── 🏄 Activities: 18 (Theme parks, water parks, VR arenas, guided expeditions)
├── 🎭 Plays: 12 (Gujarati nataks, Broadway-style musicals, Hindi theatre)
├── 🎵 Music: 11 (Stadium tours, electronic festivals, symphonic orchestras)
├── ⚽ Sports: 6 (Cricket, kabaddi, marathons, international tournaments)
├── 🍽️ Food: 4 (Gourmet food festivals, fine-dining degustation)
├── 😂 Comedy: 3 (National stand-up tours, local open mics)
└── 💻 Tech & Business: 4 (Tech summits, fashion weeks, comic conventions)
```

### Image Catalog & Asset Distribution:
- **BookMyShow CDN (`assets-in.bmscdn.com`):** Scraped movie posters, stream premiere artwork, and promotional banners.
- **Unsplash Curated CDN (`images.unsplash.com`):** High-resolution, optimized photography for stadium concerts, theatre auditoriums, and theme parks.
- **Image Optimization:** All external images are pre-configured in `next.config.ts` for Next.js Image optimization (`next/image`) with remote patterns for `assets-in.bmscdn.com` and `images.unsplash.com`.

---

## 5. Web Scraping & Ingestion Architecture

The data pipeline utilizes **Puppeteer 25.18.1** coupled with Windows system Google Chrome:

```
Scraping Architecture
├── Browser Engine: C:\Program Files\Google\Chrome\Application\chrome.exe
├── Sandbox Policy: Sandboxed execution for scripts; BypassSandbox: true for network calls
├── Flags: --no-sandbox, --disable-setuid-sandbox, --disable-dev-shm-usage, --disable-gpu
├── User Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36
├── Viewport: 1440x900 Landscape
└── Scroll Engine: Dynamic progressive window scrolling (500-600px increments with jittered pauses)
```

### Ingestion Runbooks:

```bash
# Seed all national concerts and blockbuster movies (33 events)
npm run db:seed:bms

# Seed Surat regional movies, garba festivals & local attractions (24 events)
npm run db:seed:surat

# Seed BookMyShow Stream online streaming events (20 events)
npm run db:seed:stream

# Seed Gujarati and Hindi theatre plays (7 events)
npm run db:seed:plays

# Seed theme parks, water parks & VR activities (10 events)
npm run db:seed:activities

# Seed core demo accounts & baseline sample events (14 events)
npm run db:seed
```

---

## 6. Payment Engine & Security State Machine

Gatherly's checkout engine strictly forbids simulated mock approvals. The checkout state machine enforces:

```
Payment State Transition Lifecycle
[SEATS SELECTED]
       │
       ▼
[TEMP HOLD (7 Mins)] ──(Abandoned / Expired)──► [SEATS RELEASED]
       │
       ▼
[ORDER CREATED (Pending)]
       │
       ▼
[GATEWAY DISPATCH] ──(User Cancel / Gateway Fail)──► [FAILURE SCREEN & RELEASE]
       │
       ▼
[SERVER-SIDE CRYPTOGRAPHIC HANDSHAKE]
  - Stripe: stripe.checkout.sessions.retrieve
  - Razorpay: HMAC-SHA256 signature match
  - Cashfree / PhonePe: Checksum & status verification
  - Wallet: Atomic ledger balance decrement
       │
       ▼
[STATUS: COMPLETED / PAID]
       │
       ├──► Insert into `bookings`
       ├──► Insert into `payments` & `receipts`
       ├──► Confirm `seat_reservations` as 'booked'
       ├──► Generate PDFKit Vector Ticket with QR Hash
       └──► Dispatch Transactional Email via Nodemailer
```

---

## 7. Testing, Verification & Health Checks

### Validation Checklist:
- **Unit & System Tests:** `npm test` executes the 10-suite automated test matrix verifying payment verification, seat locking, and refund lifecycles.
- **Type Checking:** `npm run typecheck` runs strict TypeScript compilation with zero errors.
- **Production Build:** `npm run build` compiles all 75 static and dynamic routes via Next.js Turbopack.
- **Database Connectivity:** PostgreSQL 16 pooled connection with strict SSL verification (`sslmode=verify-full&channel_binding=require`).

---

## 8. Summary of Demo Accounts

| Account | Email | Password | Role | Features Available |
|---|---|---|---|---|
| **Demo Organizer** | `organizer@demo.com` | `password123` | `organizer` | Publish events, configure seat grids, view attendee lists |
| **Demo Attendee** | `attendee@demo.com` | `password123` | `attendee` | Browse 108 events, select seats, complete checkouts, view passes |
