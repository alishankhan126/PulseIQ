# PulseIQ — Financial Event Tracking & Analytics

A React Native mobile app for tracking corporate financial events (IPOs, earnings, leadership changes) with NLP-based sentiment analysis.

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
│   ├── events/             # Event list, detail, mock data (IPOs, earnings, leadership)
│   ├── profile/            # Account, Settings, Edit Profile
│   └── sentiment/          # NLP sentiment scores & headline analysis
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

## Getting Started

```bash
# Install dependencies
yarn install

# iOS (requires Xcode)
cd ios && pod install && cd ..
yarn ios

# Android
yarn android
```

---

## Project Status

For the current implementation status, completion points, and remaining work items, see [ASSISTANT_PROJECT_HISTORY.md](ASSISTANT_PROJECT_HISTORY.md).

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
