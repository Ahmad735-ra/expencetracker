/**
 * SpendWise - Modern Expense Tracker
 * Core Application Logic, Backend API Sync & DOM Rendering
 */

const API_BASE_URL = 'http://127.0.0.1:8001/api/transactions';

// Category metadata: icons, colors, background styling
const CATEGORY_META = {
  'Food & Dining': {
    icon: 'fa-utensils',
    bg: 'rgba(249, 115, 22, 0.14)',
    color: '#EA580C'
  },
  'Salary & Wages': {
    icon: 'fa-briefcase',
    bg: 'rgba(16, 185, 129, 0.14)',
    color: '#059669'
  },
  'Housing & Rent': {
    icon: 'fa-house',
    bg: 'rgba(59, 130, 246, 0.14)',
    color: '#2563EB'
  },
  'Shopping': {
    icon: 'fa-bag-shopping',
    bg: 'rgba(236, 72, 153, 0.14)',
    color: '#DB2777'
  },
  'Transportation': {
    icon: 'fa-car',
    bg: 'rgba(14, 165, 233, 0.14)',
    color: '#0284C7'
  },
  'Utilities & Bills': {
    icon: 'fa-bolt',
    bg: 'rgba(234, 179, 8, 0.16)',
    color: '#CA8A04'
  },
  'Entertainment': {
    icon: 'fa-film',
    bg: 'rgba(168, 85, 247, 0.14)',
    color: '#9333EA'
  },
  'Health & Medical': {
    icon: 'fa-notes-medical',
    bg: 'rgba(239, 68, 68, 0.14)',
    color: '#DC2626'
  },
  'Investment & Freelance': {
    icon: 'fa-chart-line',
    bg: 'rgba(20, 184, 166, 0.14)',
    color: '#0D9488'
  },
  'Other': {
    icon: 'fa-shapes',
    bg: 'rgba(100, 116, 139, 0.14)',
    color: '#475569'
  }
};

// Initial sample data for demo loading
const SAMPLE_TRANSACTIONS = [
  {
    title: 'Monthly Salary Deposit',
    amount: 3200.00,
    type: 'income',
    category: 'Salary & Wages',
    date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  },
  {
    title: 'Apartment Rent',
    amount: 950.00,
    type: 'expense',
    category: 'Housing & Rent',
    date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  },
  {
    title: 'Supermarket Groceries',
    amount: 142.50,
    type: 'expense',
    category: 'Food & Dining',
    date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  },
  {
    title: 'Freelance UI/UX Project',
    amount: 450.00,
    type: 'income',
    category: 'Investment & Freelance',
    date: new Date().toISOString().split('T')[0]
  },
  {
    title: 'Electricity & Internet Bill',
    amount: 88.00,
    type: 'expense',
    category: 'Utilities & Bills',
    date: new Date().toISOString().split('T')[0]
  }
];

// App State
const state = {
  transactions: [],
  filterCategory: 'all',
  filterType: 'all',
  searchQuery: '',
  sortOrder: 'date-desc',
  currency: '$',
  theme: 'light'
};

// DOM Selectors
const DOM = {
  totalBalance: document.getElementById('totalBalance'),
  totalIncome: document.getElementById('totalIncome'),
  totalExpenses: document.getElementById('totalExpenses'),
  incomeCount: document.getElementById('incomeCount'),
  expenseCount: document.getElementById('expenseCount'),
  balanceStatusText: document.getElementById('balanceStatusText'),
  savingsBadge: document.getElementById('savingsBadge'),
  totalRecordsCount: document.getElementById('totalRecordsCount'),

  form: document.getElementById('transactionForm'),
  titleInput: document.getElementById('transTitle'),
  amountInput: document.getElementById('transAmount'),
  categorySelect: document.getElementById('transCategory'),
  dateInput: document.getElementById('transDate'),
  typeInputs: document.querySelectorAll('input[name="transactionType"]'),
  formCurrencyPrefix: document.getElementById('formCurrencyPrefix'),
  titleError: document.getElementById('titleError'),
  amountError: document.getElementById('amountError'),
  categoryError: document.getElementById('categoryError'),
  dateError: document.getElementById('dateError'),

  transactionList: document.getElementById('transactionList'),
  emptyState: document.getElementById('emptyState'),
  emptyStateTitle: document.getElementById('emptyStateTitle'),
  emptyStateText: document.getElementById('emptyStateText'),
  searchInput: document.getElementById('searchInput'),
  clearSearchBtn: document.getElementById('clearSearchBtn'),
  tabBtns: document.querySelectorAll('.tab-btn'),
  categoryFilter: document.getElementById('categoryFilter'),
  sortFilter: document.getElementById('sortFilter'),

  currencySelect: document.getElementById('currencySelect'),
  themeToggleBtn: document.getElementById('themeToggleBtn'),
  fillSampleBtn: document.getElementById('fillSampleBtn'),
  emptyLoadSampleBtn: document.getElementById('emptyLoadSampleBtn'),
  clearAllBtn: document.getElementById('clearAllBtn'),
  toastContainer: document.getElementById('toastContainer'),
  currentYear: document.getElementById('currentYear')
};

// ==========================================================================
// Initialization
// ==========================================================================
async function init() {
  if (DOM.currentYear) {
    DOM.currentYear.textContent = new Date().getFullYear();
  }

  const todayStr = new Date().toISOString().split('T')[0];
  DOM.dateInput.value = todayStr;

  loadStoredPreferences();
  setupEventListeners();
  await fetchTransactionsFromBackend();
  render();
}

// ==========================================================================
// Preferences & Backend API Sync
// ==========================================================================
function loadStoredPreferences() {
  const savedCurrency = localStorage.getItem('spendwise_currency');
  if (savedCurrency) {
    state.currency = savedCurrency;
    DOM.currencySelect.value = savedCurrency;
    DOM.formCurrencyPrefix.textContent = savedCurrency;
  }

  const savedTheme = localStorage.getItem('spendwise_theme') || 'light';
  state.theme = savedTheme;
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcon(savedTheme);
}

function normalizeTransaction(row) {
  return {
    id: row.id,
    title: row.title,
    amount: Number(row.amount) || 0,
    type: row.tx_type || row.type || 'expense',
    category: row.category || 'Other',
    date: row.tx_date || row.date || ''
  };
}

async function fetchTransactionsFromBackend() {
  try {
    const res = await fetch(API_BASE_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const rows = Array.isArray(data.transactions) ? data.transactions : [];
    state.transactions = rows.map(normalizeTransaction);
    localStorage.setItem('expense_tracker_data', JSON.stringify(state.transactions));
  } catch (err) {
    console.warn('Backend unreachable, using cached data:', err);
    const rawData = localStorage.getItem('expense_tracker_data');
    if (rawData) {
      try {
        state.transactions = JSON.parse(rawData).map(normalizeTransaction);
      } catch (_) {
        state.transactions = [];
      }
    }
    showToast('Backend API se rabta nahi ho saka; server check karein.', 'danger');
  }
}

async function createTransactionOnBackend(tx) {
  const res = await fetch(API_BASE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tx_type: tx.type,
      title: tx.title,
      amount: tx.amount,
      category: tx.category,
      tx_date: tx.date
    })
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || `HTTP ${res.status}`);
  }
  const created = await res.json();
  return normalizeTransaction(created);
}

async function deleteTransactionOnBackend(id) {
  const res = await fetch(`${API_BASE_URL}/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
}

// ==========================================================================
// Event Listeners
// ==========================================================================
function setupEventListeners() {
  DOM.form.addEventListener('submit', handleAddTransaction);

  DOM.titleInput.addEventListener('input', () => {
    DOM.titleError.textContent = '';
  });
  DOM.amountInput.addEventListener('input', () => {
    DOM.amountError.textContent = '';
  });
  DOM.categorySelect.addEventListener('change', () => {
    DOM.categoryError.textContent = '';
  });
  DOM.dateInput.addEventListener('input', () => {
    DOM.dateError.textContent = '';
  });

  DOM.tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      DOM.tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.filterType = btn.dataset.filterType;
      render();
    });
  });

  DOM.categoryFilter.addEventListener('change', (e) => {
    state.filterCategory = e.target.value;
    render();
  });

  DOM.sortFilter.addEventListener('change', (e) => {
    state.sortOrder = e.target.value;
    render();
  });

  DOM.searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value.trim().toLowerCase();
    DOM.clearSearchBtn.style.display = state.searchQuery ? 'block' : 'none';
    render();
  });

  DOM.clearSearchBtn.addEventListener('click', () => {
    DOM.searchInput.value = '';
    state.searchQuery = '';
    DOM.clearSearchBtn.style.display = 'none';
    render();
    DOM.searchInput.focus();
  });

  DOM.currencySelect.addEventListener('change', (e) => {
    state.currency = e.target.value;
    DOM.formCurrencyPrefix.textContent = state.currency;
    localStorage.setItem('spendwise_currency', state.currency);
    render();
    showToast(`Currency changed to ${state.currency}`, 'info');
  });

  DOM.themeToggleBtn.addEventListener('click', toggleTheme);
  DOM.fillSampleBtn.addEventListener('click', handleLoadDemoData);
  DOM.emptyLoadSampleBtn.addEventListener('click', handleLoadDemoData);
  DOM.clearAllBtn.addEventListener('click', handleClearAll);

  DOM.transactionList.addEventListener('click', (e) => {
    const deleteBtn = e.target.closest('.delete-btn');
    if (deleteBtn) {
      const id = deleteBtn.getAttribute('data-id');
      handleDeleteTransaction(id);
    }
  });
}

// ==========================================================================
// Theme Management
// ==========================================================================
function toggleTheme() {
  state.theme = state.theme === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', state.theme);
  localStorage.setItem('spendwise_theme', state.theme);
  updateThemeIcon(state.theme);
  showToast(`Switched to ${state.theme} mode`, 'info');
}

function updateThemeIcon(theme) {
  const icon = DOM.themeToggleBtn.querySelector('i');
  if (theme === 'dark') {
    icon.className = 'fa-solid fa-sun';
    DOM.themeToggleBtn.title = 'Switch to Light Mode';
  } else {
    icon.className = 'fa-solid fa-moon';
    DOM.themeToggleBtn.title = 'Switch to Dark Mode';
  }
}

// ==========================================================================
// Core Business Logic: Add, Delete, Clear
// ==========================================================================
async function handleAddTransaction(e) {
  e.preventDefault();

  DOM.titleError.textContent = '';
  DOM.amountError.textContent = '';
  DOM.categoryError.textContent = '';
  DOM.dateError.textContent = '';

  const title = DOM.titleInput.value.trim();
  const rawAmount = parseFloat(DOM.amountInput.value);
  const category = DOM.categorySelect.value;
  const date = DOM.dateInput.value;
  const typeChecked = document.querySelector('input[name="transactionType"]:checked');
  const type = typeChecked ? typeChecked.value : 'expense';

  let isValid = true;

  if (!title) {
    DOM.titleError.textContent = 'Please provide a transaction title.';
    isValid = false;
  }

  if (isNaN(rawAmount) || rawAmount <= 0) {
    DOM.amountError.textContent = 'Amount must be greater than 0.';
    isValid = false;
  }

  if (!category) {
    DOM.categoryError.textContent = 'Please choose a category.';
    isValid = false;
  }

  if (!date) {
    DOM.dateError.textContent = 'Please select a date.';
    isValid = false;
  }

  if (!isValid) return;

  const roundedAmount = Math.round(rawAmount * 100) / 100;

  try {
    const savedTx = await createTransactionOnBackend({
      title,
      amount: roundedAmount,
      type,
      category,
      date
    });

    state.transactions.unshift(savedTx);
    localStorage.setItem('expense_tracker_data', JSON.stringify(state.transactions));

    DOM.form.reset();
    DOM.dateInput.value = new Date().toISOString().split('T')[0];
    const defaultExpenseRadio = document.querySelector('input[name="transactionType"][value="expense"]');
    if (defaultExpenseRadio) defaultExpenseRadio.checked = true;

    render();
    showToast(`Added "${title}" (${type === 'income' ? '+' : '-'}${formatCurrency(savedTx.amount)})`, 'success');
  } catch (err) {
    console.error('Failed to add transaction:', err);
    showToast('Database mein transaction save nahi ho saki.', 'danger');
  }
}

async function handleDeleteTransaction(id) {
  const target = state.transactions.find(tx => String(tx.id) === String(id));
  if (!target) return;

  try {
    await deleteTransactionOnBackend(target.id);
    state.transactions = state.transactions.filter(tx => String(tx.id) !== String(id));
    localStorage.setItem('expense_tracker_data', JSON.stringify(state.transactions));
    render();
    showToast(`Deleted "${target.title}"`, 'danger');
  } catch (err) {
    console.error('Failed to delete transaction:', err);
    showToast('Database se transaction delete nahi ho saki.', 'danger');
  }
}

async function handleClearAll() {
  if (state.transactions.length === 0) {
    showToast('No transactions to clear.', 'info');
    return;
  }

  const confirmed = window.confirm('Are you sure you want to delete all transactions? This action cannot be undone.');
  if (!confirmed) return;

  try {
    await Promise.all(state.transactions.map(tx => deleteTransactionOnBackend(tx.id)));
    state.transactions = [];
    localStorage.setItem('expense_tracker_data', JSON.stringify(state.transactions));
    render();
    showToast('All transactions cleared.', 'danger');
  } catch (err) {
    console.error('Failed to clear all transactions:', err);
    await fetchTransactionsFromBackend();
    render();
    showToast('Sab transactions clear karte waqt masla aaya.', 'danger');
  }
}

async function handleLoadDemoData() {
  try {
    for (const sample of SAMPLE_TRANSACTIONS) {
      await createTransactionOnBackend(sample);
    }
    await fetchTransactionsFromBackend();
    render();
    showToast('Demo data saved to database!', 'success');
  } catch (err) {
    console.error('Failed to load demo data:', err);
    showToast('Demo data database mein save nahi ho saka.', 'danger');
  }
}

// ==========================================================================
// Financial Calculations
// ==========================================================================
function calculateSummary() {
  let totalIncome = 0;
  let totalExpenses = 0;
  let incomeTxCount = 0;
  let expenseTxCount = 0;

  state.transactions.forEach(tx => {
    const val = Number(tx.amount) || 0;
    if (tx.type === 'income') {
      totalIncome += val;
      incomeTxCount++;
    } else {
      totalExpenses += val;
      expenseTxCount++;
    }
  });

  const netBalance = totalIncome - totalExpenses;

  return {
    netBalance,
    totalIncome,
    totalExpenses,
    incomeTxCount,
    expenseTxCount
  };
}

function formatCurrency(amount) {
  const formattedNumber = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return `${state.currency}${formattedNumber}`;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

// ==========================================================================
// Filtering & Sorting
// ==========================================================================
function getFilteredAndSortedTransactions() {
  let list = [...state.transactions];

  if (state.filterType !== 'all') {
    list = list.filter(item => item.type === state.filterType);
  }

  if (state.filterCategory !== 'all') {
    list = list.filter(item => item.category === state.filterCategory);
  }

  if (state.searchQuery) {
    list = list.filter(item => {
      const matchTitle = item.title.toLowerCase().includes(state.searchQuery);
      const matchCategory = item.category.toLowerCase().includes(state.searchQuery);
      const matchAmount = item.amount.toString().includes(state.searchQuery);
      return matchTitle || matchCategory || matchAmount;
    });
  }

  list.sort((a, b) => {
    if (state.sortOrder === 'date-desc') {
      return new Date(b.date) - new Date(a.date);
    } else if (state.sortOrder === 'date-asc') {
      return new Date(a.date) - new Date(b.date);
    } else if (state.sortOrder === 'amount-desc') {
      return b.amount - a.amount;
    } else if (state.sortOrder === 'amount-asc') {
      return a.amount - b.amount;
    }
    return 0;
  });

  return list;
}

// ==========================================================================
// DOM Rendering
// ==========================================================================
function render() {
  const summary = calculateSummary();

  const isNegative = summary.netBalance < 0;
  DOM.totalBalance.textContent = `${isNegative ? '-' : ''}${formatCurrency(summary.netBalance)}`;
  DOM.totalIncome.textContent = formatCurrency(summary.totalIncome);
  DOM.totalExpenses.textContent = formatCurrency(summary.totalExpenses);

  DOM.incomeCount.textContent = `${summary.incomeTxCount} transaction${summary.incomeTxCount === 1 ? '' : 's'}`;
  DOM.expenseCount.textContent = `${summary.expenseTxCount} transaction${summary.expenseTxCount === 1 ? '' : 's'}`;

  if (summary.netBalance > 0) {
    DOM.balanceStatusText.innerHTML = '<i class="fa-solid fa-arrow-trend-up"></i> Positive Cashflow (+ Net Savings)';
  } else if (summary.netBalance < 0) {
    DOM.balanceStatusText.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Negative Cashflow (Expenses exceed Income)';
  } else {
    DOM.balanceStatusText.innerHTML = '<i class="fa-solid fa-scale-balanced"></i> Balanced cash flow ($0.00)';
  }

  DOM.totalRecordsCount.textContent = state.transactions.length;

  const filteredList = getFilteredAndSortedTransactions();

  if (filteredList.length === 0) {
    DOM.transactionList.innerHTML = '';
    DOM.emptyState.style.display = 'flex';

    if (state.transactions.length === 0) {
      DOM.emptyStateTitle.textContent = 'No Transactions Yet';
      DOM.emptyStateText.textContent = 'Add your first income or expense from the form on the left, or click below to load demo data.';
      DOM.emptyLoadSampleBtn.style.display = 'inline-flex';
    } else {
      DOM.emptyStateTitle.textContent = 'No Matches Found';
      DOM.emptyStateText.textContent = 'Try adjusting your search query, type filter, or category selector.';
      DOM.emptyLoadSampleBtn.style.display = 'none';
    }
  } else {
    DOM.emptyState.style.display = 'none';
    DOM.transactionList.innerHTML = filteredList.map(tx => {
      const isIncome = tx.type === 'income';
      const meta = CATEGORY_META[tx.category] || CATEGORY_META['Other'];
      const sign = isIncome ? '+' : '-';
      const formattedAmt = `${sign} ${formatCurrency(tx.amount)}`;
      const amountClass = isIncome ? 'income' : 'expense';
      const readableDate = formatDate(tx.date);

      return `
        <li class="trans-item" data-id="${escapeHtml(tx.id)}">
          <div class="trans-left">
            <div class="trans-cat-badge" style="background-color: ${meta.bg}; color: ${meta.color};">
              <i class="fa-solid ${meta.icon}"></i>
            </div>
            <div class="trans-details">
              <span class="trans-title" title="${escapeHtml(tx.title)}">${escapeHtml(tx.title)}</span>
              <div class="trans-meta">
                <span class="trans-category-tag">${escapeHtml(tx.category)}</span>
                <span>&bull;</span>
                <span>${readableDate}</span>
              </div>
            </div>
          </div>
          <div class="trans-right">
            <span class="trans-amount ${amountClass}">${formattedAmt}</span>
            <button class="delete-btn" data-id="${escapeHtml(tx.id)}" title="Delete Transaction" aria-label="Delete ${escapeHtml(tx.title)}">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        </li>
      `;
    }).join('');
  }
}

function escapeHtml(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ==========================================================================
// Toast Notification System
// ==========================================================================
function showToast(message, type = 'info') {
  if (!DOM.toastContainer) return;

  const toast = document.createElement('div');
  toast.className = 'toast';

  let iconHtml = '<i class="fa-solid fa-circle-info toast-icon-info"></i>';
  if (type === 'success') {
    iconHtml = '<i class="fa-solid fa-circle-check toast-icon-success"></i>';
  } else if (type === 'danger') {
    iconHtml = '<i class="fa-solid fa-circle-xmark toast-icon-danger"></i>';
  }

  toast.innerHTML = `
    ${iconHtml}
    <span>${escapeHtml(message)}</span>
  `;

  DOM.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3000);
}

document.addEventListener('DOMContentLoaded', init);