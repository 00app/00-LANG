# 00 → FR/PT — Project Specification

## Overview

A **zero-friction, audio-first language utility** for French and **Brazilian / European Portuguese**, optimized for **relocation-first** learners: arrival logistics, bureaucracy, social roots, and longer-term integration — not generic tourist phrasebooks.

This is not a language app — it is a **utility for cognitive space**, moving learning into the "dead time" of a commute or the "wind-down" of bedtime.

### The Philosophy: "The Invisible Tutor"

The app should feel like a **phone call**, not software. When driving, the user never looks at the screen. The UI exists only for "Parking" and "Setup." Once "Start" is hit, the app becomes a pure audio-loop.

**The Paradox:** We use high-end AI (Gemini, with BYOK as an option) to provide a low-tech feel. No gamification, no "Correct!" dings — just natural conversation.

---

## The Audit: Why Each Feature Matters

| Feature | Status | Why It Matters |
|---------|--------|----------------|
| **Passkey (when available)** | Critical | Removes the "I forgot my password" barrier at the moment of intent |
| **Device session fallback** | Critical | Same ENTER flow when WebAuthn / platform authenticator is unavailable |
| **Server session (HTTP-only cookie)** | Critical | API routes trust identity without client-spoofed `isAuthenticated` |
| **Neon (PostgreSQL) + Prisma** | Strategic | Durable profile, vault, progress, mistake log — survives cache clears |
| **Encrypted vault (server)** | Strategic | BYOK keys stored encrypted at rest; not persisted in browser `localStorage` |
| **BYOK Vault** | Strategic | Users can supply their own provider keys; server can also supply `GEMINI_API_KEY` for dev |
| **Safety Mode** | Core | The "One Giant Button" logic is the legal/ethical baseline for learning while driving |
| **Mistake Log** | Engine | Feeds REVIEW segments and spaced-repetition logic |

---

## Design System: "Zero Zero"

| Token | Value |
|-------|-------|
| `--background` | `#000000` (pure black) |
| `--foreground` | `#ffffff` (pure white) |
| `--border` | `#ffffff` |
| `--radius` | `0` (sharp corners) |

### Rules
- **High contrast** — black/white first; minimal gray only where necessary for hierarchy
- **18px+ minimum font size** for driving-adjacent screens
- **Large touch targets** (min 48x48px, prefer larger)
- **Lucide icons** in white where used

---

## Architecture

### Tech Stack
- **Framework:** Next.js 16 (App Router)
- **UI:** shadcn/ui + Tailwind CSS v4
- **State:** Zustand with selective `localStorage` persistence (API keys are **not** rehydrated from persist)
- **Auth:** WebAuthn passkeys when supported; otherwise stable **anonymous device id** (`local-{uuid}`) + same session cookie flow
- **Server auth:** Signed JWT in HTTP-only cookie (`AUTH_SECRET`) — see `lib/server-auth.ts`, `app/api/auth/session/route.ts`
- **Database:** Neon PostgreSQL via **Prisma** (`prisma/schema.prisma`, `lib/prisma.ts`)
- **AI:** Gemini (`/api/session/generate`) with key resolution: request BYOK → decrypted vault → `GEMINI_API_KEY`
- **TTS:** Google Cloud Text-to-Speech REST (`/api/tts`) with voice fallbacks (Neural2 → WaveNet → Standard)

### Repository
- **Remote:** `git@github.com:00app/00-LANG.git`
- **Secrets:** `.env` and `.env*.local` are **gitignored** — never commit keys or `DATABASE_URL` with credentials

### File Structure (representative)
```
app/
├── page.tsx                    # Landing + full onboarding
├── dashboard/page.tsx
├── session/page.tsx
├── api/
│   ├── auth/session/route.ts # POST/GET/DELETE session cookie
│   ├── profile/route.ts      # GET/POST user + vault (auth required)
│   ├── session/generate/route.ts
│   └── tts/route.ts

components/
├── enter-button.tsx
├── onboarding/
│   ├── language-select.tsx
│   ├── goal-input.tsx
│   └── key-vault.tsx
└── session/
    ├── session-player.tsx
    ├── driving-mode.tsx
    ├── parked-mode.tsx
    └── session-complete.tsx

lib/
├── auth-store.ts
├── passkey.ts                 # WebAuthn + getOrCreateAnonymousUserId()
├── server-auth.ts             # JWT session helpers
├── vault-crypto.ts            # AES-256-GCM for vault fields
├── prisma.ts
├── session-store.ts
├── mistake-store.ts
├── progress-store.ts
└── curriculum.ts

prisma/
└── schema.prisma
```

---

## Views & Flows

### View 1: Enter / Session Establishment
**Route:** `/`

| Element | Behavior |
|---------|----------|
| "ENTER" | If passkeys available: try stored credential → register new passkey; on failure or unsupported: **device session** |
| Session | `POST /api/auth/session` with `credentialId` (passkey id or `local-{uuid}`) |
| Hydration | After session, `GET /api/profile` may restore user; if `onboardingComplete`, redirect to `/dashboard` |

**Flow:**
1. User taps ENTER
2. Passkey path: WebAuthn prompt when platform authenticator is available
3. Fallback path: `getOrCreateAnonymousUserId()` → same cookie session as passkey users
4. Resume onboarding or open dashboard based on server profile

---

### View 2: Onboarding Flow
**Route:** `/` (post-session, pre-onboarded)

| Step | Data |
|------|------|
| 1. Language | `french` \| `portuguese-br` \| `portuguese-pt` |
| 2. Identify | `gender`: `male` \| `female` (grammar agreement) |
| 3. Life stage | `ageRange`: `youth` \| `mid` \| `elderly` (pace / tone; elderly → slower TTS hint in prompts) |
| 4. Mission | `purpose`: `relocation` \| `holiday` \| `business` — **relocation** sets default goal *Long-term integration.* when goal empty |
| 5. Goal | Free text |
| 6. Key vault | Gemini / OpenAI / Anthropic — encrypted server-side on `POST /api/profile` |

On vault submit: client updates Zustand, **`POST /api/profile`** persists `User` + `Vault` + `Progress` stub (authenticated by cookie, not by client-supplied flags alone).

---

### View 3: Dashboard
**Route:** `/dashboard`

| Element | Behavior |
|---------|----------|
| Streak | From `session-store` (persisted locally; server `User.streak` / `Progress` available for future sync) |
| START | Starts 15-min session → `/session` |
| Safety Mode | Driving (minimal UI) vs Parked (transcript + recap) |

---

### View 4: Learning Session
**Route:** `/session`

#### Safety Mode ON (Driving)
- Full-screen **MISSION: DAY {currentDay}** label (from `progress-store`)
- Tap toggles microphone; **YOUR TURN** when segment expects call-and-response
- Phase/timer chrome minimized for eyes-free use

#### Safety Mode OFF (Parked)
- Transcript, phase header, timer
- **I AM PARKED** → recap; **Relocation tips** section varies by phase
- Mistake log surfaced in recap when entries exist

#### Session Structure: The 15-Minute "Sandwich"

| Phase | Duration | Description |
|-------|----------|-------------|
| REVIEW | 3 min | Mistakes from `mistake-store` piped into generation |
| CORE LESSON | 7 min | Day theme from `lib/curriculum.ts` + user goal + personalization |
| PRACTICE | 5 min | Roleplay; user must speak |

---

## State Management

### Auth Store (`lib/auth-store.ts`)
```typescript
interface UserProfile {
  id: string
  language: Language | null
  gender: 'male' | 'female'
  ageRange: 'youth' | 'mid' | 'elderly'
  purpose: 'relocation' | 'holiday' | 'business'
  goal: string
  apiKeys: { gemini: string; openai: string; anthropic: string }
  isAuthenticated: boolean
  onboardingComplete: boolean
}
// persist: partialize omits apiKeys from localStorage; do not trust persisted auth flags alone
```

### Session Store (`lib/session-store.ts`)
- `safetyMode`, `currentPhase`, `timeRemaining`, `transcript`, `stats` (streak, totals)
- Phases: `REVIEW` | `CORE_LESSON` | `PRACTICE`

### Mistake Log (`lib/mistake-store.ts`)
- Local SM-2-inspired intervals; categories include `grammar`, `vocabulary`, `pronunciation`, `idiom`
- **DB:** `MistakeLog` model reserved for server sync (incremental wiring TBD)

### Progress Store (`lib/progress-store.ts`)
- `currentDay` 1–30, per-day completion metadata
- **DB:** `Progress` model on server (sync TBD)

---

## Persistent Memory (Neon + Prisma)

| Model | Role |
|-------|------|
| `User` | Profile: language, gender, ageRange, purpose, goal, optional `relocationDate`, flags |
| `Vault` | `encryptedKeys` JSON (AES-GCM ciphertexts for provider keys) |
| `MistakeLog` | Per-user mistake rows (normalized) |
| `Progress` | `currentDay`, `streak`, `completedScenarios` JSON |
| `Account`, `Session`, `VerificationToken`, `Authenticator` | NextAuth v5–style tables for future adapter / passkey registration server-side |

**Commands:** `npx prisma generate`, `npx prisma db push` (or migrations in production)

---

## API Routes (Security Summary)

| Route | Auth | Notes |
|-------|------|------|
| `POST /api/auth/session` | Public | Sets HTTP-only cookie after `credentialId` |
| `GET /api/auth/session` | Cookie | Returns `{ authenticated, userId }` |
| `GET/POST /api/profile` | Cookie | User id from JWT only; vault encrypted on write |
| `POST /api/session/generate` | Cookie | Resolves Gemini key: body → vault → `GEMINI_API_KEY` |
| `POST /api/tts` | Public | Uses `GOOGLE_API_KEY` / `GOOGLE_CLOUD_API_KEY` / `TEXT_TO_SPEECH_API_KEY` |

---

## The 30-Day Curriculum (Relocation-First)

Weekly themes in `lib/curriculum.ts` (titles/scenarios evolve; `focusArea` labels map to relocation tracks):

| Week | Focus | Pace | Themes (summary) |
|------|-------|------|------------------|
| **1** | Arrival essentials | Slow | Housing adjacency, groceries, SIM, orientation, emergencies |
| **2** | Bureaucracy | Moderate | Registration, bank, post office, utilities, appointments |
| **3** | Social roots | Natural | Neighbors, schools, community, small talk, belonging |
| **4** | Professional / deep life | Faster | Work culture, contracts, long-term planning, stress scenarios |

Each `DayTheme` includes: `title`, `theme`, `keywords` (per language), `scenario`, `audioComplexity`, `focusArea`.

---

## Voice & Media

### TTS (`/api/tts`)
- Google Cloud **Text-to-Speech** `v1/text:synthesize`
- Voice **fallback chains** per language (Neural2 → WaveNet → Standard)
- `speakingRate`: numeric (e.g. 0.85 for elderly) or complexity label; clamped to API limits
- Missing key → **503** / **502** on failure; client falls back to `speechSynthesis` where needed

### STT
- **Web Speech API** in browser; `network` / `no-speech` / `aborted` treated as non-fatal (no console spam)

### Lesson generation (Gemini)
- Model: `gemini-1.5-flash` via Generative Language API
- Prompt includes: `userGoal`, `gender`, `ageRange`, `purpose`, day theme, mistakes slice
- Response: JSON array of **15** segments; validated structure with phases

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `AUTH_SECRET` | Secret for signing session JWT (long random string) |
| `VAULT_ENCRYPTION_KEY` | Secret for AES-256-GCM vault encryption |
| `GOOGLE_API_KEY` | Cloud Text-to-Speech (primary) |
| `GOOGLE_CLOUD_API_KEY` | Alias read by TTS route |
| `TEXT_TO_SPEECH_API_KEY` | Alias read by TTS route |
| `GEMINI_API_KEY` | Server fallback for lesson generation when BYOK/vault empty |

**Local:** use `.env` or `.env.local` (both gitignored). **Production:** set in host (e.g. Vercel) — never commit.

---

## Accessibility & Ethics

- High contrast, large targets, ARIA on driving/parked controls
- Driving mode avoids relying on reading the screen for lesson content
- No punitive "Wrong!" audio; mistakes logged for spaced review

---

## Future Considerations

1. **Full sync:** Push/pull `mistake-store` + `progress-store` + streak with `MistakeLog` / `Progress` / `User` after each session
2. **NextAuth + WebAuthn adapter:** Use Prisma `Authenticator` / `Account` for server-verified passkeys
3. **Offline mode:** Cache generated lessons / TTS blobs
4. **CarPlay / Android Auto**
5. **Settings page:** Key management UI linked from dashboard

---

## Implementation Checklist

### Phase 1: Auth & Onboarding
- [x] Zero Zero theme, ENTER flow
- [x] Passkey when available; anonymous device session when not
- [x] Extended onboarding: language → identify → life stage → mission → goal → vault
- [x] Server session cookie + profile persistence

### Phase 2: Command Center & Session
- [x] Dashboard, safety toggle, session timer
- [x] Driving mode (`MISSION: DAY X`, mic, YOUR TURN)
- [x] Parked mode, recap, relocation tips block
- [x] SessionPlayer FSM, prefetch, voice commands

### Phase 3: Curriculum & AI
- [x] Relocation-first 30-day map
- [x] `/api/session/generate` (Gemini + template fallback, personalization)
- [x] `/api/tts` with robust voice fallbacks
- [x] `GEMINI_API_KEY` server fallback

### Phase 4: Data & Production
- [x] Prisma schema + Neon wiring
- [x] Encrypted vault server-side
- [ ] End-to-end mistake + progress sync after every session
- [ ] NextAuth v5 + passkey adapter (optional)
- [ ] Settings / key validation UI
- [ ] Error boundaries, offline strategy
- [ ] CarPlay / AA
