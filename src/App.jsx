import React, { useState, useEffect, useCallback } from 'react';
import HeaderNav from './components/HeaderNav';
import HomeView from './components/HomeView';
import JobsView from './components/JobsView';
import TasksView from './components/TasksView';
import ClientsView from './components/ClientsView';
import FinanceView from './components/FinanceView';
import SettingsView from './components/SettingsView';
import { JobDrawer, ClientDrawer, PaymentDrawer } from './components/Drawers';
import {
  JobFormModal,
  ClientFormModal,
  PaymentFormModal,
  RecordPaymentModal,
  TaskFormModal,
  ExpenseFormModal,
  SetupSheetModal,
  QuickSearchModal,
  ConfirmDialog
} from './components/Modals';
import {
  callServer,
  isGasEnvironment,
  todayIso,
  addDaysIso,
  formatDateShort,
  formatMoney
} from './data/mockAndGasBridge';

export default function App() {
  const [view, setView] = useState('home');
  const [loadStatus, setLoadStatus] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [health, setHealth] = useState(null);
  const [data, setData] = useState({
    clients: [],
    jobs: [],
    payments: [],
    tasks: [],
    expenses: [],
    settings: [],
    settingsMap: {},
    homeMetrics: {}
  });

  // Lock screen state
  const [locked, setLocked] = useState(false);
  const [lockMeta, setLockMeta] = useState({ organizationName: 'operateSmartly' });
  const [sessionPin, setSessionPin] = useState(() => (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('studio_ops_pin') : '') || '');
  const [pinAttempt, setPinAttempt] = useState('');
  const [pinError, setPinError] = useState('');

  // Theme
  const [theme, setTheme] = useState(() => (typeof localStorage !== 'undefined' ? localStorage.getItem('studio_ops_theme') : '') || 'system');

  // View filters
  const [jobsLayout, setJobsLayout] = useState('grouped');
  const [jobStageFilter, setJobStageFilter] = useState('All');
  const [jobDueFilter, setJobDueFilter] = useState('All');
  const [jobSearch, setJobSearch] = useState('');

  const [clientFilter, setClientFilter] = useState('All');
  const [clientSearch, setClientSearch] = useState('');

  const [paymentFilter, setPaymentFilter] = useState('All');
  const [paymentSearch, setPaymentSearch] = useState('');

  const [taskFilter, setTaskFilter] = useState('Open');
  const [taskSearch, setTaskSearch] = useState('');

  // Active overlays
  const [drawer, setDrawer] = useState(null); // { type: 'job' | 'client' | 'payment', id }
  const [modal, setModal] = useState(null); // { type: 'job' | 'client' | 'payment' | 'recordPayment' | 'setup', data }
  const [draftJobForClient, setDraftJobForClient] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [confirmBox, setConfirmBox] = useState(null);
  const [toastMsg, setToastMsg] = useState(null); // { text, isError }

  const showToast = useCallback((text, isError = false) => {
    setToastMsg({ text, isError });
    setTimeout(() => {
      setToastMsg((cur) => (cur && cur.text === text ? null : cur));
    }, 3000);
  }, []);

  const applyTheme = useCallback((mode) => {
    const next = mode || 'system';
    setTheme(next);
    localStorage.setItem('studio_ops_theme', next);
    document.documentElement.setAttribute('data-theme', next);
  }, []);

  const cycleTheme = () => {
    const order = ['system', 'light', 'dark'];
    applyTheme(order[(order.indexOf(theme) + 1) % order.length]);
  };

  const handleBootstrap = useCallback(
    (res) => {
      setHealth(res.health || null);
      if (res.locked) {
        setLocked(true);
        setLockMeta(res.publicMeta || { organizationName: 'operateSmartly' });
        setLoadStatus('ready');
        return;
      }
      setLocked(false);
      setData(res.data || { clients: [], jobs: [], payments: [], tasks: [], expenses: [], settings: [], settingsMap: {}, homeMetrics: {} });
      setLoadStatus('ready');
      setLoadError('');

      if (!localStorage.getItem('studio_ops_theme') && res.data?.settingsMap?.['Theme Mode']) {
        applyTheme(res.data.settingsMap['Theme Mode']);
      }
      const orgName = res.data?.settingsMap?.['Organization Name'] || 'operateSmartly';
      document.title = orgName === 'operateSmartly' ? 'operateSmartly' : `${orgName} · operateSmartly`;

      if (res.health?.needsInit && !sessionStorage.getItem('operateSmartly_prompted_setup')) {
        sessionStorage.setItem('operateSmartly_prompted_setup', '1');
        setModal({ type: 'setup' });
      }
    },
    [applyTheme]
  );

  const loadWorkspace = useCallback(
    async (withSkeleton = false) => {
      if (withSkeleton) {
        setLoadStatus('loading');
        setLoadError('');
      }
      try {
        const res = await callServer('getBootstrapData', sessionPin);
        handleBootstrap(res);
      } catch (err) {
        setLoadStatus('error');
        setLoadError(err?.message || 'Unable to load Google Sheet.');
      }
    },
    [sessionPin, handleBootstrap]
  );

  useEffect(() => {
    applyTheme(theme);
    loadWorkspace(true);
  }, [applyTheme, loadWorkspace]);

  // Keyboard shortcuts: Cmd/Ctrl+K for search, Esc to close topmost overlay
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && String(e.key || '').toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }
      if (e.key === 'Escape') {
        if (confirmBox) setConfirmBox(null);
        else if (modal) {
          setDraftJobForClient(null);
          setModal(null);
        } else if (searchOpen) setSearchOpen(false);
        else if (drawer) setDrawer(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmBox, modal, searchOpen, drawer]);

  const navigate = (nextView) => {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleUnlockPin = async (e) => {
    e.preventDefault();
    try {
      const res = await callServer('verifyPinAndLoad', pinAttempt);
      if (!res.ok) {
        setPinError(res.error || 'Invalid passcode');
        return;
      }
      setSessionPin(pinAttempt);
      sessionStorage.setItem('studio_ops_pin', pinAttempt);
      setPinError('');
      handleBootstrap(res);
    } catch (err) {
      setPinError(err?.message || 'Unlock failed');
    }
  };

  // CRUD handlers
  const handleSaveJob = async (payload) => {
    try {
      const res = await callServer('saveJob', payload);
      setModal(null);
      showToast('Job saved');
      await loadWorkspace(false);
      if (res?.job) setDrawer({ type: 'job', id: res.job['Job ID'] });
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleMoveStage = async (jobId, stage) => {
    try {
      await callServer('updateJobStage', jobId, stage);
      showToast(`Moved to ${stage}`);
      await loadWorkspace(false);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleToggleRework = async (jobId, val) => {
    try {
      await callServer('toggleJobRework', jobId, val);
      showToast(val === 'Yes' ? 'Flagged for rework' : 'Rework cleared');
      await loadWorkspace(false);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleUpdateJobNotes = async (jb, nextNotes) => {
    try {
      await callServer('saveJob', { ...jb, Notes: nextNotes });
      await loadWorkspace(false);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleCreate5050Split = async (jb) => {
    const total = Number(jb['Quoted Amount'] || 0);
    if (total <= 0) return;
    const half1 = Math.round((total * 0.5) * 100) / 100;
    const half2 = Math.round((total - half1) * 100) / 100;
    try {
      await callServer('savePayment', {
        'Job ID': jb['Job ID'],
        'Client ID': jb['Client ID'],
        'Milestone / Description': '50% Kickoff Advance',
        Currency: jb.Currency || 'INR',
        'Amount Due': half1,
        'Amount Paid': 0,
        Status: 'Pending',
        'Payment Method': 'UPI',
        'Due Date': todayIso(),
        Notes: 'Auto-created advance invoice.'
      });
      await callServer('savePayment', {
        'Job ID': jb['Job ID'],
        'Client ID': jb['Client ID'],
        'Milestone / Description': '50% Final Settlement',
        Currency: jb.Currency || 'INR',
        'Amount Due': half2,
        'Amount Paid': 0,
        Status: 'Pending',
        'Payment Method': 'Bank Transfer',
        'Due Date': jb['Due Date'] || addDaysIso(14),
        Notes: 'Final delivery balance.'
      });
      showToast('Created 50/50 payment milestones');
      await loadWorkspace(false);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleSaveTask = async (payload) => {
    try {
      await callServer('saveTask', payload);
      setModal(null);
      showToast('Task saved');
      await loadWorkspace(false);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleToggleTask = async (taskId, nextStatus) => {
    try {
      await callServer('toggleTaskStatus', taskId, nextStatus);
      await loadWorkspace(false);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const requestDeleteTask = (tsk) => {
    setConfirmBox({
      title: 'Delete task?',
      message: `Remove "${tsk.Title}" permanently?`,
      confirmLabel: 'Delete Task',
      onConfirm: async () => {
        setConfirmBox(null);
        try {
          await callServer('deleteTask', tsk['Task ID']);
          showToast('Task deleted');
          await loadWorkspace(false);
        } catch (err) {
          showToast(err.message, true);
        }
      }
    });
  };

  const handleSaveExpense = async (payload) => {
    try {
      await callServer('saveExpense', payload);
      setModal(null);
      showToast('Expense logged');
      await loadWorkspace(false);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const requestDeleteExpense = (ex) => {
    setConfirmBox({
      title: 'Delete expense?',
      message: `Remove "${ex.Description}" from expenses?`,
      confirmLabel: 'Delete Expense',
      onConfirm: async () => {
        setConfirmBox(null);
        try {
          await callServer('deleteExpense', ex['Expense ID']);
          showToast('Expense deleted');
          await loadWorkspace(false);
        } catch (err) {
          showToast(err.message, true);
        }
      }
    });
  };

  const handleRestoreBackup = (parsed) => {
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.clients)) {
      showToast('Invalid operateSmartly backup JSON file', true);
      return;
    }
    setConfirmBox({
      title: 'Restore backup snapshot?',
      message: `Replace current local records with ${parsed.clients.length} client(s), ${(parsed.jobs || []).length} job(s), and ${(parsed.payments || []).length} payment(s)?`,
      confirmLabel: 'Restore Backup',
      onConfirm: async () => {
        setConfirmBox(null);
        try {
          if (isGasEnvironment()) {
            await callServer('initializeAppSheet', { clearAllData: true, seedDemo: false, pin: sessionPin });
            for (const cl of parsed.clients || []) await callServer('saveClient', cl);
            for (const jb of parsed.jobs || []) await callServer('saveJob', jb);
            for (const pay of parsed.payments || []) await callServer('savePayment', pay);
            for (const tsk of parsed.tasks || []) await callServer('saveTask', tsk);
            for (const ex of parsed.expenses || []) await callServer('saveExpense', ex);
            if (parsed.settingsMap) await callServer('updateSettings', parsed.settingsMap);
          } else {
            await callServer('restoreBackupLocal', parsed);
          }
          showToast('Backup restored');
          await loadWorkspace(false);
        } catch (err) {
          showToast(err.message || 'Restore failed', true);
        }
      }
    });
  };

  const requestDeleteJob = (jb) => {
    setConfirmBox({
      title: `Delete ${jb['Job ID']}?`,
      message: `Permanently delete "${jb['Job Title']}"? This cannot be undone.`,
      confirmLabel: 'Delete Job',
      onConfirm: async () => {
        setConfirmBox(null);
        try {
          await callServer('deleteJob', jb['Job ID']);
          setDrawer(null);
          showToast('Job deleted');
          await loadWorkspace(false);
        } catch (err) {
          showToast(err.message, true);
        }
      }
    });
  };

  const handleSaveClient = async (payload) => {
    try {
      const res = await callServer('saveClient', payload);
      setModal(null);
      showToast('Client saved');
      await loadWorkspace(false);
      if (draftJobForClient && res?.client) {
        const restored = { ...draftJobForClient, 'Client ID': res.client['Client ID'] };
        setDraftJobForClient(null);
        setModal({ type: 'job', data: restored });
      } else if (res?.client) {
        setDrawer({ type: 'client', id: res.client['Client ID'] });
      }
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const requestDeleteClient = (cl) => {
    setConfirmBox({
      title: `Delete ${cl['Client ID']}?`,
      message: `Permanently remove "${cl['Company / Brand'] || cl['Client Name']}"?`,
      confirmLabel: 'Delete Client',
      onConfirm: async () => {
        setConfirmBox(null);
        try {
          await callServer('deleteClient', cl['Client ID']);
          setDrawer(null);
          showToast('Client deleted');
          await loadWorkspace(false);
        } catch (err) {
          showToast(err.message, true);
        }
      }
    });
  };

  const handleSavePayment = async (payload) => {
    try {
      const res = await callServer('savePayment', payload);
      setModal(null);
      showToast('Payment saved');
      await loadWorkspace(false);
      if (res?.payment) setDrawer({ type: 'payment', id: res.payment['Payment ID'] });
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleRecordPaymentConfirm = async (payload) => {
    try {
      const res = await callServer('recordPayment', payload);
      setModal(null);
      showToast('Payment recorded');
      await loadWorkspace(false);
      if (res?.payment) setDrawer({ type: 'payment', id: res.payment['Payment ID'] });
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const requestDeletePayment = (pay) => {
    setConfirmBox({
      title: `Delete ${pay['Payment ID']}?`,
      message: `Remove payment record ${pay['Payment ID']} permanently?`,
      confirmLabel: 'Delete Payment',
      onConfirm: async () => {
        setConfirmBox(null);
        try {
          await callServer('deletePayment', pay['Payment ID']);
          setDrawer(null);
          showToast('Payment deleted');
          await loadWorkspace(false);
        } catch (err) {
          showToast(err.message, true);
        }
      }
    });
  };

  const handleCopySummary = async (pay) => {
    const cl = data.clients.find((c) => c['Client ID'] === pay['Client ID']);
    const bal = Math.max(0, Number(pay['Amount Due'] || 0) - Number(pay['Amount Paid'] || 0));
    const sm = data.settingsMap || {};
    const payNote = sm['Payment Details / UPI / Bank'] ? `\nPayment Details: ${sm['Payment Details / UPI / Bank']}` : '';
    const txt = `${sm['Organization Name'] || 'operateSmartly'} — Invoice ${pay['Payment ID']}\nClient: ${cl ? cl['Company / Brand'] || cl['Client Name'] : pay['Client ID']}\nItem: ${pay['Milestone / Description']}\nDue: ${formatMoney(pay['Amount Due'], pay.Currency)}\nBalance: ${formatMoney(bal, pay.Currency)}\nDue Date: ${formatDateShort(pay['Due Date'])}${payNote}`;
    try {
      await navigator.clipboard.writeText(txt);
      showToast('Invoice summary copied');
    } catch {
      showToast('Clipboard unavailable', true);
    }
  };

  const handleMarkJobPaid = async (jobId) => {
    try {
      await callServer('updateJobStage', jobId, 'Paid');
      showToast(`Marked ${jobId} as Paid`);
      await loadWorkspace(false);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleSaveSettings = async (updates) => {
    try {
      await callServer('updateSettings', updates);
      if (updates['App PIN'] !== '••••') {
        const nextPin = updates['App PIN'] || '';
        setSessionPin(nextPin);
        sessionStorage.setItem('studio_ops_pin', nextPin);
      }
      applyTheme(updates['Theme Mode'] || theme);
      showToast('Settings saved');
      await loadWorkspace(false);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleInitializeSheet = async (opts) => {
    try {
      const res = await callServer('initializeAppSheet', { ...opts, pin: sessionPin });
      setModal(null);
      showToast('Workspace initialized');
      handleBootstrap(res);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleLinkSheet = async (url) => {
    if (!String(url || '').trim()) return;
    try {
      const res = await callServer('linkSpreadsheet', url.trim());
      setHealth(res.health);
      showToast(`Connected to ${res.spreadsheetName}`);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleResetEmpty = () => {
    const sm = data.settingsMap || {};
    setConfirmBox({
      title: 'Start fresh with 0 clients?',
      message: 'Clears the sample clients, jobs, and payments while keeping your workspace settings intact.',
      confirmLabel: 'Clear Sample Data',
      onConfirm: async () => {
        setConfirmBox(null);
        await handleInitializeSheet({
          preset: 'personal',
          studioName: sm['Organization Name'] || 'operateSmartly',
          ownerName: sm['Team Members'] || 'Nishad',
          studioEmail: sm['Contact Email'] || 'nishad@operatesmartly.app',
          studioLocation: sm.Location || 'India',
          primaryCurrency: sm['Primary Currency'] || 'INR',
          seedDemo: false,
          clearAllData: true,
          overwriteSettings: true
        });
      }
    });
  };

  if (locked) {
    return (
      <div className="lock-screen">
        <div className="lock-card">
          <div className="brand-wordmark" style={{ fontSize: 22, marginBottom: 6 }}>
            {lockMeta.organizationName || 'operateSmartly'}
          </div>
          <p style={{ margin: '0 0 22px', color: 'var(--ink-secondary)', fontSize: 13.5 }}>
            Enter your passcode to unlock your workspace.
          </p>
          <form onSubmit={handleUnlockPin} className="form-stack">
            <input
              type="password"
              inputMode="numeric"
              className="input"
              style={{ textAlign: 'center', letterSpacing: '0.25em', fontSize: 18 }}
              placeholder="Passcode"
              value={pinAttempt}
              onChange={(e) => setPinAttempt(e.target.value)}
              required
              autoFocus
            />
            {pinError && <div className="err-text">{pinError}</div>}
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Unlock</button>
          </form>
        </div>
      </div>
    );
  }

  const activeJob = drawer?.type === 'job' ? data.jobs.find((j) => j['Job ID'] === drawer.id) : null;
  const activeClient = drawer?.type === 'client' ? data.clients.find((c) => c['Client ID'] === drawer.id) : null;
  const activePayment = drawer?.type === 'payment' ? data.payments.find((p) => p['Payment ID'] === drawer.id) : null;

  return (
    <>
      <HeaderNav
        view={view}
        onNavigate={navigate}
        workspaceName={data.settingsMap?.['Organization Name'] || 'operateSmartly'}
        openJobsCount={data.homeMetrics?.openJobs || 0}
        openTasksCount={data.homeMetrics?.openTasksCount || 0}
        duePaymentsCount={data.homeMetrics?.moneyDueCount || 0}
        theme={theme}
        onCycleTheme={cycleTheme}
        onOpenSearch={() => setSearchOpen(true)}
        onNewJob={() => setModal({ type: 'job', data: {} })}
      />

      <main className="main-container">
        {view === 'home' && (
          <HomeView
            status={loadStatus}
            error={loadError}
            data={data}
            health={health}
            onRetry={() => loadWorkspace(true)}
            onOpenSetup={() => setModal({ type: 'setup' })}
            onNewClient={() => setModal({ type: 'client', data: {} })}
            onNewJob={() => setModal({ type: 'job', data: {} })}
            onNewTask={() => setModal({ type: 'task', data: {} })}
            onJumpJobs={(stageFilter, dueFilter) => {
              setJobStageFilter(stageFilter || 'All');
              setJobDueFilter(dueFilter || 'All');
              navigate('jobs');
            }}
            onJumpTasks={() => navigate('tasks')}
            onJumpFinance={(payFilter) => {
              setPaymentFilter(payFilter || 'All');
              navigate('finance');
            }}
            onJumpSettings={() => navigate('settings')}
            onOpenJob={(id) => setDrawer({ type: 'job', id })}
            onOpenPayment={(id) => setDrawer({ type: 'payment', id })}
            onToggleTask={handleToggleTask}
          />
        )}

        {view === 'jobs' && (
          <JobsView
            jobs={data.jobs}
            settingsMap={data.settingsMap}
            layout={jobsLayout}
            onLayoutChange={setJobsLayout}
            filterStage={jobStageFilter}
            onFilterStage={setJobStageFilter}
            filterDue={jobDueFilter}
            onFilterDue={setJobDueFilter}
            search={jobSearch}
            onSearch={setJobSearch}
            onNewJob={(defaults) => setModal({ type: 'job', data: defaults || {} })}
            onOpenJob={(id) => setDrawer({ type: 'job', id })}
            onEditJob={(jb) => setModal({ type: 'job', data: jb })}
            onDeleteJob={requestDeleteJob}
            onMoveStage={handleMoveStage}
          />
        )}

        {view === 'tasks' && (
          <TasksView
            tasks={data.tasks || []}
            clients={data.clients}
            jobs={data.jobs}
            filterStatus={taskFilter}
            onFilterStatus={setTaskFilter}
            search={taskSearch}
            onSearch={setTaskSearch}
            onQuickCreateTask={handleSaveTask}
            onOpenTaskModal={(tsk) => setModal({ type: 'task', data: tsk || {} })}
            onToggleTask={handleToggleTask}
            onDeleteTask={requestDeleteTask}
            onOpenClient={(id) => setDrawer({ type: 'client', id })}
            onOpenJob={(id) => setDrawer({ type: 'job', id })}
          />
        )}

        {view === 'clients' && (
          <ClientsView
            clients={data.clients}
            jobs={data.jobs}
            payments={data.payments}
            settingsMap={data.settingsMap}
            filterStatus={clientFilter}
            onFilterStatus={setClientFilter}
            search={clientSearch}
            onSearch={setClientSearch}
            onNewClient={() => setModal({ type: 'client', data: {} })}
            onOpenClient={(id) => setDrawer({ type: 'client', id })}
            onEditClient={(cl) => setModal({ type: 'client', data: cl })}
            onNewJobForClient={(clientId) => setModal({ type: 'job', data: { 'Client ID': clientId } })}
            onOpenJob={(id) => setDrawer({ type: 'job', id })}
          />
        )}

        {(view === 'finance' || view === 'payments') && (
          <FinanceView
            payments={data.payments}
            expenses={data.expenses || []}
            clients={data.clients}
            jobs={data.jobs}
            settingsMap={data.settingsMap}
            filterStatus={paymentFilter}
            onFilterStatus={setPaymentFilter}
            search={paymentSearch}
            onSearch={setPaymentSearch}
            onNewPayment={(defaults) => setModal({ type: 'payment', data: defaults || {} })}
            onOpenPayment={(id) => setDrawer({ type: 'payment', id })}
            onRecordPayment={(pay) => setModal({ type: 'recordPayment', data: pay })}
            onNewExpense={(defaults) => setModal({ type: 'expense', data: defaults || {} })}
            onDeleteExpense={requestDeleteExpense}
          />
        )}

        {view === 'settings' && (
          <SettingsView
            settingsMap={data.settingsMap}
            data={data}
            health={health}
            onSaveSettings={handleSaveSettings}
            onOpenSetup={() => setModal({ type: 'setup' })}
            onResetEmpty={handleResetEmpty}
            onRestoreBackup={handleRestoreBackup}
            onLoadSample={() =>
              handleInitializeSheet({
                preset: 'personal',
                studioName: data.settingsMap?.['Organization Name'] || 'operateSmartly',
                ownerName: data.settingsMap?.['Team Members'] || 'Nishad',
                primaryCurrency: data.settingsMap?.['Primary Currency'] || 'INR',
                seedDemo: true,
                overwriteSettings: true
              })
            }
          />
        )}
      </main>

      {activeJob && (
        <JobDrawer
          job={activeJob}
          client={data.clients.find((c) => c['Client ID'] === activeJob['Client ID'])}
          payments={data.payments.filter((p) => p['Job ID'] === activeJob['Job ID'])}
          tasks={(data.tasks || []).filter((t) => t['Job ID'] === activeJob['Job ID'])}
          onClose={() => setDrawer(null)}
          onMoveStage={handleMoveStage}
          onToggleRework={handleToggleRework}
          onUpdateJobNotes={handleUpdateJobNotes}
          onCreate5050Split={handleCreate5050Split}
          onToggleTask={handleToggleTask}
          onNewTaskForJob={(jb) => setModal({ type: 'task', data: { 'Job ID': jb['Job ID'], 'Client ID': jb['Client ID'] } })}
          onEdit={(jb) => setModal({ type: 'job', data: jb })}
          onDelete={requestDeleteJob}
          onOpenClient={(id) => setDrawer({ type: 'client', id })}
          onNewPaymentForJob={(jb) =>
            setModal({
              type: 'payment',
              data: {
                'Job ID': jb['Job ID'],
                'Client ID': jb['Client ID'],
                Currency: jb.Currency,
                'Amount Due': Number(jb['Quoted Amount']) > 0 ? Math.round(Number(jb['Quoted Amount']) * 0.5) : ''
              }
            })
          }
          onOpenPayment={(id) => setDrawer({ type: 'payment', id })}
        />
      )}

      {activeClient && (
        <ClientDrawer
          client={activeClient}
          jobs={data.jobs
            .filter((j) => j['Client ID'] === activeClient['Client ID'])
            .slice()
            .sort((a, b) => String(b['Job ID'] || '').localeCompare(String(a['Job ID'] || '')))}
          payments={data.payments.filter((p) => p['Client ID'] === activeClient['Client ID'])}
          settingsMap={data.settingsMap}
          onClose={() => setDrawer(null)}
          onNewJob={(clientId) => setModal({ type: 'job', data: { 'Client ID': clientId } })}
          onOpenJob={(id) => setDrawer({ type: 'job', id })}
          onOpenPayment={(id) => setDrawer({ type: 'payment', id })}
          onEdit={(cl) => setModal({ type: 'client', data: cl })}
          onDelete={requestDeleteClient}
        />
      )}

      {activePayment && (
        <PaymentDrawer
          payment={activePayment}
          client={data.clients.find((c) => c['Client ID'] === activePayment['Client ID'])}
          job={data.jobs.find((j) => j['Job ID'] === activePayment['Job ID'])}
          settingsMap={data.settingsMap}
          onClose={() => setDrawer(null)}
          onRecordPayment={(pay) => setModal({ type: 'recordPayment', data: pay })}
          onCopySummary={handleCopySummary}
          onMarkJobPaid={handleMarkJobPaid}
          onEdit={(pay) => setModal({ type: 'payment', data: pay })}
          onDelete={requestDeletePayment}
        />
      )}

      {modal?.type === 'job' && (
        <JobFormModal
          initial={modal.data || {}}
          clients={data.clients}
          settingsMap={data.settingsMap}
          onClose={() => {
            setDraftJobForClient(null);
            setModal(null);
          }}
          onSave={handleSaveJob}
          onQuickAddClient={(draft) => {
            setDraftJobForClient(draft);
            setModal({ type: 'client', data: {} });
          }}
        />
      )}

      {modal?.type === 'client' && (
        <ClientFormModal
          initial={modal.data || {}}
          onClose={() => {
            setDraftJobForClient(null);
            setModal(null);
          }}
          onSave={handleSaveClient}
        />
      )}

      {modal?.type === 'payment' && (
        <PaymentFormModal
          initial={modal.data || {}}
          clients={data.clients}
          jobs={data.jobs}
          settingsMap={data.settingsMap}
          onClose={() => setModal(null)}
          onSave={handleSavePayment}
        />
      )}

      {modal?.type === 'recordPayment' && (
        <RecordPaymentModal
          payment={modal.data}
          onClose={() => setModal(null)}
          onConfirm={handleRecordPaymentConfirm}
        />
      )}

      {modal?.type === 'task' && (
        <TaskFormModal
          initial={modal.data || {}}
          clients={data.clients}
          jobs={data.jobs}
          onClose={() => setModal(null)}
          onSave={handleSaveTask}
        />
      )}

      {modal?.type === 'expense' && (
        <ExpenseFormModal
          initial={modal.data || {}}
          settingsMap={data.settingsMap}
          onClose={() => setModal(null)}
          onSave={handleSaveExpense}
        />
      )}

      {modal?.type === 'setup' && (
        <SetupSheetModal
          health={health}
          isGas={isGasEnvironment()}
          onLinkSheet={handleLinkSheet}
          onInitialize={handleInitializeSheet}
          onClose={() => setModal(null)}
        />
      )}

      {searchOpen && (
        <QuickSearchModal
          jobs={data.jobs}
          tasks={data.tasks || []}
          clients={data.clients}
          payments={data.payments}
          expenses={data.expenses || []}
          onClose={() => setSearchOpen(false)}
          onSelectJob={(id) => setDrawer({ type: 'job', id })}
          onSelectTask={() => navigate('tasks')}
          onSelectClient={(id) => setDrawer({ type: 'client', id })}
          onSelectPayment={(id) => setDrawer({ type: 'payment', id })}
          onSelectExpense={() => navigate('finance')}
        />
      )}

      {confirmBox && (
        <ConfirmDialog
          title={confirmBox.title}
          message={confirmBox.message}
          confirmLabel={confirmBox.confirmLabel}
          onCancel={() => setConfirmBox(null)}
          onConfirm={confirmBox.onConfirm}
        />
      )}

      {toastMsg && (
        <div className={`toast-pill ${toastMsg.isError ? 'error' : ''}`} role="status">
          {toastMsg.text}
        </div>
      )}
    </>
  );
}
