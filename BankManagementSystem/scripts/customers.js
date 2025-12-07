let customersData = [];

function getLocal(key){ const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : []; }
function setLocal(key,val){ localStorage.setItem(key, JSON.stringify(val)); }

function loadCustomers(){
  console.log('Loading customers from localStorage...');
  customersData = getLocal('customers').length > 0 ? getLocal('customers') : getLocal('bank_customers');
  console.log('✓ Customers loaded:', customersData);
  renderCustomers();
}

function renderCustomers(){
  const el = document.getElementById('customers-tbody') || document.getElementById('customer-list');
  if(!el) return;
  el.innerHTML = '';
  if(customersData.length===0){ 
    el.innerHTML = '<tr><td colspan="6" class="center muted">No customers yet. Click the button above to add one.</td></tr>'; 
    return; 
  }

  customersData.forEach(c=>{
    const tr = document.createElement('tr');
    const created = c.created_at ? new Date(c.created_at).toLocaleDateString() : '-';
    const status = (c.status || 'active').charAt(0).toUpperCase() + (c.status || 'active').slice(1);
    tr.innerHTML = `
      <td><strong>#${c.id}</strong></td>
      <td>${c.fullName}</td>
      <td>${c.email}</td>
      <td><span class="badge ${c.status==='active'?'success':'warning'}">${status}</span></td>
      <td>${created}</td>
      <td>
        <button class="btn small primary" onclick="goToAddAccount('${c.id}')">+ Account</button>
        <button class="btn small" onclick="editCustomer('${c.id}')">Edit</button>
        <button class="btn small" onclick="deleteCustomer('${c.id}')">Delete</button>
      </td>
    `;
    el.appendChild(tr);
  });
}

function goToAddAccount(customerId){
  window.location.href = 'add-account.html?customerId='+customerId;
}

function editCustomer(id){
  const c = customersData.find(x=>x.id==id);
  if(!c) return;
  document.getElementById('form-customer-id').value = id;
  document.getElementById('form-fullname').value = c.fullName;
  document.getElementById('form-email').value = c.email;
  document.getElementById('form-title').textContent = 'Edit Customer';
  document.getElementById('form-submit-btn').textContent = 'Update Customer';
  document.getElementById('customer-form-section').classList.remove('hidden');
  document.getElementById('customers-list-section').classList.add('hidden');
  window.scrollTo(0,0);
}

function cancelForm(){
  document.getElementById('customer-form-section').classList.add('hidden');
  document.getElementById('customers-list-section').classList.remove('hidden');
  document.getElementById('customer-form').reset();
  document.getElementById('form-customer-id').value = '';
}

function deleteCustomer(id){
  if(!confirm('Delete this customer?')) return;
  customersData = customersData.filter(c=>c.id!=id);
  setLocal('customers', customersData);
  setLocal('bank_customers', customersData);
  renderCustomers();
}

function showAddForm(){
  document.getElementById('form-title').textContent = 'New Customer';
  document.getElementById('form-submit-btn').textContent = 'Create Customer';
  document.getElementById('customer-form-section').classList.remove('hidden');
  document.getElementById('customers-list-section').classList.add('hidden');
  window.scrollTo(0,0);
}

document.addEventListener('DOMContentLoaded', ()=>{
  const form = document.getElementById('customer-form');
  if(form){
    form.addEventListener('submit', (e)=>{
      e.preventDefault();
      const id = document.getElementById('form-customer-id').value;
      const fullName = document.getElementById('form-fullname').value.trim();
      const email = document.getElementById('form-email').value.trim();
      if(!fullName || !email) return alert('Please fill all fields');

      if(id){
        const c = customersData.find(x=>x.id==id);
        if(c){ 
          c.fullName = fullName; 
          c.email = email; 
          setLocal('customers', customersData);
          setLocal('bank_customers', customersData);
        }
        alert('Customer updated!');
      }else{
        const customer = { 
          id: 'CUST' + Date.now(), 
          fullName, 
          email,
          status: 'active',
          created_at: new Date().toISOString()
        };
        customersData.push(customer);
        setLocal('customers', customersData);
        setLocal('bank_customers', customersData);
        alert('Customer created!');
      }
      cancelForm();
      loadCustomers();
    });
  }
  const url = new URL(window.location.href);
  if(url.searchParams.get('action')==='add'){
    showAddForm();
  }

  loadCustomers();
});