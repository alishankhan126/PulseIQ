# PulseIQ — Software Architecture & Design

> Complete architecture reference for the PulseIQ system (client + local backend).
> Diagrams are Mermaid — paste into [mermaid.live](https://mermaid.live) to export images, or open `architecture.html` in a browser to view them rendered.
> Related: `UML_DIAGRAMS.md` (UML set for defense slides), `Agent.md` (project status master plan).

---

## 1. System Overview

PulseIQ is a **client–server system split across two processes on one machine**: a React Native mobile client and a local Express API with a SQLite database. There is no cloud hosting — by design decision (2026-10-15).

```mermaid
flowchart LR
  subgraph machine[Your Computer — everything runs here]
    subgraph client[PulseIQ-Client — React Native 0.84]
      UI[UI — Screens + Components]
      ST[Zustand Stores]
      SV[Service Layer]
      AC[ApiClient — fetch wrapper]
    end

    subgraph server[backend/ — Express + TypeScript + sql.js]
      RT[Route Modules]
      MW[JWT Auth Middleware]
      ER[Global Error Handler]
      DB[(SQLite — data/pulseiq.db)]
    end
  end

  UI --> ST --> SV --> AC
  AC -- "HTTP  http://localhost:3001/api" --> RT
  RT --> MW
  RT --> DB
  RT --> ER
```

**Runtime wiring:**

| Context | API base URL | Why |
|---|---|---|
| Physical device | `http://<PC-LAN-IP>:3001/api` | Run `yarn set-backend-host` — detects the PC's current LAN IP |
| Android emulator | `http://10.0.2.2:3001/api` | `yarn set-backend-host --host 10.0.2.2` (`10.0.2.2` is the emulator's alias for the host PC) |
| iOS simulator | `http://localhost:3001/api` | `yarn set-backend-host --host localhost` — simulator shares the host network |

Configured in `.env` (`API_BASE_URL`) via `scripts/set-backend-host.js`; `src/config/env.ts` falls back to `LOCAL_API` only when `.env` has no value. Restart Metro after changing `.env`.

---

## 2. Architectural Style & Patterns

| Side | Style | Rationale |
|---|---|---|
| **Client** | Feature-sliced + layered (MVVM-flavored) | Features are vertical slices (auth, events, …); layers enforce one-way dependencies |
| **Server** | Layered (routes → middleware → db) | Thin HTTP layer, testable logic, single DB entry point |

**Patterns in use:**

| Pattern | Where | Purpose |
|---|---|---|
| **Façade** | `services/api.ts` (`ApiClient`) | One typed HTTP entry point: auth header, timeout, 401 refresh-retry, offline check |
| **Service / Repository** | `services/data.ts` (`authService`, `eventService`, …) | Screens never call fetch directly; swap mock→live without touching UI (already used once) |
| **Observer** | Zustand stores | Global reactive state without boilerplate providers |
| **Strategy** | `MainNavigator` | iOS → native SF-Symbol tabs; Android → JS tabs with Ionicons |
| **Guard** | `AuthGate` component | Wraps auth-only screens; renders sign-in prompt for guests |
| **Cache-first** | stores + `services/cache.ts` | API → cache → error-fallback-to-cache; survives offline |
| **Singleton store** | one store per domain | Single source of truth per bounded context |

---

## 3. Client Layer Architecture

```mermaid
flowchart TB
  subgraph view[View Layer — what the user sees]
    S[Screens — feature/screens/*]
    C[Shared UI — components/*]
    R[Reanimated animations]
  end

  subgraph state[State / ViewModel Layer — logic + reactivity]
    Z[Zustand stores — one per domain]
    H[Hooks — useKeyboard, useDynamicText…]
    G[AuthGate — authorization guard]
  end

  subgraph model[Model Layer — domain + contracts]
    T[Domain types — types/index.ts]
    SVC[Service façades — data.ts]
    CACHESVC[cache.ts — AsyncStorage helpers]
  end

  subgraph infra[Infrastructure Layer — I/O]
    AC[ApiClient — fetch + JWT + 401 retry]
    NET[NetInfo — offline detection]
    AS[(AsyncStorage — JSON cache)]
    ES[(EncryptedStorage — tokens)]
    HTTP[(Local Express API)]
  end

  S --> Z
  S --> C
  S --> R
  S --> H
  G --> Z
  Z --> SVC
  SVC --> AC
  SVC --> CACHESVC
  AC --> NET
  AC --> HTTP
  CACHESVC --> AS
  Z --> ES
```

**MVVM mapping:**

| MVVM concept | PulseIQ implementation |
|---|---|
| View | Screens + shared components (pure render + user events) |
| ViewModel | Zustand stores + hooks (expose state & actions, no JSX) |
| Model | Domain types + service layer + API/cache |

**Dependency rule:** `features → shared`, never the reverse. Features do not import each other directly — cross-feature jumps go through navigation params (e.g. Events → SentimentDetail by `ticker`).

---

## 4. Package Structure (Feature-Sliced)

```
src/
├── app/                  # Composition root: App.tsx, HydrationProvider
├── components/           # Shared, feature-agnostic UI (Button, Card, Skeleton…)
├── config/               # constants.ts, env.ts (local backend wiring)
├── features/             # Vertical slices — each self-contained
│   ├── auth/             #   screens + store (login/signup/forgot)
│   ├── dashboard/        #   screens + components + mock computation helpers
│   ├── events/           #   screens + components + constants + store
│   ├── sentiment/        #   screens + components + 2 stores
│   ├── market/           #   indices store
│   ├── profile/          #   profile/settings/edit/alerts/legal screens
│   └── onboarding/
├── hooks/                # Cross-cutting hooks
├── i18n/                 # Lightweight t() engine + en.ts
├── navigation/           # Root/Main/Auth navigators, 4 stacks, linking
├── services/             # api.ts, data.ts, cache.ts, notifications, sentRy, codePush
├── store/                # useGlobalStore (onboarding/theme)
├── theme/                # colors, spacing, typography, gradients, animation
├── types/                # All domain interfaces
└── utils/                # storage, secureStorage, share, haptics, recentViews
```

Each feature owns `screens/`, `components/`, `store/`, `constants/`, `data/` — nothing leaks out except through its screens and stores.

---

## 5. Navigation Architecture

```mermaid
flowchart TB
  subgraph root[RootNavigator — NativeStack]
    Onboarding[OnboardingScreen]
    Main[MainNavigator]
    AuthModal[AuthNavigator — modal]
  end

  subgraph main[MainNavigator — Platform Strategy]
    IOS[IOSTabNavigator — native tabs, SF Symbols]
    AND[AndroidTabNavigator — JS tabs, Ionicons]
  end

  subgraph tabs[4 Tabs]
    subgraph ds[DashboardStack]
      Dash[DashboardScreen]
      ED1[EventDetailScreen]
    end
    subgraph es[EventsStack]
      EV[EventsScreen]
      ED2[EventDetailScreen]
    end
    subgraph ss[SentimentStack]
      SE[SentimentScreen]
      SD[SentimentDetailScreen]
    end
    subgraph ps[ProfileStack]
      PR[ProfileScreen]
      SET[SettingsScreen]
      EP[EditProfileScreen]
      AP[AlertPreferencesScreen]
      PP[PrivacyPolicyScreen]
      TOS[TermsOfServiceScreen]
    end
  end

  subgraph auths[Auth Stack]
    LI[LoginScreen]
    SU[SignupScreen]
    FP[ForgotPasswordScreen]
  end

  Onboarding --> Main
  Main --> IOS
  Main --> AND
  IOS --> tabs
  AND --> tabs
  Dash --> ED1
  EV --> ED2
  SE --> SD
  PR --> SET & EP & AP & PP & TOS
  PR --> AuthModal
  AuthModal --> auths
  ED1 -.->|cross-tab navigate| SD
  ED2 -.->|cross-tab navigate| SD
```

Also: **deep linking** (`pulseiq://` / `https://pulseiq.app/...`) via `navigation/linking.ts` maps URLs to the same routes.

---

## 6. State Management Design

| Store | Domain | Persistence | Key actions |
|---|---|---|---|
| `useGlobalStore` | onboarding flag, theme override | AsyncStorage | `completeOnboarding`, `setThemeOverride` |
| `useAuthStore` | user, token, auth status, watchlist, alerts, biometrics | **EncryptedStorage** | `login`, `signup`, `logout`, `restoreAuth`, `refreshToken`, `addToWatchlist`, `updateAlertPreferences` |
| `useEventsStore` | events list | AsyncStorage cache | `loadEvents`, `refreshEvents` |
| `useSentimentStore` | sentiment list | AsyncStorage cache | `loadSentiment`, `refreshSentiment` |
| `useSentimentProcessedStore` | which tickers showed the AI loader this session | memory only | `isProcessed`, `markProcessed` |
| `useMarketIndicesStore` | market indices | AsyncStorage cache | `loadMarketIndices`, `refreshMarketIndices` |

**Rule:** tokens/secrets → EncryptedStorage; cacheable data → AsyncStorage; UI-session-only flags → memory.

---

## 7. Client Data-Flow Designs

### 7.1 Auth lifecycle (login → refresh → auto-logout)

```mermaid
sequenceDiagram
  actor U as User
  participant LS as LoginScreen
  participant AS as useAuthStore
  participant API as ApiClient
  participant BE as Express /api/auth
  participant SS as EncryptedStorage

  U->>LS: enter email + password
  LS->>AS: login(email, password)
  AS->>API: POST /auth/login
  API->>BE: fetch (JSON body)
  BE-->>API: { token, user, alertPreferences }
  API-->>AS: response
  AS->>SS: save AUTH_TOKEN + USER
  AS->>AS: scheduleTokenRefresh(exp − 5 min)
  AS-->>LS: isAuthenticated = true → enter app
```

Ongoing protection:
- **Scheduled refresh** — a timer fires 5 minutes before JWT expiry and calls `POST /auth/refresh`.
- **401 interceptor** — any API call returning 401 triggers `attemptTokenRefresh()` then retries the original request once.
- **Startup restore** — `HydrationProvider` calls `restoreAuth()`; expired token + failed refresh ⇒ silent logout.

### 7.2 Cache-first data load (events / sentiment / market)

```mermaid
sequenceDiagram
  participant Scr as Screen
  participant Store as Zustand Store
  participant Svc as data.ts Service
  participant Net as NetInfo
  participant AC as ApiClient
  participant Cache as AsyncStorage
  participant BE as Express API

  Scr->>Store: loadEvents()
  Store->>Store: isLoading = true
  Store->>Svc: eventService.getAll()
  Svc->>Net: check connectivity
  alt Online
    Svc->>AC: GET /api/events
    AC->>BE: fetch with timeout
    BE-->>AC: JSON
    AC-->>Svc: data
    Svc->>Cache: save(CACHE_KEYS.EVENTS)
    Svc-->>Store: events
  else Offline or API error
    Cache-->>Svc: last-known JSON
    Svc-->>Store: cached events (or error if no cache)
  end
  Store-->>Scr: events + isLoading=false (+ offline/error flags)
```

### 7.3 Sentiment AI-processing loader

See `UML_DIAGRAMS.md` §5 — first visit to a ticker plays a 6-step animated "analysis" sequence; `useSentimentProcessedStore` remembers processed tickers for the session so revisits skip the loader.

---

## 8. Backend Architecture

```mermaid
flowchart TB
  IDX[index.ts — boots server on :3001] --> APP[app.ts — builds Express app]
  APP --> SEED{DB empty?} -- yes --> SEEDF[seed.ts — load mock data]
  APP --> CORS[cors — origin *]
  APP --> JP[express.json]
  subgraph routes [Route modules]
    RA[auth.ts]
    RE[events.ts]
    RM[market.ts]
    RS[sentiment.ts]
  end
  APP --> routes
  RA --> GUARD[auth middleware — JWT verify]
  RE --> GET[public GETs]
  RM --> GET
  RS --> GET
  GUARD --> DB[(sql.js — connection.ts)]
  GET --> DB
  APP --> EH[global error handler middleware]
```

**API surface:**

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/signup` | — | Create user (bcrypt hash), return JWT + user |
| POST | `/api/auth/login` | — | Verify credentials, return JWT + user |
| POST | `/api/auth/refresh` | token | Rotate JWT from valid refresh token |
| GET | `/api/events` | — | Paginated event list |
| GET | `/api/events/search` | — | Search by ticker/company/title |
| GET | `/api/events/:id` | — | Full event detail |
| GET | `/api/sentiment` | — | All ticker sentiment |
| GET | `/api/sentiment/:ticker` | — | One ticker's full report |
| GET | `/api/market/indices` | — | Market indices snapshot |
| GET | `/api/health` | — | Liveness check |

**Server conventions:** all errors funnel through `errorHandler` middleware; passwords hashed with bcryptjs; JWT secret from `.env` (dev fallback built in); DB auto-seeds on first start when empty.

---

## 9. Data Model (ER Diagram)

```mermaid
erDiagram
  users {
    string id PK
    string name
    string email UK
    string password "bcrypt hash"
    string avatar
    string watchlist "JSON array of tickers"
    string alert_preferences "JSON object"
    string created_at
  }
  companies {
    string id PK
    string name
    string ticker UK
    string sector
    string exchange
    string description
  }
  events {
    string id PK
    string type "ipo|earnings|leadership|dividend|merger"
    string company_id FK
    string title
    string date
    string status "upcoming|scheduled|completed"
    string description
    string tags "JSON array"
    string ipo_data "JSON or null"
    string earnings_data "JSON or null"
    string leadership_data "JSON or null"
    string key_highlights "JSON"
    string analyst_consensus "JSON or null"
    string market_impact "JSON or null"
    string related_event_ids "JSON array"
  }
  sentiment {
    string ticker PK
    string company
    int score "0-100"
    string level "bullish|neutral|bearish"
    real change_24h
    int news_count
    string headlines "JSON array"
    string history "JSON array of 7d scores"
    string source_breakdown "JSON array"
    int market_avg_score
    string updated_at
  }
  market_indices {
    string name PK
    string symbol
    real value
    real change
    real change_percent
  }
  companies ||--o{ events : "issues"
```

Design notes: SQLite has no native JSON — complex fields (`ipo_data`, `headlines`, …) are stored as JSON strings and parsed in route handlers before responding, so the mobile side always receives clean objects.

---

## 10. Security Design

| Concern | Mechanism |
|---|---|
| Password storage | bcryptjs hashing (server-side), never stored/returned plaintext |
| Session | JWT (7d) with `exp` claim; client decodes to schedule refresh |
| Token at rest | `react-native-encrypted-storage` (Keychain / Keystore), not AsyncStorage |
| Transport | HTTP on localhost/LAN (dev-only trust boundary; TLS terminates at a reverse proxy if ever hosted) |
| Authorization | `AuthGate` on watchlist/settings/profile mutations; guests get read-only public data |
| Auto-logout | Expiry checked at startup and after failed refresh |
| Secrets | `.env` on server (gitignored); no API keys required on client |

---

## 11. Cross-Cutting Concerns

| Concern | Implementation |
|---|---|
| **Offline** | NetInfo detection + AsyncStorage cache fallback + offline banner on Dashboard |
| **Loading UX** | Skeleton components (not spinners) on every major screen |
| **Errors** | EmptyState component with retry; global server error handler |
| **Accessibility** | accessibilityRole/Label on controls, dynamic text sizing, WCAG AA contrast audit |
| **Platform polish** | iOS spring transitions + native tabs; Android haptics + edge-to-edge |
| **Theming** | Tailwind via NativeWind + centralized `theme/` tokens; light/dark via `darkMode: 'media'` |
| **i18n** | Dependency-free `t()` engine with `en.ts` (locale files pluggable) |
| **Observability** | Sentry wrapper (activates if DSN + package present), dev analytics stub |
| **Updates** | CodePush wrapper (activates if package present) |
| **Testing** | Jest unit/component (80 tests) + Detox E2E scaffold; mocks isolated in `jest.setup.js` |
| **CI** | GitHub Actions: lint → typecheck → test → Android/iOS builds |

---

## 12. Key Design Decisions (ADR-lite)

| # | Decision | Alternatives rejected | Why |
|---|---|---|---|
| 1 | **Local-only backend** on dev machine | Render cloud hosting | FYP demo reliability, zero cost, single-machine simplicity |
| 2 | **sql.js** (WASM SQLite) | better-sqlite3, Postgres | Zero native build steps, file-based like SQLite, easy Render port later |
| 3 | **Zustand** | Redux Toolkit, Context | Minimal boilerplate, no providers, fits MVVM-VM role |
| 4 | **Feature-sliced folders** | Layer-only (screens/, components/) | Vertical slices keep related code co-located; scales with feature count |
| 5 | **Service façade + ApiClient** | fetch calls in stores | Enabled the mock→live swap without UI changes; single place for auth/401/timeout |
| 6 | **Cache-first with stale-on-error** | Cache-only when offline | Users see data instantly; API failures degrade gracefully |
| 7 | **Platform-switched tab navigators** | One JS tab bar everywhere | iOS gets native SF Symbols feel; Android gets full styling control |
| 8 | **Tokens in EncryptedStorage** | AsyncStorage | OS-levelKeychain/Keystore protection for credentials |
| 9 | **TypeScript pinned to 5.x** | TS 7 native preview | ESLint/@typescript-eslint toolchain incompatible with TS7 (fixed 2026-10-15) |
| 10 | **JSON-in-SQLite columns** | Normalized child tables for ipo/earnings data | Read-heavy FYP scope; single-row fetch per event; simplicity over 3NF |

---

## 13. Technology Stack

| Layer | Choice |
|---|---|
| Mobile framework | React Native 0.84 (New Architecture), React 19.2 |
| Language | TypeScript 5.9 (strict) |
| Navigation | React Navigation 7 (native-stack + bottom-tabs) |
| Styling | NativeWind v4 (Tailwind) + theme tokens |
| State | Zustand 5 |
| Animation | react-native-reanimated 4 |
| Device storage | react-native-encrypted-storage + AsyncStorage |
| Backend | Express 4 + TypeScript, sql.js (SQLite), JWT + bcryptjs |
| Runtime | Node ≥ 22.11 |
| Testing | Jest 29, react-test-renderer, Detox (E2E) |
| CI/CD | GitHub Actions, Fastlane, Metro bundler, Yarn |

---

## 14. How to Use These Diagrams

- **Browser (rendered):** open `architecture.html` in any browser (needs internet for the Mermaid CDN).
- **Image export:** paste any ```mermaid block into [mermaid.live](https://mermaid.live) → PNG/SVG download.
- **Report/defense:** `UML_DIAGRAMS.md` has the UML set (use case, navigation, sequence, class); this file has the engineering architecture.

*Document created 2026-10-15. Keep in sync with `Agent.md` when architecture changes.*
