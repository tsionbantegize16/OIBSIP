# Frontend architecture

The code is organised in **layers**. A file may only import from its own layer or a layer **below** it. `npm run check:arch` enforces this.

```
app  ─▶  pages  ─▶  features  ─▶  shared  ─▶  domain
```

| Layer | Folder | What belongs here | May import |
|---|---|---|---|
| **domain** | `src/domain/` | Pure business rules, with no React or HTTP: stock status and limits (`stock.js`), the order status flow (`orderStatus.js`). | nothing |
| **shared** | `src/shared/` | Code that doesn't know about any feature: the HTTP client (`api/`), env config (`config/env.js`, the only file that reads `import.meta.env`), session storage and formatting (`lib/`), the Socket.io hook (`realtime/`), and UI building blocks (`ui/`). | domain |
| **features** | `src/features/<name>/` | One folder per business capability, each split into `api/`, `hooks/`, `context/`, `components/`, `lib/`. | shared, domain, and `auth` |
| **pages** | `src/pages/<area>/` | One screen per route. Pages *compose* features and hold no reusable logic. | features, shared, domain |
| **app** | `src/app/` | The composition root: `providers/` (router, auth, order draft), `router/` (the route table and `paths.js`), `layout/` (Navbar). | everything |

## Features

| Feature | Responsibility | Backend endpoints |
|---|---|---|
| `auth` | Session, login/register, route guards, form validation | `/api/auth/*` |
| `menu` | Menu and ingredients, preset cards, custom pizza builder, catalog | `GET /api/menu`, `GET /api/ingredients` |
| `checkout` | Order draft (cart), Razorpay checkout, confirmation | `POST /api/orders/create-order`, `POST /api/orders/verify-payment` |
| `tracking` | Customer's live order status (socket + polling) | `GET /api/orders/my-orders`, socket `order:statusUpdated` |
| `admin` | Order status controls, inventory editing | `/api/admin/orders/*`, `/api/admin/inventory/*` |

Features don't import each other. The one exception is `auth`, because nearly everything needs the current user. When two features need the same thing, move it down a layer: `OrderProgress` lives in `shared/ui` so both `tracking` and `admin` can use it.

## Conventions
- Imports that cross folders use the `@/` alias (`@/features/auth/hooks/useAuth`). Files in the same folder use `./`.
- API modules (`*Api.js`) only talk HTTP and unwrap `response.data`. They hold no UI state.
- A React context object, its provider and its `use…` hook live in separate files, which keeps Fast Refresh working.
- Route paths come from `app/router/paths.js`. Each page is lazy-loaded into its own chunk.
- Styles live in `src/styles/`, one file per area, imported in a fixed order by `styles/index.css`.

## Adding something new
- **A new API call:** add it to the owning feature's `api/` file.
- **A new screen:** create `pages/<area>/XPage.jsx`, add its path to `paths.js` and a lazy `<Route>` to `AppRoutes.jsx`.
- **A new business rule** (pricing, status, stock): put it in `domain/` as a plain function.
- Run `npm run lint && npm run check:arch && npm run build` before committing.
