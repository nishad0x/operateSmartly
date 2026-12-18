# operateSmartly — Official Startup Workspace Guide

**operateSmartly** is Nishad’s minimal, Samsung-inspired official operations platform built with **React + Vite** and backed by **Google Sheets** & **Google Apps Script**—giving an early-stage startup one focused home for clients, projects, tasks, official invoices, expenses, and cashflow.

---

## Project Structure

| File / Folder | Role |
| :--- | :--- |
| `src/` | Modern React + Vite application source (`App.jsx`, Samsung-minimal `app.css`, `HomeView`, `JobsView`, `TasksView`, `ClientsView`, `FinanceView`, `Drawers`, `Modals`, `SettingsView`) |
| `Index.html` | Auto-generated single-file production bundle (`npm run build`)—works directly in Google Apps Script and Live Server |
| `Setup.gs` | Builds the Google Sheet tabs (`Clients`, `Jobs`, `Payments`, `Tasks`, `Expenses`, `Settings`) with headers, dropdowns, and starter data |
| `Code.gs` | Google Apps Script backend API reading/writing all synced Sheet tabs |
| `appsscript.json` | Apps Script V8 runtime manifest |

---

## Local Development (React + Vite)

```bash
npm install
npm run dev      # Opens live HMR workspace at http://localhost:5173
npm run build    # Compiles single-file React bundle into Index.html
```

Opening `Index.html` directly (e.g. Live Server `http://localhost:5500`) runs the full compiled React workspace using persistent browser storage (`operateSmartly_official_db`).

---

## Deploy with Google Sheets (5-Minute Setup)

1. Create a new sheet at [sheets.new](https://sheets.new).
2. Open **Extensions → Apps Script**:
   - Replace `Code.gs` with [`Code.gs`](./Code.gs).
   - Add **`+` → Script** named **`Setup`** and paste [`Setup.gs`](./Setup.gs).
   - Add **`+` → HTML** named **`Index`** and paste the compiled [`Index.html`](./Index.html).
3. Run **`setupOperationsSheet`** once from Apps Script to build `Clients`, `Jobs`, `Payments`, `Tasks`, `Expenses`, and `Settings`.
4. Click **Deploy → New deployment → Web app** (`Execute as: Me`) and open your live URL.

---

## Official Workspace Capabilities

- **Home:** 4 core KPI cards (*Open Jobs*, *Overdue*, *Money Due*, *Rework Rate*), **Revenue Goal & Net Cashflow**, onboarding setup checklist, **Pipeline Snapshot**, and **Needs attention today** (jobs, payments, and daily tasks).
- **Jobs:** 6 stages (`Enquiry → Quoted → Confirmed → In progress → Delivered → Paid`) with **List / Board** toggle, HTML5 drag-and-drop stage movement, deliverable checklists (`[x]` / `[ ]`), 1-click **50/50 Split** payment milestones, and linked tasks.
- **Tasks:** Fast inline task capture, priority & overdue badges, and direct linking to clients and jobs.
- **Clients:** Clean contact cards (`WhatsApp`, `Email`), total billed/due telemetry, and linked **Job History**.
- **Finance:** **Payments** (*Collected*, *Pending*, *Overdue*) + **Expenses** (*SaaS*, *Infrastructure*, *Contractors*, etc.) + real-time **Net Cashflow**, branded printable **Official Invoices** (company address, GSTIN/Tax ID, UPI/Bank payment details), and 1-tap **Record** payment.
- **Settings & Backups:** Company branding, tax & payment instructions, **JSON Snapshot Backup & Restore**, CSV exports for each ledger, Light/Dark/System theme, optional App PIN, and 1-click **Start Empty (0 Clients)**.
