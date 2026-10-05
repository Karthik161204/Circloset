# CIRCLOSET — Wear More. Buy Less.

Hyperlocal clothing-sharing and rental prototype (Chennai pilot).

## Run locally
Requires Node.js 22.5+ (uses built-in `node:sqlite`, no `npm install` needed). Copy `.env.example` to `.env` to customize environment variables if needed.

    cd circloset
    npm start

Run the API test suite:

    npm test

Open http://localhost:3000

Or simply double-click `public/index.html` — it also works without a server.

## Demo logins
- Renter + lender: priya@circloset.in / demo123
- Admin: admin@circloset.in / admin123

## Files
- public/index.html  – page shell
- public/styles.css  – theme and responsive layout
- public/app.js      – app logic, demo data, matching engine, booking, dashboards
- server.js          – HTTP server and API entrypoint
- src/               – backend services and routes
- db/                – database schema and migrations
- tests/             – end-to-end API and concurrency tests

## Environment Variables
- `PORT` – HTTP server port (default `3000`)
- `DATABASE_URL` – optional PostgreSQL connection string
- `PAYMENT_PROVIDER` – payment gateway mode (`demo` by default)
- `SESSION_SECRET` – signing secret for session tokens
- `COOKIE_SECURE` – set `true` behind HTTPS in production (`false` locally)

## Notes
Data is saved in your browser (localStorage). Payments, auth and location are mocked.
Reset anytime from Profile -> Reset demo data.

## Contributing
See [CONTRIBUTING.md](CONTRIBUTING.md) for local setup and testing guidelines.

## License
Licensed under the [MIT License](LICENSE).
