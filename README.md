# DineX (static HTML/CSS/JS version)

A simple restaurant billing app — no server, no build step, no database required.
Runs entirely in the browser.

## File structure

```
dinex-static/
├── index.html          Home page (landing / dashboard intro)
├── login.html           Log in
├── signup.html          Create account
├── inventory.html      Add/remove products (price + GST%)
├── billing.html         Build a bill, calculate totals, print
└── assets/
    ├── style.css         All styling (shared across every page)
    ├── shared.js          Storage, accounts, session, nav wiring — shared logic
    └── logo.png            The DineX logo
```

Each page is a normal, separate HTML file — open any one directly, or link between
them, exactly like a small multi-page site. `assets/shared.js` is loaded on every
page and holds everything they all depend on (login state, saving/loading data,
wiring up the nav bar) so there's no duplicated logic between pages.

## How data is stored

- Accounts and each account's inventory are saved via the browser's storage.
- When opened inside Claude's own preview, it uses Claude's built-in persistent
  storage. When opened anywhere else (a real web server, GitHub Pages, or just
  double-clicking the file), it automatically falls back to the browser's
  `localStorage` instead — no code changes needed either way.
- **Important:** data is stored per browser, per device. There's no shared server
  database, so two different people (or the same person on two different
  computers/browsers) will each have their own separate accounts and inventory,
  even if they're using the exact same files.
- The current bill (the cart on the Billing page) is intentionally **not** saved —
  it resets each time you load the page, so every visit starts a fresh order.

## Running it

**Easiest — just open it:**
Double-click `index.html`. Everything works, including login and inventory,
since it all runs client-side.

**Or serve it locally (optional, only needed if you want it to behave exactly
like it will once hosted):**
```
cd dinex-static
python3 -m http.server 8000
```
then visit `http://localhost:8000`.

## Publishing it for anyone to visit (free)

1. Push this whole folder to a GitHub repo.
2. In the repo: **Settings → Pages → Source → Deploy from a branch** → `main`,
   `/ (root)` → Save.
3. Your site goes live at `https://yourusername.github.io/reponame/` within a
   minute or two.
4. Every future `git push` updates the live site automatically.

## Editing

- Change any page's content/markup directly in its `.html` file.
- Shared behavior (login, storage, nav) lives in `assets/shared.js` — edit once,
  it applies to every page that includes it.
- All colors/fonts/spacing are CSS variables at the top of `assets/style.css`
  (`--ink`, `--paper`, `--ember`, etc.) — change a variable once to re-theme the
  whole site.
