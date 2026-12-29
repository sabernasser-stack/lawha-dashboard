# Lawha — admin dashboard demo

A back-office screen for a small shop: an account layer with sign-in, sign-up and account settings, a sidebar, summary cards, two charts drawn by hand in SVG, and an orders table you can sort, filter, page through, add to, edit and delete. Light and dark themes.

Plain HTML, CSS and JavaScript. No framework, no chart library, no build step, no network calls.

**Live:** https://sabernasser-stack.github.io/lawha-dashboard/

Demo sign-in: six accounts are seeded with their own order history; the credentials are listed on the sign-in page (start with nour@lawha.app / nour1234).

## What it does

- Sidebar navigation across Overview, Orders, Users, Insights and Settings
- A Users page: a searchable table of the accounts with their order counts, spend and last order; open one to see that user's orders and activity
- Four stat cards calculated from the order data: revenue, order count, average order value, unique customers, with a month-over-month change
- Two charts on Overview (12-month revenue line, orders by category) and two more on Insights (average order value, status split)
- Orders table with sortable columns, free-text search, a status filter, 12 rows per page, and add / edit / delete through a modal dialog
- Every change persists to `localStorage`, with a reset to the sample data and a CSV export
- Light, dark and follow-the-system themes, saved between visits

## Accounts

The site has a real account layer, built in the same plain HTML, CSS and JavaScript:

- **Sign in** with email and password, show/hide password, remember me, inline field errors and a clear message for wrong credentials
- **Create an account** with a name, email, password strength hint, confirmation and a terms checkbox; it signs the new user straight in
- **Forgot password** that always answers "if that address exists we sent a link", because this is a demo with no mail server
- **Account settings** to change the display name and password, and to sign out
- **A header that follows the session**: "Sign in" when signed out, the user's initials, name and a menu when signed in
- **The whole dashboard sits behind sign-in: signed out you only see the sign-in page, and signing out returns you there**

Six accounts are seeded so the site can be opened and used straight away. Every one of them has its own history; the credentials are also listed on the sign-in page:

| Name | Email | Password |
| --- | --- | --- |
| Nour Adel | nour@lawha.app | nour1234 |
| Hana Fathy | hana@lawha.app | hana1234 |
| Omar Selim | omar@lawha.app | omar1234 |
| Yara Kamal | yara@lawha.app | yara1234 |
| Tarek Mostafa | tarek@lawha.app | tarek1234 |
| Salma Nabil | salma@lawha.app | salma1234 |

Each account keeps its own data: the store keeps each shopper's cart and orders apart, the booking app keeps each client's bookings apart, and the dashboard keeps one shared set of orders but shows them by account on its Users page.

### Honest about the security

Accounts, sessions and per-user data live in `localStorage`. Passwords are hashed with SHA-256 through the browser's SubtleCrypto and never stored in clear, but this is a front-end demo: anyone with access to the browser can read or change everything in it, and there is no server, no real reset email and no protection against someone editing the store by hand. Do not use it for real accounts.

## Techniques

- **Semantic HTML**: `header`, `nav`, `main`, `section`, `table` with `caption` and `scope`, a native `<dialog>` for the editor form, `<fieldset>`-free forms but labelled fields throughout
- **Accessible controls**: skip link, `aria-current="page"` in the sidebar, `aria-pressed` on the theme switch, sortable headers as real buttons that expose their direction, `aria-live` for the result count and confirmations, focus returned to the page after the dialog closes
- **CSS**: design tokens with a `[data-theme="dark"]` palette, CSS Grid for the app shell (`grid-template-areas`), stat and chart grids, sticky top bar, off-canvas sidebar under 900px, `color-mix()` tints, `tabular-nums` for figures
- **Charts without a library**: the line chart builds an SVG path with a shaded area and per-point `<title>` tooltips; the bar charts lay out `<rect>`s from the data. Both are plain string templates and both are accessible `role="img"` figures with a text caption
- **JavaScript**: one state object with a persistence layer, a sort comparator shared by every column, filtering and paging over the same derived list, a small validation table for the dialog form, `Intl.NumberFormat` for money, Blob download for the CSV

## Files

```
index.html   app shell, overview, orders, users, insights and settings views
styles.css   theme tokens, layout, tables, charts, dialog, responsive rules
app.js       sample data, state, rendering, charts, table logic, users page, routing
auth.js      accounts, session, hashing, sign-in / sign-up / forgot / account pages, header menu
auth.css     the account pages and the header account menu
```

## Running it

Open `index.html` directly, or serve the folder:

```
python3 -m http.server 8000
```

The six demo accounts and the 64 sample orders are seeded in the browser the first time the dashboard is opened; clearing site data resets everything.

> Portfolio sample by **Eng Saber**. The data is generated in the browser; there is no server or database behind it.
