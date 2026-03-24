'use strict';
const path = require('path');
const fs   = require('fs');

const DATA_DIR = path.join(__dirname, '../data');
const DB_PATH  = path.join(DATA_DIR, 'medibill.db');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const initSqlJs = require('sql.js');
let _db;

function zipRow(result, i) {
  const obj = {};
  result.columns.forEach((col, j) => obj[col] = result.values[i][j]);
  return obj;
}

function save() {
  try { fs.writeFileSync(DB_PATH, Buffer.from(_db.export())); }
  catch(e) { console.error('DB save error:', e.message); }
}

// Shim matching better-sqlite3 API so routes don't need changes
const DB = {
  prepare(sql) {
    return {
      run(...params) {
        _db.run(sql, params);
        save();
        const r = _db.exec('SELECT last_insert_rowid()');
        return { lastInsertRowid: r[0]?.values[0][0] };
      },
      get(...params) {
        const r = _db.exec(sql, params);
        return r[0] ? zipRow(r[0], 0) : undefined;
      },
      all(...params) {
        const r = _db.exec(sql, params);
        return r[0] ? r[0].values.map((_, i) => zipRow(r[0], i)) : [];
      },
    };
  },
  exec(sql) { _db.run(sql); save(); },
  pragma() {},
};

async function init() {
  const SQL = await initSqlJs();
  _db = fs.existsSync(DB_PATH)
    ? new SQL.Database(fs.readFileSync(DB_PATH))
    : new SQL.Database();

  _db.run(`
    CREATE TABLE IF NOT EXISTS coa (
      id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL, par INTEGER,
      name TEXT NOT NULL, type TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active', grp INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS bank (
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, number TEXT, bank_name TEXT,
      type TEXT NOT NULL DEFAULT 'bank', open_bal REAL NOT NULL DEFAULT 0, cur_bal REAL NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'active'
    );
    CREATE TABLE IF NOT EXISTS income (
      id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, ref TEXT NOT NULL,
      src_type TEXT NOT NULL DEFAULT 'insurance', client TEXT, amount REAL NOT NULL,
      acc_id INTEGER, bank_id INTEGER, method TEXT DEFAULT 'bank_transfer',
      status TEXT NOT NULL DEFAULT 'received', desc TEXT, invoice TEXT, created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS expense (
      id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, ref TEXT NOT NULL,
      cat_id INTEGER, bank_id INTEGER, method TEXT DEFAULT 'bank_transfer', amount REAL NOT NULL,
      vendor TEXT, desc TEXT, invoice TEXT, status TEXT NOT NULL DEFAULT 'paid', created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS txn (
      id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, ref TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'journal', desc TEXT, status TEXT NOT NULL DEFAULT 'posted', created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS txn_line (
      id INTEGER PRIMARY KEY AUTOINCREMENT, txn_id INTEGER NOT NULL,
      acc_id INTEGER NOT NULL, dr REAL NOT NULL DEFAULT 0, cr REAL NOT NULL DEFAULT 0, note TEXT
    );
    CREATE TABLE IF NOT EXISTS budget (
      id INTEGER PRIMARY KEY AUTOINCREMENT, aid INTEGER NOT NULL, year INTEGER NOT NULL,
      month INTEGER NOT NULL, amount REAL NOT NULL DEFAULT 0, UNIQUE(aid, year, month)
    );
  `);
  save();

  const count = DB.prepare('SELECT COUNT(*) as c FROM coa').get().c;
  if (!count) seed();

  console.log('Database ready:', DB_PATH);
}

function seed() {
  console.log('Seeding sample data...');
  const coaData = [
    [1,'1000',null,'Assets','asset','active',1],[2,'1100',1,'Current Assets','asset','active',1],
    [3,'1110',2,'Cash on Hand','asset','active',0],[4,'1120',2,'Bank - Checking','asset','active',0],
    [5,'1130',2,'Bank - Savings','asset','active',0],[6,'1140',2,'Accounts Receivable','asset','active',0],
    [7,'1150',2,'Insurance Receivable','asset','active',0],[8,'1200',1,'Fixed Assets','asset','active',1],
    [9,'1210',8,'Office Equipment','asset','active',0],[10,'1220',8,'Medical Equipment','asset','active',0],
    [11,'2000',null,'Liabilities','liability','active',1],[12,'2100',11,'Current Liabilities','liability','active',1],
    [13,'2110',12,'Accounts Payable','liability','active',0],[14,'2120',12,'Accrued Salaries','liability','active',0],
    [15,'2130',12,'Tax Payable','liability','active',0],[16,'2200',11,'Long-term Liabilities','liability','active',1],
    [17,'2210',16,'Bank Loan','liability','active',0],[18,'3000',null,'Equity','equity','active',1],
    [19,'3100',18,"Owner's Capital",'equity','active',0],[20,'3200',18,'Retained Earnings','equity','active',0],
    [21,'4000',null,'Revenue','revenue','active',1],[22,'4100',21,'Billing Revenue','revenue','active',1],
    [23,'4110',22,'Insurance Billing','revenue','active',0],[24,'4120',22,'Client Billing','revenue','active',0],
    [25,'4130',22,'Consultation Fees','revenue','active',0],[26,'4200',21,'Other Income','revenue','active',1],
    [27,'4210',26,'Late Payment Fees','revenue','active',0],[28,'4220',26,'Miscellaneous Income','revenue','active',0],
    [29,'5000',null,'Expenses','expense','active',1],[30,'5100',29,'Staff Expenses','expense','active',1],
    [31,'5110',30,'Salaries','expense','active',0],[32,'5120',30,'Bonuses','expense','active',0],
    [33,'5130',30,'Staff Training','expense','active',0],[34,'5200',29,'Office Expenses','expense','active',1],
    [35,'5210',34,'Rent','expense','active',0],[36,'5220',34,'Electricity','expense','active',0],
    [37,'5230',34,'Internet & Phone','expense','active',0],[38,'5240',34,'Office Supplies','expense','active',0],
    [39,'5300',29,'Technology','expense','active',1],[40,'5310',39,'Software Subscriptions','expense','active',0],
    [41,'5320',39,'IT Equipment','expense','active',0],[42,'5400',29,'Marketing & Advertising','expense','active',0],
    [43,'5500',29,'Professional Fees','expense','active',1],[44,'5510',43,'Legal Fees','expense','active',0],
    [45,'5520',43,'Accounting Fees','expense','active',0],[46,'5600',29,'Insurance Expense','expense','active',0],
    [47,'5700',29,'Miscellaneous Exp.','expense','active',0],
  ];
  coaData.forEach(r => _db.run('INSERT INTO coa (id,code,par,name,type,status,grp) VALUES (?,?,?,?,?,?,?)', r));

  _db.run('INSERT INTO bank VALUES (?,?,?,?,?,?,?,?)', [1,'Main Checking Account','****-1234','First National Bank','bank',50000,50000,'active']);
  _db.run('INSERT INTO bank VALUES (?,?,?,?,?,?,?,?)', [2,'Savings Account','****-5678','First National Bank','bank',25000,25000,'active']);
  _db.run('INSERT INTO bank VALUES (?,?,?,?,?,?,?,?)', [3,'Petty Cash','','','cash',2000,2000,'active']);

  const insurers = ['BlueCross BlueShield','Aetna Insurance','UnitedHealth','Cigna','Humana'];
  let iid = 1;
  for (let m = 1; m <= 12; m++) {
    const mm = String(m).padStart(2,'0');
    for (let i = 0; i < 8; i++) {
      const day = String(Math.ceil(Math.random()*27)+1).padStart(2,'0');
      _db.run('INSERT INTO income (date,ref,src_type,client,amount,acc_id,bank_id,method,status,desc) VALUES (?,?,?,?,?,?,?,?,?,?)',
        [`2024-${mm}-${day}`,`INC-2024${mm}-${String(iid++).padStart(5,'0')}`,
        'insurance',insurers[Math.floor(Math.random()*5)],+(5000+Math.random()*20000).toFixed(2),23,1,'bank_transfer','received','Insurance claim payment']);
    }
    for (let i = 0; i < 4; i++) {
      const day = String(Math.ceil(Math.random()*27)+1).padStart(2,'0');
      _db.run('INSERT INTO income (date,ref,src_type,client,amount,acc_id,bank_id,method,status,desc) VALUES (?,?,?,?,?,?,?,?,?,?)',
        [`2024-${mm}-${day}`,`INC-2024${mm}-${String(iid++).padStart(5,'0')}`,
        'client',`Client #${800+Math.floor(Math.random()*200)}`,+(500+Math.random()*3000).toFixed(2),24,1,'check','received','Direct billing payment']);
    }
  }

  let eid = 1;
  for (let m = 1; m <= 12; m++) {
    const mm = String(m).padStart(2,'0');
    _db.run('INSERT INTO expense (date,ref,cat_id,bank_id,method,amount,vendor,desc,status) VALUES (?,?,?,?,?,?,?,?,?)',[`2024-${mm}-01`,`EXP-2024${mm}-${String(eid++).padStart(5,'0')}`,31,1,'bank_transfer',45000,'Payroll','Monthly staff salaries','paid']);
    _db.run('INSERT INTO expense (date,ref,cat_id,bank_id,method,amount,vendor,desc,status) VALUES (?,?,?,?,?,?,?,?,?)',[`2024-${mm}-01`,`EXP-2024${mm}-${String(eid++).padStart(5,'0')}`,35,1,'bank_transfer',8500,'Landlord LLC','Monthly office rent','paid']);
    _db.run('INSERT INTO expense (date,ref,cat_id,bank_id,method,amount,vendor,desc,status) VALUES (?,?,?,?,?,?,?,?,?)',[`2024-${mm}-05`,`EXP-2024${mm}-${String(eid++).padStart(5,'0')}`,40,1,'credit_card',1250,'Software Vendors','Monthly software subscriptions','paid']);
    _db.run('INSERT INTO expense (date,ref,cat_id,bank_id,method,amount,vendor,desc,status) VALUES (?,?,?,?,?,?,?,?,?)',[`2024-${mm}-10`,`EXP-2024${mm}-${String(eid++).padStart(5,'0')}`,36,1,'online',+(400+Math.random()*500).toFixed(2),'City Electric','Monthly electricity','paid']);
    if (m%3===0) _db.run('INSERT INTO expense (date,ref,cat_id,bank_id,method,amount,vendor,desc,status) VALUES (?,?,?,?,?,?,?,?,?)',[`2024-${mm}-15`,`EXP-2024${mm}-${String(eid++).padStart(5,'0')}`,42,1,'bank_transfer',+(1000+Math.random()*2000).toFixed(2),'Marketing Agency','Digital marketing','paid']);
  }

  const budDefs = [{aid:31,amt:45000},{aid:35,amt:8500},{aid:40,amt:1500},{aid:36,amt:1000},{aid:42,amt:1500},{aid:38,amt:500},{aid:23,amt:200000},{aid:24,amt:40000}];
  budDefs.forEach(b => { for (let m=1;m<=12;m++) _db.run('INSERT OR IGNORE INTO budget (aid,year,month,amount) VALUES (?,?,?,?)',[b.aid,2024,m,b.amt]); });

  save();
  console.log('Seed complete.');
}

module.exports = { DB, init, save };
