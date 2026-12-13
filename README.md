# SubTrack

SubTrack is a subscription leakage detector. It helps users track recurring
subscriptions, see spending summaries, and identify upcoming renewals.

## Requirements

- Node.js and npm
- MongoDB Atlas (or another MongoDB deployment)
- A Firebase project with Email/Password sign-in enabled
- A Firebase Admin service account for backend ID-token verification

## Configure the backend

From `backend`, copy `.env.example` to `.env` and set:

- `PORT`: HTTP server port (defaults to `5000`)
- `MONGODB_URI`: MongoDB connection string
- `FIREBASE_ADMIN_PROJECT_ID`: Firebase project ID
- `FIREBASE_ADMIN_CLIENT_EMAIL`: service account client email
- `FIREBASE_ADMIN_PRIVATE_KEY`: service account private key; preserve line breaks
  as `\n` when storing it in a single environment-variable value

Create a Firebase service account in the Firebase/Google Cloud console and use
its values only in the local backend environment or a secret manager. Never
commit service-account credentials or `.env` files.

Install dependencies and start the API:

```powershell
cd backend
npm ci
npm run dev
```

The backend verifies Firebase ID tokens on every `/api/subscriptions` route.
The public health endpoint is `GET /health`.

## Configure the frontend

From `frontend`, copy `.env.example` to `.env` and set the Firebase web
configuration values from the Firebase project:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_API_BASE_URL` (leave empty when using the Vite development proxy)

For a deployed frontend, set `VITE_API_BASE_URL` to the backend API origin.

Start the frontend:

```powershell
cd frontend
npm ci
npm run dev
```

All subscription requests use the signed-in Firebase user's ID token. The
backend derives the owner UID from that verified token; clients cannot choose
the subscription owner.

## Checks

```powershell
cd backend
npm test
```

```powershell
cd frontend
npm run build
npm run lint
```