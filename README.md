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

## Repository Structure

```text
Blinq/
├── .env.example                                  # Root environment reference
├── docker-compose.yml                            # Local PostgreSQL + Redis services
├── eslint.config.mjs                             # Shared ESLint flat config
├── firebase.json                                 # Firebase Auth providers config (Google Sign-In)
├── package.json                                  # Root npm workspaces & monorepo scripts
├── tsconfig.base.json                            # Shared strict TypeScript compiler options
│
├── apps/
│   ├── api/                                      # Express + Socket.IO + Prisma backend (@blinq/api)
│   │   ├── .env.example
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── prisma/
│   │   │   ├── schema.prisma                     # User, Contact, Conversation, Member, Message, Reaction, Call
│   │   │   ├── seed.ts                           # Sample development seed data
│   │   │   └── migrations/                       # PostgreSQL migration history
│   │   └── src/
│   │       ├── app.ts                            # Express app, Helmet, CORS, rate limiters & route mounting
│   │       ├── index.ts                          # HTTP + Socket.IO server entrypoint & graceful shutdown
│   │       ├── config/
│   │       │   ├── env.ts                        # Zod-validated environment configuration
│   │       │   ├── firebase.ts                   # Firebase Admin token verification & QR custom token minting
│   │       │   ├── prisma.ts                     # Prisma client singleton
│   │       │   └── redis.ts                      # Lazy ioredis client with graceful offline fallback
│   │       ├── middleware/
│   │       │   ├── auth.ts                       # requireFirebaseAuth & requireAuth (loads PostgreSQL user)
│   │       │   ├── errorHandler.ts               # HttpError class, 404 & centralized error serializer
│   │       │   ├── rateLimit.ts                  # General (120/min) & auth (25/min) rate limiters
│   │       │   └── validate.ts                   # Zod request body validation middleware
│   │       ├── routes/
│   │       │   ├── auth.routes.ts                # /auth/session, /auth/qr, /auth/qr/:id, /auth/qr/:id/confirm
│   │       │   ├── calls.routes.ts               # /calls, /calls/:id, accept, decline, end
│   │       │   ├── contacts.routes.ts            # /contacts, requests, block/unblock, /contacts/invite
│   │       │   ├── conversations.routes.ts       # /conversations, messages pagination, read receipts, disappear
│   │       │   ├── health.routes.ts              # /health DB + Redis connectivity probe
│   │       │   ├── messages.routes.ts            # /messages create, edit, soft delete, emoji reactions
│   │       │   ├── uploads.routes.ts             # /uploads/sign, /uploads/local, /uploads/files/:fileName
│   │       │   └── users.routes.ts               # /users/me, /users/check-username, /users/search
│   │       ├── services/
│   │       │   ├── call.service.ts               # Contacts-only calling, LiveKit JWT minting & call history
│   │       │   ├── contact.service.ts            # @username/name/email search, requests & blocking guards
│   │       │   ├── conversation.service.ts       # 1:1 & group thread lifecycle, unread counts & read cursors
│   │       │   ├── expiry.worker.ts              # 30s background purge for disappearing messages
│   │       │   ├── invite.service.ts             # 24h shareable invite links (Redis + memory fallback)
│   │       │   ├── message.service.ts            # Message persistence, edits, deletes & reactions
│   │       │   ├── presence.service.ts           # Active socket tracking for online/offline indicators
│   │       │   ├── qrAuth.service.ts             # 120s QR pairing sessions & LAN IP auto-detection
│   │       │   ├── upload.service.ts             # MIME/size validation, Cloudinary SHA-1 signing & local disk
│   │       │   └── user.service.ts               # Firebase claim sync & @username profile updates
│   │       ├── socket/
│   │       │   ├── emitter.ts                    # Typed Socket.IO room & user broadcasters
│   │       │   └── index.ts                      # Firebase Socket.IO auth handshake, typing & presence events
│   │       └── __tests__/
│   │           ├── api.routes.test.ts            # Supertest HTTP route & CORS integration tests
│   │           ├── qrAuth.service.test.ts        # QR pairing lifecycle unit tests
│   │           └── upload.service.test.ts        # Upload validation & Cloudinary signature tests
│   │
│   └── web/                                      # Next.js 15 App Router frontend (@blinq/web)
│       ├── .env.example
│       ├── next.config.ts
│       ├── package.json
│       ├── postcss.config.mjs
│       ├── tailwind.config.ts
│       ├── tsconfig.json
│       └── src/
│           ├── app/
│           │   ├── globals.css                   # Dual-theme tokens & smooth keyframe utilities
│           │   ├── icon.svg                      # Blinq vector favicon
│           │   ├── layout.tsx                    # Geist + Geist Mono fonts & Theme/Auth providers
│           │   ├── page.tsx                      # High-speed landing page (99 Lighthouse Perf)
│           │   ├── login/page.tsx                # Google, Phone OTP & QR link entry
│           │   ├── onboarding/page.tsx           # First-time @username & profile setup
│           │   ├── qr/
│           │   │   ├── page.tsx                  # Live scannable QR code desktop pairing page
│           │   │   └── confirm/page.tsx          # Mobile approval screen for QR web login
│           │   ├── invite/[code]/page.tsx        # Public invite preview & one-click contact accept
│           │   └── (app)/                        # Authenticated workspace shell
│           │       ├── layout.tsx                # SocketProvider + CallProvider + AppShell
│           │       ├── chats/
│           │       │   ├── page.tsx              # Conversations split-view entry
│           │       │   └── [id]/page.tsx         # Live 1:1 & group message thread
│           │       ├── calls/page.tsx            # Call history & quick redial
│           │       ├── call/[id]/page.tsx        # LiveKit WebRTC call room + camera filters
│           │       ├── contacts/page.tsx         # Search, invites, accepted contacts & block list
│           │       ├── profile/page.tsx          # Display name, @username, bio & avatar upload
│           │       └── settings/page.tsx         # Appearance, privacy rules, QR link & sign out
│           ├── components/
│           │   ├── app/AppShell.tsx              # Responsive sidebar & mobile bottom navigation
│           │   ├── auth/                         # GoogleSignInButton, PhoneOtpForm, OnboardingWizard, QrLoginCard
│           │   ├── call/                         # CallRoom, VideoTile, FilterToolbar, IncomingCallModal, CallHistoryList
│           │   ├── chat/                         # ConversationSidebar, ChatThread, VoiceRecorderBar
│           │   ├── contacts/ContactsWorkspace.tsx
│           │   ├── landing/                      # Navbar, HeroSection, HeroPreview, MessagingShowcase, CallsAndFiltersShowcase, LaunchCtaSection, Footer
│           │   ├── profile/ProfileEditor.tsx
│           │   ├── settings/SettingsPanel.tsx
│           │   └── ui/                           # BlinqLogo, GlassCard, GlowButton, GlassInput, Avatar, Badge, Modal, Skeleton, ThemeToggle
│           ├── hooks/
│           │   ├── useCameraFilter.ts            # Real-time 30fps Canvas stream filter hook
│           │   ├── useReducedMotion.ts           # prefers-reduced-motion accessibility hook
│           │   └── useVoiceRecorder.ts           # MediaRecorder audio capture hook
│           ├── lib/
│           │   ├── api.ts                        # Typed fetch client with Firebase Bearer token & LAN host resolution
│           │   ├── cn.ts                         # clsx + tailwind-merge utility
│           │   ├── firebase.ts                   # Lazy Firebase Auth client initialization
│           │   ├── socket.ts                     # Typed Socket.IO client factory
│           │   ├── uploads.ts                    # Client validation & Cloudinary/local upload helper
│           │   └── filters/
│           │       └── canvasFilterPipeline.ts   # Color grades, background blur/backdrops & face effects
│           └── providers/
│               ├── AuthProvider.tsx              # Firebase auth state & PostgreSQL session sync
│               ├── CallProvider.tsx              # Incoming ring state & call initiation
│               ├── SocketProvider.tsx            # Live WebSocket connection, typing & presence
│               └── ThemeProvider.tsx             # Dual Dark/Light theme persistence
│
└── packages/
    └── shared/                                   # Shared contracts & validation (@blinq/shared)
        ├── package.json
        ├── tsconfig.json
        └── src/
            ├── index.ts                          # Barrel exports
            ├── constants/
            │   ├── filters.ts                    # Color filter, background & face effect presets
            │   └── limits.ts                     # File size limits, MIME allowlists & disappear presets
            ├── schemas/
            │   ├── auth.schema.ts                # Profile, username & QR confirm Zod schemas
            │   ├── call.schema.ts                # Start call Zod schema
            │   ├── chat.schema.ts                # Conversation, message, edit, reaction & timer schemas
            │   ├── contact.schema.ts             # Contact request & response Zod schemas
            │   └── upload.schema.ts              # Signed upload metadata Zod schema
            ├── types/
            │   ├── call.ts                       # CallRecord & CallJoinPayload
            │   ├── chat.ts                       # ChatMessage, ConversationSummary & MessagesPageResponse
            │   ├── contact.ts                    # ContactRecord, ContactsOverview & invite types
            │   ├── socket.ts                     # ServerToClientEvents & ClientToServerEvents
            │   ├── upload.ts                     # SignedUploadResponse & UploadedFileResult
            │   └── user.ts                       # UserProfile, PublicUser & QR session types
            └── __tests__/
                └── schemas.test.ts               # Vitest schema validation suite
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
