# Barstow Community College — CBIS 15 IT Help Desk Troubleshooting Lab

A full-stack, gamified IT Service Desk troubleshooting web application for **CBIS 15 (Information Networking)** at **Barstow Community College**, aligned with **Todd Lammle's CompTIA Network+ Study Guide (Chapter 18 — Network Troubleshooting Methodology)** and **Cisco Packet Tracer**.

## Features Implemented

- **Enterprise IT Service Desk UI (React + TypeScript + Tailwind CSS v4)**
  - Light & Dark enterprise NOC themes, progress bar, 100-point rubric HUD, XP & rank badges, and accurate multi-session cumulative elapsed timer (`hh:mm:ss`).
- **Firebase Full-Stack Architecture + Instant Local Sandbox Fallback**
  - **Firebase Auth**: Student Sign-In (`Full Name` + `Student Email` + `Student ID`) and Instructor Role Access.
  - **Cloud Firestore**: Stores student progress, Help Desk & Mentor chat transcripts, hint usage logs, Level 0 confirmations, scores, Level 4 Step 7 documentation logs, Level 5 escalation handoffs, multi-session timestamps, and unique Certificate Verification IDs.
  - **Firebase Storage**: Hosts all 6 downloadable `.pkt` files (`Week 10 - Ch18_BASELINE.pkt`, `Fault01.pkt`–`Fault05.pkt`) and all 7 Instructor Reference Screenshots (`Screen 0` Topology + `Screens 1–6`) extracted from `Chapter 18 Files.zip`.
  - **Firebase Cloud Functions (`functions/src/index.ts`) + Local Dev API Proxy (`server/apiPlugin.ts`)**: Keeps `GEMINI_API_KEY` strictly server-side across all 5 Gemini endpoints.
- **Core Feature 1 — Socratic AI Diagnostic Mentor (Anti-Shortcut Design)**
  - 4 locked progressive hint tiers unlocked sequentially:
    - **Tier 1 (Free / 0 pt)**: CompTIA Methodology & Approach Check
    - **Tier 2 (-0.5 pt)**: OSI Layer & Scope Narrowing (requires ≥ 2 Help Desk user chat turns)
    - **Tier 3 (-1.0 pt)**: Diagnostic Command / Tool Category (60s cooldown after Tier 2 + student reflection on what they tried)
    - **Tier 4 (-1.5 pts)**: Specific Device & Parameter Focus (90s cooldown after Tier 3 + pasted `show`/`ipconfig` CLI output)
  - Hard anti-spoiler system prompt + deterministic server-side regex post-filter (`functions/src/antiSpoilerGuard.ts`) preventing direct fix commands (`no shutdown`, `switchport access vlan 1`, etc.).
- **Core Feature 2 — Instructor Reference Screenshot Setup Wizard**
  - All 7 reference screenshots (`Screen 0` through `Screen 6`) are pre-loaded from `Chapter 18 Files.zip`, and instructors can upload/re-verify any screen one-by-one with Gemini Vision confirmation (`"Confirmed! Saved as the student target image for Station 0.X."`).
- **Core Feature 3 — Level 0: Topology Boot Camp (10 pts)**
  - Mandatory 6-station exploration (`Stations 0.1–0.6`) using `Week 10 - Ch18_BASELINE.pkt`, plain-English device briefings (including WLC-2504 "brain" & LAP-PT "antennas"), exact Packet Tracer click paths, expandable Target Visual lightboxes, and Gemini Vision confirmation uploads.
- **Core Feature 4 — Levels 1–5 Gamified Troubleshooting Tickets (18 pts each = 90 pts)**
  - **Level 1 (`Fault01.pkt`) — The Silent Workstation** (Marcus · `Switch0 Fa0/10` shutdown)
  - **Level 2 (`Fault02.pkt`) — The Mystery Wall Jack** (Elena · `Switch0 Fa0/4` VLAN 20 Guest, zero documentation)
  - **Level 3 (`Fault03.pkt`) — IP Works, Name Fails** (Devon · Static DNS override `1.1.1.1`)
  - **Level 4 (`Fault04_v4.pkt`) — The Vanishing Gateway** (Priya · RADIUS DHCP `serverPool` Gateway `0.0.0.0` + AI-graded Step 7 Change Documentation Form)
  - **Level 5 (`Fault05_v2.pkt`) — The Unreachable HQ** (Director Vance · Missing `10.50.0.0/24` route on Branch Router + Escalate to Router Group + `"Mark Solved Locally"` coaching trap)
- **Completion Certificate & Instructor Dashboard**
  - Printable/PDF certificate with Student Name, Course, Completion Date, Final Score `/100`, Firestore Verification ID, 7-step CompTIA checklist, Start/End timestamps, cumulative `hh:mm:ss` duration across sessions, and Gemini personalized qualitative feedback.
  - Instructor Dashboard with Setup Wizard, live cohort table, Hint-Tier Usage Analytics, full Student Audit Viewer, and one-click Canvas LMS CSV export.

## Quick Start (Local Development)

```bash
npm install
npm run dev
```

By default, if `.env` is empty, the app runs in **Local Sandbox Mode** with all 6 `.pkt` files, all 7 reference screenshots, persistent browser storage, pre-seeded sample CBIS 15 students, and a deterministic offline diagnostic simulator.

### Enable Live Gemini API Locally

1. Copy `.env.example` to `.env`.
2. Add your `GEMINI_API_KEY=...` (server-side only — never prefixed with `VITE_`).
3. Restart `npm run dev` — the Vite API middleware (`/api/*`) automatically routes all 5 AI endpoints to Gemini `gemini-2.5-flash`.

### Deploy to Firebase Production

1. Configure your Firebase Web SDK keys (`VITE_FIREBASE_*`) in `.env`.
2. Install Cloud Functions dependencies and set your Gemini secret:
   ```bash
   npm --prefix functions install
   firebase functions:secrets:set GEMINI_API_KEY
   ```
3. Upload the 6 `.pkt` files and 7 reference screenshots to Firebase Storage & Firestore:
   ```bash
   GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json \
   FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app \
   npm run seed:storage
   ```
4. Build and deploy Hosting, Functions, Firestore Rules, and Storage Rules:
   ```bash
   npm run build
   firebase deploy
   ```
