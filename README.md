# SubTrack – Subscription Leakage Detector

SubTrack is a MERN-stack application that helps individuals track recurring subscriptions, monitor upcoming renewals, understand their subscription spending, and identify potential subscription leakage.

Subscription leakage can happen when people forget recurring payments, pay for overlapping services, or continue paying for services they no longer use.

SubTrack brings subscription information into one dashboard and highlights potential opportunities to reduce unnecessary spending.

## 1. Features and Functionality

### Authentication and Security
- Firebase email/password registration and login.
- Protected frontend routes.
- Backend verification of Firebase ID tokens.
- User-specific subscription access.
- Subscription ownership derived from the verified Firebase user identity.

### Subscription Management
- Add, view, edit, cancel, and delete subscriptions.
- Store service name, category, price, billing cycle, and last billed date.
- Support free-trial subscriptions.
- Service-name autocomplete for faster data entry.

### Spending Dashboard
- Monthly-equivalent spending summary.
- Annual spending estimate.
- Upcoming renewal tracking.
- Subscription overview and status.

### Subscription Leakage Detection
- Identify possible overlaps between services in curated categories.
- Identify services that may already be included in another subscription bundle.
- Identify potentially dormant subscriptions when usage information is available.
- Estimate potential annual savings from detected findings.

Leakage findings are suggestions, not automatic cancellation recommendations. Users should verify their plans before making changes.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | Firebase Authentication |
| Backend authentication | Firebase Admin SDK |
| Validation | Zod |
| API testing | Jest, Supertest |
| Frontend quality checks | ESLint |
| Version control | Git and GitHub |

## 3. Application Architecture

SubTrack uses a client-server architecture.

### High-level flow

```text
                 USER
                   |
                   v
          React + Vite Frontend
                   |
          Firebase Authentication
                   |
            Firebase ID Token
                   |
                   v
           Express REST API
                   |
          Firebase Admin SDK
           Token Verification
                   |
                   v
          Authenticated User UID
                   |
                   v
              API Routes
                   |
               Controllers
                   |
                Services
                   |
                   v
          Mongoose Data Models
                   |
                   v
                MongoDB
```

### Backend organization

The backend follows a layered structure:

- Routes: define API endpoints and middleware.
- Middleware: authenticate requests and establish the verified user identity.
- Controllers: handle HTTP requests and responses.
- Services: implement subscription, renewal, and leakage business logic.
- Models: define MongoDB document structure.
- Validators: validate incoming request data using Zod.

### Important engineering decisions

**Authentication and ownership**

The frontend sends a Firebase ID token with authenticated API requests. The backend verifies the token and obtains the user's UID from the verified claims. Subscription queries are scoped to that UID rather than trusting an owner ID supplied by the client.

**Money representation**

Subscription prices are stored as integer paise rather than floating-point values. This avoids common floating-point precision problems in financial calculations.

**Renewal calculation**

The application stores the last billed date. The next renewal date is calculated by the renewal service instead of being stored as a separate field. This avoids stale renewal dates when subscription details change.

**Layered architecture**

Separating routes, controllers, services, validators, and models makes business logic easier to test and maintain.

## 4. Database and Data Handling

MongoDB stores subscription records using Mongoose.

Subscription information includes:

- Service name
- Category
- Amount in paise
- Billing cycle
- Last billed date
- Subscription status
- Free-trial indicator
- Optional last-used date

Each subscription is associated with its authenticated user.

The application does not connect to users' bank accounts or automatically retrieve financial transactions.

## 5. Installation and Setup

### Prerequisites

- Node.js and npm
- MongoDB Atlas or another accessible MongoDB deployment
- Firebase project
- Firebase Email/Password authentication enabled
- Firebase Admin service account for backend token verification
- Git

### Clone the repository

```bash
git clone https://github.com/ayushisahu19/SubTrack.git
cd SubTrack
```

### Backend configuration

Create a local backend environment file:

```powershell
Copy-Item backend/.env.example backend/.env
```

Configure these variables:

| Variable | Description |
|---|---|
| PORT | Backend port; defaults to 5000 |
| MONGODB_URI | MongoDB connection string |
| FIREBASE_ADMIN_PROJECT_ID | Firebase project ID |
| FIREBASE_ADMIN_CLIENT_EMAIL | Firebase Admin service account email |
| FIREBASE_ADMIN_PRIVATE_KEY | Firebase Admin private key |

Preserve private-key line breaks as `\n` in a single environment-variable value if required by your environment configuration.

Install dependencies:

```bash
cd backend
npm ci
```

### Frontend configuration

Create the frontend environment file:

```powershell
Copy-Item frontend/.env.example frontend/.env
```

Configure the Firebase web application variables:

- VITE_FIREBASE_API_KEY
- VITE_FIREBASE_AUTH_DOMAIN
- VITE_FIREBASE_PROJECT_ID
- VITE_FIREBASE_STORAGE_BUCKET
- VITE_FIREBASE_MESSAGING_SENDER_ID
- VITE_FIREBASE_APP_ID
- VITE_API_BASE_URL

Leave `VITE_API_BASE_URL` empty when using the Vite development proxy.

Install dependencies:

```bash
cd frontend
npm ci
```

**Security:** Never commit `.env` files, Firebase service-account private keys, database credentials, or authentication tokens.

## 6. Running the Application

Run the backend in one terminal:

```bash
cd backend
npm run dev
```

Run the frontend in another terminal:

```bash
cd frontend
npm run dev
```

The Vite development server runs on its configured local port, normally `http://localhost:5173`.

The backend defaults to port `5000`.

Public health endpoint:

```http
GET /health
```

## 7. API Endpoints

All subscription endpoints require Firebase authentication.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/subscriptions` | List subscriptions |
| POST | `/api/subscriptions` | Create a subscription |
| GET | `/api/subscriptions/summary` | Get spending summary |
| GET | `/api/subscriptions/upcoming` | Get upcoming renewals |
| GET | `/api/subscriptions/leakage` | Get leakage analysis |
| GET | `/api/subscriptions/:id` | Get a subscription |
| PATCH | `/api/subscriptions/:id` | Update a subscription |
| PATCH | `/api/subscriptions/:id/cancel` | Cancel a subscription |
| DELETE | `/api/subscriptions/:id` | Delete a subscription |

## 8. Screenshots and Demonstration

The following screenshots showcase SubTrack's main features and user interface.

### 1. Authentication – Registration

![Registration Page](docs/screenshots/1-AuthenticationRegistration.png)

### 2. Authentication – Login

![Login Page](docs/screenshots/2-AuthenticationLogIn.png)

### 3. Subscription Dashboard

![Dashboard](docs/screenshots/3-Dashboard.png)

### 4. Subscription Leakage Insights

![Leakage Insights](docs/screenshots/4-LeakageInsights.png)

### 5. Upcoming Renewals

![Upcoming Renewals](docs/screenshots/5-UpcomingRenewals.png)

### 6. Dashboard Overview

![Dashboard Overview](docs/screenshots/6-Dashboard.png)

### 7. Add Subscription

![Add Subscription](docs/screenshots/7-AddingSubscription.png)

### 8. Add Subscription with Autocomplete

![Subscription Autocomplete](docs/screenshots/8-AddingSubscription2.png)

**Demo:** A recorded application walkthrough is not currently available.

## 9. Testing and Quality Assurance

Backend automated tests use Jest and Supertest.

Recorded verification:

- Backend: 4 test suites passed.
- Backend: 35 tests passed.
- Frontend ESLint: 0 errors and 0 warnings after the authentication hook dependency fix.
- Frontend production build: successful.
- Git whitespace check: successful.

Detailed test commands, results, manual verification checklist, and known limitations are documented in [`docs/TESTING.md`](docs/TESTING.md).

## 10. AI Development Experience – Code0

Code0, the VS Code extension specified in the assessment, was used during development to assist with understanding, implementation, debugging, and refactoring.

Selected Code0-assisted activities, prompts, human review, and verification outcomes are documented in [`docs/AI_USAGE.md`](docs/AI_USAGE.md).

AI suggestions were reviewed before approval. The project owner remains responsible for understanding and validating the final implementation.

## 11. Project Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Testing Report](docs/TESTING.md)
- [AI Development Experience](docs/AI_USAGE.md)

## 12. Known Limitations

- Leakage detection relies on a curated service catalog and known bundle relationships; it is not a universal subscription comparison engine.
- Dormant-subscription detection requires usage information. The current interface does not collect last-used dates.
- Renewal dates are calculated from the last billed date and billing cycle.
- The application does not connect to bank accounts or automatically detect transactions.
- Email notifications and scheduled reminders are not currently implemented.
- A production deployment and public demo link must be added separately if available.

## 13. Future Improvements

- Expand the service catalog and improve bundle matching.
- Add optional last-used-date tracking.
- Add recurring renewal reminders.
- Add more integration and end-to-end tests.
- Deploy the application with production environment configuration.

## Author

**Ayushi Sahu**

GitHub: [ayushisahu19](https://github.com/ayushisahu19)

Project repository: [SubTrack](https://github.com/ayushisahu19/SubTrack)
