import React, { useState, useEffect } from 'react';
import { CURRENCIES } from '../data/mockAndGasBridge';

export default function SettingsView({
  settingsMap,
  health,
  onSaveSettings,
  onOpenSetup,
  onResetEmpty,
  onLoadSample
}) {
  const [form, setForm] = useState({
    'Organization Name': settingsMap['Organization Name'] || 'operateSmartly',
    'Contact Email': settingsMap['Contact Email'] || 'nishad@operatesmartly.app',
    Location: settingsMap.Location || 'India',
    'Primary Currency': settingsMap['Primary Currency'] || 'INR',
    'USD to INR Rate': settingsMap['USD to INR Rate'] || '85',
    'Theme Mode': settingsMap['Theme Mode'] || 'system',
    'Service Types': settingsMap['Service Types'] || '',
    'Team Members': settingsMap['Team Members'] || 'Nishad',
    'App PIN': settingsMap.has_pin ? '••••' : ''
  });

  useEffect(() => {
    setForm({
      'Organization Name': settingsMap['Organization Name'] || 'operateSmartly',
      'Contact Email': settingsMap['Contact Email'] || 'nishad@operatesmartly.app',
      Location: settingsMap.Location || 'India',
      'Primary Currency': settingsMap['Primary Currency'] || 'INR',
      'USD to INR Rate': settingsMap['USD to INR Rate'] || '85',
      'Theme Mode': settingsMap['Theme Mode'] || 'system',
      'Service Types': settingsMap['Service Types'] || '',
      'Team Members': settingsMap['Team Members'] || 'Nishad',
      'App PIN': settingsMap.has_pin ? '••••' : ''
    });
  }, [settingsMap]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveSettings(form);
  };

  return (
    <>
      <div className="hero-header">
        <div>
          <div className="hero-eyebrow">Workspace Preferences</div>
          <h1 className="hero-title">Settings</h1>
        </div>
      </div>

      <div className="two-col">
        <form className="bento-card form-stack" onSubmit={handleSubmit}>
          <h3 style={{ margin: '0 0 6px', fontSize: 17 }}>Profile &amp; Defaults</h3>
          <div className="form-2">
            <div className="field">
              <label className="field-label">Workspace Name</label>
              <input
                className="input"
                value={form['Organization Name']}
                onChange={(e) => setForm({ ...form, 'Organization Name': e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label className="field-label">Owner</label>
              <input
                className="input"
                value={form['Team Members']}
                onChange={(e) => setForm({ ...form, 'Team Members': e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field-label">Contact Email</label>
              <input
                className="input"
                type="email"
                value={form['Contact Email']}
                onChange={(e) => setForm({ ...form, 'Contact Email': e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field-label">Location</label>
              <input
                className="input"
                value={form.Location}
                onChange={(e) => setForm({ ...form, Location: e.target.value })}
              />
            </div>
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

          <div className="field">
            <label className="field-label">Optional App PIN (leave blank to disable)</label>
            <input
              className="input"
              type="password"
              inputMode="numeric"
              placeholder="Optional 4–6 digit passcode"
              value={form['App PIN']}
              onChange={(e) => setForm({ ...form, 'App PIN': e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 6 }}>
            <button type="submit" className="btn btn-primary">Save Settings</button>
          </div>
        </form>

        <div className="form-stack">
          <div className="bento-card">
            <h3 style={{ margin: '0 0 8px', fontSize: 17 }}>Google Sheet Sync</h3>
            <p style={{ margin: '0 0 16px', fontSize: 13.5, color: 'var(--ink-secondary)' }}>
              {health?.healthy
                ? `Connected: ${health.spreadsheetName || 'Active Sheet'} (Clients, Jobs, Payments, Settings).`
                : 'Initialize or link your 4-tab Google Sheet.'}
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
            <h3 style={{ margin: '0 0 8px', fontSize: 17 }}>Starting Data</h3>
            <p style={{ margin: '0 0 16px', fontSize: 13.5, color: 'var(--ink-secondary)' }}>
              Reset with 2 sample clients to explore, or wipe sample rows to onboard your own first client.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button type="button" className="btn btn-subtle btn-sm" onClick={onLoadSample}>
                Load 2 Sample Clients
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
