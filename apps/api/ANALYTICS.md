# First-party website analytics

## Privacy and collection

Analytics is opt-in. The storefront does not create analytics IDs or send tracking requests until a visitor chooses **Allow analytics**. Visitors can reopen **Privacy choices** to decline; opting out stops new tracking and clears the browser-side visitor/session IDs. Essential store behavior does not depend on analytics.

The browser stores a random visitor ID in local storage and a per-tab session ID in session storage. Sessions rotate after 30 minutes without activity. Page views and product/category, search, cart, checkout, account, and eligible purchase events are sent to the ELENZO API. Query strings and search terms are not stored. No raw IP address, account identifier, email, password, payment data, or full referrer URL is persisted.

The API stores device, browser, and operating-system categories from the user-agent and stores country only when a trusted hosting/proxy country header is available. City-level location is not collected. Location shown in the admin is approximate; it is unavailable when the API host does not supply country metadata.

Visitor, session, and event documents expire after 400 days of inactivity/event age using MongoDB TTL indexes. TTL removal is asynchronous. The heartbeat interval defaults to 30 seconds; session activity is considered live for three heartbeat intervals (90 seconds by default). Normal inactivity creates a new browser session after 30 minutes. Page time and exit-page reporting are estimates based on the next tracked page/heartbeat, so the final page dwell time may be unavailable.

## Database collections and indexes

The Mongoose models are declared in `src/models/analytics.model.js`:

- `analyticsvisitors`: random visitor ID, first/last seen times, first acquisition source, and retention expiry. Unique visitor ID, last-seen, and TTL indexes.
- `analyticssessions`: random session/visitor IDs, start/last-active/expiry times, landing/current/exit paths, first session source, device/browser/OS categories, and approximate country. Unique session ID, visitor ID, active lease, start-time, and TTL indexes.
- `analyticsevents`: allow-listed event type, de-duplicating event ID, anonymous visitor/session IDs, path/title and optional product reference, page duration, timestamp, and expiry. Unique event ID and purchase order ID, event-time/type, product/time, visitor, session, and TTL indexes.

Product names/images in reports are looked up from the existing product collection. Order totals and revenue are queried from the existing order collection, not supplied by the browser. The report counts `Paid` and `PartiallyRefunded` non-cancelled orders; net revenue is `max(totalAmount - refundAmount, 0)`. Fully refunded, failed, pending, and cancelled orders do not count as purchases/revenue. COD orders count only after the existing order system marks them paid.

## API

All paths below are relative to `/api/v1`.

| Method and path | Access | Purpose |
| --- | --- | --- |
| `POST /analytics/track` | Public, rate-limited | Validated allow-listed browsing event. Client cannot submit a purchase event or revenue. |
| `POST /analytics/heartbeat` | Public, rate-limited | Refreshes the active-session lease and current page. |
| `POST /analytics/purchase` | Authenticated customer, rate-limited | Records an idempotent purchase event only when the authenticated user's order is actually paid/partially refunded and not cancelled. |
| `GET /admin/analytics/overview?from=<ISO>&to=<ISO>` | Admin | Totals, engagement/conversion metrics, date series, top pages/products/sources, and privacy-safe live sessions. Dates are optional; default is the last 30 days. |
| `GET /admin/analytics/realtime?page=1&limit=50` | Admin | Active session count, distinct active anonymous visitors, and paginated recent live page/device/country details (`limit` 1–100). |

Admin analytics routes use the existing `authenticate` and `authorize("admin")` middleware. Public payloads are validated with Zod; the rate limiter is process-local and keyed by the request IP without persisting it. If the API is scaled to multiple instances, configure a shared edge/API rate limit before increasing public tracking traffic.

`Traffic Sources and Attributed Orders` and conversion rates report orders for which a paid order-success page was visited with analytics consent; these attribution figures are necessarily a subset and can undercount when a visitor declines analytics or leaves before the success page loads. Total orders, revenue, and product purchases are reported from actual order records and are not limited by browser consent. Order totals are grouped by order creation date and current paid/refund state because the existing order model does not retain a separate paid-at timestamp.

## Environment and deployment

No additional package is required. Existing settings remain in use:

- `MONGODB_URI`: production MongoDB connection. Production disables Mongoose auto-indexing; run `npm run analytics:indexes` from `apps/api` once before serving traffic, and again when analytics index definitions change. The command creates declared indexes without dropping existing indexes; the MongoDB role must be allowed to create indexes.
- `SESSION_SECRET`, `JWT_SECRET`, `CLIENT_URL`: existing API session, authentication, and CORS settings.
- `NEXT_PUBLIC_API_URL`: frontend API base URL, including `/api/v1` (for example `https://api.example.com/api/v1`).
- `ANALYTICS_HEARTBEAT_INTERVAL_MS`: optional API heartbeat interval in milliseconds (10,000–300,000; defaults to `30000`). If changed, set the matching `NEXT_PUBLIC_ANALYTICS_HEARTBEAT_INTERVAL_MS` on Vercel to the same value.

### Render API

1. Create a Render Web Service from the repository with root directory `apps/api`.
2. Set the build command to `npm install` and the start command to `node src/server.js`.
3. Configure the existing production API environment values, especially `MONGODB_URI`, `SESSION_SECRET`, `JWT_SECRET`, and `CLIENT_URL` (the deployed storefront origin). Set `NODE_ENV=production`.
4. Before serving traffic, run `npm run analytics:indexes` once in the API environment with the production `MONGODB_URI`.
5. Ensure the MongoDB network policy permits the Render service and that the API URL is reachable over HTTPS from the storefront.
6. After deploy, confirm `/api/v1/health` responds and verify a consented test visit appears in the authenticated admin analytics page.

### Vercel storefront

1. Create a Vercel project using `apps/web` as the root directory.
2. Set `NEXT_PUBLIC_API_URL` to the Render API origin plus `/api/v1`; set it for the production deployment and rebuild.
3. Add the deployed Vercel origin to the API's `CLIENT_URL` CORS configuration. Keep credentialed API requests enabled.
4. Test consent acceptance/decline, page navigation, and authenticated admin report access against the production API. No analytics vendor credentials or tracking tags are needed.

## Current limitations

- Country is only available when Render/proxy infrastructure supplies a country header; city analytics are deliberately not inferred or fabricated.
- Search terms are deliberately not collected.
- The IP-based rate limiter is in-memory per API process; use an edge/shared rate limiter if deploying multiple API instances.
- Browser-derived page duration and source attribution are estimates and depend on consent and the visitor reaching the success page. Order/revenue totals remain based on MongoDB order state.
- MongoDB integration behavior should be verified against the production-like database after deploying; automated unit tests cover payload validation, attribution/device classification, and rate limiting without requiring production data.
