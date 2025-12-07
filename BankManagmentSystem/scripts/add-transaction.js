function getLocal(key){ const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : []; }
function setLocal(key,val){ localStorage.setItem(key, JSON.stringify(val)); }

let accountsData = [];
let customersData = [];

function showTransactionSuccessScreen(transaction, customer, account){
  document.getElementById('tx-form').style.display = 'none';
  document.getElementById('success-section').style.display = 'block';
  
  document.getElementById('success-customer').textContent = customer.fullName;
  document.getElementById('success-account').textContent = account.number || account.accountNumber;
  document.getElementById('success-type').textContent = transaction.transaction_type === 'income' ? 'Deposit (Income)' : 'Withdrawal (Expense)';
  document.getElementById('success-description').textContent = transaction.description;
  document.getElementById('success-amount').textContent = '$' + Math.abs(parseFloat(transaction.amount || 0)).toFixed(2);
  document.getElementById('success-source').textContent = transaction.source || 'N/A';
  document.getElementById('success-reference').textContent = transaction.reference_number || 'TRX-' + transaction.id;
  
  window.scrollTo(0, 0);
}

function loadCustomers() {
  console.log('Loading customers...');
  const select = document.getElementById('customer-select');
  
  customersData = getLocal('customers').length > 0 ? getLocal('customers') : getLocal('bank_customers');
  console.log('✓ Customers loaded:', customersData);
  
  if (customersData.length === 0) {
    select.innerHTML = '<option value="">No customers yet - Create one first</option>';
    select.disabled = true;
  } else {
    select.innerHTML = '<option value="">-- Select Customer --</option>' +
      customersData.map(c => `<option value="${c.id}">${c.fullName} (${c.email})</option>`).join('');
    select.disabled = false;
  }
}

function loadAccountsForCustomer(customerId) {
  console.log('Loading accounts for customer:', customerId);
  const select = document.getElementById('account-select');
  
  if (!customerId) {
    select.innerHTML = '<option value="">-- Select Account --</option>';
    select.disabled = true;
    return;
  }
  
  accountsData = getLocal('accounts').length > 0 ? getLocal('accounts') : getLocal('bank_accounts');
  console.log('All accounts:', accountsData);
  
  const filtered = accountsData.filter(a => (a.customer_id == customerId || a.customerId == customerId));
  console.log('Filtered accounts:', filtered);
  
  if (filtered.length === 0) {
    select.innerHTML = '<option value="">No accounts for this customer</option>';
    select.disabled = true;
    return;
  }

  select.innerHTML = '<option value="">-- Select Account --</option>' +
    filtered.map(a => {
      const accNumber = a.number || a.accountNumber;
      const accType = a.type || a.accountType;
      return `<option value="${a.id}">${accNumber} (${accType}) - Balance: $${parseFloat(a.balance || 0).toFixed(2)}</option>`;
    }).join('');
  select.disabled = false;
}

document.addEventListener('DOMContentLoaded', () => {
  console.log('🔧 Initializing transaction page...');
  
  loadCustomers();

  const customerSelect = document.getElementById('customer-select');
  if (customerSelect) {
    customerSelect.addEventListener('change', (e) => {
      loadAccountsForCustomer(e.target.value);
    });
  }

  const form = document.getElementById('tx-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const customerId = document.getElementById('customer-select').value;
      const accountId = document.getElementById('account-select').value;
      const txType = document.querySelector('input[name="tx-type"]:checked').value;
      const description = document.getElementById('description').value;
      let amount = parseFloat(document.getElementById('amount').value);
      const source = document.getElementById('source').value;

      if (!customerId || !accountId || !description || isNaN(amount) || amount <= 0) {
        alert('Please fill all required fields correctly');
        return;
      }

      const submitBtn = form.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Processing...';

      const transactionType = txType === 'deposit' ? 'income' : 'expense';
      
      const account = accountsData.find(a => a.id == accountId);
      if (account) {
        const currentBalance = parseFloat(account.balance || 0);
        if (transactionType === 'income') {
          account.balance = (currentBalance + amount).toFixed(2);
        } else {
          if (currentBalance < amount) {
            alert('Insufficient balance for withdrawal!');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Record Transaction';
            return;
          }
          account.balance = (currentBalance - amount).toFixed(2);
        }
        
        setLocal('accounts', accountsData);
        setLocal('bank_accounts', accountsData);
      }
      
      const transactions = getLocal('transactions').length > 0 ? getLocal('transactions') : getLocal('bank_transactions');
      const result = {
        id: 'TRX' + Date.now(),
        account_id: accountId,
        description,
        amount: transactionType === 'income' ? amount : -amount,
        transaction_type: transactionType,
        source: transactionType === 'income' ? source : 'withdrawal',
        reference_number: 'TRX-' + Date.now(),
        date: new Date().toISOString()
      };
      
      transactions.push(result);
      setLocal('transactions', transactions);
      setLocal('bank_transactions', transactions);
      
      const customer = customersData.find(c => c.id == customerId);
      showTransactionSuccessScreen(result, customer, account);
    });
  }
});