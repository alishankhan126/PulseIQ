# PulseIQ — Final Year Progress Defense Summary

**Project:** PulseIQ — Financial Event Tracking & NLP Sentiment Analysis  
**Student deliverable:** Progress presentation (frontend milestone)  
**Date:** May 2026  
**Status:** Frontend complete; backend integration pending

---

## Executive Summary

PulseIQ is a **React Native 0.84** mobile application (TypeScript) that helps users track corporate financial events (IPOs, earnings, leadership changes) and view AI-style NLP sentiment analysis for listed companies. All main user flows are implemented in the UI using mock data. A typed API client is prepared for the next development phase.

| Milestone | Approx. completion |
|-----------|-------------------|
| UI / UX modules | ~90% |
| Backend integration | ~0% (stub only) |
| Automated testing | ~5% (smoke test) |
| Store deployment | Not started |

---

## 1. Completed UI Features (Use Cases / User Stories)

### 1.1 Onboarding & entry

| ID | User story | Screen / flow | Status |
|----|------------|---------------|--------|
| US-01 | As a new user, I see an onboarding introduction | `OnboardingScreen` (gated by `useGlobalStore`) | Complete |
| US-02 | As a guest, I can browse the app without signing in | Root → Main tabs always accessible | Complete |

### 1.2 Authentication (optional modal)

| ID | User story | Screen | Status |
|----|------------|--------|--------|
| US-03 | As a user, I can sign in | `LoginScreen` | UI + validation; mock login via Zustand |
| US-04 | As a user, I can register | `SignupScreen` | UI + validation |
| US-05 | As a user, I can request password reset | `ForgotPasswordScreen` | UI flow |
| US-06 | As a guest, I see sign-in prompts on Account tab | `ProfileScreen` (guest vs authenticated) | Complete |

### 1.3 Tab 1 — Pulse (Dashboard)

| ID | User story | UI module | Status |
|----|------------|-----------|--------|
| US-07 | View market pulse and overall mood | `DashboardHeader`, `MarketPulseStats`, `OverallMarketMoodCard` | Complete |
| US-08 | View market indices carousel | `MarketIndicesCarousel` | Complete |
| US-09 | Use quick actions and search | `QuickActionsRow`, `DashboardSearchBar` | Complete |
| US-10 | View watchlist sentiment (authenticated) | `WatchlistSection` | Complete (mock data) |
| US-11 | View top sentiments and trending headlines | `SentimentSnapshotCard`, `TrendingHeadlinesCard` | Complete |
| US-12 | View upcoming and recent events | `EventRow` sections | Complete |
| US-13 | Refresh dashboard content | Pull-to-refresh on `DashboardScreen` | Complete |
| US-14 | Open event or sentiment detail from dashboard | Navigation to `EventDetail`, `SentimentDetail` | Complete |

### 1.4 Tab 2 — Events

| ID | User story | UI module | Status |
|----|------------|-----------|--------|
| US-15 | Browse all financial events | `EventsScreen` | Complete |
| US-16 | Filter events by type | Horizontal filter chips (IPO, earnings, etc.) | Complete |
| US-17 | Search events by ticker or company | Search bar | Complete |
| US-18 | View full event detail | `EventDetailScreen` | Complete |
| US-19 | See type-specific details (IPO, earnings, leadership) | `IPODetailCard`, `EarningsDetailCard`, `LeadershipDetailCard` | Complete |
| US-20 | Browse related events | `RelatedEventsSection` | Complete |
| US-21 | Open sentiment analysis for event ticker | `SentimentPreviewCard` → Sentiment tab | Complete |

### 1.5 Tab 3 — Sentiment

| ID | User story | UI module | Status |
|----|------------|-----------|--------|
| US-22 | View overall market mood and stock list | `SentimentScreen` | Complete |
| US-23 | Filter bullish / bearish / all | Filter chips | Complete |
| US-24 | See per-stock sentiment score cards | `ScoreGauge`, sentiment cards | Complete |
| US-25 | Experience AI analysis loader on first visit | `SentimentAIProcessing` (6 steps, success, exit) | Complete |
| US-26 | View full sentiment report | `SentimentDetailContent` (charts, headlines, sources) | Complete |
| US-27 | Skip loader when revisiting same ticker in session | `useSentimentProcessedStore` | Complete |

### 1.6 Tab 4 — Account (Profile)

| ID | User story | Screen | Status |
|----|------------|--------|--------|
| US-28 | View profile and stats | `ProfileScreen` | Complete |
| US-29 | Edit profile | `EditProfileScreen` | UI complete |
| US-30 | Change app settings (theme, toggles) | `SettingsScreen` | UI complete |
| US-31 | Sign out | Profile logout | UI + Zustand store |

### 1.7 Shared UI system

- **Components:** `Button`, `Card`, `Typography`, `Screen`, `PressableScale`
- **Charts / motion:** `GradientRing`, `MiniBarChart`, `FadeInView`, `SoftCard`, `GradientProgressBar`, `SectionHeader`
- **Theme:** `src/theme/` (gradients, spacing, typography, animation constants)
- **Layout:** `useTabBarContentPadding` for tab-bar-safe bottom spacing

### 1.8 Out of scope (current milestone)

- Maps / geolocation
- Live backend API
- Push notifications, offline persistence, deep linking

---

## 2. Implementation Details

### 2.1 Development tools & versions

| Tool | Version |
|------|---------|
| Framework | React Native **0.84.0** (New Architecture) |
| Language | TypeScript **5.8+** |
| Runtime | React **19.2.3** |
| Node.js | >= 22.11.0 |
| Package manager | Yarn |
| iOS toolchain | Xcode, CocoaPods |
| Android toolchain | Gradle |
| Bundler | Metro |
| Lint / format | ESLint, Prettier |
| Test runner | Jest 29.6 |

### 2.2 Third-party libraries

| Category | Library |
|----------|---------|
| Navigation | `@react-navigation/native` 7, `native-stack`, `bottom-tabs` |
| Styling | NativeWind v4 (Tailwind CSS) |
| State | Zustand 5 |
| Animations | react-native-reanimated 4 |
| Safe areas | react-native-safe-area-context |
| Icons | react-native-vector-icons (Ionicons) |
| SVG / charts | react-native-svg, svg-transformer |
| Screens | react-native-screens |

### 2.3 Coding standards & structure

- **Architecture:** Feature-based modules under `src/features/` (`auth`, `dashboard`, `events`, `profile`, `sentiment`)
- **Shared code:** `src/components/`, `src/navigation/`, `src/theme/`, `src/utils/`
- **Path aliases:** `@features/*`, `@components/*`, `@navigation/*` (tsconfig + Babel)
- **State:** Zustand (`useGlobalStore`, `useAuthStore`, `useSentimentProcessedStore`)
- **Navigation:** Fully typed param lists in `src/navigation/types.ts`
- **Patterns:** Functional components, hooks, colocated mock data, reusable presentational components
- **UI:** NativeWind `className`, system dark mode support

---

## 3. Design & Architecture

**Pattern name for defense:** Feature-Sliced + Component-Based UI with unidirectional data flow (MVVM-inspired).

| Layer | Responsibility | Implementation |
|-------|----------------|----------------|
| View | Screens and UI components | `*.tsx` in features and components |
| State | App and session state | Zustand + local React state + Reanimated |
| Model | Domain types and data | `src/types/`, mock modules |
| Service | Remote data (future) | `src/services/api.ts` |

**Navigation hierarchy:** `RootNavigator` → `MainNavigator` (tabs) → per-tab stacks + modal `AuthNavigator`.

See [UML_DIAGRAMS.md](./UML_DIAGRAMS.md) for use case, navigation, component, and sequence diagrams.

---

## 4. Testing

| Type | Status |
|------|--------|
| Unit tests | Not implemented (business logic) |
| Component tests | Not implemented |
| E2E tests | Not implemented |
| Smoke test | `__tests__/App.test.tsx` — App render |

**Manual testing:** Documented in [MANUAL_TEST_LOG.md](./MANUAL_TEST_LOG.md).

**Defense statement:** Current milestone validated through structured manual test cases; automated UI and unit tests planned for Phase 2.

---

## 5. Technical Challenges

1. **Multi-phase AI sentiment loader** — Coordinating processing → success → exiting phases, elapsed-time step driver, Reanimated crossfade, per-ticker session memory, and stable step row layout without UI jump.

2. **Cross-platform navigation and safe areas** — iOS native bottom tabs lacking default tab-bar height context; custom `BottomTabBarHeightContext` provider and `useTabBarContentPadding` across screens; typed composite navigation for nested stacks.

3. **Rich animated dashboard** — Multiple Reanimated sections, gradient charts, and carousels on one scroll view while maintaining performance and dark-mode consistency.

4. **Frontend–backend decoupling** — Full UX built on mock data with a typed `ApiClient` ready for REST integration.

---

## 6. Next Phase (Post-Defense)

See [NEXT_PHASE.md](./NEXT_PHASE.md) for planned backend, persistence, and testing work.

---

## Slide-ready one-liner

> **PulseIQ** is a React Native 0.84 TypeScript app using feature-based architecture, Zustand state, and React Navigation 7. The frontend delivers Dashboard, Events, Sentiment (with animated AI analysis UX), and Profile/Auth—powered by mock data and ready for backend integration.

---

## Related documents

| Document | Purpose |
|----------|---------|
| [UML_DIAGRAMS.md](./UML_DIAGRAMS.md) | Use case, navigation, component, sequence diagrams |
| [MANUAL_TEST_LOG.md](./MANUAL_TEST_LOG.md) | Manual + automated test record |
| [NEXT_PHASE.md](./NEXT_PHASE.md) | Roadmap slide content |
| [../../README.md](../../README.md) | Developer setup guide |
