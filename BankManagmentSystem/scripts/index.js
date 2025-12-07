function getLocal(key){ const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : []; }

function formatCurrency(n){
  return (n>=0?"$":"- $") + Math.abs(n).toFixed(2);
}

function formatDate(date){
  return new Date(date).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function getTodayTransactionCount(transactions){
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return transactions.filter(t => new Date(t.date) >= today).length;
}

function loadDashboard(){
  let customers = [];
  let accounts = [];
  let transactions = [];

  console.log('Loading dashboard data from localStorage...');
  customers = getLocal('customers').length > 0 ? getLocal('customers') : getLocal('bank_customers');
  accounts = getLocal('accounts').length > 0 ? getLocal('accounts') : getLocal('bank_accounts');
  transactions = getLocal('transactions').length > 0 ? getLocal('transactions') : getLocal('bank_transactions');
  console.log('✓ Dashboard data loaded');

  const totalBalance = accounts.reduce((sum, acc) => sum + parseFloat(acc.balance || 0), 0);
  const totalDeposits = transactions.filter(t => t.transaction_type === 'income').reduce((sum, t) => sum + parseFloat(Math.abs(t.amount) || 0), 0);
  const totalWithdrawals = transactions.filter(t => t.transaction_type === 'expense').reduce((sum, t) => sum + parseFloat(Math.abs(t.amount) || 0), 0);
  const totalTransfers = transactions.filter(t => t.source === 'transfer').reduce((sum, t) => sum + parseFloat(Math.abs(t.amount) || 0), 0);
  const todayTransactions = getTodayTransactionCount(transactions);

  document.getElementById('total-customers').textContent = customers.length;
  document.getElementById('total-accounts').textContent = accounts.length;
  document.getElementById('total-balance').textContent = formatCurrency(totalBalance);
  document.getElementById('today-transactions').textContent = todayTransactions;
  document.getElementById('total-deposits').textContent = formatCurrency(totalDeposits);
  document.getElementById('total-withdrawals').textContent = formatCurrency(totalWithdrawals);
  document.getElementById('total-transfers').textContent = formatCurrency(totalTransfers);
  document.getElementById('active-accounts').textContent = accounts.filter(a => a.is_active).length;

  const customersBody = document.getElementById('customers-tbody');
  if(customers.length === 0){
    customersBody.innerHTML = '<tr><td colspan="9" class="center muted">No customers yet</td></tr>';
  } else {
    customersBody.innerHTML = customers.map(c => {
      const customerAccounts = accounts.filter(a => (a.customer_id == c.id || a.customerId == c.id));
      const customerBalance = customerAccounts.reduce((sum, acc) => sum + parseFloat(acc.balance || 0), 0);
      const statusBadge = `<span class="badge ${c.status === 'active' ? 'success' : c.status === 'inactive' ? 'warning' : 'danger'}">${c.status || 'active'}</span>`;
      return `
        <tr>
          <td><strong>#${c.id}</strong></td>
          <td>${c.fullName}</td>
          <td>${c.email}</td>
          <td>${c.phone || 'N/A'}</td>
          <td>${c.account_type || 'personal'}</td>
          <td>${statusBadge}</td>
          <td>${customerAccounts.length}</td>
          <td>${formatCurrency(customerBalance)}</td>
          <td><a href="customers.html" class="btn ghost small">View</a></td>
        </tr>
      `;
    }).join('');
  }

  const accountsBody = document.getElementById('accounts-tbody');
  if(accounts.length === 0){
    accountsBody.innerHTML = '<tr><td colspan="8" class="center muted">No accounts yet</td></tr>';
  } else {
    accountsBody.innerHTML = accounts.map(a => {
      const customer = customers.find(c => c.id == (a.customer_id || a.customerId));
      const balance = parseFloat(a.balance || 0);
      const accNumber = a.number || a.accountNumber;
      const accType = a.type || a.accountType;
      return `
        <tr>
          <td><strong>#${a.id}</strong></td>
          <td><code>${accNumber}</code></td>
          <td>${customer ? customer.fullName : 'Unknown'}</td>
          <td>${accType}</td>
          <td>${formatCurrency(balance)}</td>
          <td>${formatDate(a.created_at)}</td>
          <td><span class="badge ${a.is_active ? 'success' : 'warning'}">${a.is_active ? 'Active' : 'Inactive'}</span></td>
          <td><a href="add-transaction.html" class="btn ghost small">Add Transaction</a></td>
        </tr>
      `;
    }).join('');
  }

  const transactionsBody = document.getElementById('transactions-tbody');
  const recentTx = transactions.slice().reverse().slice(0, 20);
  if(recentTx.length === 0){
    transactionsBody.innerHTML = '<tr><td colspan="8" class="center muted">No transactions yet</td></tr>';
  } else {
    transactionsBody.innerHTML = recentTx.map(t => {
      const account = accounts.find(a => a.id == t.account_id);
      const customer = customers.find(c => c.id == (account?.customer_id || account?.customerId));
      const typeBadge = `<span class="badge ${t.transaction_type === 'income' ? 'success' : 'danger'}">${t.transaction_type}</span>`;
      const accNumber = account ? (account.number || account.accountNumber) : 'N/A';
      return `
        <tr>
          <td>${formatDate(t.date)}</td>
          <td>${customer ? customer.fullName : 'Unknown'}</td>
          <td><code>${accNumber}</code></td>
          <td>${t.description}</td>
          <td>${typeBadge}</td>
          <td>${t.source || 'N/A'}</td>
          <td style="${t.transaction_type === 'income' ? 'color:#059669;font-weight:bold;' : 'color:#ef4444;font-weight:bold;'}">${formatCurrency(Math.abs(t.amount))}</td>
          <td>${t.reference_number || 'N/A'}</td>
        </tr>
      `;
    }).join('');
  }

  const transfersBody = document.getElementById('transfers-tbody');
  const transfersList = getLocal('transfers').length > 0 ? getLocal('transfers') : getLocal('bank_transfers');
  if(transfersList.length === 0){
    transfersBody.innerHTML = '<tr><td colspan="7" class="center muted">No transfers yet</td></tr>';
  } else {
    transfersBody.innerHTML = transfersList.slice().reverse().slice(0, 20).map(t => {
      const fromAccount = accounts.find(a => a.id == t.fromAccountId);
      const toAccount = accounts.find(a => a.id == t.toAccountId);
      const fromCustomer = customers.find(c => c.id == (fromAccount?.customer_id || fromAccount?.customerId));
      const toCustomer = customers.find(c => c.id == (toAccount?.customer_id || toAccount?.customerId));
      const fromAccNumber = fromAccount ? (fromAccount.number || fromAccount.accountNumber) : 'N/A';
      const toAccNumber = toAccount ? (toAccount.number || toAccount.accountNumber) : 'N/A';
      return `
        <tr>
          <td>${formatDate(t.timestamp)}</td>
          <td><code>${fromAccNumber}</code></td>
          <td>${fromCustomer ? fromCustomer.fullName : 'Unknown'}</td>
          <td><code>${toAccNumber}</code></td>
          <td>${toCustomer ? toCustomer.fullName : 'Unknown'}</td>
          <td>${formatCurrency(parseFloat(t.amount))}</td>
          <td>${t.reference || 'N/A'}</td>
        </tr>
      `;
    }).join('');
  }
}

document.addEventListener('DOMContentLoaded', loadDashboard);