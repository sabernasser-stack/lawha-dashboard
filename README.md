# Lawha — admin dashboard demo

A back-office screen for a small shop: a mock sign-in, a sidebar, summary cards, two charts drawn by hand in SVG, and an orders table you can sort, filter, page through, add to, edit and delete. Light and dark themes.

Plain HTML, CSS and JavaScript. No framework, no chart library, no build step, no network calls.

**Live:** https://sabernasser-stack.github.io/lawha-dashboard/

Demo sign-in: any email address and any password of 6 or more characters (the form is pre-filled).

## What it does

- Mock sign-in that keeps the session in `localStorage`, with a sign-out
- Sidebar navigation across Overview, Orders, Insights and Settings
- Four stat cards calculated from the order data: revenue, order count, average order value, unique customers, with a month-over-month change
- Two charts on Overview (12-month revenue line, orders by category) and two more on Insights (average order value, status split)
- Orders table with sortable columns, free-text search, a status filter, 12 rows per page, and add / edit / delete through a modal dialog
- Every change persists to `localStorage`, with a reset to the sample data and a CSV export
- Light, dark and follow-the-system themes, saved between visits

## Techniques

- **Semantic HTML**: `header`, `nav`, `main`, `section`, `table` with `caption` and `scope`, a native `<dialog>` for the editor form, `<fieldset>`-free forms but labelled fields throughout
- **Accessible controls**: skip link, `aria-current="page"` in the sidebar, `aria-pressed` on the theme switch, sortable headers as real buttons that expose their direction, `aria-live` for the result count and confirmations, focus returned to the page after the dialog closes
- **CSS**: design tokens with a `[data-theme="dark"]` palette, CSS Grid for the app shell (`grid-template-areas`), stat and chart grids, sticky top bar, off-canvas sidebar under 900px, `color-mix()` tints, `tabular-nums` for figures
- **Charts without a library**: the line chart builds an SVG path with a shaded area and per-point `<title>` tooltips; the bar charts lay out `<rect>`s from the data. Both are plain string templates and both are accessible `role="img"` figures with a text caption
- **JavaScript**: one state object with a persistence layer, a sort comparator shared by every column, filtering and paging over the same derived list, a small validation table for the dialog form, `Intl.NumberFormat` for money, Blob download for the CSV

## Files

```
index.html   sign-in, app shell, overview, orders, insights and settings views
styles.css   theme tokens, layout, tables, charts, dialog, responsive rules
app.js       sample data, state, rendering, charts, table logic, routing
```

## Running it

Open `index.html` directly, or serve the folder:

```
python3 -m http.server 8000
```

> Portfolio sample by **Eng Saber**. The data is generated in the browser; there is no server or database behind it.
