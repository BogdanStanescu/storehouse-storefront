<div align="center">

<img src="app/icon.svg" alt="" width="64" height="64">

# Storehouse Storefront

The shop window of Storehouse: browse, filter, fill a cart and pay through Stripe.

[![CI](https://github.com/BogdanStanescu/storehouse-storefront/actions/workflows/ci.yml/badge.svg)](https://github.com/BogdanStanescu/storehouse-storefront/actions/workflows/ci.yml)

[Live storefront](https://storehouse-storefront.vercel.app) · [Live admin](https://storehouse-admin-gules.vercel.app) · [Key decisions](#key-decisions) · [Getting started](#getting-started)

Case study: [bogdanstanescu.com/projects/storehouse](https://bogdanstanescu.com/projects/storehouse) · Crafted with ❤️ by [Bogdan Stanescu](https://bogdanstanescu.com)

</div>

Storehouse Storefront is the customer-facing store of Storehouse, a Next.js e-commerce platform. Shoppers browse a store's categories, filter by size and color, fill a cart and pay through Stripe Checkout. It has no database of its own and reads the catalogue from the public API of the companion [Storehouse Admin](https://github.com/BogdanStanescu/storehouse-admin), which also creates the order and the Stripe Checkout session.

**Live demo:** the storefront runs at [storehouse-storefront.vercel.app](https://storehouse-storefront.vercel.app) and its admin at [storehouse-admin-gules.vercel.app](https://storehouse-admin-gules.vercel.app). Payments use Stripe test mode: check out with the card `4242 4242 4242 4242`, any future expiry date and any CVC.

![The storefront home page for a demo store called Jelly & Beans: a billboard and a grid of featured products](docs/home.png)

<details>
<summary>A category page with filters</summary>

![The Dresses category page: the category billboard, size and colour filters and the matching products](docs/dresses.png)

</details>

## Key decisions

- **Checkout sends only product IDs.** The [cart summary](app/%28routes%29/cart/components/summary.tsx) posts `productIds` and nothing else. The admin looks the products up and prices the Stripe session itself, so a price changed in the browser can't reach the payment.
- **No database of its own.** Every page reads from the admin's public API through the fetchers in [`actions/`](actions), so the admin is the single source of truth for products, prices and stock. In exchange, the storefront goes down whenever the admin does (see [Notes and limitations](#notes-and-limitations)).
- **Always fresh pages.** A product archived after a sale disappears on the next visit, because the [home](app/%28routes%29/page.tsx) and category pages and the [layout](app/layout.tsx) set `revalidate = 0`. Pages get no static caching, and every visit calls the API.
- **The cart lives in the browser.** [`hooks/use-cart.ts`](hooks/use-cart.ts) is a Zustand store persisted to `localStorage` under `cart-storage`. Shoppers need no account and the cart survives a reload, but it isn't shared between devices.

## Features

- **Home.** A billboard and a grid of featured products.
- **Navigation.** Links built from the store's categories, the active one highlighted, and a cart button with the item count.
- **Category pages.** The category's billboard and products, with size and color filters kept in the query string (`?sizeId=...&colorId=...`). Clicking a selected filter again clears it. On small screens the filters open in a side panel.
- **Product pages.** An image gallery with thumbnail tabs, price, size, a color swatch and "Related Items" from the same category.
- **Quick view.** The expand button on a product card opens the gallery and details in a modal.
- **Cart.** Add from a product card (a second add of the same product shows an error toast), remove items one at a time and see the order total.
- **Stripe checkout.** Checkout posts the cart's product IDs to the admin's `/checkout` endpoint and opens the Stripe Checkout URL it returns. Back on `/cart?success=1` the cart empties with a "Payment completed." toast, and `/cart?canceled=1` shows an error toast.

## How it works

```mermaid
flowchart LR
    Browser["Browser"] --> Store["Storefront<br/>(Next.js server components)"]
    Store -- "fetch: billboards, categories,<br/>products, sizes, colors" --> API["Dashboard API<br/>/api/:storeId"]
    API --> DB[("PostgreSQL")]
    Browser --- State["Cart and modal state<br/>(Zustand, cart persisted to localStorage)"]
    Browser -- "POST /checkout { productIds }" --> API
    API -- "Checkout session URL" --> Browser
    Browser --> Stripe["Stripe Checkout"]
    Stripe -- "redirect to /cart?success=1<br/>or /cart?canceled=1" --> Browser
```

The home, category and product pages, the navbar and the fetchers in `actions/` run on the server as React Server Components that call the admin API with `fetch`. Product cards, filters, the gallery, the modal and the cart page are client components. Client state lives in two Zustand stores: `use-cart` (persisted) and `use-preview-modal` (in memory). The browser talks to the admin only once, for the checkout `POST`, sent with axios.

### Stack

| Area          | Library                                                                |
| ------------- | ---------------------------------------------------------------------- |
| Framework     | Next.js 14 (App Router), React 18, TypeScript                          |
| Styling       | Tailwind CSS, `clsx` + `tailwind-merge`, Urbanist font via `next/font` |
| UI primitives | Headless UI (`Dialog`, `Tab`, `Transition`)                            |
| Icons         | lucide-react                                                           |
| Client state  | Zustand with `persist` middleware                                      |
| HTTP          | `fetch` on the server, axios for checkout                              |
| Query strings | query-string                                                           |
| Notifications | react-toastify                                                         |
| Images        | `next/image`, remote images allowed from `res.cloudinary.com`          |

### Project structure

```
app/
  layout.tsx                    Root layout: navbar, footer, toast and modal providers
  (routes)/
    page.tsx                    Home: billboard and featured products
    category/[categoryId]/      Category page, desktop filters, mobile filter dialog
    product/[productId]/        Product page: gallery, info, related items
    cart/                       Cart page, cart item rows, order summary and checkout
actions/                        Server-side fetchers for billboards, categories, products, sizes, colors
components/
  gallery/                      Image gallery built on Headless UI tabs
  ui/                           Button, icon button, modal, product card, currency, container, no-results
  navbar.tsx, main-nav.tsx      Category navigation
  navbar-actions.tsx            Cart button with the item count
  billboard.tsx, info.tsx       Billboard banner and product details
  preview-modal.tsx             Quick-view modal
  product-list.tsx              Titled product grid
hooks/
  use-cart.ts                   Persisted cart store
  use-preview-modal.ts          Quick-view modal store
providers/                      Toast container and client-only modal mount
types.ts                        Billboard, category, product, image, size, color types
```

## Getting started

### Prerequisites

- Node.js 18.17 or later (required by Next.js 14).
- A running [storehouse-admin](https://github.com/BogdanStanescu/storehouse-admin) with a store that has at least one billboard, categories, sizes, colors and products. Product images must be on Cloudinary, the only remote image host allowed in `next.config.js`.
- For checkout, the admin needs its Stripe keys and its `FRONTEND_STORE_URL` set to this storefront, where Stripe sends customers back.

### Environment variables

Create a `.env` file in the project root (it is git-ignored):

| Variable                   | Required | Description                                                                                                                                 |
| -------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`      | Yes      | The store's API base URL in the admin, without a trailing slash: `http://localhost:3000/api/<storeId>`. The admin's Settings page shows it. |
| `NEXT_PUBLIC_BILLBOARD_ID` | Yes      | ID of the billboard on the home page. Copy it from the admin's Billboards page.                                                             |
| `NEXT_PUBLIC_STORE_NAME`   | No       | Name shown in the navbar. Defaults to `Storehouse`.                                                                                         |

```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api/<storeId>
NEXT_PUBLIC_BILLBOARD_ID=<billboardId>
NEXT_PUBLIC_STORE_NAME=Your store
```

### Install and run

```bash
npm install
npm run dev -- -p 3001
```

The admin already uses port 3000, so run the storefront on 3001, open http://localhost:3001 and set the admin's `FRONTEND_STORE_URL` to `http://localhost:3001`.

Other scripts: `npm run build`, `npm run start`, `npm run lint`, `npm run typecheck`, `npm test`.

## Tests and CI

```bash
npm test
```

12 tests in 3 files in [`tests/`](tests), run by Vitest in jsdom with Testing Library. They need no running admin because `fetch`, axios, `next/navigation` and the toasts are mocked, and [`vitest.config.mts`](vitest.config.mts) sets a placeholder `NEXT_PUBLIC_API_URL`.

| Suite                                              | What it checks                                                                                                                                                                   |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`tests/use-cart.test.ts`](tests/use-cart.test.ts) | Adding a product, refusing the same product twice, removing one, emptying the cart, and keeping it in `localStorage`                                                             |
| [`tests/summary.test.tsx`](tests/summary.test.tsx) | The order total, Checkout posting the product IDs to the admin and opening Stripe Checkout, a successful payment emptying the cart, and a cancelled one keeping it with an error |
| [`tests/actions.test.ts`](tests/actions.test.ts)   | The admin API URLs for products, one product, billboards and categories, and the product filters in the query string                                                             |

**CI.** [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push to `main` and on pull requests: `npm ci`, `npm run lint`, `npm run typecheck` and `npm test` on Node 22. It uses no secrets.

## Notes and limitations

- **The storefront needs the admin API.** The fetchers don't check response status or handle errors, and there are no `loading` or `error` route files.
- **One of each product.** The cart has no quantity field and checkout sells one of each product. The Checkout button stays enabled when the cart is empty.
- **Add to cart from product cards only.** The product page and the quick-view modal show details without an add-to-cart button.
- Prices are formatted as USD.
- **No `.env.example` file.** The variables are listed under [Environment variables](#environment-variables).
