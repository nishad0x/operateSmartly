import React from 'react';
import { ChevronRight, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import {
  JOB_STAGES,
  todayIso,
  formatDateShort,
  formatMoney,
  toPrimaryCurrency,
  tonePillClass
} from '../data/mockAndGasBridge';

const STAGE_COLORS = {
  Enquiry: '#8E8E93',
  Quoted: '#C26C00',
  Confirmed: '#5E5CE6',
  'In progress': '#1428A0',
  Delivered: '#1C69D4',
  Paid: '#107C41'
};

export default function HomeView({
  status,
  error,
  data,
  health,
  onRetry,
  onOpenSetup,
  onNewClient,
  onNewJob,
  onJumpJobs,
  onJumpPayments,
  onOpenJob,
  onOpenPayment
}) {
  const sm = data.settingsMap || {};
  const today = todayIso();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const operatorName = String(sm['Team Members'] || 'Nishad').split(',')[0].trim() || 'Nishad';
  const primaryCur = String(sm['Primary Currency'] || 'INR').toUpperCase();

  const header = (
    <div className="hero-header">
      <div>
        <div className="hero-eyebrow">
          {formatDateShort(today)}
          {sm.Location ? ` · ${sm.Location}` : ''}
        </div>
        <h1 className="hero-title">{greeting}, {operatorName}</h1>
      </div>
      <div className="hero-actions">
        <button type="button" className="btn btn-outline" onClick={onNewClient}>+ Client</button>
        <button type="button" className="btn btn-primary" onClick={onNewJob}>+ New Job</button>
      </div>
    </div>
  );

  if (status === 'loading') {
    return (
      <>
        {header}
        <div className="kpi-grid" aria-busy="true">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bento-card">
              <div className="skeleton" style={{ width: '44%', height: 12, marginBottom: 16 }} />
              <div className="skeleton" style={{ width: '38%', height: 32, marginBottom: 12 }} />
              <div className="skeleton" style={{ width: '68%', height: 11 }} />
            </div>
          ))}
        </div>
        <div className="section-head"><h2 className="section-title">Needs attention</h2></div>
        <div className="surface-list">
          {[1, 2].map((i) => (
            <div key={i} className="list-item">
              <div className="list-main">
                <div className="skeleton" style={{ width: '46%', height: 14, marginBottom: 8 }} />
                <div className="skeleton" style={{ width: '30%', height: 11 }} />
              </div>
            </div>
          ))}
        </div>
      </>
    );
  }

  if (status === 'error') {
    return (
      <>
        {header}
        <div className="empty-box" role="alert">
          <AlertCircle size={28} strokeWidth={1.75} style={{ color: 'var(--status-red-ink)' }} />
          <h3>Unable to load workspace</h3>
          <p>{error || 'Could not reach your Google Sheet.'}</p>
          <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={onRetry}>Try Again</button>
            <button type="button" className="btn btn-outline btn-sm" onClick={onOpenSetup}>Setup Sheet</button>
          </div>
        </div>
      </>
    );
  }

  const jobs = data.jobs || [];
  const payments = data.payments || [];
  const m = data.homeMetrics || {};
  const attention = m.attentionItems || [];

  const totalPipelineValue = jobs.reduce((sum, j) => sum + toPrimaryCurrency(j['Quoted Amount'], j.Currency, sm), 0);
  const stageStats = JOB_STAGES.map((st) => {
    const group = jobs.filter((j) => (j.Stage || 'Enquiry') === st);
    const val = group.reduce((s, j) => s + toPrimaryCurrency(j['Quoted Amount'], j.Currency, sm), 0);
    return { stage: st, count: group.length, value: val, color: STAGE_COLORS[st] || '#1428A0' };
  });
  const activeStageSegs = stageStats.filter((s) => s.count > 0);
  const denom = totalPipelineValue > 0 ? totalPipelineValue : jobs.length;

  return (
    <>
      {header}

      {health?.needsInit && (
        <div className="bento-card" style={{ marginBottom: 28, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15.5 }}>Set up your 4-tab Google Sheet</div>
            <div style={{ fontSize: 13.5, color: 'var(--ink-secondary)', marginTop: 2 }}>
              Create Clients, Jobs, Payments, and Settings tabs in one click.
            </div>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={onOpenSetup}>Initialize Sheet</button>
        </div>
      )}

      <div className="kpi-grid">
        <div
          className="bento-card clickable"
          onClick={() => onJumpJobs('Open', 'All')}
          title="Jobs in Enquiry, Quoted, Confirmed, or In progress"
        >
          <div className="kpi-label">
            <span>Open Jobs</span>
            <Info size={14} style={{ opacity: 0.45 }} />
          </div>
          <div className="kpi-value num">{Number(m.openJobs || 0)}</div>
          <div className="kpi-caption">Active pipeline</div>
        </div>

        <div
          className="bento-card clickable"
          onClick={() => onJumpJobs('Open', 'Overdue')}
          title="Open jobs past their Due Date"
        >
          <div className="kpi-label">
            <span>Overdue</span>
            <Info size={14} style={{ opacity: 0.45 }} />
          </div>
          <div className="kpi-value num" style={{ color: Number(m.overdueJobs) > 0 ? 'var(--status-red-ink)' : undefined }}>
            {Number(m.overdueJobs || 0)}
          </div>
          <div className="kpi-caption">Past due date</div>
        </div>

        <div
          className="bento-card clickable"
          onClick={() => onJumpPayments('Unpaid')}
          title="Unpaid balances across pending and overdue payments"
        >
          <div className="kpi-label">
            <span>Money Due</span>
            <Info size={14} style={{ opacity: 0.45 }} />
          </div>
          <div className="kpi-value num">{formatMoney(m.moneyDue || 0, primaryCur)}</div>
          <div className="kpi-caption num">
            {Number(m.moneyDueCount || 0)} unpaid milestone{Number(m.moneyDueCount) === 1 ? '' : 's'}
          </div>
        </div>

        <div
          className="bento-card clickable"
          onClick={() => onJumpJobs('Rework', 'All')}
          title="Percentage of started jobs flagged for rework"
        >
          <div className="kpi-label">
            <span>Rework Rate</span>
            <Info size={14} style={{ opacity: 0.45 }} />
          </div>
          <div className="kpi-value num">{Number(m.reworkRatePct || 0)}%</div>
          <div className="kpi-caption num">
            {Number(m.reworkCount || 0)} of {Number(m.startedJobsCount || 0)} started
          </div>
        </div>
      </div>

      {jobs.length > 0 && (
        <div className="pipeline-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span style={{ fontWeight: 700, fontSize: 14 }}>Pipeline Snapshot</span>
            <span className="num" style={{ fontSize: 13, color: 'var(--ink-secondary)', fontWeight: 600 }}>
              {formatMoney(totalPipelineValue, primaryCur)} total
            </span>
          </div>
          <div className="pipeline-track" role="group" aria-label="Jobs by stage">
            {activeStageSegs.map((seg) => {
              const basis = totalPipelineValue > 0 ? seg.value : seg.count;
              const pct = Math.max(5, Math.round((basis / (denom || 1)) * 100));
              return (
                <div
                  key={seg.stage}
                  className="pipeline-seg"
                  style={{ width: `${pct}%`, background: seg.color }}
                  title={`${seg.stage}: ${seg.count} · ${formatMoney(seg.value, primaryCur)}`}
                  onClick={() => onJumpJobs(seg.stage, 'All')}
                />
              );
            })}
          </div>
          <div className="pipeline-legend">
            {stageStats.map((seg) => (
              <button
                key={seg.stage}
                type="button"
                className="pipeline-pill"
                onClick={() => onJumpJobs(seg.stage, 'All')}
              >
                <span className="dot-swatch" style={{ background: seg.color }} />
                <span>{seg.stage}</span>
                <strong className="num" style={{ color: 'var(--ink-primary)' }}>{seg.count}</strong>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="section-head">
        <h2 className="section-title">Needs attention today</h2>
        {attention.length > 0 && <span className="pill pill-neutral num">{attention.length}</span>}
      </div>

      {jobs.length === 0 && payments.length === 0 ? (
        <div className="empty-box">
          <h3>Ready for your first client</h3>
          <p>Add a client and a job to track your startup pipeline, due dates, and incoming payments cleanly.</p>
          <div style={{ display: 'flex', gap: 10, marginTop: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={onNewClient}>+ Add First Client</button>
            <button type="button" className="btn btn-outline btn-sm" onClick={onNewJob}>+ New Job</button>
          </div>
        </div>
      ) : attention.length === 0 ? (
        <div className="empty-box">
          <CheckCircle2 size={28} strokeWidth={1.75} style={{ color: 'var(--status-green-ink)' }} />
          <h3>All caught up</h3>
          <p>No overdue deliveries, pending quote follow-ups, or due payments today.</p>
        </div>
      ) : (
        <div className="surface-list">
          {attention.map((item) => (
            <div
              key={`${item.kind}-${item.id}`}
              className="list-item clickable"
              onClick={() => (item.kind === 'payment' ? onOpenPayment(item.id) : onOpenJob(item.id))}
            >
              <div className="list-main">
                <div className="list-title">
                  <span>{item.title}</span>
                  <span className={`pill ${tonePillClass(item.tone)}`}>{item.badge}</span>
                </div>
                <div className="list-sub">{item.id} · {item.subtitle}</div>
              </div>
              <div className="list-right">
                <span className="num" style={{ fontSize: 13.5, fontWeight: 700 }}>
                  {item.kind === 'payment' ? formatMoney(item.amount, item.currency) : item.meta}
                </span>
                <ChevronRight size={16} style={{ color: 'var(--ink-muted)' }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
