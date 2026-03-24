'use strict';
const express = require('express');
const router = express.Router();
const { DB: db } = require('../db/database');

router.get('/', (req, res) => {
  res.json(db.prepare('SELECT * FROM bank ORDER BY id').all());
});

router.post('/', (req, res) => {
  const { name, number, bank_name, type, open_bal, cur_bal, status } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  const info = db.prepare('INSERT INTO bank (name,number,bank_name,type,open_bal,cur_bal,status) VALUES (?,?,?,?,?,?,?)')
    .run(name, number||'', bank_name||'', type||'bank', open_bal||0, cur_bal||0, status||'active');
  res.json({ id: info.lastInsertRowid });
});

router.put('/:id', (req, res) => {
  const { name, number, bank_name, type, open_bal, cur_bal, status } = req.body;
  db.prepare('UPDATE bank SET name=?,number=?,bank_name=?,type=?,open_bal=?,cur_bal=?,status=? WHERE id=?')
    .run(name, number||'', bank_name||'', type, open_bal||0, cur_bal||0, status, req.params.id);
  res.json({ ok: true });
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM bank WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

router.post('/bulk-delete', (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || !ids.length) return res.status(400).json({ error: 'ids required' });
  db.prepare(`DELETE FROM bank WHERE id IN (${ids.map(()=>'?').join(',')})`).run(...ids);
  res.json({ deleted: ids.length });
});

module.exports = router;
