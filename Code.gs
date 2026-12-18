/**
 * Operations Web App — Google Apps Script Backend
 * Aligned 1:1 with the 4-tab database created by Setup.gs:
 *   Clients | Jobs | Payments | Settings
 * Job stages: Enquiry, Quoted, Confirmed, In progress, Delivered, Paid
 */

const APP_SCHEMA = {
  Clients: [
    'Client ID',
    'Client Name',
    'Company / Brand',
    'Email',
    'Phone / WhatsApp',
    'Location / Timezone',
    'Status',
    'Source',
    'Notes',
    'Created Date'
  ],
  Jobs: [
    'Job ID',
    'Client ID',
    'Client Name',
    'Job Title',
    'Service Type',
    'Stage',
    'Assigned To',
    'Currency',
    'Quoted Amount',
    'Scope Approved',
    'Rework',
    'Start Date',
    'Due Date',
    'Deliverable / Live Link',
    'Notes',
    'Last Updated'
  ],
  Payments: [
    'Payment ID',
    'Job ID',
    'Client ID',
    'Milestone / Description',
    'Currency',
    'Amount Due',
    'Amount Paid',
    'Balance',
    'Status',
    'Payment Method',
    'Due Date',
    'Paid Date',
    'Notes'
  ],
  Tasks: [
    'Task ID',
    'Title',
    'Status',
    'Priority',
    'Due Date',
    'Client ID',
    'Job ID',
    'Notes',
    'Created Date'
  ],
  Expenses: [
    'Expense ID',
    'Description',
    'Category',
    'Currency',
    'Amount',
    'Date',
    'Recurring',
    'Payment Method',
    'Notes'
  ],
  Settings: [
    'Setting',
    'Value',
    'Description'
  ]
};

const APP_CORE_TABS = ['Clients', 'Jobs', 'Payments', 'Settings'];

const APP_JOB_STAGES = [
  'Enquiry',
  'Quoted',
  'Confirmed',
  'In progress',
  'Delivered',
  'Paid'
];

const APP_OPEN_STAGES = {
  Enquiry: true,
  Quoted: true,
  Confirmed: true,
  'In progress': true
};

const APP_STARTED_STAGES = {
  Confirmed: true,
  'In progress': true,
  Delivered: true,
  Paid: true
};

const APP_NUMBER_HEADERS = {
  'Quoted Amount': true,
  'Amount Due': true,
  'Amount Paid': true,
  Balance: true,
  Amount: true
};

const APP_TEXT_HEADERS = {
  'Client ID': true,
  'Job ID': true,
  'Payment ID': true,
  'Task ID': true,
  'Expense ID': true,
  'Phone / WhatsApp': true,
  'Created Date': true,
  'Start Date': true,
  'Due Date': true,
  Date: true,
  'Last Updated': true,
  'Paid Date': true,
  Setting: true,
  Value: true
};

/**
 * Web App entry point.
 */
function doGet() {
  var orgName = '';
  try {
    var ss = getAppSpreadsheet_(false);
    if (ss) {
      var settingsMap = readAppSettingsMap_(ss);
      if (settingsMap['Organization Name']) {
        orgName = settingsMap['Organization Name'];
      }
    }
  } catch (e) {
    // Fallback cleanly before setup
  }

  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle(orgName ? orgName + ' · operateSmartly' : 'operateSmartly')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Resolves the connected Google Sheet.
 */
function getAppSpreadsheet_(required) {
  if (required === undefined) required = true;
  var propId = '';
  try {
    propId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID') || '';
  } catch (e) {
    propId = '';
  }

  var ss = propId ? SpreadsheetApp.openById(propId) : SpreadsheetApp.getActiveSpreadsheet();
  if (!ss && required) {
    throw new Error(
      'No Google Sheet connected. Open your Sheet via Extensions > Apps Script, or connect a Sheet URL in Setup.'
    );
  }
  return ss;
}

/**
 * Binds an external Spreadsheet URL or ID for standalone Web App deployments.
 */
function linkSpreadsheet(sheetUrlOrId) {
  var str = String(sheetUrlOrId || '').trim();
  var match = str.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  var id = match && match[1] ? match[1] : (/^[a-zA-Z0-9-_]{20,}$/.test(str) ? str : '');
  if (!id) throw new Error('Please paste a valid Google Sheet URL or Spreadsheet ID.');

  var ss = SpreadsheetApp.openById(id);
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', ss.getId());
  return {
    ok: true,
    spreadsheetId: ss.getId(),
    spreadsheetName: ss.getName(),
    health: checkAppDatabaseHealth_(ss)
  };
}

/**
 * Checks whether Clients, Jobs, Payments, and Settings tabs exist with expected headers.
 */
function checkAppDatabaseHealth_(ss) {
  if (!ss) {
    return {
      connected: false,
      healthy: false,
      needsInit: true,
      spreadsheetName: '',
      spreadsheetUrl: '',
      missingTabs: Object.keys(APP_SCHEMA),
      columnIssues: {}
    };
  }

  var missingTabs = [];
  var columnIssues = {};
  var tabs = APP_CORE_TABS;

  for (var i = 0; i < tabs.length; i++) {
    var tab = tabs[i];
    var sheet = ss.getSheetByName(tab);
    if (!sheet) {
      missingTabs.push(tab);
      continue;
    }
    var lastCol = sheet.getLastColumn();
    var headers = lastCol > 0
      ? sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function(h) { return String(h).trim(); })
      : [];
    var missingCols = [];
    for (var c = 0; c < APP_SCHEMA[tab].length; c++) {
      if (headers.indexOf(APP_SCHEMA[tab][c]) === -1) {
        missingCols.push(APP_SCHEMA[tab][c]);
      }
    }
    if (missingCols.length > 0) {
      columnIssues[tab] = missingCols;
    }
  }

  var settingsSheet = ss.getSheetByName('Settings');
  var hasSettings = Boolean(settingsSheet && settingsSheet.getLastRow() > 1);
  var healthy = missingTabs.length === 0 && Object.keys(columnIssues).length === 0 && hasSettings;

  return {
    connected: true,
    healthy: healthy,
    needsInit: !healthy,
    spreadsheetName: ss.getName(),
    spreadsheetUrl: ss.getUrl(),
    missingTabs: missingTabs,
    columnIssues: columnIssues
  };
}

/**
 * Loads all 4 tabs and Home summary metrics in one call.
 */
function getBootstrapData(pinAttempt) {
  var ss = getAppSpreadsheet_(false);
  var health = checkAppDatabaseHealth_(ss);
  var activeEmail = '';
  try {
    activeEmail = Session.getActiveUser().getEmail() || '';
  } catch (e) {
    activeEmail = '';
  }

  if (!ss) {
    return {
      ok: true,
      locked: false,
      health: health,
      activeEmail: activeEmail,
      data: emptyAppDataset_()
    };
  }

  var settingsRows = health.missingTabs.indexOf('Settings') === -1 ? readAppSheetObjects_(ss, 'Settings') : [];
  var settingsMap = rowsToAppSettingsMap_(settingsRows);
  var configuredPin = String(settingsMap['App PIN'] || '').trim();

  if (configuredPin && String(pinAttempt || '').trim() !== configuredPin) {
    return {
      ok: true,
      locked: true,
      pinRequired: true,
      health: health,
      activeEmail: activeEmail,
      publicMeta: {
        organizationName: settingsMap['Organization Name'] || 'Operations',
        themeMode: settingsMap['Theme Mode'] || 'system'
      },
      data: emptyAppDataset_()
    };
  }

  var safeSettings = settingsRows.map(function(row) {
    if (row.Setting === 'App PIN') {
      return {
        Setting: row.Setting,
        Value: row.Value ? '••••' : '',
        Description: row.Description
      };
    }
    return row;
  });

  var clients = health.missingTabs.indexOf('Clients') === -1 ? readAppSheetObjects_(ss, 'Clients') : [];
  var jobs = health.missingTabs.indexOf('Jobs') === -1 ? readAppSheetObjects_(ss, 'Jobs') : [];
  var payments = health.missingTabs.indexOf('Payments') === -1 ? readAppSheetObjects_(ss, 'Payments') : [];
  var tasks = ss.getSheetByName('Tasks') ? readAppSheetObjects_(ss, 'Tasks') : [];
  var expenses = ss.getSheetByName('Expenses') ? readAppSheetObjects_(ss, 'Expenses') : [];

  var safeSettingsMap = Object.assign({}, settingsMap, {
    'App PIN': configuredPin ? '••••' : '',
    has_pin: Boolean(configuredPin)
  });

  var todayStr = formatAppDateOnly_(new Date());
  payments = payments.map(function(p) {
    var due = Number(p['Amount Due'] || 0);
    var paid = Number(p['Amount Paid'] || 0);
    var bal = Math.max(0, roundApp2_(due - paid));
    p.Balance = bal;
    var st = p.Status || 'Pending';
    p.is_overdue = st !== 'Paid' && st !== 'Cancelled' && bal > 0 && ((p['Due Date'] && p['Due Date'] < todayStr) || st === 'Overdue');
    return p;
  });

  return {
    ok: true,
    locked: false,
    pinEnabled: Boolean(configuredPin),
    health: health,
    activeEmail: activeEmail,
    data: {
      clients: clients,
      jobs: jobs,
      payments: payments,
      tasks: tasks,
      expenses: expenses,
      settings: safeSettings,
      settingsMap: safeSettingsMap,
      homeMetrics: computeHomeMetrics_(clients, jobs, payments, tasks, expenses, safeSettingsMap, todayStr)
    }
  };
}

function emptyAppDataset_() {
  return {
    clients: [],
    jobs: [],
    payments: [],
    tasks: [],
    expenses: [],
    settings: [],
    settingsMap: {
      'Organization Name': 'operateSmartly',
      'Tagline / Bio': 'AI, Web & Growth Operations Studio',
      'Contact Email': '',
      Phone: '',
      Website: '',
      Address: '',
      'Tax ID / GSTIN': '',
      'Payment Details / UPI / Bank': '',
      Location: '',
      'Primary Currency': 'INR',
      'USD to INR Rate': '85',
      'Tax Label': 'GST',
      'Default Tax %': '0',
      'Payment Terms (Days)': '7',
      'Monthly Revenue Goal': '100000',
      'Service Types': 'Website Building, AI Automations, Social Media Growth, Consulting',
      'Team Members': 'Nishad',
      'Theme Mode': 'system',
      has_pin: false
    },
    homeMetrics: {
      openJobs: 0,
      overdueJobs: 0,
      moneyDue: 0,
      moneyDueCount: 0,
      reworkRatePct: 0,
      reworkCount: 0,
      startedJobsCount: 0,
      paidTotal: 0,
      expensesTotal: 0,
      netCashflow: 0,
      openTasksCount: 0,
      collectionRatePct: 0,
      teamWorkload: [],
      attentionItems: []
    }
  };
}

/**
 * Plain-English Home Screen Metrics:
 * 1. Open jobs: Jobs whose Stage is Enquiry, Quoted, Confirmed, or In progress.
 * 2. Overdue jobs: Open jobs whose Due Date is before today.
 * 3. Money due: Unpaid balance (Amount Due - Amount Paid) across Pending, Partial, and Overdue Payments.
 * 4. Rework rate: Percentage of started jobs (Confirmed, In progress, Delivered, Paid) marked Rework = "Yes".
 * 5. Net cashflow: Total collected Paid amounts minus recorded Expenses in primary currency.
 */
function computeHomeMetrics_(clients, jobs, payments, tasks, expenses, settingsMap, todayStr) {
  tasks = tasks || [];
  expenses = expenses || [];
  var primaryCur = String(settingsMap['Primary Currency'] || 'INR').toUpperCase();
  var usdToInr = Number(settingsMap['USD to INR Rate'] || 85) || 85;
  var convertToPrimary = function(amount, cur) {
    var n = Number(amount || 0);
    if (!n) return 0;
    var c = String(cur || primaryCur).toUpperCase();
    if (c === primaryCur) return n;
    if (c === 'USD' && primaryCur === 'INR') return n * usdToInr;
    if (c === 'INR' && primaryCur === 'USD') return n / usdToInr;
    return n;
  };

  var openJobs = 0;
  var overdueJobs = 0;
  var startedJobsCount = 0;
  var reworkCount = 0;
  var attentionItems = [];
  var workloadMap = {};

  var teamRaw = String(settingsMap['Team Members'] || '');
  teamRaw.split(',').forEach(function(n) {
    var name = n.trim();
    if (name) workloadMap[name] = { name: name, openJobs: 0, overdueJobs: 0, reworkJobs: 0 };
  });

  for (var i = 0; i < jobs.length; i++) {
    var j = jobs[i];
    var stage = String(j.Stage || 'Enquiry').trim();
    var isOpen = Boolean(APP_OPEN_STAGES[stage]);
    var isStarted = Boolean(APP_STARTED_STAGES[stage]);
    var isRework = String(j.Rework || 'No').trim().toLowerCase() === 'yes';
    var dueDate = String(j['Due Date'] || '').trim();
    var startDate = String(j['Start Date'] || '').trim();
    var scopeApproved = String(j['Scope Approved'] || 'No').trim().toLowerCase() === 'yes';
    var owner = String(j['Assigned To'] || '').trim() || 'Unassigned';

    if (isOpen) {
      openJobs += 1;
      if (!workloadMap[owner]) workloadMap[owner] = { name: owner, openJobs: 0, overdueJobs: 0, reworkJobs: 0 };
      workloadMap[owner].openJobs += 1;
    }
    if (isStarted) {
      startedJobsCount += 1;
      if (isRework) reworkCount += 1;
    }

    var isOverdueJob = isOpen && dueDate && dueDate < todayStr;
    if (isOverdueJob) {
      overdueJobs += 1;
      if (workloadMap[owner]) workloadMap[owner].overdueJobs += 1;
    }
    if (isOpen && isRework && workloadMap[owner]) {
      workloadMap[owner].reworkJobs += 1;
    }

    if (isOverdueJob) {
      attentionItems.push({
        priority: 1,
        kind: 'job',
        id: j['Job ID'],
        badge: 'Overdue job',
        tone: 'red',
        title: j['Job Title'],
        subtitle: (j['Client Name'] || 'Client') + ' · Due ' + dueDate + (isRework ? ' · Rework flagged' : ''),
        meta: j.Stage,
        secondary: j['Assigned To'] || ''
      });
    } else if (isOpen && dueDate && dueDate === todayStr) {
      attentionItems.push({
        priority: 3,
        kind: 'job',
        id: j['Job ID'],
        badge: isRework ? 'Due today · Rework' : 'Due today',
        tone: isRework ? 'amber' : 'accent',
        title: j['Job Title'],
        subtitle: (j['Client Name'] || 'Client') + ' · Target delivery today',
        meta: j.Stage,
        secondary: j['Assigned To'] || ''
      });
    } else if (isOpen && isRework) {
      attentionItems.push({
        priority: 5,
        kind: 'job',
        id: j['Job ID'],
        badge: 'Rework needed',
        tone: 'amber',
        title: j['Job Title'],
        subtitle: (j['Client Name'] || 'Client') + (dueDate ? ' · Due ' + dueDate : ''),
        meta: j.Stage,
        secondary: j['Assigned To'] || ''
      });
    } else if ((stage === 'Quoted' || stage === 'Enquiry') && !scopeApproved && startDate && startDate <= todayStr) {
      attentionItems.push({
        priority: 6,
        kind: 'job',
        id: j['Job ID'],
        badge: stage === 'Quoted' ? 'Quote pending' : 'Enquiry follow-up',
        tone: 'amber',
        title: j['Job Title'],
        subtitle: (j['Client Name'] || 'Client') + ' · Planned start ' + startDate,
        meta: j.Stage,
        secondary: j['Assigned To'] || ''
      });
    }
  }

  var moneyDue = 0;
  var moneyDueCount = 0;
  var paidTotal = 0;
  var billedTotal = 0;
  var jobMap = {};
  for (var k = 0; k < jobs.length; k++) {
    jobMap[jobs[k]['Job ID']] = jobs[k];
  }

  for (var pIdx = 0; pIdx < payments.length; pIdx++) {
    var pay = payments[pIdx];
    var pStatus = String(pay.Status || 'Pending').trim();
    if (pStatus === 'Cancelled') continue;
    var pDueAmt = Number(pay['Amount Due'] || 0);
    var pPaidAmt = Number(pay['Amount Paid'] || 0);
    billedTotal += convertToPrimary(pDueAmt, pay.Currency);
    paidTotal += convertToPrimary(pPaidAmt, pay.Currency);
    var bal = Math.max(0, roundApp2_(pDueAmt - pPaidAmt));
    if (pStatus === 'Paid' || bal <= 0) continue;

    moneyDue += convertToPrimary(bal, pay.Currency);
    moneyDueCount += 1;

    var pDue = String(pay['Due Date'] || '').trim();
    var linkedJob = jobMap[pay['Job ID']];
    var clientLabel = linkedJob ? linkedJob['Client Name'] : pay['Client ID'];

    if ((pDue && pDue < todayStr) || pStatus === 'Overdue') {
      attentionItems.push({
        priority: 2,
        kind: 'payment',
        id: pay['Payment ID'],
        badge: 'Payment overdue',
        tone: 'red',
        title: pay['Milestone / Description'] || pay['Payment ID'],
        subtitle: (clientLabel || 'Client') + ' · Due ' + (pDue || 'past due'),
        meta: pay.Currency + ' ' + bal,
        amount: bal,
        currency: pay.Currency
      });
    } else if (pDue && pDue === todayStr) {
      attentionItems.push({
        priority: 4,
        kind: 'payment',
        id: pay['Payment ID'],
        badge: 'Payment due today',
        tone: 'amber',
        title: pay['Milestone / Description'] || pay['Payment ID'],
        subtitle: (clientLabel || 'Client') + ' · Due today',
        meta: pay.Currency + ' ' + bal,
        amount: bal,
        currency: pay.Currency
      });
    }
  }

  var expensesTotal = 0;
  for (var eIdx = 0; eIdx < expenses.length; eIdx++) {
    var exp = expenses[eIdx];
    expensesTotal += convertToPrimary(Number(exp.Amount || 0), exp.Currency);
  }

  var openTasksCount = 0;
  for (var tIdx = 0; tIdx < tasks.length; tIdx++) {
    var tsk = tasks[tIdx];
    var tDone = String(tsk.Status || 'To Do').trim() === 'Done';
    if (tDone) continue;
    openTasksCount += 1;
    var tDue = String(tsk['Due Date'] || '').trim();
    if (tDue && tDue < todayStr) {
      attentionItems.push({
        priority: 2,
        kind: 'task',
        id: tsk['Task ID'],
        badge: 'Overdue task',
        tone: 'red',
        title: tsk.Title,
        subtitle: 'Due ' + tDue,
        meta: tsk.Priority || 'Normal'
      });
    } else if (tDue && tDue === todayStr) {
      attentionItems.push({
        priority: 4,
        kind: 'task',
        id: tsk['Task ID'],
        badge: 'Task today',
        tone: 'accent',
        title: tsk.Title,
        subtitle: 'Scheduled for today',
        meta: tsk.Priority || 'Normal'
      });
    }
  }

  attentionItems.sort(function(a, b) { return a.priority - b.priority; });
  var reworkRatePct = startedJobsCount > 0 ? Math.round((reworkCount / startedJobsCount) * 100) : 0;
  var collectionRatePct = billedTotal > 0 ? Math.round((paidTotal / billedTotal) * 100) : 0;
  var teamWorkload = Object.keys(workloadMap).map(function(name) {
    return workloadMap[name];
  });

  return {
    openJobs: openJobs,
    overdueJobs: overdueJobs,
    moneyDue: roundApp2_(moneyDue),
    moneyDueCount: moneyDueCount,
    reworkRatePct: reworkRatePct,
    reworkCount: reworkCount,
    startedJobsCount: startedJobsCount,
    paidTotal: roundApp2_(paidTotal),
    expensesTotal: roundApp2_(expensesTotal),
    netCashflow: roundApp2_(paidTotal - expensesTotal),
    openTasksCount: openTasksCount,
    collectionRatePct: collectionRatePct,
    teamWorkload: teamWorkload,
    attentionItems: attentionItems
  };
}

function verifyPinAndLoad(pinAttempt) {
  var res = getBootstrapData(pinAttempt);
  if (res.locked) {
    return { ok: false, error: 'Incorrect passcode. Please try again.' };
  }
  return res;
}

/**
 * Initializes or updates the 4-tab spreadsheet structure from the Web App.
 * Uses Setup.gs helpers when present, and also supports custom organization presets.
 */
function initializeAppSheet(options) {
  options = options || {};
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = getAppSpreadsheet_(true);

    // Ensure all 4 tabs and headers exist
    var tabs = Object.keys(APP_SCHEMA);
    for (var i = 0; i < tabs.length; i++) {
      ensureAppTab_(ss, tabs[i], APP_SCHEMA[tabs[i]]);
    }

    var preset = options.preset || 'personal';
    var seedDemo = Boolean(options.seedDemo);
    var overwriteSettings = Boolean(options.overwriteSettings);

    if (!options.clearAllData && typeof setupOperationsSheet === 'function' && preset === 'personal' && !options.studioName && !options.ownerName) {
      if (overwriteSettings || (seedDemo && ss.getSheetByName('Jobs').getLastRow() <= 1)) {
        resetOperationsSheetWithDemo();
      } else {
        setupOperationsSheet();
      }
    } else {
      var settingsSheet = ss.getSheetByName('Settings');
      if (settingsSheet.getLastRow() <= 1 || overwriteSettings) {
        if (settingsSheet.getLastRow() > 1) {
          settingsSheet.getRange(2, 1, settingsSheet.getLastRow() - 1, 3).clearContent();
        }
        var orgRows = buildOrgSettingsRows_(preset, options);
        appendAppObjects_(settingsSheet, APP_SCHEMA.Settings, orgRows);
      }

      if (options.clearAllData) {
        ['Clients', 'Jobs', 'Payments', 'Tasks', 'Expenses'].forEach(function (tabName) {
          var s = ss.getSheetByName(tabName);
          if (s && s.getLastRow() > 1) {
            s.getRange(2, 1, s.getLastRow() - 1, Math.max(1, s.getLastColumn())).clearContent();
          }
        });
      } else if (seedDemo && ss.getSheetByName('Clients').getLastRow() <= 1 && ss.getSheetByName('Jobs').getLastRow() <= 1) {
        if (typeof seedClientsIfEmpty_ === 'function') {
          seedClientsIfEmpty_(ss.getSheetByName('Clients'));
          seedJobsIfEmpty_(ss.getSheetByName('Jobs'));
          seedPaymentsIfEmpty_(ss.getSheetByName('Payments'));
          if (typeof seedTasksIfEmpty_ === 'function') seedTasksIfEmpty_(ss.getSheetByName('Tasks'));
          if (typeof seedExpensesIfEmpty_ === 'function') seedExpensesIfEmpty_(ss.getSheetByName('Expenses'));
        }
      }
    }

    var defaultSheet = ss.getSheetByName('Sheet1');
    if (defaultSheet && ss.getSheets().length > 1 && defaultSheet.getLastRow() === 0) {
      try { ss.deleteSheet(defaultSheet); } catch (e) {}
    }

    SpreadsheetApp.flush();
    return getBootstrapData(options.pin || '');
  } finally {
    lock.releaseLock();
  }
}

function buildOrgSettingsRows_(preset, opts) {
  var isPersonal = preset === 'personal' || preset === 'nebulyx';
  var isCon = preset === 'consulting';
  var isAg = preset === 'agency';
  var orgName = String(opts.studioName || '').trim() ||
    (isPersonal ? 'operateSmartly' : isCon ? 'Apex Advisory' : isAg ? 'Studio Craft' : 'My Workspace');
  var email = String(opts.studioEmail || '').trim() || (isPersonal ? 'nishad@operatesmartly.app' : 'hello@example.com');
  var cur = String(opts.primaryCurrency || '').trim() || (isPersonal ? 'INR' : 'USD');
  var owner = String(opts.ownerName || '').trim() || (isPersonal ? 'Nishad' : 'Owner');
  var services = isPersonal
    ? 'Website Building, AI Automations, Social Media Growth, AI Search (AEO & GEO), Online Stores, Consulting'
    : isCon
    ? 'Diagnostic Audit, Strategy Sprint, Implementation, Advisory Retainer'
    : isAg
    ? 'Brand & Web Design, Custom Development, Workflow Automation, Growth Retainer'
    : 'Core Service, Consultation, Retainer';

  return [
    { Setting: 'Organization Name', Value: orgName, Description: 'Official workspace name shown in app and invoices' },
    { Setting: 'Tagline / Bio', Value: String(opts.tagline || '').trim() || 'AI, Web & Growth Operations Studio', Description: 'Short company descriptor for invoices' },
    { Setting: 'Contact Email', Value: email, Description: 'Primary operator email' },
    { Setting: 'Phone', Value: String(opts.phone || '').trim(), Description: 'Official phone / WhatsApp' },
    { Setting: 'Website', Value: String(opts.website || '').trim() || (isPersonal ? 'https://www.nebulyx.live' : ''), Description: 'Official company website URL' },
    { Setting: 'Address', Value: String(opts.address || '').trim() || (isPersonal ? 'Bengaluru, Karnataka, India' : ''), Description: 'Business address shown on client invoices' },
    { Setting: 'Tax ID / GSTIN', Value: String(opts.taxId || '').trim(), Description: 'Optional GSTIN / PAN / Tax ID on invoices' },
    { Setting: 'Payment Details / UPI / Bank', Value: String(opts.paymentDetails || '').trim(), Description: 'UPI or bank details shown on invoices' },
    { Setting: 'Location', Value: opts.studioLocation || (isPersonal ? 'India' : 'Remote / Worldwide'), Description: 'Operating city or Remote' },
    { Setting: 'Primary Currency', Value: cur, Description: 'Default KPI reporting currency (INR, USD, EUR, GBP)' },
    { Setting: 'USD to INR Rate', Value: '85', Description: 'Exchange rate used to combine USD and INR KPIs' },
    { Setting: 'Tax Label', Value: cur === 'INR' ? 'GST' : 'Tax', Description: 'Label on payment summaries (GST, VAT, Tax)' },
    { Setting: 'Default Tax %', Value: '0', Description: 'Default tax percentage' },
    { Setting: 'Payment Terms (Days)', Value: '7', Description: 'Default days until payment due date' },
    { Setting: 'Monthly Revenue Goal', Value: String(opts.monthlyGoal || (cur === 'INR' ? '100000' : '3000')), Description: 'Monthly collected revenue target in primary currency' },
    { Setting: 'Service Types', Value: services, Description: 'Comma-separated list of services offered' },
    { Setting: 'Team Members', Value: owner, Description: 'Comma-separated list of active team members' },
    { Setting: 'Theme Mode', Value: 'system', Description: 'system, light, or dark' },
    { Setting: 'App PIN', Value: '', Description: 'Optional 4-6 digit passcode (leave blank to disable)' }
  ];
}

/* ===========================
 * CRUD: CLIENTS
 * =========================== */
function saveClient(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getAppSpreadsheet_(true);
    var sheet = ss.getSheetByName('Clients');
    if (!sheet) throw new Error('Clients tab is missing. Run Setup first.');

    var name = String(payload['Client Name'] || '').trim();
    var brand = String(payload['Company / Brand'] || '').trim();
    if (!name && !brand) throw new Error('Enter a Client Name or Company / Brand.');

    var record = {
      'Client ID': String(payload['Client ID'] || '').trim(),
      'Client Name': name || brand,
      'Company / Brand': brand,
      Email: String(payload.Email || '').trim(),
      'Phone / WhatsApp': String(payload['Phone / WhatsApp'] || '').trim(),
      'Location / Timezone': String(payload['Location / Timezone'] || '').trim(),
      Status: String(payload.Status || 'Lead').trim(),
      Source: String(payload.Source || 'Website').trim(),
      Notes: String(payload.Notes || '').trim(),
      'Created Date': normalizeAppDate_(payload['Created Date']) || formatAppDateOnly_(new Date())
    };

    if (record['Client ID']) {
      var found = findAppRowByKey_(sheet, 'Client ID', record['Client ID']);
      if (found) {
        record['Created Date'] = found.obj['Created Date'] || record['Created Date'];
        updateAppRowAt_(sheet, APP_SCHEMA.Clients, found.rowIndex, record);
        syncClientNameInJobs_(ss, record['Client ID'], record['Company / Brand'] || record['Client Name']);
      } else {
        appendAppObjects_(sheet, APP_SCHEMA.Clients, [record]);
      }
    } else {
      record['Client ID'] = generateAppNextId_(sheet, 'CLI', 0, 1001);
      appendAppObjects_(sheet, APP_SCHEMA.Clients, [record]);
    }

    SpreadsheetApp.flush();
    return { ok: true, client: record };
  } finally {
    lock.releaseLock();
  }
}

function syncClientNameInJobs_(ss, clientId, displayLabel) {
  var jobsSheet = ss.getSheetByName('Jobs');
  if (!jobsSheet || jobsSheet.getLastRow() <= 1) return;
  var values = jobsSheet.getDataRange().getValues();
  var headers = values[0].map(function(h) { return String(h).trim(); });
  var cidIdx = headers.indexOf('Client ID');
  var cnameIdx = headers.indexOf('Client Name');
  if (cidIdx === -1 || cnameIdx === -1) return;
  for (var r = 1; r < values.length; r++) {
    if (String(values[r][cidIdx]).trim() === clientId && String(values[r][cnameIdx]).trim() !== displayLabel) {
      jobsSheet.getRange(r + 1, cnameIdx + 1, 1, 1).setValues([[sanitizeAppCell_(displayLabel, 'Client Name')]]);
    }
  }
}

function deleteClient(clientId) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getAppSpreadsheet_(true);
    var sheet = ss.getSheetByName('Clients');
    var found = findAppRowByKey_(sheet, 'Client ID', clientId);
    if (!found) throw new Error('Client not found.');

    var linked = readAppSheetObjects_(ss, 'Jobs').filter(function(j) { return j['Client ID'] === clientId; });
    if (linked.length > 0) {
      throw new Error('This client has linked jobs. Change Status to Archived instead of deleting.');
    }

    sheet.deleteRow(found.rowIndex);
    SpreadsheetApp.flush();
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

/* ===========================
 * CRUD: JOBS
 * =========================== */
function saveJob(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getAppSpreadsheet_(true);
    var sheet = ss.getSheetByName('Jobs');
    if (!sheet) throw new Error('Jobs tab is missing. Run Setup first.');

    var title = String(payload['Job Title'] || '').trim();
    var clientId = String(payload['Client ID'] || '').trim();
    if (!title) throw new Error('Job Title is required.');
    if (!clientId) throw new Error('Please select a Client.');
    if (payload.Stage && APP_JOB_STAGES.indexOf(payload.Stage) === -1) {
      throw new Error('Invalid Stage. Choose one of: ' + APP_JOB_STAGES.join(', '));
    }

    var quotedRaw = payload['Quoted Amount'];
    var quotedNum = quotedRaw === '' || quotedRaw === null || quotedRaw === undefined ? 0 : Number(quotedRaw);
    if (isNaN(quotedNum) || quotedNum < 0) {
      throw new Error('Quoted Amount must be 0 or greater.');
    }

    var startDate = normalizeAppDate_(payload['Start Date']);
    var dueDate = normalizeAppDate_(payload['Due Date']);
    if (startDate && dueDate && dueDate < startDate) {
      throw new Error('Due Date cannot be earlier than Start Date.');
    }

    var liveLink = String(payload['Deliverable / Live Link'] || '').trim();
    if (liveLink && !/^https?:\/\//i.test(liveLink)) {
      throw new Error('Deliverable / Live Link must start with http:// or https://');
    }

    var stage = APP_JOB_STAGES.indexOf(payload.Stage) !== -1 ? payload.Stage : 'Enquiry';
    var clientObj = findAppRowByKey_(ss.getSheetByName('Clients'), 'Client ID', clientId);
    var clientLabel = clientObj
      ? (clientObj.obj['Company / Brand'] || clientObj.obj['Client Name'])
      : String(payload['Client Name'] || '').trim();
    var todayStr = formatAppDateOnly_(new Date());

    var record = {
      'Job ID': String(payload['Job ID'] || '').trim(),
      'Client ID': clientId,
      'Client Name': clientLabel,
      'Job Title': title,
      'Service Type': String(payload['Service Type'] || 'Other').trim(),
      Stage: stage,
      'Assigned To': String(payload['Assigned To'] || '').trim(),
      Currency: String(payload.Currency || 'INR').trim().toUpperCase(),
      'Quoted Amount': roundApp2_(quotedNum),
      'Scope Approved': normalizeYesNo_(payload['Scope Approved']),
      Rework: normalizeYesNo_(payload.Rework),
      'Start Date': startDate,
      'Due Date': dueDate,
      'Deliverable / Live Link': liveLink,
      Notes: String(payload.Notes || '').trim(),
      'Last Updated': todayStr
    };

    if (record['Job ID']) {
      var found = findAppRowByKey_(sheet, 'Job ID', record['Job ID']);
      if (found) {
        updateAppRowAt_(sheet, APP_SCHEMA.Jobs, found.rowIndex, record);
      } else {
        appendAppObjects_(sheet, APP_SCHEMA.Jobs, [record]);
      }
    } else {
      record['Job ID'] = generateAppNextId_(sheet, 'JOB', 0, 1001);
      appendAppObjects_(sheet, APP_SCHEMA.Jobs, [record]);
    }

    if (APP_STARTED_STAGES[stage] && clientObj && clientObj.obj.Status === 'Lead') {
      clientObj.obj.Status = 'Active';
      updateAppRowAt_(ss.getSheetByName('Clients'), APP_SCHEMA.Clients, clientObj.rowIndex, clientObj.obj);
    }

    SpreadsheetApp.flush();
    return { ok: true, job: record };
  } finally {
    lock.releaseLock();
  }
}

function updateJobStage(jobId, newStage) {
  if (APP_JOB_STAGES.indexOf(newStage) === -1) throw new Error('Invalid stage: ' + newStage);
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getAppSpreadsheet_(true);
    var sheet = ss.getSheetByName('Jobs');
    var found = findAppRowByKey_(sheet, 'Job ID', jobId);
    if (!found) throw new Error('Job not found.');

    found.obj.Stage = newStage;
    found.obj['Last Updated'] = formatAppDateOnly_(new Date());
    updateAppRowAt_(sheet, APP_SCHEMA.Jobs, found.rowIndex, found.obj);

    if (APP_STARTED_STAGES[newStage]) {
      var clientObj = findAppRowByKey_(ss.getSheetByName('Clients'), 'Client ID', found.obj['Client ID']);
      if (clientObj && clientObj.obj.Status === 'Lead') {
        clientObj.obj.Status = 'Active';
        updateAppRowAt_(ss.getSheetByName('Clients'), APP_SCHEMA.Clients, clientObj.rowIndex, clientObj.obj);
      }
    }

    SpreadsheetApp.flush();
    return { ok: true, job: found.obj };
  } finally {
    lock.releaseLock();
  }
}

function toggleJobRework(jobId, reworkValue) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getAppSpreadsheet_(true);
    var sheet = ss.getSheetByName('Jobs');
    var found = findAppRowByKey_(sheet, 'Job ID', jobId);
    if (!found) throw new Error('Job not found.');

    found.obj.Rework = normalizeYesNo_(reworkValue);
    found.obj['Last Updated'] = formatAppDateOnly_(new Date());
    updateAppRowAt_(sheet, APP_SCHEMA.Jobs, found.rowIndex, found.obj);
    SpreadsheetApp.flush();
    return { ok: true, job: found.obj };
  } finally {
    lock.releaseLock();
  }
}

function deleteJob(jobId) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getAppSpreadsheet_(true);
    var sheet = ss.getSheetByName('Jobs');
    var found = findAppRowByKey_(sheet, 'Job ID', jobId);
    if (!found) throw new Error('Job not found.');

    var linked = readAppSheetObjects_(ss, 'Payments').filter(function(p) {
      return p['Job ID'] === jobId && p.Status !== 'Cancelled';
    });
    if (linked.length > 0) {
      throw new Error('This job has active payment records. Cancel or delete those payments first.');
    }

    sheet.deleteRow(found.rowIndex);
    SpreadsheetApp.flush();
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

/* ===========================
 * CRUD: PAYMENTS
 * =========================== */
function savePayment(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getAppSpreadsheet_(true);
    var sheet = ss.getSheetByName('Payments');
    if (!sheet) throw new Error('Payments tab is missing. Run Setup first.');

    var clientId = String(payload['Client ID'] || '').trim();
    if (!clientId) throw new Error('Please select a Client.');

    var due = roundApp2_(Number(payload['Amount Due'] || 0));
    if (due < 0) throw new Error('Amount Due cannot be negative.');
    var paid = Math.max(0, roundApp2_(Number(payload['Amount Paid'] || 0)));
    var balance = Math.max(0, roundApp2_(due - paid));
    var dueDate = normalizeAppDate_(payload['Due Date']) || formatAppDateOnly_(new Date(Date.now() + 7 * 86400000));
    var status = computePaymentStatus_(String(payload.Status || 'Pending'), due, paid);
    var paidDate = normalizeAppDate_(payload['Paid Date']);
    if (status === 'Paid' && !paidDate) paidDate = formatAppDateOnly_(new Date());
    else if (status !== 'Paid' && paid === 0) paidDate = '';

    var record = {
      'Payment ID': String(payload['Payment ID'] || '').trim(),
      'Job ID': String(payload['Job ID'] || '').trim(),
      'Client ID': clientId,
      'Milestone / Description': String(payload['Milestone / Description'] || 'Project Milestone').trim(),
      Currency: String(payload.Currency || 'INR').trim().toUpperCase(),
      'Amount Due': due,
      'Amount Paid': paid,
      Balance: balance,
      Status: status,
      'Payment Method': String(payload['Payment Method'] || '').trim(),
      'Due Date': dueDate,
      'Paid Date': paidDate,
      Notes: String(payload.Notes || '').trim()
    };

    if (record['Payment ID']) {
      var found = findAppRowByKey_(sheet, 'Payment ID', record['Payment ID']);
      if (found) {
        updateAppRowAt_(sheet, APP_SCHEMA.Payments, found.rowIndex, record);
      } else {
        appendAppObjects_(sheet, APP_SCHEMA.Payments, [record]);
      }
    } else {
      record['Payment ID'] = generateAppNextId_(sheet, 'PAY', 0, 1001);
      appendAppObjects_(sheet, APP_SCHEMA.Payments, [record]);
    }

    SpreadsheetApp.flush();
    return { ok: true, payment: record };
  } finally {
    lock.releaseLock();
  }
}

function recordPayment(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getAppSpreadsheet_(true);
    var sheet = ss.getSheetByName('Payments');
    var payId = String(payload['Payment ID'] || '').trim();
    var found = findAppRowByKey_(sheet, 'Payment ID', payId);
    if (!found) throw new Error('Payment not found.');

    var addAmount = roundApp2_(Number(payload.addAmount || 0));
    if (addAmount <= 0) throw new Error('Payment amount must be greater than zero.');

    var p = found.obj;
    if (p.Status === 'Cancelled') throw new Error('Cannot record payment on a Cancelled entry.');

    var due = roundApp2_(Number(p['Amount Due'] || 0));
    var newPaid = Math.min(due, roundApp2_(Number(p['Amount Paid'] || 0) + addAmount));
    p['Amount Paid'] = newPaid;
    p.Balance = Math.max(0, roundApp2_(due - newPaid));
    p['Payment Method'] = String(payload['Payment Method'] || p['Payment Method'] || 'Bank Transfer').trim();
    p.Status = computePaymentStatus_('Pending', due, newPaid);
    if (p.Status === 'Paid') p['Paid Date'] = formatAppDateOnly_(new Date());
    if (payload.Notes) p.Notes = String(payload.Notes).trim();

    updateAppRowAt_(sheet, APP_SCHEMA.Payments, found.rowIndex, p);
    SpreadsheetApp.flush();
    return { ok: true, payment: p };
  } finally {
    lock.releaseLock();
  }
}

function deletePayment(paymentId) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getAppSpreadsheet_(true);
    var sheet = ss.getSheetByName('Payments');
    var found = findAppRowByKey_(sheet, 'Payment ID', paymentId);
    if (!found) throw new Error('Payment not found.');
    sheet.deleteRow(found.rowIndex);
    SpreadsheetApp.flush();
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function computePaymentStatus_(requested, due, paid) {
  if (requested === 'Cancelled') return 'Cancelled';
  if (due > 0 && paid >= due) return 'Paid';
  if (paid > 0 && paid < due) return 'Partial';
  if (requested === 'Paid' && due === 0) return 'Paid';
  return requested === 'Overdue' ? 'Overdue' : 'Pending';
}

/* ===========================
 * CRUD: TASKS & EXPENSES
 * =========================== */
function saveTask(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getAppSpreadsheet_(true);
    var sheet = ensureAppTab_(ss, 'Tasks', APP_SCHEMA.Tasks);
    var title = String(payload.Title || '').trim();
    if (!title) throw new Error('Task title is required.');

    var record = {
      'Task ID': String(payload['Task ID'] || '').trim(),
      Title: title,
      Status: String(payload.Status || 'To Do').trim() === 'Done' ? 'Done' : 'To Do',
      Priority: String(payload.Priority || 'Normal').trim() === 'High' ? 'High' : 'Normal',
      'Due Date': normalizeAppDate_(payload['Due Date']),
      'Client ID': String(payload['Client ID'] || '').trim(),
      'Job ID': String(payload['Job ID'] || '').trim(),
      Notes: String(payload.Notes || '').trim(),
      'Created Date': normalizeAppDate_(payload['Created Date']) || formatAppDateOnly_(new Date())
    };

    if (record['Task ID']) {
      var found = findAppRowByKey_(sheet, 'Task ID', record['Task ID']);
      if (found) {
        record['Created Date'] = found.obj['Created Date'] || record['Created Date'];
        updateAppRowAt_(sheet, APP_SCHEMA.Tasks, found.rowIndex, record);
      } else {
        appendAppObjects_(sheet, APP_SCHEMA.Tasks, [record]);
      }
    } else {
      record['Task ID'] = generateAppNextId_(sheet, 'TSK', 0, 1001);
      appendAppObjects_(sheet, APP_SCHEMA.Tasks, [record]);
    }

    SpreadsheetApp.flush();
    return { ok: true, task: record };
  } finally {
    lock.releaseLock();
  }
}

function toggleTaskStatus(taskId, status) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getAppSpreadsheet_(true);
    var sheet = ss.getSheetByName('Tasks');
    if (!sheet) throw new Error('Tasks tab is missing.');
    var found = findAppRowByKey_(sheet, 'Task ID', taskId);
    if (!found) throw new Error('Task not found.');
    var record = found.obj;
    record.Status = String(status || '').trim() === 'Done' ? 'Done' : 'To Do';
    updateAppRowAt_(sheet, APP_SCHEMA.Tasks, found.rowIndex, record);
    SpreadsheetApp.flush();
    return { ok: true, task: record };
  } finally {
    lock.releaseLock();
  }
}

function deleteTask(taskId) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getAppSpreadsheet_(true);
    var sheet = ss.getSheetByName('Tasks');
    if (!sheet) throw new Error('Tasks tab is missing.');
    var found = findAppRowByKey_(sheet, 'Task ID', taskId);
    if (!found) throw new Error('Task not found.');
    sheet.deleteRow(found.rowIndex);
    SpreadsheetApp.flush();
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function saveExpense(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getAppSpreadsheet_(true);
    var sheet = ensureAppTab_(ss, 'Expenses', APP_SCHEMA.Expenses);
    var desc = String(payload.Description || '').trim();
    if (!desc) throw new Error('Expense description is required.');
    var amt = roundApp2_(Math.max(0, Number(payload.Amount || 0)));

    var record = {
      'Expense ID': String(payload['Expense ID'] || '').trim(),
      Description: desc,
      Category: String(payload.Category || 'SaaS & Tools').trim(),
      Currency: String(payload.Currency || 'INR').trim().toUpperCase(),
      Amount: amt,
      Date: normalizeAppDate_(payload.Date) || formatAppDateOnly_(new Date()),
      Recurring: String(payload.Recurring || 'One-time').trim(),
      'Payment Method': String(payload['Payment Method'] || 'Card').trim(),
      Notes: String(payload.Notes || '').trim()
    };

    if (record['Expense ID']) {
      var found = findAppRowByKey_(sheet, 'Expense ID', record['Expense ID']);
      if (found) {
        updateAppRowAt_(sheet, APP_SCHEMA.Expenses, found.rowIndex, record);
      } else {
        appendAppObjects_(sheet, APP_SCHEMA.Expenses, [record]);
      }
    } else {
      record['Expense ID'] = generateAppNextId_(sheet, 'EXP', 0, 1001);
      appendAppObjects_(sheet, APP_SCHEMA.Expenses, [record]);
    }

    SpreadsheetApp.flush();
    return { ok: true, expense: record };
  } finally {
    lock.releaseLock();
  }
}

function deleteExpense(expenseId) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getAppSpreadsheet_(true);
    var sheet = ss.getSheetByName('Expenses');
    if (!sheet) throw new Error('Expenses tab is missing.');
    var found = findAppRowByKey_(sheet, 'Expense ID', expenseId);
    if (!found) throw new Error('Expense not found.');
    sheet.deleteRow(found.rowIndex);
    SpreadsheetApp.flush();
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

/* ===========================
 * SETTINGS
 * =========================== */
function updateSettings(updates) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getAppSpreadsheet_(true);
    var sheet = ss.getSheetByName('Settings');
    if (!sheet) throw new Error('Settings tab is missing.');

    var keys = Object.keys(updates || {});
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      if (key === 'has_pin') continue;
      var val = updates[key];
      if (key === 'App PIN' && val === '••••') continue;

      var existing = findAppRowByKey_(sheet, 'Setting', key);
      if (existing) {
        existing.obj.Value = String(val === null || val === undefined ? '' : val);
        updateAppRowAt_(sheet, APP_SCHEMA.Settings, existing.rowIndex, existing.obj);
      } else {
        appendAppObjects_(sheet, APP_SCHEMA.Settings, [{
          Setting: key,
          Value: String(val === null || val === undefined ? '' : val),
          Description: ''
        }]);
      }
    }

    SpreadsheetApp.flush();
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

/* ===========================
 * SHEET HELPERS
 * =========================== */
function ensureAppTab_(ss, tabName, columns) {
  var sheet = ss.getSheetByName(tabName);
  if (!sheet) sheet = ss.insertSheet(tabName);
  sheet.setFrozenRows(1);

  if (sheet.getLastRow() === 0 || sheet.getLastColumn() === 0) {
    var hr = sheet.getRange(1, 1, 1, columns.length);
    hr.setValues([columns]).setFontWeight('bold').setBackground('#F5F5F7').setFontColor('#1D1D1F');
    return sheet;
  }

  var existing = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]
    .map(function(h) { return String(h).trim(); });
  var missing = columns.filter(function(col) { return existing.indexOf(col) === -1; });
  if (missing.length > 0) {
    var addRange = sheet.getRange(1, existing.length + 1, 1, missing.length);
    addRange.setValues([missing]).setFontWeight('bold').setBackground('#F5F5F7').setFontColor('#1D1D1F');
  }
  return sheet;
}

function readAppSheetObjects_(ss, tabName) {
  var sheet = ss.getSheetByName(tabName);
  if (!sheet || sheet.getLastRow() <= 1 || sheet.getLastColumn() === 0) return [];

  var values = sheet.getDataRange().getValues();
  var headers = values[0].map(function(h) { return String(h).trim(); });
  var results = [];

  for (var r = 1; r < values.length; r++) {
    var row = values[r];
    var hasAny = false;
    for (var c = 0; c < row.length; c++) {
      if (row[c] !== '' && row[c] !== null && row[c] !== undefined) {
        hasAny = true;
        break;
      }
    }
    if (!hasAny) continue;

    var obj = {};
    for (var col = 0; col < headers.length; col++) {
      var key = headers[col];
      if (!key) continue;
      obj[key] = normalizeAppCell_(row[col], key);
    }
    results.push(obj);
  }
  return results;
}

function readAppSettingsMap_(ss) {
  var sheet = ss.getSheetByName('Settings');
  if (!sheet || sheet.getLastRow() <= 1) return {};
  return rowsToAppSettingsMap_(readAppSheetObjects_(ss, 'Settings'));
}

function rowsToAppSettingsMap_(rows) {
  var map = {};
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].Setting) {
      map[String(rows[i].Setting).trim()] = String(rows[i].Value === undefined ? '' : rows[i].Value);
    }
  }
  return map;
}

function findAppRowByKey_(sheet, keyCol, keyVal) {
  if (!sheet || sheet.getLastRow() <= 1) return null;
  var values = sheet.getDataRange().getValues();
  var headers = values[0].map(function(h) { return String(h).trim(); });
  var keyIdx = headers.indexOf(keyCol);
  if (keyIdx === -1) return null;

  var target = String(keyVal).trim();
  for (var r = 1; r < values.length; r++) {
    if (String(values[r][keyIdx]).trim() === target) {
      var obj = {};
      for (var c = 0; c < headers.length; c++) {
        obj[headers[c]] = normalizeAppCell_(values[r][c], headers[c]);
      }
      return { rowIndex: r + 1, obj: obj };
    }
  }
  return null;
}

function getAppColsOrder_(sheet, fallbackCols) {
  if (sheet.getLastColumn() === 0) return fallbackCols;
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]
    .map(function(h) { return String(h).trim(); })
    .filter(function(h) { return Boolean(h); });
  return headers.length ? headers : fallbackCols;
}

function appendAppObjects_(sheet, fallbackCols, objects) {
  if (!objects || objects.length === 0) return;
  var cols = getAppColsOrder_(sheet, fallbackCols);
  var startRow = Math.max(2, sheet.getLastRow() + 1);
  var rows = objects.map(function(obj) {
    return cols.map(function(col) { return sanitizeAppCell_(obj[col], col); });
  });
  applyAppTextFormats_(sheet, cols, startRow, rows.length);
  sheet.getRange(startRow, 1, rows.length, cols.length).setValues(rows);
}

function updateAppRowAt_(sheet, fallbackCols, rowIndex, obj) {
  var cols = getAppColsOrder_(sheet, fallbackCols);
  var row = cols.map(function(col) { return sanitizeAppCell_(obj[col], col); });
  applyAppTextFormats_(sheet, cols, rowIndex, 1);
  sheet.getRange(rowIndex, 1, 1, cols.length).setValues([row]);
}

function applyAppTextFormats_(sheet, cols, startRow, numRows) {
  for (var c = 0; c < cols.length; c++) {
    if (APP_TEXT_HEADERS[cols[c]]) {
      sheet.getRange(startRow, c + 1, numRows, 1).setNumberFormat('@');
    }
  }
}

function generateAppNextId_(sheet, prefix, idColIndex, startNumber) {
  var lastRow = sheet.getLastRow();
  var maxNum = (startNumber || 1001) - 1;
  if (lastRow > 1) {
    var ids = sheet.getRange(2, idColIndex + 1, lastRow - 1, 1).getValues();
    var pattern = new RegExp('^' + prefix + '-(\\d+)$');
    for (var i = 0; i < ids.length; i++) {
      var m = String(ids[i][0] || '').trim().match(pattern);
      if (m && m[1]) {
        var n = parseInt(m[1], 10);
        if (n > maxNum) maxNum = n;
      }
    }
  }
  var nextNum = maxNum + 1;
  var padded = String(nextNum);
  while (padded.length < 4) padded = '0' + padded;
  return prefix + '-' + padded;
}

function normalizeAppCell_(val, header) {
  if (val === null || val === undefined) return '';
  if (val instanceof Date) {
    return formatAppDateOnly_(val);
  }
  if (APP_NUMBER_HEADERS[header]) {
    if (val === '') return '';
    var n = Number(val);
    return isNaN(n) ? 0 : n;
  }
  return String(val);
}

function sanitizeAppCell_(val, header) {
  if (val === null || val === undefined) return '';
  if (APP_NUMBER_HEADERS[header]) {
    if (val === '') return '';
    var n = Number(val);
    return isNaN(n) ? 0 : n;
  }
  var str = String(val);
  if (/^[=]/.test(str)) return "'" + str;
  if (/^[-+@]/.test(str) && !APP_TEXT_HEADERS[header]) return "'" + str;
  return str;
}

function normalizeAppDate_(val) {
  if (!val) return '';
  if (val instanceof Date) return formatAppDateOnly_(val);
  var str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  var parsed = new Date(str);
  if (!isNaN(parsed.getTime())) return formatAppDateOnly_(parsed);
  return '';
}

function formatAppDateOnly_(date) {
  var tz = 'Asia/Kolkata';
  try {
    tz = Session.getScriptTimeZone() || tz;
  } catch (e) {}
  try {
    return Utilities.formatDate(date, tz, 'yyyy-MM-dd');
  } catch (e) {
    var y = date.getFullYear();
    var m = String(date.getMonth() + 1);
    if (m.length < 2) m = '0' + m;
    var d = String(date.getDate());
    if (d.length < 2) d = '0' + d;
    return y + '-' + m + '-' + d;
  }
}

function normalizeYesNo_(val) {
  if (val === true) return 'Yes';
  if (val === false) return 'No';
  var s = String(val || '').trim().toLowerCase();
  return (s === 'yes' || s === 'true' || s === '1') ? 'Yes' : 'No';
}

function roundApp2_(num) {
  return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
}
