const API_URL = '/api';

async function apiFetch(path, opts = {}) {
  try {
    const res = await fetch(API_URL + path, opts);
    if (!res.ok) throw new Error(`API error ${res.status}`);
    return await res.json();
  } catch (err) {
    throw err;
  }
}

async function loadDashboard() {
  try {
    const customers = await apiFetch('/customers');
    document.getElementById('total-customers').textContent = customers.length;

    const accounts = await apiFetch('/accounts');
    document.getElementById('total-accounts').textContent = accounts.length;

    const transactions = await apiFetch('/transactions');
    const totalBalance = transactions.reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);
    document.getElementById('total-balance').textContent = '$' + totalBalance.toFixed(2);

    const today = new Date().toDateString();
    const todayTx = transactions.filter(t => new Date(t.date).toDateString() === today);
    document.getElementById('today-transactions').textContent = todayTx.length;

    const customersList = document.getElementById('customers-list');
    if (customers.length === 0) {
      customersList.innerHTML = '<li class="center muted">No customers yet</li>';
    } else {
      customersList.innerHTML = customers.slice(0, 5).map(c => `
        <li class="tx-item">
          <div class="tx-left">
            <div class="tx-desc">${c.fullName}</div>
            <div class="tx-meta">${c.email}</div>
          </div>
        </li>
      `).join('');
    }

    const accountsList = document.getElementById('accounts-list');
    if (accounts.length === 0) {
      accountsList.innerHTML = '<li class="center muted">No accounts yet</li>';
    } else {
      accountsList.innerHTML = accounts.slice(0, 5).map(a => {
        const balance = transactions.filter(t => t.account_id === a.id).reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);
        return `
          <li class="tx-item">
            <div class="tx-left">
              <div class="tx-desc">${a.number}</div>
              <div class="tx-meta">${a.customerName || 'N/A'}</div>
            </div>
            <div class="tx-amount positive">$${balance.toFixed(2)}</div>
          </li>
        `;
      }).join('');
    }

    const transactionsList = document.getElementById('transactions-list');
    if (transactions.length === 0) {
      transactionsList.innerHTML = '<li class="center muted">No transactions yet</li>';
    } else {
      transactionsList.innerHTML = transactions.slice(0, 10).map(t => {
        const isIncome = parseFloat(t.amount) > 0;
        return `
          <li class="tx-item">
            <div class="tx-left">
              <div class="tx-desc">${t.description}</div>
              <div class="tx-meta">${t.account_number || 'N/A'} • ${new Date(t.date).toLocaleString()}</div>
            </div>
            <div class="tx-amount ${isIncome ? 'income' : 'expense'}">
              ${isIncome ? '+' : '-'} $${Math.abs(t.amount).toFixed(2)}
            </div>
          </li>
        `;
      }).join('');
    }
  } catch (err) {
    console.error('Failed to load dashboard:', err);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadDashboard();
  setInterval(loadDashboard, 30000);
});
