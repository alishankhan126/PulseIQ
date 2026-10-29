# Release Process

## Prerequisites

### iOS
- Xcode 16+
- Apple Developer account ($99/year)
- CocoaPods (`sudo gem install cocoapods`)
- Fastlane (`sudo gem install fastlane`)
- Match certificates repo (git repo for code signing)

### Android
- Android Studio
- Google Play Console account ($25 one-time)
- Upload keystore (generate with `keytool`)
- Google Play JSON service account key

## Setup

```bash
# Install dependencies
bundle install
yarn install

# iOS pods
cd ios && pod install && cd ..

# Copy env vars
cp fastlane/.env.example fastlane/.env
# Fill in your credentials in fastlane/.env
```

## Build & Release

### iOS (TestFlight)
```bash
bundle exec fastlane ios beta
```

### Android (Play Console Internal Track)
```bash
bundle exec fastlane android beta
```

## Manual Builds

### iOS Archive
```bash
npx react-native build-ios --mode Release
```

### Android AAB
```bash
npx react-native build-android --mode Release
```

## Pre-flight Checklist
- [x] Version bumped in `app.json` and `android/app/build.gradle` (1.0.0 / versionCode 1)
- [x] CHANGELOG updated
- [x] All tests pass (`yarn test --runInBand`) — 80/80, 2026-10-15
- [x] TypeScript clean (`yarn tsc --noEmit`) — 2026-10-15
- [x] ESLint clean (`yarn lint`) — 0 errors, 2026-10-15
- [ ] Sentry DSN configured (optional)
- [ ] CodePush deployment key configured (optional)

> Beta upload itself (`bundle exec fastlane ios beta` / `bundle exec fastlane android beta`) requires store credentials in `fastlane/.env` — see Prerequisites above.
