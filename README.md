# Storehouse Storefront

[![CI](https://github.com/BogdanStanescu/storehouse-storefront/actions/workflows/ci.yml/badge.svg)](https://github.com/BogdanStanescu/storehouse-storefront/actions/workflows/ci.yml)

The customer-facing store of Storehouse, built with Next.js 14 (App Router) and TypeScript. It has no database of its own: it reads its catalogue from the public API of the companion admin app, [Storehouse Admin](https://github.com/BogdanStanescu/storehouse-admin), and hands checkout off to that app, which creates the order and the Stripe Checkout session.

**Live demo:** [storehouse-storefront.vercel.app](https://storehouse-storefront.vercel.app). Payments use Stripe test mode: check out with the card `4242 4242 4242 4242`, any future expiry date and any CVC.

![The storefront home page for a demo store called Jelly & Beans: a billboard and a grid of featured products](docs/home.png)

<details>
<summary>A category page with filters</summary>

![The Dresses category page with size and colour filters](docs/dresses.png)

</details>


## Features

- **Home page** with a billboard (image and label) and a grid of featured products.
- **Navigation** built from the store's categories, with the active category highlighted and a cart button that shows the number of items in the cart.
- **Category pages** showing the category's billboard and its products, with size and color filters. Filters are stored in the URL query string (`?sizeId=...&colorId=...`); clicking a selected filter again clears it. On small screens the filters open in a side-panel dialog.
- **Product pages** with an image gallery (main image plus thumbnail tabs), price, size, a color swatch, and a "Related Items" list.
- **Quick-view modal**: the expand button on a product card opens the product's gallery and details in a modal without leaving the page.
- **Cart** stored in `localStorage` (Zustand `persist` middleware, key `cart-storage`), so it survives page reloads. Products are added from the cart button on a product card; adding the same product twice shows an error toast. Items can be removed one at a time, and the order summary shows the total in USD.
- **Checkout through Stripe**: the Checkout button sends the cart's product IDs to the dashboard's `/checkout` endpoint and redirects the browser to the Stripe Checkout URL it returns.
- **Payment result handling**: Stripe sends the customer back to `/cart?success=1` or `/cart?canceled=1`. On success the cart is emptied and a "Payment completed." toast is shown; on cancel an error toast is shown.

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

The home, category, and product pages, the navbar, and the data fetchers in `actions/` run on the server as React Server Components and call the dashboard API with `fetch`. Interactive pieces (product cards, filters, the gallery, the modal, the cart) are client components. Client state lives in two Zustand stores: `use-cart` (persisted) and `use-preview-modal` (in memory). The only request made from the browser to the dashboard is the checkout `POST`, sent with axios.

### Stack

| Area | Library |
| --- | --- |
| Framework | Next.js 14.0.2 (App Router), React 18 |
| Language | TypeScript |
| Styling | Tailwind CSS, `clsx` + `tailwind-merge`, Urbanist font via `next/font` |
| UI primitives | Headless UI (`Dialog`, `Tab`, `Transition`) |
| Icons | lucide-react |
| Client state | Zustand with `persist` middleware |
| HTTP | `fetch` on the server, axios for checkout |
| Query strings | query-string |
| Notifications | react-toastify |
| Images | `next/image`, remote images allowed from `res.cloudinary.com` |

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
  ui/                           Button, modal, product card, currency, container, no-results
  navbar.tsx, main-nav.tsx      Category navigation and cart button
  billboard.tsx, info.tsx       Billboard banner and product details
  preview-modal.tsx             Quick-view modal
  product-list.tsx              Titled product grid
hooks/
  use-cart.ts                   Persisted cart store
  use-preview-modal.ts          Quick-view modal store
providers/                      Toast container and client-only modal mount
types.ts                        Billboard, category, product, image, size, color types
```

## Key decisions

- **No database of its own.** Every page reads from the dashboard's public API through the fetchers in [`actions/`](actions), so the admin is the single source of truth for products, prices and stock. The tradeoff: the storefront is down whenever the dashboard is (see [Notes and limitations](#notes-and-limitations)).
- **Always fresh pages.** The [home](app/%28routes%29/page.tsx) and category pages and the [layout](app/layout.tsx) set `revalidate = 0`, so a product archived after a sale disappears on the next visit. The cost: no static caching, and every visit calls the API.
- **The cart lives in the browser.** [`hooks/use-cart.ts`](hooks/use-cart.ts) is a Zustand store persisted to `localStorage`. Shoppers need no account, and the cart survives a reload, but it isn't shared between devices.
- **Checkout sends product IDs, never prices.** The [cart summary](app/%28routes%29/cart/components/summary.tsx) posts only `productIds`. The dashboard looks the products up and prices the Stripe session itself, so a changed price in the browser can't reach the payment.

## Getting started

### Prerequisites

- Node.js 18.17 or later (required by Next.js 14).
- A running instance of [storehouse-admin](https://github.com/BogdanStanescu/storehouse-admin) with a store created and populated with at least one billboard, categories, sizes, colors, and products. Product images must be hosted on Cloudinary, the only remote image host allowed in `next.config.js`.
- For checkout, the dashboard needs its Stripe keys configured and its `FRONTEND_STORE_URL` set to this storefront's URL, since that is where Stripe redirects after payment.

### Environment variables

Create a `.env` file in the project root (it is git-ignored):

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Yes | Base URL of the store's API in the dashboard, without a trailing slash. Format: `http://localhost:3000/api/<storeId>`. The dashboard shows this URL on the store's Settings page. |
| `NEXT_PUBLIC_BILLBOARD_ID` | Yes | ID of the billboard shown on the home page. Copy it from the dashboard's Billboards page. |
| `NEXT_PUBLIC_STORE_NAME` | No | Name shown in the navbar. Defaults to `Storehouse`. |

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

Both this app and the dashboard start on port 3000 by default, so run the storefront on another port (3001 above) and open http://localhost:3001. Set the dashboard's `FRONTEND_STORE_URL` to `http://localhost:3001` to match.

Other scripts: `npm run build`, `npm run start`, `npm run lint`, `npm run typecheck`, `npm test`.

## Tests and CI

```bash
npm test
```

12 tests in 3 files, run by Vitest in jsdom with Testing Library. They live in [`tests/`](tests) and need no running admin: `fetch`, axios, `next/navigation` and the toasts are mocked, and [`vitest.config.mts`](vitest.config.mts) sets a placeholder `NEXT_PUBLIC_API_URL`.

| Suite | What it checks |
| --- | --- |
| [`tests/use-cart.test.ts`](tests/use-cart.test.ts) | Adding a product, refusing the same product twice, removing one, emptying the cart, and keeping the cart in `localStorage` |
| [`tests/summary.test.tsx`](tests/summary.test.tsx) | The order total; Checkout posts the product IDs to the admin and opens the Stripe Checkout URL; a successful payment empties the cart; a cancelled one keeps it and shows an error |
| [`tests/actions.test.ts`](tests/actions.test.ts) | The admin API URLs for products, one product, billboards and categories, and the product filters sent in the query string |

**CI.** [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push to `main` and on pull requests: `npm ci`, `npm run lint`, `npm run typecheck` and `npm test` on Node 22. It uses no secrets.

## Notes and limitations

- The storefront depends on the dashboard API being reachable. The fetchers do not check response status or handle errors, and there are no `loading` or `error` route files.
- The cart holds each product once, with no quantity field, and checkout sends a quantity of 1 per product. The Checkout button is not disabled when the cart is empty.
- Products can only be added to the cart from a product card. The product page and the quick-view modal show details but have no add-to-cart button.
- Prices are formatted as USD.
- There is no `.env.example` file; the variables are listed under [Environment variables](#environment-variables).
