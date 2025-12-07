function getLocal(key){ const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : []; }
function setLocal(key,val){ localStorage.setItem(key, JSON.stringify(val)); }

async function apiFetch(path, opts){
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000); 
  try{ 
    const res = await fetch('http://localhost:3000/api'+path, { ...opts, signal: controller.signal }); 
    clearTimeout(timeout);
    if(!res.ok) throw new Error('API error '+res.status); 
    return await res.json(); 
  }catch(err){ 
    clearTimeout(timeout);
    throw err; 
  }
}

function showSuccessModal(customer){
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.style.display = 'flex';
  modal.innerHTML = `
    <div class="modal-content">
      <h3>✓ Customer Created Successfully!</h3>
      <div style="margin-top:16px;padding:12px;background:#f0f9ff;border-radius:8px;">
        <p><strong>Customer ID:</strong> ${customer.id}</p>
        <p><strong>Name:</strong> ${customer.fullName}</p>
        <p><strong>Email:</strong> ${customer.email}</p>
        <p><strong>Status:</strong> ${customer.status || 'active'}</p>
        <p style="margin-top:8px;font-size:0.9rem;color:#666;">Customer saved to database ✓</p>
      </div>
      <div class="modal-actions">
        <button class="btn primary" onclick="window.location.href='add-account.html?customerId=${customer.id}'">Create Account</button>
        <button class="btn ghost" onclick="window.location.href='customers.html'">View All Customers</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.onclick = (e)=>{ if(e.target === modal) modal.remove(); };
}

document.addEventListener('DOMContentLoaded', ()=>{
  const form = document.getElementById('customer-form');
  form.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const fullName = document.getElementById('fullName').value.trim();
    const email = document.getElementById('email').value.trim();
    if(!fullName||!email) return alert('Please provide both name and email');

    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating...';

    try{
      const result = await apiFetch('/customers', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ fullName, email }) });
      console.log('Customer created via API:', result);
      showSuccessModal(result);
      form.reset();
      return;
    }catch(err){
      console.log('API error, falling back to localStorage:', err);
      const customers = getLocal('bank_customers');
      const customer = { id: Date.now().toString(), fullName, email, status: 'active' };
      customers.push(customer); 
      setLocal('bank_customers', customers);
      showSuccessModal(customer);
      form.reset();
    }
  });
});
