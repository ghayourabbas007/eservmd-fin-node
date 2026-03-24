'use strict';
const express = require('express');
const router = express.Router();
const { DB: db } = require('../db/database');

router.get('/', (req, res) => {
  let sql = 'SELECT * FROM budget WHERE 1=1';
  const params = [];
  if (req.query.year)  { sql += ' AND year = ?'; params.push(req.query.year); }
  if (req.query.month) { sql += ' AND month = ?'; params.push(req.query.month); }
  res.json(db.prepare(sql).all(...params));
});

router.post('/', (req, res) => {
  const { aid, year, month, amount } = req.body;
  if (!aid || !year || !month) return res.status(400).json({ error: 'aid, year, month required' });
  db.prepare('INSERT OR REPLACE INTO budget (aid,year,month,amount) VALUES (?,?,?,?)')
    .run(aid, year, month, amount || 0);
  res.json({ ok: true });
});

// Save full year budget for one account
router.post('/year', (req, res) => {
  const { aid, year, months } = req.body; // months: array of 12 amounts
  if (!aid || !year || !Array.isArray(months)) return res.status(400).json({ error: 'aid, year, months[] required' });
  const upsert = db.prepare('INSERT OR REPLACE INTO budget (aid,year,month,amount) VALUES (?,?,?,?)');
  const run = db.transaction(() => {
    months.forEach((amt, i) => { if (amt > 0) upsert.run(aid, year, i + 1, amt); });
  });
  run();
  res.json({ ok: true });
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM budget WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

router.post('/bulk-delete', (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || !ids.length) return res.status(400).json({ error: 'ids required' });
  db.prepare(`DELETE FROM budget WHERE id IN (${ids.map(()=>'?').join(',')})`).run(...ids);
  res.json({ deleted: ids.length });
});

module.exports = router;
