import React from 'react';
import { Search } from 'lucide-react';
import {
  formatDateShort,
  formatMoney,
  toPrimaryCurrency,
  getPaymentEffectiveStatus,
  paymentPillClass
} from '../data/mockAndGasBridge';

export default function PaymentsView({
  payments,
  clients,
  jobs,
  settingsMap,
  filterStatus,
  onFilterStatus,
  search,
  onSearch,
  onNewPayment,
  onOpenPayment,
  onRecordPayment
}) {
  const primaryCur = String(settingsMap['Primary Currency'] || 'INR').toUpperCase();
  let paidTotal = 0;
  let paidCount = 0;
  let pendingTotal = 0;
  let pendingCount = 0;
  let overdueTotal = 0;
  let overdueCount = 0;

  payments.forEach((p) => {
    if (p.Status === 'Cancelled') return;
    const cur = String(p.Currency || primaryCur).toUpperCase();
    const amtPaid = Math.max(0, Number(p['Amount Paid'] || 0));
    const amtDue = Math.max(0, Number(p['Amount Due'] || 0));
    const bal = Math.max(0, amtDue - amtPaid);
    const st = getPaymentEffectiveStatus(p);

    if (amtPaid > 0) {
      paidTotal += toPrimaryCurrency(amtPaid, cur, settingsMap);
      paidCount += 1;
    }
    if (bal > 0) {
      if (st === 'Overdue') {
        overdueTotal += toPrimaryCurrency(bal, cur, settingsMap);
        overdueCount += 1;
      } else {
        pendingTotal += toPrimaryCurrency(bal, cur, settingsMap);
        pendingCount += 1;
      }
    }
  });

  const billedAll = paidTotal + pendingTotal + overdueTotal;
  const collectedPct = billedAll > 0 ? Math.round((paidTotal / billedAll) * 100) : 0;

  const q = search.trim().toLowerCase();
  const pills = ['All', 'Unpaid', 'Pending', 'Partial', 'Overdue', 'Paid', 'Cancelled'];
  const filtered = payments.filter((p) => {
    const st = getPaymentEffectiveStatus(p);
    const bal = Math.max(0, Number(p['Amount Due'] || 0) - Number(p['Amount Paid'] || 0));
    if (filterStatus === 'Unpaid') {
      if (st === 'Paid' || st === 'Cancelled' || bal <= 0) return false;
    } else if (filterStatus !== 'All' && st !== filterStatus) {
      return false;
    }
    if (!q) return true;
    const cl = clients.find((c) => c['Client ID'] === p['Client ID']);
    const jb = jobs.find((j) => j['Job ID'] === p['Job ID']);
    return [p['Payment ID'], p['Milestone / Description'], p['Payment Method'], cl?.['Client Name'], cl?.['Company / Brand'], jb?.['Job Title']]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  return (
    <>
      <div className="hero-header">
        <div>
          <div className="hero-eyebrow">Paid, Pending &amp; Overdue ({primaryCur})</div>
          <h1 className="hero-title">Payments</h1>
        </div>
        <div className="hero-actions">
          <button type="button" className="btn btn-primary" onClick={() => onNewPayment({})}>+ Add Payment</button>
        </div>
      </div>

      <div className="kpi-grid cols-3">
        <div className="bento-card clickable" onClick={() => onFilterStatus('Paid')}>
          <div className="kpi-label">Paid</div>
          <div className="kpi-value num" style={{ color: 'var(--status-green-ink)' }}>
            {formatMoney(paidTotal, primaryCur)}
          </div>
          <div className="kpi-caption num">{paidCount} received</div>
        </div>

        <div className="bento-card clickable" onClick={() => onFilterStatus('Pending')}>
          <div className="kpi-label">Pending</div>
          <div className="kpi-value num" style={{ color: 'var(--status-amber-ink)' }}>
            {formatMoney(pendingTotal, primaryCur)}
          </div>
          <div className="kpi-caption num">{pendingCount} upcoming</div>
        </div>

        <div className="bento-card clickable" onClick={() => onFilterStatus('Overdue')}>
          <div className="kpi-label">Overdue</div>
          <div className="kpi-value num" style={{ color: overdueTotal > 0 ? 'var(--status-red-ink)' : undefined }}>
            {formatMoney(overdueTotal, primaryCur)}
          </div>
          <div className="kpi-caption num">{overdueCount} past due</div>
        </div>
      </div>

      {billedAll > 0 && (
        <div className="progress-bar-wrap">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13.5 }}>
            <span style={{ fontWeight: 600 }}>Collection progress</span>
            <strong className="num">
              {collectedPct}% ({formatMoney(paidTotal, primaryCur)} of {formatMoney(billedAll, primaryCur)})
            </strong>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${collectedPct}%` }} />
          </div>
        </div>
      )}

      <div className="toolbar">
        <div className="search-wrap">
          <Search size={16} className="search-icon" />
          <input
            className="search-input"
            type="search"
            placeholder="Search payments, clients, or jobs…"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
          />
        </div>
        <div className="chip-scroll">
          {pills.map((st) => (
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
          <h3>No matching payments</h3>
          <p>Log advances, milestone bills, or final settlements linked to your client jobs.</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onNewPayment({})}>+ Add Payment</button>
        </div>
      ) : (
        <div className="surface-list">
          {filtered.map((p) => {
            const st = getPaymentEffectiveStatus(p);
            const cl = clients.find((c) => c['Client ID'] === p['Client ID']);
            const jb = jobs.find((j) => j['Job ID'] === p['Job ID']);
            const bal = Math.max(0, Number(p['Amount Due'] || 0) - Number(p['Amount Paid'] || 0));

            return (
              <div key={p['Payment ID']} className="list-item clickable" onClick={() => onOpenPayment(p['Payment ID'])}>
                <div className="list-main">
                  <div className="list-title">
                    <span>{p['Payment ID']} · {p['Milestone / Description']}</span>
                    <span className={`pill ${paymentPillClass(st)}`}>{st}</span>
                  </div>
                  <div className="list-sub">
                    {cl ? (cl['Company / Brand'] || cl['Client Name']) : p['Client ID']}
                    {jb ? ` · ${jb['Job Title']}` : ''}
                    {' · '}
                    {st === 'Paid' && p['Paid Date'] ? `Paid ${formatDateShort(p['Paid Date'])}` : `Due ${formatDateShort(p['Due Date'])}`}
                  </div>
                </div>
                <div className="list-right" onClick={(e) => e.stopPropagation()}>
                  <div style={{ textAlign: 'right' }}>
                    <div className="num" style={{ fontWeight: 700, fontSize: 14.5 }}>
                      {formatMoney(p['Amount Due'], p.Currency)}
                    </div>
                    <div className="num" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                      {st === 'Paid' ? 'Paid in full' : `Bal ${formatMoney(bal, p.Currency)}`}
                    </div>
                  </div>
                  {st !== 'Paid' && st !== 'Cancelled' && bal > 0 && (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => onRecordPayment(p)}>
                      Record
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
