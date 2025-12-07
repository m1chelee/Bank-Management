const API_URL = 'http://localhost:3000/api';

function getLocal(key){ const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : []; }

async function apiFetch(path, opts = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    console.log(`📡 Fetching: ${API_URL + path}`);
    const res = await fetch(API_URL + path, { ...opts, signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) throw new Error(`API error ${res.status}`);
    return await res.json();
  } catch (err) {
    clearTimeout(timeout);
    console.error('❌ Fetch failed:', err.message);
    throw err;
  }
}

let allTransactions = [];

async function loadTransactions() {
  try {
    console.log('Loading transactions from API...');
    allTransactions = await apiFetch('/transactions');
    console.log('✓ Transactions from API:', allTransactions);
    renderTransactions(allTransactions);
  } catch (err) {
    console.error('✗ Error loading transactions from API:', err.message);
    console.log('Trying localStorage...');
    try {
      allTransactions = getLocal('bank_transactions') || [];
      console.log('✓ Transactions from localStorage:', allTransactions);
      renderTransactions(allTransactions);
    } catch (localErr) {
      console.error('✗ Error loading from localStorage:', localErr);
      document.getElementById('transactions-tbody').innerHTML = 
        '<tr><td colspan="8" class="center muted">No transactions found</td></tr>';
    }
  }
}

function renderTransactions(data) {
  const tbody = document.getElementById('transactions-tbody');
  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="center muted">No transactions found</td></tr>';
    return;
  }

  tbody.innerHTML = data.map(t => {
    const isIncome = parseFloat(t.amount) > 0;
    return `
      <tr>
        <td>${new Date(t.date).toLocaleString()}</td>
        <td><strong>${t.account_number || 'N/A'}</strong></td>
        <td>${t.customerName || 'N/A'}</td>
        <td>${t.description}</td>
        <td>${t.source || '-'}</td>
        <td class="amount ${isIncome ? 'positive' : 'expense'}">
          ${isIncome ? '+' : '-'} $${Math.abs(t.amount).toFixed(2)}
        </td>
        <td><span class="badge ${isIncome ? 'success' : 'danger'}">${isIncome ? 'Deposit' : 'Withdraw'}</span></td>
        <td>
          <button class="btn ghost small" onclick="deleteTransaction(${t.id})">Delete</button>
        </td>
      </tr>
    `;
  }).join('');
}

async function deleteTransaction(id) {
  if (!confirm('Delete this transaction?')) return;
  try {
    await apiFetch(`/transactions/${id}`, { method: 'DELETE' });
    loadTransactions();
  } catch (err) {
    alert('Error deleting transaction: ' + err.message);
  }
}

function filterTransactions() {
  const search = document.getElementById('filter-search').value.toLowerCase();
  const type = document.getElementById('filter-type').value;

  let filtered = allTransactions.filter(t => {
    const matchSearch = !search || 
      (t.account_number && t.account_number.toLowerCase().includes(search)) ||
      (t.customerName && t.customerName.toLowerCase().includes(search)) ||
      (t.description && t.description.toLowerCase().includes(search));

    const matchType = !type || (type === 'income' && t.amount > 0) || (type === 'expense' && t.amount < 0);

    return matchSearch && matchType;
  });

  renderTransactions(filtered);
}

document.addEventListener('DOMContentLoaded', () => {
  loadTransactions();

  const searchInput = document.getElementById('filter-search');
  const typeSelect = document.getElementById('filter-type');
  if (searchInput) searchInput.addEventListener('keyup', filterTransactions);
  if (typeSelect) typeSelect.addEventListener('change', filterTransactions);
});
