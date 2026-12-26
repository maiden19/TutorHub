# TutorHub Project Structure

This document describes the organization of the TutorHub application.

## Root Directory

- `App.tsx` – Main application component.
- `app.json` – Expo application configuration.
- `eas.json` – EAS Build configuration.
- `package.json` – Project dependencies and scripts.
- `tsconfig.json` – TypeScript configuration.
- `README.md` – Project overview and setup instructions.

## Source Directory

### auth
Contains authentication context and user session management.

### components
Contains reusable interface components:
- `FeedbackCard.tsx`
- `SessionCard.tsx`

### config
Contains Supabase client configuration.

### context
Contains application-wide theme settings.

### data
Contains tutoring session data.

### navigation
Contains screen navigation and navigation types.

### screens
Contains the main application screens, including login, registration, sessions, bookings, profile, and settings.

### store
Contains Zustand stores for bookings and feedback.

### types
Contains TypeScript definitions for tutoring data.

### utils
Contains reusable session filtering functions.

## Assets

The `assets` directory stores application icons, splash images, and other visual resources.

## Backend

Supabase provides authentication and database services for the application.
