<div align="center">

# BLINQ

### _Blink, and you're already in the room._

**Real-time messaging, voice notes, and contacts-only HD calling — engineered for speed, privacy, and zero clutter.**

[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-Realtime-010101?style=flat-square&logo=socket.io&logoColor=white)](https://socket.io/)
[![Prisma](https://img.shields.io/badge/Prisma-PostgreSQL-2D3748?style=flat-square&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![LiveKit](https://img.shields.io/badge/LiveKit-WebRTC-8B5CF6?style=flat-square)](https://livekit.io/)
[![Lighthouse](https://img.shields.io/badge/Lighthouse_Perf-99%2F100-10B981?style=flat-square&logo=lighthouse&logoColor=white)](#performance--testing)

</div>

---

## Why Blinq?

Most communication apps bury simple human connection beneath bloated feeds, AI assistants nobody asked for, sluggish client bundles, and unsolicited calls from strangers.

**Blinq** strips communication back to its sharpest edge:

- **Instantaneous Feel**: Production landing route ships at **12.1 kB** route JS with **99 / 100 Lighthouse Performance** and **100 / 100 Best Practices** — animated strictly with GPU-composited `transform` and `opacity`.
- **Dual-Theme Precision**: Engineered in `Geist` and `Geist Mono` across a near-black **Dark Mode** (`#07070F`) and crisp **Light Mode** (`#F5F6FA`), anchored by a single `#8B5CF6` electric-violet accent.
- **Privacy by Architecture**:
  - **Contacts-only calling** enforced on the server — strangers cannot ring you.
  - **Zero call watermarks** and **screen sharing off** by default.
  - **English-only**, **zero AI features**, **zero distractions**.

---

## Architecture Overview

Blinq is structured as an **npm workspaces monorepo** sharing end-to-end Zod schemas, TypeScript contracts, and media/filter constants between web, API, and future React Native mobile clients.

```mermaid
flowchart LR
    Web["@blinq/web\nNext.js 15 + Tailwind + LiveKit"] -->|REST + JWT| Api["@blinq/api\nExpress + Prisma + Socket.IO"]
    Web <-->|WebSocket Events| Api
    Web <-->|WebRTC Media| LiveKit["LiveKit Cloud SFU"]
    Web -->|Direct Signed Upload| Media["Cloudinary / Local Fallback"]
    Api --> Postgres[("PostgreSQL\nUsers, Contacts, Chats, Calls")]
    Api --> Redis[("Redis / Memory\nQR & Invite TTLs")]
    Api --> Firebase["Firebase Admin\nToken Verify & QR Custom Tokens"]
```

---

## Feature Breakdown

### 1. Authentication & Frictionless Device Linking

- **Google Sign-In & Firebase Phone OTP** (`/login`): Popup sign-in with automatic redirect fallback, invisible reCAPTCHA phone verification, and friendly provider error mapping.
- **QR-Scan Web Login** (`/qr` & `/qr/confirm`): Generates a 2-minute cryptographic pairing session (`sessionId` + 48-char `secret`), auto-resolves your Mac/host Wi-Fi LAN IP when running locally, and exchanges a one-time Firebase custom token upon mobile approval.
- **Onboarding & Identity** (`/onboarding`, `/profile`): Claims a unique lowercase `@username` (`3–24` chars) with live availability checks, bio, and avatar photo upload.

### 2. Contacts Graph & One-Click Invite Links

- **Multi-Modal Discovery** (`/contacts`): Search people in real time by `@username`, display name, or exact **Google email**.
- **24-Hour Shareable Invite Links** (`/invite/[code]`): Generate a single-click link that previews the inviter, preserves login redirects (`?next=/invite/<code>`), automatically creates an `ACCEPTED` contact link, and drops both users straight into their 1:1 chat.
- **Full Relationship Controls**: Accept or decline incoming requests, auto-accept reciprocal invites, remove contacts, or block/unblock accounts (blocks immediately prevent messaging and calling).

### 3. Real-Time Messaging

- **1:1 & Group Threads** (`/chats`, `/chats/[id]`): Cursor-paginated history, live sidebar sorting, unread badges, and a **New Group** creation modal.
- **Rich Interactions**: Typing indicators, online/offline presence dots, reply quotes, inline message edits, soft deletes, emoji picker & reaction pills, and live `✓` / `✓✓` read receipts.
- **Disappearing Messages**: Per-conversation TTL presets (`Off`, `10s`, `1m`, `1h`, `24h`, `7d`) backed by a 30-second background cleanup worker (`expiry.worker.ts`).

### 4. Media, Voice Notes & Attachments

- **Dual Upload Pipeline** (`/uploads/sign`, `/uploads/local`): Validates MIME types and per-kind byte limits (`10 MB` images/voice, `25 MB` files, `5 MB` avatars). Uses signed SHA-1 **Cloudinary** uploads in production and falls back seamlessly to authenticated local disk storage during local development.
- **In-Thread Experiences**: Clickable image thumbnails with a full-screen lightbox modal, downloadable file cards with byte formatting, and a `MediaRecorder` voice-note bar (`useVoiceRecorder`) with inline `<audio>` playback.

### 5. Contacts-Only Audio/Video Calls & Camera Filters

- **Real-Time Ringing** (`CallProvider`, `IncomingCallModal`): Live Socket.IO `call:incoming`, `call:accepted`, `call:declined`, and `call:ended` events plus call history & redial on `/calls`.
- **LiveKit WebRTC Room** (`/call/[id]`): Adaptive streaming (`Room`, `LocalVideoTrack`), mic/camera toggles, call duration timer, **zero watermarks**, **no screen sharing**, and automatic local camera preview fallback when `LIVEKIT_*` keys are unset.
- **Real-Time Canvas Camera Filters** (`useCameraFilter`, `FilterToolbar`):
  - **Color Grades**: `Natural`, `Cyber Violet`, `Neon Cyan`, `Warm Cinema`, `Noir Mono`
  - **Backgrounds**: `Off`, `Blur`, `Obsidian Aurora`, `Violet Nebula`, `Cyan Horizon`
  - **Face Effects**: `None`, `Halo Glow`, `Cyber Visor`, `Soft Sparkle`

---

## Monorepo Structure

```text
Blinq/
├── apps/
│   ├── api/                        # Express REST API, Socket.IO server & Prisma ORM
│   │   ├── prisma/                 # PostgreSQL schema, migrations & seed script
│   │   └── src/
│   │       ├── config/             # Env validation, Firebase Admin, Prisma, Redis
│   │       ├── middleware/         # Bearer auth, Zod validation, rate limits, errors
│   │       ├── routes/             # /auth, /users, /contacts, /conversations, /messages, /uploads, /calls
│   │       ├── services/           # Business logic + disappearing message expiry worker
│   │       ├── socket/             # Socket.IO auth handshake, rooms, typing & presence
│   │       └── __tests__/          # Vitest + Supertest API & service suites
│   └── web/                        # Next.js 15 App Router frontend
│       └── src/
│           ├── app/                # Landing (/), /login, /qr, /invite/[code], /(app)/*
│           ├── components/         # Landing, UI primitives, Chat, Contacts, Call, Profile
│           ├── hooks/              # useVoiceRecorder, useCameraFilter, useReducedMotion
│           ├── lib/                # Typed API client, Firebase, Socket.IO, uploads, Canvas filters
│           └── providers/          # ThemeProvider, AuthProvider, SocketProvider, CallProvider
└── packages/
    └── shared/                     # Shared Zod schemas, TS contracts, limits & filter presets
```

---

## API & Real-Time Reference

| Domain                 | Endpoints                                                                                                                                                                                                                                      | Auth                                |
| :--------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------- |
| **Health**             | `GET /health`                                                                                                                                                                                                                                  | Public                              |
| **Auth & QR**          | `POST /auth/session`, `POST /auth/qr`, `GET /auth/qr/:sessionId`, `POST /auth/qr/:sessionId/confirm`                                                                                                                                           | Public / Bearer                     |
| **Users**              | `GET /users/me`, `PATCH /users/me`, `GET /users/check-username`, `GET /users/search?q=`                                                                                                                                                        | Bearer                              |
| **Contacts & Invites** | `GET /contacts`, `POST /contacts/request`, `PATCH /contacts/:id`, `POST\|DELETE /contacts/:targetUserId/block`, `DELETE /contacts/:targetUserId`, `POST /contacts/invite`, `GET /contacts/invite/:code`, `POST /contacts/invite/:code/accept`  | Bearer (`GET /invite/:code` public) |
| **Messaging**          | `GET\|POST /conversations`, `GET /conversations/:id`, `GET /conversations/:id/messages`, `POST /conversations/:id/read`, `PATCH /conversations/:id/disappear`, `POST /messages`, `PATCH\|DELETE /messages/:id`, `POST /messages/:id/reactions` | Bearer                              |
| **Uploads**            | `POST /uploads/sign`, `POST /uploads/local`, `GET /uploads/files/:fileName`                                                                                                                                                                    | Bearer (`GET /files` public)        |
| **Calls**              | `GET\|POST /calls`, `GET /calls/:id`, `POST /calls/:id/accept\|decline\|end`                                                                                                                                                                   | Bearer                              |

**Socket.IO Events**:

- **Server → Client**: `message:new`, `message:updated`, `message:deleted`, `message:reaction`, `conversation:read`, `typing:update`, `presence:update`, `call:incoming`, `call:accepted`, `call:declined`, `call:ended`
- **Client → Server**: `conversation:join`, `conversation:leave`, `typing:start`, `typing:stop`, `presence:ping`

---

## Local Development Setup

### Prerequisites

- **Node.js** `>= 22.0.0`
- **PostgreSQL** `>= 14` (running locally or via `docker-compose.yml`)
- **Redis** _(optional — QR pairing, invites, and presence fall back automatically when unavailable)_

### 1. Install & Configure

```bash
npm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

Fill in `NEXT_PUBLIC_FIREBASE_*` in `apps/web/.env.local` and `DATABASE_URL` + `FIREBASE_PROJECT_ID` in `apps/api/.env`.

### 2. Migrate & Seed Database

```bash
npm run prisma:migrate -w @blinq/api
npm run prisma:seed -w @blinq/api
```

### 3. Run Both Servers

```bash
npm run dev
```

- **Web**: `http://localhost:3000`
- **API**: `http://localhost:4000`

---

## Performance & Testing

Run the full verification suite at any time:

```bash
npm run format:check   # Prettier formatting check
npm run lint           # ESLint across all workspaces
npm run typecheck      # Strict TypeScript check (@blinq/shared, @blinq/api, @blinq/web)
npm test               # Vitest unit tests + Supertest API integration tests (15/15 passing)
npm run build          # Production builds across all workspaces
```

**Lighthouse Production Audit (`http://localhost:3000`)**:

- **Performance**: `99 / 100`
- **Accessibility**: `91 / 100`
- **Best Practices**: `100 / 100`

---

## Production Deployment

1. **Web (`@blinq/web` on Vercel)**:
   - Set `NEXT_PUBLIC_FIREBASE_*` and `NEXT_PUBLIC_API_URL` (pointing to your HTTPS API URL).
   - Add your Vercel domain (`your-app.vercel.app`) to **Firebase Console → Authentication → Settings → Authorized domains**.
   - To send real SMS OTPs globally, link Blaze billing and verify your target country under **SMS region policy**.
2. **API (`@blinq/api` on Railway / Render / Fly.io)**:
   - Deploy as a persistent Node service (required for long-lived Socket.IO connections) with managed PostgreSQL and Redis.
   - Set `CORS_ORIGIN` to your Vercel `https://` URL.
   - Add `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY` for QR custom-token exchange, `LIVEKIT_*` for multi-user WebRTC calls, and `CLOUDINARY_*` for CDN media storage.
