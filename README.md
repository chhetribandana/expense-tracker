# Expense Tracker

A simple, fast expense tracker website built with React and Vite. Your data stays in your browser (localStorage); there is no server or account.

## Features

- Add, edit and delete expenses (amount, category, subcategory, date, description)
- Profile page: your name, currency, budget, light/dark/system theme, and an editor to rename, recolour, add or delete categories and subcategories
- Browse month by month
- Summary: total spent, change vs last month, top category
- Optional monthly budget with a progress bar and over-budget warning
- Spending by category, with a subcategory breakdown on click, and a 6-month trend chart (click a month to open it)
- Search and filter by category and subcategory
- Download or copy the shown expenses as CSV
- Works on phones

## Run it locally

```bash
npm install
npm run dev
```

Then open the address it prints (usually http://localhost:5173).

## Build

```bash
npm run build
```

The site is written to `dist/`.

## Publish with GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds and publishes the site on every push to `main`.
Turn it on once: in the repository, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
The site will be at `https://<your-username>.github.io/expense-tracker/`.

## Note on data

Expenses are saved only in the browser you use. Clearing site data or switching browsers/devices starts fresh, so download or copy the CSV if you want a backup.
