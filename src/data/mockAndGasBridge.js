export const JOB_STAGES = ['Enquiry', 'Quoted', 'Confirmed', 'In progress', 'Delivered', 'Paid'];
export const OPEN_STAGES = { Enquiry: true, Quoted: true, Confirmed: true, 'In progress': true };
export const STARTED_STAGES = { Confirmed: true, 'In progress': true, Delivered: true, Paid: true };
export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD', 'SGD', 'AED'];
export const PAYMENT_METHODS = ['Bank Transfer', 'UPI', 'Stripe', 'Wise', 'Card', 'Cash', 'Other'];
export const DEFAULT_SERVICES = [
  'Website Building',
  'AI Automations',
  'Social Media Growth',
  'AI Search (AEO & GEO)',
  'Online Stores',
  'Consulting'
];

const MOCK_DB_KEY = 'operateSmartly_v2_db';

export function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addDaysIso(days) {
  const d = new Date(Date.now() + Number(days || 0) * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function formatDateShort(iso) {
  if (!iso) return '—';
  const parts = String(iso).slice(0, 10).split('-');
  if (parts.length !== 3) return String(iso);
  const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(dt.getTime())) return String(iso);
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatMoney(amount, currency = 'INR') {
  let num = Number(amount || 0);
  if (Number.isNaN(num)) num = 0;
  const cur = String(currency || 'INR').toUpperCase();
  const locale = cur === 'INR' ? 'en-IN' : 'en-US';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: cur,
      maximumFractionDigits: Number.isInteger(num) ? 0 : 2
    }).format(num);
  } catch {
    return `${cur} ${num.toFixed(Number.isInteger(num) ? 0 : 2)}`;
  }
}

export function toPrimaryCurrency(amount, currency, settingsMap = {}) {
  const num = Number(amount || 0);
  if (!num || Number.isNaN(num)) return 0;
  const primary = String(settingsMap['Primary Currency'] || 'INR').toUpperCase();
  const cur = String(currency || primary).toUpperCase();
  if (cur === primary) return num;
  const rate = Number(settingsMap['USD to INR Rate'] || 85) || 85;
  if (cur === 'USD' && primary === 'INR') return num * rate;
  if (cur === 'INR' && primary === 'USD') return num / rate;
  return num;
}

export function safeUrl(url) {
  const s = String(url || '').trim();
  return /^https?:\/\//i.test(s) ? s : '';
}

export function whatsappUrl(phone) {
  const digits = String(phone || '').replace(/[^\d]/g, '');
  return digits.length >= 7 ? `https://wa.me/${digits}` : '';
}

export function initials(name) {
  const parts = String(name || '?').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getPaymentEffectiveStatus(p) {
  if (!p) return 'Pending';
  if (p.Status === 'Cancelled') return 'Cancelled';
  const bal = Math.max(0, Number(p['Amount Due'] || 0) - Number(p['Amount Paid'] || 0));
  if (Number(p['Amount Due'] || 0) > 0 && bal === 0) return 'Paid';
  const today = todayIso();
  if (bal > 0 && ((p['Due Date'] && p['Due Date'] < today) || p.Status === 'Overdue' || p.is_overdue)) {
    return 'Overdue';
  }
  if (Number(p['Amount Paid'] || 0) > 0 && bal > 0) return 'Partial';
  return p.Status || 'Pending';
}

export function stagePillClass(stage) {
  if (stage === 'Paid' || stage === 'Delivered') return 'pill-green';
  if (stage === 'Confirmed' || stage === 'In progress') return 'pill-accent';
  if (stage === 'Quoted') return 'pill-amber';
  return 'pill-neutral';
}

export function paymentPillClass(status) {
  if (status === 'Paid') return 'pill-green';
  if (status === 'Partial') return 'pill-amber';
  if (status === 'Overdue') return 'pill-red';
  return 'pill-neutral';
}

export function tonePillClass(tone) {
  if (tone === 'red') return 'pill-red';
  if (tone === 'amber') return 'pill-amber';
  if (tone === 'accent') return 'pill-accent';
  if (tone === 'green') return 'pill-green';
  return 'pill-neutral';
}

function getMockStore() {
  try {
    const raw = localStorage.getItem(MOCK_DB_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveMockStore(db) {
  try {
    localStorage.setItem(MOCK_DB_KEY, JSON.stringify(db));
  } catch {
    // ignore storage quota errors
  }
}

function nextId(rows, col, prefix, startNum = 1001) {
  let max = startNum - 1;
  rows.forEach((r) => {
    const m = String(r[col] || '').match(/(\d+)$/);
    if (m) {
      const n = Number(m[1]);
      if (n > max) max = n;
    }
  });
  return `${prefix}-${max + 1}`;
}

export function computeHomeMetrics(db) {
  const sm = db.settingsMap || {};
  const today = todayIso();
  const conv = (amt, cur) => toPrimaryCurrency(amt, cur, sm);

  let openJobs = 0;
  let overdueJobs = 0;
  let startedJobsCount = 0;
  let reworkCount = 0;
  const attentionItems = [];

  (db.jobs || []).forEach((j) => {
    const st = j.Stage || 'Enquiry';
    const isOpen = Boolean(OPEN_STAGES[st]);
    const isStarted = Boolean(STARTED_STAGES[st]);
    const isRework = String(j.Rework || 'No').toLowerCase() === 'yes';
    const due = j['Due Date'] || '';
    const start = j['Start Date'] || '';
    const approved = String(j['Scope Approved'] || 'No').toLowerCase() === 'yes';

    if (isOpen) openJobs += 1;
    if (isStarted) {
      startedJobsCount += 1;
      if (isRework) reworkCount += 1;
    }

    const isOverdue = isOpen && due && due < today;
    if (isOverdue) {
      overdueJobs += 1;
      attentionItems.push({
        priority: 1,
        kind: 'job',
        id: j['Job ID'],
        badge: 'Overdue',
        tone: 'red',
        title: j['Job Title'],
        subtitle: `${j['Client Name'] || 'Client'} · Due ${formatDateShort(due)}`,
        meta: st
      });
    } else if (isOpen && due && due === today) {
      attentionItems.push({
        priority: 3,
        kind: 'job',
        id: j['Job ID'],
        badge: 'Due today',
        tone: 'accent',
        title: j['Job Title'],
        subtitle: `${j['Client Name'] || 'Client'} · Due today`,
        meta: st
      });
    } else if (isOpen && isRework) {
      attentionItems.push({
        priority: 5,
        kind: 'job',
        id: j['Job ID'],
        badge: 'Rework',
        tone: 'amber',
        title: j['Job Title'],
        subtitle: j['Client Name'] || 'Client',
        meta: st
      });
    } else if ((st === 'Quoted' || st === 'Enquiry') && !approved && start && start <= today) {
      attentionItems.push({
        priority: 6,
        kind: 'job',
        id: j['Job ID'],
        badge: st === 'Quoted' ? 'Follow up' : 'Enquiry',
        tone: 'amber',
        title: j['Job Title'],
        subtitle: j['Client Name'] || 'Client',
        meta: st
      });
    }
  });

  let moneyDue = 0;
  let moneyDueCount = 0;
  let paidTotal = 0;
  let billedTotal = 0;

  (db.payments || []).forEach((pay) => {
    const st = pay.Status || 'Pending';
    if (st === 'Cancelled') return;
    const dueAmt = Number(pay['Amount Due'] || 0);
    const paidAmt = Number(pay['Amount Paid'] || 0);
    billedTotal += conv(dueAmt, pay.Currency);
    paidTotal += conv(paidAmt, pay.Currency);
    const bal = Math.max(0, Math.round((dueAmt - paidAmt) * 100) / 100);
    if (st === 'Paid' || bal <= 0) return;

    moneyDue += conv(bal, pay.Currency);
    moneyDueCount += 1;
    const linkedJob = (db.jobs || []).find((j) => j['Job ID'] === pay['Job ID']);
    const clientLabel = linkedJob ? linkedJob['Client Name'] : pay['Client ID'];
    const pDue = pay['Due Date'] || '';

    if ((pDue && pDue < today) || st === 'Overdue') {
      attentionItems.push({
        priority: 2,
        kind: 'payment',
        id: pay['Payment ID'],
        badge: 'Payment overdue',
        tone: 'red',
        title: pay['Milestone / Description'] || pay['Payment ID'],
        subtitle: `${clientLabel || 'Client'} · Due ${formatDateShort(pDue)}`,
        amount: bal,
        currency: pay.Currency
      });
    } else if (pDue && pDue === today) {
      attentionItems.push({
        priority: 4,
        kind: 'payment',
        id: pay['Payment ID'],
        badge: 'Due today',
        tone: 'amber',
        title: pay['Milestone / Description'] || pay['Payment ID'],
        subtitle: `${clientLabel || 'Client'} · Due today`,
        amount: bal,
        currency: pay.Currency
      });
    }
  });

  attentionItems.sort((a, b) => a.priority - b.priority);
  return {
    openJobs,
    overdueJobs,
    moneyDue: Math.round(moneyDue * 100) / 100,
    moneyDueCount,
    reworkRatePct: startedJobsCount > 0 ? Math.round((reworkCount / startedJobsCount) * 100) : 0,
    reworkCount,
    startedJobsCount,
    paidTotal: Math.round(paidTotal * 100) / 100,
    collectionRatePct: billedTotal > 0 ? Math.round((paidTotal / billedTotal) * 100) : 0,
    attentionItems
  };
}

export function createStartingSeed(opts = {}) {
  const cur = String(opts.primaryCurrency || 'INR').toUpperCase();
  const settingsMap = {
    'Organization Name': String(opts.studioName || 'operateSmartly').trim() || 'operateSmartly',
    'Contact Email': String(opts.studioEmail || 'nishad@operatesmartly.app').trim(),
    Location: String(opts.studioLocation || 'India').trim(),
    'Primary Currency': cur,
    'USD to INR Rate': '85',
    'Tax Label': cur === 'INR' ? 'GST' : 'Tax',
    'Default Tax %': '0',
    'Payment Terms (Days)': '7',
    'Service Types': DEFAULT_SERVICES.join(', '),
    'Team Members': String(opts.ownerName || 'Nishad').trim() || 'Nishad',
    'Theme Mode': 'system',
    'App PIN': ''
  };
  const settings = Object.keys(settingsMap).map((k) => ({ Setting: k, Value: settingsMap[k], Description: '' }));

  if (opts.seedDemo === false || opts.clearAllData) {
    return { clients: [], jobs: [], payments: [], settings, settingsMap };
  }

  const today = todayIso();
  const owner = settingsMap['Team Members'].split(',')[0].trim() || 'Nishad';

  const clients = [
    {
      'Client ID': 'CLI-1001',
      'Client Name': 'Aarav Sharma',
      'Company / Brand': 'Studio Kinetix',
      Email: 'aarav@studiokinetix.example',
      'Phone / WhatsApp': '+91 98765 43210',
      'Location / Timezone': 'Bengaluru, IST',
      Status: 'Active',
      Source: 'Referral',
      Notes: 'First retainer client — weekly sync on Fridays.',
      'Created Date': today
    },
    {
      'Client ID': 'CLI-1002',
      'Client Name': 'Maya Lin',
      'Company / Brand': 'Vela Digital',
      Email: 'maya@veladigital.example',
      'Phone / WhatsApp': '+1 415 555 0148',
      'Location / Timezone': 'San Francisco, PST',
      Status: 'Lead',
      Source: 'Website',
      Notes: 'Interested in product site + AI workflow automation.',
      'Created Date': today
    }
  ];

  const jobs = [
    {
      'Job ID': 'JOB-1001',
      'Client ID': 'CLI-1001',
      'Client Name': 'Studio Kinetix',
      'Job Title': 'Website Redesign & AI Chat Setup',
      'Service Type': 'Website Building',
      Stage: 'In progress',
      'Assigned To': owner,
      Currency: 'INR',
      'Quoted Amount': 45000,
      'Scope Approved': 'Yes',
      Rework: 'No',
      'Start Date': addDaysIso(-5),
      'Due Date': addDaysIso(4),
      'Deliverable / Live Link': 'https://staging.example.com/kinetix',
      Notes: 'Home and pricing sections live on staging.',
      'Last Updated': today
    },
    {
      'Job ID': 'JOB-1002',
      'Client ID': 'CLI-1001',
      'Client Name': 'Studio Kinetix',
      'Job Title': 'Lead Capture Automation Workflow',
      'Service Type': 'AI Automations',
      Stage: 'Delivered',
      'Assigned To': owner,
      Currency: 'INR',
      'Quoted Amount': 25000,
      'Scope Approved': 'Yes',
      Rework: 'No',
      'Start Date': addDaysIso(-14),
      'Due Date': addDaysIso(-2),
      'Deliverable / Live Link': 'https://kinetix.example.com',
      Notes: 'Handover complete; awaiting final payment.',
      'Last Updated': today
    },
    {
      'Job ID': 'JOB-1003',
      'Client ID': 'CLI-1002',
      'Client Name': 'Vela Digital',
      'Job Title': 'AI Search Visibility (AEO) Sprint',
      'Service Type': 'AI Search (AEO & GEO)',
      Stage: 'Quoted',
      'Assigned To': owner,
      Currency: 'USD',
      'Quoted Amount': 1200,
      'Scope Approved': 'No',
      Rework: 'No',
      'Start Date': addDaysIso(-1),
      'Due Date': addDaysIso(12),
      'Deliverable / Live Link': '',
      Notes: 'Proposal shared yesterday — follow up tomorrow.',
      'Last Updated': today
    }
  ];

  const payments = [
    {
      'Payment ID': 'PAY-1001',
      'Job ID': 'JOB-1001',
      'Client ID': 'CLI-1001',
      'Milestone / Description': '50% Kickoff Advance',
      Currency: 'INR',
      'Amount Due': 22500,
      'Amount Paid': 22500,
      Balance: 0,
      Status: 'Paid',
      'Payment Method': 'UPI',
      'Due Date': addDaysIso(-5),
      'Paid Date': addDaysIso(-5),
      Notes: 'Received via UPI.'
    },
    {
      'Payment ID': 'PAY-1002',
      'Job ID': 'JOB-1002',
      'Client ID': 'CLI-1001',
      'Milestone / Description': 'Final Delivery Settlement',
      Currency: 'INR',
      'Amount Due': 25000,
      'Amount Paid': 0,
      Balance: 25000,
      Status: 'Pending',
      'Payment Method': 'Bank Transfer',
      'Due Date': addDaysIso(-1),
      'Paid Date': '',
      Notes: 'Follow up with invoice link.'
    }
  ];

  return { clients, jobs, payments, settings, settingsMap };
}

export function isGasEnvironment() {
  return typeof window !== 'undefined' && Boolean(window.google && window.google.script && window.google.script.run);
}

export function callServer(fnName, ...args) {
  if (isGasEnvironment()) {
    return new Promise((resolve, reject) => {
      const runner = window.google.script.run
        .withSuccessHandler(resolve)
        .withFailureHandler((err) => reject(new Error(err?.message || String(err))));
      runner[fnName](...args);
    });
  }
  return mockServerCall(fnName, args);
}

function mockServerCall(fnName, args) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        let db = getMockStore();
        if (!db && fnName !== 'initializeAppSheet') {
          db = createStartingSeed({ seedDemo: true });
          saveMockStore(db);
        }

        if (fnName === 'getBootstrapData' || fnName === 'verifyPinAndLoad') {
          const pinAttempt = args[0] || '';
          const pin = (db.settingsMap && db.settingsMap['App PIN']) || '';
          if (pin && String(pinAttempt) !== String(pin)) {
            if (fnName === 'verifyPinAndLoad') return resolve({ ok: false, error: 'Incorrect passcode.' });
            return resolve({
              ok: true,
              locked: true,
              pinRequired: true,
              health: { connected: true, healthy: true, needsInit: false, spreadsheetName: 'Browser Workspace' },
              publicMeta: { organizationName: db.settingsMap['Organization Name'] || 'operateSmartly', themeMode: db.settingsMap['Theme Mode'] || 'system' },
              data: { clients: [], jobs: [], payments: [], settings: [], settingsMap: {}, homeMetrics: {} }
            });
          }
          return resolve({
            ok: true,
            locked: false,
            pinEnabled: Boolean(pin),
            health: { connected: true, healthy: true, needsInit: false, spreadsheetName: 'Browser Workspace' },
            data: {
              clients: db.clients,
              jobs: db.jobs,
              payments: db.payments,
              settings: db.settings,
              settingsMap: { ...db.settingsMap, 'App PIN': pin ? '••••' : '', has_pin: Boolean(pin) },
              homeMetrics: computeHomeMetrics(db)
            }
          });
        }

        if (fnName === 'initializeAppSheet') {
          const opts = args[0] || {};
          db = createStartingSeed(opts);
          saveMockStore(db);
          return resolve(mockServerCall('getBootstrapData', [opts.pin || '']));
        }

        if (fnName === 'saveClient') {
          const c = { ...args[0] };
          if (!String(c['Client Name'] || '').trim() && !String(c['Company / Brand'] || '').trim()) {
            throw new Error('Enter a Client Name or Company.');
          }
          c['Client Name'] = c['Client Name'] || c['Company / Brand'];
          const idx = c['Client ID'] ? db.clients.findIndex((x) => x['Client ID'] === c['Client ID']) : -1;
          if (idx >= 0) {
            db.clients[idx] = c;
            const label = c['Company / Brand'] || c['Client Name'];
            db.jobs.forEach((jb) => {
              if (jb['Client ID'] === c['Client ID']) jb['Client Name'] = label;
            });
          } else {
            c['Client ID'] = nextId(db.clients, 'Client ID', 'CLI', 1001);
            c['Created Date'] = todayIso();
            db.clients.push(c);
          }
          saveMockStore(db);
          return resolve({ ok: true, client: c });
        }

        if (fnName === 'deleteClient') {
          if (db.jobs.some((j) => j['Client ID'] === args[0])) {
            throw new Error('Client has linked jobs. Archive status or remove jobs first.');
          }
          db.clients = db.clients.filter((x) => x['Client ID'] !== args[0]);
          saveMockStore(db);
          return resolve({ ok: true });
        }

        if (fnName === 'saveJob') {
          const j = { ...args[0] };
          if (!String(j['Job Title'] || '').trim()) throw new Error('Job Title is required.');
          if (!String(j['Client ID'] || '').trim()) throw new Error('Please select a Client.');
          if (j.Stage && !JOB_STAGES.includes(j.Stage)) throw new Error('Invalid Stage.');
          const amt = j['Quoted Amount'] === '' || j['Quoted Amount'] === undefined ? 0 : Number(j['Quoted Amount']);
          if (Number.isNaN(amt) || amt < 0) throw new Error('Quoted Amount must be 0 or greater.');
          if (j['Start Date'] && j['Due Date'] && j['Due Date'] < j['Start Date']) {
            throw new Error('Due Date cannot be earlier than Start Date.');
          }
          if (j['Deliverable / Live Link'] && !/^https?:\/\//i.test(String(j['Deliverable / Live Link']).trim())) {
            throw new Error('Link must start with http:// or https://');
          }
          const cl = db.clients.find((c) => c['Client ID'] === j['Client ID']);
          j['Client Name'] = cl ? (cl['Company / Brand'] || cl['Client Name']) : (j['Client Name'] || '');
          j['Quoted Amount'] = Math.round(amt * 100) / 100;
          j['Last Updated'] = todayIso();
          const idx = j['Job ID'] ? db.jobs.findIndex((x) => x['Job ID'] === j['Job ID']) : -1;
          if (idx >= 0) db.jobs[idx] = j;
          else {
            j['Job ID'] = nextId(db.jobs, 'Job ID', 'JOB', 1001);
            db.jobs.push(j);
          }
          if (STARTED_STAGES[j.Stage] && cl && cl.Status === 'Lead') cl.Status = 'Active';
          saveMockStore(db);
          return resolve({ ok: true, job: j });
        }

        if (fnName === 'updateJobStage') {
          const jb = db.jobs.find((x) => x['Job ID'] === args[0]);
          if (!jb) throw new Error('Job not found.');
          jb.Stage = args[1];
          jb['Last Updated'] = todayIso();
          saveMockStore(db);
          return resolve({ ok: true, job: jb });
        }

        if (fnName === 'toggleJobRework') {
          const jb = db.jobs.find((x) => x['Job ID'] === args[0]);
          if (!jb) throw new Error('Job not found.');
          jb.Rework = args[1] === true || String(args[1]).toLowerCase() === 'yes' ? 'Yes' : 'No';
          jb['Last Updated'] = todayIso();
          saveMockStore(db);
          return resolve({ ok: true, job: jb });
        }

        if (fnName === 'deleteJob') {
          if (db.payments.some((p) => p['Job ID'] === args[0] && p.Status !== 'Cancelled')) {
            throw new Error('Job has active payments. Remove or cancel them first.');
          }
          db.jobs = db.jobs.filter((x) => x['Job ID'] !== args[0]);
          saveMockStore(db);
          return resolve({ ok: true });
        }

        if (fnName === 'savePayment') {
          const p = { ...args[0] };
          const due = Number(p['Amount Due'] || 0);
          const paid = Number(p['Amount Paid'] || 0);
          p['Amount Due'] = due;
          p['Amount Paid'] = paid;
          p.Balance = Math.max(0, Math.round((due - paid) * 100) / 100);
          if (p.Status !== 'Cancelled') {
            if (due > 0 && paid >= due) {
              p.Status = 'Paid';
              p['Paid Date'] = p['Paid Date'] || todayIso();
            } else if (paid > 0) {
              p.Status = 'Partial';
            }
          }
          const idx = p['Payment ID'] ? db.payments.findIndex((x) => x['Payment ID'] === p['Payment ID']) : -1;
          if (idx >= 0) db.payments[idx] = p;
          else {
            p['Payment ID'] = nextId(db.payments, 'Payment ID', 'PAY', 1001);
            db.payments.push(p);
          }
          saveMockStore(db);
          return resolve({ ok: true, payment: p });
        }

        if (fnName === 'recordPayment') {
          const req = args[0] || {};
          const p = db.payments.find((x) => x['Payment ID'] === req['Payment ID']);
          if (!p) throw new Error('Payment not found.');
          const add = Number(req.addAmount || 0);
          if (add <= 0) throw new Error('Amount must be greater than zero.');
          const due = Number(p['Amount Due'] || 0);
          p['Amount Paid'] = Math.min(due, Math.round((Number(p['Amount Paid'] || 0) + add) * 100) / 100);
          p.Balance = Math.max(0, Math.round((due - p['Amount Paid']) * 100) / 100);
          p['Payment Method'] = req['Payment Method'] || p['Payment Method'];
          p.Status = p['Amount Paid'] >= due ? 'Paid' : 'Partial';
          if (p.Status === 'Paid') p['Paid Date'] = todayIso();
          if (req.Notes) p.Notes = req.Notes;
          saveMockStore(db);
          return resolve({ ok: true, payment: p });
        }

        if (fnName === 'deletePayment') {
          db.payments = db.payments.filter((x) => x['Payment ID'] !== args[0]);
          saveMockStore(db);
          return resolve({ ok: true });
        }

        if (fnName === 'updateSettings') {
          const upd = args[0] || {};
          Object.keys(upd).forEach((k) => {
            if (k === 'App PIN' && upd[k] === '••••') return;
            db.settingsMap[k] = String(upd[k]);
            const row = db.settings.find((r) => r.Setting === k);
            if (row) row.Value = String(upd[k]);
            else db.settings.push({ Setting: k, Value: String(upd[k]), Description: '' });
          });
          saveMockStore(db);
          return resolve({ ok: true });
        }

        resolve({ ok: true });
      } catch (err) {
        reject(err);
      }
    }, 80);
  });
}
