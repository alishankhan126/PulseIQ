# PulseIQ — UML & Architecture Diagrams

Use these Mermaid diagrams in your defense slides, report appendix, or draw.io (export from Mermaid Live Editor).

---

## 1. Use Case Diagram

**Actors:** Guest User, Registered User  
**System boundary:** PulseIQ Mobile App (Frontend)

```mermaid
flowchart LR
  subgraph actors [Actors]
    Guest((Guest User))
    Registered((Registered User))
  end

  subgraph system [PulseIQ Mobile App]
    UC1[Complete Onboarding]
    UC2[Browse Dashboard]
    UC3[Browse Events]
    UC4[Search and Filter Events]
    UC5[View Event Detail]
    UC6[Browse Sentiment List]
    UC7[View AI Analysis Loader]
    UC8[View Sentiment Report]
    UC9[Sign In / Sign Up]
    UC10[Manage Profile]
    UC11[Change Settings]
    UC12[View Watchlist on Dashboard]
  end

  Guest --> UC1
  Guest --> UC2
  Guest --> UC3
  Guest --> UC4
  Guest --> UC5
  Guest --> UC6
  Guest --> UC7
  Guest --> UC8
  Guest --> UC9

  Registered --> UC2
  Registered --> UC3
  Registered --> UC4
  Registered --> UC5
  Registered --> UC6
  Registered --> UC7
  Registered --> UC8
  Registered --> UC10
  Registered --> UC11
  Registered --> UC12
```

---

## 2. Screen Navigation Diagram

```mermaid
flowchart TB
  subgraph root [RootNavigator]
    Onboarding[OnboardingScreen]
    Main[MainNavigator]
    AuthModal[AuthNavigator Modal]
  end

  subgraph tabs [Bottom Tab Navigator]
    subgraph dashStack [DashboardStack]
      Dashboard[DashboardScreen]
      DashEventDetail[EventDetailScreen]
    end
    subgraph evStack [EventsStack]
      Events[EventsScreen]
      EvEventDetail[EventDetailScreen]
    end
    subgraph sentStack [SentimentStack]
      Sentiment[SentimentScreen]
      SentimentDetail[SentimentDetailScreen]
    end
    subgraph profStack [ProfileStack]
      Profile[ProfileScreen]
      Settings[SettingsScreen]
      EditProfile[EditProfileScreen]
    end
  end

  subgraph authStack [Auth Stack]
    Login[LoginScreen]
    Signup[SignupScreen]
    Forgot[ForgotPasswordScreen]
  end

  Onboarding --> Main
  Main --> tabs
  Dashboard --> DashEventDetail
  Events --> EvEventDetail
  Sentiment --> SentimentDetail
  Profile --> Settings
  Profile --> EditProfile
  Profile --> AuthModal
  AuthModal --> authStack
  DashEventDetail -.->|cross-tab| SentimentDetail
  EvEventDetail -.->|cross-tab| SentimentDetail
```

---

## 3. Component / Package Diagram

```mermaid
flowchart TB
  subgraph app [app]
    AppTsx[App.tsx]
  end

  subgraph navigation [navigation]
    RootNav[RootNavigator]
    MainNav[MainNavigator]
    Stacks[Feature Stacks]
    TabPadding[useTabBarContentPadding]
  end

  subgraph shared [components + theme]
    UI[Button Card Typography Screen]
    Charts[charts/*]
    Theme[theme/*]
  end

  subgraph features [features]
    Auth[auth/]
    Dashboard[dashboard/]
    Events[events/]
    Sentiment[sentiment/]
    Profile[profile/]
    Onboarding[onboarding/]
  end

  subgraph dataLayer [data + services]
    Mock[mock*.ts]
    API[api.ts ApiClient]
    Stores[Zustand stores]
  end

  AppTsx --> RootNav
  RootNav --> MainNav
  MainNav --> Stacks
  Stacks --> features
  features --> shared
  features --> Mock
  Stores --> API
  features --> Stores
```

---

## 4. Layer Architecture Diagram

```mermaid
flowchart LR
  subgraph viewLayer [View Layer]
    Screens[Screens]
    Components[Shared Components]
  end

  subgraph stateLayer [State Layer]
    Zustand[Zustand Stores]
    LocalState[useState / Reanimated]
  end

  subgraph dataLayer [Data Layer]
    Mock[Mock Data Modules]
    API[ApiClient stub]
  end

  Screens --> Zustand
  Screens --> LocalState
  Zustand --> API
  Screens --> Mock
```

| Layer | Maps to (MVVM) |
|-------|----------------|
| View | Screens, components |
| ViewModel | Zustand + hooks + Reanimated |
| Model | Types + mock data |
| Service | ApiClient |

---

## 5. Sequence Diagram — Sentiment Detail with AI Loader

**Scenario:** User taps a stock (e.g. TSLA) from Sentiment list for the first time in the session.

```mermaid
sequenceDiagram
  actor User
  participant SentimentScreen
  participant SentimentDetailScreen
  participant ProcessedStore as useSentimentProcessedStore
  participant AIProcessing as SentimentAIProcessing
  participant DetailContent as SentimentDetailContent

  User->>SentimentScreen: Tap ticker card
  SentimentScreen->>SentimentDetailScreen: navigate(SentimentDetail, ticker)

  SentimentDetailScreen->>ProcessedStore: isProcessed(ticker)?
  alt Already processed this session
    ProcessedStore-->>SentimentDetailScreen: true
    SentimentDetailScreen->>DetailContent: Show content only
  else First visit this session
    ProcessedStore-->>SentimentDetailScreen: false
    SentimentDetailScreen->>AIProcessing: Render loader overlay

    loop 6 processing steps
      AIProcessing->>AIProcessing: Advance step via elapsed timer
    end

    AIProcessing->>ProcessedStore: markProcessed(ticker) on success
    AIProcessing->>SentimentDetailScreen: onSuccessStart
    AIProcessing->>AIProcessing: Show Analysis ready
    AIProcessing->>SentimentDetailScreen: onComplete after exit animation
    SentimentDetailScreen->>DetailContent: Crossfade reveal results
  end

  User->>DetailContent: Scroll report charts and headlines
```

---

## 6. Class Diagram (Simplified — Key Stores)

```mermaid
classDiagram
  class useGlobalStore {
    +hasCompletedOnboarding: boolean
    +setOnboardingComplete()
  }

  class useAuthStore {
    +user: User | null
    +token: string | null
    +isAuthenticated: boolean
    +login(user, token)
    +logout()
  }

  class useSentimentProcessedStore {
    +processedTickers: Set
    +isProcessed(ticker): boolean
    +markProcessed(ticker)
  }

  class ApiClient {
    -baseURL: string
    +get()
    +post()
    +setAuthToken()
    +clearAuthToken()
  }

  useAuthStore --> ApiClient : uses
```

---

## How to cite in your report

- **Figure X:** System use case diagram (Section 1)
- **Figure Y:** Screen navigation diagram (Section 2)
- **Figure Z:** Sentiment analysis sequence diagram (Section 5)
- **Architecture:** Feature-sliced layered design (Section 4)
