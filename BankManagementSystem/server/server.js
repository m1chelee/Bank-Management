require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

let pool;
async function initDb(){
  pool = mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'bank_management',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });
}

async function query(sql, params){
  const [rows] = await pool.execute(sql, params);
  return rows;
}

// ===== CUSTOMERS =====
app.get('/api/customers', async (req,res)=>{
  try{ const rows = await query('SELECT * FROM customers ORDER BY id DESC'); res.json(rows); } catch(err){ res.status(500).json({error:err.message}); }
});

app.post('/api/customers', async (req,res)=>{
  try{
    const { fullName, email } = req.body;
    if(!fullName||!email) return res.status(400).json({ error: 'fullName and email required' });
    const r = await query('INSERT INTO customers (fullName,email) VALUES (?,?)',[fullName,email]);
    const [row] = await query('SELECT * FROM customers WHERE id=?',[r.insertId]);
    res.json(row);
  }catch(err){ res.status(500).json({error:err.message}); }
});

app.put('/api/customers/:id', async (req,res)=>{
  try{
    const { fullName, email } = req.body;
    if(!fullName||!email) return res.status(400).json({ error: 'fullName and email required' });
    await query('UPDATE customers SET fullName=?, email=? WHERE id=?',[fullName, email, req.params.id]);
    const [row] = await query('SELECT * FROM customers WHERE id=?',[req.params.id]);
    res.json(row);
  }catch(err){ res.status(500).json({error:err.message}); }
});

app.delete('/api/customers/:id', async (req,res)=>{
  try{
    await query('DELETE FROM customers WHERE id=?',[req.params.id]);
    res.json({ok:true});
  }catch(err){ res.status(500).json({error:err.message}); }
});

// ===== ACCOUNTS =====
app.get('/api/accounts', async (req,res)=>{
  try{ 
    const rows = await query('SELECT a.*, c.fullName as customerName FROM accounts a LEFT JOIN customers c ON c.id=a.customer_id ORDER BY a.id DESC'); 
    res.json(rows); 
  } catch(err){ res.status(500).json({error:err.message}); }
});

app.post('/api/accounts', async (req,res)=>{
  try{
    const { customerId, number, type } = req.body;
    if(!customerId||!number) return res.status(400).json({ error: 'customerId and number required' });
    const r = await query('INSERT INTO accounts (customer_id,number,type) VALUES (?,?,?)',[customerId,number,type]);
    const [row] = await query('SELECT a.*, c.fullName as customerName FROM accounts a LEFT JOIN customers c ON c.id=a.customer_id WHERE a.id=?',[r.insertId]);
    res.json(row);
  }catch(err){ res.status(500).json({error:err.message}); }
});

app.delete('/api/accounts/:id', async (req,res)=>{
  try{
    await query('DELETE FROM accounts WHERE id=?',[req.params.id]);
    res.json({ok:true});
  }catch(err){ res.status(500).json({error:err.message}); }
});

// ===== TRANSACTIONS =====
app.get('/api/transactions', async (req,res)=>{
  try{
    const rows = await query(`SELECT t.*, a.number as account_number, a.type as account_type, c.fullName as customerName
      FROM transactions t
      LEFT JOIN accounts a ON a.id = t.account_id
      LEFT JOIN customers c ON c.id = a.customer_id
      ORDER BY t.date DESC`);
    res.json(rows);
  }catch(err){ res.status(500).json({error:err.message}); }
});

app.post('/api/transactions', async (req,res)=>{
  try{
    const { account_id, description, amount, transaction_type, source, reference_number, date } = req.body;
    if(!description||typeof amount === 'undefined' || !date) return res.status(400).json({ error: 'description, amount and date required' });
    
    // Insert transaction
    const r = await query('INSERT INTO transactions (account_id,description,amount,transaction_type,source,reference_number,date) VALUES (?,?,?,?,?,?,?)',[account_id||null,description,amount,transaction_type||'income',source,reference_number,date]);
    
    // Update account balance if account_id exists
    if(account_id){
      const balanceChange = transaction_type === 'income' ? amount : -amount;
      await query('UPDATE accounts SET balance = balance + ? WHERE id=?',[balanceChange,account_id]);
    }
    
    const [row] = await query('SELECT t.*, a.number as account_number, a.balance as account_balance, c.fullName as customerName FROM transactions t LEFT JOIN accounts a ON a.id=t.account_id LEFT JOIN customers c ON c.id=a.customer_id WHERE t.id=?',[r.insertId]);
    res.json(row[0]);
  }catch(err){ res.status(500).json({error:err.message}); }
});

app.delete('/api/transactions/:id', async (req,res)=>{
  try{
    await query('DELETE FROM transactions WHERE id=?',[req.params.id]);
    res.json({ok:true});
  }catch(err){ res.status(500).json({error:err.message}); }
});

// health
app.get('/api/ping', (req,res)=>res.json({ok:true}));

async function start(){
  await initDb();
  app.listen(PORT, ()=> console.log('Server listening on', PORT));
}

start().catch(err=>{ console.error('Failed to start server', err); process.exit(1); });

