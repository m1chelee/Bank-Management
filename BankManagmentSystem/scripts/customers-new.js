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

async function loadCustomers() {
  try {
    const customers = await apiFetch('/customers');
    const accounts = await apiFetch('/accounts');
    const transactions = await apiFetch('/transactions');

    const tbody = document.getElementById('customers-tbody');
    if (customers.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="center muted">No customers yet</td></tr>';
      return;
    }

    tbody.innerHTML = customers.map(c => {
      const custAccounts = accounts.filter(a => a.customer_id === c.id);
      const balance = transactions
        .filter(t => custAccounts.some(a => a.id === t.account_id))
        .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

      return `
        <tr>
          <td>${c.fullName}</td>
          <td>${c.email}</td>
          <td>${custAccounts.length}</td>
          <td class="amount">$${balance.toFixed(2)}</td>
          <td>${new Date(c.created_at).toLocaleDateString()}</td>
          <td>
            <button class="btn ghost small" onclick="editCustomer(${c.id})">Edit</button>
            <button class="btn ghost small" onclick="deleteCustomer(${c.id})">Delete</button>
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.error('Error loading customers:', err);
  }
}

async function loadCustomersForForm() {
  try {
    const customers = await apiFetch('/customers');
    const select = document.getElementById('form-customer');
    if (select) {
      select.innerHTML = '<option value="">-- Select Customer --</option>' +
        customers.map(c => `<option value="${c.id}">${c.fullName}</option>`).join('');
    }
  } catch (err) {
    console.error('Error loading customers:', err);
  }
}

function showAddForm() {
  document.getElementById('customer-form-section').classList.remove('hidden');
  document.getElementById('customers-list-section').classList.add('hidden');
  document.getElementById('form-title').textContent = 'Add New Customer';
  document.getElementById('form-submit-btn').textContent = 'Create Customer';
  document.getElementById('customer-form').reset();
  document.getElementById('form-customer-id').value = '';
  loadCustomersForForm();
}

function cancelForm() {
  document.getElementById('customer-form-section').classList.add('hidden');
  document.getElementById('customers-list-section').classList.remove('hidden');
}

async function deleteCustomer(id) {
  if (!confirm('Delete this customer and all related accounts?')) return;
  try {
    await apiFetch(`/customers/${id}`, { method: 'DELETE' });
    loadCustomers();
  } catch (err) {
    alert('Error deleting customer: ' + err.message);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  if (params.get('action') === 'add') {
    showAddForm();
  } else {
    loadCustomers();
  }

  const form = document.getElementById('customer-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('form-customer-id').value;
      const payload = {
        fullName: document.getElementById('form-fullname').value,
        email: document.getElementById('form-email').value
      };

      try {
        if (id) {
          await apiFetch(`/customers/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        } else {
          await apiFetch('/customers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        }
        cancelForm();
        loadCustomers();
      } catch (err) {
        alert('Error saving customer: ' + err.message);
      }
    });
  }
});
