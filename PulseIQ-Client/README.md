# PulseIQ — Financial Event Tracking & Analytics

A local-first React Native FYP app for tracking corporate financial events
(IPOs, earnings, leadership changes), market data, and headline sentiment.

---

## Tech Stack

| Layer | Library |
|---|---|
| Framework | React Native 0.84 (New Architecture) |
| Navigation | React Navigation 7 (Native Stack + Bottom Tabs) |
| Styling | NativeWind v4 (Tailwind CSS) |
| State | Zustand |
| Icons | react-native-vector-icons (Ionicons) |
| SVG | react-native-svg + svg-transformer |
| Animations | react-native-reanimated |
| Language | TypeScript (strict) |

---

## Project Structure

```
src/
├── app/                    # App entry & providers
├── assets/                 # Fonts, icons, images
├── components/             # Shared UI (Button, Input, Card, Typography, Screen)
├── config/                 # Constants & environment variables
├── features/
│   ├── auth/               # Login, Signup, ForgotPassword + Zustand auth store
│   ├── dashboard/          # Home screen with market indices & event feed
│   ├── events/             # Event list and detail
│   ├── profile/            # Account, Settings, Edit Profile
│   └── sentiment/          # Backend-computed headline sentiment
├── hooks/                  # useAppColorScheme, useKeyboard
├── navigation/             # RootNavigator, AuthNavigator, MainNavigator, typed params
├── services/               # API client
├── store/                  # Global Zustand store
├── theme/                  # Colors, spacing, typography
├── types/                  # Shared TypeScript types
└── utils/                  # Formatters, validators
```

---

## Navigation Flow

```
RootNavigator
├── Main (always accessible)
│   ├── 📊 Pulse      → Dashboard → EventDetail
│   ├── 📅 Events     → EventsList → EventDetail
│   ├── 📡 Sentiment  → SentimentList → SentimentDetail
│   └── 👤 Account    → Profile → Settings / EditProfile
└── Auth (modal — optional, launched from Account tab)
    ├── Login
    ├── Signup
    └── ForgotPassword
```

> Users can browse all public data without signing in. Auth unlocks watchlists and alerts.

---

## Local FYP setup (Windows)

The app runs against the local Express/sql.js backend. The optional Python
pipeline publishes data to the backend through a JSON outbox. No cloud
deployment, Sentry account, or paid market-data key is required for local use.
Remote FCM delivery requires a Firebase service account; its absence does not
block local app use or the on-device notification flow.

Open separate PowerShell terminals from the repository root.

### 1. Start the backend

```powershell
cd backend
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm install
npm run dev
```

The backend creates and seeds its local database on first start at
`backend/data/pulseiq.db`.

### 2. (Optional) Start the Python data pipeline

```powershell
cd python
.\.venv\Scripts\Activate.ps1
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
python run.py list
python run.py schedule
```

For SEC-backed leadership/profile sync, set `SEC_USER_AGENT` in `python/.env`
to a descriptive project name and a real contact email first. SEC EDGAR is
free and keyless; the contact is required by its fair-access policy. The first
FinBERT run downloads the model once; scoring then runs locally on CPU.
Until a real SEC contact is configured, SEC-backed jobs fail before making a
request; the other pipeline jobs can still be run independently.

### 3. Start Metro and launch Android

```powershell
cd PulseIQ-Client
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
yarn install
yarn start
```

In another terminal:

```powershell
cd PulseIQ-Client
yarn android
```

The Android emulator uses the development default `http://10.0.2.2:3001/api`.
For a physical device on the same LAN, run `yarn set-backend-host` and restart
Metro. iOS builds require macOS and Xcode.

### Local demo account

On a fresh local database, the seed account is `john@example.com` with password
`password123`. This is development-only seed data; do not reuse it for a
deployed service.

## Scope and verification

This repository is maintained as a local FYP project. App Store/Play Store
release, cloud deployment, Sentry, and CodePush are intentionally out of scope.
Automated mobile unit/component tests are available with
`yarn test --runInBand`; device/emulator E2E has not been run.

---

## Project Status

For the current implementation status, completion points, and remaining work items, see [Agent.md](Agent.md).

---

## Path Aliases

All `@feature`, `@components`, `@navigation`, etc. aliases are configured in both `tsconfig.json` (TypeScript) and `babel.config.js` (Metro bundler). If the IDE shows path errors, run **TypeScript: Restart TS Server** from the command palette.

---

## FYP Progress Defense Documentation

Prepared summaries for progress presentation / viva:

| Document | Description |
|----------|-------------|
| [docs/fyp/PROGRESS_DEFENSE_SUMMARY.md](docs/fyp/PROGRESS_DEFENSE_SUMMARY.md) | Full template: features, implementation, architecture, testing, challenges |
| [docs/fyp/UML_DIAGRAMS.md](docs/fyp/UML_DIAGRAMS.md) | Mermaid UML diagrams (use case, navigation, sequence, layers) |
| [docs/fyp/MANUAL_TEST_LOG.md](docs/fyp/MANUAL_TEST_LOG.md) | Manual and automated test checklist with sign-off |
| [docs/fyp/NEXT_PHASE.md](docs/fyp/NEXT_PHASE.md) | Post-defense roadmap slide content |
