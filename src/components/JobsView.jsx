import React, { useState } from 'react';
import { Search } from 'lucide-react';
import {
  JOB_STAGES,
  OPEN_STAGES,
  todayIso,
  addDaysIso,
  formatDateShort,
  formatMoney,
  toPrimaryCurrency,
  stagePillClass,
  parseJobChecklist
} from '../data/mockAndGasBridge';

function dueLabel(due, isOpen, today) {
  if (!due || !isOpen) return null;
  const d1 = new Date(`${today}T00:00:00`);
  const d2 = new Date(`${due}T00:00:00`);
  const diff = Math.round((d2.getTime() - d1.getTime()) / 86400000);
  if (diff < 0) return { text: `${Math.abs(diff)}d overdue`, cls: 'pill-red' };
  if (diff === 0) return { text: 'Due today', cls: 'pill-accent' };
  if (diff <= 7) return { text: `In ${diff}d`, cls: 'pill-neutral' };
  return null;
}

export default function JobsView({
  jobs,
  settingsMap,
  layout,
  onLayoutChange,
  filterStage,
  onFilterStage,
  filterDue,
  onFilterDue,
  search,
  onSearch,
  onNewJob,
  onOpenJob,
  onEditJob,
  onDeleteJob,
  onMoveStage
}) {
  const [dragJobId, setDragJobId] = useState(null);
  const [dragOverStage, setDragOverStage] = useState('');

  const today = todayIso();
  const weekAhead = addDaysIso(7);
  const q = search.trim().toLowerCase();
  const primaryCur = String(settingsMap['Primary Currency'] || 'INR').toUpperCase();

  const filtered = jobs.filter((j) => {
    const st = j.Stage || 'Enquiry';
    const isOpen = Boolean(OPEN_STAGES[st]);
    const due = String(j['Due Date'] || '').trim();
    const isOverdue = isOpen && due && due < today;
    const isRework = String(j.Rework || 'No').toLowerCase() === 'yes';

    if (filterStage === 'Open' && !isOpen) return false;
    if (filterStage === 'Rework' && !isRework) return false;
    if (JOB_STAGES.includes(filterStage) && st !== filterStage) return false;

    if (filterDue === 'Overdue' && !isOverdue) return false;
    if (filterDue === 'Today' && due !== today) return false;
    if (filterDue === 'Week' && (!due || due < today || due > weekAhead)) return false;

    if (!q) return true;
    return [j['Job ID'], j['Job Title'], j['Client Name'], j['Service Type'], j.Notes].join(' ').toLowerCase().includes(q);
  });

  const openValue = filtered
    .filter((j) => OPEN_STAGES[j.Stage])
    .reduce((s, j) => s + toPrimaryCurrency(j['Quoted Amount'], j.Currency, settingsMap), 0);

  const visibleStages = JOB_STAGES.filter((st) => {
    if (filterStage === 'Open') return Boolean(OPEN_STAGES[st]);
    if (JOB_STAGES.includes(filterStage)) return st === filterStage;
    return true;
  });

  const hasFilter = Boolean(q || filterStage !== 'All' || filterDue !== 'All');
  const stagePills = ['All', 'Open', 'Rework', ...JOB_STAGES];

  const renderCard = (j, compact = false) => {
    const isOpen = Boolean(OPEN_STAGES[j.Stage]);
    const dueTag = dueLabel(j['Due Date'], isOpen, today);
    const isRework = String(j.Rework || 'No').toLowerCase() === 'yes';
    const { items: checklistItems } = parseJobChecklist(j.Notes);
    const checklistDone = checklistItems.filter((x) => x.done).length;

    return (
      <div
        key={j['Job ID']}
        className={`bento-card clickable ${compact ? 'kanban-card' : ''}`}
        draggable={compact}
        onDragStart={(e) => {
          setDragJobId(j['Job ID']);
          try {
            e.dataTransfer.setData('text/plain', j['Job ID']);
            e.dataTransfer.effectAllowed = 'move';
          } catch {
            // ignore in synthetic environments
          }
        }}
        onDragEnd={() => {
          setDragJobId(null);
          setDragOverStage('');
        }}
        style={{ padding: compact ? 16 : 20, opacity: dragJobId === j['Job ID'] ? 0.55 : 1 }}
        onClick={() => onOpenJob(j['Job ID'])}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)' }}>
              {j['Job ID']} · {j['Client Name'] || 'Client'}
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4, letterSpacing: '-0.02em' }}>
              {j['Job Title']}
            </div>
          </div>
          <div className="num" style={{ fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap' }}>
            {Number(j['Quoted Amount']) > 0 ? formatMoney(j['Quoted Amount'], j.Currency) : 'TBD'}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
          {j['Service Type'] && <span className="pill pill-neutral">{j['Service Type']}</span>}
          {dueTag && <span className={`pill ${dueTag.cls} num`}>{dueTag.text}</span>}
          {isRework && <span className="pill pill-amber">Rework</span>}
          {checklistItems.length > 0 && (
            <span className="pill pill-neutral num">{checklistDone}/{checklistItems.length} steps</span>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
            marginTop: 14,
            paddingTop: 12,
            borderTop: '1px solid var(--border-subtle)',
            fontSize: 12.5,
            color: 'var(--ink-secondary)'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <span>{j['Due Date'] ? `Due ${formatDateShort(j['Due Date'])}` : 'No due date'}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <select
              className="stage-select"
              aria-label={`Stage for ${j['Job ID']}`}
              value={j.Stage || 'Enquiry'}
              onChange={(e) => onMoveStage(j['Job ID'], e.target.value)}
            >
              {JOB_STAGES.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
            <button type="button" className="btn btn-ghost btn-sm" style={{ padding: '0 10px' }} onClick={() => onEditJob(j)}>
              Edit
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ padding: '0 8px', color: 'var(--status-red-ink)' }}
              onClick={() => onDeleteJob(j)}
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="hero-header">
        <div>
          <div className="hero-eyebrow">
            6-Stage Pipeline · <span className="num">{formatMoney(openValue, primaryCur)}</span> open
          </div>
          <h1 className="hero-title">Jobs</h1>
        </div>
        <div className="hero-actions">
          <div className="segmented">
            <button type="button" className={`segmented-btn ${layout === 'grouped' ? 'active' : ''}`} onClick={() => onLayoutChange('grouped')}>
              List
            </button>
            <button type="button" className={`segmented-btn ${layout === 'board' ? 'active' : ''}`} onClick={() => onLayoutChange('board')}>
              Board
            </button>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => onNewJob({})}>+ New Job</button>
        </div>
      </div>

      <div className="toolbar">
        <div className="toolbar-row">
          <div className="search-wrap">
            <Search size={16} className="search-icon" />
            <input
              className="search-input"
              type="search"
              placeholder="Search jobs, clients, or notes…"
              value={search}
              onChange={(e) => onSearch(e.target.value)}
            />
          </div>
          <select
            className="select"
            style={{ width: 'auto', minWidth: 150, borderRadius: 9999 }}
            aria-label="Filter by due date"
            value={filterDue}
            onChange={(e) => onFilterDue(e.target.value)}
          >
            <option value="All">All Due Dates</option>
            <option value="Overdue">Overdue</option>
            <option value="Today">Due Today</option>
            <option value="Week">Next 7 Days</option>
          </select>
          {hasFilter && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                onSearch('');
                onFilterStage('All');
                onFilterDue('All');
              }}
            >
              Reset
            </button>
          )}
        </div>
        <div className="chip-scroll">
          {stagePills.map((st) => (
            <button
              key={st}
              type="button"
              className={`filter-chip ${filterStage === st ? 'active' : ''}`}
              onClick={() => onFilterStage(st)}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {jobs.length === 0 ? (
        <div className="empty-box">
          <h3>No jobs yet</h3>
          <p>Create your first client job and track it from Enquiry through Paid.</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onNewJob({})}>+ Add First Job</button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-box">
          <h3>No matching jobs</h3>
          <p>Try clearing search or changing the active stage filter.</p>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              onSearch('');
              onFilterStage('All');
              onFilterDue('All');
            }}
          >
            Clear Filters
          </button>
        </div>
      ) : layout === 'board' ? (
        <div className="board-scroll">
          {visibleStages.map((st) => {
            const group = filtered.filter((j) => (j.Stage || 'Enquiry') === st);
            return (
              <div
                key={st}
                className={`board-col kanban-col ${dragOverStage === st ? 'drag-over' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverStage !== st) setDragOverStage(st);
                }}
                onDragLeave={() => {
                  if (dragOverStage === st) setDragOverStage('');
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer?.getData('text/plain') || dragJobId;
                  setDragOverStage('');
                  setDragJobId(null);
                  if (id) onMoveStage(id, st);
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className={`pill ${stagePillClass(st)}`}>{st}</span>
                    <span className="num" style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink-secondary)' }}>
                      {group.length}
                    </span>
                  </div>
                  <button type="button" className="btn btn-ghost btn-sm" style={{ padding: '0 8px' }} onClick={() => onNewJob({ Stage: st })}>
                    +
                  </button>
                </div>
                {group.length > 0 ? group.map((j) => renderCard(j, true)) : (
                  <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', padding: '14px 6px', textAlign: 'center' }}>Empty</div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        visibleStages.map((st) => {
          const group = filtered.filter((j) => (j.Stage || 'Enquiry') === st);
          if (hasFilter && group.length === 0) return null;
          return (
            <section key={st} className="stage-section">
              <div className="stage-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className={`pill ${stagePillClass(st)}`}>{st}</span>
                  <span className="num" style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-secondary)' }}>
                    {group.length} job{group.length === 1 ? '' : 's'}
                  </span>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNewJob({ Stage: st })}>+ Add</button>
              </div>
              {group.length > 0 ? (
                <div className="cards-grid">{group.map((j) => renderCard(j, false))}</div>
              ) : (
                <div className="bento-card" style={{ padding: '14px 18px', fontSize: 13, color: 'var(--ink-muted)' }}>
                  No jobs in {st}
                </div>
              )}
            </section>
          );
        })
      )}
    </>
  );
}
