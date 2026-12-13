
# SubTrack — Testing and Verification Report

## 1. Purpose

This document records the automated checks and manual verification activities performed for SubTrack.

The goal is to verify core functionality, request validation, backend behavior, and frontend production readiness.

## 2. Test Environment

- Operating system: Windows
- Runtime: Node.js
- Frontend: React and Vite
- Backend: Node.js and Express
- Database: MongoDB
- Backend test framework: Jest
- HTTP testing: Supertest
- Static analysis: ESLint

Record exact Node.js and npm versions before final submission using:

```powershell
node --version
npm.cmd --version
```

## 3. Automated Backend Tests

Command:

```powershell
npm.cmd --prefix backend test
```

Recorded result:

| Metric | Result |
|---|---:|
| Test suites passed | 4 |
| Test suites failed | 0 |
| Tests passed | 35 |
| Tests failed | 0 |
| Snapshots | 0 |

Result: **PASS**

Test suites:
- `subscriptions.test.js`
- `health.test.js`
- `renewal.test.js`
- `server.test.js`

These tests cover backend subscription behavior, renewal calculations, health endpoint behavior, and server functionality.

## 4. Frontend Static Analysis

Command:

```powershell
npm.cmd --prefix frontend run lint
```

Recorded result after the React Hook dependency fix:

- Errors: 0
- Warnings: 0

Result: **PASS**

## 5. Frontend Production Build

Command:

```powershell
npm.cmd --prefix frontend run build
```

Recorded result:

- Vite production build completed successfully.
- 48 modules transformed.

Result: **PASS**

## 6. Git Validation

Command:

```powershell
git diff --check
```

Recorded result:

- No whitespace errors reported.

Result: **PASS**

## 7. Manual Verification Checklist

Run and record the following scenarios against the current application before final submission.

### Authentication
- [ ] Register a new account.
- [ ] Log in with valid credentials.
- [ ] Verify invalid credentials are handled.
- [ ] Log out successfully.
- [ ] Verify protected routes require authentication.

### Subscription Management
- [ ] Create a subscription.
- [ ] View the saved subscription.
- [ ] Edit subscription details.
- [ ] Cancel an active subscription.
- [ ] Delete a subscription.
- [ ] Verify changes persist after refreshing the page.

### Autocomplete
- [ ] Type a partial service name.
- [ ] Select a suggestion using the mouse.
- [ ] Navigate suggestions using arrow keys.
- [ ] Select a suggestion using Enter.
- [ ] Dismiss suggestions using Escape.
- [ ] Enter a custom service name not in the catalog.

### Dashboard and Renewals
- [ ] Verify monthly-equivalent spending.
- [ ] Verify annual-equivalent spending.
- [ ] Verify free trials do not contribute to spending.
- [ ] Verify cancelled subscriptions do not contribute to spending.
- [ ] Verify upcoming renewal dates.

### Leakage Analysis
- [ ] Verify possible overlap findings.
- [ ] Verify included-plan findings.
- [ ] Verify the displayed potential annual savings.
- [ ] Verify the empty state when no findings exist.

### Data Isolation
- [ ] Create subscriptions using one account.
- [ ] Sign in using another account.
- [ ] Verify the second account cannot access the first account's subscriptions.

Only mark a scenario as passed after executing it.

## 8. Known Limitations

- Automated coverage does not replace a complete browser-based end-to-end test suite.
- Leakage detection uses a curated service catalog.
- Dormant detection requires last-used data, which the current form does not collect.
- No automated email notification or scheduled reminder system is implemented.
- Production deployment and production-load testing are outside the current MVP scope.

## 9. Final Verification

The automated results above were recorded during local development on December 13, 2026.

Re-run all commands against the final submission commit and update this report if results change.
