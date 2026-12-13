
# SubTrack — System Architecture

## 1. Overview

SubTrack follows a client-server architecture using React, Express, Node.js, and MongoDB.

Firebase Authentication manages user identity. The backend verifies Firebase ID tokens before allowing access to subscription resources.

## 2. Component Responsibilities

### Frontend
- React components render authentication, forms, and dashboard views.
- AuthContext manages the signed-in Firebase user and authentication actions.
- ProtectedRoute prevents unauthenticated access to protected pages.
- API services attach the Firebase ID token to backend requests.
- Subscription components manage subscription creation, editing, and display.

### Backend
- Express exposes REST endpoints.
- Authentication middleware verifies Firebase ID tokens.
- Controllers translate HTTP requests into service calls.
- Services contain subscription and business logic.
- Zod validators reject invalid request data.
- Mongoose models persist subscription records.

### Database
MongoDB stores subscription records. Each record belongs to a user through its user ID.

## 3. Authentication Flow

1. A user registers or logs in through Firebase Authentication.
2. Firebase provides an ID token to the frontend.
3. The frontend sends the token in the Authorization header.
4. Backend middleware verifies the token using Firebase Admin.
5. The verified UID is attached to the request.
6. Controllers and services use that UID for user-scoped database operations.

The backend does not trust a user ID supplied in the request body to determine ownership.

## 4. Subscription Data Flow

1. The user submits a subscription form.
2. The frontend performs basic input validation.
3. The API request includes the Firebase ID token.
4. Authentication middleware verifies the request.
5. The controller calls the subscription service.
6. Zod validates the data.
7. Mongoose persists the subscription in MongoDB.
8. The API returns the result to the frontend.
9. The dashboard refreshes its subscription and summary data.

## 5. Renewal Calculation

The application stores the last billed date and billing cycle.

The renewal service calculates the next renewal date dynamically. This avoids storing a second date that could become inconsistent when the subscription is edited.

## 6. Spending Calculation

Prices are stored as integer paise.

- Monthly subscriptions contribute their monthly amount.
- Yearly subscriptions contribute one-twelfth of their yearly amount to the monthly equivalent.
- Cancelled subscriptions are excluded.
- Free trials contribute zero to spending.

The annual equivalent is calculated from the monthly equivalent.

## 7. Leakage Analysis

The leakage service analyzes active subscriptions belonging to the authenticated user.

It uses a curated service catalog to identify:
- Possible overlap between services in the same category.
- Services included in another plan.
- Potentially dormant services when last-used information exists.

Potential annual savings are estimates based on the subscription records and detected relationships. Findings are informational and do not automatically cancel subscriptions.

## 8. Security Considerations

- Firebase ID tokens are verified on the backend.
- Subscription operations are scoped by authenticated user ID.
- Environment variables hold secrets and connection credentials.
- Request payloads are validated before database operations.
- MongoDB queries use user ownership filters.
- The application does not collect bank credentials or transaction data.

## 9. Design Trade-offs

| Decision | Reason |
|---|---|
| Firebase Authentication | Provides managed identity and token-based authentication |
| MongoDB | Flexible document storage for subscription records |
| Integer paise | Avoids floating-point money precision issues |
| Dynamic renewal calculation | Prevents stale stored renewal dates |
| Layered backend | Separates HTTP handling from business logic |
| Curated leakage catalog | Keeps the MVP understandable and deterministic |

## 10. Current Scope

The current implementation is designed as a focused MVP. It does not include bank integrations, automated email reminders, scheduled jobs, or a universal subscription discovery engine.
