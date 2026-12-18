# operateSmartly

Minimal, Samsung-inspired official operations workspace for early-stage startups—built with **React 19 + Vite** and backed by **Google Sheets** & **Google Apps Script**.

Track clients, projects, daily tasks, official invoices, startup expenses, and net cashflow in a single fast interface that runs identically in local development, standalone browser storage, or hosted as a Google Apps Script Web App.

---

## Core Modules

- **Home Dashboard**
  - **4 Essential KPIs** (*Open Jobs*, *Overdue*, *Money Due*, *Rework Rate*) with click-to-filter navigation.
  - **Revenue Goal & Net Cashflow:** Tracks collected payments, expenses, net cashflow, and monthly goal progress in your primary reporting currency.
  - **Official Workspace Checklist:** Dismissible starter guide covering company details, UPI/bank invoice details, first client/job onboarding, and optional PIN lock.
  - **Pipeline Snapshot & Needs Attention Today:** Interactive stage bar plus prioritized alerts for overdue/due jobs, unpaid milestones, and urgent tasks with 1-click completion.

- **Jobs (6-Stage Pipeline)**
  - Stages: `Enquiry` → `Quoted` → `Confirmed` → `In progress` → `Delivered` → `Paid`.
  - **List** (grouped by stage) and **Kanban Board** with **HTML5 drag-and-drop** stage movement, search, due-date filters (*Overdue*, *Due Today*, *Next 7 Days*), and rework flagging.
  - **Job Drawer:** Interactive deliverable checklists (`- [ ]` / `- [x]` stored cleanly in job notes), linked tasks, and 1-click **50/50 Split** payment milestone creation.

- **Tasks**
  - Inline quick-add bar (title, due date, priority) and filtering (*Open*, *Today & Overdue*, *High Priority*, *Completed*, *All*).
  - Link tasks directly to a Client or Job with 1-click completion checkboxes.

- **Clients**
  - Directory filtered by `Active`, `Lead`, `Past`, and `Archived`, showing billed totals, balance due, direct WhatsApp/Email links, and complete linked job & payment history.

- **Finance (Payments & Expenses)**
  - KPI cards for **Collected (Paid)**, **Pending Due**, **Overdue**, and **Net Cashflow**, plus an invoice collection rate bar.
  - Segmented toggle between **Payments** (1-tap **Record** payment, partial settlements, status auto-calculation) and **Expenses** (*SaaS & Tools*, *Contractors*, *Marketing*, *Infrastructure*, *Office & Tax*, *Other* with *One-time / Monthly / Yearly* cadence).
  - **Official Printable Invoices:** Branded invoice sheet inside the Payment drawer populated from your workspace company tagline, address, contact details, Tax ID / GSTIN, and UPI / bank instructions (`window.print()` ready + 1-click copy summary).

- **Settings, Security & Backups**
  - **Company & Financial Defaults:** Primary currency (`INR`, `USD`, `EUR`, `GBP`, etc.), USD-to-INR conversion rate, tax label & default %, payment terms, and editable service offerings.
  - **Themes & Lock Screen:** Light, Dark, and System theme modes plus optional 4–6 digit App PIN.
  - **Data Portability:** Full **JSON Backup Export & Restore**, per-ledger **CSV** exports (`Clients`, `Jobs`, `Payments`, `Expenses`), and 1-click **Start Empty (0 Clients)** reset.
  - **Global Quick Search:** Press `⌘K` / `Ctrl+K` anywhere to search across Jobs, Tasks, Clients, Payments, and Expenses.

---

## Metric Definitions

- **Open Jobs:** Count of jobs in `Enquiry`, `Quoted`, `Confirmed`, or `In progress`.
- **Overdue Jobs:** Open jobs whose `Due Date` is earlier than today.
- **Money Due:** Sum of unpaid balances (`Amount Due − Amount Paid`) across non-cancelled, unpaid payments converted to your `Primary Currency`.
- **Rework Rate:** Percentage of started jobs (`Confirmed`, `In progress`, `Delivered`, `Paid`) flagged with `Rework = "Yes"`.
- **Net Cashflow:** Total collected `Paid` amounts minus recorded `Expenses` in your `Primary Currency`.

---

## Tech Stack & Project Structure

- **Frontend:** React `19.0.0`, React DOM `19.0.0`, `lucide-react`, CSS design tokens (`src/styles/app.css`)
- **Build System:** Vite `6` + `@vitejs/plugin-react` + `vite-plugin-singlefile` compiling into standalone `Index.html`
- **Backend:** Google Apps Script (`V8`, `Asia/Kolkata` timezone in `appsscript.json`) + Google Sheets

```text
operateSmartly/
├── Code.gs                        # Google Apps Script server endpoints & Sheet CRUD API
├── Setup.gs                       # Sheet initializer (6 tabs, validations, formatting, starter seed)
├── Index.html                     # Generated single-file production bundle (npm run build)
├── appsscript.json                # Apps Script manifest (V8 runtime)
├── package.json                   # Scripts and React/Vite dependencies
├── vite.config.js                 # Vite single-file build configuration
├── scripts/
│   └── build.mjs                  # Builds dist/index.html and syncs single-file -> Index.html
├── SETUP_GUIDE.md                 # Step-by-step Google Sheets deployment guide
└── src/
    ├── index.html
    ├── main.jsx
    ├── App.jsx                    # Application shell, state orchestration, shortcuts, overlays
    ├── styles/app.css             # Light/dark tokens, bento layout, print invoice & responsive CSS
    ├── data/mockAndGasBridge.js   # Unified google.script.run / localStorage bridge & helpers
    └── components/
        ├── HeaderNav.jsx          # Sticky top header & mobile bottom tab bar
        ├── HomeView.jsx           # KPIs, goal/cashflow pulse, pipeline bar & attention list
        ├── JobsView.jsx           # 6-stage List & Drag-and-Drop Board views
        ├── TasksView.jsx          # Quick-add task list & filters
        ├── ClientsView.jsx        # Client cards & search
        ├── FinanceView.jsx        # Payments & Expenses ledgers + Net Cashflow
        ├── SettingsView.jsx       # Company identity, JSON backup/restore & CSV exports
        ├── Drawers.jsx            # JobDrawer, ClientDrawer, and printable PaymentDrawer invoice
        └── Modals.jsx             # Entity forms, RecordPaymentModal, SetupSheetModal & QuickSearch
```

---

## Google Sheets Database Schema

`Setup.gs` (`setupOperationsSheet`) builds and formats 6 tabs. Health checks in `Code.gs` treat existing 4-tab sheets (`Clients`, `Jobs`, `Payments`, `Settings`) as valid and automatically create `Tasks` and `Expenses` when needed.

| Tab | Key Columns |
| :--- | :--- |
| **Clients** | `Client ID` (`CLI-1001`), `Client Name`, `Company / Brand`, `Email`, `Phone / WhatsApp`, `Location / Timezone`, `Status`, `Source`, `Notes`, `Created Date` |
| **Jobs** | `Job ID` (`JOB-1001`), `Client ID`, `Client Name`, `Job Title`, `Service Type`, `Stage`, `Assigned To`, `Currency`, `Quoted Amount`, `Scope Approved`, `Rework`, `Start Date`, `Due Date`, `Deliverable / Live Link`, `Notes`, `Last Updated` |
| **Payments** | `Payment ID` (`PAY-1001`), `Job ID`, `Client ID`, `Milestone / Description`, `Currency`, `Amount Due`, `Amount Paid`, `Balance`, `Status`, `Payment Method`, `Due Date`, `Paid Date`, `Notes` |
| **Tasks** | `Task ID` (`TSK-1001`), `Title`, `Status`, `Priority`, `Due Date`, `Client ID`, `Job ID`, `Notes`, `Created Date` |
| **Expenses** | `Expense ID` (`EXP-1001`), `Description`, `Category`, `Currency`, `Amount`, `Date`, `Recurring`, `Payment Method`, `Notes` |
| **Settings** | `Setting`, `Value`, `Description` |

---

## Getting Started

### 1. Run Locally (Development / Preview)

```bash
npm install
npm run dev      # Starts Vite dev server at http://localhost:5173
npm run build    # Compiles src/ into standalone single-file Index.html
npm run preview  # Serves built dist bundle at http://localhost:4173
```

When opened outside Google Apps Script (e.g., `npm run dev` or serving `Index.html` directly), the workspace runs against browser `localStorage` (`operateSmartly_official_db`) with starter data preloaded so every view works immediately.

### 2. Deploy to Google Sheets (Apps Script Web App)

See [`SETUP_GUIDE.md`](./SETUP_GUIDE.md) for full instructions:
1. Create a Google Sheet and open **Extensions → Apps Script**.
2. Paste [`Code.gs`](./Code.gs), add script **`Setup`** with [`Setup.gs`](./Setup.gs), and add HTML file **`Index`** with the compiled [`Index.html`](./Index.html).
3. Run **`setupOperationsSheet`** once from Apps Script, then deploy as a **Web app** (`Execute as: Me`).
