# CIRCLOSET — Wear More. Buy Less.

Hyperlocal clothing-sharing and rental prototype (Chennai pilot).

## Run locally
Requires Node.js 16+ (no `npm install` needed).

    cd circloset
    npm start

Open http://localhost:3000

Or simply double-click `public/index.html` — it also works without a server.

## Demo logins
- Renter + lender: priya@circloset.in / demo123
- Admin: admin@circloset.in / admin123

## Files
- public/index.html  – page shell
- public/styles.css  – theme and responsive layout
- public/app.js      – app logic, demo data, matching engine, booking, dashboards
- server.js          – tiny static server

## Notes
Data is saved in your browser (localStorage). Payments, auth and location are mocked.
Reset anytime from Profile -> Reset demo data.
