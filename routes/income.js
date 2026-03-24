'use strict';
const express = require('express');
const router = express.Router();
const { DB: db } = require('../db/database');

router.get('/', (req, res) => {
  let sql = 'SELECT * FROM income WHERE 1=1';
  const params = [];
  if (req.query.fr)  { sql += ' AND date >= ?'; params.push(req.query.fr); }
  if (req.query.to)  { sql += ' AND date <= ?'; params.push(req.query.to); }
  if (req.query.src) { sql += ' AND src_type = ?'; params.push(req.query.src); }
  if (req.query.st)  { sql += ' AND status = ?'; params.push(req.query.st); }
  sql += ' ORDER BY date DESC';
  res.json(db.prepare(sql).all(...params));
});

router.post('/', (req, res) => {
  const { date, ref, src_type, client, amount, acc_id, bank_id, method, status, desc, invoice } = req.body;
  if (!date || !amount || !acc_id) return res.status(400).json({ error: 'date, amount, acc_id required' });
  const autoRef = ref || `INC-${Date.now()}`;
  const info = db.prepare(`INSERT INTO income (date,ref,src_type,client,amount,acc_id,bank_id,method,status,desc,invoice)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    .run(date, autoRef, src_type||'insurance', client||'', amount, acc_id, bank_id||null,
         method||'bank_transfer', status||'received', desc||'', invoice||'');
  res.json({ id: info.lastInsertRowid });
});

router.put('/:id', (req, res) => {
  const { date, src_type, client, amount, acc_id, bank_id, method, status, desc, invoice } = req.body;
  db.prepare(`UPDATE income SET date=?,src_type=?,client=?,amount=?,acc_id=?,bank_id=?,method=?,status=?,desc=?,invoice=? WHERE id=?`)
    .run(date, src_type, client||'', amount, acc_id, bank_id||null, method, status, desc||'', invoice||'', req.params.id);
  res.json({ ok: true });
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM income WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

router.post('/bulk-delete', (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || !ids.length) return res.status(400).json({ error: 'ids required' });
  db.prepare(`DELETE FROM income WHERE id IN (${ids.map(()=>'?').join(',')})`).run(...ids);
  res.json({ deleted: ids.length });
});

module.exports = router;
