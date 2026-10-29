# Changelog

All notable changes to PulseIQ will be documented in this file.

## [1.0.0] - 2026-10-15

First beta release.

### Added
- Onboarding carousel with first-launch gating
- Auth: login, signup, forgot password, JWT token refresh, auto-logout on expiry, biometric unlock option
- Dashboard: market pulse stats, indices carousel, watchlist with 7-day performance chart, sentiment snapshot, trending headlines, pull-to-refresh
- Events: searchable list with type filter chips (IPOs, earnings, leadership, dividends, mergers), detailed event views with type-specific cards, related events
- Sentiment: per-ticker reports with score gauge, AI processing animation, headline and source breakdown, Bullish/Bearish filters
- Profile: guest vs authenticated views, settings (theme, notifications, legal), edit profile, alert preferences per event type
- Watchlist add/remove from event detail, auth-gated via AuthGate
- Offline support: AsyncStorage cache fallback, offline banner, skeleton loading states, empty states
- Deep linking (`pulseiq://`), share sheets, recent views cache
- i18n scaffolding (English), haptic feedback, dynamic text sizing, WCAG AA contrast, tablet layout
- Local Express + SQLite backend (`backend/`) with seeded data — runs on dev machine, no cloud hosting

### Developer
- TypeScript strict, NativeWind v4, Zustand 5
- 80 Jest tests (12 suites), ESLint + Prettier, Detox E2E config
- GitHub Actions CI, Fastlane beta lanes (TestFlight / Play Console internal track)
