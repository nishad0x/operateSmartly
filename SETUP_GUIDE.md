# operateSmartly — Early-Stage Startup Guide

**operateSmartly** is Nishad’s minimal, Samsung-inspired operations platform built with **React + Vite** and backed by **Google Sheets** & **Google Apps Script**—trimmed strictly to what matters when you are starting out with your first 1–2 clients.

---

## Project Structure

| File / Folder | Role |
| :--- | :--- |
| `src/` | Modern React + Vite application source (`App.jsx`, Samsung-minimal `app.css`, views, drawers, modals) |
| `Index.html` | Auto-generated single-file production bundle (`npm run build`)—works directly in Google Apps Script and Live Server |
| `Setup.gs` | Builds the 4 Google Sheet tabs (`Clients`, `Jobs`, `Payments`, `Settings`) with headers, dropdowns, and 2 starting clients |
| `Code.gs` | Google Apps Script backend API reading/writing your 4 Sheet tabs |
| `appsscript.json` | Apps Script V8 runtime manifest |

---

## Local Development (React + Vite)

```bash
npm install
npm run dev      # Opens live HMR workspace at http://localhost:5173
npm run build    # Compiles single-file React bundle into Index.html
```

Opening `Index.html` directly (e.g. Live Server `http://localhost:5500`) also runs the full compiled React workspace using browser storage.

---

## Deploy with Google Sheets (5-Minute Setup)

1. Create a new sheet at [sheets.new](https://sheets.new).
2. Open **Extensions → Apps Script**:
   - Replace `Code.gs` with [`Code.gs`](./Code.gs).
   - Add **`+` → Script** named **`Setup`** and paste [`Setup.gs`](./Setup.gs).
   - Add **`+` → HTML** named **`Index`** and paste the compiled [`Index.html`](./Index.html).
3. Run **`setupOperationsSheet`** once from Apps Script to build `Clients`, `Jobs`, `Payments`, and `Settings`.
4. Click **Deploy → New deployment → Web app** (`Execute as: Me`) and open your live URL.

---

## Core Features (Zero Bloat)

- **Home:** 4 essential metrics (*Open Jobs*, *Overdue*, *Money Due*, *Rework Rate*), clean **Pipeline Snapshot**, and **Needs attention today**.
- **Jobs:** 6 stages (`Enquiry → Quoted → Confirmed → In progress → Delivered → Paid`) with **List / Board** toggle, search, due-date filter, inline stage moves, and delete confirmations.
- **Clients:** Clean cards showing contact links (`WhatsApp`, `Email`) and each client's linked **Job History**.
- **Payments:** **Paid**, **Pending**, and **Overdue** cards, collection progress bar, 1-tap **Record**, copyable summary, and print/PDF receipt.
- **Settings:** Basic workspace profile, Light / Dark / System theme, optional App PIN, and 1-click **Start Empty (0 Clients)**.
