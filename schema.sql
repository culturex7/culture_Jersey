-- =====================================================================
-- CULTURES VINTAGE JERSEY SHOP  -  PostgreSQL 14+ schema
-- CUIT216 Website Design and E-Business - Assignment 2
-- Student: Tafadzwa Madabu D (C25165052E)  |  Lecturer: Phiri
--
-- Re-runnable: drops and recreates every object.  Run with:
--   npm run db:setup           (schema + seed, recommended)
--   psql -d cultures_vintage -f schema.sql -f seed.sql
-- =====================================================================

DROP TABLE IF EXISTS audit_logs, payments, order_items, orders, cart_items, carts,
                     products, categories, users CASCADE;
DROP TYPE  IF EXISTS user_role, order_status, payment_status, jersey_condition, era_enum;

CREATE TYPE user_role        AS ENUM ('CUSTOMER', 'ADMIN');
CREATE TYPE order_status     AS ENUM ('PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED');
CREATE TYPE payment_status   AS ENUM ('PENDING', 'PAID', 'FAILED');
CREATE TYPE jersey_condition AS ENUM ('Mint with Tags', 'Excellent Vintage', 'Good Authentic', 'Collector Grail');
CREATE TYPE era_enum         AS ENUM ('80s', '90s', '2000s');

-- 1. USERS  (passwords stored only as bcrypt hashes)
CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name          VARCHAR(100) NOT NULL,
    email         VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          user_role    NOT NULL DEFAULT 'CUSTOMER',
    student_id    VARCHAR(50),
    phone         VARCHAR(30),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX users_email_lower_uq ON users (lower(email));

-- 2. CATEGORIES
CREATE TABLE categories (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name          VARCHAR(80)  NOT NULL UNIQUE,
    slug          VARCHAR(80)  NOT NULL UNIQUE,
    description   TEXT,
    highlight_era VARCHAR(50),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. PRODUCTS  (category name is NOT duplicated here - it is reached through category_id)
CREATE TABLE products (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id      UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    name             VARCHAR(255) NOT NULL,
    team             VARCHAR(120) NOT NULL,
    era              era_enum     NOT NULL,
    year_release     INT          NOT NULL CHECK (year_release BETWEEN 1970 AND 2010),
    size             VARCHAR(10)  NOT NULL CHECK (size IN ('S','M','L','XL','XXL')),
    condition        jersey_condition NOT NULL,
    price            NUMERIC(10,2) NOT NULL CHECK (price >= 0),
    original_price   NUMERIC(10,2) CHECK (original_price IS NULL OR original_price >= 0),
    stock            INT          NOT NULL DEFAULT 0 CHECK (stock >= 0),
    description      TEXT         NOT NULL,
    image_url        TEXT         NOT NULL,
    certificate_code VARCHAR(100) NOT NULL UNIQUE,
    featured         BOOLEAN      NOT NULL DEFAULT FALSE,
    is_grail         BOOLEAN      NOT NULL DEFAULT FALSE,
    player_tribute   VARCHAR(100),
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. CARTS (one per customer, or one per anonymous browser session) + CART ITEMS
CREATE TABLE carts (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    session_id VARCHAR(120) UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (user_id IS NOT NULL OR session_id IS NOT NULL)
);

CREATE TABLE cart_items (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cart_id    UUID NOT NULL REFERENCES carts(id)    ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity   INT  NOT NULL DEFAULT 1 CHECK (quantity > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (cart_id, product_id)
);

-- 5. ORDERS  (customer + address are snapshotted so history survives account/product edits)
CREATE TABLE orders (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number   VARCHAR(50) NOT NULL UNIQUE,
    customer_id    UUID REFERENCES users(id) ON DELETE SET NULL,
    customer_name  VARCHAR(100) NOT NULL,
    customer_email VARCHAR(255) NOT NULL,
    customer_phone VARCHAR(50)  NOT NULL,
    street_address TEXT         NOT NULL,
    city           VARCHAR(100) NOT NULL,
    country        VARCHAR(100) NOT NULL,
    postal_code    VARCHAR(30)  NOT NULL,
    shipping_method VARCHAR(20) NOT NULL DEFAULT 'standard' CHECK (shipping_method IN ('standard','express')),
    coupon_code    VARCHAR(30),
    subtotal       NUMERIC(10,2) NOT NULL CHECK (subtotal >= 0),
    shipping_fee   NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
    discount       NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
    total          NUMERIC(10,2) NOT NULL CHECK (total >= 0),
    status         order_status   NOT NULL DEFAULT 'PENDING',
    payment_status payment_status NOT NULL DEFAULT 'PENDING',
    payment_method VARCHAR(60)    NOT NULL,
    transaction_id VARCHAR(100),
    failure_reason TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 6. ORDER ITEMS  (price + product details snapshotted at purchase time)
CREATE TABLE order_items (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id     UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id   UUID REFERENCES products(id) ON DELETE SET NULL,
    product_name VARCHAR(255) NOT NULL,
    team         VARCHAR(120) NOT NULL,
    image_url    TEXT         NOT NULL,
    size         VARCHAR(10)  NOT NULL,
    unit_price   NUMERIC(10,2) NOT NULL CHECK (unit_price >= 0),
    quantity     INT NOT NULL CHECK (quantity > 0),
    total_price  NUMERIC(10,2) NOT NULL CHECK (total_price >= 0)
);

-- 7. PAYMENTS  (every simulated attempt is logged: success AND failure)
CREATE TABLE payments (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id       UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    amount         NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
    status         VARCHAR(20)  NOT NULL CHECK (status IN ('SUCCESS','DECLINED','TIMEOUT')),
    method         VARCHAR(60)  NOT NULL,
    transaction_id VARCHAR(100),
    card_last4     VARCHAR(4),
    failure_reason TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 8. AUDIT LOGS
CREATE TABLE audit_logs (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    action       VARCHAR(100) NOT NULL,
    performed_by VARCHAR(120) NOT NULL,
    details      TEXT         NOT NULL,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 9. INDEXES (foreign keys + common filters)
CREATE INDEX idx_products_category   ON products(category_id);
CREATE INDEX idx_products_era        ON products(era);
CREATE INDEX idx_products_featured   ON products(featured) WHERE featured;
CREATE INDEX idx_cart_items_cart     ON cart_items(cart_id);
CREATE INDEX idx_orders_customer     ON orders(customer_id);
CREATE INDEX idx_orders_status       ON orders(status);
CREATE INDEX idx_order_items_order   ON order_items(order_id);
CREATE INDEX idx_payments_order      ON payments(order_id);
