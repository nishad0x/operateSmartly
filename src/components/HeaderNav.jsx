import React from 'react';
import { Home, Briefcase, CheckSquare, Users, Wallet, Settings, Search, Sun, Moon, Monitor, Plus } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'jobs', label: 'Jobs', Icon: Briefcase },
  { id: 'tasks', label: 'Tasks', Icon: CheckSquare },
  { id: 'clients', label: 'Clients', Icon: Users },
  { id: 'finance', label: 'Finance', Icon: Wallet }
];

export default function HeaderNav({
  view,
  onNavigate,
  workspaceName,
  openJobsCount,
  openTasksCount,
  duePaymentsCount,
  theme,
  onCycleTheme,
  onOpenSearch,
  onNewJob
}) {
  const ThemeIcon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;

  return (
    <>
      <header className="top-header">
        <div className="top-header-inner">
          <button
            type="button"
            className="brand-lockup"
            onClick={() => onNavigate('home')}
            aria-label="operateSmartly Home"
          >
            <span className="brand-wordmark">{workspaceName || 'operateSmartly'}</span>
          </button>

          <nav className="top-nav" aria-label="Primary Navigation">
            {NAV_ITEMS.map(({ id, label }) => {
              const count = id === 'jobs' ? openJobsCount : id === 'tasks' ? openTasksCount : id === 'finance' ? duePaymentsCount : 0;
              return (
                <button
                  key={id}
                  type="button"
                  className={`top-nav-btn ${view === id ? 'active' : ''}`}
                  onClick={() => onNavigate(id)}
                >
                  <span>{label}</span>
                  {count > 0 && <span className="top-nav-count num">{count}</span>}
                </button>
              );
            })}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-subtle btn-icon"
              onClick={onOpenSearch}
              title="Search (⌘K / Ctrl+K)"
              aria-label="Search workspace"
            >
              <Search size={16} strokeWidth={2} />
            </button>
            <button
              type="button"
              className="btn btn-subtle btn-icon"
              onClick={onCycleTheme}
              title={`Theme: ${theme}`}
              aria-label={`Switch theme (current: ${theme})`}
            >
              <ThemeIcon size={16} strokeWidth={2} />
            </button>
            <button
              type="button"
              className={`btn btn-subtle btn-icon ${view === 'settings' ? 'active-utility' : ''}`}
              onClick={() => onNavigate('settings')}
              title="Workspace Settings"
              aria-label="Workspace Settings"
            >
              <Settings size={16} strokeWidth={2} />
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onNewJob}
            >
              <Plus size={15} strokeWidth={2.4} />
              <span>New Job</span>
            </button>
          </div>
        </div>
      </header>

      <nav className="mobile-tabbar" aria-label="Mobile Navigation">
        {NAV_ITEMS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            className={`mobile-tab-btn ${view === id ? 'active' : ''}`}
            onClick={() => onNavigate(id)}
          >
            <Icon size={20} strokeWidth={view === id ? 2.2 : 1.75} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
