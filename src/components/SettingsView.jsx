import React, { useState, useEffect, useRef } from 'react';
import { CURRENCIES, buildCsvContent, downloadFile } from '../data/mockAndGasBridge';

export default function SettingsView({
  settingsMap,
  data,
  health,
  onSaveSettings,
  onOpenSetup,
  onResetEmpty,
  onLoadSample,
  onRestoreBackup
}) {
  const fileInputRef = useRef(null);

  const buildForm = (sm = {}) => ({
    'Organization Name': sm['Organization Name'] || 'operateSmartly',
    'Tagline / Bio': sm['Tagline / Bio'] || 'AI, Web & Growth Operations Studio',
    'Contact Email': sm['Contact Email'] || 'nishad@operatesmartly.app',
    Phone: sm.Phone || '+91 98765 43210',
    Website: sm.Website || 'https://www.nebulyx.live',
    Address: sm.Address || 'Bengaluru, Karnataka, India',
    'Tax ID / GSTIN': sm['Tax ID / GSTIN'] || '',
    'Payment Details / UPI / Bank': sm['Payment Details / UPI / Bank'] || '',
    Location: sm.Location || 'India',
    'Primary Currency': sm['Primary Currency'] || 'INR',
    'USD to INR Rate': sm['USD to INR Rate'] || '85',
    'Tax Label': sm['Tax Label'] || 'GST',
    'Default Tax %': sm['Default Tax %'] || '0',
    'Payment Terms (Days)': sm['Payment Terms (Days)'] || '7',
    'Monthly Revenue Goal': sm['Monthly Revenue Goal'] || '100000',
    'Theme Mode': sm['Theme Mode'] || 'system',
    'Service Types': sm['Service Types'] || '',
    'Team Members': sm['Team Members'] || 'Nishad',
    'App PIN': sm.has_pin ? '••••' : ''
  });

  const [form, setForm] = useState(() => buildForm(settingsMap));

  useEffect(() => {
    setForm(buildForm(settingsMap));
  }, [settingsMap]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveSettings(form);
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      platform: 'operateSmartly',
      clients: data.clients || [],
      jobs: data.jobs || [],
      payments: data.payments || [],
      tasks: data.tasks || [],
      expenses: data.expenses || [],
      settingsMap: data.settingsMap || {}
    };
    downloadFile(
      `operateSmartly-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    );
  };

  const handleExportCsv = (type) => {
    const rows = data[type] || [];
    if (!rows.length) return;
    const cols = Object.keys(rows[0]);
    downloadFile(`operateSmartly-${type}.csv`, buildCsvContent(cols, rows), 'text/csv;charset=utf-8');
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        onRestoreBackup(parsed);
      } catch {
        // invalid JSON handled in callback
        onRestoreBackup(null);
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <>
      <div className="hero-header">
        <div>
          <div className="hero-eyebrow">Official Startup Workspace Settings</div>
          <h1 className="hero-title">Settings</h1>
        </div>
      </div>

      <div className="two-col">
        <form className="bento-card form-stack" onSubmit={handleSubmit}>
          <h3 style={{ margin: '0 0 6px', fontSize: 17 }}>Company Identity &amp; Invoices</h3>
          <div className="form-2">
            <div className="field">
              <label className="field-label">Company / Startup Name</label>
              <input
                className="input"
                value={form['Organization Name']}
                onChange={(e) => setForm({ ...form, 'Organization Name': e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label className="field-label">Operator / Team</label>
              <input
                className="input"
                value={form['Team Members']}
                onChange={(e) => setForm({ ...form, 'Team Members': e.target.value })}
              />
            </div>
          </div>

          <div className="field">
            <label className="field-label">One-line Tagline</label>
            <input
              className="input"
              placeholder="e.g. AI, Web & Growth Operations Studio"
              value={form['Tagline / Bio']}
              onChange={(e) => setForm({ ...form, 'Tagline / Bio': e.target.value })}
            />
          </div>

          <div className="form-2">
            <div className="field">
              <label className="field-label">Official Email</label>
              <input
                className="input"
                type="email"
                value={form['Contact Email']}
                onChange={(e) => setForm({ ...form, 'Contact Email': e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field-label">Phone / WhatsApp</label>
              <input
                className="input"
                value={form.Phone}
                onChange={(e) => setForm({ ...form, Phone: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field-label">Website</label>
              <input
                className="input"
                value={form.Website}
                onChange={(e) => setForm({ ...form, Website: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field-label">Tax ID / GSTIN</label>
              <input
                className="input"
                placeholder="Optional GSTIN / PAN / EIN"
                value={form['Tax ID / GSTIN']}
                onChange={(e) => setForm({ ...form, 'Tax ID / GSTIN': e.target.value })}
              />
            </div>
          </div>

          <div className="field">
            <label className="field-label">Official Address (shown on invoices)</label>
            <input
              className="input"
              value={form.Address}
              onChange={(e) => setForm({ ...form, Address: e.target.value })}
            />
          </div>

          <div className="field">
            <label className="field-label">Payment Instructions (UPI / Bank details on invoices)</label>
            <textarea
              className="textarea"
              style={{ minHeight: 68 }}
              placeholder="UPI ID, Bank Account Name, IFSC / SWIFT…"
              value={form['Payment Details / UPI / Bank']}
              onChange={(e) => setForm({ ...form, 'Payment Details / UPI / Bank': e.target.value })}
            />
          </div>

          <h3 style={{ margin: '12px 0 4px', fontSize: 16 }}>Finance &amp; Operational Defaults</h3>
          <div className="form-2">
            <div className="field">
              <label className="field-label">Primary Currency</label>
              <select
                className="select"
                value={form['Primary Currency']}
                onChange={(e) => setForm({ ...form, 'Primary Currency': e.target.value })}
              >
                {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="field-label">Monthly Revenue Goal</label>
              <input
                className="input"
                type="number"
                min="0"
                value={form['Monthly Revenue Goal']}
                onChange={(e) => setForm({ ...form, 'Monthly Revenue Goal': e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field-label">Tax Label &amp; Rate %</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px', gap: 8 }}>
                <input
                  className="input"
                  value={form['Tax Label']}
                  onChange={(e) => setForm({ ...form, 'Tax Label': e.target.value })}
                />
                <input
                  className="input"
                  type="number"
                  min="0"
                  step="0.5"
                  value={form['Default Tax %']}
                  onChange={(e) => setForm({ ...form, 'Default Tax %': e.target.value })}
                />
              </div>
            </div>
            <div className="field">
              <label className="field-label">USD to INR Rate</label>
              <input
                className="input"
                type="number"
                step="0.01"
                value={form['USD to INR Rate']}
                onChange={(e) => setForm({ ...form, 'USD to INR Rate': e.target.value })}
              />
            </div>
          </div>

          <div className="field">
            <label className="field-label">Service Offerings (comma-separated)</label>
            <input
              className="input"
              value={form['Service Types']}
              onChange={(e) => setForm({ ...form, 'Service Types': e.target.value })}
            />
          </div>

          <div className="form-2">
            <div className="field">
              <label className="field-label">Appearance</label>
              <select
                className="select"
                value={form['Theme Mode']}
                onChange={(e) => setForm({ ...form, 'Theme Mode': e.target.value })}
              >
                <option value="system">System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label">Optional App PIN</label>
              <input
                className="input"
                type="password"
                inputMode="numeric"
                placeholder="4–6 digit passcode (blank = off)"
                value={form['App PIN']}
                onChange={(e) => setForm({ ...form, 'App PIN': e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 6 }}>
            <button type="submit" className="btn btn-primary">Save Official Settings</button>
          </div>
        </form>

        <div className="form-stack">
          <div className="bento-card">
            <h3 style={{ margin: '0 0 8px', fontSize: 17 }}>Google Sheet Database</h3>
            <p style={{ margin: '0 0 16px', fontSize: 13.5, color: 'var(--ink-secondary)' }}>
              {health?.healthy
                ? `Connected: ${health.spreadsheetName || 'Active Sheet'} (Clients, Jobs, Payments, Tasks, Expenses, Settings).`
                : 'Initialize or link your Google Sheet backend.'}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={onOpenSetup}>
                Setup Sheet
              </button>
              {health?.spreadsheetUrl && (
                <a className="btn btn-subtle btn-sm" href={health.spreadsheetUrl} target="_blank" rel="noopener noreferrer">
                  Open Sheet ↗
                </a>
              )}
            </div>
          </div>

          <div className="bento-card">
            <h3 style={{ margin: '0 0 8px', fontSize: 17 }}>Backups &amp; Exports</h3>
            <p style={{ margin: '0 0 14px', fontSize: 13.5, color: 'var(--ink-secondary)' }}>
              Download full JSON snapshots or spreadsheet-ready CSV ledgers anytime.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleExportJson}>
                Export JSON Backup
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => fileInputRef.current?.click()}>
                Restore Backup
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                style={{ display: 'none' }}
                onChange={handleImportFile}
              />
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {['clients', 'jobs', 'payments', 'expenses'].map((key) => (
                <button
                  key={key}
                  type="button"
                  className="btn btn-subtle btn-sm"
                  disabled={!(data[key] || []).length}
                  onClick={() => handleExportCsv(key)}
                >
                  {key.charAt(0).toUpperCase() + key.slice(1)} CSV
                </button>
              ))}
            </div>
          </div>

          <div className="bento-card">
            <h3 style={{ margin: '0 0 8px', fontSize: 17 }}>Workspace Reset</h3>
            <p style={{ margin: '0 0 16px', fontSize: 13.5, color: 'var(--ink-secondary)' }}>
              Reset with starter sample clients to explore, or wipe sample rows to run cleanly on live clients.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button type="button" className="btn btn-subtle btn-sm" onClick={onLoadSample}>
                Load Sample Workspace
              </button>
              <button type="button" className="btn btn-danger btn-sm" onClick={onResetEmpty}>
                Start Empty (0 Clients)
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
