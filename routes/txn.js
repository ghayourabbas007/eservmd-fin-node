'use strict';
const express = require('express');
const router = express.Router();
const { DB: db } = require('../db/database');

router.get('/', (req, res) => {
  let sql = 'SELECT * FROM txn WHERE 1=1';
  const params = [];
  if (req.query.fr)   { sql += ' AND date >= ?'; params.push(req.query.fr); }
  if (req.query.to)   { sql += ' AND date <= ?'; params.push(req.query.to); }
  if (req.query.type) { sql += ' AND type = ?'; params.push(req.query.type); }
  if (req.query.q)    { sql += ' AND (ref LIKE ? OR desc LIKE ?)'; params.push(`%${req.query.q}%`, `%${req.query.q}%`); }
  sql += ' ORDER BY date DESC LIMIT 200';
  const txns = db.prepare(sql).all(...params);
  // attach lines
  const getLines = db.prepare('SELECT * FROM txn_line WHERE txn_id = ?');
  txns.forEach(t => { t.lines = getLines.all(t.id); });
  res.json(txns);
});

router.get('/:id', (req, res) => {
  const t = db.prepare('SELECT * FROM txn WHERE id=?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'not found' });
  t.lines = db.prepare('SELECT * FROM txn_line WHERE txn_id=?').all(t.id);
  res.json(t);
});

router.post('/', (req, res) => {
  const { date, ref, type, desc, status, lines } = req.body;
  if (!date || !lines || !lines.length) return res.status(400).json({ error: 'date and lines required' });
  // validate balance
  const totalDr = lines.reduce((s, l) => s + (l.dr || 0), 0);
  const totalCr = lines.reduce((s, l) => s + (l.cr || 0), 0);
  if (Math.abs(totalDr - totalCr) > 0.01) return res.status(400).json({ error: 'Debits must equal Credits' });

  const autoRef = ref || `JV-${Date.now()}`;
  const insertTxn = db.prepare('INSERT INTO txn (date,ref,type,desc,status) VALUES (?,?,?,?,?)');
  const insertLine = db.prepare('INSERT INTO txn_line (txn_id,acc_id,dr,cr,note) VALUES (?,?,?,?,?)');

  const run = db.transaction(() => {
    const info = insertTxn.run(date, autoRef, type||'journal', desc||'', status||'posted');
    const txnId = info.lastInsertRowid;
    lines.forEach(l => insertLine.run(txnId, l.acc_id, l.dr||0, l.cr||0, l.note||''));
    return txnId;
  });
  res.json({ id: run() });
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM txn WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

router.post('/bulk-delete', (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || !ids.length) return res.status(400).json({ error: 'ids required' });
  db.prepare(`DELETE FROM txn WHERE id IN (${ids.map(()=>'?').join(',')})`).run(...ids);
  res.json({ deleted: ids.length });
});

module.exports = router;
