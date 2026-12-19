# GIG MATCH AI — MERN marketplace

React/Vite customer, worker and admin portals; Express API and MongoDB Atlas for accounts, verification, booking, payments, reviews, notifications and deterministic worker matching.

**Setup, environment variables, test commands, deployment and outstanding release requirements:** [PRODUCTION-READINESS.md](PRODUCTION-READINESS.md).

Run locally after configuring the example environment files:

```sh
npm ci
npm ci --prefix server
npm ci --prefix client
npm --prefix server run seed
npm run dev
```

This branch removes runtime demo authentication and fake payments. It requires a real MongoDB replica set. Never commit credentials.
