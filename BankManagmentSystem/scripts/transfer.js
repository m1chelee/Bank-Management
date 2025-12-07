function getLocal(key) {
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : [];
}

function setLocal(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

let accounts = [];
let customers = [];
let transfers = [];

function loadData() {
  accounts = getLocal('accounts').length > 0 ? getLocal('accounts') : getLocal('bank_accounts');
  customers = getLocal('customers').length > 0 ? getLocal('customers') : getLocal('bank_customers');
  transfers = getLocal('transfers').length > 0 ? getLocal('transfers') : getLocal('bank_transfers');
  
  console.log('Loaded accounts:', accounts);
  console.log('Loaded customers:', customers);
}

function loadAccounts() {
  const fromSelect = document.getElementById('from-account');
  const toSelect = document.getElementById('to-account');
  
  if (!fromSelect || !toSelect) return;
  
  fromSelect.innerHTML = '<option value="">-- Select Account --</option>';
  toSelect.innerHTML = '<option value="">-- Select Account --</option>';
  
  if (accounts.length === 0) {
    fromSelect.innerHTML = '<option value="">No accounts available - Create one first</option>';
    toSelect.innerHTML = '<option value="">No accounts available - Create one first</option>';
    fromSelect.disabled = true;
    toSelect.disabled = true;
    return;
  }
  
  accounts.forEach(acc => {
    const custId = acc.customerId || acc.customer_id;
    const customer = customers.find(c => c.id == custId);
    const customerName = customer ? customer.fullName : 'Unknown';
    
    const accNumber = acc.accountNumber || acc.number;
    const optionText = `${customerName} - ${accNumber}`;
    
    fromSelect.add(new Option(optionText, acc.id));
    toSelect.add(new Option(optionText, acc.id));
  });
}

function setupAccountListeners() {
  const fromSelect = document.getElementById('from-account');
  const toSelect = document.getElementById('to-account');
  
  if (fromSelect) {
    fromSelect.addEventListener('change', function() {
      const accountId = this.value;
      const detailsDiv = document.getElementById('from-account-details');
      
      if (!accountId || !detailsDiv) {
        if (detailsDiv) detailsDiv.style.display = 'none';
        return;
      }
      
      const account = accounts.find(a => a.id == accountId);
      if (!account) return;
      
      const custId = account.customerId || account.customer_id;
      const customer = customers.find(c => c.id == custId);
      const accNumber = account.accountNumber || account.number;
      
      if (customer) {
        document.getElementById('from-customer-name').textContent = customer.fullName;
        document.getElementById('from-account-number').textContent = accNumber;
        document.getElementById('from-account-balance').textContent = `$${parseFloat(account.balance || 0).toFixed(2)}`;
        detailsDiv.style.display = 'block';
      }
    });
  }
  
  if (toSelect) {
    toSelect.addEventListener('change', function() {
      const accountId = this.value;
      const detailsDiv = document.getElementById('to-account-details');
      
      if (!accountId || !detailsDiv) {
        if (detailsDiv) detailsDiv.style.display = 'none';
        return;
      }
      
      const account = accounts.find(a => a.id == accountId);
      if (!account) return;
      
      const custId = account.customerId || account.customer_id;
      const customer = customers.find(c => c.id == custId);
      const accNumber = account.accountNumber || account.number;
      const accType = account.accountType || account.type || 'checking';
      
      if (customer) {
        document.getElementById('to-customer-name').textContent = customer.fullName;
        document.getElementById('to-account-number').textContent = accNumber;
        document.getElementById('to-account-type').textContent = accType;
        detailsDiv.style.display = 'block';
      }
    });
  }
}

function showModal(title, message) {
  const existingModal = document.querySelector('.custom-modal');
  if (existingModal) existingModal.remove();
  
  const modal = document.createElement('div');
  modal.className = 'custom-modal';
  modal.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0,0,0,0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10000;
  `;
  
  modal.innerHTML = `
    <div style="background: #1f2937; padding: 24px; border-radius: 12px; max-width: 400px; width: 90%; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.5);">
      <h3 style="margin: 0 0 12px 0; color: #fff; font-size: 1.25rem;">${title}</h3>
      <p style="margin: 0 0 20px 0; color: #d1d5db; line-height: 1.5; white-space: pre-line;">${message}</p>
      <button onclick="this.closest('.custom-modal').remove()" 
              style="background: #3b82f6; color: white; border: none; padding: 10px 24px; border-radius: 6px; cursor: pointer; font-size: 1rem; width: 100%;">
        OK
      </button>
    </div>
  `;
  
  document.body.appendChild(modal);
}

function setupFormSubmit() {
  const form = document.getElementById('transfer-form');
  if (!form) return;
  
  form.addEventListener('submit', function(e) {
    e.preventDefault();
    
    const fromAccountId = document.getElementById('from-account').value;
    const toAccountId = document.getElementById('to-account').value;
    const amount = parseFloat(document.getElementById('amount').value);
    const description = document.getElementById('description').value || 'Money Transfer';
    
    if (!fromAccountId || !toAccountId) {
      showModal('Validation Error', 'Please select both accounts.');
      return;
    }
    
    if (fromAccountId === toAccountId) {
      showModal('Validation Error', 'Cannot transfer to the same account.\nPlease select different accounts.');
      return;
    }
    
    if (isNaN(amount) || amount <= 0) {
      showModal('Validation Error', 'Transfer amount must be greater than $0.00');
      return;
    }
    
    const fromAccount = accounts.find(a => a.id == fromAccountId);
    const toAccount = accounts.find(a => a.id == toAccountId);
    
    if (!fromAccount || !toAccount) {
      showModal('Error', 'One or both accounts not found.');
      return;
    }
    
    const currentBalance = parseFloat(fromAccount.balance || 0);
    if (currentBalance < amount) {
      showModal(
        'Insufficient Balance',
        `Available: $${currentBalance.toFixed(2)}\n\nThe selected account does not have sufficient funds for this transfer.\n\nPlease:\n• Reduce the transfer amount\n• Select a different account with sufficient balance\n• Add funds to this account first`
      );
      return;
    }
    
    fromAccount.balance = (currentBalance - amount).toFixed(2);
    toAccount.balance = (parseFloat(toAccount.balance || 0) + amount).toFixed(2);
    
    const transfer = {
      id: 'TXF' + Date.now(),
      fromAccountId: fromAccountId,
      toAccountId: toAccountId,
      amount: amount.toFixed(2),
      description: description,
      timestamp: new Date().toISOString(),
      reference: 'REF' + Math.random().toString(36).substr(2, 9).toUpperCase()
    };
    
    transfers.push(transfer);
    
    setLocal('accounts', accounts);
    setLocal('bank_accounts', accounts);
    setLocal('transfers', transfers);
    setLocal('bank_transfers', transfers);
    
    const fromCustId = fromAccount.customerId || fromAccount.customer_id;
    const toCustId = toAccount.customerId || toAccount.customer_id;
    const fromCustomer = customers.find(c => c.id == fromCustId);
    const toCustomer = customers.find(c => c.id == toCustId);
    const fromAccNumber = fromAccount.accountNumber || fromAccount.number;
    const toAccNumber = toAccount.accountNumber || toAccount.number;
    
    document.getElementById('success-from-account').textContent = fromAccNumber;
    document.getElementById('success-from-customer').textContent = fromCustomer ? fromCustomer.fullName : 'Unknown';
    document.getElementById('success-to-account').textContent = toAccNumber;
    document.getElementById('success-to-customer').textContent = toCustomer ? toCustomer.fullName : 'Unknown';
    document.getElementById('success-amount').textContent = `$${amount.toFixed(2)}`;
    document.getElementById('success-reference').textContent = transfer.reference;
    document.getElementById('success-timestamp').textContent = new Date(transfer.timestamp).toLocaleString();
    
    form.style.display = 'none';
    document.getElementById('success-section').style.display = 'block';
    window.scrollTo(0, 0);
  });
}

document.addEventListener('DOMContentLoaded', function() {
  console.log('Transfer page initializing...');
  
  loadData();
  
  loadAccounts();
  setupAccountListeners();
  setupFormSubmit();
  
  console.log('Transfer page ready!');
});