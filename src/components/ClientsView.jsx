import React from 'react';
import { Search } from 'lucide-react';
import {
  formatDateShort,
  formatMoney,
  toPrimaryCurrency,
  whatsappUrl,
  initials,
  stagePillClass
} from '../data/mockAndGasBridge';

export default function ClientsView({
  clients,
  jobs,
  payments,
  settingsMap,
  filterStatus,
  onFilterStatus,
  search,
  onSearch,
  onNewClient,
  onOpenClient,
  onEditClient,
  onNewJobForClient,
  onOpenJob
}) {
  const q = search.trim().toLowerCase();
  const primaryCur = String(settingsMap['Primary Currency'] || 'INR').toUpperCase();
  const statuses = ['All', 'Active', 'Lead', 'Past', 'Archived'];

  const filtered = clients.filter((c) => {
    if (filterStatus !== 'All' && c.Status !== filterStatus) return false;
    if (!q) return true;
    const cJobs = jobs.filter((j) => j['Client ID'] === c['Client ID']);
    const jobText = cJobs.map((j) => `${j['Job ID']} ${j['Job Title']} ${j.Stage}`).join(' ');
    return [c['Client ID'], c['Client Name'], c['Company / Brand'], c.Email, c['Phone / WhatsApp'], jobText]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  return (
    <>
      <div className="hero-header">
        <div>
          <div className="hero-eyebrow">{clients.length} total client{clients.length === 1 ? '' : 's'}</div>
          <h1 className="hero-title">Clients</h1>
        </div>
        <div className="hero-actions">
          <button type="button" className="btn btn-primary" onClick={onNewClient}>+ New Client</button>
        </div>
      </div>

      <div className="toolbar">
        <div className="search-wrap">
          <Search size={16} className="search-icon" />
          <input
            className="search-input"
            type="search"
            placeholder="Search clients, brands, or job history…"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
          />
        </div>
        <div className="chip-scroll">
          {statuses.map((st) => (
            <button
              key={st}
              type="button"
              className={`filter-chip ${filterStatus === st ? 'active' : ''}`}
              onClick={() => onFilterStatus(st)}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-box">
          <h3>{clients.length === 0 ? 'Onboard your first client' : 'No matching clients'}</h3>
          <p>Store contact details, WhatsApp quick links, and every job you deliver for them in one place.</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={onNewClient}>+ New Client</button>
        </div>
      ) : (
        <div className="client-stack">
          {filtered.map((c) => {
            const clientJobs = jobs
              .filter((j) => j['Client ID'] === c['Client ID'])
              .slice()
              .sort((a, b) => String(b['Job ID'] || '').localeCompare(String(a['Job ID'] || '')));
            const clientPays = payments.filter((p) => p['Client ID'] === c['Client ID'] && p.Status !== 'Cancelled');
            const billed = clientPays.reduce((s, p) => s + toPrimaryCurrency(p['Amount Due'], p.Currency, settingsMap), 0);
            const due = clientPays.reduce(
              (s, p) => s + toPrimaryCurrency(Math.max(0, Number(p['Amount Due'] || 0) - Number(p['Amount Paid'] || 0)), p.Currency, settingsMap),
              0
            );

            const displayName = c['Company / Brand'] || c['Client Name'];
            const statusCls = c.Status === 'Active' ? 'pill-green' : c.Status === 'Lead' ? 'pill-amber' : 'pill-neutral';
            const wa = whatsappUrl(c['Phone / WhatsApp']);

            return (
              <div key={c['Client ID']} className="bento-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer', flex: '1 1 240px', minWidth: 0 }}
                    onClick={() => onOpenClient(c['Client ID'])}
                  >
                    <div className="avatar">{initials(displayName)}</div>
                    <div style={{ minWidth: 0 }}>
                      <div className="list-title">
                        <span>{displayName}</span>
                        <span className={`pill ${statusCls}`}>{c.Status}</span>
                      </div>
                      <div className="list-sub">
                        {c['Company / Brand'] ? `${c['Client Name']} · ` : ''}
                        {c['Location / Timezone'] || c.Source || c['Client ID']}
                        {billed > 0 ? ` · Billed ${formatMoney(billed, primaryCur)}` : ''}
                        {due > 0 && (
                          <span style={{ color: 'var(--status-amber-ink)', fontWeight: 600 }}>
                            {` · Due ${formatMoney(due, primaryCur)}`}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    {wa && (
                      <a className="btn btn-outline btn-sm" href={wa} target="_blank" rel="noopener noreferrer">
                        WhatsApp
                      </a>
                    )}
                    <button type="button" className="btn btn-subtle btn-sm" onClick={() => onNewJobForClient(c['Client ID'])}>
                      + Job
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => onEditClient(c)}>
                      Edit
                    </button>
                  </div>
                </div>

                {clientJobs.length > 0 ? (
                  <div className="history-box">
                    <div style={{ padding: '10px 16px 6px', fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--ink-muted)' }}>
                      Job History ({clientJobs.length})
                    </div>
                    {clientJobs.slice(0, 4).map((j) => (
                      <div key={j['Job ID']} className="history-row" onClick={() => onOpenJob(j['Job ID'])}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 13.5, fontWeight: 600 }}>{j['Job ID']} · {j['Job Title']}</div>
                          <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                            {j['Service Type'] || 'Service'}
                            {j['Due Date'] ? ` · Due ${formatDateShort(j['Due Date'])}` : ''}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                          <span className="num" style={{ fontSize: 13, fontWeight: 700 }}>
                            {Number(j['Quoted Amount']) > 0 ? formatMoney(j['Quoted Amount'], j.Currency) : 'TBD'}
                          </span>
                          <span className={`pill ${stagePillClass(j.Stage)}`}>{j.Stage}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ marginTop: 12, fontSize: 13, color: 'var(--ink-muted)' }}>
                    No jobs yet — click <strong>+ Job</strong> to start working with {displayName}.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
