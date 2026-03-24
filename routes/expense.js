'use strict';
const express = require('express');
const router = express.Router();
const { DB: db } = require('../db/database');

router.get('/', (req, res) => {
  let sql = 'SELECT * FROM expense WHERE 1=1';
  const params = [];
  if (req.query.fr) { sql += ' AND date >= ?'; params.push(req.query.fr); }
  if (req.query.to) { sql += ' AND date <= ?'; params.push(req.query.to); }
  if (req.query.st) { sql += ' AND status = ?'; params.push(req.query.st); }
  sql += ' ORDER BY date DESC';
  res.json(db.prepare(sql).all(...params));
});

router.post('/', (req, res) => {
  const { date, ref, cat_id, bank_id, method, amount, vendor, desc, invoice, status } = req.body;
  if (!date || !amount || !cat_id) return res.status(400).json({ error: 'date, amount, cat_id required' });
  const autoRef = ref || `EXP-${Date.now()}`;
  const info = db.prepare(`INSERT INTO expense (date,ref,cat_id,bank_id,method,amount,vendor,desc,invoice,status)
    VALUES (?,?,?,?,?,?,?,?,?,?)`)
    .run(date, autoRef, cat_id, bank_id||null, method||'bank_transfer', amount,
         vendor||'', desc||'', invoice||'', status||'paid');
  res.json({ id: info.lastInsertRowid });
});

router.put('/:id', (req, res) => {
  const { date, cat_id, bank_id, method, amount, vendor, desc, invoice, status } = req.body;
  db.prepare(`UPDATE expense SET date=?,cat_id=?,bank_id=?,method=?,amount=?,vendor=?,desc=?,invoice=?,status=? WHERE id=?`)
    .run(date, cat_id, bank_id||null, method, amount, vendor||'', desc||'', invoice||'', status, req.params.id);
  res.json({ ok: true });
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM expense WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

router.post('/bulk-delete', (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || !ids.length) return res.status(400).json({ error: 'ids required' });
  db.prepare(`DELETE FROM expense WHERE id IN (${ids.map(()=>'?').join(',')})`).run(...ids);
  res.json({ deleted: ids.length });
});

module.exports = router;
