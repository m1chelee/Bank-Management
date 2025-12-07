function getLocal(key){ const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : []; }
function setLocal(key,val){ localStorage.setItem(key, JSON.stringify(val)); }

function qsParam(name){ const url = new URL(window.location.href); return url.searchParams.get(name); }

function generateIBAN(){
  const checkDigits = String(Math.floor(Math.random() * 100)).padStart(2, '0');
  const bankCode = '001234';
  const accountSeq = String(Math.floor(Math.random() * 100000000)).padStart(8, '0');
  const suffix = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  return `US${checkDigits}${bankCode}${accountSeq}${suffix}`;
}

function showAccountSuccessScreen(account, customer){
  document.getElementById('account-form').style.display = 'none';
  document.getElementById('success-section').style.display = 'block';
  
  document.getElementById('success-account-id').textContent = account.id;
  document.getElementById('success-account-number').textContent = account.number || account.accountNumber;
  document.getElementById('success-customer-name').textContent = customer.fullName;
  document.getElementById('success-account-type').textContent = account.type || account.accountType;
  document.getElementById('success-account-balance').textContent = parseFloat(account.balance || 0).toFixed(2);
  
  window.scrollTo(0, 0);
}

document.addEventListener('DOMContentLoaded', ()=>{
  const select = document.getElementById('customer');
  const customerInfo = document.getElementById('customer-info');
  const ibanInput = document.getElementById('acc-number');
  
  let customersData = [];

  function loadCustomersList() {
    console.log('Loading customers...');
    customersData = getLocal('customers').length > 0 ? getLocal('customers') : getLocal('bank_customers');
    console.log('Customers loaded:', customersData);
    
    if(customersData.length===0){ 
      select.innerHTML = '<option value="">No customers - create one first</option>'; 
      select.disabled=true; 
    }
    else{ 
      select.innerHTML = '<option value="">-- Select a customer --</option>' + customersData.map(c=>`<option value="${c.id}">${c.fullName} (${c.email})</option>`).join(''); 
      select.disabled=false;
      if(customersData.length === 1) {
        select.value = customersData[0].id;
        select.dispatchEvent(new Event('change'));
      }
    }
  }

  loadCustomersList();

  select.addEventListener('change', ()=>{
    if(select.value){
      const customer = customersData.find(c => c.id == select.value);
      if(customer){
        customerInfo.style.display = 'block';
        document.getElementById('selected-customer-name').textContent = customer.fullName;
        document.getElementById('selected-customer-email').textContent = customer.email;
        document.getElementById('selected-customer-phone').textContent = customer.phone || 'N/A';
        ibanInput.value = generateIBAN();
      }
    } else {
      customerInfo.style.display = 'none';
      ibanInput.value = '';
    }
  });

  const cid = qsParam('customerId'); 
  if(cid){ 
    select.value = cid; 
    const customer = customersData.find(c => c.id == cid);
    if(customer){
      customerInfo.style.display = 'block';
      document.getElementById('selected-customer-name').textContent = customer.fullName;
      document.getElementById('selected-customer-email').textContent = customer.email;
      document.getElementById('selected-customer-phone').textContent = customer.phone || 'N/A';
      ibanInput.value = generateIBAN();
    }
  }

  const form = document.getElementById('account-form');
  form.addEventListener('submit', (e)=>{
    e.preventDefault();
    
    let customerId = document.getElementById('customer').value;
    const number = document.getElementById('acc-number').value.trim();
    const type = document.getElementById('acc-type').value;
    const balance = parseFloat(document.getElementById('initial-balance').value) || 0;
    
    if(!customerId && customersData.length > 0) {
      customerId = customersData[0].id;
      console.log('No dropdown selection, using first customer:', customerId);
    }
    
    if(!customerId||!number) return alert('Select customer and provide account number');
    if(balance < 0) return alert('Initial balance cannot be negative');

    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating...';

    const accounts = getLocal('accounts').length > 0 ? getLocal('accounts') : getLocal('bank_accounts');
    const customer = customersData.find(c => c.id == customerId);
    
    const acc = { 
      id: 'ACC' + Date.now(), 
      customerId: customerId,
      customer_id: customerId,
      number: number,
      accountNumber: number,
      type: type,
      accountType: type,
      balance: balance.toFixed(2),
      is_active: true,
      status: 'active',
      created_at: new Date().toISOString() 
    };
    
    accounts.push(acc);
    setLocal('accounts', accounts);
    setLocal('bank_accounts', accounts);
    
    showAccountSuccessScreen(acc, customer);
  });
});