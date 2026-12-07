# Cultures Vintage Jersey Shop — Next.js + PostgreSQL

**CUIT216 Website Design and E-Business – Assignment 2 
Chinhoyi University of Technology · Dept. of ICT and Electronics
Student: **Tafadzwa Madabu D** · Reg. No. **C25165052E**

A full-stack e-commerce site for authenticated vintage sports jerseys (1980–2005), built with
**Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · PostgreSQL (`pg`, raw parameterised SQL)**.

---

## 1. Accounts

Register a customer account at `/register`. For local development, configure your own database and credentials; do not reuse demo passwords in a deployed environment. Coupons: `CUT2026` ($15 off), `VINTAGE10` (10% off).

---

## 2. Installation (Windows / macOS / Linux)

**Prerequisites:** Node.js 20+ and PostgreSQL 14+.

```bash
# 1. Create an empty database (pgAdmin, or:)
psql -U postgres -c "CREATE DATABASE cultures_vintage;"

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env          # Windows: copy .env.example .env
#    then edit .env -> set your PostgreSQL password in DATABASE_URL
#    and SESSION_SECRET (>= 32 random characters)

# 4. Create tables + load seed data
npm run db:setup              # runs schema.sql then seed.sql (safe to re-run; resets data)

# 5. Run
npm run dev                   # development  -> http://localhost:3000
#   or production mode:
npm run build && npm start
```

Manual alternative to step 4: `psql -U postgres -d cultures_vintage -f schema.sql -f seed.sql`

**Troubleshooting**
- *"Something went wrong" page* → PostgreSQL isn't running or `DATABASE_URL` is wrong.
- *`SESSION_SECRET must be set`* → fill in `.env` (step 3).
- *Port 3000 busy* → `npx next dev -p 3001`.

---

## 3. Requirement → implementation map

| # | Requirement | Where |
|---|---|---|
| 1 | Home page (featured, categories, promos, nav) | `src/app/page.tsx` |
| 2 | Product listing: category filter, search, price, stock | `src/app/shop/page.tsx`, `lib/queries.ts` |
| 3 | Product detail: image, description, price, stock, add-to-cart | `src/app/product/[id]/page.tsx` |
| 4 | Cart: add / remove / update qty / subtotal & total | `components/CartView.tsx`, `app/api/cart/route.ts`, `lib/cart.ts` |
| 5 | Checkout with validated customer + delivery details | `components/CheckoutForm.tsx`, `lib/validation.ts` |
| 6 | Payment simulation (success **and** failure) | `lib/payment.ts`, `lib/checkout.ts`, `components/PaymentFields.tsx` |
| 7 | Accounts: register / login / order history | `app/login`, `app/register`, `app/account`, `app/order/[orderNumber]` |
| 8 | Admin: products CRUD, categories, orders + status | `src/app/admin/**`, `app/api/admin/**` |
| 9 | Database: users, products, categories, carts, orders, order_items, payments (+cart_items, audit_logs) | `schema.sql`, `seed.sql` |
| 10 | API / server logic via Route Handlers | `src/app/api/**/route.ts` |
| 11 | Security | see §5 |
| 12 | Documentation | this README, `DEFENCE_NOTES.md`, `screenshots/`, `CUIT216_Defence_Presentation.pptx` |

### Project structure
```
schema.sql / seed.sql        database scripts            scripts/db-setup.mjs   applies both
src/middleware.ts            route protection + CSRF
src/lib/                     db, session, auth, validation (zod), cart, checkout, payment, pricing, queries
src/app/                     pages (Server Components) and api/ Route Handlers
src/components/              client components (cart, checkout, forms, admin tables)
public/images/               product images
```

---

## 4. Database design (PostgreSQL)

`users` 1—1 `carts` 1—* `cart_items` *—1 `products` *—1 `categories`
`users` 1—* `orders` 1—* `order_items` *—1 `products` (SET NULL on delete; name/price are snapshotted)
`orders` 1—* `payments` (every attempt logged, including failures) · `audit_logs` (admin accountability)

Integrity: foreign keys with explicit `ON DELETE` rules, `CHECK` constraints (price ≥ 0, stock ≥ 0, quantity > 0,
valid sizes/years), `UNIQUE` (email case-insensitive, slugs, certificate codes, one cart per user, one line per product per cart),
ENUM types for roles / statuses / era / condition, indexes on foreign keys and filters.

---

## 5. Security

| Threat | Control |
|---|---|
| SQL injection | Every query uses `$1, $2…` placeholders; sort columns come from a whitelist |
| XSS | React escapes output; no `dangerouslySetInnerHTML`; admin image URLs restricted to `/images/…` or `https://`; Content-Security-Policy header |
| CSRF | Double-submit token (`cj_csrf` cookie + `X-CSRF-Token` header) and same-origin check, enforced in middleware for every state-changing `/api` call; session cookie is `SameSite=Lax` |
| Password theft | bcrypt (cost 12 for new accounts); password policy; constant-time-ish login (dummy hash) |
| Session theft | Signed JWT (HS256) in an `HttpOnly`, `Secure` (in production) cookie, 7-day expiry |
| Brute force | 8 login attempts / 15 min per IP + email |
| Broken access control | Middleware guards `/admin`, `/account`, `/checkout`, `/order`; admin role is **re-checked in the database** in the layout and in every admin API handler; customers can only read their own orders (IDOR-safe) |
| Price tampering | The cart lives in the database; checkout recalculates subtotal, shipping, discount and total on the server |
| Overselling | Transaction + `SELECT … FOR UPDATE` + guarded `UPDATE … WHERE stock >= qty` |
| Card data | Never stored — only the last 4 digits; payments are simulated |
| Information leakage | Errors are logged server-side; clients only get generic messages |
| Open redirect | `?next=` accepts relative paths only |

---

## 6. Payment simulation (test inputs)

| Input | Outcome |
|---|---|
| Card ending `4242` | SUCCESS |
| Card ending `9999` | DECLINED – insufficient funds (E-402) |
| Card ending `0002` | DECLINED – 3-D Secure failed |
| Card ending `0504` | TIMEOUT – gateway 504 |
| EcoCash number ending `000` | DECLINED – PIN expired |
| Anything else valid | SUCCESS |
| `PAYMENT_SANDBOX=true` | extra "force success / force failure" switch on the form |

On failure the order is stored as `PENDING / FAILED`, a `payments` row records the reason, **stock is not reduced**, the cart is kept,
and the customer can retry from the order page.

---

## 7. Testing performed
A 70-check end-to-end suite was run against a live PostgreSQL database: search/filter, SQL-injection & XSS probes,
CSRF and foreign-origin rejection, role protection, IDOR, guest-cart merge on login, validation errors, payment success/failure/retry,
server-side totals, a two-buyer race for the last item, admin CRUD, order status workflow, and password/card storage checks — **70 / 70 passed**.
Screenshots of each page are in `screenshots/`.
