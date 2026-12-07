# Defence notes — Cultures Vintage Jersey Shop

(The same content, with timings, is in the speaker notes of `CUIT216_Defence_Presentation.pptx`.)

## 10-minute live demo script
1. **Home / Shop (1 min)** – hero, categories, featured. Shop: search "arsenal", filter Basketball, sort by price, tick "In stock only". Note the URL changes (filters are plain GET parameters).
2. **Guest cart (1 min)** – add the Arsenal shirt as a guest, change quantity, try to exceed stock (blocked). Show the cart badge.
3. **Login + cart merge (1 min)** – sign in as `lphiri@cut.ac.zw`; the guest cart is merged into the account cart (carts / cart_items tables).
4. **Checkout failure (2 min)** – fill address, click "Fill DECLINED card", Pay → red banner E-402. Show: stock unchanged, cart kept, order is `PENDING/FAILED` in history.
5. **Retry success (1 min)** – open the failed order → "Try payment again" with the 4242 card → PAID, invoice, stock decreased.
6. **Admin (3 min)** – log in as admin: dashboard, add a product (show validation error for negative price), edit stock, add/delete a category (cannot delete one with products), move an order PROCESSING → SHIPPED → DELIVERED (cannot skip a step), show the audit log.
7. **Security moment (1 min)** – as a customer, browse to `/admin` → redirected with "Access denied". In DevTools, show the `cj_session` cookie is HttpOnly.

## Likely lecturer questions
- **Why Next.js over the original Vite + Express?** One codebase and one deployment; Server Components query the database directly (no extra fetch layer); Route Handlers replace Express routes; middleware gives central protection.
- **Why raw SQL (`pg`) instead of Prisma?** Allowed by the brief; keeps the SQL visible and defendable; parameterised queries prevent injection.
- **How do you stop two people buying the last jersey?** Transaction + row lock (`FOR UPDATE`) + guarded `UPDATE … WHERE stock >= qty`. Tested with two simultaneous checkouts: exactly one succeeded.
- **Why store a name/price copy in order_items?** Order history must not change when a product is later edited or deleted.
- **What is CSRF and how is it stopped?** A malicious site making your browser send a request with your cookies. We require a secret token header that only our own pages can read, plus an Origin check.
- **Where are passwords stored?** Only as bcrypt hashes in `users.password_hash`.
- **Is the payment real?** No — simulated by `lib/payment.ts`. Only the last four card digits are saved.
- **What happens if the payment fails?** Order saved as FAILED, no stock change, cart preserved, retry possible.
- **How is the admin protected?** Middleware (route level), layout re-check (page level) and a DB role check in every admin API (data level).
- **What would you improve?** Real gateway (Stripe/Paynow), email confirmations, image uploads, refresh-token rotation, automated tests in CI.
