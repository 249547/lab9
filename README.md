# Nook: e-commerce store built with NestJS

A store built with NestJS 12, TypeORM (SQLite), Handlebars and React.

## Features

| Requirement | Where it lives |
| --- | --- |
| Signup | `src/auth` (`GET/POST /signup`), passwords hashed with bcrypt |
| Login / logout | `src/auth` (`/login`, `POST /logout`), session cookie, new session on login |
| Navbar | `views/partials/navbar.hbs` (shows user name, cart count, login state) |
| Hero section | top of `views/home.hbs` |
| Product listing | `src/products` and `client/main.jsx` (React search, category filter, sorting and Axios API requests) |
| Reviews | `src/reviews` and `views/product.hbs` (1 to 5 stars, one review per user per product) |
| Add product to cart | `POST /api/cart/items` via Axios from React, plus `POST /cart/add` from product pages |
| Display cart | `GET /cart` with line totals, shipping and order total |
| Edit cart | `POST /cart/update` (change quantity, 0 removes) and `POST /cart/remove` |
| Checkout | `GET/POST /checkout`, then `GET /orders/:id` confirmation |

Also included: CSRF protection on every form, stock checks (a transaction prevents two buyers taking the last unit), and error pages.

## NestJS request flow

Every request passes through the full NestJS lifecycle: **middleware, guards, interceptors, pipes, controller, service, interceptors again, and exception filters**. Each stage is implemented in this project, and each one logs a line to the console so you can watch a request move through them.

| Stage | In this project |
| --- | --- |
| Middleware | `RequestContextMiddleware`, `LocalsMiddleware` |
| Guards | `CsrfGuard` and `RolesGuard` (global), `AuthGuard` (controller) |
| Interceptors | `LoggingInterceptor` (global), `TransformInterceptor` (JSON API) |
| Pipes | `TrimStringsPipe` and `ValidationPipe` with DTOs (global), `SortKeyPipe` and `ParseIntPipe` (parameter) |
| Exception filters | `ApiExceptionFilter` (JSON API), `ViewExceptionFilter` (global) |

Extra routes that show these stages: an admin-only page at `/admin/products` (role check) and a JSON API at `/api/products`, `/api/products/:id` and `/api/cart`.

See [docs/REQUEST_FLOW.md](docs/REQUEST_FLOW.md) for the diagram, the file for every stage and real trace output.

## Run it

Requires Node 20.19 or newer.

```bash
npm install
npm run build
npm run start:prod        # http://localhost:3000
```

For development with auto-reload: `npm run start:dev`. The start scripts build the React catalog bundle before launching NestJS.

On first start the database (`data/store.db`) is created and filled with 12 sample products and a few reviews. Delete the `data` folder to reset everything.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Port to listen on |
| `DB_PATH` | `./data/store.db` | SQLite file location |
| `SESSION_SECRET` | dev-only value | Signs session cookies. **Required** when `NODE_ENV=production` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | `admin@nook.local`, `admin12345` outside production | Store admin login, created on first start. In production nothing is created unless both are set |
| `FLOW_TRACE` | on outside production | Set to `false` to silence the per-request flow log |

## Project layout

```
src/
  main.ts                  app setup: sessions, views, static files
  app.module.ts            database config, middleware, and the global guards, interceptor, pipes and filter
  auth/ users/             signup, login, user entity
  products/                product entity, listing, detail page, seed data
  reviews/                 review entity and posting
  cart/                    cart items and cart operations
  orders/                  checkout, orders, order items
  admin/                   admin-only product page (RolesGuard)
  api/                     JSON API (TransformInterceptor, ApiExceptionFilter)
  common/                  middleware, guards, interceptors, pipes, filters, helpers
docs/REQUEST_FLOW.md       the request flow explained, with real traces
views/                     Handlebars templates (partials/ for navbar, cards)
public/css/style.css       all styling
client/
  main.jsx                 React catalog with stateful search, filters and sorting
  api.js                   Axios client for the products, categories and cart API
```

## Notes and limits

- Prices are stored in cents. Shipping is $5.99, free on orders of $100 or more (`src/common/pricing.ts`).
- Payment is simulated: "Cash on delivery" or "Card (simulated)". No card details are collected and no payment gateway is connected.
- Sessions use the in-memory store, so users are logged out when the server restarts. Use a persistent store such as Redis for production.
- `synchronize: true` creates tables automatically. Move to migrations before production.
