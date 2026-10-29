# PulseIQ — Next Phase (Post-Defense Roadmap)

Use this document for your final slide(s): **Future Work** or **Phase 2 Plan**.

---

## Slide title suggestions

- **Next Steps & Project Timeline**
- **Phase 2: Backend Integration & Quality Assurance**
- **From Prototype UI to Production-Ready App**

---

## Bullet points (copy to slides)

### Backend & data

- Integrate REST API using existing `ApiClient` (`src/services/api.ts`)
- Replace mock modules with live endpoints for events, sentiment, and dashboard feed
- Connect authentication to real login/register/forgot-password APIs
- Add token persistence (secure storage) and session refresh
- Environment-based config (`dev` / `staging` / `prod`) via `src/config/env.ts`

### NLP / sentiment (domain)

- Wire sentiment scores and headlines to backend NLP pipeline
- Replace simulated AI loader delay with real analysis job status (polling or WebSocket)
- Cache sentiment reports per ticker with TTL

### Mobile quality

- Unit tests: Zustand stores, validators (`src/utils/validators.ts`), formatters
- Component tests: React Native Testing Library for `Button`, `Card`, key charts
- E2E tests: Detox or Maestro for critical paths (login, event detail, sentiment flow)
- Expand smoke test suite beyond `App.test.tsx`

### UX & platform

- Push notifications for earnings / watchlist alerts
- Offline read cache for recently viewed events and sentiment
- Deep linking into Event Detail and Sentiment Detail
- Accessibility audit (screen reader labels, contrast)

### DevOps & release

- CI pipeline: lint, test, build on PR
- TestFlight / Play Console internal testing tracks
- Crash reporting (e.g. Sentry) and analytics

---

## Suggested timeline (Gantt-style for template)

| Phase | Duration (example) | Deliverables |
|-------|-------------------|--------------|
| Phase 2a — API integration | Weeks 1–4 | Auth API, events list/detail, dashboard feed |
| Phase 2b — Sentiment service | Weeks 5–7 | Live NLP scores, loader tied to API job |
| Phase 2c — Testing & polish | Weeks 8–10 | Unit/E2E tests, bug fixes, performance |
| Phase 3 — Release prep | Weeks 11–12 | Store assets, privacy policy, beta release |

*Adjust weeks to match your academic calendar.*

---

## Risk mitigation (optional slide)

| Risk | Mitigation |
|------|------------|
| API delays | Keep mock fallback layer behind feature flag |
| Sentiment latency | Show progressive loader states; cache last result |
| Test debt | Prioritize E2E for 3 critical user journeys first |

---

## Progress projection after Phase 2

| Milestone | Target |
|-----------|--------|
| UI / UX | 95%+ (polish + a11y) |
| Backend integration | 80%+ |
| Automated testing | 60%+ (stores + 3 E2E flows) |
| Deployment | Beta on TestFlight / Internal testing |

---

## One-liner for closing slide

> Phase 1 delivered a complete React Native frontend for PulseIQ; Phase 2 focuses on API integration, real sentiment analysis, automated testing, and beta release preparation.
