# MediBill Finance — Node.js + SQLite

A full-stack finance management app with Node.js backend and SQLite database.

## Project Structure

```
medibill/
├── server.js          # Express server entry point
├── railway.json       # Railway deployment config
├── package.json
├── db/
│   └── database.js    # SQLite setup, schema, seed data
├── routes/
│   ├── coa.js         # Chart of Accounts API
│   ├── bank.js        # Bank Accounts API
│   ├── income.js      # Income API
│   ├── expense.js     # Expense API
│   ├── txn.js         # Transactions / GL API
│   └── budget.js      # Budgets API
└── public/
    └── index.html     # Full frontend (single file)
```

## Local Development

```bash
npm install
npm run dev     # uses nodemon for auto-restart
# visit http://localhost:3000
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /api/coa | List all accounts |
| POST | /api/coa | Create account |
| PUT | /api/coa/:id | Update account |
| DELETE | /api/coa/:id | Delete account |
| POST | /api/coa/bulk-delete | Bulk delete |
| GET | /api/bank | List bank accounts |
| POST | /api/bank | Create bank account |
| GET | /api/income | List income (filter: fr, to, src, st) |
| POST | /api/income | Create income record |
| PUT | /api/income/:id | Update income |
| DELETE | /api/income/:id | Delete income |
| GET | /api/expense | List expenses (filter: fr, to, st) |
| POST | /api/expense | Create expense |
| GET | /api/txn | List transactions |
| POST | /api/txn | Create journal entry |
| GET | /api/txn/:id | Get single transaction with lines |
| GET | /api/budget | List budgets (filter: year, month) |
| POST | /api/budget/year | Save full year budget for one account |
| POST | /api/reset | Reset all data to sample seed data |

## Deploy to Railway

### Option A — GitHub (recommended)

1. Push this project to a GitHub repo
2. Go to railway.app → New Project → Deploy from GitHub
3. Select your repo
4. Railway auto-detects Node.js and runs `node server.js`
5. Your app is live in ~2 minutes

### Option B — Railway CLI

```bash
npm install -g @railway/cli
railway login
railway init
railway up
```

## Important Notes

- **SQLite file** is stored at `data/medibill.db` inside the Railway container
- Railway has **persistent volumes** — your data survives redeploys
- The database is **auto-created and seeded** on first run
- To reset data, call `POST /api/reset` or use the sidebar button
