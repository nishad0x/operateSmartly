import React, { useState } from 'react';
import { Check, Search, Plus, Pencil, Trash2, Calendar } from 'lucide-react';
import { formatDateShort, todayIso } from '../data/mockAndGasBridge';

export default function TasksView({
  tasks,
  clients,
  jobs,
  filterStatus,
  onFilterStatus,
  search,
  onSearch,
  onQuickCreateTask,
  onOpenTaskModal,
  onToggleTask,
  onDeleteTask,
  onOpenClient,
  onOpenJob
}) {
  const [quickTitle, setQuickTitle] = useState('');
  const [quickDue, setQuickDue] = useState(todayIso());
  const [quickPriority, setQuickPriority] = useState('Normal');
  const [submitting, setSubmitting] = useState(false);

  const today = todayIso();
  const openCount = tasks.filter((t) => t.Status !== 'Done').length;
  const doneCount = tasks.length - openCount;

  const q = search.trim().toLowerCase();
  const pills = [
    { id: 'Open', label: `Open (${openCount})` },
    { id: 'Today', label: 'Today & Overdue' },
    { id: 'High', label: 'High Priority' },
    { id: 'Done', label: `Completed (${doneCount})` },
    { id: 'All', label: 'All' }
  ];

  const filtered = tasks
    .filter((t) => {
      const isDone = t.Status === 'Done';
      if (filterStatus === 'Open' && isDone) return false;
      if (filterStatus === 'Done' && !isDone) return false;
      if (filterStatus === 'High' && (isDone || t.Priority !== 'High')) return false;
      if (filterStatus === 'Today') {
        if (isDone) return false;
        if (!t['Due Date'] || t['Due Date'] > today) return false;
      }
      if (!q) return true;
      const cl = clients.find((c) => c['Client ID'] === t['Client ID']);
      const jb = jobs.find((j) => j['Job ID'] === t['Job ID']);
      return [t['Task ID'], t.Title, t.Notes, t.Priority, cl?.['Company / Brand'], cl?.['Client Name'], jb?.['Job Title']]
        .join(' ')
        .toLowerCase()
        .includes(q);
    })
    .sort((a, b) => {
      if (a.Status !== b.Status) return a.Status === 'Done' ? 1 : -1;
      if (a.Priority !== b.Priority) return a.Priority === 'High' ? -1 : 1;
      return String(a['Due Date'] || '9999').localeCompare(String(b['Due Date'] || '9999'));
    });

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    const title = quickTitle.trim();
    if (!title || submitting) return;
    setSubmitting(true);
    try {
      await onQuickCreateTask({
        Title: title,
        Status: 'To Do',
        Priority: quickPriority,
        'Due Date': quickDue
      });
      setQuickTitle('');
      setQuickPriority('Normal');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="hero-header">
        <div>
          <div className="hero-eyebrow">Daily Execution &amp; Follow-ups</div>
          <h1 className="hero-title">Tasks</h1>
        </div>
        <div className="hero-actions">
          <button type="button" className="btn btn-primary" onClick={() => onOpenTaskModal({})}>
            <Plus size={15} strokeWidth={2.4} />
            <span>New Task</span>
          </button>
        </div>
      </div>

      {/* Fast inline startup task capture */}
      <form className="bento-card" style={{ padding: 14, marginBottom: 20 }} onSubmit={handleQuickAdd}>
        <div className="toolbar-row" style={{ gap: 8 }}>
          <input
            className="input"
            style={{ flex: '1 1 260px', background: 'var(--bg-page)' }}
            placeholder="Quick add a task or client follow-up…"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
          />
          <input
            className="input"
            type="date"
            style={{ width: 150, background: 'var(--bg-page)' }}
            value={quickDue}
            onChange={(e) => setQuickDue(e.target.value)}
            aria-label="Due date"
          />
          <select
            className="select"
            style={{ width: 120, background: 'var(--bg-page)' }}
            value={quickPriority}
            onChange={(e) => setQuickPriority(e.target.value)}
            aria-label="Priority"
          >
            <option value="Normal">Normal</option>
            <option value="High">High</option>
          </select>
          <button type="submit" className="btn btn-primary" disabled={!quickTitle.trim() || submitting}>
            {submitting ? 'Adding…' : 'Add'}
          </button>
        </div>
      </form>

      <div className="toolbar">
        <div className="search-wrap">
          <Search size={16} className="search-icon" />
          <input
            className="search-input"
            type="search"
            placeholder="Search tasks, notes, linked clients or jobs…"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
          />
        </div>
        <div className="chip-scroll">
          {pills.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`filter-chip ${filterStatus === p.id ? 'active' : ''}`}
              onClick={() => onFilterStatus(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-box">
          <h3>{filterStatus === 'Done' ? 'No completed tasks yet' : 'Clear task list'}</h3>
          <p>Capture quick daily reminders or client deliverables above to keep momentum effortless.</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onOpenTaskModal({})}>
            + Add Task
          </button>
        </div>
      ) : (
        <div className="surface-list">
          {filtered.map((t) => {
            const isDone = t.Status === 'Done';
            const isOverdue = !isDone && t['Due Date'] && t['Due Date'] < today;
            const cl = clients.find((c) => c['Client ID'] === t['Client ID']);
            const jb = jobs.find((j) => j['Job ID'] === t['Job ID']);

            return (
              <div key={t['Task ID']} className={`task-row ${isDone ? 'done' : ''}`}>
                <button
                  type="button"
                  className={`task-check-btn ${isDone ? 'checked' : ''}`}
                  onClick={() => onToggleTask(t['Task ID'], isDone ? 'To Do' : 'Done')}
                  aria-label={isDone ? 'Mark task To Do' : 'Mark task Done'}
                >
                  {isDone && <Check size={13} strokeWidth={3} />}
                </button>

                <div className="list-main">
                  <div className="list-title">
                    <span className="task-title">{t.Title}</span>
                    {t.Priority === 'High' && !isDone && <span className="pill pill-red">High</span>}
                    {isOverdue && <span className="pill pill-amber">Overdue</span>}
                  </div>
                  <div className="list-sub" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                    {t['Due Date'] && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Calendar size={12} />
                        {formatDateShort(t['Due Date'])}
                      </span>
                    )}
                    {cl && (
                      <button
                        type="button"
                        className="pill pill-neutral"
                        style={{ border: 'none', cursor: 'pointer' }}
                        onClick={() => onOpenClient(cl['Client ID'])}
                      >
                        {cl['Company / Brand'] || cl['Client Name']}
                      </button>
                    )}
                    {jb && (
                      <button
                        type="button"
                        className="pill pill-accent"
                        style={{ border: 'none', cursor: 'pointer' }}
                        onClick={() => onOpenJob(jb['Job ID'])}
                      >
                        {jb['Job Title']}
                      </button>
                    )}
                    {t.Notes && <span>· {t.Notes}</span>}
                  </div>
                </div>

                <div className="list-right">
                  <button
                    type="button"
                    className="btn btn-subtle btn-icon"
                    title="Edit task"
                    aria-label="Edit task"
                    onClick={() => onOpenTaskModal(t)}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-subtle btn-icon"
                    title="Delete task"
                    aria-label="Delete task"
                    onClick={() => onDeleteTask(t)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
