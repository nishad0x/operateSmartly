# operateSmartly — Setup & Reuse Guide

**operateSmartly** is a minimal, mobile-first operations and management web app powered by **Google Sheets** and **Google Apps Script**—built so service businesses, digital studios, and agencies can run clients, jobs, and payments from one clean workspace without writing code.

---

## Files in This Project

| File | Role |
| :--- | :--- |
| `Setup.gs` | One-click Sheet builder for `Clients`, `Jobs`, `Payments`, and `Settings` (headers, dropdowns, colors, sample data) |
| `Code.gs` | Web App backend (reads/writes the 4 Sheet tabs, syncs client renames, and computes Home & workload metrics) |
| `Index.html` | Self-contained app UI, light & dark Apple-inspired styling, and interactive script (works in Apps Script and browser preview) |
| `appsscript.json` | Apps Script project manifest (V8 runtime) |

---

## 5-Minute Setup (No Coding Required)

### 1. Create Your Google Sheet
1. Open [sheets.new](https://sheets.new) in your browser and name it (for example, **operateSmartly — Nebulyx**).

### 2. Add the Apps Script Files
1. In your Google Sheet, click **Extensions → Apps Script**.
2. Click `Code.gs`, replace its contents with [`Code.gs`](./Code.gs).
3. Click **`+` → Script**, name it **`Setup`**, and paste [`Setup.gs`](./Setup.gs).
4. Click **`+` → HTML**, name it **`Index`**, and paste [`Index.html`](./Index.html).
5. Click **Save** (`Ctrl+S` / `Cmd+S`).

### 3. Build the 4 Sheet Tabs (`Clients`, `Jobs`, `Payments`, `Settings`)
1. In Apps Script’s top toolbar dropdown (next to **Debug**), select **`setupOperationsSheet`**.
2. Click **Run** and approve the one-time Google permission prompt (*Review permissions → Choose account → Advanced → Go to [Project] → Allow*).
3. Check your Google Sheet—all 4 tabs (`Clients`, `Jobs`, `Payments`, `Settings`) are created with frozen headers, dropdowns (`Enquiry`, `Quoted`, `Confirmed`, `In progress`, `Delivered`, `Paid`), `Rework` flags, and sample data. *(Refresh your Sheet once to see the **operateSmartly** menu in the top bar.)*

### 4. Deploy as a Web App
1. Click **Deploy → New deployment** → gear icon → **Web app**.
2. Set **Execute as:** `Me`.
3. Set **Who has access:** **Only myself**, **Anyone within [Your Organization]**, or **Anyone with Google account** (set an **App PIN** in `Settings` if sharing with personal Gmail accounts).
4. Click **Deploy** and bookmark your Web App URL on phone or desktop.

---

## Key Capabilities in operateSmartly

- **Home Command Center:** 4 plain-English KPIs (*Open jobs*, *Overdue jobs*, *Money due*, *Rework rate*), **Needs attention today** priority queue, **Team workload** breakdown, and skeleton loading / empty / error states.
- **Jobs Pipeline:** Grouped by 6 stages (`Enquiry → Quoted → Confirmed → In progress → Delivered → Paid`) with **Grouped / Board** toggle, search, **Owner / Due Date / Sort** filters, inline stage mover, required field validation, confirmation before delete, and CSV export.
- **Clients & Job History:** Each client card shows live job history, billing totals, WhatsApp/email links, and seamless **`+ Quick Add`** client creation from inside the Job form.
- **Payments & Collections:** **Paid**, **Pending**, and **Overdue** summary cards, collection progress bar, one-tap **Record Payment**, copyable payment summaries, printable PDF view, and CSV export.
- **Quick Jump (`⌘K` / `Ctrl+K`):** Jump directly to any job, client, or payment from anywhere in the app (`Esc` closes active overlays).

---

## How Other Organizations Can Reuse This
1. Click **File → Make a copy** on a clean copy of your Google Sheet (Google automatically copies the attached Apps Script files).
2. In the copied Sheet, open **Extensions → Apps Script → Deploy → New deployment** as a Web App.
3. Open **Settings → Organization Setup / Presets** inside **operateSmartly** (or edit the `Settings` tab directly) to customize **Organization Name**, **Primary Currency**, **Service Types**, and **Team Members**.
