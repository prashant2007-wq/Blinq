# Blinq

**Blinq** is a real-time calling and messaging web application built as an npm monorepo (`@blinq/web`, `@blinq/api`, `@blinq/shared`).

## Highlights

- **Dual Theme UI**: Near-black (`#07070F`) Dark Mode and crisp Light Mode (`#F5F6FA`) using `Geist` + `Geist_Mono` typography and `#8B5CF6` violet accents.
- **Authentication & Device Linking**:
  - Google Sign-In and Firebase Phone OTP (`/login`)
  - QR-scan web login (`/qr` and `/qr/confirm`) with 2-minute cryptographic pairing sessions
  - First-time profile & `@username` onboarding (`/onboarding`)
- **Contacts & Invite Links (`/contacts`, `/invite/[code]`)**:
  - Search users by `@username`, display name, or exact Google email
  - Send, accept, decline, remove, and block contacts
  - Generate 24-hour shareable `/invite/[code]` links for one-click connection
- **Real-Time Messaging (`/chats`, `/chats/[id]`)**:
  - 1:1 and group threads powered by Socket.IO & PostgreSQL (Prisma)
  - Typing indicators, online presence, emoji reactions, replies, edits, soft deletes, read receipts, and disappearing message timers
  - Image uploads with full-screen lightbox, document attachments, and browser `MediaRecorder` voice notes (Cloudinary signed upload with local disk fallback)
- **Contacts-Only Audio & Video Calls (`/calls`, `/call/[id]`)**:
  - LiveKit WebRTC 1:1 and group voice/video calls with incoming call modal (`CallProvider`)
  - Enforced contacts-only calling, screen sharing disabled, and zero watermarks
  - Real-time Canvas camera filters (`Natural`, `Cyber Violet`, `Neon Cyan`, `Warm Cinema`, `Noir Mono`), background blur/virtual backdrops, and face effects (`Halo Glow`, `Cyber Visor`, `Soft Sparkle`)

## Workspace Structure

```text
Blinq/
├── apps/
│   ├── api/        # Express + Socket.IO + Prisma (PostgreSQL) + Redis
│   └── web/        # Next.js 15 App Router + Tailwind CSS + LiveKit client
└── packages/
    └── shared/     # Zod schemas, TypeScript contracts, filter & upload constants
```

## Quick Start

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   - Copy `apps/api/.env.example` → `apps/api/.env`
   - Copy `apps/web/.env.example` → `apps/web/.env.local`
3. **Database setup** (PostgreSQL):
   ```bash
   npm run prisma:migrate -w @blinq/api
   npm run prisma:seed -w @blinq/api
   ```
4. **Run in development**:
   ```bash
   npm run dev
   ```
   - Web: `http://localhost:3000`
   - API: `http://localhost:4000`

## Verification Commands

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

## Deployment Notes

- **Web (`@blinq/web`)**: Deploy to Vercel; configure `NEXT_PUBLIC_FIREBASE_*` and `NEXT_PUBLIC_API_URL`, and add your Vercel domain under **Firebase Console → Authentication → Settings → Authorized domains**.
- **API (`@blinq/api`)**: Deploy to a persistent Node host (for Socket.IO + long-lived connections) with PostgreSQL and optional Redis (`REDIS_URL`). Add `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY` for QR custom-token exchange, `LIVEKIT_*` for multi-user WebRTC calls, and `CLOUDINARY_*` for CDN media storage.
