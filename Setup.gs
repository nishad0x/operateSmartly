/**
 * operateSmartly — Official Workspace Sheet Setup Script
 * Builds core tabs (Clients, Jobs, Payments, Settings) + startup ops tabs (Tasks, Expenses).
 * Includes headers, dropdown validations, subtle conditional formatting, and starter sample data.
 * Safe to re-run: existing data rows are preserved unless you run resetOperationsSheetWithDemo().
 */

const SETUP_JOB_STAGES = [
  'Enquiry',
  'Quoted',
  'Confirmed',
  'In progress',
  'Delivered',
  'Paid'
];

const SETUP_CLIENT_STATUSES = ['Lead', 'Active', 'Past', 'Archived'];
const SETUP_CLIENT_SOURCES = ['Website', 'WhatsApp', 'Referral', 'Instagram', 'Email', 'Direct'];
const SETUP_SERVICE_TYPES = [
  'Website Building',
  'AI Automations',
  'Social Media Growth',
  'AI Search (AEO & GEO)',
  'Online Stores',
  'Consulting',
  'Other'
];
const SETUP_TEAM_MEMBERS = ['Nishad'];
const SETUP_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'];
const SETUP_YES_NO = ['Yes', 'No'];
const SETUP_PAYMENT_STATUSES = ['Pending', 'Partial', 'Paid', 'Overdue', 'Cancelled'];
const SETUP_PAYMENT_METHODS = ['Bank Transfer', 'UPI', 'Stripe', 'Wise', 'Card', 'Cash', 'Other'];
const SETUP_TASK_STATUSES = ['To Do', 'Done'];
const SETUP_TASK_PRIORITIES = ['High', 'Normal'];
const SETUP_EXPENSE_CATEGORIES = ['SaaS & Tools', 'Contractors', 'Marketing', 'Infrastructure', 'Office & Tax', 'Other'];
const SETUP_EXPENSE_RECURRING = ['One-time', 'Monthly', 'Yearly'];

/**
 * Adds a simple menu inside Google Sheets after setup.
 */
function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('operateSmartly')
      .addItem('Build / Verify Tabs & Dropdowns', 'setupOperationsSheet')
      .addItem('Reset Sheet with Fresh Sample Data', 'resetOperationsSheetWithDemo')
      .addToUi();
  } catch (e) {
    // Ignore when triggered outside spreadsheet UI context
  }
}

/**
 * Main setup function: creates Clients, Jobs, Payments, and Settings tabs,
 * applies headers, dropdowns, conditional formatting, and sample rows (only if empty).
 */
function setupOperationsSheet() {
  runSheetSetup_(false);
}

/**
 * Optional reset function: clears existing rows on the 4 tabs and reloads fresh sample data.
 */
function resetOperationsSheetWithDemo() {
  runSheetSetup_(true);
}

function runSheetSetup_(overwriteSampleData) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('Open a Google Sheet first, then open Extensions > Apps Script from inside that Sheet.');
  }

  var clientsSheet = ensureConfiguredSheet_(
    ss,
    'Clients',
    [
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
    [100, 160, 170, 210, 150, 150, 110, 120, 260, 120],
    [0, 4, 9],
    overwriteSampleData
  );

  var jobsSheet = ensureConfiguredSheet_(
    ss,
    'Jobs',
    [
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
    [100, 100, 160, 230, 180, 130, 140, 95, 130, 125, 100, 115, 115, 220, 260, 125],
    [0, 1, 11, 12, 15],
    overwriteSampleData
  );

  var paymentsSheet = ensureConfiguredSheet_(
    ss,
    'Payments',
    [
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
    [105, 100, 100, 210, 95, 120, 120, 120, 115, 145, 115, 115, 240],
    [0, 1, 2, 10, 11],
    overwriteSampleData
  );

  var tasksSheet = ensureConfiguredSheet_(
    ss,
    'Tasks',
    [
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
    [100, 260, 100, 105, 120, 105, 105, 250, 120],
    [0, 4, 5, 6, 8],
    overwriteSampleData
  );

  var expensesSheet = ensureConfiguredSheet_(
    ss,
    'Expenses',
    [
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
    [105, 240, 140, 95, 120, 120, 115, 140, 250],
    [0, 5],
    overwriteSampleData
  );

  var settingsSheet = ensureConfiguredSheet_(
    ss,
    'Settings',
    ['Setting', 'Value', 'Description'],
    [220, 300, 380],
    [0, 1],
    overwriteSampleData
  );

  // Order tabs cleanly
  var orderedSheets = [clientsSheet, jobsSheet, paymentsSheet, tasksSheet, expensesSheet, settingsSheet];
  for (var i = 0; i < orderedSheets.length; i++) {
    ss.setActiveSheet(orderedSheets[i]);
    ss.moveActiveSheet(i + 1);
  }

  // Remove empty default Sheet1 if present
  var defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && ss.getSheets().length > 1 && defaultSheet.getLastRow() === 0) {
    try {
      ss.deleteSheet(defaultSheet);
    } catch (e) {
      // Ignore if protected
    }
  }

  // Apply Dropdown Validations (rows 2..500)
  applyDropdownList_(clientsSheet, 7, SETUP_CLIENT_STATUSES, false);
  applyDropdownList_(clientsSheet, 8, SETUP_CLIENT_SOURCES, true);

  applyRangeDropdown_(jobsSheet, 2, clientsSheet.getRange('A2:A500'));
  applyDropdownList_(jobsSheet, 5, SETUP_SERVICE_TYPES, true);
  applyDropdownList_(jobsSheet, 6, SETUP_JOB_STAGES, false);
  applyDropdownList_(jobsSheet, 7, SETUP_TEAM_MEMBERS, true);
  applyDropdownList_(jobsSheet, 8, SETUP_CURRENCIES, false);
  applyDropdownList_(jobsSheet, 10, SETUP_YES_NO, false);
  applyDropdownList_(jobsSheet, 11, SETUP_YES_NO, false);

  applyRangeDropdown_(paymentsSheet, 2, jobsSheet.getRange('A2:A500'));
  applyRangeDropdown_(paymentsSheet, 3, clientsSheet.getRange('A2:A500'));
  applyDropdownList_(paymentsSheet, 5, SETUP_CURRENCIES, false);
  applyDropdownList_(paymentsSheet, 9, SETUP_PAYMENT_STATUSES, false);
  applyDropdownList_(paymentsSheet, 10, SETUP_PAYMENT_METHODS, true);

  applyDropdownList_(tasksSheet, 3, SETUP_TASK_STATUSES, false);
  applyDropdownList_(tasksSheet, 4, SETUP_TASK_PRIORITIES, false);
  applyRangeDropdown_(tasksSheet, 6, clientsSheet.getRange('A2:A500'));
  applyRangeDropdown_(tasksSheet, 7, jobsSheet.getRange('A2:A500'));

  applyDropdownList_(expensesSheet, 3, SETUP_EXPENSE_CATEGORIES, true);
  applyDropdownList_(expensesSheet, 4, SETUP_CURRENCIES, false);
  applyDropdownList_(expensesSheet, 7, SETUP_EXPENSE_RECURRING, false);
  applyDropdownList_(expensesSheet, 8, SETUP_PAYMENT_METHODS, true);

  // Apply Stage & Status Formatting
  applyStageFormatting_(jobsSheet, 6);
  applyPaymentFormatting_(paymentsSheet, 9);

  // Currency number formatting
  jobsSheet.getRange('I2:I500').setNumberFormat('#,##0.00');
  paymentsSheet.getRange('F2:H500').setNumberFormat('#,##0.00');
  expensesSheet.getRange('E2:E500').setNumberFormat('#,##0.00');

  // Seed Sample Data only when empty (or reset requested)
  seedClientsIfEmpty_(clientsSheet);
  seedJobsIfEmpty_(jobsSheet);
  seedPaymentsIfEmpty_(paymentsSheet);
  seedTasksIfEmpty_(tasksSheet);
  seedExpensesIfEmpty_(expensesSheet);
  seedSettingsIfEmpty_(settingsSheet);

  ss.setActiveSheet(jobsSheet);
  SpreadsheetApp.flush();

  try {
    ss.toast('Clients, Jobs, Payments, Tasks, Expenses, and Settings tabs are ready.', 'operateSmartly Setup', 6);
  } catch (e) {
    // Ignore outside UI
  }
  Logger.log('Setup complete: Clients, Jobs, Payments, Tasks, Expenses, and Settings configured.');
}

function ensureConfiguredSheet_(ss, name, headers, widths, textColIndices, clearExistingRows) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }

  if (clearExistingRows && sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, Math.max(sheet.getLastColumn(), headers.length)).clearContent();
  }

  sheet.setFrozenRows(1);
  sheet.setRowHeight(1, 36);

  var headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange.setValues([headers]);
  headerRange
    .setFontFamily('Arial')
    .setFontSize(10)
    .setFontWeight('bold')
    .setBackground('#F5F5F7')
    .setFontColor('#1D1D1F')
    .setVerticalAlignment('middle')
    .setBorder(false, false, true, false, false, false, '#D2D2D7', SpreadsheetApp.BorderStyle.SOLID);

  for (var c = 0; c < widths.length; c++) {
    sheet.setColumnWidth(c + 1, widths[c]);
  }

  for (var t = 0; t < textColIndices.length; t++) {
    sheet.getRange(2, textColIndices[t] + 1, 499, 1).setNumberFormat('@');
  }

  return sheet;
}

function applyDropdownList_(sheet, colIndex, values, allowInvalid) {
  var rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(values, true)
    .setAllowInvalid(Boolean(allowInvalid))
    .build();
  sheet.getRange(2, colIndex, 499, 1).setDataValidation(rule);
}

function applyRangeDropdown_(sheet, colIndex, sourceRange) {
  var rule = SpreadsheetApp.newDataValidation()
    .requireValueInRange(sourceRange, true)
    .setAllowInvalid(true)
    .build();
  sheet.getRange(2, colIndex, 499, 1).setDataValidation(rule);
}

function applyStageFormatting_(sheet, colIndex) {
  var range = sheet.getRange(2, colIndex, 499, 1);
  var palette = [
    ['Enquiry', '#F2F2F7', '#515154'],
    ['Quoted', '#FFF4E5', '#A15C00'],
    ['Confirmed', '#E8F2FF', '#0071E3'],
    ['In progress', '#E8F2FF', '#0051A8'],
    ['Delivered', '#EAF7EE', '#1B7F37'],
    ['Paid', '#DCF4E3', '#146C2E']
  ];
  var rules = palette.map(function(item) {
    return SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo(item[0])
      .setBackground(item[1])
      .setFontColor(item[2])
      .setBold(true)
      .setRanges([range])
      .build();
  });
  sheet.setConditionalFormatRules(rules);
}

function applyPaymentFormatting_(sheet, colIndex) {
  var range = sheet.getRange(2, colIndex, 499, 1);
  var palette = [
    ['Pending', '#F2F2F7', '#515154'],
    ['Partial', '#FFF4E5', '#A15C00'],
    ['Paid', '#EAF7EE', '#1B7F37'],
    ['Overdue', '#FDECEC', '#C92A22'],
    ['Cancelled', '#F2F2F7', '#86868B']
  ];
  var rules = palette.map(function(item) {
    return SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo(item[0])
      .setBackground(item[1])
      .setFontColor(item[2])
      .setBold(true)
      .setRanges([range])
      .build();
  });
  sheet.setConditionalFormatRules(rules);
}

function seedClientsIfEmpty_(sheet) {
  if (sheet.getLastRow() > 1) return;
  var today = formatSetupDate_(0);
  var rows = [
    ['CLI-1001', 'Aarav Sharma', 'Studio Kinetix', 'aarav@studiokinetix.example', '+91 98765 43210', 'Bengaluru, IST', 'Active', 'Referral', 'First retainer client — weekly sync on Fridays.', today],
    ['CLI-1002', 'Maya Lin', 'Vela Digital', 'maya@veladigital.example', '+1 415 555 0148', 'San Francisco, PST', 'Lead', 'Website', 'Interested in product site + AI workflow automation.', today]
  ];
  sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
}

function seedJobsIfEmpty_(sheet) {
  if (sheet.getLastRow() > 1) return;
  var today = formatSetupDate_(0);
  var rows = [
    ['JOB-1001', 'CLI-1001', 'Studio Kinetix', 'Website Redesign & AI Chat Setup', 'Website Building', 'In progress', 'Nishad', 'INR', 45000, 'Yes', 'No', formatSetupDate_(-5), formatSetupDate_(4), 'https://staging.example.com/kinetix', 'Home and pricing sections live on staging.', today],
    ['JOB-1002', 'CLI-1001', 'Studio Kinetix', 'Lead Capture Automation Workflow', 'AI Automations', 'Delivered', 'Nishad', 'INR', 25000, 'Yes', 'No', formatSetupDate_(-14), formatSetupDate_(-2), 'https://kinetix.example.com', 'Handover complete; awaiting final payment.', today],
    ['JOB-1003', 'CLI-1002', 'Vela Digital', 'AI Search Visibility (AEO) Sprint', 'AI Search (AEO & GEO)', 'Quoted', 'Nishad', 'USD', 1200, 'No', 'No', formatSetupDate_(-1), formatSetupDate_(12), '', 'Proposal shared yesterday — follow up tomorrow.', today]
  ];
  sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
}

function seedPaymentsIfEmpty_(sheet) {
  if (sheet.getLastRow() > 1) return;
  var rows = [
    ['PAY-1001', 'JOB-1001', 'CLI-1001', '50% Kickoff Advance', 'INR', 22500, 22500, '=IF(F2="","",MAX(0,N(F2)-N(G2)))', 'Paid', 'UPI', formatSetupDate_(-5), formatSetupDate_(-5), 'Received via UPI.'],
    ['PAY-1002', 'JOB-1002', 'CLI-1001', 'Final Delivery Settlement', 'INR', 25000, 0, '=IF(F3="","",MAX(0,N(F3)-N(G3)))', 'Pending', 'Bank Transfer', formatSetupDate_(-1), '', 'Follow up with invoice link.']
  ];
  sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
}

function seedTasksIfEmpty_(sheet) {
  if (sheet.getLastRow() > 1) return;
  var today = formatSetupDate_(0);
  var rows = [
    ['TSK-1001', 'Follow up with Studio Kinetix on staging sign-off', 'To Do', 'High', today, 'CLI-1001', 'JOB-1001', 'Share staging feedback checklist before Friday sync.', today],
    ['TSK-1002', 'Send payment reminder for Vela Digital proposal & audit', 'To Do', 'Normal', formatSetupDate_(1), 'CLI-1002', 'JOB-1003', 'Confirm discovery call slot.', today]
  ];
  sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
}

function seedExpensesIfEmpty_(sheet) {
  if (sheet.getLastRow() > 1) return;
  var rows = [
    ['EXP-1001', 'Google Workspace & Domain Renewal', 'SaaS & Tools', 'INR', 1650, formatSetupDate_(-8), 'Monthly', 'Card', 'Official workspace email & domain.'],
    ['EXP-1002', 'Cloud Hosting & Automation Credits', 'Infrastructure', 'INR', 2400, formatSetupDate_(-3), 'Monthly', 'UPI', 'Client staging servers and AI API usage.']
  ];
  sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
}

function seedSettingsIfEmpty_(sheet) {
  if (sheet.getLastRow() > 1) return;
  var rows = [
    ['Organization Name', 'operateSmartly', 'Official startup or company name shown on invoices and workspace'],
    ['Tagline / Bio', 'AI, Web & Growth Operations Studio', 'Short one-line description shown on branded invoices'],
    ['Contact Email', 'nishad@operatesmartly.app', 'Official operator email address'],
    ['Phone', '+91 98765 43210', 'Business contact phone / WhatsApp'],
    ['Website', 'https://www.nebulyx.live', 'Official company website URL'],
    ['Address', 'Bengaluru, Karnataka, India', 'Business address printed on official invoices'],
    ['Tax ID / GSTIN', '', 'Optional GSTIN / PAN / Tax registration ID printed on invoices'],
    ['Payment Details / UPI / Bank', 'UPI: nishad@okaxis · Bank: HDFC Current A/C (on request)', 'Payment instructions printed on client invoices'],
    ['Location', 'India', 'Operating city or Remote / Worldwide'],
    ['Primary Currency', 'INR', 'Default reporting currency (INR, USD, EUR, GBP)'],
    ['USD to INR Rate', '85', 'Exchange rate used to combine USD and INR KPIs'],
    ['Tax Label', 'GST', 'Label on invoices (e.g. GST, VAT, Tax)'],
    ['Default Tax %', '0', 'Default tax rate percentage (e.g. 0 or 18)'],
    ['Payment Terms (Days)', '7', 'Default days until payment due date'],
    ['Monthly Revenue Goal', '100000', 'Monthly collected revenue target in primary currency'],
    ['Service Types', SETUP_SERVICE_TYPES.join(', '), 'Editable list of services offered'],
    ['Team Members', 'Nishad', 'Comma-separated list of operators/team members'],
    ['Theme Mode', 'system', 'system, light, or dark'],
    ['App PIN', '', 'Optional 4-6 digit passcode (leave blank to disable)']
  ];
  sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
}

function formatSetupDate_(offsetDays) {
  var dt = new Date(Date.now() + Number(offsetDays || 0) * 86400000);
  var tz = 'Asia/Kolkata';
  try {
    tz = Session.getScriptTimeZone() || tz;
  } catch (e) {
    // Fallback
  }
  try {
    return Utilities.formatDate(dt, tz, 'yyyy-MM-dd');
  } catch (e) {
    var y = dt.getFullYear();
    var m = String(dt.getMonth() + 1);
    if (m.length < 2) m = '0' + m;
    var d = String(dt.getDate());
    if (d.length < 2) d = '0' + d;
    return y + '-' + m + '-' + d;
  }
}
