const API_URL = 'http://localhost:3000/api';

function getLocal(key){ const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : []; }
function setLocal(key,val){ localStorage.setItem(key, JSON.stringify(val)); }

function generateIBAN(){
  const checkDigits = String(Math.floor(Math.random() * 100)).padStart(2, '0');
  const bankCode = '001234';
  const accountSeq = String(Math.floor(Math.random() * 100000000)).padStart(8, '0');
  const suffix = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  return `US${checkDigits}${bankCode}${accountSeq}${suffix}`;
}

async function apiFetch(path, opts = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(API_URL + path, { ...opts, signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) throw new Error(`API error ${res.status}`);
    return await res.json();
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
}

async function loadAccounts() {
  try {
    console.log('Loading accounts from API...');
    const accounts = await apiFetch('/accounts');
    console.log('✓ Accounts from API:', accounts);

    const tbody = document.getElementById('accounts-tbody');
    if (accounts.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="center muted">No accounts yet</td></tr>';
      return;
    }

    tbody.innerHTML = accounts.map(a => {
      const balance = parseFloat(a.balance || 0);
      const accountType = (a.type || 'checking').charAt(0).toUpperCase() + (a.type || 'checking').slice(1);

      return `
        <tr>
          <td><strong>${a.number}</strong></td>
          <td>${a.customerName || 'N/A'}</td>
          <td>${accountType}</td>
          <td class="amount positive">$${balance.toFixed(2)}</td>
          <td>${new Date(a.created_at).toLocaleDateString()}</td>
          <td>
            <button class="btn ghost small" onclick="editAccount(${a.id})">Edit</button>
            <button class="btn ghost small" onclick="deleteAccount('${a.id}')">Delete</button>
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.error('✗ Error loading accounts from API:', err.message);
    console.log('Trying localStorage...');
    try {
      const accounts = getLocal('bank_accounts') || [];
      console.log('✓ Accounts from localStorage:', accounts);
      const tbody = document.getElementById('accounts-tbody');
      if (accounts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="center muted">No accounts yet</td></tr>';
        return;
      }

      tbody.innerHTML = accounts.map(a => {
        const balance = parseFloat(a.balance || 0);
        const accountType = (a.type || 'checking').charAt(0).toUpperCase() + (a.type || 'checking').slice(1);

        return `
          <tr>
            <td><strong>${a.number}</strong></td>
            <td>${a.customerName || 'N/A'}</td>
            <td>${accountType}</td>
            <td class="amount positive">$${balance.toFixed(2)}</td>
            <td>${new Date(a.created_at).toLocaleDateString()}</td>
            <td>
              <button class="btn ghost small" onclick="editAccount('${a.id}')">Edit</button>
              <button class="btn ghost small" onclick="deleteAccount('${a.id}')">Delete</button>
            </td>
          </tr>
        `;
      }).join('');
    } catch (localErr) {
      console.error('✗ Error loading from localStorage:', localErr);
      const tbody = document.getElementById('accounts-tbody');
      tbody.innerHTML = '<tr><td colspan="6" class="center muted">No accounts found</td></tr>';
    }
  }
}

async function loadCustomersForForm() {
  try {
    const customers = await apiFetch('/customers');
    const select = document.getElementById('form-customer');
    if (select) {
      select.innerHTML = '<option value="">-- Select Customer --</option>' +
        customers.map(c => `<option value="${c.id}">${c.fullName}</option>`).join('');
      
      select.addEventListener('change', () => {
        if(select.value){
          const customer = customers.find(c => c.id == select.value);
          if(customer) showCustomerDetails(customer);
        } else {
          hideCustomerDetails();
        }
      });
    }
  } catch (err) {
    console.error('Error loading customers:', err);
  }
}

function showCustomerDetails(customer) {
  document.getElementById('customer-details-box').style.display = 'block';
  document.getElementById('detail-fullname').textContent = customer.fullName;
  document.getElementById('detail-email').textContent = customer.email;
  document.getElementById('detail-phone').textContent = customer.phone || 'N/A';
  document.getElementById('detail-address').textContent = (customer.address ? customer.address + ', ' + (customer.city || '') : 'N/A');
  document.getElementById('detail-account-type').textContent = customer.account_type || 'N/A';
  
  const statusSpan = document.getElementById('detail-status');
  const status = customer.status || 'active';
  statusSpan.textContent = status.charAt(0).toUpperCase() + status.slice(1);
  if(status === 'active') statusSpan.style.background = '#d1fae5';
  else if(status === 'inactive') statusSpan.style.background = '#fef3c7';
  else statusSpan.style.background = '#fee2e2';
  
  document.getElementById('form-account-number').value = generateIBAN();
}

function hideCustomerDetails() {
  document.getElementById('customer-details-box').style.display = 'none';
  document.getElementById('form-account-number').value = '';
}

function showAddForm() {
  document.getElementById('account-form-section').classList.remove('hidden');
  document.getElementById('accounts-list-section').classList.add('hidden');
  document.getElementById('form-title').textContent = 'Create New Account';
  document.getElementById('account-form').reset();
  loadCustomersForForm();
}

function cancelForm() {
  document.getElementById('account-form-section').classList.add('hidden');
  document.getElementById('accounts-list-section').classList.remove('hidden');
}

async function deleteAccount(id) {
  if (!confirm('Delete this account? This action cannot be undone.')) return;
  
  try {
    console.log('Attempting to delete account via API:', id);
    await apiFetch(`/accounts/${id}`, { method: 'DELETE' });
    console.log('✓ Account deleted via API');
    loadAccounts();
  } catch (err) {
    console.error('✗ API delete failed, using localStorage:', err.message);
    
    let accounts = getLocal('bank_accounts') || [];
    const originalLength = accounts.length;
    accounts = accounts.filter(a => a.id != id);
    
    if (accounts.length < originalLength) {
      setLocal('bank_accounts', accounts);
      setLocal('accounts', accounts);
      console.log('✓ Account deleted from localStorage');
      loadAccounts();
    } else {
      alert('Account not found');
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  if (params.get('action') === 'add') {
    showAddForm();
  } else {
    loadAccounts();
  }

  const form = document.getElementById('account-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        customerId: parseInt(document.getElementById('form-customer').value),
        number: document.getElementById('form-account-number').value,
        type: document.getElementById('form-account-type').value
      };

      try {
        await apiFetch('/accounts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        cancelForm();
        loadAccounts();
      } catch (err) {
        alert('Error saving account: ' + err.message);
      }
    });
  }
});