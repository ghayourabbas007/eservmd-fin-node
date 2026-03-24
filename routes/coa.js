'use strict';
const express = require('express');
const router = express.Router();
const { DB: db } = require('../db/database');

// GET all accounts
router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM coa ORDER BY code').all();
  res.json(rows);
});

// POST create account
router.post('/', (req, res) => {
  const { code, par, name, type, status, grp } = req.body;
  if (!code || !name || !type) return res.status(400).json({ error: 'code, name, type required' });
  const stmt = db.prepare('INSERT INTO coa (code,par,name,type,status,grp) VALUES (?,?,?,?,?,?)');
  const info = stmt.run(code, par || null, name, type, status || 'active', grp ? 1 : 0);
  res.json({ id: info.lastInsertRowid });
});

// PUT update account
router.put('/:id', (req, res) => {
  const { code, par, name, type, status, grp } = req.body;
  db.prepare('UPDATE coa SET code=?,par=?,name=?,type=?,status=?,grp=? WHERE id=?')
    .run(code, par || null, name, type, status, grp ? 1 : 0, req.params.id);
  res.json({ ok: true });
});

// DELETE account
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM coa WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// DELETE bulk
router.post('/bulk-delete', (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || !ids.length) return res.status(400).json({ error: 'ids required' });
  const placeholders = ids.map(() => '?').join(',');
  db.prepare(`DELETE FROM coa WHERE id IN (${placeholders})`).run(...ids);
  res.json({ deleted: ids.length });
});

module.exports = router;
