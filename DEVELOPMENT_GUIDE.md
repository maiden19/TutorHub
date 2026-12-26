# TutorHub Development Guide

## Requirements

Before running TutorHub, install:

- Node.js
- npm
- Expo CLI through `npx`
- Visual Studio Code
- Expo Go for mobile testing

## Getting Started

1. Open the TutorHub project folder.
2. Open a terminal in the project directory.
3. Install project dependencies:

   `npm install`

4. Start the Expo development server:

   `npx expo start`

5. Scan the QR code using Expo Go.

## TypeScript Validation

To check the project for TypeScript errors, run:

`npx tsc --noEmit`

## Android APK Build

TutorHub uses EAS Build for Android application packaging.

The preview build profile is configured to generate an APK for internal distribution.

Run:

`npx eas-cli build --platform android --profile preview`

## Development Notes

- Keep reusable components inside `src/components`.
- Place screens inside `src/screens`.
- Keep shared data types inside `src/types`.
- Use the existing navigation configuration when adding screens.
- Validate changes before committing them.
