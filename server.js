'use strict';
const express = require('express');
const cors    = require('cors');
const path    = require('path');
const { init } = require('./db/database');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/coa',     require('./routes/coa'));
app.use('/api/bank',    require('./routes/bank'));
app.use('/api/income',  require('./routes/income'));
app.use('/api/expense', require('./routes/expense'));
app.use('/api/txn',     require('./routes/txn'));
app.use('/api/budget',  require('./routes/budget'));

app.post('/api/reset', async (req, res) => {
  const { DB } = require('./db/database');
  ['budget','txn_line','txn','expense','income','bank','coa'].forEach(t => DB.prepare(`DELETE FROM ${t}`).run());
  res.json({ ok: true });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Init DB first, then start server
init().then(() => {
  app.listen(PORT, () => console.log(`MediBill running on http://localhost:${PORT}`));
}).catch(err => {
  console.error('Failed to start:', err);
  process.exit(1);
});
