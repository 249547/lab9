# Nook: e-commerce store built with NestJS

A server-rendered store built with NestJS 12, TypeORM (SQLite) and Handlebars.

## Features

| Requirement | Where it lives |
| --- | --- |
| Signup | `src/auth` (`GET/POST /signup`), passwords hashed with bcrypt |
| Login / logout | `src/auth` (`/login`, `POST /logout`), session cookie, new session on login |
| Navbar | `views/partials/navbar.hbs` (shows user name, cart count, login state) |
| Hero section | top of `views/home.hbs` |
| Product listing | `src/products` and `views/home.hbs` (search, category filter, sorting) |
| Reviews | `src/reviews` and `views/product.hbs` (1 to 5 stars, one review per user per product) |
| Add product to cart | `POST /cart/add` from listing cards and the product page |
| Display cart | `GET /cart` with line totals, shipping and order total |
| Edit cart | `POST /cart/update` (change quantity, 0 removes) and `POST /cart/remove` |
| Checkout | `GET/POST /checkout`, then `GET /orders/:id` confirmation |

Also included: CSRF protection on every form, stock checks (a transaction prevents two buyers taking the last unit), and error pages.

## Run it

Requires Node 20.19 or newer.

```bash
npm install
npm run build
npm run start:prod        # http://localhost:3000
```

For development with auto-reload: `npm run start:dev`.

On first start the database (`data/store.db`) is created and filled with 12 sample products and a few reviews. Delete the `data` folder to reset everything.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Port to listen on |
| `DB_PATH` | `./data/store.db` | SQLite file location |
| `SESSION_SECRET` | dev-only value | Signs session cookies. **Required** when `NODE_ENV=production` |

## Project layout

```
src/
  main.ts                  app setup: sessions, views, static files
  app.module.ts            database config and global CSRF guard / error filter
  auth/ users/             signup, login, user entity
  products/                product entity, listing, detail page, seed data
  reviews/                 review entity and posting
  cart/                    cart items and cart operations
  orders/                  checkout, orders, order items
  common/                  guards, helpers, pricing rules
views/                     Handlebars templates (partials/ for navbar, cards)
public/css/style.css       all styling
```

## Notes and limits

- Prices are stored in cents. Shipping is $5.99, free on orders of $100 or more (`src/common/pricing.ts`).
- Payment is simulated: "Cash on delivery" or "Card (simulated)". No card details are collected and no payment gateway is connected.
- Sessions use the in-memory store, so users are logged out when the server restarts. Use a persistent store such as Redis for production.
- `synchronize: true` creates tables automatically. Move to migrations before production.
