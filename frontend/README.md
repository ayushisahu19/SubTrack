# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Features

- Firebase email/password authentication.
- Add, view, edit, cancel, and delete subscriptions.
- Dashboard with monthly and annual spending summaries.
- Upcoming renewal tracking.
- Subscription leakage insights:
  - Possible overlapping services.
  - Services included in another plan.
  - Potentially dormant subscriptions when usage data is available.
- User-specific subscription data protected by backend authentication.

## API Endpoints

All `/api/subscriptions` endpoints require Firebase authentication.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/subscriptions` | List subscriptions |
| POST | `/api/subscriptions` | Create subscription |
| GET | `/api/subscriptions/summary` | Spending summary |
| GET | `/api/subscriptions/upcoming` | Upcoming renewals |
| GET | `/api/subscriptions/leakage` | Leakage report |
| GET | `/api/subscriptions/:id` | Get subscription |
| PATCH | `/api/subscriptions/:id` | Update subscription |
| PATCH | `/api/subscriptions/:id/cancel` | Cancel subscription |
| DELETE | `/api/subscriptions/:id` | Delete subscription |