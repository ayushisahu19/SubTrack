
# SubTrack — AI-Assisted Development with Code0

## 1. Purpose

Code0, the VS Code extension specified by Frigga Cloud, was used during the development of SubTrack.

It assisted with understanding the codebase, planning implementation changes, generating and modifying code, debugging, and improving existing functionality.

AI assistance was treated as a development aid. Proposed changes were reviewed before approval and tested where applicable.

## 2. Development Activities

### Activity 1 — Backend Structure and Subscription APIs

**Development task:** Build and organize the subscription management backend.

**Code0 assistance:** Used prompts to understand the existing backend structure and implement or refine subscription API functionality.

**Human review:** Reviewed the route, controller, service, model, and validation responsibilities. Checked that subscription operations used the authenticated user's identity.

**Verification:** Ran the backend subscription tests and exercised the main subscription workflows.

**Outcome:** A layered backend implementation for subscription management.

### Activity 2 — Firebase Authentication and API Security

**Development task:** Protect subscription APIs using Firebase Authentication.

**Code0 assistance:** Used prompts to implement and refine Firebase Admin token verification and authenticated request handling.

**Human review:** Reviewed token verification, request identity handling, and user-specific database queries. Checked that the client could not choose another user's subscription owner ID.

**Verification:** Tested authenticated API behavior and user-specific subscription access.

**Outcome:** Backend subscription routes use verified Firebase identity for access control.

### Activity 3 — Subscription Validation and Date Handling

**Development task:** Improve subscription input validation and handle update and cancellation edge cases.

**Code0 assistance:** Used prompts to investigate validation and date-related problems and refine update and cancellation behavior.

**Human review:** Examined the proposed validation and database update logic, including the handling of cancelled subscriptions and concurrent operations.

**Verification:** Ran the subscription and renewal regression tests. The backend test suite passed.

**Outcome:** More reliable subscription updates, cancellation handling, and date processing.

### Activity 4 — Dashboard and React Components

**Development task:** Build and improve the subscription dashboard and forms.

**Code0 assistance:** Used prompts to understand and modify React components, form behavior, and dashboard presentation.

**Human review:** Reviewed component state handling, form validation, API integration, and the user workflow.

**Verification:** Tested subscription creation, editing, cancellation, deletion, and dashboard refresh behavior. Ran frontend lint and production build checks.

**Outcome:** A functional React dashboard with reusable subscription components.

### Activity 5 — Subscription Leakage Detection

**Development task:** Identify potential subscription overlaps and bundle-related leakage.

**Code0 assistance:** Used prompts to develop and refine the service catalog and leakage-analysis logic.

**Human review:** Reviewed the matching rules, annual cost calculations, and the interpretation of potential savings. Ensured findings were presented as suggestions rather than automatic cancellation instructions.

**Verification:** Reviewed the leakage report behavior and ran the backend regression tests.

**Outcome:** A rule-based leakage report that highlights possible overlaps and included services.

## 3. Human Review and Responsibility

Code0 suggestions were not accepted blindly.

The development process included:
- Reviewing proposed changes before approval.
- Checking how changes interacted with existing components.
- Running automated tests after important backend changes.
- Running ESLint and production builds after frontend changes.
- Investigating failures and correcting implementation issues.
- Reviewing the final behavior of the application.

The project owner is responsible for the final implementation and should be able to explain its architecture, business logic, and limitations.

## 4. Recorded Verification Results

The following local checks were completed:

| Check | Result |
|---|---|
| Backend test suites | 4 passed |
| Backend tests | 35 passed |
| Frontend ESLint | 0 errors, 0 warnings after fix |
| Frontend production build | Successful |
| Git whitespace check | Successful |

Detailed results are maintained in [`TESTING.md`](TESTING.md).

## 5. Limitations of AI Assistance

AI-generated code can contain incorrect assumptions or edge cases.

All important implementation decisions require human review and testing. AI assistance does not replace understanding of the code, security review, or functional verification.
