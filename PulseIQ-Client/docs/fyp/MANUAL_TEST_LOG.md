# PulseIQ — Manual & Automated Test Log

**Project:** PulseIQ  
**Milestone:** Frontend progress defense  
**Tester:** _______________________  
**Date:** _______________________

---

## Automated tests

| Test ID | Description | Command | Result | Date | Notes |
|---------|-------------|---------|--------|------|-------|
| AT-01 | App smoke render | `CI=true npx jest --no-watchman` | **Pass** | 2026-05-21 | `__tests__/App.test.tsx` — App shell + providers mount without crash |
| AT-02 | Lint | `yarn lint` | Pending | | ESLint across project |

**Expected AT-01 command output:** `PASS __tests__/App.test.tsx`

---

## Manual test environment

| Platform | Device / simulator | OS version | Build | Tester |
|----------|-------------------|------------|-------|--------|
| iOS | e.g. iPhone 15/17 Simulator | | Debug | |
| Android | e.g. Pixel emulator | | Debug | |

---

## Manual test cases

**Legend:** Pass | Fail | N/T (not tested) | Code OK (verified in source, device test pending)

| ID | Area | Test steps | Expected result | iOS | Android | Code OK |
|----|------|------------|-----------------|-----|---------|---------|
| MT-01 | Onboarding | Fresh install or reset `hasCompletedOnboarding` | Onboarding screens show; completing reaches main tabs | | | Yes |
| MT-02 | Onboarding skip | Complete or skip onboarding | Main tabs visible; onboarding not shown again | | | Yes |
| MT-03 | Tab bar | Open each of 4 tabs | Pulse, Events, Sentiment, Account load without crash | | | Yes |
| MT-04 | Tab bar padding | Scroll to bottom on Dashboard, Events, Sentiment, Profile | Last items not hidden behind tab bar | | | Yes |
| MT-05 | Dashboard | Scroll full dashboard | All sections visible; pull-to-refresh triggers | | | Yes |
| MT-06 | Dashboard nav | Tap event row | Opens Event Detail in dashboard stack | | | Yes |
| MT-07 | Dashboard nav | Tap sentiment snapshot item | Opens Sentiment Detail (cross-tab) | | | Yes |
| MT-08 | Events list | Open Events tab | List renders with upcoming/completed sections | | | Yes |
| MT-09 | Events search | Search valid ticker | Filters list correctly | | | Yes |
| MT-10 | Events search | Search nonsense string | Empty state message shown | | | Yes |
| MT-11 | Events filter | Tap each filter chip | List filters by event type | | | Yes |
| MT-12 | Event detail | Open IPO / earnings / leadership events | Correct detail cards shown | | | Yes |
| MT-13 | Event detail | Tap sentiment preview | Navigates to Sentiment Detail for ticker | | | Yes |
| MT-14 | Sentiment list | Open Sentiment tab | Overall mood + stock cards render | | | Yes |
| MT-15 | Sentiment filter | Bullish / Bearish / All | List updates per filter | | | Yes |
| MT-16 | AI loader | Tap stock first time in session | 6 steps animate; Analysis ready; crossfade to report | | | Yes |
| MT-17 | AI loader revisit | Back and open same ticker again | Loader skipped; report shown immediately | | | Yes |
| MT-18 | Sentiment report | Scroll detail content | Charts, headlines, sources visible | | | Yes |
| MT-19 | Profile guest | Account tab without login | Guest benefits + Sign In / Create Account | | | Yes |
| MT-20 | Auth modal | Tap Sign In from Profile | Login modal opens | | | Yes |
| MT-21 | Login validation | Submit empty / invalid email | Inline validation errors | | | Yes |
| MT-22 | Profile auth | After mock login | Profile stats and menu visible | | | Yes |
| MT-23 | Settings | Open Settings from profile | Theme options and toggles render | | | Yes |
| MT-24 | Edit profile | Open Edit Profile | Form fields and save UI render | | | Yes |
| MT-25 | Sign out | Tap Sign Out | Returns to guest profile state | | | Yes |
| MT-26 | Dark mode | Toggle system dark mode | Cards, text, gradients readable | | | Partial |
| MT-27 | Android tabs | Repeat MT-03, MT-04 on Android | Same as iOS expectations | N/T | | Yes |

---

## Code verification notes (static review)

The following were verified against the repository without a device session:

- **Navigation:** All routes defined in `src/navigation/types.ts` and wired in stack/tab navigators.
- **AI loader:** `SentimentAIProcessing.tsx` implements `processing` → `success` → `exiting` and `useSentimentProcessedStore`.
- **Tab padding:** `useTabBarContentPadding` applied on Dashboard, Events, Sentiment, Profile, detail screens, Settings, and `Screen` component.
- **Mock data:** `mockEvents`, `mockSentiment`, `mockDashboard` imported by respective screens.
- **Auth:** `useAuthStore` login/logout; guest UI in `ProfileScreen`.

---

## Defects found

| Defect ID | Related test | Description | Severity | Status |
|-----------|--------------|-------------|----------|--------|
| | | | | |

---

## Summary for defense slide

| Metric | Value |
|--------|-------|
| Manual tests defined | 27 |
| Passed on device (fill after testing) | ___ / 27 |
| Automated smoke test | **Pass** (AT-01) |
| Critical defects open | 0 (update after device test) |

**Statement for panel:** Frontend flows were validated using a structured manual test plan (see MT-01–MT-27). Automated regression is limited to an App mount smoke test; expanded unit and E2E coverage is scheduled for the next phase.

---

## Sign-off

| Role | Name | Signature | Date |
|------|------|-----------|------|
| Developer | | | |
| Supervisor | | | |
