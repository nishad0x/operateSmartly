import React, { useState, useEffect, useRef } from 'react';
import { X, Search } from 'lucide-react';
import {
  JOB_STAGES,
  CURRENCIES,
  PAYMENT_METHODS,
  DEFAULT_SERVICES,
  TASK_PRIORITIES,
  EXPENSE_CATEGORIES,
  EXPENSE_RECURRING,
  todayIso,
  addDaysIso,
  formatMoney,
  stagePillClass,
  paymentPillClass,
  getPaymentEffectiveStatus
} from '../data/mockAndGasBridge';

export function JobFormModal({ initial, clients, settingsMap, onClose, onSave, onQuickAddClient }) {
  const services = String(settingsMap['Service Types'] || DEFAULT_SERVICES.join(', '))
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const primaryCur = String(settingsMap['Primary Currency'] || 'INR').toUpperCase();
  const defaultOwner = String(settingsMap['Team Members'] || 'Nishad').split(',')[0].trim() || 'Nishad';

  const [form, setForm] = useState({
    'Job ID': initial['Job ID'] || '',
    'Job Title': initial['Job Title'] || '',
    'Client ID': initial['Client ID'] || '',
    'Service Type': initial['Service Type'] || services[0] || 'Website Building',
    Stage: initial.Stage || 'Enquiry',
    'Assigned To': initial['Assigned To'] || defaultOwner,
    Currency: initial.Currency || primaryCur,
    'Quoted Amount': initial['Quoted Amount'] ?? '',
    'Start Date': initial['Start Date'] || todayIso(),
    'Due Date': initial['Due Date'] || '',
    'Deliverable / Live Link': initial['Deliverable / Live Link'] || '',
    'Scope Approved': String(initial['Scope Approved'] || 'No').toLowerCase() === 'yes' ? 'Yes' : 'No',
    Rework: String(initial.Rework || 'No').toLowerCase() === 'yes' ? 'Yes' : 'No',
    Notes: initial.Notes || ''
  });
  const [errors, setErrors] = useState({});

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!String(form['Job Title']).trim()) errs.title = 'Job Title is required.';
    if (!String(form['Client ID']).trim()) errs.client = 'Please select a Client.';
    if (form['Quoted Amount'] !== '' && (Number.isNaN(Number(form['Quoted Amount'])) || Number(form['Quoted Amount']) < 0)) {
      errs.amount = 'Amount must be 0 or greater.';
    }
    if (form['Start Date'] && form['Due Date'] && form['Due Date'] < form['Start Date']) {
      errs.due = 'Due Date cannot be before Start Date.';
    }
    if (form['Deliverable / Live Link'] && !/^https?:\/\//i.test(form['Deliverable / Live Link'].trim())) {
      errs.link = 'URL must start with http:// or https://';
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    onSave(form);
  };

  return (
    <div className="overlay modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="panel" role="dialog" aria-modal="true">
        <div className="panel-head">
          <h2 className="panel-title">{form['Job ID'] ? `Edit ${form['Job ID']}` : 'New Job'}</h2>
          <button type="button" className="btn btn-subtle btn-icon" onClick={onClose}><X size={17} /></button>
        </div>
        <form id="job-modal-form" className="panel-body form-stack" onSubmit={submit} noValidate>
          <div className="field">
            <label className="field-label">Job Title *</label>
            <input
              className={`input ${errors.title ? 'error' : ''}`}
              placeholder="e.g. Company Website & AI Chat Setup"
              value={form['Job Title']}
              onChange={(e) => setForm({ ...form, 'Job Title': e.target.value })}
            />
            {errors.title && <div className="err-text">{errors.title}</div>}
          </div>

          <div className="form-2">
            <div className="field">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="field-label">Client *</label>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ minHeight: 20, padding: '0 6px', fontSize: 12, color: 'var(--accent-bright)' }}
                  onClick={() => onQuickAddClient(form)}
                >
                  + Quick Add
                </button>
              </div>
              <select
                className={`select ${errors.client ? 'error' : ''}`}
                value={form['Client ID']}
                onChange={(e) => setForm({ ...form, 'Client ID': e.target.value })}
              >
                <option value="">Select client…</option>
                {clients.map((c) => (
                  <option key={c['Client ID']} value={c['Client ID']}>
                    {c['Company / Brand'] ? `${c['Company / Brand']} (${c['Client Name']})` : c['Client Name']}
                  </option>
                ))}
              </select>
              {errors.client && <div className="err-text">{errors.client}</div>}
            </div>

            <div className="field">
              <label className="field-label">Service</label>
              <select
                className="select"
                value={form['Service Type']}
                onChange={(e) => setForm({ ...form, 'Service Type': e.target.value })}
              >
                {services.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <div className="field">
              <label className="field-label">Stage</label>
              <select
                className="select"
                value={form.Stage}
                onChange={(e) => setForm({ ...form, Stage: e.target.value })}
              >
                {JOB_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <div className="field">
              <label className="field-label">Currency &amp; Amount</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <select
                  className="select"
                  style={{ width: 90 }}
                  value={form.Currency}
                  onChange={(e) => setForm({ ...form, Currency: e.target.value })}
                >
                  {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input
                  className={`input ${errors.amount ? 'error' : ''}`}
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0"
                  value={form['Quoted Amount']}
                  onChange={(e) => setForm({ ...form, 'Quoted Amount': e.target.value })}
                />
              </div>
              {errors.amount && <div className="err-text">{errors.amount}</div>}
            </div>

            <div className="field">
              <label className="field-label">Start Date</label>
              <input
                className="input"
                type="date"
                value={form['Start Date']}
                onChange={(e) => setForm({ ...form, 'Start Date': e.target.value })}
              />
            </div>

            <div className="field">
              <label className="field-label">Due Date</label>
              <input
                className={`input ${errors.due ? 'error' : ''}`}
                type="date"
                value={form['Due Date']}
                onChange={(e) => setForm({ ...form, 'Due Date': e.target.value })}
              />
              {errors.due && <div className="err-text">{errors.due}</div>}
            </div>
          </div>

          <div className="field">
            <label className="field-label">Deliverable / Live Link</label>
            <input
              className={`input ${errors.link ? 'error' : ''}`}
              type="url"
              placeholder="https://..."
              value={form['Deliverable / Live Link']}
              onChange={(e) => setForm({ ...form, 'Deliverable / Live Link': e.target.value })}
            />
            {errors.link && <div className="err-text">{errors.link}</div>}
          </div>

          <label className="check-row">
            <input
              type="checkbox"
              checked={form['Scope Approved'] === 'Yes'}
              onChange={(e) => setForm({ ...form, 'Scope Approved': e.target.checked ? 'Yes' : 'No' })}
            />
            <span>Written scope &amp; price approved</span>
          </label>

          <label className="check-row">
            <input
              type="checkbox"
              checked={form.Rework === 'Yes'}
              onChange={(e) => setForm({ ...form, Rework: e.target.checked ? 'Yes' : 'No' })}
            />
            <span>Rework required</span>
          </label>

          <div className="field">
            <label className="field-label">Notes</label>
            <textarea
              className="textarea"
              value={form.Notes}
              onChange={(e) => setForm({ ...form, Notes: e.target.value })}
            />
          </div>
        </form>
        <div className="panel-foot">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="job-modal-form" className="btn btn-primary">Save Job</button>
        </div>
      </div>
    </div>
  );
}

export function ClientFormModal({ initial, onClose, onSave }) {
  const [form, setForm] = useState({
    'Client ID': initial['Client ID'] || '',
    'Client Name': initial['Client Name'] || '',
    'Company / Brand': initial['Company / Brand'] || '',
    Email: initial.Email || '',
    'Phone / WhatsApp': initial['Phone / WhatsApp'] || '',
    'Location / Timezone': initial['Location / Timezone'] || '',
    Status: initial.Status || 'Active',
    Source: initial.Source || 'Referral',
    Notes: initial.Notes || ''
  });
  const [errors, setErrors] = useState({});

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!form['Client Name'].trim() && !form['Company / Brand'].trim()) {
      errs.name = 'Enter a Client Name or Company.';
    }
    if (form.Email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.Email.trim())) {
      errs.email = 'Enter a valid email address.';
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    onSave(form);
  };

  return (
    <div className="overlay modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="panel" role="dialog" aria-modal="true">
        <div className="panel-head">
          <h2 className="panel-title">{form['Client ID'] ? 'Edit Client' : 'New Client'}</h2>
          <button type="button" className="btn btn-subtle btn-icon" onClick={onClose}><X size={17} /></button>
        </div>
        <form id="client-modal-form" className="panel-body form-stack" onSubmit={submit} noValidate>
          <div className="form-2">
            <div className="field">
              <label className="field-label">Client Name *</label>
              <input
                className={`input ${errors.name ? 'error' : ''}`}
                value={form['Client Name']}
                onChange={(e) => setForm({ ...form, 'Client Name': e.target.value })}
              />
              {errors.name && <div className="err-text">{errors.name}</div>}
            </div>
            <div className="field">
              <label className="field-label">Company / Brand</label>
              <input
                className="input"
                value={form['Company / Brand']}
                onChange={(e) => setForm({ ...form, 'Company / Brand': e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field-label">Email</label>
              <input
                className={`input ${errors.email ? 'error' : ''}`}
                type="email"
                value={form.Email}
                onChange={(e) => setForm({ ...form, Email: e.target.value })}
              />
              {errors.email && <div className="err-text">{errors.email}</div>}
            </div>
            <div className="field">
              <label className="field-label">Phone / WhatsApp</label>
              <input
                className="input"
                value={form['Phone / WhatsApp']}
                onChange={(e) => setForm({ ...form, 'Phone / WhatsApp': e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field-label">Location</label>
              <input
                className="input"
                value={form['Location / Timezone']}
                onChange={(e) => setForm({ ...form, 'Location / Timezone': e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field-label">Status</label>
              <select
                className="select"
                value={form.Status}
                onChange={(e) => setForm({ ...form, Status: e.target.value })}
              >
                {['Active', 'Lead', 'Past', 'Archived'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="field">
            <label className="field-label">Notes</label>
            <textarea
              className="textarea"
              value={form.Notes}
              onChange={(e) => setForm({ ...form, Notes: e.target.value })}
            />
          </div>
        </form>
        <div className="panel-foot">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="client-modal-form" className="btn btn-primary">Save Client</button>
        </div>
      </div>
    </div>
  );
}

export function PaymentFormModal({ initial, clients, jobs, settingsMap, onClose, onSave }) {
  const primaryCur = String(settingsMap['Primary Currency'] || 'INR').toUpperCase();
  const [form, setForm] = useState({
    'Payment ID': initial['Payment ID'] || '',
    'Client ID': initial['Client ID'] || '',
    'Job ID': initial['Job ID'] || '',
    'Milestone / Description': initial['Milestone / Description'] || '50% Advance Deposit',
    Currency: initial.Currency || primaryCur,
    'Amount Due': initial['Amount Due'] ?? '',
    'Amount Paid': initial['Amount Paid'] ?? 0,
    Status: initial.Status || 'Pending',
    'Due Date': initial['Due Date'] || addDaysIso(7),
    'Payment Method': initial['Payment Method'] || 'UPI',
    Notes: initial.Notes || ''
  });
  const [errors, setErrors] = useState({});

  const onJobSelect = (jobId) => {
    const jb = jobs.find((j) => j['Job ID'] === jobId);
    if (!jb) {
      setForm({ ...form, 'Job ID': jobId });
      return;
    }
    setForm({
      ...form,
      'Job ID': jobId,
      'Client ID': jb['Client ID'] || form['Client ID'],
      Currency: jb.Currency || form.Currency,
      'Amount Due': form['Amount Due'] === '' && Number(jb['Quoted Amount']) > 0
        ? Math.round(Number(jb['Quoted Amount']) * 0.5)
        : form['Amount Due']
    });
  };

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!form['Client ID']) errs.client = 'Please select a Client.';
    if (!String(form['Milestone / Description']).trim()) errs.desc = 'Milestone description is required.';
    if (form['Amount Due'] === '' || Number(form['Amount Due']) < 0) errs.due = 'Enter a valid amount.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    onSave(form);
  };

  return (
    <div className="overlay modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="panel" role="dialog" aria-modal="true">
        <div className="panel-head">
          <h2 className="panel-title">{form['Payment ID'] ? `Edit ${form['Payment ID']}` : 'New Payment'}</h2>
          <button type="button" className="btn btn-subtle btn-icon" onClick={onClose}><X size={17} /></button>
        </div>
        <form id="pay-modal-form" className="panel-body form-stack" onSubmit={submit} noValidate>
          <div className="form-2">
            <div className="field">
              <label className="field-label">Client *</label>
              <select
                className={`select ${errors.client ? 'error' : ''}`}
                value={form['Client ID']}
                onChange={(e) => setForm({ ...form, 'Client ID': e.target.value })}
              >
                <option value="">Select client…</option>
                {clients.map((c) => (
                  <option key={c['Client ID']} value={c['Client ID']}>
                    {c['Company / Brand'] || c['Client Name']}
                  </option>
                ))}
              </select>
              {errors.client && <div className="err-text">{errors.client}</div>}
            </div>
            <div className="field">
              <label className="field-label">Linked Job</label>
              <select className="select" value={form['Job ID']} onChange={(e) => onJobSelect(e.target.value)}>
                <option value="">Optional job…</option>
                {jobs.map((j) => (
                  <option key={j['Job ID']} value={j['Job ID']}>{j['Job ID']} — {j['Job Title']}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label className="field-label">Milestone *</label>
            <input
              className={`input ${errors.desc ? 'error' : ''}`}
              value={form['Milestone / Description']}
              onChange={(e) => setForm({ ...form, 'Milestone / Description': e.target.value })}
            />
            {errors.desc && <div className="err-text">{errors.desc}</div>}
          </div>

          <div className="form-2">
            <div className="field">
              <label className="field-label">Currency &amp; Amount Due *</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <select className="select" style={{ width: 90 }} value={form.Currency} onChange={(e) => setForm({ ...form, Currency: e.target.value })}>
                  {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input
                  className={`input ${errors.due ? 'error' : ''}`}
                  type="number"
                  step="0.01"
                  min="0"
                  value={form['Amount Due']}
                  onChange={(e) => setForm({ ...form, 'Amount Due': e.target.value })}
                />
              </div>
              {errors.due && <div className="err-text">{errors.due}</div>}
            </div>

            <div className="field">
              <label className="field-label">Amount Paid</label>
              <input
                className="input"
                type="number"
                step="0.01"
                min="0"
                value={form['Amount Paid']}
                onChange={(e) => setForm({ ...form, 'Amount Paid': e.target.value })}
              />
            </div>

            <div className="field">
              <label className="field-label">Due Date</label>
              <input
                className="input"
                type="date"
                value={form['Due Date']}
                onChange={(e) => setForm({ ...form, 'Due Date': e.target.value })}
              />
            </div>

            <div className="field">
              <label className="field-label">Method</label>
              <select
                className="select"
                value={form['Payment Method']}
                onChange={(e) => setForm({ ...form, 'Payment Method': e.target.value })}
              >
                {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>

          <div className="field">
            <label className="field-label">Notes</label>
            <textarea className="textarea" value={form.Notes} onChange={(e) => setForm({ ...form, Notes: e.target.value })} />
          </div>
        </form>
        <div className="panel-foot">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="pay-modal-form" className="btn btn-primary">Save Payment</button>
        </div>
      </div>
    </div>
  );
}

export function RecordPaymentModal({ payment, onClose, onConfirm }) {
  const bal = Math.max(0, Number(payment['Amount Due'] || 0) - Number(payment['Amount Paid'] || 0));
  const [addAmount, setAddAmount] = useState(bal);
  const [method, setMethod] = useState(payment['Payment Method'] || 'UPI');
  const [notes, setNotes] = useState('');

  const submit = (e) => {
    e.preventDefault();
    onConfirm({ 'Payment ID': payment['Payment ID'], addAmount, 'Payment Method': method, Notes: notes });
  };

  return (
    <div className="overlay modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="panel" style={{ maxWidth: 440 }} role="dialog" aria-modal="true">
        <div className="panel-head">
          <h2 className="panel-title">Record Payment · {payment['Payment ID']}</h2>
          <button type="button" className="btn btn-subtle btn-icon" onClick={onClose}><X size={17} /></button>
        </div>
        <form id="rec-pay-form" className="panel-body form-stack" onSubmit={submit}>
          <div className="meta-tile">
            <div className="meta-label">Remaining Balance</div>
            <div className="meta-value num">{formatMoney(bal, payment.Currency)}</div>
          </div>
          <div className="field">
            <label className="field-label">Amount Received ({payment.Currency}) *</label>
            <input
              className="input"
              type="number"
              step="0.01"
              min="0.01"
              max={bal}
              required
              value={addAmount}
              onChange={(e) => setAddAmount(e.target.value)}
            />
          </div>
          <div className="field">
            <label className="field-label">Method</label>
            <select className="select" value={method} onChange={(e) => setMethod(e.target.value)}>
              {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div className="field">
            <label className="field-label">Reference / Note (Optional)</label>
            <input className="input" placeholder="UTR or transaction ref…" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </form>
        <div className="panel-foot">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="rec-pay-form" className="btn btn-primary">Confirm Receipt</button>
        </div>
      </div>
    </div>
  );
}

export function SetupSheetModal({ health, isGas, onLinkSheet, onInitialize, onClose }) {
  const [sheetUrl, setSheetUrl] = useState('');
  const [studioName, setStudioName] = useState('operateSmartly');
  const [ownerName, setOwnerName] = useState('Nishad');
  const [currency, setCurrency] = useState('INR');
  const [seedDemo, setSeedDemo] = useState(true);

  return (
    <div className="overlay modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="panel" role="dialog" aria-modal="true">
        <div className="panel-head">
          <h2 className="panel-title">Initialize Google Sheet</h2>
          <button type="button" className="btn btn-subtle btn-icon" onClick={onClose}><X size={17} /></button>
        </div>
        <form
          id="setup-sheet-form"
          className="panel-body form-stack"
          onSubmit={(e) => {
            e.preventDefault();
            onInitialize({ preset: 'personal', studioName, ownerName, primaryCurrency: currency, seedDemo, overwriteSettings: true });
          }}
        >
          {isGas && !health?.connected && (
            <div className="bento-card" style={{ padding: 16 }}>
              <label className="field-label">Google Sheet URL or ID *</label>
              <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                <input
                  className="input"
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  value={sheetUrl}
                  onChange={(e) => setSheetUrl(e.target.value)}
                />
                <button type="button" className="btn btn-primary btn-sm" onClick={() => onLinkSheet(sheetUrl)}>
                  Connect
                </button>
              </div>
            </div>
          )}

          <div className="form-2">
            <div className="field">
              <label className="field-label">Workspace Name</label>
              <input className="input" value={studioName} onChange={(e) => setStudioName(e.target.value)} />
            </div>
            <div className="field">
              <label className="field-label">Owner Name</label>
              <input className="input" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
            </div>
          </div>

          <div className="field">
            <label className="field-label">Primary Currency</label>
            <select className="select" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <label className="check-row">
            <input type="checkbox" checked={seedDemo} onChange={(e) => setSeedDemo(e.target.checked)} />
            <span>Load 2 sample clients to explore the app</span>
          </label>
        </form>
        <div className="panel-foot">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="setup-sheet-form" className="btn btn-primary">Initialize Workspace Sheet</button>
        </div>
      </div>
    </div>
  );
}

export function TaskFormModal({ initial = {}, clients = [], jobs = [], onClose, onSave }) {
  const [form, setForm] = useState({
    'Task ID': initial['Task ID'] || '',
    Title: initial.Title || '',
    Status: initial.Status === 'Done' ? 'Done' : 'To Do',
    Priority: initial.Priority === 'High' ? 'High' : 'Normal',
    'Due Date': initial['Due Date'] || todayIso(),
    'Client ID': initial['Client ID'] || '',
    'Job ID': initial['Job ID'] || '',
    Notes: initial.Notes || ''
  });
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!form.Title.trim()) {
      setError('Task title is required.');
      return;
    }
    onSave(form);
  };

  return (
    <div className="overlay modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="panel" style={{ maxWidth: 480 }} role="dialog" aria-modal="true">
        <div className="panel-head">
          <h2 className="panel-title">{form['Task ID'] ? `Edit Task · ${form['Task ID']}` : 'New Task'}</h2>
          <button type="button" className="btn btn-subtle btn-icon" onClick={onClose}><X size={17} /></button>
        </div>
        <form id="task-modal-form" className="panel-body form-stack" onSubmit={submit}>
          <div className="field">
            <label className="field-label">Task Title *</label>
            <input
              className="input"
              placeholder="e.g. Send staging Loom walkthrough to Aarav"
              value={form.Title}
              onChange={(e) => {
                setError('');
                setForm({ ...form, Title: e.target.value });
              }}
              autoFocus
            />
            {error && <div className="err-text">{error}</div>}
          </div>

          <div className="form-2">
            <div className="field">
              <label className="field-label">Priority</label>
              <select className="select" value={form.Priority} onChange={(e) => setForm({ ...form, Priority: e.target.value })}>
                {TASK_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="field-label">Due Date</label>
              <input className="input" type="date" value={form['Due Date']} onChange={(e) => setForm({ ...form, 'Due Date': e.target.value })} />
            </div>
          </div>

          <div className="form-2">
            <div className="field">
              <label className="field-label">Linked Client</label>
              <select className="select" value={form['Client ID']} onChange={(e) => setForm({ ...form, 'Client ID': e.target.value })}>
                <option value="">None / General</option>
                {clients.map((c) => (
                  <option key={c['Client ID']} value={c['Client ID']}>
                    {c['Company / Brand'] || c['Client Name']}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="field-label">Linked Job</label>
              <select
                className="select"
                value={form['Job ID']}
                onChange={(e) => {
                  const jb = jobs.find((j) => j['Job ID'] === e.target.value);
                  setForm({ ...form, 'Job ID': e.target.value, 'Client ID': jb ? jb['Client ID'] : form['Client ID'] });
                }}
              >
                <option value="">None</option>
                {jobs.map((j) => (
                  <option key={j['Job ID']} value={j['Job ID']}>
                    {j['Job ID']} · {j['Job Title']}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label className="field-label">Notes</label>
            <textarea className="textarea" placeholder="Optional details or links…" value={form.Notes} onChange={(e) => setForm({ ...form, Notes: e.target.value })} />
          </div>
        </form>
        <div className="panel-foot">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="task-modal-form" className="btn btn-primary">Save Task</button>
        </div>
      </div>
    </div>
  );
}

export function ExpenseFormModal({ initial = {}, settingsMap = {}, onClose, onSave }) {
  const primaryCur = String(settingsMap['Primary Currency'] || 'INR').toUpperCase();
  const [form, setForm] = useState({
    'Expense ID': initial['Expense ID'] || '',
    Description: initial.Description || '',
    Category: initial.Category || EXPENSE_CATEGORIES[0],
    Currency: initial.Currency || primaryCur,
    Amount: initial.Amount ?? '',
    Date: initial.Date || todayIso(),
    Recurring: initial.Recurring || 'One-time',
    'Payment Method': initial['Payment Method'] || 'Card',
    Notes: initial.Notes || ''
  });
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!form.Description.trim()) {
      setError('Description is required.');
      return;
    }
    if (form.Amount === '' || Number(form.Amount) <= 0) {
      setError('Amount must be greater than zero.');
      return;
    }
    onSave(form);
  };

  return (
    <div className="overlay modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="panel" style={{ maxWidth: 480 }} role="dialog" aria-modal="true">
        <div className="panel-head">
          <h2 className="panel-title">{form['Expense ID'] ? `Edit Expense · ${form['Expense ID']}` : 'Log Startup Expense'}</h2>
          <button type="button" className="btn btn-subtle btn-icon" onClick={onClose}><X size={17} /></button>
        </div>
        <form id="expense-modal-form" className="panel-body form-stack" onSubmit={submit}>
          <div className="field">
            <label className="field-label">Description *</label>
            <input
              className="input"
              placeholder="e.g. Google Workspace, Domain, Figma, Freelancer"
              value={form.Description}
              onChange={(e) => {
                setError('');
                setForm({ ...form, Description: e.target.value });
              }}
              autoFocus
            />
          </div>

          <div className="form-2">
            <div className="field">
              <label className="field-label">Category</label>
              <select className="select" value={form.Category} onChange={(e) => setForm({ ...form, Category: e.target.value })}>
                {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="field-label">Cadence</label>
              <select className="select" value={form.Recurring} onChange={(e) => setForm({ ...form, Recurring: e.target.value })}>
                {EXPENSE_RECURRING.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="field-label">Amount *</label>
              <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', gap: 8 }}>
                <select className="select" value={form.Currency} onChange={(e) => setForm({ ...form, Currency: e.target.value })}>
                  {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input
                  className="input"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={form.Amount}
                  onChange={(e) => {
                    setError('');
                    setForm({ ...form, Amount: e.target.value });
                  }}
                />
              </div>
            </div>
            <div className="field">
              <label className="field-label">Date</label>
              <input className="input" type="date" value={form.Date} onChange={(e) => setForm({ ...form, Date: e.target.value })} />
            </div>
          </div>

          {error && <div className="err-text">{error}</div>}

          <div className="field">
            <label className="field-label">Payment Method</label>
            <select className="select" value={form['Payment Method']} onChange={(e) => setForm({ ...form, 'Payment Method': e.target.value })}>
              {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>

          <div className="field">
            <label className="field-label">Notes</label>
            <textarea className="textarea" placeholder="Vendor invoice ref or tax note…" value={form.Notes} onChange={(e) => setForm({ ...form, Notes: e.target.value })} />
          </div>
        </form>
        <div className="panel-foot">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="expense-modal-form" className="btn btn-primary">Save Expense</button>
        </div>
      </div>
    </div>
  );
}

export function QuickSearchModal({
  jobs = [],
  tasks = [],
  clients = [],
  payments = [],
  expenses = [],
  onClose,
  onSelectJob,
  onSelectTask,
  onSelectClient,
  onSelectPayment,
  onSelectExpense
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (inputRef.current) inputRef.current.focus();
  }, []);

  const q = query.trim().toLowerCase();
  const hits = [];
  jobs.forEach((j) => {
    if (!q || `${j['Job ID']} ${j['Job Title']} ${j['Client Name']} ${j.Stage}`.toLowerCase().includes(q)) {
      hits.push({ kind: 'job', id: j['Job ID'], title: j['Job Title'], sub: `${j['Job ID']} · ${j['Client Name'] || ''}`, badge: j.Stage, cls: stagePillClass(j.Stage) });
    }
  });
  tasks.forEach((t) => {
    if (!q || `${t['Task ID']} ${t.Title} ${t.Notes || ''}`.toLowerCase().includes(q)) {
      hits.push({ kind: 'task', id: t['Task ID'], title: t.Title, sub: `Task · ${t['Due Date'] || 'Anytime'}`, badge: t.Status, cls: t.Status === 'Done' ? 'pill-green' : t.Priority === 'High' ? 'pill-red' : 'pill-neutral' });
    }
  });
  clients.forEach((c) => {
    const label = c['Company / Brand'] || c['Client Name'];
    if (!q || `${c['Client ID']} ${label} ${c['Client Name']}`.toLowerCase().includes(q)) {
      hits.push({ kind: 'client', id: c['Client ID'], title: label, sub: `${c['Client ID']} · ${c['Client Name']}`, badge: c.Status, cls: c.Status === 'Active' ? 'pill-green' : 'pill-neutral' });
    }
  });
  payments.forEach((p) => {
    const st = getPaymentEffectiveStatus(p);
    if (!q || `${p['Payment ID']} ${p['Milestone / Description']} ${st}`.toLowerCase().includes(q)) {
      hits.push({ kind: 'payment', id: p['Payment ID'], title: p['Milestone / Description'], sub: `${p['Payment ID']} · ${formatMoney(p['Amount Due'], p.Currency)}`, badge: st, cls: paymentPillClass(st) });
    }
  });
  expenses.forEach((ex) => {
    if (!q || `${ex['Expense ID']} ${ex.Description} ${ex.Category}`.toLowerCase().includes(q)) {
      hits.push({ kind: 'expense', id: ex['Expense ID'], title: ex.Description, sub: `${ex['Expense ID']} · −${formatMoney(ex.Amount, ex.Currency)}`, badge: ex.Category, cls: 'pill-neutral' });
    }
  });

  return (
    <div className="overlay modal" style={{ alignItems: 'flex-start', paddingTop: '12vh' }} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="panel" style={{ maxWidth: 540 }} role="dialog" aria-modal="true" aria-label="Search workspace">
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <Search size={17} style={{ color: 'var(--ink-muted)' }} />
          <input
            ref={inputRef}
            className="input"
            style={{ border: 'none', minHeight: 30, padding: 0 }}
            placeholder="Search jobs, tasks, clients, payments, or expenses…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Esc</button>
        </div>
        <div style={{ overflowY: 'auto', maxHeight: '52vh' }}>
          {hits.length === 0 ? (
            <div style={{ padding: '32px 18px', textAlign: 'center', color: 'var(--ink-secondary)' }}>No matches found.</div>
          ) : (
            hits.slice(0, 12).map((h) => (
              <div
                key={`${h.kind}-${h.id}`}
                className="list-item clickable"
                style={{ padding: '13px 18px' }}
                onClick={() => {
                  onClose();
                  if (h.kind === 'job') onSelectJob(h.id);
                  else if (h.kind === 'task') onSelectTask(h.id);
                  else if (h.kind === 'client') onSelectClient(h.id);
                  else if (h.kind === 'payment') onSelectPayment(h.id);
                  else onSelectExpense(h.id);
                }}
              >
                <div className="list-main">
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{h.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>{h.sub}</div>
                </div>
                <span className={`pill ${h.cls}`}>{h.badge}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, message, confirmLabel, onCancel, onConfirm }) {
  return (
    <div className="overlay modal" style={{ zIndex: 85 }} onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="panel" style={{ maxWidth: 410 }} role="alertdialog" aria-modal="true">
        <div className="panel-head">
          <h2 className="panel-title">{title}</h2>
          <button type="button" className="btn btn-subtle btn-icon" onClick={onCancel}><X size={17} /></button>
        </div>
        <div className="panel-body">
          <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-secondary)', lineHeight: 1.55 }}>{message}</p>
        </div>
        <div className="panel-foot">
          <button type="button" className="btn btn-outline" onClick={onCancel}>Cancel</button>
          <button type="button" className="btn btn-danger" onClick={onConfirm}>{confirmLabel || 'Delete'}</button>
        </div>
      </div>
    </div>
  );
}
