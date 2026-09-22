## Purpose

Establishes the runnable Expo + React Native + TypeScript application with Expo Router navigation, a custom development build, and the locked rendering/state libraries loading correctly on Android.

## ADDED Requirements

### Requirement: TypeScript Expo application launches
The project SHALL be an Expo-managed React Native application written in TypeScript that builds and launches successfully on an Android device or emulator.

#### Scenario: Android launch
- **WHEN** the Android development build is started on a device or emulator
- **THEN** the app launches to the placeholder home route without crashing

### Requirement: Expo Router navigation entry
The app SHALL use Expo Router as its navigation framework, with a single root layout and a minimal placeholder home route, and the route structure SHALL support adding future screens without restructuring.

#### Scenario: Home route renders
- **WHEN** the app starts
- **THEN** the placeholder home route is rendered through the Expo Router root layout

### Requirement: Custom development build with native libraries
The project SHALL provide a custom development build via expo-dev-client that includes native code for React Native Skia, Rive, and Reanimated. The custom development build, not Expo Go, SHALL be the supported runtime.

#### Scenario: Native modules load
- **WHEN** a smoke screen is opened in the development build
- **THEN** Skia, Rive, and Reanimated components render without throwing

### Requirement: Locked libraries load on startup
Zustand, TanStack Query, React Native Skia, Rive, and Reanimated SHALL load on app start without crashing, verifiable via a smoke check.

#### Scenario: Smoke check succeeds
- **WHEN** the smoke check runs on app start
- **THEN** each locked library initializes and the app continues to render

### Requirement: No future-stage scope in bootstrap
The bootstrap app SHALL NOT include game screens, auth flows, the game engine, or production content.

#### Scenario: Startup makes no network calls
- **WHEN** the app starts up and navigates to the placeholder home route
- **THEN** no network or Firebase calls are issued