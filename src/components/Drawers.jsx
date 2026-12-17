import React from 'react';
import { X, ExternalLink } from 'lucide-react';
import {
  JOB_STAGES,
  formatDateShort,
  formatMoney,
  toPrimaryCurrency,
  whatsappUrl,
  safeUrl,
  initials,
  getPaymentEffectiveStatus,
  stagePillClass,
  paymentPillClass
} from '../data/mockAndGasBridge';

export function JobDrawer({
  job,
  client,
  payments,
  onClose,
  onMoveStage,
  onToggleRework,
  onEdit,
  onDelete,
  onOpenClient,
  onNewPaymentForJob,
  onOpenPayment
}) {
  if (!job) return null;
  const wa = client ? whatsappUrl(client['Phone / WhatsApp']) : '';
  const isRework = String(job.Rework || 'No').toLowerCase() === 'yes';

  return (
    <div className="overlay drawer" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="panel" role="dialog" aria-modal="true">
        <div className="panel-head">
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)' }}>{job['Job ID']}</div>
            <h2 className="panel-title">{job['Job Title']}</h2>
          </div>
          <button type="button" className="btn btn-subtle btn-icon" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>

        <div className="panel-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="field-label">Stage</span>
            <span className={`pill ${stagePillClass(job.Stage)}`}>{job.Stage}</span>
          </div>

          <div className="stage-stepper">
            {JOB_STAGES.map((st) => (
              <button
                key={st}
                type="button"
                className={`stage-step ${job.Stage === st ? 'active' : ''}`}
                onClick={() => onMoveStage(job['Job ID'], st)}
              >
                {st}
              </button>
            ))}
          </div>

          {client && (
            <div className="bento-card" style={{ padding: 16, marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{client['Company / Brand'] || client['Client Name']}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>{client['Client Name']}</div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {wa && (
                    <a className="btn btn-outline btn-sm" href={wa} target="_blank" rel="noopener noreferrer">
                      WhatsApp
                    </a>
                  )}
                  {client.Email && (
                    <a className="btn btn-outline btn-sm" href={`mailto:${client.Email}`}>
                      Email
                    </a>
                  )}
                  <button type="button" className="btn btn-subtle btn-sm" onClick={() => onOpenClient(client['Client ID'])}>
                    Profile
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="meta-grid" style={{ marginBottom: 16 }}>
            <div className="meta-tile">
              <div className="meta-label">Quoted</div>
              <div className="meta-value num">
                {Number(job['Quoted Amount']) > 0 ? formatMoney(job['Quoted Amount'], job.Currency) : 'TBD'}
              </div>
            </div>
            <div className="meta-tile">
              <div className="meta-label">Service</div>
              <div className="meta-value">{job['Service Type'] || '—'}</div>
            </div>
            <div className="meta-tile">
              <div className="meta-label">Start Date</div>
              <div className="meta-value num">{formatDateShort(job['Start Date'])}</div>
            </div>
            <div className="meta-tile">
              <div className="meta-label">Due Date</div>
              <div className="meta-value num">{formatDateShort(job['Due Date'])}</div>
            </div>
          </div>

          <label className="check-row" style={{ marginBottom: 14 }}>
            <input
              type="checkbox"
              checked={isRework}
              onChange={(e) => onToggleRework(job['Job ID'], e.target.checked ? 'Yes' : 'No')}
            />
            <span>Flagged for Rework</span>
          </label>

          {safeUrl(job['Deliverable / Live Link']) && (
            <div style={{ marginBottom: 16 }}>
              <a
                className="btn btn-outline btn-sm"
                href={safeUrl(job['Deliverable / Live Link'])}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open Deliverable <ExternalLink size={13} />
              </a>
            </div>
          )}

          {job.Notes && (
            <div style={{ marginBottom: 18 }}>
              <div className="field-label" style={{ marginBottom: 6 }}>Notes</div>
              <div className="bento-card" style={{ padding: 14, fontSize: 13.5, whiteSpace: 'pre-wrap' }}>
                {job.Notes}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <strong style={{ fontSize: 14.5 }}>Payments ({payments.length})</strong>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onNewPaymentForJob(job)}>
              + Add Payment
            </button>
          </div>

          {payments.length > 0 ? (
            <div className="surface-list">
              {payments.map((p) => {
                const st = getPaymentEffectiveStatus(p);
                return (
                  <div key={p['Payment ID']} className="list-item clickable" style={{ padding: '12px 16px' }} onClick={() => onOpenPayment(p['Payment ID'])}>
                    <div className="list-main">
                      <div style={{ fontSize: 13.5, fontWeight: 600 }}>{p['Milestone / Description']}</div>
                      <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>{p['Payment ID']}</div>
                    </div>
                    <div className="list-right">
                      <span className="num" style={{ fontWeight: 700 }}>{formatMoney(p['Amount Due'], p.Currency)}</span>
                      <span className={`pill ${paymentPillClass(st)}`}>{st}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>No payment milestones added for this job yet.</div>
          )}
        </div>

        <div className="panel-foot" style={{ justifyContent: 'space-between' }}>
          <button type="button" className="btn btn-danger btn-sm" onClick={() => onDelete(job)}>Delete</button>
          <button type="button" className="btn btn-primary" onClick={() => onEdit(job)}>Edit Job</button>
        </div>
      </div>
    </div>
  );
}

export function ClientDrawer({
  client,
  jobs,
  payments,
  settingsMap,
  onClose,
  onNewJob,
  onOpenJob,
  onOpenPayment,
  onEdit,
  onDelete
}) {
  if (!client) return null;
  const display = client['Company / Brand'] || client['Client Name'];
  const wa = whatsappUrl(client['Phone / WhatsApp']);
  const primaryCur = String(settingsMap['Primary Currency'] || 'INR').toUpperCase();
  const activePays = payments.filter((p) => p.Status !== 'Cancelled');
  const billed = activePays.reduce((s, p) => s + toPrimaryCurrency(p['Amount Due'], p.Currency, settingsMap), 0);
  const paid = activePays.reduce((s, p) => s + toPrimaryCurrency(p['Amount Paid'], p.Currency, settingsMap), 0);

  return (
    <div className="overlay drawer" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="panel" role="dialog" aria-modal="true">
        <div className="panel-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="avatar">{initials(display)}</div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)' }}>
                {client['Client ID']} · {client.Status}
              </div>
              <h2 className="panel-title">{display}</h2>
            </div>
          </div>
          <button type="button" className="btn btn-subtle btn-icon" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>

        <div className="panel-body">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
            {wa && <a className="btn btn-outline btn-sm" href={wa} target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>}
            {client.Email && <a className="btn btn-outline btn-sm" href={`mailto:${client.Email}`}>Email ↗</a>}
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onNewJob(client['Client ID'])}>+ New Job</button>
          </div>

          <div className="meta-grid" style={{ marginBottom: 18 }}>
            <div className="meta-tile">
              <div className="meta-label">Contact</div>
              <div className="meta-value">{client['Client Name']}</div>
            </div>
            <div className="meta-tile">
              <div className="meta-label">Location</div>
              <div className="meta-value">{client['Location / Timezone'] || '—'}</div>
            </div>
            <div className="meta-tile">
              <div className="meta-label">Total Billed</div>
              <div className="meta-value num">{formatMoney(billed, primaryCur)}</div>
            </div>
            <div className="meta-tile">
              <div className="meta-label">Balance Due</div>
              <div className="meta-value num">{formatMoney(Math.max(0, billed - paid), primaryCur)}</div>
            </div>
          </div>

          {client.Notes && (
            <div style={{ marginBottom: 18 }}>
              <div className="field-label" style={{ marginBottom: 6 }}>Notes</div>
              <div className="bento-card" style={{ padding: 14, fontSize: 13.5, whiteSpace: 'pre-wrap' }}>{client.Notes}</div>
            </div>
          )}

          <div style={{ fontWeight: 700, fontSize: 14.5, marginBottom: 8 }}>Job History ({jobs.length})</div>
          {jobs.length > 0 ? (
            <div className="surface-list" style={{ marginBottom: 18 }}>
              {jobs.map((j) => (
                <div key={j['Job ID']} className="list-item clickable" style={{ padding: '12px 16px' }} onClick={() => onOpenJob(j['Job ID'])}>
                  <div className="list-main">
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>{j['Job Title']}</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                      {j['Job ID']} · {j['Service Type'] || 'Service'}
                    </div>
                  </div>
                  <div className="list-right">
                    <span className="num" style={{ fontWeight: 700 }}>
                      {Number(j['Quoted Amount']) > 0 ? formatMoney(j['Quoted Amount'], j.Currency) : 'TBD'}
                    </span>
                    <span className={`pill ${stagePillClass(j.Stage)}`}>{j.Stage}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginBottom: 18 }}>No jobs yet.</div>
          )}

          <div style={{ fontWeight: 700, fontSize: 14.5, marginBottom: 8 }}>Payments ({activePays.length})</div>
          {activePays.length > 0 ? (
            <div className="surface-list">
              {activePays.map((p) => {
                const st = getPaymentEffectiveStatus(p);
                return (
                  <div key={p['Payment ID']} className="list-item clickable" style={{ padding: '12px 16px' }} onClick={() => onOpenPayment(p['Payment ID'])}>
                    <div className="list-main">
                      <div style={{ fontSize: 13.5, fontWeight: 600 }}>{p['Milestone / Description']}</div>
                      <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>Due {formatDateShort(p['Due Date'])}</div>
                    </div>
                    <div className="list-right">
                      <span className="num" style={{ fontWeight: 700 }}>{formatMoney(p['Amount Due'], p.Currency)}</span>
                      <span className={`pill ${paymentPillClass(st)}`}>{st}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>No payments yet.</div>
          )}
        </div>

        <div className="panel-foot" style={{ justifyContent: 'space-between' }}>
          <button type="button" className="btn btn-danger btn-sm" onClick={() => onDelete(client)}>Delete</button>
          <button type="button" className="btn btn-primary" onClick={() => onEdit(client)}>Edit Client</button>
        </div>
      </div>
    </div>
  );
}

export function PaymentDrawer({
  payment,
  client,
  job,
  settingsMap,
  onClose,
  onRecordPayment,
  onCopySummary,
  onMarkJobPaid,
  onEdit,
  onDelete
}) {
  if (!payment) return null;
  const st = getPaymentEffectiveStatus(payment);
  const bal = Math.max(0, Number(payment['Amount Due'] || 0) - Number(payment['Amount Paid'] || 0));

  return (
    <div className="overlay drawer" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="panel" role="dialog" aria-modal="true">
        <div className="panel-head">
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)' }}>Payment Summary</div>
            <h2 className="panel-title">{payment['Payment ID']}</h2>
          </div>
          <button type="button" className="btn btn-subtle btn-icon" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>

        <div className="panel-body">
          <div className="bento-card" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 17, fontWeight: 700 }}>{settingsMap['Organization Name'] || 'operateSmartly'}</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>{settingsMap['Contact Email'] || ''}</div>
              </div>
              <span className={`pill ${paymentPillClass(st)}`}>{st}</span>
            </div>

            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 14, marginBottom: 14 }}>
              <div className="field-label">Billed To</div>
              <div style={{ fontWeight: 700, fontSize: 15, marginTop: 2 }}>
                {client ? (client['Company / Brand'] || client['Client Name']) : payment['Client ID']}
              </div>
              {job && <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 2 }}>Job: {job['Job Title']}</div>}
            </div>

            <div className="meta-grid" style={{ marginBottom: 14 }}>
              <div className="meta-tile" style={{ background: 'var(--bg-page)' }}>
                <div className="meta-label">Due Date</div>
                <div className="meta-value num">{formatDateShort(payment['Due Date'])}</div>
              </div>
              <div className="meta-tile" style={{ background: 'var(--bg-page)' }}>
                <div className="meta-label">Method</div>
                <div className="meta-value">{payment['Payment Method'] || '—'}</div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                <span>{payment['Milestone / Description']}</span>
                <strong className="num">{formatMoney(payment['Amount Due'], payment.Currency)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', color: 'var(--ink-secondary)' }}>
                <span>Paid</span>
                <span className="num">{formatMoney(payment['Amount Paid'], payment.Currency)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0 0', marginTop: 6, borderTop: '1px solid var(--border-subtle)', fontSize: 16, fontWeight: 700 }}>
                <span>Balance Due</span>
                <span className="num">{formatMoney(bal, payment.Currency)}</span>
              </div>
            </div>
          </div>

          <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
            {st !== 'Paid' && st !== 'Cancelled' && (
              <button type="button" className="btn btn-primary" onClick={() => onRecordPayment(payment)}>
                Record Payment
              </button>
            )}
            <button type="button" className="btn btn-outline" onClick={() => onCopySummary(payment)}>
              Copy Summary
            </button>
            <button type="button" className="btn btn-subtle" onClick={() => window.print()}>
              Print / PDF
            </button>
          </div>

          {st === 'Paid' && job && job.Stage === 'Delivered' && (
            <div className="bento-card no-print" style={{ marginTop: 16, padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 13.5, fontWeight: 600 }}>Payment settled — move {job['Job ID']} to Paid?</span>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onMarkJobPaid(job['Job ID'], payment['Payment ID'])}>
                Mark Job Paid
              </button>
            </div>
          )}
        </div>

        <div className="panel-foot" style={{ justifyContent: 'space-between' }}>
          <button type="button" className="btn btn-danger btn-sm" onClick={() => onDelete(payment)}>Delete</button>
          <button type="button" className="btn btn-primary" onClick={() => onEdit(payment)}>Edit Payment</button>
        </div>
      </div>
    </div>
  );
}
