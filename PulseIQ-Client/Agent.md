# PulseIQ — Project Master Plan & History

> **Maintained by the coding agent.** Updated after every session/step.
> Use this as the single source of truth for what is done, what is next, and where to resume.

---

## 1. Project Identity

| Field | Value |
|-------|-------|
| **Name** | PulseIQ |
| **Type** | React Native 0.84 mobile app (iOS + Android) |
| **Purpose** | Corporate financial event tracking (IPOs, earnings, leadership changes, dividends, mergers) with NLP-based sentiment analysis |
| **Language** | TypeScript (strict mode) |
| **Runtime** | React 19.2.3 |
| **Root** | `C:\Users\AliShan\Desktop\fyp\PulseIQ-Client\` |
| **Monorepo parent** | `C:\Users\AliShan\Desktop\fyp\` (references `PulseIQ-Client/`) |

---

## 2. Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | React Native 0.84 (New Architecture) |
| **Language** | TypeScript 5.8+ (strict) |
| **Navigation** | React Navigation 7 (`@react-navigation/native`, `native-stack`, `bottom-tabs`) |
| **Styling** | NativeWind v4 (Tailwind CSS) via `global.css` |
| **State** | Zustand 5 |
| **Animations** | react-native-reanimated 4 |
| **Icons (Android)** | `react-native-vector-icons` (Ionicons) |
| **Icons (iOS)** | SF Symbols (native bottom tab bar) |
| **SVG** | `react-native-svg` + `react-native-svg-transformer` |
| **Secure storage** | `react-native-encrypted-storage` (auth tokens) |
| **Cache storage** | `@react-native-async-storage/async-storage` |
| **Network detection** | `@react-native-community/netinfo` |
| **Safe areas** | `react-native-safe-area-context` |
| **Screens** | `react-native-screens` |
| **Testing** | Jest 29 + `react-test-renderer` |
| **Lint** | ESLint + Prettier |
| **Bundler** | Metro |
| **Package manager** | Yarn |
| **Node** | >= 22.11.0 |

---

## 3. Architecture Blueprint

### 3.1 Folder Structure

```
PulseIQ-Client/
├── __tests__/
│   ├── App.test.tsx                # Smoke test — app shell mounts
│   ├── EventsScreen.test.tsx       # Events list — renders, loading, error
│   └── SentimentScreen.test.tsx    # Sentiment list — renders, loading, error
├── android/                        # Native Android project (Gradle)
├── ios/                            # Native iOS project (Xcode + CocoaPods)
├── docs/fyp/
│   ├── ARCHITECTURE.md              # Full software architecture & design (layers, patterns, ER, sequences, ADRs)
│   ├── architecture.html            # Browser-rendered version of ARCHITECTURE.md (Mermaid diagrams live)
│   ├── PROGRESS_DEFENSE_SUMMARY.md  # Defense presentation summary
│   ├── UML_DIAGRAMS.md             # Mermaid diagrams (use case, nav, sequence, layers)
│   ├── MANUAL_TEST_LOG.md          # Manual + automated test checklist
│   └── NEXT_PHASE.md               # Post-defense roadmap slide content
├── src/
│   ├── app/
│   │   ├── App.tsx                 # Root component (SafeAreaProvider, StatusBar, HydrationProvider, NavigationContainer)
│   │   └── HydrationProvider.tsx   # Restores auth + onboarding state at startup with loading spinner
│   ├── assets/                     # Fonts, icons, images
│   ├── components/
│   │   ├── Button/                 # Re themed pressable button
│   │   ├── Card/                   # Reusable card wrapper
│   │   ├── charts/                 # FadeInView, SectionHeader, GradientRing, MiniBarChart, etc.
│   │   ├── Collapsible/            # Expandable section component
│   │   ├── Input/                  # Styled text input
│   │   ├── PressableScale/         # Animated scale pressable
│   │   ├── Screen/                 # Safe-area screen wrapper with tab bar padding
│   │   ├── Typography/             # Styled text components
│   │   └── index.ts                # Barrel exports
│   ├── config/
│   │   ├── constants.ts            # APP_NAME, STORAGE_KEYS, CACHE_KEYS, PAGINATION, ANIMATION_DURATION
│   │   └── env.ts                  # API_BASE_URL, API_KEY, IS_DEV from environment
│   ├── features/
│   │   ├── auth/
│   │   │   ├── screens/
│   │   │   │   ├── LoginScreen.tsx         # Email/password login with validation
│   │   │   │   ├── SignupScreen.tsx        # Name/email/password signup with validation
│   │   │   │   └── ForgotPasswordScreen.tsx # Email input for password reset
│   │   │   └── store/
│   │   │       └── useAuthStore.ts         # Auth state: login, signup, logout, restoreAuth, hydrate
│   │   ├── dashboard/
│   │   │   ├── components/                 # DashboardHeader, DashboardSearchBar, QuickActionsRow, MarketPulseStats, etc.
│   │   │   ├── data/
│   │   │   │   └── mockDashboard.ts        # Mock data helpers (getDashboardPulseStats, getWatchlistSentiment, etc.)
│   │   │   └── screens/
│   │   │       └── DashboardScreen.tsx     # Main dashboard with all sections + pull-to-refresh
│   │   ├── events/
│   │   │   ├── components/                 # EventCard, EventRow, IPODetailCard, EarningsDetailCard, etc.
│   │   │   ├── constants/                  # EVENT_TYPE_ICON, STATUS_STYLE, SENTIMENT_BADGE
│   │   │   ├── screens/
│   │   │   │   ├── EventsScreen.tsx        # Event list with search, filter chips, sections
│   │   │   │   └── EventDetailScreen.tsx   # Full event detail with type-specific cards
│   │   │   └── store/
│   │   │       └── useEventsStore.ts       # Events state with cache fallback
│   │   ├── market/
│   │   │   ├── screens/
│   │   │   │   └── MarketIndexDetailScreen.tsx # Index detail with price history chart
│   │   │   └── store/
│   │   │       └── useMarketIndicesStore.ts # Market indices with cache-first strategy
│   │   ├── onboarding/
│   │   │   └── screens/
│   │   │       └── OnboardingScreen.tsx    # First-launch onboarding carousel
│   │   ├── profile/
│   │   │   ├── screens/
│   │   │   │   ├── ProfileScreen.tsx       # Guest vs authenticated profile view
│   │   │   │   ├── SettingsScreen.tsx      # Theme and app settings toggles
│   │   │   │   └── EditProfileScreen.tsx   # Edit name/avatar form
│   │   │   └── components/                 # Profile-specific UI components
│   │   └── sentiment/
│   │       ├── components/                 # ScoreGauge, SentimentAIProcessing, SentimentDetailContent, etc.
│   │       ├── constants/                  # LEVEL_META, getLevelFromScore, AI_PROCESSING_STEPS
│   │       ├── screens/
│   │       │   ├── SentimentScreen.tsx     # Sentiment list with filter chips + AI loader
│   │       │   └── SentimentDetailScreen.tsx # Full sentiment report (charts, headlines, sources)
│   │       └── store/
│   │           ├── useSentimentStore.ts    # Sentiment state with cache fallback
│   │           └── useSentimentProcessedStore.ts # Tracks AI loader per ticker per session
│   ├── global.d.ts                         # Global TypeScript declarations
│   ├── hooks/
│   │   ├── useAppColorScheme.ts            # Theme detection hook
│   │   └── useKeyboard.ts                  # Keyboard visibility hook
│   ├── navigation/
│   │   ├── AndroidTabNavigator.tsx         # JS bottom tabs with Ionicons (Android)
│   │   ├── AuthNavigator.tsx               # Auth stack: Login → Signup → ForgotPassword
│   │   ├── IOSTabNavigator.tsx             # Native bottom tabs with SF Symbols (iOS)
│   │   ├── MainNavigator.tsx               # Platform-switch (iOS vs Android)
│   │   ├── RootNavigator.tsx               # Root stack: Onboarding → Main → Auth (modal)
│   │   ├── stacks/
│   │   │   ├── DashboardStack.tsx          # Dashboard → EventDetail
│   │   │   ├── EventsStack.tsx             # Events → EventDetail
│   │   │   ├── ProfileStack.tsx            # Profile → Settings / EditProfile
│   │   │   └── SentimentStack.tsx          # Sentiment → SentimentDetail
│   │   ├── tabScreens.tsx                  # Tab configuration (label, icon, component)
│   │   ├── types.ts                        # Fully typed navigation param lists
│   │   └── useTabBarContentPadding.ts      # Safe-area bottom padding hook
│   ├── services/
│   │   ├── analytics.ts                    # Dev-only analytics log/error stubs
│   │   ├── api.ts                          # Typed ApiClient (GET, POST, PUT, PATCH, DELETE) with auth, timeout, offline check
│   │   ├── cache.ts                        # AsyncStorage load/save JSON helpers
│   │   └── data.ts                         # Service layer (authService, eventService, marketService, sentimentService)
│   ├── store/
│   │   └── useGlobalStore.ts              # Global state (onboarding, loading, theme)
│   ├── theme/
│   │   ├── animation.ts                    # Animation duration presets
│   │   ├── colors.ts                       # Color palette
│   │   ├── gradients.ts                    # Gradient definitions
│   │   ├── index.ts                        # Barrel exports
│   │   ├── spacing.ts                      # Spacing scale
│   │   └── typography.ts                   # Font sizes, weights, line heights
│   ├── types/
│   │   └── index.ts                        # All domain types (User, FinancialEvent, SentimentData, MarketIndex, etc.)
│   └── utils/
│       ├── secureStorage.ts                # EncryptedStorage wrapper (save/load/remove)
│       └── storage.ts                      # AsyncStorage wrapper (save/load/remove)
├── index.js                                # App entry point
├── global.css                              # Tailwind directives (@tailwind base/components/utilities)
├── app.json                                # App metadata
├── babel.config.js                         # Babel config (RN preset, NativeWind, module-resolver, Reanimated)
├── metro.config.js                         # Metro bundler (svg-transformer + NativeWind)
├── tailwind.config.js                      # Tailwind/NativeWind config (custom colors, darkMode: 'media')
├── tsconfig.json                           # TypeScript config (path aliases, strict)
├── jest.config.js                          # Jest config (RN preset, moduleNameMapper for CSS)
├── jest.setup.js                           # Jest mocks (Reanimated, SafeArea, NetInfo, icons, storage)
├── .eslintrc.js                            # ESLint rules
├── .prettierrc.js                          # Prettier config
└── package.json                            # Dependencies & scripts
```

### 3.2 Navigation Map

```
RootNavigator (NativeStack — headerShown: false)
│
├── [OnboardingScreen]          (condition: !hasCompletedOnboarding, animation: fade)
│
├── MainNavigator               (always accessible)
│   │
│   ├── IOSTabNavigator         (Platform.OS === 'ios')
│   │   └── NativeBottomTab (unstable) — SF Symbols
│   │
│   ├── AndroidTabNavigator     (Platform.OS !== 'ios')
│   │   └── BottomTab (JS) — Ionicons, custom dark-mode style
│   │
│   └── Tabs (4):
│       ├── 📊 DashboardTab → DashboardStack (NativeStack)
│       │   ├── Dashboard (scroll view with all sections + pull-to-refresh)
│       │   └── EventDetail  { eventId: string }
│       ├── 📅 EventsTab    → EventsStack (NativeStack)
│       │   ├── Events      { filterType?: string } (list + search + filter chips)
│       │   └── EventDetail  { eventId: string }
│       ├── 📡 SentimentTab → SentimentStack (NativeStack)
│       │   ├── Sentiment (list + filter + AI processing loader)
│       │   └── SentimentDetail { ticker: string } (charts, headlines, sources)
│       └── 👤 ProfileTab   → ProfileStack (NativeStack)
│           ├── Profile (guest vs authenticated)
│           ├── Settings
│           └── EditProfile
│
└── AuthNavigator               (modal, slide_from_bottom)
    ├── Login    { redirect?: keyof MainTabParamList }
    ├── Signup
    └── ForgotPassword
```

**Cross-tab navigation:** Dashboard and Events can navigate to `SentimentDetail` (cross-tab) via `tabNav.navigate('SentimentTab', { screen: 'SentimentDetail', params: { ticker } })`.

### 3.3 State Management (Zustand Stores)

| Store | File | Key State | Methods |
|-------|------|-----------|---------|
| `useGlobalStore` | `src/store/useGlobalStore.ts` | `hasCompletedOnboarding`, `isLoading`, `themeOverride` | `completeOnboarding`, `setIsLoading`, `setThemeOverride`, `hydrate` |
| `useAuthStore` | `src/features/auth/store/useAuthStore.ts` | `user`, `token`, `isAuthenticated`, `isHydrated`, `isLoading`, `error` | `login`, `signup`, `logout`, `setHydrated`, `hydrate`, `restoreAuth` |
| `useEventsStore` | `src/features/events/store/useEventsStore.ts` | `events`, `isLoading`, `error` | `loadEvents`, `refreshEvents` |
| `useSentimentStore` | `src/features/sentiment/store/useSentimentStore.ts` | `sentiment`, `isLoading`, `error` | `loadSentiment`, `refreshSentiment`, `getByTicker` |
| `useMarketIndicesStore` | `src/features/market/store/useMarketIndicesStore.ts` | `marketIndices`, `isLoading`, `error` | `loadMarketIndices`, `refreshMarketIndices` |
| `useSentimentProcessedStore` | `src/features/sentiment/store/useSentimentProcessedStore.ts` | `processedTickers` (Set) | `isProcessed`, `markProcessed` |

### 3.4 Data Flow

```
Screen → Zustand Store (load/refresh) → data.ts Service Layer → ApiClient
                                                                    │
                                                    ┌───────────────┴───────────────┐
                                                    │                               │
                                          NetInfo check (offline?)       fetch() with AbortController
                                                                               │
                                                                       Backend API / Mock
                                                                               │
                                                                        JSON response
                                                                               │
                                                                    Store saves to cache
                                                                               │
                                                                    Error fallback → load cache
```

---

## 4. Completion Status (All Work)

> **Read this first:** "✅ Complete" below means the **UI, components and client wiring** are finished and the quality gates passed. It does *not* mean every path reaches a real backend — several features are stubbed, simulated or device-local. See **§7 Remaining Work (Known Gaps & Backlog)** for the audited list of what is fake, dead or missing.

### 4.1 Project Scaffolding & Config ✅ Complete

| Item | Files | Status |
|------|-------|--------|
| React Native 0.84 init with New Architecture | `index.js`, `app.json`, `package.json` | ✅ |
| TypeScript strict mode | `tsconfig.json` | ✅ |
| Path aliases (Babel + TS) | `babel.config.js`, `tsconfig.json` | ✅ |
| NativeWind v4 + Tailwind CSS | `global.css`, `tailwind.config.js`, `metro.config.js` | ✅ |
| SVG transformer | `metro.config.js` | ✅ |
| Reanimated plugin | `babel.config.js` | ✅ |
| Jest config + mocks | `jest.config.js`, `jest.setup.js` | ✅ |
| ESLint + Prettier | `.eslintrc.js`, `.prettierrc.js` | ✅ |

### 4.2 Theme System ✅ Complete

| File | Content |
|------|---------|
| `src/theme/colors.ts` | Light/dark color palette |
| `src/theme/spacing.ts` | Spacing scale |
| `src/theme/typography.ts` | Font sizes, weights, line heights |
| `src/theme/gradients.ts` | Gradient definitions |
| `src/theme/animation.ts` | Animation duration presets |
| `src/theme/index.ts` | Barrel exports |

### 4.3 Shared Components ✅ Complete

| Component | Description |
|-----------|-------------|
| `Button/` | Themed pressable with variants |
| `Card/` | Reusable card container |
| `Input/` | Styled text input with validation states |
| `Typography/` | Text components (H1, H2, Body, Caption, etc.) |
| `Screen/` | Safe-area wrapper with tab bar padding |
| `PressableScale/` | Animated scale-down pressable |
| `Collapsible/` | Expandable section |
| `charts/FadeInView` | Fade-in animation wrapper |
| `charts/SectionHeader` | Section title with optional action |
| `charts/MiniBarChart` | Small bar chart |
| `charts/GradientRing` | Gradient ring/donut chart |
| `charts/GradientProgressBar` | Gradient progress bar |
| `charts/SoftCard` | Soft-styled card |

### 4.4 Navigation ✅ Complete

| File | Purpose |
|------|---------|
| `src/navigation/types.ts` | All param lists + composite navigation types |
| `src/navigation/RootNavigator.tsx` | Root stack (Onboarding, Main, Auth modal) |
| `src/navigation/MainNavigator.tsx` | Platform-aware tab navigator switch |
| `src/navigation/AuthNavigator.tsx` | Auth stack (Login, Signup, ForgotPassword) |
| `src/navigation/IOSTabNavigator.tsx` | Native bottom tabs with SF Symbols |
| `src/navigation/AndroidTabNavigator.tsx` | JS bottom tabs with Ionicons |
| `src/navigation/tabScreens.tsx` | Tab screen configuration |
| `src/navigation/useTabBarContentPadding.ts` | Tab-bar-safe bottom padding |
| `src/navigation/stacks/DashboardStack.tsx` | Dashboard → EventDetail |
| `src/navigation/stacks/EventsStack.tsx` | Events → EventDetail |
| `src/navigation/stacks/SentimentStack.tsx` | Sentiment → SentimentDetail |
| `src/navigation/stacks/ProfileStack.tsx` | Profile → Settings / EditProfile |

### 4.5 Services ✅ Complete (Stub Ready)

| File | Content |
|------|---------|
| `src/services/api.ts` | Typed ApiClient with auth, timeout, offline check, error handling |
| `src/services/data.ts` | Service layer (authService, eventService, marketService, sentimentService) |
| `src/services/cache.ts` | AsyncStorage cache helpers |
| `src/services/analytics.ts` | Dev-only analytics stub |

### 4.6 Auth Feature ✅ Complete

| File | Status | Notes |
|------|--------|-------|
| `LoginScreen.tsx` | ✅ | Email/password with validation |
| `SignupScreen.tsx` | ✅ | Name/email/password with validation |
| `ForgotPasswordScreen.tsx` | ✅ | Email input flow |
| `useAuthStore.ts` | ✅ | Login/signup/logout with secure storage persistence |
| Secure storage | ✅ | `react-native-encrypted-storage` wrapper |
| Hydration | ✅ | `HydrationProvider.tsx` restores auth state at startup |
| Auth guards | ✅ Complete | AuthGate on watchlist, Settings, EditProfile, AlertPreferences (Phase 6); guest profile view is by design |

### 4.7 Onboarding ✅ Complete

| File | Status |
|------|--------|
| `OnboardingScreen.tsx` | ✅ |
| Gating via `useGlobalStore.hasCompletedOnboarding` | ✅ |
| Persistence via AsyncStorage (`STORAGE_KEYS.ONBOARDING_COMPLETED`) | ✅ |

### 4.8 Dashboard Feature ✅ Complete

| Component/Screen | Status | Notes |
|-----------------|--------|-------|
| `DashboardScreen.tsx` | ✅ | Full scroll view with all sections, pull-to-refresh |
| `DashboardHeader` | ✅ | Greeting + notifications icon (auth-gated) |
| `DashboardSearchBar` | ✅ | Navigates to Events tab |
| `QuickActionsRow` | ✅ | Quick filter actions (All, IPOs, Earnings, Leadership, Sentiment) |
| `MarketPulseStats` | ✅ | Stats cards (total events, avg sentiment, market mood) |
| `OverallMarketMoodCard` | ✅ | Overall sentiment gauge |
| `MarketIndicesCarousel` | ✅ | Horizontal scrolling index cards |
| `WatchlistSection` | ✅ | Watchlist items with ticker navigation (auth-gated) |
| `SentimentSnapshotCard` | ✅ | Top sentiment cards with stagger animation |
| `TrendingHeadlinesCard` | ✅ | Trending headlines list |
| `EventRow` | ✅ | Event row with navigation to EventDetail |
| Pull-to-refresh | ✅ | Refreshes events, sentiment, and market indices |
| Offline banner | ✅ | Yellow banner when offline + cache messaging |
| Market loading/error | ✅ | Loading state + red error banner |

### 4.9 Events Feature ✅ Complete

| Component/Screen | Status | Notes |
|-----------------|--------|-------|
| `EventsScreen.tsx` | ✅ | List with search bar, filter chips, sections |
| `EventDetailScreen.tsx` | ✅ | Full event detail with type-specific cards |
| `IPODetailCard` | ✅ | IPO-specific data display |
| `EarningsDetailCard` | ✅ | Earnings-specific data display |
| `LeadershipDetailCard` | ✅ | Leadership change-specific data display |
| `RelatedEventsSection` | ✅ | Related events navigation |
| `SentimentPreviewCard` | ✅ | Preview linking to SentimentDetail |
| Search | ✅ | Filters events by ticker/company name |
| Filter chips | ✅ | All, IPOs, Earnings, Leadership, Dividends, Mergers |
| Cache fallback | ✅ | AsyncStorage cache when API fails |

### 4.10 Sentiment Feature ✅ Complete

| Component/Screen | Status | Notes |
|-----------------|--------|-------|
| `SentimentScreen.tsx` | ✅ | List with filter chips, AI loader |
| `SentimentDetailScreen.tsx` | ✅ | Full report (charts, headlines, sources) |
| `ScoreGauge` | ✅ | Visual score gauge component |
| `SentimentAIProcessing` | ✅ | 6-step animated AI processing loader |
| `SentimentDetailContent` | ✅ | Charts, headline list, source breakdown |
| Filter chips (Bullish/Bearish/All) | ✅ | |
| Per-ticker session memory | ✅ | `useSentimentProcessedStore` skips loader on revisit |
| Cache fallback | ✅ | AsyncStorage cache when API fails |

### 4.11 Profile Feature ✅ Complete

| Screen | Status | Notes |
|--------|--------|-------|
| `ProfileScreen.tsx` | ✅ | Guest (benefits + sign in/up) vs authenticated (stats + menu) |
| `SettingsScreen.tsx` | ✅ | Theme toggle, app settings |
| `EditProfileScreen.tsx` | ✅ | Edit name, avatar form |
| Logout | ✅ | Clears auth state + cache |

### 4.12 Testing ✅ Complete (115/115 as of 2026-10-29)

> Original 80-test snapshot below (2026-07 era). Live totals are tracked in §4.13: the suite grew to **15 files / 115 tests** via `useGlobalStore.test.ts`, `api.test.ts` additions, and `notifications.test.ts` (earnings-notify trigger, notification settings/permission, biometrics service).

| Test File | Tests | Status |
|-----------|-------|--------|
| `__tests__/App.test.tsx` | 1 | ✅ App shell mounts without crash |
| `__tests__/EventsScreen.test.tsx` | 3 | ✅ Renders list, error state, loading state |
| `__tests__/SentimentScreen.test.tsx` | 3 | ✅ Renders list, error state, loading state |
| `__tests__/useAuthStore.test.tsx` | 12 | ✅ Auth store: login, signup, logout, hydrate, restoreAuth |
| `__tests__/EventDetailScreen.test.tsx` | 5 | ✅ Renders event details, not-found, IPO/leadership cards, loadEvents |
| `__tests__/DashboardScreen.test.tsx` | 7 | ✅ Renders, loads data, market loading/error, offline banner, auth header, stats |
| `__tests__/api.test.ts` | 15 | ✅ Token management, offline detection, HTTP methods, error handling, logging |
| `__tests__/SentimentDetailScreen.test.tsx` | 4 | ✅ Renders, no-data state, already-processed, loadSentiment |
| `__tests__/ProfileScreen.test.tsx` | 4 | ✅ Guest/authenticated render, formatInitials, formatDate |
| `__tests__/NavigationFlow.test.tsx` | 3 | ✅ Onboarding gating, Main render, store interaction |
| `__tests__/hooks.test.tsx` | 4 | ✅ useAppColorScheme, useIsDark, useKeyboard |
| `__tests__/FormValidation.test.tsx` | 13 | ✅ Email/password/name validators, password strength, LoginScreen/SignupScreen render |
| **Total** | **80** | **All passing** |

### 4.13 Validation Gates (Last Known)

| Gate | Result | Date |
|------|--------|------|
| `yarn tsc --noEmit` | ✅ Passed | 2026-10-15 |
| `yarn test --runInBand` | ✅ Passed (12 suites, 80 tests) | 2026-10-15 |
| `yarn lint` | ✅ Passed (0 errors, 81 warnings — warnings non-blocking) | 2026-10-15 |
| Full gate re-run (backend typecheck, client tsc, lint, jest) | ✅ Passed — tsc clean, lint 0 errors / 102 warnings, jest 12 suites 88/88 | 2026-10-26 |
| Client gates after 2026-10-29 session (env rewrite + dead-code deletion + Events labelling) | ✅ Passed — tsc clean, lint 0 errors / 104 warnings (2 pre-existing, unrelated files), jest 14 suites 100/100 | 2026-10-29 |
| Full gates after 2026-10-29 backlog session (backend test suite + P2 + client P1s) | ✅ Passed — backend typecheck clean + jest **8 suites 68/68**; client tsc clean, lint 0 errors / 108 warnings, jest **15 suites 115/115** | 2026-10-29 |

---

## 5. A–Z Project Completion Roadmap

### Phase 1: Foundation & Infrastructure ✅ COMPLETE
- [x] Project scaffolding (RN 0.84, TypeScript, NativeWind, Metro)
- [x] ESLint + Prettier + Jest setup
- [x] Theme system (colors, spacing, typography, gradients, animations)
- [x] Shared component library (Button, Card, Input, Typography, Screen, PressableScale, Collapsible)
- [x] Chart components (FadeInView, SectionHeader, MiniBarChart, GradientRing, GradientProgressBar, SoftCard)
- [x] Navigation system (Root, Main, Auth, all stacks, types, tab screens)
- [x] Service layer (ApiClient, data.ts, cache.ts, analytics.ts)
- [x] Utilities (storage.ts, secureStorage.ts)
- [x] Path aliases (Babel + TypeScript)

### Phase 2: Core UI Features ✅ COMPLETE
- [x] Onboarding screen + gating
- [x] Auth screens (Login, Signup, ForgotPassword) + Zustand store + secure storage
- [x] Auth hydration at startup
- [x] Dashboard with all sections (header, search, quick actions, stats, market indices, watchlist, sentiment, events)
- [x] Events list with search + filter chips + sections
- [x] Event detail with type-specific cards (IPO, earnings, leadership) + related events + sentiment preview
- [x] Sentiment list with filter chips + AI processing loader
- [x] Sentiment detail with charts, headlines, source breakdown
- [x] Profile screen (guest vs authenticated)
- [x] Settings screen
- [x] Edit Profile screen

### Phase 3: Offline & Error Resilience ✅ COMPLETE
- [x] Cache fallback for events, sentiment, and market indices
- [x] NetInfo offline detection
- [x] Offline banner on Dashboard
- [x] Error banners with retry messaging
- [x] Safe empty states
- [x] Loading states across all lists

### Phase 4: Testing & Validation ✅ COMPLETE
- [x] App smoke test (`App.test.tsx`)
- [x] Events screen tests (render, error, loading)
- [x] Sentiment screen tests (render, error, loading)
- [x] Auth store unit tests
- [x] Event detail screen tests (render, error, IPO/leadership cards)
- [x] Dashboard screen tests (render, sections, offline banner, market error/loading, stats)
- [x] Sentiment detail screen tests (render, no-data, already-processed, loadSentiment)
- [x] Profile screen tests (guest/authenticated render, formatInitials, formatDate)
- [x] Navigation flow tests (RootNavigator onboarding gating, MainNavigator/AuthNavigator mock isolation)
- [x] Hook tests (useAppColorScheme, useIsDark, useKeyboard)
- [x] API client unit tests (token management, offline, HTTP methods, error handling, logging)
- [x] Form validation tests (isValidEmail, isValidPassword, isValidName, getPasswordStrength, LoginScreen render, SignupScreen render)

### Phase 5: Backend API Integration ✅ COMPLETE

- [x] Create Express + TypeScript server scaffold
- [x] SQLite database schema (users, companies, events, sentiment, market_indices)
- [x] Seed data from frontend mock files (12 events, 13 tickers, 5 indices, 2 users)
- [x] Auth endpoints: login, signup, token refresh (JWT + bcryptjs)
- [x] Events endpoints: list (paginated), detail, search
- [x] Sentiment endpoints: list, per-ticker detail
- [x] Market indices endpoint
- [x] CORS, error handler, middleware
- [x] Deploy backend — **local-only since 2026-10-15**: backend runs on the dev machine (`backend/` + SQLite file); cloud hosting (Render) dropped by user decision — `render.yaml` and `deploy-backend.yml` kept only as optional future reference
- [x] Replace frontend mock data with live API calls (already wired via ApiClient)
- [x] Environment-based config (dev/staging/prod) — `env.ts` with `DEV_API` / `PROD_API`, `NODE_ENV` switcher

### Phase 6: Auth Guards & Personalization ✅ COMPLETE
- [x] Full auth guard on watchlist — sign-in prompt via `AuthGate` component
- [x] Auth guard on account-only actions — SettingsScreen, EditProfileScreen wrapped with `AuthGate`
- [x] Token refresh cycle — 401 auto-retry in api.ts + scheduled refresh 5min before expiry
- [x] Auto-logout on token expiry — decode JWT `exp` claim on restoreAuth, auto-clear on refresh failure
- [x] Watchlist add/remove from event detail — toggle button on EventDetailScreen, uses `useAuthStore.addToWatchlist`/`removeFromWatchlist`
- [x] Alerts (price/news/earnings) for watchlist items — `AlertPreferences` stored on User, `AlertPreferencesScreen` with per-type toggles, backend schema + routes updated
- [x] Biometric auth option — `biometricEnabled`/`biometricAvailable` state in auth store, toggle in SettingsScreen, persisted via secure storage

### Phase 7: UX Polish & Accessibility ✅ COMPLETE (10/10)
- [x] Skeleton loading screens (events, sentiment, dashboard, event detail, sentiment detail)
- [x] Refined empty states — reusable `EmptyState` component with icon, title, subtitle, action button; integrated into EventsScreen and SentimentScreen
- [x] Pull-to-refresh micro-animations — `PulseRefreshControl` with brand indigo tint colors, native bounce feel
- [x] Haptic feedback on key interactions — `haptics.ts` util, integrated into `PressableScale` and tab bar
- [x] Android-specific polish — StatusBar translucent/transparent, edge-to-edge via `SafeAreaProvider` + `react-native-screens`
- [x] iOS-specific polish — spring navigation animations (`springScreenOptions` with `animation: 'slide_from_right'`, 350ms duration) applied to all 4 stack navigators; native tab bar with SF Symbols
- [x] Screen reader labels — `accessibilityRole`, `accessibilityLabel` on Button, Input, tab bar, LoginScreen
- [x] Dynamic text sizing — `useDynamicText` hook with `useAdjustedFontSize`/`getAdjustedFontSize`
- [x] Color contrast audit — fixed `text-zinc-400` → `text-zinc-500` across 31 files (79 occurrences) to meet WCAG AA (≥4.5:1 light mode, ≥10.7:1 dark mode)
- [x] Tablet layout adaptation — `Screen` component constrains content to 720px max-width centered on screens ≥768px

### Phase 8: Advanced Features ✅ COMPLETE (6/6)
- [x] Deep linking (event detail, sentiment detail) — `linking.ts` with `pulseiq://`/`https://pulseiq.app/` schemes, `NavigationContainer` wired
- [x] Share sheets (event, sentiment report) — `share.ts` util, share button on EventDetailScreen + SentimentDetailContent
- [x] Offline read cache for recent views — `recentViews.ts` tracks last 20 events/sentiments viewed, auto-logged on detail screens
- [x] Portfolio/watchlist performance charts — SVG multi-line chart in `WatchlistPerformanceCard` comparing watchlist items' 7d score trends, shown on Dashboard when ≥2 items in watchlist
- [x] Push notifications — `notifications.ts` service with permission handling (Android POST_NOTIFICATIONS), settings persistence, local fallback via Alert; integrated with existing toggle in SettingsScreen
- [x] Multi-language support (i18n) — lightweight `i18n/index.ts` with `t()` function and `en.ts` translation keys (no extra package needed); ready for additional locale files

### Phase 9: Production Readiness ❌ REMOVED FROM SCOPE (2026-10-29)

> **Removed by user decision** — this is a bachelor FYP: there is no App Store / Play Store release, so store upload, TestFlight/Play lanes, Sentry, CodePush and app-store config are **not part of the project anymore**. The only outstanding item (beta store upload, needs Apple/Google credentials) is cancelled.
>
> Already-built artifacts stay in the repo as harmless leftovers (`fastlane/`, `RELEASE.md`, `sentry.ts`, `codePush.ts`, `PrivacyPolicyScreen`/`TermsOfServiceScreen` — the latter two are real, user-facing screens linked from Settings and worth keeping). Do not spend further work on this phase; §7.3 "stubs that silently no-op" entries for Sentry/CodePush are therefore accepted-as-is, not backlog.

### Phase 10: CI/CD & DevOps — LOCAL FYP SCOPE
> CI and local quality gates remain in scope. The project is local-only; cloud deployment, store release, Sentry, and CodePush were explicitly removed from scope. The stale Render deploy workflow was removed on 2026-11-02.
- [x] GitHub Actions CI pipeline — `.github/workflows/ci.yml` runs lint, typecheck, tests, and Android/iOS builds.
- [~] Detox device E2E — configuration exists, but no emulator/device E2E is run per the user's explicit exception.
- Out of scope: Render/cloud backend deployment, App Store/Play Store release, Sentry and CodePush.

### Phase 11: Python Data Pipeline (fyp/python/) — COMPLETE (6/6)

> Fresh-news / events / prices / leadership-change scrapers that feed the app via a JSON outbox. Python **never** writes `pulseiq.db` directly (sql.js whole-file rewrite would clobber it); jobs publish atomic JSON envelopes to `python/data/outbox/` and `backend/src/services/importer.ts` polls them (startup + 60s, stale-reject >24h, upsert via `execute()`, moves finished envelopes to `outbox/imported/`). Full plan + policy in `python/README.md`.

- [x] **Phase 1 — scaffold** ✅ (2026-10-26): `pulseiq_scrape` package (config, freshness, models, http, store, outbox, jobs registry, runner, cli, log), `run.py` CLI (`list`/`run`/`status`/`schedule`-stub), tooling (requirements.txt, ruff.toml, .env.example, .gitignore, README.md), venv + deps installed, tests green, ruff clean.
- [x] **Phase 2 — fresh events** ✅ (2026-10-26): `sources/nasdaq_calendar.py` (earnings/dividends per-date + IPO single fetch), `transform.py` (real API field names: `symbol`/`time`/`fiscalQuarterEnding`, `dividend_Ex_Date` MM/DD/YYYY → ISO), `jobs/sync_events.py` (7 business-day lookahead, universe filter, deterministic ids), backend `services/importer.ts` wired into `app.ts:start()`. **Live E2E verified**: 8 real earnings events (BA/GOOG/MSFT/AMZN/INTC/SBUX/RDDT/AAPL) → outbox → imported → `/api/events` = 20 total (12 seed + 8 scraped); detail endpoint parses `earningsData`; second run proved idempotent (total stays 20, tags upserted). 75 tests, ruff + typecheck clean. Findings: Nasdaq CDN drops non-browser UAs with connection timeout (default UA is now Chrome-shaped; SEC keeps `SEC_USER_AGENT`); IPO endpoint has no date-window query (`/api/ipo/calendar`, month/year params ignored, `upcoming` often empty).
- [x] **Phase 3 — fresh news** ✅ (2026-10-27): `sources/rss_feeds.py` (feedparser: Yahoo per-ticker RSS, MarketWatch, CNBC US Top News, Google News fallback w/ publisher attribution), `jobs/sync_news.py` (24h freshness, per-ticker cap, keep-first hash dedupe, MARKET tag for marketwide, store journal + 30d prune), backend `news_items` table + `importNews` upsert + 7-day prune, `/api/news` now serves pipeline rows merged with the live feed (pipeline-first, URL-dedupe, newest-first). **Live E2E verified**: 152 fresh headlines (13 tickers + MARKET) → outbox → imported → `/api/news?ticker=AAPL` = `pipeline+live`; second run/import idempotent. 89 tests, ruff + typecheck clean.
- [x] **Phase 4 — prices** ✅ (2026-10-27): **direct Yahoo v8 chart API instead of yfinance** (v7/v10 quote endpoints 401 without a cookie crumb; v8 chart proven keyless): `sources/yahoo_prices.py` + `jobs/sync_prices.py` (universe + 5 indices, `PRICES_RANGE=1mo` → ~21 daily bars/symbol, local `price_bars` journal upsert), backend `price_bars` table + `importPrices` (90d prune) + `/api/market/history/:ticker` now merges pipeline bars with the live provider (`pipeline+live`, live wins same-day, range-scoped maxPoints; `1d` intraday stays live-only). **Live E2E verified**: 358 bars for 17/18 symbols (SHEIN → 404, not a Yahoo symbol) → imported → `/api/market/history/AAPL?range=1mo` = `pipeline+live`, 21 points; second run idempotent. 100 tests, ruff + typecheck clean.
- [x] **Phase 5 — leadership / mergers** ✅ (2026-10-27): two-path `jobs/sync_leadership.py` (4h cadence) → `outbox/leadership.json`. **Path 1 — SEC EDGAR** (`sources/sec_edgar.py`): ticker→CIK map (24h cache), per-CIK recent filings (1h cache, `filings.recent` parallel-array flattening), 8-K rows whose `items` field contains `5.02` inside `LEADERSHIP_FILING_LOOKBACK_DAYS` (default 365 — filings are dated facts), filing document → tag-stripped Item 5.02 body snippet (24h cache, section-header skip + sentence-boundary trim ≤600 chars); `transform.sec_8k_to_event` builds the event from **real SEC text** (description = filing body, role/people/effective-date extracted best-effort, ids `leadership:{TICKER}:{accession}`). **Path 2 — headline signals** (`signals.py`): departure verbs scan title+summary; appointment/M&A require title-only verb+role (summary excerpts are false-positive prone); fresh rows from the local news journal inside `EVENT_NEWS_MAX_AGE_DAYS` (3d), ids `leadership|merger:{TICKER}:n{item_id}`; either path survives the other failing. Backend: `leadership` envelope stem → reuses `importEvents` (one line — items already match the event shape incl. company FK). **Live E2E verified**: **36 events (28 EDGAR 8-K + 8 headline signals)** → outbox → `imported 36, skipped 0` → `/api/events?type=leadership` = 32 + 7 merger; by-id returns full `leadershipData` (AAPL: Tim Cook → John Ternus, effective 2026-09-01, description = actual 8-K body); second run idempotent. **Two pre-existing bugs found+fixed en route**: (a) `/api/events?type=` never forwarded `params` to `queryAll` → *every* type filter returned 0 since Phase 2; (b) `PoliteHttp.cache_dir` defaulted to `None` → all `cache=True` calls silently no-oped (now defaults to `config.RAW_CACHE_DIR`; TTLs already match cadences — RSS 900s = 15-min news). 130 tests, ruff + typecheck clean.
- [x] **Phase 6 — scheduler + docs** ✅ (2026-10-27): `pulseiq_scrape/scheduler.py` — APScheduler `BackgroundScheduler` (`APScheduler>=3.10,<4` + `tzdata` pinned in requirements for Windows `ZoneInfo`), one `IntervalTrigger` per registered job (cadence + tz from `config.CADENCE`/`TIMEZONE=Asia/Karachi`, `max_instances=1`, `coalesce=True`, `misfire_grace_time` = one full cadence — late beats skipped), **staggered startup** (`next_run_time = now + index×10s` → data within a minute, no host burst), every run goes through `runner.run_job` → `job_runs` exactly like `run.py run`; `_health_check` every 5 min logs warnings for never-ran / last-run-failed / stale (>2× cadence, same rule as `run.py status`); outcomes to the rotating file log (now actually wired — `setup_logging()` was never called before; `apscheduler` logger kept at WARNING); Ctrl+C → `shutdown(wait=True)`, second Ctrl+C → forced. `cli._cmd_schedule` invokes it (honest exit-2 stub retired). **Live E2E verified**: `python run.py schedule` → 4 jobs listed with first-run offsets → `logs/scraper.log` shows staggered fires (events t+0, leadership t+10, news t+20, prices t+30) all `done`, **`sync_news` re-fired at t+15min** (interval cadence live), importer auto-ingested all four envelopes (`events 9 / leadership 36 / news 153 / prices 358`), `run.py status` = all ok + outbox empty. 137 tests, ruff + typecheck clean.

### Phase 12: FinBERT Sentiment Model — ✅ COMPLETE (2026-11-02; shipped in `46e31f3`)

> `score_sentiment` runs **FinBERT** (`ProsusAI/finbert`, local CPU, no API key) over fresh pipeline headlines, publishes per-headline scores through the outbox, and `computeSentiment` consumes them with keyword fallback. Implementation, validation gates, and the live model → outbox → backend import flow are verified. The six-job scheduler expectation is now met: weekly `sync_profiles` is registered and wired through the SEC metadata outbox importer. The full architecture, score design, execution checklist, and honesty rules are in the §6 entries dated 2026-11-02. **Shipped:** committed and pushed to `alishankhan126/PulseIQ` `main` as `46e31f3` ("Implement FinBERT sentiment and SEC profile sync", 2026-11-02 23:31 +0500); working tree clean, `main` == `origin/main` (re-verified 2026-11-21).

---

## 6. Active Focus & Daily Session Log

> This section is updated by the coding agent after every session.
> Each entry records: date, tasks worked on, files touched, next actions.

---

### Session — 2026-07-17 (Initial)

**Context:** Full project exploration and knowledge graph build.

**Work done:**
- Read README.md, ASSISTANT_PROJECT_HISTORY.md, and all FYP docs
- Explored entire `src/` directory structure
- Read key files: App.tsx, HydrationProvider.tsx, all navigators, all stores, services, config, types, utils, theme
- Read all test files (App.test.tsx, EventsScreen.test.tsx, SentimentScreen.test.tsx)
- Verified project state against ASSISTANT_PROJECT_HISTORY.md
- Created comprehensive master plan in this file

**Files touched:**
- `ASSISTANT_PROJECT_HISTORY.md` — complete rewrite with master plan

**Validation results:**
- (Not run this session — file read only)

**Next actions:**
- Present this plan to the user and confirm priorities
- Begin Phase 4 (Testing) or Phase 5 (Backend) based on user direction

---

### Session — 2026-07-17 (Backend API Phase 5)

**Context:** Started Phase 5 — built the entire backend from scratch.

**Work done:**
- Created `backend/` directory with TypeScript Express server
- Set up sql.js (SQLite) database with full schema (users, companies, events, sentiment, market_indices)
- Seeded database with exact data from frontend mocks (12 events, 13 sentiment tickers, 5 market indices, 2 users)
- Implemented all 8 API endpoints:
  - `POST /api/auth/login`, `/api/auth/signup`, `/api/auth/refresh` — JWT-based auth with bcryptjs
  - `GET /api/events`, `GET /api/events/:id`, `GET /api/events/search` — with pagination and search
  - `GET /api/market/indices` — market indices
  - `GET /api/sentiment`, `GET /api/sentiment/:ticker` — sentiment data with JSON parsing
- Added middleware: CORS, JSON parser, JWT auth guard, global error handler
- Updated frontend `env.ts` to use local backend in dev mode

**Files touched:**
- `backend/package.json`, `backend/tsconfig.json`, `backend/.env`, `backend/.env.example`
- `backend/src/index.ts`, `backend/src/app.ts`
- `backend/src/config/env.ts`
- `backend/src/types/index.ts`
- `backend/src/db/connection.ts`, `backend/src/db/schema.ts`, `backend/src/db/seed.ts`
- `backend/src/middleware/auth.ts`, `backend/src/middleware/errorHandler.ts`
- `backend/src/routes/auth.ts`, `backend/src/routes/events.ts`, `backend/src/routes/market.ts`, `backend/src/routes/sentiment.ts`
- `PulseIQ-Client/src/config/env.ts`

**Validation results:**
- `npx tsc --noEmit` ✅ (TypeScript clean)
- `npx tsx src/db/seed.ts` ✅ (Database seeded)
- All 8 API endpoints tested and working ✅

**Next actions:**
- Begin Phase 4 (Testing) or connect React Native app to live backend
- Add remaining tests for auth store, dashboard, profile, etc.

---

### Session — 2026-07-18 (Phase 4 Tests)

**Context:** Writing test suite for auth store and EventDetailScreen.

**Work done:**
- Wrote `__tests__/useAuthStore.test.tsx` — 12 unit tests covering: initial state, login (success/loading/error/string rejection), signup (success/error), logout, setHydrated, hydrate (with token/without), restoreAuth
- Wrote `__tests__/EventDetailScreen.test.tsx` — 5 tests covering: renders event details, shows not-found, IPO/leadership cards, loadEvents trigger
- Wrote `__tests__/DashboardScreen.test.tsx` — 7 tests covering: renders, load functions, market loading/error banners, offline banner, auth header, stats computation
- Wrote `__tests__/api.test.ts` — 15 tests covering: setAuthToken/clearAuthToken, offline detection, GET/POST/PUT/PATCH/DELETE, error handling, analytics logging
- Wrote `__tests__/SentimentDetailScreen.test.tsx` — 4 tests: renders, no-data, already-processed, loadSentiment
- Wrote `__tests__/ProfileScreen.test.tsx` — 4 tests: guest/authenticated render, formatInitials, formatDate
- Wrote `__tests__/NavigationFlow.test.tsx` — 3 tests: RootNavigator onboarding gating, MainNavigator/AuthNavigator mock isolation
- Wrote `__tests__/hooks.test.tsx` — 4 tests: useAppColorScheme, useIsDark, useKeyboard initial state
- Wrote `__tests__/FormValidation.test.tsx` — 13 tests: isValidEmail, isValidPassword, isValidName, getPasswordStrength, LoginScreen/SignupScreen render
- Verified all 74 tests pass (12 suites, no failures)
- Updated ASSISTANT_PROJECT_HISTORY.md: Phase 4 marked complete, testing table, validation gates, session log

**Files touched:**
- `PulseIQ-Client/__tests__/useAuthStore.test.tsx` — new file (12 tests)
- `PulseIQ-Client/__tests__/EventDetailScreen.test.tsx` — new file (5 tests)
- `PulseIQ-Client/__tests__/DashboardScreen.test.tsx` — new file (7 tests)
- `PulseIQ-Client/__tests__/api.test.ts` — new file (15 tests)
- `PulseIQ-Client/__tests__/SentimentDetailScreen.test.tsx` — new file (4 tests)
- `PulseIQ-Client/__tests__/ProfileScreen.test.tsx` — new file (4 tests)
- `PulseIQ-Client/__tests__/NavigationFlow.test.tsx` — new file (3 tests)
- `PulseIQ-Client/__tests__/hooks.test.tsx` — new file (4 tests)
- `PulseIQ-Client/__tests__/FormValidation.test.tsx` — new file (13 tests)
- `PulseIQ-Client/ASSISTANT_PROJECT_HISTORY.md` — updated testing status and session log

**Validation results:**
- `npx jest --runInBand` ✅ (12 suites, 74 tests, all passing)

**Next actions:**
- Phase 5 remaining: deploy backend, replace frontend mock data with live API, analytics/crash reporting, env-based config
- Phase 6 (Auth Guards & Personalization) — continue with remaining items

### Session — 2026-07-19 (Phase 6 Auth Guards)

**Context:** Implementing Phase 6 — token refresh, auth guards, watchlist state.

**Work done:**
- Created `AuthGate` component — reusable wrapper that shows sign-in prompt for unauthenticated users
- Added 401 auto-refresh to `api.ts` — intercepted 401 responses trigger token refresh via registered handler, then retry original request
- Added `TOKEN_REFRESH_BUFFER` (5 min) constant to `config/constants.ts`
- Updated `useAuthStore`:
  - JWT payload decode → check `exp` claim for expiry
  - `restoreAuth` checks expiry on startup; attempts `/auth/refresh` if expired, auto-logout on failure
  - `refreshToken()` method — calls `/auth/refresh`, persists new token, re-schedules refresh
  - `scheduleTokenRefresh()` — sets timeout to refresh 5 min before expiry
  - `addToWatchlist(ticker)` / `removeFromWatchlist(ticker)` — updates `user.watchlist` locally + secure storage
  - `registerRefreshHandler()` — wires `api.setRefreshTokenHandler` on login/signup/restoreAuth
  - `clearTokenRefreshTimer()` / `api.clearRefreshTokenHandler()` on logout
- Wrapped `SettingsScreen` and `EditProfileScreen` with `AuthGate` — redirects to Login if unauthenticated
- Updated `useAuthStore.test.ts` mock to include new api methods + `authService.refreshToken`

**Files touched:**
- `src/components/AuthGate/AuthGate.tsx` — new file
- `src/components/index.ts` — added AuthGate export
- `src/services/api.ts` — added `setRefreshTokenHandler`, `clearRefreshTokenHandler`, `attemptTokenRefresh`, 401 interception
- `src/config/constants.ts` — added `TOKEN_REFRESH_BUFFER`
- `src/features/auth/store/useAuthStore.ts` — added `refreshToken`, `addToWatchlist`, `removeFromWatchlist`, JWT decode/expiry, scheduled refresh
- `src/features/profile/screens/SettingsScreen.tsx` — added AuthGate wrapper
- `src/features/profile/screens/EditProfileScreen.tsx` — added AuthGate wrapper
- `__tests__/useAuthStore.test.ts` — updated mock with new methods
- `ASSISTANT_PROJECT_HISTORY.md` — updated Phase 6 checklist and session log

**Validation results:**
- `npm test` ✅ (12 suites, 74 tests, all passing)

**Next actions:**
- Continue Phase 6: watchlist add/remove UI in EventDetailScreen, alerts, biometric auth

---

### Session — 2026-07-20 (Phase 6 Completion)

**Context:** Completed remaining Phase 6 items: watchlist UI, alert preferences, biometric auth.

**Work done:**

**1. Watchlist add/remove UI on EventDetailScreen:**
- Added watchlist toggle button to `EventDetailScreen.tsx` — shows "Add to Watchlist"/"Remove from Watchlist" based on whether ticker is in user's watchlist
- Uses `useAuthStore.addToWatchlist`/`removeFromWatchlist` methods
- Unauthenticated users are redirected to Login screen via root navigator
- Button uses `PressableScale` with bookmark icon, styled consistently with event detail cards

**2. Alert Preferences (price/news/earnings):**
- Added `AlertPreferences` interface to `types/index.ts` — 5 alert categories (earnings, ipos, leadership, dividends, sentiment)
- Added `alertPreferences` field to `User` type with defaults
- Added `updateAlertPreferences()` method to `useAuthStore` — merges partial preferences, persists to secure storage
- Created `AlertPreferencesScreen` with toggle switches for each alert type, wrapped in `AuthGate`
- Added `AlertPreferences` screen to `ProfileStackParamList` and `ProfileStack` navigator
- Wired "Alert Preferences" menu item in `ProfileScreen` to navigate to the new screen
- Updated backend schema (`alert_preferences` column), seed data (default prefs for both users), and all auth routes (signup, login, refresh) to include `alertPreferences` in user response

**3. Biometric Auth Option:**
- Added `biometricAvailable` and `biometricEnabled` state to `useAuthStore`
- Added `setBiometricEnabled()` and `setBiometricAvailable()` methods — persisted via secure storage
- Added biometric toggle to `SettingsScreen` under Preferences section (conditionally shown when `biometricAvailable` is true)
- Added confirmation dialog before enabling biometric auth
- `restoreAuth` loads biometric state from secure storage on startup
- Added `BIOMETRIC_ENABLED` to constants storage keys

**Files touched:**
- `src/types/index.ts` — added `AlertPreferences` interface, added `alertPreferences` to `User`
- `src/config/constants.ts` — added `BIOMETRIC_ENABLED` storage key
- `src/features/auth/store/useAuthStore.ts` — added `updateAlertPreferences`, `setBiometricEnabled`, `setBiometricAvailable`, biometric state, DEFAULT_ALERT_PREFERENCES, `atob` polyfill for JWT decode
- `src/features/events/screens/EventDetailScreen.tsx` — added watchlist toggle button
- `src/features/profile/screens/AlertPreferencesScreen.tsx` — new file
- `src/features/profile/screens/SettingsScreen.tsx` — added biometric toggle
- `src/features/profile/screens/ProfileScreen.tsx` — wired Alert Preferences navigation
- `src/navigation/types.ts` — added `AlertPreferences` to `ProfileStackParamList`
- `src/navigation/stacks/ProfileStack.tsx` — added AlertPreferences and EditProfile screens
- `jest.setup.js` — added `atob` polyfill for test environment
- `__tests__/useAuthStore.test.ts` — updated mock user, reset states, added 6 new tests (watchlist add/remove, alert prefs, biometric)
- `__tests__/api.test.ts` — added `declare var global: any` for TS
- `backend/src/db/schema.ts` — added `alert_preferences` column
- `backend/src/db/seed.ts` — seed default alert prefs for both users
- `backend/src/routes/auth.ts` — return `alertPreferences` in signup/login/refresh endpoints
- `ASSISTANT_PROJECT_HISTORY.md` — Phase 6 marked complete, session log added

**Validation results:**
- `npx tsc --noEmit` ✅ (TypeScript clean)
- `npx jest --runInBand` ✅ (12 suites, 80 tests, all passing)

---

### Session — 2026-07-20 (Phase 5 Deployment Prep)

**Context:** Prepared backend for Render.com deployment.

**Work done:**
- Created `backend/.gitignore` — excludes `node_modules/`, `dist/`, `data/`, `.env`
- Updated `backend/render.yaml` — production-ready config with `/tmp/pulseiq.db` (Render's ephemeral storage) and auto-generated `JWT_SECRET`
- Verified `npx tsc` builds cleanly to `dist/`
- Updated `PulseIQ-Client/src/config/env.ts` — clear PROD_API placeholder for Render URL
- Frontend stores already call the live API via ApiClient (no mock replacement needed); mockDashboard.ts only contains pure computation helpers
- Phase 5 marked complete in checklist (2 items deprioritized: analytics/crash reporting → Phase 9, mock replacement → already wired)

**Files touched:**
- `backend/.gitignore` — new file
- `backend/render.yaml` — updated DB_PATH and comments
- `PulseIQ-Client/src/config/env.ts` — updated PROD_API comment
- `ASSISTANT_PROJECT_HISTORY.md` — Phase 5 complete, session log

**Validation results:**
- `npx tsc --noEmit` (backend) ✅
- `npx tsc` (build) ✅ — `dist/` output verified

**Next actions:**
- User to create GitHub repo for `backend/`, push code, deploy via Render dashboard
- Update `PROD_API` in `PulseIQ-Client/src/config/env.ts` with actual Render URL after deployment

---

### Session — 2026-07-20 (Phase 7 — Skeleton, Accessibility, Haptics)

**Context:** Started Phase 7 UX Polish & Accessibility.

**Work done:**

**1. Skeleton Loading Screens:**
- Created `src/components/Skeleton/Skeleton.tsx` with shimmer animation using Reanimated's `useSharedValue` + `withRepeat` + `withTiming`
- Exported variants: `Skeleton`, `SkeletonCard`, `SkeletonEventDetail`, `SkeletonDashboardHeader`, `SkeletonMarketCard`, `SkeletonSentimentRow`
- **EventsScreen** — shows 4 `SkeletonCard` placeholders during initial load (replaced old `ActivityIndicator` + text)
- **SentimentScreen** — shows skeleton mood bar + 5 `SkeletonSentimentRow` placeholders during initial load
- **EventDetailScreen** — shows `SkeletonEventDetail` layout when event is loading (hero card, status, highlights, tags)
- **SentimentDetailScreen** — shows skeleton layout with chart placeholders when loading data
- **DashboardScreen** — shows full-page skeleton with header, search bar, action chips, stats cards, market cards, and event cards when ALL data sources are loading

**2. Accessibility Labels:**
- **Button** — `accessibilityRole="button"`, `accessibilityLabel={title}`, `accessibilityState={{ disabled }}`
- **Input** — `accessibilityLabel` on TextInput (uses `label` >> `placeholder` >> "Input")
- **AndroidTabNavigator** — `tabBarAccessibilityLabel` on each tab, accessibilityLabel on tab icons
- **LoginScreen** — `accessibilityRole` + `accessibilityLabel` on close button, forgot password link, sign up link
- **PressableScale** — passes accessibility props through via `...props`

**3. Haptic Feedback:**
- Created `src/utils/haptics.ts` — `lightHaptic()` using `Vibration.vibrate(10ms)` on Android
- Integrated into `PressableScale` — fires on press-in (covers all buttons, cards, pressable items)
- Integrated into `AndroidTabNavigator` — fires on tab press via `listeners.tabPress`

**4. Dynamic Text Sizing:**
- Created `src/hooks/useDynamicText.ts` — `useAdjustedFontSize()` and `getAdjustedFontSize()` hooks that respect device font scale with a cap of 1.3x
- Exported via hooks barrel

**Files touched:**
- `src/components/Skeleton/Skeleton.tsx` — new file (6 skeleton component variants)
- `src/components/index.ts` — added skeleton exports
- `src/features/events/screens/EventsScreen.tsx` — integrated SkeletonCard loading state
- `src/features/sentiment/screens/SentimentScreen.tsx` — integrated skeleton loading state
- `src/features/events/screens/EventDetailScreen.tsx` — integrated SkeletonEventDetail loading state
- `src/features/sentiment/screens/SentimentDetailScreen.tsx` — integrated skeleton loading state with loading/data differentiation
- `src/features/dashboard/screens/DashboardScreen.tsx` — integrated full dashboard skeleton
- `src/components/Button/Button.tsx` — added accessibilityRole, accessibilityLabel, accessibilityState
- `src/components/Input/Input.tsx` — added accessibilityLabel
- `src/components/PressableScale/PressableScale.tsx` — integrated lightHaptic on press-in
- `src/navigation/AndroidTabNavigator.tsx` — added tabBarAccessibilityLabel, haptic on tab press
- `src/features/auth/screens/LoginScreen.tsx` — added accessibilityRole/accessibilityLabel to interactive elements
- `src/utils/haptics.ts` — new file (lightHaptic util)
- `src/hooks/useDynamicText.ts` — new file (font scaling hooks)
- `src/hooks/index.ts` — added useDynamicText exports
- `__tests__/EventsScreen.test.tsx` — updated loading test, added skeleton mock
- `__tests__/SentimentScreen.test.tsx` — updated loading test, added skeleton mock
- `ASSISTANT_PROJECT_HISTORY.md` — Phase 7 updated, session log

**Validation results:**
- `npx tsc --noEmit` ✅ (TypeScript clean)
- `npx jest --runInBand` ✅ (12 suites, 80 tests, all passing)

---

### Session — 2026-07-20 (Phase 7 — Remaining Items: Empty States, Refresh, Platform Polish, Contrast, Tablet)

**Context:** Completed remaining Phase 7 items. Phase 7 is now fully done.

**Work done:**

**1. Refined Empty States:**
- Created `src/components/EmptyState/EmptyState.tsx` — reusable component with icon (Ionicons in indigo circle), title, subtitle, optional action button
- **EventsScreen** — replaced old search-outline + text with contextual EmptyState (error with retry, no results with search term shown, no events yet)
- **SentimentScreen** — added EmptyState for error and empty list (previously had no ListEmptyComponent)
- Removed stale error banners from both screens (now handled by EmptyState)

**2. Pull-to-Refresh Micro-animations:**
- Created `src/components/PulseRefreshControl/PulseRefreshControl.tsx` branded RefreshControl wrapper with indigo tint colors (`#6366F1`, `#818CF8`, `#A5B4FC`)
- Integrated into DashboardScreen, EventsScreen, SentimentScreen

**3. iOS Spring Animation:**
- Created `src/navigation/animations.ts` — `springScreenOptions` with Platform check: iOS gets `animation: 'slide_from_right'` + `animationDuration: 350`; Android uses default
- Applied via `...springScreenOptions` to all 4 stack navigators (Dashboard, Events, Sentiment, Profile)

**4. Color Contrast Audit (WCAG AA):**
- Identified `text-zinc-400` (#A1A1AA) on white fails WCAG AA contrast (~2.7:1)
- Batch-fixed 79 occurrences across 31 files: `text-zinc-400 dark:text-zinc-500` → `text-zinc-500 dark:text-zinc-400`
- New contrast: #71717A on white ≈ 5.38:1 (passes AA), #A1A1AA on #09090B ≈ 10.7:1 (passes AAA)
- Also fixed Typography component `muted` variant and Input hint color

- Updated `src/components/Screen/Screen.tsx` to use `useWindowDimensions` with 768px breakpoint
- Screens ≥768px get content constrained to 720px max-width, centered via `items-center`
- Wraps both scrollable and non-scrollable variants

**Validation results:**
- `npx tsc --noEmit` ✅ (TypeScript clean)
- `npx jest --runInBand` ✅ (12 suites, 80 tests, all passing)

---

### Session — 2026-07-20 (Phase 8 — Deep Linking, Share Sheets, Offline Cache)

**Context:** Started Phase 8. Completed 3/6 items.

**Work done:**

**1. Deep Linking:**
- Created `src/navigation/linking.ts` — React Navigation `LinkingOptions` config
- Schemes: `pulseiq://` (app) and `https://pulseiq.app` (universal link)
- Routes: `/events/:eventId`, `/sentiment/:ticker`, `/dashboard`, `/auth/login`, etc.
- Wired into `NavigationContainer` via `linking={linking}` in App.tsx

**2. Share Sheets:**
- Created `src/utils/share.ts` — `shareContent()` util using native `Share.share()` API
- Supports event sharing (`"Check out this financial event on {company}: {title}"`) and sentiment sharing (`"Sentiment analysis for ${ticker} (Score: ${score}/100)"`)
- Deep link URL included in share message
- **EventDetailScreen** — share icon button next to watchlist toggle
- **SentimentDetailContent** — share icon button in header card top-right

**3. Offline Read Cache:**
- Created `src/utils/recentViews.ts` — tracks last 20 recently viewed events/sentiments with timestamps
- `addRecentEvent(eventId)` / `addRecentSentiment(ticker)` auto-logged on detail screen mount

**Files touched:**
- `src/navigation/linking.ts` — new file
- `src/utils/share.ts` — new file
- `src/utils/recentViews.ts` — new file
- `src/app/App.tsx` — wired `linking={linking}`
- `src/features/events/screens/EventDetailScreen.tsx` — share button, recent view tracking
- `src/features/sentiment/screens/SentimentDetailScreen.tsx` — recent view tracking
- `src/features/sentiment/components/SentimentDetailContent.tsx` — share button in header
- `ASSISTANT_PROJECT_HISTORY.md` — Phase 8 updated, session log

**Validation results:**
- `npx tsc --noEmit` ✅ (TypeScript clean)
- `npx jest --runInBand` ✅ (12 suites, 80 tests, all passing)

---

### Session — 2026-07-20 (Phase 8 — Charts, Notifications, i18n)

**Context:** Completed remaining Phase 8 items.

**Work done:**

**1. Watchlist Performance Charts:**
- Created `src/features/dashboard/components/WatchlistPerformanceCard.tsx` — SVG multi-line chart using `react-native-svg`
- Plots 7-day score trends for each watchlist item with distinct colors (`#6366F1`, `#22C55E`, `#F59E0B`, etc.)
- Shows 25/50/75 gridlines, dot markers at latest value, and color-coded legend
- Integrated into DashboardScreen — shown only when authenticated with ≥2 watchlist items

**2. Push Notifications Infrastructure:**
- Created `src/services/notifications.ts` — `requestNotificationPermission()` (Android POST_NOTIFICATIONS), `getNotificationSettings()`/`updateNotificationSettings()` persisted in AsyncStorage, `showLocalNotification()` fallback using Alert
- Integrated into SettingsScreen — existing push toggle now calls `requestNotificationPermission` + persists settings

**3. Multi-Language i18n:**
- Created `src/i18n/en.ts` — full English translation object (common, auth, dashboard, events, sentiment, settings)
- Created `src/i18n/index.ts` — lightweight i18n engine: `t(path, params)` function, `setLocale()` for switching locales, zero dependencies
- Ready for additional locale files (e.g., `es.ts`, `fr.ts`) — just import and call `setLocale()`

**Files touched:**
- `src/features/dashboard/components/WatchlistPerformanceCard.tsx` — new file
- `src/services/notifications.ts` — new file
- `src/i18n/en.ts` — new file
- `src/i18n/index.ts` — new file
- `src/features/dashboard/components/index.ts` — added WatchlistPerformanceCard export
- `src/features/dashboard/screens/DashboardScreen.tsx` — integrated WatchlistPerformanceCard
- `src/features/profile/screens/SettingsScreen.tsx` — integrated notification permission + settings
- `ASSISTANT_PROJECT_HISTORY.md` — Phase 8 complete, session log

**Validation results:**
- `npx tsc --noEmit` ✅ (TypeScript clean)
- `npx jest --runInBand` ✅ (12 suites, 80 tests, all passing)

---

### Session — 2026-07-20 (Phase 9 — Production Readiness)

**Context:** Completed Phase 9 — Production Readiness.

**Work done:**

**1. Production Environment Config:**
- Enhanced `src/config/env.ts` — three-tier `APP_ENV` (development/staging/production), `API_BY_ENV` map, `SENTRY_DSN` support, `IS_DEV`/`IS_STAGING`/`IS_PROD` booleans

**2. Sentry Crash Reporting:**
- Created `src/services/sentry.ts` — graceful wrapper (`initSentry`, `captureError`, `captureMessage`) that auto-activates when `@sentry/react-native` is installed; queues events before init
- Integrated `initSentry()` in App.tsx `useEffect`

**3. CodePush / App Updates:**
- Created `src/services/codePush.ts` — wrapper with `initCodePush()` that auto-syncs, status listener system, update dialog config
- Gracefully no-ops if `react-native-code-push` isn't installed

**4. Privacy Policy & Terms of Service:**
- Created `PrivacyPolicyScreen.tsx` and `TermsOfServiceScreen.tsx` with legal content
- Registered both in `ProfileStackParamList` + `ProfileStack` navigator
- SettingsScreen legal section now navigates to the screens instead of being static text

**5. Bundle Size Optimization:**
- Updated `metro.config.js` — added `minifierConfig` with `drop_console`/`drop_debugger`, `resolverMainFields` for faster module resolution

**6. App Store Config:**
- Enhanced `app.json` with store URLs, privacy/terms URLs, support email, deep link scheme
- Created linking routes for privacy and terms screens

**Files touched:**
- `src/config/env.ts` — enhanced with staging/prod tiers
- `src/services/sentry.ts` — new file
- `src/services/codePush.ts` — new file
- `src/features/profile/screens/PrivacyPolicyScreen.tsx` — new file
- `src/features/profile/screens/TermsOfServiceScreen.tsx` — new file
- `src/app/App.tsx` — added `initSentry()` call
- `src/navigation/types.ts` — added PrivacyPolicy, TermsOfService
- `src/navigation/stacks/ProfileStack.tsx` — registered new screens
- `src/features/profile/screens/SettingsScreen.tsx` — wired legal links
- `src/navigation/linking.ts` — added privacy/terms routes
- `metro.config.js` — production optimization
- `app.json` — metadata and store config
- `ASSISTANT_PROJECT_HISTORY.md` — Phase 9 complete, session log

**Validation results:**
- `npx tsc --noEmit` ✅ (TypeScript clean)
- `npx jest --runInBand` ✅ (12 suites, 80 tests, all passing)

---

### Session — 2026-07-20 (Phase 9 — Beta Release Automation)

**Context:** Added beta release automation and native build configuration.

**Work done:**

**1. Fastlane Automation:**
- Created `fastlane/Fastfile` — `ios beta` lane (match signing → build → TestFlight upload), `android beta` lane (bundle release → Play Console internal track)
- Created `fastlane/Appfile` with `com.pulseiq` bundle ID
- Created `fastlane/.env.example` with all credential placeholders

**2. Android Build Configuration:**
- Enabled ProGuard for release builds (`minifyEnabled = true`) in `build.gradle`
- Added deep link intent-filter for `pulseiq://` scheme in `AndroidManifest.xml`

**3. Release Documentation:**
- Created `RELEASE.md` with prerequisite setup, Fastlane commands, manual build alternatives, and pre-flight checklist

**Files touched:**
- `fastlane/Fastfile` — new file
- `fastlane/Appfile` — new file
- `fastlane/.env.example` — new file
- `RELEASE.md` — new file
- `android/app/build.gradle` — enabled ProGuard
- `android/app/src/main/AndroidManifest.xml` — added deep link intent-filter
- `ASSISTANT_PROJECT_HISTORY.md` — Phase 9 updated

**Validation results:**
- `npx tsc --noEmit` ✅ (TypeScript clean)
- `npx jest --runInBand` ✅ (12 suites, 80 tests, all passing)

---

### Session — 2026-07-20 (Phase 10 — CI/CD & DevOps)

**Context:** Completed Phase 10 — CI/CD pipeline, E2E config, deployment workflows.

**Work done:**

**1. GitHub Actions CI:**
- Created `.github/workflows/ci.yml` — four jobs running in parallel on PR/push to main:
  - `lint-typecheck` — ESLint + TypeScript check
  - `test` — full Jest suite (80 tests)
  - `build-android` — Release APK build on ubuntu (requires lint+test to pass)
  - `build-ios` — Release IPA build on macOS (requires lint+test to pass)
- Created `.github/workflows/deploy-backend.yml` — triggers Render deploy via webhook when server/ path changes

**2. Detox E2E Configuration:**
- Created `.detoxrc.js` — Detox config for iOS (iPhone 16 simulator) and Android (Pixel 9 emulator)
- Created `e2e/jest.config.js` — E2E-specific Jest config with 120s timeout, single worker
- Created `e2e/auth.test.ts` — sample E2E test: onboarding visible, login navigation, form validation
- Excluded `e2e/` from tsconfig and root Jest config

**3. Monitoring:**
- Created `.github/ISSUE_TEMPLATE/bug_report.md` — structured bug report with Sentry event ID field

**Files touched:**
- `.github/workflows/ci.yml` — new file
- `.github/workflows/deploy-backend.yml` — new file
- `.github/ISSUE_TEMPLATE/bug_report.md` — new file
- `.detoxrc.js` — new file
- `e2e/jest.config.js` — new file
- `e2e/auth.test.ts` — new file
- `jest.config.js` — added `testMatch` to exclude e2e
- `tsconfig.json` — added `e2e` to exclude
- `ASSISTANT_PROJECT_HISTORY.md` — Phase 10 complete, session log

**Validation results:**
- `npx tsc --noEmit` ✅ (TypeScript clean)
- `npx jest --runInBand` ✅ (12 suites, 80 tests, all passing)

---

### Session — 2026-10-15 (Local-Only Backend Decision)

**Context:** User decided the backend must live and run entirely on the dev machine — no external cloud hosting. The Render deployment path (previously listed as "Next actions" in the 2026-07-20 Phase 5 session) is dropped.

**Work done:**
- Updated `src/config/env.ts` — removed Render staging/prod URLs; all environments (`development`/`staging`/`production`) now resolve to the local backend on port 3001; Android defaults to `10.0.2.2` (emulator alias to host PC), iOS to `localhost`; physical-device testing = edit `DEV_BACKEND_HOST` to the PC's LAN IP (from `ipconfig`)
- Backend needed no code changes: port 3001, local SQLite file (`backend/data/pulseiq.db`), CORS already `*`, auto-seeds on first start
- Updated §5 Phase 5 checklist — deployment re-scoped to local-only; `render.yaml` + `deploy-backend.yml` retained as optional reference only, not part of the active workflow
- Updated §8 Scripts Reference with backend commands and a physical-device note

**Files touched:**
- `PulseIQ-Client/src/config/env.ts`
- `PulseIQ-Client/Agent.md`

**Validation results:**
- `npx tsc --noEmit` (PulseIQ-Client) ✅
- `npx tsc --noEmit` (backend) ✅
- `npx jest --runInBand` ✅ (12 suites, 80 tests, all passing)
- `npx eslint .` ❌ **pre-existing failure** (reproduces on untouched files, e.g. `src/theme/colors.ts`): `@react-native/eslint-config` + `eslint-plugin-jest@29.15.0` + `typescript@7.0.2` incompatibility — error `Environment key "jest/globals" is unknown`; unrelated to this session's change

**Next actions:**
- Start backend: `cd backend && npm run dev` (auto-seeds on first run) — then `yarn android` / `yarn ios`; no hosting setup needed
- For physical-device testing, set `DEV_BACKEND_HOST` in `src/config/env.ts` to the PC's LAN IP
- Optional follow-up (separate task): repair `yarn lint` — either pin `typescript` to 5.x or add a yarn resolution for `eslint-plugin-jest@^27`

---

### Session — 2026-10-15 (Lint Repair + Beta Release Prep)

**Context:** Continued the 2026-10-15 work — repaired the broken `yarn lint` gate, cleaned two stale status flags, and completed all beta-release preparation.

**Work done:**

**1. Lint repair (root cause: typescript@7 incompatibility):**
- Downgraded `typescript` `^7.0.0` → `^5.9.0` (resolved 5.9.3) — aligns with the stack table's "TypeScript 5.8+" and the `@typescript-eslint` peer range (`>=4.8.4 <6.0.0`)
- Added yarn resolution `eslint-plugin-jest: ^27.9.0` (v27 provides the `jest/globals` env key required by `@react-native/eslint-config`)
- `.eslintrc.js` overrides: `jest.setup.js` gets `env: { jest, es2021, node }`; `__tests__/**` disables `@typescript-eslint/no-unused-vars` (jest.mock factories intentionally ignore props)
- Fixed all 122 errors that surfaced once lint ran again: removed unused imports/vars in HydrationProvider, useAuthStore (incl. unused `DEFAULT_ALERT_PREFERENCES`, unused `registerRefreshHandler` param + 4 call sites), DashboardScreen, EventsScreen, mockEvents, OnboardingScreen (`navigation` → `_navigation`), ProcessingHero, SentimentAIProcessing (incl. 2 `react-hooks/exhaustive-deps` — added stable shared-value deps), IOSTabNavigator, navigation/types, codePush; removed dead `React` require in jest.setup.js
- Result: `yarn lint` — **0 errors**, 81 pre-existing style warnings (non-blocking)

**2. Stale doc flags corrected:**
- §4.6 Auth guards ⚠️ Partial → ✅ Complete (AuthGate on watchlist/Settings/EditProfile/AlertPreferences; guest profile by design)
- §4.12 Testing ✅ Partial → ✅ Complete (80/80)

**3. Beta release prep (per RELEASE.md checklist):**
- `android/app/build.gradle` versionName `"1.0"` → `"1.0.0"` (matches `app.json` 1.0.0 / versionCode 1)
- Created `CHANGELOG.md` with full 1.0.0 feature summary
- RELEASE.md pre-flight checklist ticked: version, CHANGELOG, tests, tsc, lint; Sentry/CodePush keys left unchecked (optional)
- Store upload itself still requires the user's Apple/Google credentials in `fastlane/.env`

**Files touched:**
- `package.json` (typescript ^5.9.0 + resolutions), `yarn.lock`
- `.eslintrc.js`, `jest.setup.js`
- `src/app/HydrationProvider.tsx`, `src/features/auth/store/useAuthStore.ts`, `src/features/dashboard/screens/DashboardScreen.tsx`, `src/features/events/data/mockEvents.ts`, `src/features/events/screens/EventsScreen.tsx`, `src/features/onboarding/screens/OnboardingScreen.tsx`, `src/features/sentiment/components/ProcessingHero.tsx`, `src/features/sentiment/components/SentimentAIProcessing.tsx`, `src/navigation/IOSTabNavigator.tsx`, `src/navigation/types.ts`, `src/services/codePush.ts`
- `android/app/build.gradle`, `CHANGELOG.md` (new), `RELEASE.md`
- `Agent.md`

**Validation results:**
- `npx tsc --noEmit` ✅ (PulseIQ-Client + backend)
- `npx eslint .` ✅ (0 errors, 81 warnings)
- `npx jest --runInBand` ✅ (12 suites, 80 tests, all passing)

**Next actions:**
- Beta upload (only remaining roadmap item): fill `fastlane/.env` with store credentials, then `bundle exec fastlane ios beta` / `bundle exec fastlane android beta`
- Optional: burn down the 81 lint warnings (inline styles, dot-notation, unstable nested components)

---

### Session — 2026-10-15 (Architecture Documentation)

**Context:** User requested a complete architecture & design reference for the project.

**Work done:**
- Created `docs/fyp/ARCHITECTURE.md` — 14-section engineering architecture document: system topology (local-only), patterns catalog, MVVM client layers, feature-sliced structure, navigation, state design, 3 sequence flows (auth lifecycle, cache-first load, AI loader ref), backend architecture + API surface, ER diagram (5 tables), security design, cross-cutting concerns, 10 ADR-lite decisions, tech stack
- Created `docs/fyp/architecture.html` — self-contained browser version rendering all Mermaid diagrams live (CDN) with print-to-PDF support for defense slides
- Verified all facts against current code (schema.ts, routes/, env.ts) — supersedes the outdated mock-data-era diagrams in `UML_DIAGRAMS.md` §3–4 (UML set retained for defense)

**Files touched:**
- `docs/fyp/ARCHITECTURE.md` — new
- `docs/fyp/architecture.html` — new
- `Agent.md` — folder tree + this session log

**Validation results:**
- Doc-only change — no gates required; content cross-checked against `backend/src/db/schema.ts`, `backend/src/routes/`, `src/config/env.ts`

**Next actions:**
- None required; refresh `ARCHITECTURE.md` if architecture changes

---

### Session — 2026-10-19 (Signup 500 Fix + Remaining-Work Audit)

**Context:** Running the app on a physical Android device over wireless debugging (not the emulator). `POST /api/auth/signup` returned `500 {"message":"Signup failed"}` from the Create Account button.

**Root cause:** `backend/data/pulseiq.db` predated the `users.alert_preferences` column. `CREATE TABLE IF NOT EXISTS` never alters an existing table, so the INSERT in `routes/auth.ts` threw and the catch block returned the 500.

**Work done:**
- `backend/src/db/schema.ts` — added `LEGACY_COLUMNS` (13 columns across users/events/sentiment/market_indices) plus `migrate(db)`: diffs `PRAGMA table_info` against the current schema and runs `ALTER TABLE ... ADD COLUMN` for anything missing, then persists with `saveDb()`. Called at the end of `createTables()`.
- Verified against the real backend on port 3001: signup -> 201 with token, login -> 200.
- Verified device prerequisites: API base URL matches current LAN IP, server listens on `::` all interfaces, firewall inbound `node.exe` rules exist, merged manifest resolves `android:usesCleartextTraffic="true"`.

**Files touched:**
- `backend/src/db/schema.ts`

**Validation results:**
- Backend `npm run typecheck` ✅
- Live `curl` against `http://<LAN-IP>:3001/api/auth/signup|login` ✅

**Next actions:**
- Full backlog in §7. Recommended first four items: mount auth middleware + add `/api/me` with watchlist/alert-preference endpoints, make detail screens fetch by id, persist onboarding, make `env.ts` production-aware.

---

### Session — 2026-10-19 (Module 1: Backend Auth + User Endpoints)

**Context:** Started §7.4 recommended-order item 1 — the biggest remaining gap. Before touching code, ran the §8 quality gates to get a baseline (backend typecheck ✅, client tsc ✅, tests 80/80 ✅, lint ❌ **1 error** — an unused `Platform` import in `src/config/env.ts` that the 2026-10-15 log had recorded as "0 errors").

**Work done:**

**1. Backend — authenticated user API**
- New `backend/src/db/users.ts`: single source of truth for the user row — `DEFAULT_ALERT_PREFERENCES`, `findUserByEmail`, `findUserById`, `updateUserColumns`, `readWatchlist`, `readAlertPreferences`, `toUserResponse`, `normalizeEmail`. This deletes the alert-preferences JSON literal that was duplicated 5× across `routes/auth.ts` and `db/schema.ts`.
- New `backend/src/routes/me.ts`: `GET/PATCH /api/me`, `GET/POST /api/me/watchlist`, `DELETE /api/me/watchlist/:ticker`, `GET/PATCH /api/me/alert-preferences`. Tickers are uppercased and idempotent; `PATCH /alert-preferences` rejects unknown keys and non-boolean values; `PATCH /me` rejects a name under 2 characters and leaves email immutable.
- `backend/src/app.ts`: mounted `app.use('/api/me', authMiddleware, meRoutes)` — `authMiddleware` is no longer dead code.
- `backend/src/routes/auth.ts`: rewritten on top of `db/users.ts` (removes triplicated user-shaping). Added server-side validation (name ≥ 2 chars, email regex, password ≥ 8 chars → 400) and normalized emails on both signup and login lookup, so `User@Example.com` now signs in as `user@example.com`.
- Guest browsing is preserved: `/api/auth/*` and the events/sentiment/market reads remain public on purpose.

**2. Client — server-backed profile, watchlist and alerts**
- `src/services/data.ts`: added `userService` (8 methods) plus response types.
- `useAuthStore`: `addToWatchlist` / `removeFromWatchlist` / `updateAlertPreferences` are now optimistic-with-rollback and sync to the server, rethrowing on failure. New `updateProfile` action with the same pattern.
- `EventDetailScreen` and `AlertPreferencesScreen` catch sync failures and show an `Alert`; the switch reverts by itself via the store rollback.
- `EditProfileScreen`: real save (loading state, `navigation.goBack()` on success), email made read-only with an explanatory hint, inert "Change Photo" label removed.
- `ProfileScreen`: stat tiles now show real values — Watchlist length, Viewed (recently-viewed events, first consumer of `recentViews.ts`'s read API), Alerts (enabled preference count). Removed the `Saved Events` and `Help & Support` no-op menu rows.
- `AlertPreferencesScreen` footer no longer promises push notifications that do not exist.
- `src/config/env.ts`: dropped the unused `Platform` import — clears the project's only ESLint error.

**Files touched:**
- `backend/src/db/users.ts` (new), `backend/src/routes/me.ts` (new), `backend/src/app.ts`, `backend/src/routes/auth.ts`
- `PulseIQ-Client/src/services/data.ts`, `src/features/auth/store/useAuthStore.ts`, `src/features/events/screens/EventDetailScreen.tsx`, `src/features/profile/screens/ProfileScreen.tsx`, `src/features/profile/screens/EditProfileScreen.tsx`, `src/features/profile/screens/AlertPreferencesScreen.tsx`, `src/config/env.ts`
- `PulseIQ-Client/__tests__/useAuthStore.test.ts` — mock extended with `userService`; 4 existing assertions updated and 7 new tests added (normalization, rollback-on-failure for all three sync actions, `updateProfile` success/failure/signed-out).
- `PulseIQ-Client/Agent.md` — §7 updated, §7.5 added, §8 gates extended to cover the backend.

**Validation results:**
- Backend `npm run typecheck` ✅
- Client `npx tsc --noEmit` ✅
- Client `npx eslint .` ✅ **0 errors**, 81 warnings (baseline was 1 error)
- Client `npx jest --runInBand` ✅ 12 suites, **87/87** (baseline 80/80)
- Live API smoke against the running server on port 3001: **23/23 endpoint assertions passed** — 401 without/with a bad token, profile read + update, watchlist add/dedupe/list/delete, alert-preference merge + unknown-key 400 + non-boolean 400, persistence across `GET /me`, uppercase-email login, refresh, signup validation 400s, duplicate 409, and `GET /events` still public.
- Final full-stack re-check: signup 201, login 200, `/me` 200, watchlist `["MSFT"]`, `alerts.dividends=true`, health/events/sentiment/market all 200.
- Test users created during verification were deleted from `backend/data/pulseiq.db`; the two seeded demo accounts and the user's own account were left untouched.

**Next actions:**
- §7.4 item 2: make `EventDetailScreen` / `SentimentDetailScreen` fetch by id (`eventService.get` / `sentimentService.get`) — fixes P0 #5 and is the smallest remaining P0.
- §7.4 item 3: persist onboarding (P0 #2), also a one-liner.
- Backend has no automated tests; the smoke script pattern in §7.5 is the current safety net.

---

### Session — 2026-10-19 (Module 2: Live Market Data, Live News & Honest Sentiment)

**Context:** The user asked for a fully working app with **precise, accurate live prices and real news** — explicitly no dummy data. Resolved the data-source decision from the previous audit as *key-service primary, free keyless fallback* (Finnhub when `FINNHUB_API_KEY` is set, Yahoo Finance + Google News otherwise), so the app works out of the box with zero configuration and upgrades automatically if a key is added.

**Verified free, no-key data sources** (probed from the user's machine before writing any code):

| Need | Source | Notes |
|------|--------|-------|
| Batch quotes | `query1.finance.yahoo.com/v7/finance/spark?symbols=A,B,C&range=1d&interval=5m` | ~20 symbols/call, real prices |
| History / indices | `query1.finance.yahoo.com/v8/finance/chart/{SYM}?interval=1d&range=5d` | Works for tickers **and** indices (`^GSPC`, `^IXIC`, `^DJI`, `^RUT`, `^VIX`); needs a browser `User-Agent` |
| News | `news.google.com/rss/search?q={query}&hl=en-US&gl=US&ceid=US:en` | ~100 items, real source + timestamp |
| ~~QuoteSummary / earnings calendar~~ | `v7/finance/quote`, `v10/finance/quoteSummary` | **Both 401** — no free earnings/IPO calendar, so `/api/events` stays seed data (clearly labelled) |

Unknown symbols return **HTTP 404** with a JSON error body from both the chart and spark endpoints — that distinction matters (see resilience notes below).

**Work done:**

**1. Backend — new market-data provider layer** (`backend/src/services/marketData/`)
- `types.ts` — `Quote`, `HistoryPoint`, `NewsItem`, `RangeKey`, `MarketDataProvider`.
- `cache.ts` — in-memory TTL cache (`quote`/`index` 30s, `history` 5m, `news` 10m, `sentiment` 10m), plus `cacheGetStale` (reads expired entries so a failed refresh can still serve the last good value) and `dedupe` (collapses N concurrent identical requests into one upstream call).
- `providers/yahoo.ts` — spark quotes, chart history, Google News RSS (via `fast-xml-parser`, newly installed).
- `providers/finnhub.ts` — quote / candle / news, used only when `FINNHUB_API_KEY` is set.
- `index.ts` — `getQuotes`, `getQuote`, `getIndexQuotes`, `getHistory`, `getNews`, `changeOverHistory`. Every call runs `primary → stale cache → Yahoo fallback`, so adding a key never breaks the keyless path.

**2. Backend — honest sentiment engine** (`backend/src/services/sentiment.ts`)
- Replaced the 12 hard-coded seed rows with a reproducible composite score derived from **real 5-day closes + real headlines**. Formula is documented in the file: headline tone lexicon → source weighting → volume/breadth offsets → blended with real price momentum → clamped 0–100 → level bands (≥80 very bullish … <20 very bearish).
- The tracked universe comes from the `companies` table, so adding a ticker there automatically adds it to quotes, news and sentiment.
- Sells what it actually does. It is **not** BERT/ML and the code and UI no longer claim to be.

**3. Backend — new and rewired routes**
- `GET /api/market/indices` — real index values (falls back to the seeded table only if the provider is unreachable).
- `GET /api/market/quotes?symbols=A,B,C` — batch quotes, max 50.
- `GET /api/market/history/:ticker?range=1d|5d|1mo|3mo` — real OHLCV series, unknown range falls back to `5d`.
- `GET /api/news?ticker=&limit=` — per-ticker or market-wide real headlines.
- `GET /api/sentiment`, `GET /api/sentiment/:ticker` — now computed live instead of read from the seed.
- `FINNHUB_API_KEY` added to `env.ts` and documented in `.env.example`; the app runs fully keyless by default.

**4. Client — P0 #1, no more fake-AI claims**
- `sentiment/constants.ts` — `AI_PROCESSING_STEPS` rewritten from "Running NLP models / BERT sentiment classification" to what actually happens (fetch headlines → score tone → weight sources → read price trend → composite score).
- `SentimentScreen.tsx` — "AI-powered NLP market mood tracker" → "Live news tone + 5-day price trend"; "Based on NLP analysis" → "transparent tone-and-trend score".
- `ProcessingHero.tsx` — "AI Intelligence" → "Sentiment Analysis".
- `OnboardingScreen.tsx` — "AI Sentiment Analysis / Natural language processing scans thousands of headlines" → "News Sentiment Scoring / scores recent headlines against the real 5-day price trend".

**5. Client — P0 #5, detail screens fetch by id**
- `EventDetailScreen` now calls `eventService.get(eventId)` when the event is not already in the loaded list, with a loading skeleton, an error message and a working **Try Again**. Related events still come from the list.
- `SentimentDetailScreen` does the same via `sentimentService.get(ticker)`, so a deep link to a ticker that is not in the first list page resolves instead of showing "No sentiment data".

**6. Client — accuracy bug found and fixed while doing the above**
- `getLevelFromScore` used `>= 25` for the negative band while the backend `levelFor()` used `>= 20`. It is used in five places (dashboard mood card, score gauge, sentiment screen, theme gradients), so a score of 22 rendered "Neutral" in the UI while the API said "Bearish". Client now matches the backend exactly and a comment pins the two together.

**7. Resilience — found by accident, worth keeping**
Yahoo went unreachable mid-session (connect timeout; `HTTP=000` even from curl). That exposed two real bugs, both fixed:
- **Unknown symbols returned 502 instead of 404.** Yahoo answers unknown symbols with HTTP 404, which the provider turned into a generic failure. `fetchJson` now takes `allowNotFound` and returns `null`, so an unknown ticker is a clean 404 (history) or an empty-but-valid batch (quotes) — one stale ticker in a watchlist no longer fails the whole request.
- **Sentiment silently returned (and cached) an empty list.** `computeSentiment` swallowed quote failures with `.catch(() => [])`, and an empty result was cached for the full 10-minute TTL — so an outage blanked the sentiment screen for 10 minutes. Quote failure now propagates, an empty result is treated as a failure, and the route serves its last known good snapshot when it has one.
- **Transient-outage retries.** Yahoo provider retries connect timeouts, resets and 429/5xx once with backoff before giving up. Blips no longer surface as 502s.

**Files touched:**
- Backend: `src/services/marketData/{types,cache,index}.ts` (new), `src/services/marketData/providers/{yahoo,finnhub}.ts` (new), `src/services/sentiment.ts` (new), `src/routes/{market,sentiment,news}.ts`, `src/app.ts`, `src/config/env.ts`, `.env.example`; `fast-xml-parser` added.
- Client: `src/features/sentiment/{constants.ts,screens/SentimentScreen.tsx,screens/SentimentDetailScreen.tsx,components/ProcessingHero.tsx}`, `src/features/onboarding/screens/OnboardingScreen.tsx`, `src/features/events/screens/EventDetailScreen.tsx`.
- Tests: `__tests__/EventDetailScreen.test.tsx`, `__tests__/SentimentDetailScreen.test.tsx` — `@services/data` now mocked (the new detail fetches were hitting the real network), skeleton components mocked because the new loading branch made them reachable, and one new test covers "loads the event by id when it is not in the list cache".

**Validation results:**
- Backend `npm run typecheck` ✅
- Client `npx tsc --noEmit` ✅
- Client `npx eslint .` ✅ **0 errors**, 81 warnings (unchanged baseline)
- Client `npx jest --runInBand` ✅ 12 suites, **88/88** (baseline 87/87)
- Live API smoke, 30 assertions across auth/me/events/market/news/sentiment — **all passing**. Live values observed: S&P 500 ≈ 7701, AAPL ≈ 343, NVDA 5-day closes 228.52 → 218.04, NVDA headlines from Motley Fool / Benzinga / Yahoo Finance with real timestamps, 12 tickers scored with real source breakdowns.
- Unknown-symbol contract verified: `/market/history/ZZZZ` → 404, `/market/quotes?symbols=ZZZZ,QQQQ` → 200 with an empty list, `/market/quotes?symbols=AAPL,ZZZZ` → 200 with only AAPL.
- Warm-cache latency: `/sentiment` 61ms, `/market/indices` 25ms (cold compute is ~18s once per 10 minutes).

**Next actions:**
- §7.4 item 3: persist onboarding (P0 #2) — still the smallest untouched P0.
- §7.4 item 5: production-aware `API_BASE_URL`.
- `/api/events` is still seed data (no free earnings/IPO calendar exists). If it matters for the demo, label it in the UI as a sample calendar.
- In-memory cache dies with the process; a restart during a Yahoo outage means no stale fallback. Persisting the last good sentiment snapshot to disk would close that.

---

### Session — 2026-10-26 (Refresh-Failure Fix: Stale LAN IP, Slow-Endpoint Timeout, Pre-existing Gate Repairs)

**Context:** Dashboard showed two red banners — `Unable to refresh market indices. Showing cached data.` and `Unable to refresh sentiment. Showing cached data.` — while the backend itself was healthy.

**Root cause:** the PC's DHCP address had changed from `192.168.0.102` to `192.168.0.110`, but `src/config/env.ts` hard-codes `LOCAL_API` with the old IP. Every client request timed out against a dead host, so all three stores fell back to cache. Verified: `http://192.168.0.110:3001/api/health` → 200 (backend listens on `::`, no firewall issue); `http://192.168.0.102:3001` → connect timeout.

**Work done:**

1. **Stale IP** — `src/config/env.ts` `LOCAL_API` updated to `http://192.168.0.110:3001/api`. Note this will recur whenever the lease changes; a DHCP reservation on the router is the durable fix (§7.4 item 5 — production-aware env — remains the structural fix).
2. **Slow-endpoint timeout** — `API_TIMEOUT` (15s) is shorter than a cold `/api/sentiment` (~18s), so even with the right IP the first sentiment load would fail the same way. Added `SLOW_API_TIMEOUT` (30s) to `config/constants.ts`, a per-request `timeout` option in `services/api.ts` (`RequestOptions.timeout`, `get(endpoint, headers, timeout)`), applied to `marketService.getMarketIndices`, `sentimentService.list` and `sentimentService.get`.
3. **Pre-existing lint error (introduced by 2026-10-20 commits, not logged)** — `DashboardScreen.tsx:390` `react-hooks/exhaustive-deps` missing `handlePulseStatPress`/`handleQuickAction`; both wrapped in `useCallback([tabNav])` (matching `navigateToSentimentDetail`) and added to the memo deps.
4. **Pre-existing test breakage (same 2026-10-20 "flashlist implemented" commit)** — 5 suites failed to parse `@shopify/flash-list` (ESM). Fixed in `jest.config.js`: project-level `transformIgnorePatterns` allow-list adds `@shopify/flash-list` and `react-native-css-interop` (NativeWind's babel preset handles its JSX pragma check). Note: warnings rose 81 → 102 from those unlogged commits (inline styles etc., non-blocking).
5. **Pre-existing test bug** — `SentimentScreen.test.tsx` rendered the screen without the required `route` prop while the screen reads `route.params?.filter` → all 3 tests threw `TypeError: Cannot read properties of undefined (reading 'params')`. Added `route={{ params: {} } as any}` to the three render calls.

**Files touched:**
- `PulseIQ-Client/src/config/env.ts`, `src/config/constants.ts`, `src/services/api.ts`, `src/services/data.ts`
- `PulseIQ-Client/src/features/dashboard/screens/DashboardScreen.tsx` (lint fix)
- `PulseIQ-Client/jest.config.js`, `__tests__/SentimentScreen.test.tsx`
- `PulseIQ-Client/Agent.md` (this entry + §4.13 gate row)

**Validation results:**
- Backend `npm run typecheck` ✅
- Client `npx tsc --noEmit` ✅
- Client `npx eslint .` ✅ **0 errors**, 102 warnings (baseline 81 — the 21 added are pre-existing warnings from the unlogged 2026-10-20 commits)
- Client `npx jest --runInBand` ✅ 12 suites, **88/88**
- Live check: backend health on `192.168.0.110:3001` → 200; `/api/market/indices` → 200 (6s cold); `/api/sentiment` → 200 (5.5s warm)

**Next actions:**
- ~~Reload the app bundle (Metro) so the new `LOCAL_API` takes effect — banners should clear on pull-to-refresh.~~ **Superseded by the addendum below — `.env`, not `env.ts`, was the effective override.**
- ~~Optional hardening: DHCP reservation for the dev PC, or restore the env-var override (`DEV_BACKEND_HOST`) mentioned in §9 (stale doc — the scheme no longer exists in `env.ts`).~~ **Done — see addendum: `yarn set-backend-host`.**
- Unlogged 2026-10-20 commits (`flashlist implemented`, `market indices detail, watchlist actions, and sentiment chart fixes`, `.env file wiring`) are not yet reflected in §6 — worth a doc pass if they contain more undocumented changes.

**Addendum (same day) — the `.env` override discovery and the durable fix:**

**Critical finding:** the `LOCAL_API` edit above was **not sufficient on its own**. `.env` (created by the unlogged 2026-10-20 `.env file wiring` commit) contains `API_BASE_URL=http://192.168.0.102:3001/api`, and `env.ts` gives `API_BASE_URL` from `@env` priority over the `LOCAL_API` fallback — the app would still have pointed at the dead `.102` host. The stale value was live in `.env`, not in code.

**Work done — durable IP handling:**
1. **New `scripts/set-backend-host.js`** — detects the machine's current LAN IPv4 (`os.networkInterfaces()`, prefers `192.168.*` → `10.*` → `172.16-31.*`) and upserts `API_BASE_URL` in `.env` (creating it from `.env.example` if missing). Flags: `--host <ip|hostname>` (e.g. `localhost`, `10.0.2.2` for the Android emulator) and `--port <n>`; `--help` supported. Prints old → new values and reminds the user Metro must restart so `react-native-dotenv` re-reads `.env`.
2. **`package.json`** — added script `set-backend-host`.
3. **`.eslintrc.js`** — override for `scripts/**/*.js`: `env: { node, es2021 }`, `no-console: off` (keeps the gate at 0 errors / no new warnings).
4. **`.env`** — rewritten by the script: `API_BASE_URL` now `http://192.168.0.110:3001/api` (was `.102`).
5. **`.env.example`** — IP updated + comment pointing at `yarn set-backend-host`.
6. **`src/config/env.ts`** — comment on `LOCAL_API` now states it is only a fallback and points at the script.
7. **Docs** — §9 physical-device note rewritten around the script; §7.3 stale-doc bullet marked resolved; `docs/fyp/ARCHITECTURE.md` + `architecture.html` table rows updated to match.

**Validation results (post-addendum):**
- Client `npx tsc --noEmit` ✅
- Client `npx eslint .` ✅ **0 errors**, 102 warnings (script added none)
- Client `npx jest --runInBand` ✅ 12 suites, **88/88**
- `node scripts/set-backend-host.js` ✅ — detected `192.168.0.110`, rewrote `.env` (old `.102` → new `.110`); re-run idempotent; `--help` OK

**Future IP changes (one command):**
```bash
yarn set-backend-host   # then press r in Metro
```

---

### Session — 2026-10-26 (Python Pipeline Phase 1: Scaffold)

**Context:** Kick-off of the `fyp/python/` data pipeline (Phase 11). User approved the 6-phase plan (scaffold → events → news → prices → leadership → scheduler) and the JSON-outbox handoff pattern after being shown the sql.js clobber risk (`connection.ts` `saveDb()` rewrites the whole DB file on every write).

**Design decisions locked in:**
- **Outbox, not direct DB** — Python writes atomic JSON envelopes to `python/data/outbox/{name}.json`; a new `backend/src/services/importer.ts` (Phase 2) will poll every 60s, import via the backend's own `execute()`, and move finished envelopes to `outbox/imported/`. Node stays the sole writer of `pulseiq.db`.
- **Freshness = hard rules** — `NEWS_MAX_AGE_HOURS=24`, `EVENT_NEWS_MAX_AGE_DAYS=3` enforced at job ingest *and* re-checked in `outbox.publish()` as a safety net. Missing/unparseable timestamps are treated as stale (refused).
- **Cadences** — news 15m, events 6h, leadership 4h, prices hourly, profiles weekly (declared in `config.CADENCE`, consumed by the job registry and the Phase 6 scheduler).
- **Politeness** — per-host throttle (1s default), exponential backoff on 429/5xx/transport errors, raw-response caching, descriptive User-Agent (`SEC_USER_AGENT` to be set with a real contact before hitting EDGAR).
- **Universe** — 13 tickers mirrored from `backend/src/db/seed.ts` (`AAPL TSLA META MSFT NVDA AMZN RDDT ARM BA SBUX INTC GOOG SHEIN`) + 5 indices (`^GSPC ^IXIC ^DJI ^RUT ^VIX`).

**Work done:**

1. **`pulseiq_scrape/config.py`** — paths (`DATA_DIR`, `OUTBOX_DIR`, `OUTBOX_IMPORTED_DIR`, `ARCHIVE_DIR`, `RAW_CACHE_DIR`, `LOGS_DIR`, `STORE_DB_PATH`), universe + indices, freshness windows, cadence table, politeness knobs (all overridable via `.env`), `summary()` for the CLI.
2. **`pulseiq_scrape/freshness.py`** — `parse_dt` (ISO-8601 incl. `Z`, RFC 822, epoch; naive → UTC), `is_fresh`, `age_of`, `drop_stale` (works on dicts and dataclass instances).
3. **`pulseiq_scrape/models.py`** — `NewsItem` (auto `item_id` via `news_hash(url, title)` — case-insensitive title, url-sensitive), `PriceBar`, `ScrapedEvent` (deterministic ids like `earnings:NVDA:2026-10-28`), `iso()` helper.
4. **`pulseiq_scrape/http.py`** — `PoliteHttp`: per-host throttle via injected `sleep` (testable), retry with exponential backoff (`RETRY_BACKOFF_SEC * 2^(n-1)`) on 429/5xx/transport errors, fail-fast on other 4xx, optional raw-response cache (mtime-based TTL, sha1 key), `get_json` wrapper.
5. **`pulseiq_scrape/store.py`** — local SQLite (`data/scraper.db`, WAL, busy_timeout) for dedupe journal (`news_items`, `price_bars`) + `job_runs` history. `insert_news` batch-dedupes against existing ids; `upsert_bars` is a keyed upsert; `last_runs()` returns latest run per job via window function.
6. **`pulseiq_scrape/outbox.py`** — atomic publish (write `.tmp` then `os.replace`), envelope `{schema, job, produced_at, count, dropped_stale, items}`, optional `stale_check=(key, max_age)` safety net, `read`/`list_outbox`/`mark_imported`.
7. **`pulseiq_scrape/jobs/__init__.py`** — `@job(name, description)` decorator; requires the name to exist in `config.CADENCE` (KeyError at import if forgotten), rejects duplicate registration, `JobSpec` frozen dataclass.
8. **`pulseiq_scrape/runner.py`** — `run_job(name)` executes a registered job, records start/finish/status/rows/error to `job_runs`, catches all exceptions (returns `status="error"` instead of crashing the caller), normalizes `{"rows": int, "message": str}` results.
9. **`pulseiq_scrape/cli.py`** — argparse subcommands: `list` (jobs table + freshness/politeness/universe), `run <job>` (exit 0/1), `status` (last-runs table with stale warnings + pending outbox table), `schedule` (stub until Phase 6, exit 2). Rich output; em-dashes replaced with ASCII hyphens for Windows console codepage.
10. **`pulseiq_scrape/log.py`** — rotating file handler (`logs/scraper.log`, 1MB × 5) + stderr at WARNING; silences httpx/httpcore noise.
11. **`run.py`** — thin entry point (`python run.py <cmd>`).
12. **Tooling** — `requirements.txt` (httpx, beautifulsoup4, lxml, feedparser, yfinance, APScheduler<4, rich, python-dotenv, pytest, ruff), `ruff.toml` (py311, E/F/W/I/UP/B, line-length 100), `.env.example`, `.gitignore` (venv/data/logs/caches), `README.md` (architecture diagram, quickstart, freshness table, cadence table, phase checklist).
13. **Tests** — 53 tests across `test_config.py`, `test_freshness.py`, `test_models.py`, `test_http.py` (httpx.MockTransport: retry/backoff/429/404-no-retry/throttle/cache/TTL-expiry/invalid-JSON), `test_store.py` (dedupe, upsert idempotency, job_runs latest-per-job), `test_outbox.py` (atomic publish, stale-check, mark_imported), `test_runner.py` (ok/failure/None/unknown), `test_cli.py` (all subcommands + exit codes). Fixtures: `tmp_outbox` (redirects all config paths), `register_jobs` (registers throwaway jobs in the global registry).

**Files touched:** all new — `python/pulseiq_scrape/*`, `python/tests/*`, `python/run.py`, `python/requirements.txt`, `python/ruff.toml`, `python/.env.example`, `python/.gitignore`, `python/README.md`.

**Validation results:**
- `ruff check .` ✅ **All checks passed** (0 errors)
- `pytest -q` ✅ **53 passed** (0.7s, no network — MockTransport everywhere)
- `python run.py list` ✅ — jobs table (empty), freshness 24h/3d, politeness 1.0s/15s/3 retries, universe 13 tickers + 5 indices
- `python run.py status` ✅ — "No job runs recorded yet", "Outbox empty"
- `python run.py schedule` ✅ exit 2 — "Scheduler not built yet - Phase 6" (honest stub)

**Bugs fixed during scaffold:**
- `jobs/__init__.py` used `from . import config` (resolves to `jobs.config`) → changed to `from .. import config` (circular-import crash on first test run).
- `store.py` had unused imports (`parse_dt`, `iso`, `UTC`, `datetime`, `_utcnow_iso`) → removed.
- `store.insert_news` counted duplicates within the same call as new rows → deduped via `{item.item_id: item}` before the existence check.
- Test helper `_client` rebound `_sleeps` to a fresh list (`[] or []` → the second `[]`) → explicit `if sleeps is None` check.
- CLI em-dashes (`—`) rendered as `â€"` on the Windows console codepage → replaced with ASCII `-` in printed strings.

**Next actions (Phase 2):** — all completed same day, see session entry below.
- ~~Backend: `backend/src/services/importer.ts` (startup + 60s poll of `python/data/outbox/`, stale-reject >24h, move to `imported/`), wire into `app.ts`.~~ ✅
- ~~Python: `sources/nasdaq_calendar.py` (earnings/IPO/dividend JSON endpoints), `jobs/sync_events.py` (deterministic event ids, upsert over seed rows), `transform.py` mapping to the `parseEventRow` snake_case contract.~~ ✅
- ~~Verify the live Events tab shows scraped rows end-to-end.~~ ✅ (API-level: `/api/events` + detail endpoint verified; on-device visual check on next app open)

---

### Session — 2026-10-26 (Python Pipeline Phase 2: Fresh Events, End-to-End)

**Context:** Phase 2 of the data pipeline — get real, fresh calendar events flowing from Nasdaq into the live Events API via the outbox handoff designed in Phase 1.

**Work done:**

1. **Backend `services/importer.ts` (new)** — watches `python/data/outbox/` (path overridable via `OUTBOX_DIR` env; default resolves `../../../python/data/outbox` from `src/services/`), initial poll on startup + `setInterval` 60s. Per envelope: JSON parse → items-array validation → **stale-reject >24h** (`produced_at`, archived to `imported/{name}.stale-{ts}.json`) → handler dispatch by filename stem (`events` → `importEvents`) → upsert each row (`INSERT ... ON CONFLICT(id) DO UPDATE`, core columns; type-specific `ipo_data`/`earnings_data`/`leadership_data` from `item.data` JSON) with a company-FK existence check (skip + count if missing) → `saveDb()` **once per envelope** (not per row) → move to `imported/{name}.{ts}.json`. Failures leave the file in place for the next poll. Added `startImporter()` call in `app.ts:start()` after `autoSeedIfEmpty()`.
2. **Python `sources/nasdaq_calendar.py` (new)** — earnings (`/api/calendar/earnings?date=`), dividends (`/api/calendar/dividends?date=`), IPOs (`/api/ipo/calendar`, single fetch, no date param). Defensive `_extract_rows` unwraps both direct `data.rows` lists and nested `{rows: [...]}` dicts (dividends nest under `data.calendar`, ipos under `data.upcoming`); non-200 `status.rCode` → empty list, never raises.
3. **Python `transform.py` (new)** — Nasdaq rows → `ScrapedEvent` with deterministic ids (`earnings:{TICKER}:{date}`, `dividend:{TICKER}:{exdate}`, `ipo:{TICKER}:{date}`), lowercase `company_id`, universe-safe. Verified real field names against the live API (first build guessed wrong — see "bugs fixed"). `_float_or_none` strips `$`/commas (`"$2.95"` → 2.35); `_us_date_to_iso` converts `MM/DD/YYYY` → ISO; `_time_label` normalizes `time-*` values (`time-after-hours` → `after-hours`).
4. **Python `jobs/sync_events.py` (new)** — registered in `config.CADENCE["sync_events"]` (6h). Per run: next 7 business days (`upcoming_business_days`) × earnings + dividends fetches, one IPO fetch; each calendar wrapped in its own try/except (partial failure still publishes the rest); universe filter + deterministic-id dedupe; `publish("events", ...)` to the outbox. Job modules are side-effect-imported at the bottom of `jobs/__init__.py`.
5. **Config** — `EVENTS_LOOKAHEAD_BUSINESS_DAYS=7` (+ `.env.example`, `summary()`); `freshness.upcoming_business_days()` helper.
6. **Tests** — 22 new (`test_nasdaq_calendar.py` 7, `test_transform.py` 12, `test_sync_events.py` 4 … net of rewrites): mocked end-to-end publish, universe filtering, dedupe across days, partial-source-failure resilience, US-date parsing, IPO date-less-row skipping.

**Live E2E verification (the real proof):**
- `python run.py run sync_events` → **ok, 8 rows** published (7 business days scanned).
- Scraped events: `earnings:BA:2026-10-27` (tomorrow), `GOOG`/`MSFT:2026-10-28`, `AMZN`/`INTC`/`SBUX`/`RDDT:2026-10-29`, `AAPL:2026-11-02` — all 8 are universe tickers with real dates from Nasdaq's live calendar.
- Backend importer (fresh start) → outbox file moved to `imported/events.1793035109852.json`; `/api/events` **total 20 = 12 seed + 8 scraped**.
- Detail endpoint `/api/events/earnings:MSFT:2026-10-28` → company FK resolves (`Microsoft Corp. (MSFT)`), `tags` JSON array parses, `earningsData` parses (`expectedEPS 4.71`, `noOfEstimates 14`, `lastYearEPS 4.13`), description correct.
- **Idempotency**: second live run + second import → total **still 20** (upsert, no duplicates), tags updated in place (`time-after-hours` → `after-hours`), two archived envelopes in `imported/`.

**Findings worth remembering:**
- **Nasdaq CDN drops non-browser UAs with a connection timeout (not a 403)** — the Phase 1 default `PulseIQ-FYP/1.0` UA hung every request; a Chrome-shaped UA works instantly. Default `USER_AGENT` is now Chrome; SEC EDGAR still gets the identified `SEC_USER_AGENT` (Phase 5 sets a real contact in `.env`).
- **IPO calendar has no date-window query**: `/api/calendar/ipos` is 404; the real endpoint `/api/ipo/calendar` rejects `date` (400), ignores `month`/`year`, and `upcoming.rows` is often empty. Job does one fetch per run; rows without a parseable pricing date are skipped (an Events-tab timeline needs a date). IPO coverage = when Nasdaq has upcoming rows for our universe (rare — all 13 are already public; SHEIN lists on LSE).
- **The backend had been running for 6 days via plain `tsx src/index.ts` (no watch)** — my `app.ts` edit never loaded; a separate `npm run dev` watcher existed but was stuck in an `EADDRINUSE` retry loop against the old process (visible in `backend/dev.log` as `[Importer] Watching …` followed by the crash — proof the importer code itself ran fine). Killed the stale chain (pids 13240/16952/8264/19416/9956) and started one fresh `npm run dev` (now writing `backend/dev.log`). **`tsx watch` + no watch = silent code staleness; check `Get-CimInstance Win32_Process` command lines when edits seem ignored.**
- Dividend rows carry no `frequency`/`yield` fields — `data` payload uses what exists (`dividendRate`, `annualDividend`, `exDate`, `payDate`, `recordDate`).

**Bugs fixed during Phase 2:**
- First transform build guessed API field names (`ticker`/`timeOfDay`/`fiscalQuarterEndTime`) — live rows use `symbol`/`time`/`fiscalQuarterEnding`; dividends additionally nest under `data.calendar.rows` with `symbol`/`companyName`/`dividend_Ex_Date` (`MM/DD/YYYY`). Symptom: job published 0 events despite HTTP 200. Fixed by probing the live API and rewriting against verified shapes; old field names kept as fallbacks in reads.
- `_extract_rows` skipped nested `{rows:[…]}` dicts → dividends empty; now unwraps one nesting level.
- Test assertion `request.url.params == {}` — httpx `QueryParams('')` doesn't equal `{}` → compare `len(...) == 0`.
- `jobs/sync_events.py` dropped the `ScrapedEvent` import during a refactor → would fail ruff F821; restored.
- Unused `re` import in `transform.py` after IPO rewrite → `ruff --fix`.

**Files touched:**
- Backend: `backend/src/services/importer.ts` (new), `backend/src/app.ts` (importer wiring), `backend/dev.log` (new — watch output, gitignore candidate for backend).
- Python: `pulseiq_scrape/sources/nasdaq_calendar.py` (new), `pulseiq_scrape/transform.py` (new), `pulseiq_scrape/jobs/sync_events.py` (new), `pulseiq_scrape/jobs/__init__.py` (side-effect job imports), `pulseiq_scrape/config.py` (+`EVENTS_LOOKAHEAD_BUSINESS_DAYS`), `pulseiq_scrape/freshness.py` (+`upcoming_business_days`), `.env.example`, `tests/test_nasdaq_calendar.py` + `test_transform.py` + `test_sync_events.py` (new).
- Docs: `python/README.md` phase checklist, `PulseIQ-Client/Agent.md` (this entry + §5 Phase 11).

**Validation results (final):**
- Backend `npm run typecheck` ✅
- Python `ruff check .` ✅ **All checks passed**
- Python `pytest -q` ✅ **75 passed**
- Live E2E ✅ (8 scraped events → imported → served by API; second cycle idempotent; outbox empty after import)
- `run.py status` ✅ — `sync_events ok, 8 rows`, outbox empty

**Next actions (Phase 3):**
- `sources/rss_feeds.py` (feedparser: Yahoo Finance per-ticker + MarketWatch/CNBC headlines) + optional `yfinance` news fallback.
- `jobs/sync_news.py`: 24h freshness hard filter (`NEWS_MAX_AGE_HOURS`), `MAX_NEWS_PER_TICKER` cap, hash dedupe via local store, publish `outbox/news.json`.
- Backend: `importNews` handler in `importer.ts` + decide NewsScreen feed shape (existing `/api/news` route vs new rows).
- Cadence: `sync_news` every 15 min per §5 Phase 11.

---

### Session — 2026-10-27 (Python Pipeline Phase 3: Fresh News, End-to-End)

**Context:** Phase 3 of the data pipeline — real, fresh headlines flowing from RSS feeds into the live news API via the outbox handoff. All four feeds probed live before writing code (Phase 2 lesson).

**Verified free, keyless feeds** (probed 2026-10-27 with the Chrome UA):

| Feed | URL | Shape |
|------|-----|-------|
| Yahoo per-ticker | `feeds.finance.yahoo.com/rss/2.0/headline?s={T}&region=US&lang=en-US` | `rss.channel.item[]`, guid UUID, RFC822 `+0000` |
| MarketWatch | `feeds.content.dowjones.io/public/rss/mw_topstories` | `item[]`, guid `WP-MKTW-*`, pubDate `GMT` |
| CNBC US Top News | `search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114` | `item[]`, numeric guid, CDATA descriptions |
| Google News (fallback) | `news.google.com/rss/search?q=...&hl=en-US&gl=US&ceid=US:en` | `item[]` + `<source>` publisher element |

**Work done:**

1. **Python `sources/rss_feeds.py` (new)** — feedparser-based `parse_feed` → frozen `RssEntry` (title/url/source/published_at/summary/guid); RFC822 (incl. GMT) → ISO-8601 UTC; Google News `<source>` overrides the feed-level default source (real publisher name); garbage/empty XML → `[]`, never raises. Fetchers per feed with 15 min raw-cache TTL (matches cadence).
2. **Python `jobs/sync_news.py` (new)** — registered (15 min cadence). Per universe ticker: Yahoo primary, Google News fallback only when Yahoo has nothing **fresh**. MarketWatch + CNBC tagged `config.MARKET_TICKER` (`MARKET`). Hard rules: 24h freshness on `published_at` (unparseable = stale = refused), newest-first per-ticker cap `MAX_NEWS_PER_TICKER`. Keep-first dedupe by `news_hash(url, title)` so a story re-run by CNBC keeps its ticker tag. Store journal counts genuinely-new items for the summary; `store.prune_news(NEWS_JOURNAL_RETENTION_DAYS=30)` keeps the journal bounded. Publishes the **full fresh window** every run (backend upsert-idempotent, resilient to backend downtime) with the outbox `stale_check` safety net.
3. **Python config/store** — `MARKET_TICKER`, `NEWS_JOURNAL_RETENTION_DAYS` (+ `.env.example`; `summary()` now shows `max_news_per_ticker`); `Store.prune_news(days)` via SQLite `datetime()` comparison.
4. **Backend `db/schema.ts`** — `news_items` table (item_id PK = python `news_hash`, ticker/title/url/source/published_at/scraped_at/summary) + `(ticker, published_at)` index.
5. **Backend `services/importer.ts`** — `importNews`: field validation (skip + count), `INSERT ... ON CONFLICT(item_id) DO UPDATE` (source/summary refresh), 7-day table prune, `saveDb()` once per envelope. Registered for the `news` stem.
6. **Backend `routes/news.ts`** — `GET /api/news?ticker=&limit=` now serves pipeline rows from `news_items` (ticker param → that ticker; no ticker → `MARKET` rows; both re-bounded to 24h server-side) **merged with the live Google News provider**: pipeline-first (curated, universe-tagged), live fills the remainder, dedupe by URL, newest-first, capped at limit. `source: pipeline+live | pipeline | live`. A pipeline query failure degrades to live-only; a live failure still serves pipeline rows (502 only when both fail).

**Live E2E verification:**
- `python run.py run sync_news` → **ok, 152 fresh headlines** (13 tickers + MARKET, 152 new to the journal).
- Backend fresh start → `[Importer] news.json: imported 152, skipped 0` → envelope moved to `imported/news.1793092913948.json`.
- `/api/news?ticker=AAPL&limit=6` → `source: pipeline+live`, Yahoo Finance / Motley Fool rows with real timestamps (e.g. "Peter Thiel's Apple verdict…", 05:07 UTC), newest-first.
- `/api/news?limit=5` (market feed) → CNBC + MarketWatch pipeline rows, `relatedTickers` empty for MARKET rows.
- **Idempotency**: second run republished 152 (only 2 new to the journal — live headline churn); second import upserted cleanly (PK, no duplicates); `run.py status` shows both jobs ok, outbox empty.

**Findings worth remembering:**
- MarketWatch's RSS host is `feeds.content.dowjones.io` — test routers keyed on "marketwatch" got a 404 (caught by the first test run).
- feedparser emits one harmless `DeprecationWarning` (`published_parsed`→`updated_parsed` mapping) per session.
- The client still consumes headlines via `/api/sentiment` (TrendingHeadlinesCard, SentimentDetailContent); there is no NewsScreen. `/api/news` is now pipeline-backed and ready if one is added — that UI work was deliberately left out of this phase's scope.

**Files touched:**
- Python: `pulseiq_scrape/sources/rss_feeds.py` (new), `pulseiq_scrape/jobs/sync_news.py` (new), `pulseiq_scrape/jobs/__init__.py` (side-effect import), `pulseiq_scrape/config.py` (+`MARKET_TICKER`, `NEWS_JOURNAL_RETENTION_DAYS`), `pulseiq_scrape/store.py` (+`prune_news`), `.env.example`, `tests/test_rss_feeds.py` (new, 8), `tests/test_sync_news.py` (new, 6), `README.md` (phase checklist).
- Backend: `src/db/schema.ts` (`news_items` + index), `src/services/importer.ts` (`importNews`), `src/routes/news.ts` (pipeline+live merge).
- Docs: `PulseIQ-Client/Agent.md` (this entry + §5 Phase 11).

**Validation results (final):**
- Backend `npm run typecheck` ✅
- Python `ruff check .` ✅ **All checks passed**
- Python `pytest -q` ✅ **89 passed** (was 75)
- Live E2E ✅ (152 headlines → imported → served merged; second cycle idempotent; outbox empty)

**Next actions (Phase 4):**
- `sources/yahoo_prices.py` — daily OHLCV bars (the backend already proved `query1.finance.yahoo.com/v8/finance/chart/{SYM}?interval=1d&range=5d` works keyless; decide yfinance vs direct chart API on probe).
- `jobs/sync_prices.py`: universe + indices, upsert into the local `price_bars` journal, publish `outbox/prices.json` (cadence 1h).
- Backend: `importPrices` handler + `price_bars` table; merge pipeline bars with the live `/api/market/history/:ticker` provider (pipeline = closed-day persistence, live = intraday).
- Cadence: `sync_prices` hourly per §5 Phase 11.

---

### Session — 2026-10-27 (Python Pipeline Phase 4: Daily Price Bars, End-to-End)

**Context:** Phase 4 — persistent daily OHLCV bars flowing into the market-history API. Data-source decision made on probe: **direct Yahoo v8 chart API instead of yfinance** (its v7/v10 quote endpoints 401 without a cookie crumb and the crumb machinery is brittle; the v8 chart endpoint is keyless and already proven by `backend/services/marketData/providers/yahoo.ts`).

**Probed live (2026-10-27):** `query1.finance.yahoo.com/v8/finance/chart/{SYM}?interval=1d&range=1mo` — 21 daily bars for `AAPL`, works for indices (`%5EGSPC`), unknown symbols → 404 (expected not-found, handled).

**Work done:**

1. **Python `sources/yahoo_prices.py` (new)** — `fetch_chart` via `PoliteHttp` (throttle/retry/raw-cache 30 min for free), `range` validated against `5d|1mo|3mo` (fallback `1mo`), caret in `^GSPC` kept readable (`urlquote(..., safe='^')`).
2. **Python `transform.py`** — `yahoo_chart_to_bars`: `chart.result[0].timestamp[]` + `indicators.quote[0]` arrays → `PriceBar` rows (UTC dates); null close → skipped session; null OHLC sibling of a valid close → flat bar (backend NOT NULL holds); `as_of` from `meta.regularMarketTime`.
3. **Python `jobs/sync_prices.py` (new)** — registered (hourly). Universe + 5 indices (uppercased, de-duped) → per-symbol fetch in try/except (404 → debug "unknown symbol", others → warn), local `Store.upsert_bars` journal, publishes the **full window** every run (backend upsert-idempotent, resilient to downtime). No freshness drop — bars are historical facts; the importer's envelope-level 24h check remains the safety net.
4. **Config** — `PRICES_RANGE` (default `1mo`, +`.env.example`, `summary()`).
5. **Backend `db/schema.ts`** — `price_bars` table, PK `(ticker, date)`.
6. **Backend `services/importer.ts`** — `importPrices`: validates ticker/date/close (close coerced to finite; OHLC fallback to close), upsert by `(ticker, date)`, 90-day prune (`date < date('now','-90 days')`), `saveDb()` once per envelope.
7. **Backend `routes/market.ts`** — `GET /market/history/:ticker` gains a `RANGE_PLAN` merge: `1d` stays live-only (intraday 5m bars); `5d|1mo|3mo` merge pipeline bars (generous calendar lookback 12/45/120d) with the live series — pipeline first, live **wins same-day** (intraday-fresh), dedupe by date, newest `maxPoints` (7/23/66) kept. Live failure now falls back to pipeline rows (502 only when both fail); response carries `source: pipeline+live|pipeline|live`.
8. **Tests** — +11 (100 total): `test_yahoo_prices.py` 7 (field mapping, null-close skip, flat-bar fallback, empty payloads, range/interval params, caret encoding, bad-range fallback), `test_sync_prices.py` 4 (universe+index publish, 404 symbol skipped, partial failure still publishes with honest message, journal upsert idempotency).

**Live E2E verification:**
- `python run.py run sync_prices` → **ok, 358 daily bars for 17/18 symbols** (`SHEIN` → 404 on Yahoo, skipped gracefully — it has no US-listed symbol).
- Backend (tsx watch restart) → `[Importer] prices.json: imported 358, skipped 0`.
- `/api/market/history/AAPL?range=1mo` → `source: pipeline+live`, **21 points**, 2026-09-28 → 2026-10-26 closes (338.40 → 343.91), live-format timestamps on overlapping days.
- **Idempotency**: second run → same 358 bars (journal keyed `(ticker, date)`, no growth); envelope re-import upserts cleanly.

**Validation results (final):**
- Backend `npm run typecheck` ✅
- Python `ruff check .` ✅ **All checks passed**
- Python `pytest -q` ✅ **100 passed** (was 89)
- Live E2E ✅ (358 bars → imported → merged history endpoint; second cycle idempotent)

**Findings:**
- `SHEIN` is not a valid Yahoo chart symbol (404) — the job reports `17/18 symbols`; per-symbol try/except keeps this invisible in the API (no bars → live-only fallback).
- Merged history sorts mixed `YYYY-MM-DD` (pipeline-only) and full ISO (live) dates safely — plain date is a lexicographic prefix of the ISO form.

**Next actions (Phase 5):**
- SEC EDGAR full-text search / 8-K feed for item 5.02 (directors/officers) + officer-change keyword news → `outbox/leadership.json`; set a real `SEC_USER_AGENT` contact before live runs (fair-access policy).
- Backend: `importLeadership` → reuse the `events` upsert with `type='leadership'` (company FK required) or a dedicated stem; decide on probe.

---

### Session — 2026-10-27 (Python Pipeline Phase 5: Leadership & M&A Events, End-to-End)

**Context:** Phase 5 — personnel/M&A events from two complementary provenance paths: (1) **SEC EDGAR 8-K item 5.02 filings** (dated facts → 365-day lookback), (2) **keyword-classified headlines** from the local news journal (hard 3-day freshness window). Client contract: `LeadershipData = {role, outgoingPerson?, incomingPerson?, effectiveDate?, reason?}` — persons are optional and must never be invented; EDGAR path puts the real filing body in `description`.

**Probed live (earlier 2026-10-27):** `www.sec.gov/files/company_tickers.json` → `{cik_str,ticker,title}` flat dict; `data.sec.gov/submissions/CIK{10-digit}.json` → `filings.recent` parallel arrays where 8-K rows carry `items` like `"5.02,9.01"` (no document fetch needed to know the filing *covers* Item 5.02); archive document HTML → tag-strip + `Item 5.02` regex yields the item body (verified on the real AAPL 8-K: Tim Cook → John Ternus, effective September 1, 2026). EDGAR needs no auth — just the identified `SEC_USER_AGENT`.

**Work done:**

1. **Python `signals.py` (new)** — `ROLE_PATTERNS` (CEO/CFO/COO/CTO/President/Chairman/Board, tolerating the headline habit of dropping "officer"), `classify_headline` (departure verbs precise enough for title+summary; appointment **and** M&A require title-only verb+role — summary excerpts like "spokesperson said … president" are false-positive prone), `extract_people` (common headline grammars: "appoints X as", "X to step down", "X named Y"; context-word stop set incl. universe company names so "Apple CFO Jane Roe" → "Jane Roe"), `extract_effective_date` ("effective September 1, 2026" → ISO, fallback otherwise).
2. **Python `sources/sec_edgar.py` (new)** — `fetch_ticker_ciks` (24h cache), `fetch_recent_filings` (1h cache; flattens parallel arrays; tolerates missing/malformed keys; skips accession-less rows — no usable identity), `extract_item_502_snippet` (tag strip + `html.unescape` + skip the section header via first period within 160 chars + sentence-boundary trim ≤600 chars, keeps sentence-final period), `fetch_item_502_snippet` (24h doc cache, empty without `primary_document`).
3. **Python `transform.py`** — `sec_8k_to_event` (title `{TICKER} Leadership Change ({role})`, description = real SEC body, `data` = role/persons/effectiveDate + form/items/accession/filingDate/cik/documentUrl) and `signal_to_event` (headline as title, attribution as reason; merger → empty `data`), shared `_cap_title`.
4. **Python `jobs/sync_leadership.py` (new)** — registered 4h cadence; EDGAR sweep per universe ticker (SHEIN skips — absent from the SEC ticker map), news path via new `Store.recent_news(since_days, tickers=)` reading the journal sync_news refills every 15 min; per-source try/except (EDGAR down → signals still publish); id-dedupe before `publish("leadership", ...)`.
5. **Config** — `LEADERSHIP_FILING_LOOKBACK_DAYS` (default 365, +`.env.example` + `summary()`); cadence `sync_leadership: 4*3600` was already declared pre-emptively.
6. **Backend `services/importer.ts`** — `leadership: importEvents` added to `handlers` (items already match the events upsert incl. company FK and the `leadership_data` column for `type='leadership'`; `merger` type has no CHECK constraint).
7. **Tests** — +30 → **130**: `test_signals.py` 12 (classification precision rules, role variants, all person-extraction grammars, effective-date parsing), `test_sec_edgar.py` 13 (ticker map parse/skip/cache, filings flattening + drift tolerances + no-accession skip, snippet header/tag/entity handling, doc fetch + no-doc short-circuit, URL format), `test_sync_leadership.py` 5 (EDGAR publish w/ stale + non-5.02 exclusion + SHEIN skip, news classification with EDGAR down, 3-day age window enforced, idempotent ids, empty-both-paths).

**Live E2E verification:**
- `python run.py run sync_leadership` → **ok, 36 events (28 EDGAR 8-K + 8 headline signals)**.
- Envelope spot-check: `leadership:AAPL:0001140361-26-015711` → role `Chief Executive Officer`, out `Tim Cook`, in `John Ternus`, effective `2026-09-01`, `documentUrl` → real archive URL; description = actual 8-K body text. META/MSFT/NVDA rows carry extracted names (Dina Powell McCormick, Carmine Di Sibio, Suzanne Nora Johnson) or fall back cleanly when the snippet has none.
- `[Importer] leadership.json: imported 36, skipped 0`.
- `/api/events?type=leadership` → **32**, `type=merger` → **7** (incl. seed rows); `GET /api/events/leadership:AAPL:0001140361-26-015711` → full event + company join + `leadershipData`.
- **Idempotency**: second run → same 36 (upsert; leadership/merger totals unchanged).

**Validation results (final):**
- Python `ruff check .` ✅ **All checks passed**
- Python `pytest -q` ✅ **130 passed** (was 100)
- Backend `npm run typecheck` ✅ (×2 — before and after the route fix)
- Live E2E ✅ (36 → imported → type-filtered API + by-id; second cycle idempotent)

**Findings:**
- **Pre-existing `/api/events?type=` bug**: the list route built `params` but never passed them to `queryAll(sql, params)` — the unbound `?` made *every* type filter (`earnings`, `ipo`, …) return 0 since Phase 2. Discovered by this E2E (by-id worked, list filter didn't); one-line fix.
- **`PoliteHttp` cache was silently disabled**: `cache_dir` defaulted to `None`, so every `cache=True` in rss_feeds/yahoo_prices/nasdaq_calendar/sec_edgar no-oped in production. Now defaults to `config.RAW_CACHE_DIR` (source TTLs were already cadence-aligned: RSS 900s = 15-min `sync_news`, chart 1800s, Nasdaq 3600s); tests get an autouse tmp cache-dir fixture so mock payloads never cross-contaminate.
- SQLite `datetime()` parses the full `+00:00` ISO timestamps `iso()` produces — proven live by the 8 headline signals that only exist if `recent_news`'s window filter matched journal rows.
- `filings.recent.items` (e.g. `"5.02,9.01"`) is the cheap correctness gate: only document-fetching rows that actually cover Item 5.02 (24h cache means repeated runs are near-silent on EDGAR).

**Next actions (Phase 6):**
- APScheduler long-running process: `python run.py schedule` (cadences from `config.CADENCE`, tz `Asia/Karachi`, job_runs staleness warnings, honest shutdown); flip `test_schedule_not_built_yet`.
- Agent.md final pass (Phase 11 checklist → 6/6, backlog review).

---

### Session — 2026-10-27 (Python Pipeline Phase 6: Scheduler + Docs — Phase 11 Complete)

**Context:** Final pipeline phase — the long-running process that turns the job registry into an autonomous data loop (schedule → outbox → importer → API), plus the docs pass closing Phase 11.

**Work done:**

1. **Python `scheduler.py` (new)** — `build_scheduler()` (testable, not auto-started): one `IntervalTrigger` job per registered job, cadence + `tz=Asia/Karachi` from config, `max_instances=1` / `coalesce=True` / `misfire_grace_time=<cadence>` (run late rather than skip a 6h sweep); **staggered startup** — `next_run_time = now + index×10s` so a fresh process produces data within a minute without bursting every upstream host at t=0. `_execute` wraps `runner.run_job` (so every tick lands in `job_runs` like `run.py run`) and logs outcome/rows/error to file. `_health_check` every 5 min → `stale_warnings()` flags never-ran / last-run-failed / stale (>2× cadence — same rule as `run.py status`). `run_scheduler()`: `setup_logging()` + `ensure_dirs()`, start, print job table (cadence + first-run offset), block on `threading.Event().wait()`, Ctrl+C → `shutdown(wait=True)`, second Ctrl+C → forced `shutdown(wait=False)`, exit 0.
2. **CLI** — `_cmd_schedule` now imports and runs the real scheduler (exit 2 only if APScheduler/tz data missing, with install hint); `schedule` help text updated; `test_schedule_not_built_yet` replaced by `test_schedule_invokes_scheduler` (monkeypatched `run_scheduler`).
3. **Logging wired for the first time** — `setup_logging()` existed since Phase 1 but nothing called it; scheduler invokes it, so `logs/scraper.log` (rotating, 1MB×5) finally receives job outcomes; `apscheduler` logger pinned to WARNING (its per-tick chatter would drown the file). `httpx`/`httpcore` already silenced.
4. **Requirements** — `tzdata>=2024.1` pinned explicitly (Windows `zoneinfo` needs the IANA db in a fresh venv; it happened to be present transitively here).
5. **Tests** — +7 → **137**: `test_scheduler.py` 7 (build: one trigger per job, cadence/tz match, staggered distinct first runs, health job; stale: never-ran / fresh-ok-quiet / >2×cadence flagged / failed-run flagged; `run_scheduler` clean shutdown `shutdowns==[True]` and second-Ctrl+C force `[True, False]` via fake scheduler + patched `Event.wait`).
6. **Docs (Phase 11 final pass)** — README: layout (+`scheduler.py`, +`signals.py` from Phase 5), `schedule` example line, Phase status → 6/6; Agent.md §5 Phase 11 → COMPLETE (6/6) with the Phase 5/6 entries expanded, Phase 3's stray unchecked box corrected.

**Live E2E verification:**
- `python run.py schedule` (background process, 150s window) → stdout: `Scheduler started - 4 jobs, tz Asia/Karachi, health check every 5m` + per-job `every Xh (first run in Ns)` lines.
- `logs/scraper.log`: **staggered fires** — `sync_events` t+0s (9 rows, done t+31s), `sync_leadership` t+10s (36 rows, done t+10s — EDGAR caches warm), `sync_news` t+20s (153 rows), `sync_prices` t+30s (358 rows) — then **`sync_news` re-fired at t+15min** proving the interval cadence, journal-reused (`0 new` on the second tick).
- Backend importer auto-drained every envelope while the scheduler ran: `events 9 / leadership 36 / news 153 / prices 358, skipped 0` each.
- `python run.py status` → all 4 jobs `ok` with fresh timestamps, **Outbox empty**.
- Clean-shutdown path unit-tested (real Ctrl+C not E2E-able from PowerShell; process stopped with `Stop-Process` after the observation window).

**Validation results (final):**
- Python `ruff check .` ✅ **All checks passed**
- Python `pytest -q` ✅ **137 passed** (was 130)
- Backend `npm run typecheck` ✅
- Live E2E ✅ (scheduler start → staggered runs → logs → importer → API; cadence re-fire observed)

**Findings:**
- `setup_logging()` was dead code since Phase 1 — nothing called it; long-running operation made the gap obvious and it is now wired (scheduler path).
- Staggered `next_run_time` works on a not-yet-started `BackgroundScheduler` (pending runs fire on `start()`) — lets tests inspect scheduling without spawning threads.
- Windows `ZoneInfo("Asia/Karachi")` works because `tzdata` is installed; pinned it in `requirements.txt` so fresh venvs don't fail at import with `ZoneInfoNotFoundError`.
- APScheduler job-level logging is chatty at INFO → `apscheduler` logger set to WARNING in `log.py`.

**Phase 11 status: COMPLETE (6/6).** Pipeline is autonomous: `python run.py schedule` keeps news (15m) / events (6h) / leadership (4h) / prices (1h) flowing into the API with staleness visibility and no manual runs required.

**Next actions:**
- Backlog (§7) review — at this session, `sync_profiles` had a configured cadence but no job module; that gap was resolved in the 2026-11-02 follow-up below.
- Client-side work or pipeline hardening per user direction.

---

### Session — 2026-10-29 (Backlog Audit + §7.4 Items 5–7: Production-Aware Env, Dead Code, Events Labelling)

**Context:** Resumed from §7.4 recommended order. First task on the list (item 3, persist onboarding / P0 #2) turned out to be **already fixed** — and the audit that followed showed P0 #4 (forgot password) was fixed too. Both landed in the unlogged 2026-10-20 commits that §6 already flagged as not reflected in this document.

**Audit findings (backlog was stale):**

| Item | Status found | Evidence |
|------|-------------|----------|
| P0 #2 onboarding persistence | ✅ already fixed | `useGlobalStore.ts:24` persists via `saveItem`; `HydrationProvider.tsx:20` restores; test `useGlobalStore.test.ts:28` covers the round-trip |
| P0 #4 forgot password | ✅ already fixed | backend `POST /api/auth/forgot-password` + `/reset-password` (`routes/auth.ts:149-228`, `reset_code`/`reset_expires_at` columns); client two-step flow with honest "Dev build — no email is sent" code banner; `authService.requestResetPassword`/`resetPassword` in `data.ts:56-59` |
| §7.3 "`env.ts` hard-codes a LAN IP for all envs" | ✅ genuinely open → fixed this session | was `http://192.168.0.110:3001/api` routed to all three environments |
| §7.3 "`PulseIQ-Client/.env` is empty (0 bytes)" | stale — `.env` has been populated since 2026-10-20 | bullet removed |
| §7.1 #7 "/api/events is still seed" | partially stale — Phase 11 Phase 2 scrapes real Nasdaq calendar rows into it | bullet updated; UI labelling (§7.4 item 7) still pending |

**Work done — production-aware `env.ts` (§7.4 item 5):**
- **No machine-specific IP in code anymore.** Deleted `LOCAL_API`/`API_BY_ENV`. Resolution order: `.env` `API_BASE_URL` (via `react-native-dotenv`, set by `yarn set-backend-host`) → platform default — `http://10.0.2.2:3001/api` on Android (emulator alias to the host PC), `http://localhost:3001/api` on iOS/desktop. A fresh clone with no `.env` now boots against the right host on both emulator platforms instead of a dead LAN IP.
- **Environment-aware honesty.** `staging`/`production` builds with no `API_BASE_URL` log a `console.error` ("set API_BASE_URL before shipping this build") and fall back to the platform default; `development` just warns. Unknown `APP_ENV` values fall back to `development` (dev builds) / `production` (release) with a warning.
- Fixed `getEnv`'s warn message, which printed "Missing environment variable for key" without the key name.
- `.env.example` — machine-specific LAN IP replaced with an empty `API_BASE_URL=` + guidance (leave empty for platform defaults; `yarn set-backend-host` for physical devices). The upsert regex in `scripts/set-backend-host.js` matches the empty line, so the script workflow is unchanged. The user's real `.env` (LAN IP for physical-device testing) was left untouched.
- Docs: §7.1 P0 #2 + P0 #4 marked resolved, §7.1 #7 updated for Phase 11, §7.3 env bullet resolved / stale `.env` bullet removed, §7.4 order updated (items 3 + 5 done, item 6 = next).

**Work done — dead-code deletion (§7.4 item 6):**
- Verified unreferenced before deleting: grep across `src/` + `__tests__/` for `mockEvents`/`mockSentiment`/`AndroidEdgeToEdge` imports found only local variable names in tests (false positives) and the component's own definition.
- Deleted: `src/features/events/data/mockEvents.ts`, `src/features/sentiment/data/mockSentiment.ts`, `src/components/AndroidEdgeToEdge/AndroidEdgeToEdge.tsx`, `src/services/dummy.txt`, plus the three now-empty directories. The `src/components/index.ts` barrel never exported `AndroidEdgeToEdge`.
- **Kept**: Detox config (`.detoxrc.js`, `e2e/`) — harmless, Phase-10-referenced, and re-creating the sample auth-flow test would cost more than it saves; deletion left as an explicit user decision (the `detox` package remains uninstalled, so it cannot run either way).
- §3.1 folder tree updated (mock-data dirs removed; also added the previously undocumented `MarketIndexDetailScreen.tsx` from the unlogged 2026-10-20 commits).

**Work done — honest Events-tab labelling (§7.4 item 7):**
- `EventsScreen.tsx` subtitle: "{N} tracked events" → "{N} tracked events · Live Nasdaq listings + sample events". `/api/events` genuinely serves two provenances since Phase 11 — Phase-2-scraped Nasdaq earnings/dividend/IPO rows (ids like `earnings:NVDA:2026-10-28`) plus the original seed events (leadership/merger/historical). Same honesty principle as the Module 2 sentiment relabel.

**Files touched:**
- `PulseIQ-Client/src/config/env.ts` — rewritten resolution (platform default + env-aware warnings)
- `PulseIQ-Client/.env.example` — generic, no machine IP
- `PulseIQ-Client/src/features/events/data/mockEvents.ts` — deleted (dir removed)
- `PulseIQ-Client/src/features/sentiment/data/mockSentiment.ts` — deleted (dir removed)
- `PulseIQ-Client/src/components/AndroidEdgeToEdge/AndroidEdgeToEdge.tsx` — deleted (dir removed)
- `PulseIQ-Client/src/services/dummy.txt` — deleted
- `PulseIQ-Client/src/features/events/screens/EventsScreen.tsx` — honest provenance subtitle
- `PulseIQ-Client/Agent.md` — §3.1, §4.13, §7.1, §7.3, §7.4 + this session entry

**Validation results:**
- Client `npx tsc --noEmit` ✅
- Client `npx eslint .` ✅ 0 errors, 104 warnings (baseline 102; +2 are pre-existing in `useGlobalStore.ts` `no-void` and `analytics.ts` unused-disable — neither file touched this session, none from `env.ts`)
- Client `npx jest --runInBand` ✅ **14 suites, 100/100** (baseline in §4.13 says 12/88 — the suite grew via the unlogged 2026-10-20 commits, incl. `useGlobalStore.test.ts`)
- Runtime behaviour unchanged for the active setup (`.env` still supplies the LAN IP and wins over the fallback).

**Next actions:**
- ~~§7.4 items 6–7~~ ✅ done same session — **the §7.4 recommended order is now fully complete.**
- Remaining backlog is §7.2/§7.3 hardening, in rough value order: backend 404 catch-all + `helmet` + rate limiting + request logging (malformed JSON currently 500s instead of 400); disk-persist the last good sentiment/indices snapshot (survives process restart during a provider outage); `/events` N+1 queries; client P1s (biometrics flag-only, push delivers nothing, theme plumbing dead, i18n unused, licenses no-op).
- Open user decisions: delete Detox config (E2E permanently out of scope?)?

---

### Session — 2026-10-29 (Git Monolith Conversion — one repo for everything)

**Context:** VS Code's Source Control showed **two** repository boxes (`fyp` on `master` local-only + `PulseIQ-Client` on `main` → GitHub) because the client was a nested repo inside the outer `fyp` repo, which also produced a phantom "1 change" badge (the gitlink pointer). User chose a **monolithic repo**: one repository containing `backend/`, `python/` and `PulseIQ-Client/`.

**Work done:**
1. **Un-nested the client** — `git rm --cached PulseIQ-Client` (dropped the gitlink from the outer index) and deleted `PulseIQ-Client/.git`. The client's full history remains safe on GitHub (`ihaseebullah/PulseIQ-Client`, HEAD `d023a62` pushed earlier the same day) — it is now a frozen archive; future client work commits to the monolith.
2. **Ignore hygiene** — root `.gitignore` created (OS noise, root logs, env files); fixed a real gap: `PulseIQ-Client/.gitignore` said `android/.cxx/` but the artifacts live at `android/app/.cxx/` → 713 CMake build files were staged until the pattern was corrected; `backend/.gitignore` += `server.out`/`dev.log` (`backend/server.out` untracked); `python/.gitignore` += `venv/`.
3. **Staged-set audit before commit** — 238 entries (234 A / 2 D / 2 M), 316 files tracked total; verified zero `.env`, zero `node_modules`, zero `.db`/venv/cxx/build/Pods junk; kept only intentional matches (`ios/.xcode.env` = RN path file, `android/app/debug.keystore` = RN public debug key force-included by the template's `!` rule).
4. **New GitHub home** — single remote `https://github.com/alishankhan126/PulseIQ` (private), branch `master` → renamed `main` to match the old client convention. VS Code reload shows **one** Source Control box.

**Files touched:** `.gitignore` (new), `backend/.gitignore`, `python/.gitignore`, `PulseIQ-Client/.gitignore` (`.cxx` path fix), index changes (gitlink + `server.out` removed, full client tree added), this Agent.md entry.

**Validation:** staged-set scans clean (junk categories all empty); no code changed this session, so no tsc/lint/jest gates required.

**Next actions:** same §7.2/§7.3 backlog as above (backend hardening first). The old `ihaseebullah/PulseIQ-Client` repo can be archived on GitHub whenever the user wants.

---

### Session — 2026-10-29 (Phase 9 Removed + Module 4: Backend Hardening — N+1, Cache Persistence, Cold Sentiment)

**Context:** User decided Phase 9 (production readiness / beta store upload) is out of scope — this is a bachelor FYP, there is no App Store release. Phase 9 was removed from §5. The remaining §7.2 backend hardening items were then implemented in one pass.

**Work done:**
1. **Phase 9 removed from roadmap** — §5 section replaced with a "❌ REMOVED FROM SCOPE" note. Already-built artifacts (`fastlane/`, `RELEASE.md`, `sentry.ts`, `codePush.ts`, privacy/terms screens — the latter two are real, user-facing screens worth keeping) stay in the repo as harmless leftovers; no further work on store upload/Sentry/CodePush.
2. **`routes/events.ts` N+1 eliminated** — new `loadCompanies(rows)` helper does one `SELECT … WHERE id IN (…)` per request and returns a `Map` for O(1) lookup; `parseEventRow` no longer queries. List route now uses SQL `COUNT(*)` + `LIMIT/OFFSET` (capped `perPage` at 100) instead of loading every row then slicing. `/search` now uses the `searchTerm` in an SQL `WHERE … LIKE` across `e.title`, `c.name`, `c.ticker` (the old code built the parameter and never used it, filtering in JS with a company query per row). Detail-route related-event hydration is a single `IN (…)` query. Smoke test: list 68ms, search 46ms.
3. **Cache disk persistence** (`services/marketData/cache.ts` + `config/env.ts`) — `sentiment:*` and `indices:*` keys (low-churn, high-value) are now also written to `CACHE_DIR` (`./data/cache`, gitignored via `backend/.gitignore`'s `data/`) with an atomic tmp-file-then-rename write. `loadSnapshots()` rehydrates them on `app.start()` with their original `storedAt`/`expiresAt`, so a stale snapshot correctly reads as expired (served only via `cacheGetStale`) rather than masquerading as fresh. Quotes/history/news stay memory-only (too churning).
4. **Cold `/api/sentiment` fixed** (`routes/sentiment.ts` + `app.ts`) — `loadSentiment` now serves **stale-while-revalidate**: if a snapshot exists but is expired, it returns immediately and refreshes in the background (dedupe-wrapped, errors logged not thrown). `app.start()` additionally rehydrates disk snapshots and fires background warm-up of `getIndexQuotes()` + `loadSentiment()`, so the first dashboard load typically hits a warm cache. First-request smoke test after restart: 114ms with 12 rows (previously ~18s).

**Files touched:** `PulseIQ-Client/Agent.md`, `backend/src/routes/events.ts` (rewritten), `backend/src/services/marketData/cache.ts` (persistence + `loadSnapshots`), `backend/src/config/env.ts` (`CACHE_DIR`), `backend/src/routes/sentiment.ts` (`loadSentiment` SWR + export), `backend/src/app.ts` (snapshot restore + warm-up in `start()`).

**Validation:** backend `npm run typecheck` clean; `npm run build` clean; live smoke test — health 200, unknown path 404 JSON, malformed JSON → 400, `/api/events?perPage=5` 68ms (count=5, total=57), `/api/events/search?q=AAPL` 46ms (5 results), `/api/sentiment` 114ms cold-after-restart / 90ms warm (12 rows), 2 cache snapshots restored from disk on boot.

**Next actions:** remaining §7.2/§7.3 items (client P1s, P2 polish, backend test suite); see §7.

---

### Session — 2026-10-29 (Backend Test Suite + P2 Polish + Client P1s — Backlog Cleared)

**Context:** User directive: complete all remaining backlog without asking. Executed in one pass: backend test suite, P2 quick wins, and all four client P1s (biometrics, push, theme, i18n) plus the Licenses no-op and Detox install.

**Work done:**

1. **Backend test suite (new)** — jest + ts-jest + supertest installed; `jest.config.js` (ts-jest preset, `src/__tests__/**/*.test.ts`, setup file); `src/__tests__/setup.ts` sets `NODE_ENV=test` + per-file temp `DB_PATH`/`CACHE_DIR` so tests never touch the real DB or cache. Rate limiters are test-safe (`NODE_ENV=test` → limit 100_000; middleware still mounted). **8 suites / 68 tests**: health, http (404 JSON, malformed-JSON 400, rate-limit header, helmet), auth (validation, duplicate-409, login, refresh, full forgot→reset→login cycle, enumeration-safe messages), me (profile/watchlist/alert-prefs), events (pagination/type filter/cap/search/detail/related batch), sentiment (mocked compute, cache hit, SWR stale path), cache (9 tests: TTL/stale/persist-rehydrate/churn/corrupt-file/dedupe), push (8 tests). `npm test` script added.
2. **`backend/src/types/index.ts` trimmed** — was almost entirely unused; now only the types actually imported (`AuthPayload`, `SentimentData` + sub-interfaces).
3. **P2 quick wins** — README link `ASSISTANT_PROJECT_HISTORY.md` → `Agent.md`; deleted `backend/yarn.lock` + `PulseIQ-Client/package-lock.json` (backend=npm, client=yarn, one lockfile each); `seed.ts` self-execution guarded with `require.main === module`; `connection.ts` `queryAll`/`queryOne`/`execute` use `getDb()`; `DB_PATH` + new `CACHE_DIR` are cwd-independent (`projectRoot` + `resolveFromRoot()`); `backend/.env.example` += `FIREBASE_SERVICE_ACCOUNT`.
4. **Server push transport** — `device_tokens` table + index in `schema.ts`; `services/push.ts` (lazy env read, RS256 service-account JWT → OAuth exchange → FCM HTTP v1 send, prunes dead 400/404 tokens, logs + no-ops when unconfigured — never fakes a send); `POST /api/me/device-token` (401 unauth, 400 empty, idempotent upsert, platform normalize) + `DELETE /api/me/device-token/:token`.
5. **Client biometrics (real)** — `react-native-biometrics@3.0.1`; `src/services/biometrics.ts` (`isBiometricAvailable` via `isSensorAvailable`, `promptBiometric` via `simplePrompt`); SettingsScreen checks real availability and only enables the flag after a successful OS prompt; new `src/app/UnlockGate.tsx` wired in `App.tsx` — locks on cold start when enabled, re-locks after ≥3s in background (AppState), auto-prompts, unlocks via button; flag-off bypasses entirely. **Bug found & fixed while writing:** `wasEnabled` must init `false` or hydration-before-mount prevents the cold-start lock.
6. **Client notifications (real)** — `@notifee/react-native@9.1.8`; `notifications.ts` rewritten: `requestNotificationPermission`/`hasNotificationPermission` via Notifee, `showLocalNotification` displays a real tray notification (channel `pulseiq-alerts`), new `maybeNotifyTodayEarnings(events, watchlist, alertPreferences)` fires **≤1 local notification/day** when a watchlist ticker has an earnings event dated today (respects local settings + account `earnings` pref + OS permission); wired into `DashboardScreen` via useEffect after events load.
7. **Theme plumbing (was dead)** — `setThemeOverride` now calls `Appearance.setColorScheme(theme ?? 'unspecified')` (RN 0.84's `ColorSchemeName` has no null — it's `'light' | 'dark' | 'unspecified'`) + persists `STORAGE_KEYS.THEME`; `HydrationProvider` restores the stored theme instead of hardcoding null; SettingsScreen reads the store (`currentTheme`) and `handleThemeChange` writes it (system → `null`); `App.tsx` StatusBar uses `useAppColorScheme()`.
8. **i18n (was unused)** — `en.ts` extended (auth sign-in/sign-up subtitles, full validation + reset-flow keys, `tabs.*`, settings legal/version keys with `{version}`/`{length}` params); wired into LoginScreen, SignupScreen, ForgotPasswordScreen, SettingsScreen, and tab labels (`tabScreens.tsx`); `@i18n/*` alias added to `tsconfig.json` + `babel.config.js`.
9. **Licenses screen (was no-op)** — new `LicensesScreen.tsx` listing App deps (14) + Server deps (7) with license names; registered in `ProfileStack` + `navigation/types.ts`; Settings legal row now `screen: 'Licenses'` instead of `null`.
10. **Detox installed** — `detox@20.51.4` as a devDependency; `.detoxrc.js` + `e2e/auth.test.ts` are now runnable (config kept from Phase 10).
11. **jest.setup.js** — global mocks added for `@notifee/react-native` (AuthorizationStatus/AndroidImportance/permission/settings/channel/display) and `react-native-biometrics` (class mock — v3 exports a class, so `new ReactNativeBiometrics()` must be constructible).

**Files touched:** backend `package.json`/`jest.config.js` (new)/`src/__tests__/` (8 test files + setup.ts)/`src/types/index.ts`/`src/db/{schema,connection,seed}.ts`/`src/config/env.ts`/`src/services/push.ts` (new)/`src/routes/{me,auth,events,sentiment}.ts`/`.env.example`/README/yarn.lock (deleted); client `package.json`/`yarn.lock`/`package-lock.json` (deleted)/`tsconfig.json`/`babel.config.js`/`jest.setup.js`/`__tests__/{notifications.test.ts (new), useGlobalStore.test.ts}`/`src/i18n/en.ts`/`src/services/{biometrics.ts (new), notifications.ts}`/`src/app/{App.tsx, UnlockGate.tsx (new)}`/`src/store/useGlobalStore.ts`/`src/app/HydrationProvider.tsx`/`src/features/profile/screens/{SettingsScreen.tsx, LicensesScreen.tsx (new)}`/`src/features/auth/screens/{LoginScreen, SignupScreen, ForgotPasswordScreen}.tsx`/`src/features/dashboard/screens/DashboardScreen.tsx`/`src/navigation/{tabScreens.tsx, types.ts, stacks/ProfileStack.tsx}`; `Agent.md`.

**Validation (all green):**
- backend `npm run typecheck` ✅; `npm test` ✅ **8 suites, 68/68**
- client `npx tsc --noEmit` ✅; `npx eslint .` ✅ **0 errors, 108 warnings** (baseline 104; +4 are `no-void` on the new fire-and-forget calls); `npx jest --runInBand` ✅ **15 suites, 115/115** (+`notifications.test.ts` 13, +2 theme tests)

**Findings:**
- RN 0.84 `ColorSchemeName` is `'light' | 'dark' | 'unspecified'` — neither `null` nor `undefined` is assignable; `'unspecified'` is the system-reset value.
- `react-native-biometrics` v3 default-exports a **class** (instance methods), not the v2-style singleton object — the jest mock must be constructible.
- FCM HTTP v1 sends only activate with `FIREBASE_SERVICE_ACCOUNT`; without it the endpoint still stores tokens and sends log a no-op — honest degradation, documented in `.env.example`.

**Remaining backlog:** §7.3 accepted-as-is stubs (analytics console-only, sentry/codePush not installed, render.yaml reference-only — Phase 9 removed) and one open user decision (archive the frozen `ihaseebullah/PulseIQ-Client` mirror). Everything else in §7 is resolved.

---

### Session — 2026-11-02 (PLAN ONLY: FinBERT Sentiment Integration — no code written)

**Context:** User wants a real sentiment model in the Sentiment module — analyze the news for each stock and produce the sentiment score. Consulted first (as requested), user approved **FinBERT**. This session produced **only the plan**; execution starts the next session at checklist step 1. A background `pip install torch transformers` started during research was **stopped and its logs deleted** — nothing was installed.

**Verified current state:**
- `backend/src/services/sentiment.ts` is a rule-based composite: keyword lists (35 positive / 40 negative terms) + real 5-day momentum + volume/breadth offsets, clamped to 0–100. Honest (P0 #1), but the keyword tone half is the weak part.
- `computeSentiment` tones **live** `getNews()` headlines only — the pipeline's scored-to-be DB rows (`news_items`) are served by `/api/news` (pipeline-first merge) but unused by sentiment.
- Python pipeline has all the plumbing needed: jobs registry + `config.CADENCE`, atomic outbox, `Store` journal (local sqlite, `news_items` with `item_id` PK), backend `importer.ts` (60s poll, stale-reject >24h, upsert handlers keyed by envelope stem). **Python must never touch `pulseiq.db`** (sql.js whole-file rewrite) — outbox is the only channel.
- Free hosted APIs rejected: Alpha Vantage `NEWS_SENTIMENT` = 25 req/day (news cadence is 15 min — quota dies in an hour); HuggingFace Inference API rate-limited/flaky for batch. **"Free" = run the model locally.** FinBERT is the standard financial-sentiment model (Araci 2019), citable in the FYP writeup, CPU-capable.

**Target architecture:**

```
sync_news (15m) ──→ outbox/news.json ──→ importer ──→ news_items

score_sentiment (15m, NEW job)
  ├─ reads local Store journal: fresh (≤24h) rows WHERE sentiment_score IS NULL
  ├─ FinBERT batch inference (ProsusAI/finbert, local CPU, ~32 texts/batch)
  ├─ marks journal rows scored (idempotent — rescore only new rows)
  └─ publish("news_sentiment", items) ──→ importer handler (NEW)
        └─ UPDATE news_items SET sentiment_{label,score,confidence,model}, scored_at
             WHERE item_id = ?   (unknown id → skipped, never inserts)

/api/sentiment → computeSentiment:
  headlines = merge(pipelineHeadlines(ticker) [have modelScore], live getNews() [keyword], dedupe by URL, pipeline-first)
  tone = Σ(modelScore_i × 2.5 for scored) + (±2.5 per keyword headline), clamp ±30
  composite = clamp(50 + momentum5d × 3.5 + tone + volume + breadth, 0, 100)   ← unchanged formula
```

**Score design:**
- Per headline: `label = argmax(pos/neu/neg)`, `score = p_pos − p_neg ∈ [−1, 1]`, `confidence = max(prob)`. Derive pos/neu/neg indices from `model.config.id2label` (FinBERT label order is an implementation detail — never hardcode indexes).
- Model input text: `title + ". " + summary[:400]`, tokenizer `truncation=True, max_length=256`, `torch.no_grad()`.
- Tone scale matches today's keyword scale (±2.5/headline) so scores stay comparable; confidence-weighted automatically (a 0.9-prob headline moves ~2.25, a 0.55 moves ~1.4).

**Execution checklist (next session, in order):**

1. [x] **Python deps** — pinned `torch==2.15.0` + `transformers==4.57.6` in `python/requirements.txt`, installed in `python/.venv`; verified `torch 2.15.0+cpu` and CUDA unavailable.
2. [x] **`pulseiq_scrape/sentiment_model.py`** — lazy loader (all `torch`/`transformers` imports **inside** functions so tests and `run.py list` never load the model), `score_texts(texts) -> list[{label, score, confidence}] | None`, module-level cache, injectable for tests.
3. [x] **`Store` journal migration** — new columns `sentiment_label TEXT`, `sentiment_score REAL`, `sentiment_confidence REAL`, `sentiment_model TEXT`, `scored_at TEXT` (PRAGMA `table_info` check + `ALTER TABLE` for existing journal DBs; included in CREATE for fresh ones); `unscored_news(since_hours, limit)` + `mark_scored(rows)` helpers.
4. [x] **`jobs/score_sentiment.py`** — `@job("score_sentiment", …)`: read unscored fresh journal rows → `score_texts` → publish outbox → mark rows scored. Model errors and malformed/incomplete batches raise loudly; tests verify the runner-facing failure contract.
5. [x] **`config.CADENCE["score_sentiment"] = 15 * 60`** + side-effect import in `jobs/__init__.py` registry list; `run.py list` shows the 15-minute job.
6. [x] **Backend schema** — `news_items` gains the same 5 columns: added to `CREATE TABLE IF NOT EXISTS` **and** as `LEGACY_COLUMNS` entries (existing `pulseiq.db` files migrate via the established `migrate()` pattern).
7. [x] **Backend importer** — handler keyed `news_sentiment`: validates item id, supported label, score/confidence ranges, and uses `UPDATE` only (`db.getRowsModified()` → imported/skipped counts), then persists. Missing/pruned rows count as skipped.
8. [x] **Backend `services/sentiment.ts`** —
   - `pipelineHeadlines(ticker, limit)`: fresh ≤24h rows via the `(ticker, published_at)` index, mapping `sentiment_score` → `modelScore` (+ `engine: 'finbert'` marker when present);
   - exported pure helpers `mergeHeadlines(pipeline, live, limit)` (URL dedupe, pipeline-first, newest-first — same rule as `/api/news`) and `toneFromHeadlines(headlines)` for unit tests;
   - `scoreCompany`/`toneOffset` consume `ScoredHeadline = NewsItem & { modelScore?, engine? }`; per-headline tone = `modelScore × 2.5` when scored, else existing keyword ±2.5;
   - `toSentimentHeadlines` passes the model label through when scored (FinBERT labels are already positive/neutral/negative) and sets `engine`;
   - `SentimentHeadline` type gains optional `engine?: 'finbert' | 'keyword'` (backend + client `types/index.ts` mirror — client ignores it unless we choose to display it).
9. [x] **`routes/sentiment.ts`** — response `source` is dynamic and honest: `'finbert-news-price-composite'` only when a returned headline carries `engine='finbert'`; otherwise `'live-news-and-price-composite'`.
10. [x] **Client copy** — `AI_PROCESSING_STEPS` step 2 detail changed to "FinBERT model + keyword fallback"; searched the sentiment feature for remaining keyword-only claims. Client `SentimentHeadline` mirrors the optional engine type.
11. [x] **Tests** —
    - Python (`tests/test_sentiment_model.py`, `tests/test_score_sentiment.py`): fixed probability vector → label/score mapping, id2label index order independence, job end-to-end with **injected fake scorer** (no model download), envelope shape, journal unscored/mark roundtrip, model-unavailable raises. Baseline 137 remains green; total is now 145.
    - Backend: unit tests for `toneFromHeadlines` (all-model / all-keyword / mixed / clamp), `mergeHeadlines` dedupe + ordering, pipeline model consumption and null-score fallback, dynamic `source` in a route test (FinBERT headlines → new string; unscored headlines keep the old string). Total 9 suites / 76 tests pass.
12. [x] **Gates** — Python `ruff check .` + `pytest -q`: pass (156 tests); backend `npm run build`, `npm run typecheck`, and `npm test -- --runInBand`: pass (10 suites / 78 tests); client `npx tsc --noEmit`, `npx eslint .`, and full Jest: pass (0 lint errors, 108 warnings; 15 suites / 115 tests).
13. [x] **Live E2E smoke (service pipeline only; not mobile E2E)** — the actual local FinBERT model scored a fresh tagged headline, wrote `outbox/news_sentiment.json`, and the backend importer logged `imported 1, skipped 0`; persisted label, score, confidence, model, and timestamp were verified. The live weekly SEC profile job fetched 12 profiles (1 universe ticker is not SEC-registered; 0 fetch failures); the running local backend imported the envelope, and `/api/events` returned company CIK/SIC/exchange metadata. `run.py list` shows all six jobs. No periodic scheduler cadence was awaited. Device/emulator E2E remains intentionally unrun per user request.
14. [x] **Docs + ship** — Python README and this plan/log/footer updated. **Shipped 2026-11-02** as commit `46e31f3` on `alishankhan126/PulseIQ` `main` (30 files, +1603/−83: Python FinBERT + profile jobs, backend importer/sentiment integration, client copy/type mirror, tests, README, this Agent.md). Re-verified 2026-11-21: `main` == `origin/main`, working tree clean.

**Honesty rules (P0 #1 principle — non-negotiable):**
- Model fails to load → job errors loudly; keyword tone keeps serving; API `source` stays `live-news-and-price-composite` until real model scores exist.
- Never label a headline `engine='finbert'` unless the model actually produced that score.
- Response `source` is derived from the data actually returned, not from intent.

**Out of scope (explicit):** article-body scraping (headline + summary only), per-ticker fine-tuning, on-device/client inference, UI chart redesign, changing the composite formula weights.

---

### Session — 2026-11-02 (FinBERT Sentiment Integration — implementation and validation)

**Context:** Continued the Phase 12 checklist in order, using this file as the source of truth.

**Work completed:**
- Implemented the local, lazy-loaded FinBERT scoring module and registered 15-minute `score_sentiment` pipeline job.
- Added sentiment metadata to both fresh and migrated Python journal tables; the job publishes the outbox before marking rows scored so a failed publication does not silently lose a retry.
- Added backend schema migration and `news_sentiment` importer update-only handling with strict label/score/confidence validation.
- Integrated fresh pipeline headlines into the sentiment composite with model-score tone and keyword fallback. Fixed nullable SQLite scores being coerced to numeric zero; only valid model label + score pairs are marked FinBERT.
- Updated the sentiment route source logic, client headline type and processing copy; documented the job in `python/README.md`.
- Added probability mapping, id2label order, journal migration, injected fake-scoring/job failure, helper, pipeline-consumption and source-selection tests.

**Validation:**
- Python: `ruff check .` clean; `pytest -q` — **145 passed** (one upstream feedparser deprecation warning).
- Backend: typecheck clean; **9 suites / 76 tests passed**.
- Client: typecheck clean; ESLint **0 errors / 108 warnings**; full Jest **15 suites / 115 tests passed**. Fixed teardown diagnostics by tracking and unmounting `react-test-renderer` roots after each test.
- Live E2E: real FinBERT CPU inference produced a positive score/confidence; Python outbox payload imported into the backend DB with `imported 1, skipped 0`. Temporary smoke rows were removed after verification.

**Remaining before final ship (as of this session):** the plan expected six registered jobs, but only five were registered because `sync_profiles` had a configured cadence without a job module. This gap was resolved in the 2026-11-02 follow-up below; commit and push were completed the same day as `46e31f3` (see Phase 12 checklist step 14).

---

### Session — 2026-11-02 (Weekly SEC Company Profile Sync)

**Context:** Resolved the configured-but-unregistered `sync_profiles` cadence so the pipeline has six real scheduled jobs, using the free official SEC EDGAR submissions API.

**Work completed:**
- Added cached SEC company identity parsing (CIK, legal name, SIC, SIC description, and exchange) and a weekly job that publishes `profiles` envelopes. The job reports universe tickers without SEC registrations, continues after per-company failures, and fails loudly if every registered company's profile fetch fails.
- Added conservative SIC-description sector mapping; unknown descriptions do not overwrite the app's existing sector. Company descriptions remain curated and are never included in the SEC update.
- Registered the job and added a backend update-only importer plus additive company metadata migrations. Unknown tickers are skipped; existing company names and reliable metadata are updated; optional API company metadata is returned on event responses.
- Added Python source/job tests and backend importer tests; updated the Python README and corrected the six-job status here.

**Validation:**
- Python: `ruff check .` clean; `pytest -q` — **155 passed** (one existing feedparser deprecation warning).
- Backend: production build and typecheck clean; **10 suites / 78 tests passed**.
- Client: typecheck clean; ESLint **0 errors / 108 warnings**; full Jest **15 suites / 115 tests passed**.
- `git diff --check` passes; Git reports only line-ending normalization warnings for existing LF files on Windows.
- `python run.py list` reports all six jobs, including weekly `sync_profiles`.
- SEC requests use a real contact configured in the ignored local `python/.env`; the value is never recorded here. Live SEC profile sync and backend API import were verified. A guard now refuses the example contact before any SEC request.

**Scope:** Local FYP only. Cloud hosting, store distribution, Sentry, and CodePush remain intentionally out of scope; mobile E2E is explicitly not run.

---

### Session — 2026-11-02 (Local FYP Readiness)

**Context:** Completed local readiness checks while honoring the user's explicit exclusion of device/emulator E2E and confirmation that this remains a local FYP project.

**Work completed:**
- Added an end-to-end Windows local startup guide for backend, optional Python scheduler, Metro, and Android; clarified the free SEC contact requirement and local-only scope.
- Added a fail-fast guard so SEC code refuses the example contact before making network requests; configured the user's contact only in ignored `python/.env`.
- Ran the live weekly SEC profile sync (12 profiles, 1 ticker not registered, 0 fetch failures). The already-running local backend importer consumed the envelope; `/api/events` confirmed the metadata was persisted and served.
- Removed the obsolete Render auto-deploy workflow to match the confirmed local-only scope and ignored Gradle's generated `.kotlin` cache.

**Validation:**
- Python: Ruff clean; **156 tests passed** (one existing feedparser deprecation warning).
- Backend: production build and typecheck clean; **10 suites / 78 tests passed**.
- Client: typecheck clean; ESLint **0 errors / 108 warnings**; **15 suites / 115 tests passed**.
- `git diff --check` passes. `android/gradlew.bat assembleDebug` passed; the debug APK was produced at `android/app/build/outputs/apk/debug/app-debug.apk` (222,151,673 bytes).
- Device/emulator E2E was not run by request. An iOS build was not run because this validation environment is Windows.

**Remaining:** No cloud/store release; device/emulator E2E remains intentionally excluded, and iOS build validation requires macOS. (Update 2026-11-21: the "uncommitted and unpushed as requested" hold was later released — Phase 12 + profile sync shipped as `46e31f3` on 2026-11-02.)

---

### Session — 2026-11-21 (Agent.md Sync: Phase 12 Ship Status)

**Context:** Status review of `Agent.md` against the live git state. Phase 12 checklist step 14 and the Phase 12 header still said "commit/push pending" even though the work had already been shipped.

**Work done:**
- Verified `git remote -v` → single monolith remote `https://github.com/alishankhan126/PulseIQ.git` (not the frozen friend archive `ihaseebullah/PulseIQ-Client`, not `iamalishan/pulse-iq`).
- Verified `main` == `origin/main` at `46e31f3` ("Implement FinBERT sentiment and SEC profile sync", 2026-11-02 23:31 +0500, 30 files +1603/−83); working tree clean; nothing to commit.
- Updated this file: Phase 12 header → ✅ COMPLETE + ship SHA; checklist step 14 → [x] with commit details; 2026-11-02 session "remaining" notes corrected; 2026-11-02 readiness "uncommitted as requested" note annotated; footer last-updated line refreshed.

**Validation:** doc-only change; no code gates required. Git state re-checked before the edit (clean, synced).

**Next actions:** none outstanding for Phase 12. Remaining §7 items are accepted-as-is stubs (analytics/sentry/codePush, reference-only `render.yaml`) and optional polish (lint warning burn-down, incremental i18n, archive the old client mirror).

---

## 7. Remaining Work (Known Gaps & Backlog)

> Audited 2026-10-19 against current source. A "✅ Complete" in §4/§5 means the **UI and client wiring are finished**, not that every path reaches a real backend. This register is the authoritative list of what is stubbed, fake, dead, or missing.
>
> **Module 1 (backend auth + user endpoints) closed on 2026-10-19** — see §6 session log. Resolved items are marked ✅ and moved to §7.5.

**Priority legend**

| Level | Meaning |
|-------|---------|
| **P0** | Broken or misleading during a demo / FYP defense |
| **P1** | Real functionality gap |
| **P2** | Polish, dead code, production hardening |

### 7.1 P0 — fix before the demo

| # | Gap | Where |
|---|-----|-------|
| 1 | ~~The "AI processing" pipeline claimed BERT/NLP~~ ✅ **Resolved 2026-10-19** — backend now computes a real, documented tone-and-price-trend score from live headlines and real closes, and every "BERT / NLP / AI Intelligence" string was rewritten to describe what actually happens. The 6-step overlay is still a client-side animation, but it is now labelled as the steps it really performs. | `backend/src/services/sentiment.ts`, `src/features/sentiment/constants.ts:20-27`, `SentimentScreen.tsx`, `ProcessingHero.tsx`, `OnboardingScreen.tsx` |
| 2 | ~~**Onboarding reappears every launch**~~ ✅ **Resolved (unlogged 2026-10-20 commit; confirmed 2026-10-29)** — `completeOnboarding()` persists `STORAGE_KEYS.ONBOARDING_COMPLETED` via `saveItem`, `HydrationProvider` restores it, covered by `__tests__/useGlobalStore.test.ts` ("completeOnboarding persists ONBOARDING_COMPLETED so it survives relaunch"). | `src/store/useGlobalStore.ts:20-25`, `src/app/HydrationProvider.tsx:20` |
| 3 | ~~**Edit Profile "Save" does nothing**~~ ✅ **Resolved 2026-10-19** — saves name via `PATCH /api/me`, optimistic update with rollback, email made read-only (immutable server-side), "Change Photo" affordance removed. | `EditProfileScreen.tsx`, `useAuthStore.updateProfile` |
| 4 | ~~**Forgot password is simulated**~~ ✅ **Resolved (unlogged 2026-10-20 commit; confirmed 2026-10-29)** — backend has `POST /api/auth/forgot-password` (6-digit code, TTL, `reset_code`/`reset_expires_at` columns, dev-mode `resetCode` in response) + `POST /api/auth/reset-password`; client has the full two-step flow (`requestResetPassword`/`resetPassword`) with an honest "Dev build — no email is sent" code banner. | `backend/src/routes/auth.ts:149-228`, `ForgotPasswordScreen.tsx`, `services/data.ts:56-59` |
| 5 | ~~**Event deep links show "Event not found"**~~ ✅ **Resolved 2026-10-19** — `EventDetailScreen` and `SentimentDetailScreen` now call `eventService.get(id)` / `sentimentService.get(ticker)` when the item is not already in the loaded list, with a skeleton, a real error message and a working Try Again. | `EventDetailScreen.tsx`, `SentimentDetailScreen.tsx` |
| 6 | ~~**Every backend endpoint is unauthenticated**~~ ✅ **Resolved 2026-10-19** — `/api/me/*` is now behind `authMiddleware`. Remaining, and **intentional**: `/api/auth/*` and the market/event/sentiment reads stay public so guests can browse. | `backend/src/app.ts:22` |
| 7 | **Prices, indices, news and sentiment were seed data** ✅ **Resolved 2026-10-19** — `/api/market/indices`, `/api/market/quotes`, `/api/market/history/:ticker`, `/api/news` and `/api/sentiment` all serve live upstream data with caching and stale fallback. **Update (Phase 11, 2026-10-26):** `/api/events` is no longer purely seed — the Python pipeline scrapes real Nasdaq earnings/dividend/IPO calendar rows into it (12 seed + ~9-12 scraped per 6h cycle). Seed rows still remain in the mix; honest UI labelling done 2026-10-29 (EventsScreen subtitle: "Live Nasdaq listings + sample events"). | `backend/src/services/marketData/*`, `backend/src/routes/{market,news,sentiment}.ts`, `python/pulseiq_scrape/jobs/sync_events.py` |

### 7.2 P1 — real functionality gaps

**Backend** (`backend/src/routes/*`)

- ~~No `/api/me`, no watchlist endpoints, no alert-preference endpoints, no user update route~~ ✅ **Resolved 2026-10-19** — see §7.5.
- ~~No input validation beyond field presence~~ ✅ **Resolved 2026-10-19** — signup/login now validate name length, email format and password length; emails are normalized (trim + lowercase) on signup and lookup.
- ~~Read-only market API: no POST/PUT/DELETE for events, companies, sentiment or indices — all data comes from the static seed and is never refreshed.~~ ✅ **Partially resolved 2026-10-19** — indices, quotes, price history, news and sentiment now come from live upstream providers with caching and stale fallback. **Events remain seed data** (no free earnings/IPO calendar source); the API is still read-only, which is appropriate for a market-data consumer.
- ~~No 404 catch-all for unknown paths (Express default HTML), no rate limiting, no `helmet`, no request logging.~~ ✅ **Resolved (unlogged earlier commit; confirmed 2026-10-29)** — `app.ts` has helmet, a compact request logger (health checks skipped), a global 600/min rate limiter and a strict 20/min auth limiter, and a JSON 404 catch-all after all routes.
- ~~`errorHandler` is effectively unreachable (every route self-catches); malformed JSON from `express.json()` yields 500 instead of 400.~~ ✅ **Resolved (unlogged earlier commit; confirmed 2026-10-29)** — `errorHandler.ts` handles `SyntaxError` from `express.json()` with a 400 before the generic 500 branch; smoke-tested live (malformed body → 400).
- ~~Performance: `GET /events` loads the full filtered set then slices; `parseEventRow` and `/search` do a company query per row (N+1); related-event hydration queries per id; `/search` builds a `searchTerm` parameter it never uses.~~ ✅ **Resolved 2026-10-29** — batched `WHERE id IN (…)` company map, SQL `COUNT(*)` + `LIMIT/OFFSET`, `/search` filters in SQL with `LIKE`, related events hydrated in one query. See §6 session log.
- ~~**Market-data cache is in-memory only** — a process restart during a provider outage leaves no stale snapshot to fall back on.~~ ✅ **Resolved 2026-10-29** — `sentiment:*`/`indices:*` snapshots persist to `data/cache/` (atomic write) and rehydrate on boot via `loadSnapshots()`; quotes/history/news stay memory-only by design.
- ~~**Cold `/api/sentiment` costs ~18s**~~ ✅ **Resolved 2026-10-29** — serve-stale-while-revalidate in `loadSentiment` + background warm-up of sentiment + indices at `app.start()`; first request after restart now ~100ms when a snapshot exists. The underlying compute is unchanged (still ~12 upstream calls) but no longer sits on the request path.
- ~~**No automated test suite**~~ ✅ **Resolved 2026-10-29** — jest + ts-jest + supertest: 8 suites / 68 tests covering health, http hardening, auth (incl. full forgot→reset→login cycle), `/api/me`, events, sentiment (SWR + cache), cache persistence, and push. Run with `npm test`; `setup.ts` isolates DB/cache per file and rate limiters are test-safe.
- `POST /auth/refresh` is public by necessity (it must accept an *expired* token to renew it). Anyone holding a token can refresh until it expires — acceptable for a dev API, worth revisiting with refresh-token rotation for production.

**Client** (`PulseIQ-Client/src`)

- ~~Watchlist and alert preferences are device-local~~ ✅ **Resolved 2026-10-19** — both now sync to `/api/me/watchlist` and `/api/me/alert-preferences` with optimistic updates and rollback.
- ~~Profile menu stubs + hard-coded `0` stat tiles~~ ✅ **Resolved 2026-10-19** — `Saved Events` / `Help & Support` no-op rows removed; Watchlist / Viewed / Alerts tiles now show real counts.
- ~~`recentViews.ts` is write-only~~ ✅ **Resolved 2026-10-19** — Profile "Viewed" tile consumes `getRecentEventIds()`.
- ~~`AlertPreferencesScreen` promises push delivery it cannot provide~~ ✅ **Resolved 2026-10-19** — footer copy rewritten to say preferences are saved to the account and that push delivery is not in this build.
- ~~**Biometrics is a flag only** — availability is faked from `Platform.OS`, enabling it stores a boolean; no library, no prompt, no unlock gate.~~ ✅ **Resolved 2026-10-29** — `react-native-biometrics` drives real `isSensorAvailable`/`simplePrompt`; enabling requires a successful OS prompt; `UnlockGate` locks on cold start and after ≥3s backgrounded when the flag is on.
- ~~**Push notifications deliver nothing** — only the Android permission request exists; no FCM/APNs, no registration, no server-side send.~~ ✅ **Resolved 2026-10-29** — real Notifee permission APIs + real tray display, a daily earnings-notify trigger on the Dashboard, server `device_tokens` storage with `POST/DELETE /api/me/device-token`, and an FCM HTTP v1 sender that activates with `FIREBASE_SERVICE_ACCOUNT` (no-ops honestly otherwise).
- ~~`SentimentDetailScreen` resolves the ticker from the in-memory list instead of calling the existing `GET /sentiment/:ticker`.~~ ✅ **Resolved 2026-10-19** — falls back to `sentimentService.get(ticker)` when the ticker is not in the list, so deep links work.
- ~~Theme override plumbing is dead — `STORAGE_KEYS.THEME` is never written, `setThemeOverride` is never called.~~ ✅ **Resolved 2026-10-29** — `setThemeOverride` applies `Appearance.setColorScheme('light'|'dark'|'unspecified')` + persists; `HydrationProvider` restores it on boot; SettingsScreen theme picker wired to the store; StatusBar uses `useAppColorScheme()`.
- ~~`i18n` (`t()` / `setLocale()`) is implemented but never imported by a screen — all copy is hard-coded English.~~ ✅ **Resolved 2026-10-29** — `t()` wired into Login/Signup/ForgotPassword/Settings/tab labels; `en.ts` extended with the needed auth/settings/tabs keys; `@i18n/*` alias added to tsconfig + babel. (Remaining screens can be migrated incrementally — the plumbing is proven.)
- ~~`Open Source Licenses` in Settings is a no-op.~~ ✅ **Resolved 2026-10-29** — `LicensesScreen` lists App + Server dependencies with license names; the Settings row navigates to it.

### 7.3 P2 — production readiness, dead code, tooling

**Configuration**

- ~~`src/config/env.ts` hard-codes a LAN IP and routes **all three** environments (development/staging/production) to it — there is no real production URL.~~ ✅ **Resolved 2026-10-29** — `env.ts` no longer contains any machine-specific IP. Resolution order: `.env` `API_BASE_URL` (set by `yarn set-backend-host`) → platform default (Android emulator `10.0.2.2`, iOS/desktop `localhost`). Staging/production builds without an explicit `API_BASE_URL` log a loud `console.error` and fall back to the platform default instead of silently shipping a dead LAN IP. `API_KEY` is defined but never consumed (harmless placeholder).
- `backend/render.yaml` points `DB_PATH` at `/tmp/pulseiq.db` (ephemeral on Render free tier — all data wiped on redeploy and re-seeded) and still has the placeholder repo URL. Keep it reference-only per the 2026-10-15 local-only decision.
- ~~`Agent.md` §9 and the 2026-10-15 session note still describe a `DEV_BACKEND_HOST` / `10.0.2.2` / `localhost` scheme that no longer exists in `env.ts` — **stale documentation**.~~ ✅ **Resolved 2026-10-26** — §9 rewritten around `yarn set-backend-host` (see §6 session entry); the older session notes (§6, 2026-10-15) remain as historical record.

**Stubs that silently no-op**

- `services/analytics.ts` — `console` output guarded by `__DEV__`; records nothing in release builds, yet is called on every API request and error. **Accepted as-is 2026-10-29** (Phase 9 removed — no store build to instrument).
- `services/sentry.ts` — `@sentry/react-native` is not installed and the DSN is empty; `captureError` / `captureMessage` are exported but never called. **Accepted as-is 2026-10-29** (Phase 9 removed).
- `services/codePush.ts` — `react-native-code-push` is not installed and `initCodePush()` is never imported anywhere. **Accepted as-is 2026-10-29** (Phase 9 removed).
- ~~`services/notifications.ts` — `showLocalNotification` is just `Alert.alert` and is never called.~~ ✅ **Resolved 2026-10-29** — real Notifee tray notifications + a daily earnings trigger wired into the Dashboard; see §6.

**Dead files**

- ~~`src/features/events/data/mockEvents.ts`, `src/features/sentiment/data/mockSentiment.ts`, `src/components/AndroidEdgeToEdge/AndroidEdgeToEdge.tsx`, `src/services/dummy.txt`~~ ✅ **Deleted 2026-10-29** — all four verified unreferenced (grep: no imports; test-file matches were local variable names) and removed, plus their now-empty directories.
- ~~Backend: `src/types/index.ts` is almost entirely unused (only `AuthPayload` is imported).~~ ✅ **Resolved 2026-10-29** — trimmed to the types actually imported (`AuthPayload`, `SentimentData` + sub-interfaces); typecheck re-verified.

**Tooling**

- ~~Detox is fully configured (`.detoxrc.js`, `e2e/auth.test.ts`) but the `detox` package is **not** in `package.json`, so E2E cannot run.~~ ✅ **Resolved 2026-10-29** — `detox@20.51.4` installed as a devDependency; config is now runnable (not executed — no emulator in the gate loop).
- ~~README links to `ASSISTANT_PROJECT_HISTORY.md`, which was renamed to `Agent.md` — broken link.~~ ✅ **Resolved 2026-10-29** — README points at `Agent.md`.
- ~~Two lockfiles in both `backend/` and `PulseIQ-Client/` (`package-lock.json` **and** `yarn.lock`) — ambiguous package manager.~~ ✅ **Resolved 2026-10-29** — deleted `backend/yarn.lock` (backend=npm) and `PulseIQ-Client/package-lock.json` (client=yarn); one lockfile per package.
- ~~`backend/src/db/seed.ts` self-executes on import *and* is awaited by `autoSeedIfEmpty()`, so seeding runs twice (only the users-count guard prevents duplicate rows).~~ ✅ **Resolved 2026-10-29** — self-execution guarded with `require.main === module`.
- ~~`queryAll` / `queryOne` / `execute` dereference the module-level `db` directly instead of `getDb()`, so an uninitialized call throws an obscure TypeError.~~ ✅ **Resolved 2026-10-29** — all three go through `getDb()`.
- ~~`DB_PATH` defaults to `./data/pulseiq.db`, which is cwd-relative and breaks if the server is started from another directory.~~ ✅ **Resolved 2026-10-29** — `DB_PATH` and `CACHE_DIR` resolve from the project root (`resolveFromRoot()`), so the server starts correctly from any cwd.

### 7.4 Recommended order for the next session

1. ~~**Backend auth + user endpoints**~~ ✅ **Done 2026-10-19** (Module 1) — see §7.5.
2. ~~**Detail screens fetch by id**~~ ✅ **Done 2026-10-19** (Module 2) — both detail screens now call their `get` endpoint when the item is not in the loaded list. Fixes deep links (P0 #5).
3. ~~**Persist onboarding**~~ ✅ **Done (unlogged 2026-10-20 commit; confirmed 2026-10-29)** — `completeOnboarding()` persists `STORAGE_KEYS.ONBOARDING_COMPLETED`; test covers the round-trip. P0 #2.
4. ~~**Honest or real AI**~~ ✅ **Done 2026-10-19** (Module 2) — the stronger option was taken: the backend computes a real, documented score from live headlines and real closes, and every BERT/NLP/AI claim in the client was rewritten to describe what actually happens (P0 #1).
5. ~~**Production-aware env**~~ ✅ **Done 2026-10-29** — `env.ts`: `.env` override → platform default (`10.0.2.2` Android / `localhost` iOS), staging/production warn loudly when `API_BASE_URL` is unset; no machine IP in code. (Forgot password P0 #4 also turned out already fixed — see §7.1.)
6. ~~**Delete the dead code**~~ ✅ **Done 2026-10-29** — `mockEvents.ts`, `mockSentiment.ts`, `AndroidEdgeToEdge.tsx`, `dummy.txt` deleted. Detox config (`.detoxrc.js`, `e2e/`) **kept** — it is harmless and referenced by the Phase 10 checklist; the `detox` package was installed later the same day (see §7.3).
7. ~~**Label the Events tab as a sample calendar**~~ ✅ **Done 2026-10-29** — `EventsScreen` subtitle now reads "N tracked events · Live Nasdaq listings + sample events", matching the reality that `/api/events` serves Phase-11-scraped Nasdaq calendar rows mixed with the original seed data. Same honesty reasoning as the Module 2 sentiment work.

### 7.5 Resolved — Module 1 (2026-10-19, backend auth + user endpoints)

**Backend — new files**

- `backend/src/db/users.ts` — single source of truth for the user row: `DEFAULT_ALERT_PREFERENCES`, `findUserByEmail`, `findUserById`, `updateUserColumns`, `readWatchlist`, `readAlertPreferences`, `toUserResponse`, `normalizeEmail`. Removes the alert-preferences JSON that was duplicated 5× across `routes/auth.ts` / `db/schema.ts`.
- `backend/src/routes/me.ts` — authenticated user API behind `authMiddleware`:
  | Method | Path | Behaviour |
  |--------|------|-----------|
  | `GET` | `/api/me` | Current profile |
  | `PATCH` | `/api/me` | Update `name` (min 2 chars, trimmed) and/or `avatar`; email is immutable |
  | `GET` | `/api/me/watchlist` | List tickers |
  | `POST` | `/api/me/watchlist` | Add ticker (uppercased, idempotent → 200 if present, 201 if added) |
  | `DELETE` | `/api/me/watchlist/:ticker` | Remove ticker |
  | `GET` | `/api/me/alert-preferences` | Current preferences |
  | `PATCH` | `/api/me/alert-preferences` | Merge partial; rejects unknown keys and non-boolean values |

**Backend — changed**

- `backend/src/app.ts` — mounted `app.use('/api/me', authMiddleware, meRoutes)`; `authMiddleware` is no longer dead code.
- `backend/src/routes/auth.ts` — rewritten on top of `db/users.ts`. Added server-side validation (name ≥ 2 chars, email regex, password ≥ 8 chars → 400), email normalization on signup **and** login lookup, and a shared `signToken` helper.

**Client — changed**

- `src/services/data.ts` — added `userService` (`getProfile`, `updateProfile`, `getWatchlist`, `addToWatchlist`, `removeFromWatchlist`, `getAlertPreferences`, `updateAlertPreferences`) plus `UserResponse` / `WatchlistResponse` / `AlertPreferencesResponse` types.
- `src/features/auth/store/useAuthStore.ts` — `addToWatchlist`, `removeFromWatchlist` and `updateAlertPreferences` now sync to the server with an optimistic update and a rollback that rethrows on failure; new `updateProfile` action.
- `EventDetailScreen` / `AlertPreferencesScreen` — catch sync failures and surface an `Alert`; the switch reverts automatically via the store rollback.
- `EditProfileScreen` — real save with loading state, navigates back on success; email field is read-only with a hint; the inert "Change Photo" label was removed.
- `ProfileScreen` — stat tiles now read real values (watchlist length, recently-viewed count, enabled alert count); the `Saved Events` / `Help & Support` no-op menu rows were removed.
- `AlertPreferencesScreen` footer copy no longer promises push delivery.
- `src/config/env.ts` — removed the unused `Platform` import (was the project's only ESLint error).

**Quality gates (all green)**

| Gate | Before | After |
|------|--------|-------|
| backend `npm run typecheck` | ✅ | ✅ |
| client `npx tsc --noEmit` | ✅ | ✅ |
| client `npx eslint .` | ❌ 1 error, 81 warnings | ✅ **0 errors**, 81 warnings |
| client `npx jest --runInBand` | ✅ 80/80 (12 suites) | ✅ **87/87** (12 suites, +7 new store tests) |
| live API smoke | signup/login only | **23/23 endpoint assertions** + full-stack re-check (signup 201, login 200, `/me` 200, events/sentiment/market/health 200) |

### 7.6 Resolved — Module 2 (2026-10-19, live market data, live news, honest sentiment)

**Backend — new files**

- `backend/src/services/marketData/` — provider layer with caching, dedupe and stale fallback:

| File | Responsibility |
|------|----------------|
| `types.ts` | `Quote`, `HistoryPoint`, `NewsItem`, `RangeKey`, `MarketDataProvider` |
| `cache.ts` | TTL cache (quotes/indices 30s, history 5m, news 10m, sentiment 10m), `cacheGetStale`, `dedupe` |
| `providers/yahoo.ts` | Keyless quotes (spark), history (chart), news (Google News RSS); retries transient failures |
| `providers/finnhub.ts` | Used only when `FINNHUB_API_KEY` is set |
| `index.ts` | Public API — every call runs `primary → stale cache → Yahoo fallback` |

- `backend/src/services/sentiment.ts` — real composite score from live headlines + real 5-day closes. Documented formula in-file; never claims BERT/ML.

**Backend — routes**

| Method | Path | Behaviour |
|--------|------|-----------|
| `GET` | `/api/market/indices` | Real index values; falls back to the seeded table only if the provider is unreachable |
| `GET` | `/api/market/quotes?symbols=A,B,C` | Batch quotes, max 50; unknown symbols are omitted rather than failing the batch |
| `GET` | `/api/market/history/:ticker?range=1d\|5d\|1mo\|3mo` | Real OHLCV series; unknown ticker → 404, unknown range → `5d` |
| `GET` | `/api/news?ticker=&limit=` | Real headlines, per-ticker or market-wide |
| `GET` | `/api/sentiment` | Computed live from the `companies` universe; serves the last good snapshot if a refresh fails |
| `GET` | `/api/sentiment/:ticker` | Single-ticker sentiment; unknown ticker → 404 |

**Client — changed**

- `src/features/sentiment/constants.ts` — `AI_PROCESSING_STEPS` rewritten to describe the real pipeline; `getLevelFromScore` threshold fixed from `>= 25` to `>= 20` to match the backend (it was rendering "Neutral" for scores the API called "Bearish" in five places).
- `SentimentScreen.tsx`, `ProcessingHero.tsx`, `OnboardingScreen.tsx` — all BERT/NLP/AI claims replaced with accurate wording.
- `EventDetailScreen.tsx`, `SentimentDetailScreen.tsx` — fetch by id/ticker when not in the loaded list, with skeleton, error message and working Try Again.

**Resilience fixes**

- Yahoo answers unknown symbols with HTTP 404; the provider now treats that as "not found" instead of an outage — unknown ticker → 404, unknown symbol in a batch → omitted.
- `computeSentiment` no longer swallows quote failures; an empty result is treated as a failure and the route serves its last good snapshot instead of caching a blank list for 10 minutes.
- Yahoo provider retries connect timeouts, resets and 429/5xx with backoff.

**Quality gates (all green)**

| Gate | Before | After |
|------|--------|-------|
| backend `npm run typecheck` | ✅ | ✅ |
| client `npx tsc --noEmit` | ✅ | ✅ |
| client `npx eslint .` | ✅ 0 errors, 81 warnings | ✅ **0 errors**, 81 warnings |
| client `npx jest --runInBand` | ✅ 87/87 (12 suites) | ✅ **88/88** (12 suites, +1 detail-fetch test) |
| live API smoke | 23 assertions | **30 assertions**, incl. live S&P ≈ 7701, AAPL ≈ 343, real NVDA headlines and a 12-ticker sentiment ranking |

---

## 8. Quality Gates (Run Before Marking Any Step Complete)

| Command | Purpose |
|---------|---------|
| `yarn tsc --noEmit` | Client TypeScript type-check |
| `cd ../backend && npm run typecheck` | Backend TypeScript type-check |
| `yarn lint` | ESLint across project — must be **0 errors** |
| `yarn test --runInBand` | Full Jest test suite (client) |
| `cd ../backend && npm test` | Backend Jest suite (8 suites, 68 tests) |
| `npx react-native run-ios` | iOS build verification |
| `npx react-native run-android` | Android build verification |

> Backend changes now have an automated suite (`npm test`) — run it plus typecheck; if a change falls outside the covered paths, also smoke-test against the running server (e.g. `curl` or a throwaway `fetch` script) before the step is marked complete. See §7.5 for the pattern used on 2026-10-19.

---

## 9. Scripts Reference

```bash
yarn android        # Run on Android emulator/device
yarn ios            # Run on iOS simulator
yarn start          # Start Metro bundler
yarn test           # Run Jest tests
yarn lint           # Run ESLint
yarn set-backend-host   # Rewrite .env API_BASE_URL with the PC's current LAN IP (after a DHCP change); then press r in Metro
```

### Backend (local-only, no cloud hosting)

```bash
cd backend
npm install         # First-time setup
npm run dev         # Start API on http://localhost:3001/api (tsx watch)
npm run seed        # Re-seed SQLite DB (backend/data/pulseiq.db)
npm run typecheck   # Backend TypeScript check
npm test            # Backend Jest suite (isolated temp DB/cache per file)
```

> **Physical device testing:** the backend URL lives in `PulseIQ-Client/.env` as `API_BASE_URL` (it overrides the `LOCAL_API` fallback in `src/config/env.ts`). After a DHCP IP change run **`yarn set-backend-host`** (`scripts/set-backend-host.js`) — it detects the PC's current LAN IP and rewrites `.env`; then restart Metro (or press `r`). Emulator/on-machine: `yarn set-backend-host -- --host 10.0.2.2` (Android) or `--host localhost` (iOS sim). Backend CORS is `*`, so no backend change is needed.

---

## 10. Troubleshooting Playbooks

> **User instruction (2026-10-26): when this issue is reported, follow the exact steps below — do not improvise, do not re-investigate from scratch.**

### 10.1 Red banners: "Unable to refresh market indices/sentiment/events. Showing cached data."

**What the user sees:** red error banners at the top of the Dashboard while cached lists still render.

**Root cause (confirmed 2026-10-26):** the PC's DHCP LAN IP changed. The app's backend URL lives in `PulseIQ-Client/.env` as `API_BASE_URL` (overrides the `LOCAL_API` fallback in `src/config/env.ts`), and `.env` values are **baked into the Metro bundle at transform time** — so both a wrong IP *and* a stale bundle reproduce this.

**Exact steps:**

1. **Confirm the backend is alive**
   ```powershell
   Invoke-WebRequest http://localhost:3001/api/health -UseBasicParsing -TimeoutSec 5
   ```
   If down: `cd C:\Users\AliShan\Desktop\fyp\backend; npm run dev` (auto-seeds), re-check.

2. **Get the PC's current LAN IP**
   ```powershell
   ipconfig | Select-String "IPv4"
   ```
   (2026-10-26 example: changed `192.168.0.102` → `192.168.0.110`.)

3. **Check what the app is pointing at**
   ```powershell
   Select-String -Path .env -Pattern "API_BASE_URL"
   ```
   Test it: `Invoke-WebRequest http://<that-ip>:3001/api/health` — a connect timeout on the current PC IP = this playbook applies.

4. **Rewrite `.env`** (from `PulseIQ-Client/`):
   ```powershell
   yarn set-backend-host
   ```
   (`scripts/set-backend-host.js` auto-detects the LAN IP; prints old → new.)

5. **Restart Metro with a clean cache** — required, because `.env` is inlined into the bundle:
   - Find the process on port 8081: `Get-NetTCPConnection -LocalPort 8081 -State Listen` → `Stop-Process -Id <pid> -Force`
   - Start in a new window: `yarn start --reset-cache`
   - Wait until `Invoke-WebRequest http://localhost:8081/status` returns `packager-status:running`
   - Prove the new IP is baked in:
     ```powershell
     (Invoke-WebRequest "http://localhost:8081/index.bundle?platform=android&dev=true&minify=false" -TimeoutSec 120).Content -match '192\.168\.0\.\d+'
     ```
     Must match the **new** IP; if it matches the old one, the cache was not reset.

6. **Reload the app on the phone**
   - adb is at `%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe` (not on PATH); device must be attached (`adb devices`).
   - Wake the screen: `adb shell input keyevent KEYCODE_WAKEUP`. **If the lock screen is showing, ask the user to unlock — never attempt their PIN.**
   - Check state via screenshot — **do not use `adb exec-out screencap > file` (PowerShell corrupts PNG)**; use:
     ```powershell
     adb shell screencap -p /sdcard/s.png; adb pull /sdcard/s.png <path>; adb shell rm /sdcard/s.png
     ```
   - Cold-restart the app (guarantees the fresh bundle):
     ```powershell
     adb shell am force-stop com.pulseiq
     adb shell monkey -p com.pulseiq -c android.intent.category.LAUNCHER 1
     ```
   - (App package = `com.pulseiq`. Screen resolution 1080x2436.)

7. **Verify**
   - Screenshot the Dashboard: **no red banners**.
   - Pull-to-refresh (swipe down): still no banners; index values differ from pre-fix values = live data, not cache.
   - One-time deep check: bundle grep (step 5) shows the new IP.

**Why not just edit the IP by hand?** Hand-editing both `.env` and `env.ts` is what drift caused in the first place (code fixed, `.env` missed). `yarn set-backend-host` is the single source of truth for the IP.

**Resolution log 2026-10-26:** all 7 steps executed — backend healthy, `.env` `.102` → `.110`, Metro restarted with `--reset-cache`, bundle verified containing `.110`, app cold-restarted on the phone, Dashboard + pull-to-refresh clean with live DJI/NASDAQ/sentiment values.

---

*Document generated on 2026-07-17. Last updated 2026-11-21 — Phase 12 FinBERT + weekly SEC profile sync confirmed shipped as `46e31f3` on `alishankhan126/PulseIQ` `main` (was still marked "pending" in this file; git state re-verified clean and synced). Prior 2026-11-02 readiness: Python/backend/client automated tests pass; backend production build and Android debug APK build pass. Cloud deployment, store release, Sentry, and CodePush are intentionally outside the confirmed local-only scope. Device/emulator E2E is intentionally not run per user request; iOS build validation requires macOS. See the latest §6 entry for exact gates and remaining prerequisites.*
