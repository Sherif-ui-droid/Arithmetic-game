# Arithmetic Rush

An offline-first, responsive arithmetic game built with React, TypeScript and Vite. It includes five difficulty levels, four game modes, local records, a PWA, and optional Supabase auth/leaderboards.

## Requirements

- Node.js 20.19+ (or 22.12+) and npm
- A current browser for local play

## Install and run

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Game play and personal records work without an account or network connection. Records, sound preference, difficulty and mode are stored in this browser's `localStorage`; clearing browser data clears those records.

## Tests and production build

```bash
npm test
npm run build
npm run preview
```

The build creates the deployable static website in `dist/`. Deploy that directory to any HTTPS static host with SPA fallback to `index.html`. The Vite PWA plugin generates the service worker and web manifest; it caches the app shell for offline play. HTTPS (or localhost) is required for service workers and installation.

## Project structure

```text
src/
  App.tsx                 Screen flow, controls, authentication and leaderboard
  components/
    HomeScreen.tsx        Difficulty and mode selection
    GameScreen.tsx        Timer, question, answer input and combo UI
  styles.css              Responsive dark competitive-game UI
  game/
    config.ts             Shared difficulty and mode metadata
    questions.ts          Difficulty-based question generation and answer checking
    scoring.ts            Modes, combo multipliers, and points
    storage.ts            Local preferences and persistent records
    storage.test.ts       Record separation and preference persistence tests
    sound.ts              Short Web Audio feedback
    questions.test.ts     Question validity, answer, and scoring tests
  services/
    supabase.ts           Optional cloud service client
public/
  icon.svg                Scalable app mark
  icon-192.png            PWA icon
  icon-512.png            PWA and maskable icon
  apple-touch-icon.png    iOS home-screen icon
supabase/
  schema.sql              Leaderboard table, policies, and bounded score RPC
capacitor.config.ts       Native app identity and web output configuration
vite.config.ts            Build and PWA configuration
```

## PWA and app icon

The web manifest is configured in `vite.config.ts`; `npm run build` emits the manifest and service worker. SVG and PNG icons include standard, maskable, and Apple touch sizes. The manifest theme/background colors provide the browser's standalone launch screen; Capacitor's splash screen is configured with a matching dark background. Before store submission, generate the full platform-specific icon and splash sets from `public/icon.svg` (for example, using `@capacitor/assets`) and validate them on real devices. Browser PWA installation is available from the browser's install menu on supported platforms.

## Optional Supabase backend

1. Create a Supabase project and enable email/password authentication. Configure the desired email-confirmation and password policies in Supabase Auth.
2. Run `supabase/schema.sql` in the project's SQL editor. The leaderboard is public-read; score writes are restricted to an authenticated `submit_score` RPC. Personal statistics and preferences use a separate row protected by per-user RLS, with personal-best merges on updates. No email addresses are exposed in leaderboard rows.
3. Copy `.env.example` to `.env.local`, fill in the project URL and anon key, then restart Vite:

   ```text
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-public-anon-key
   ```

4. Use the leaderboard screen to create an account or sign in. Signed-in completed runs are submitted to the cloud leaderboard; personal records and preferences sync across devices. Local play and local records remain available if the service is not configured or reachable.

**Ranked-play security:** the included RPC applies useful server-side bounds and account-level write controls, but a browser client can still forge a plausible bounded result. Do not market this starter submission path as cheat-proof or use it for prizes. For a public competitive launch, move question issuance and run verification to a trusted Edge Function: issue server-generated questions with signed, expiring run tokens, replay each answer/timestamp server-side, calculate score on the server, and only then insert a leaderboard row. Never put a service-role key in this frontend.

## Android and iOS packaging

Capacitor is configured with app ID `com.arithmeticrush.app` and web output `dist/`. After installing dependencies:

```bash
npm install
npx cap add android
npx cap add ios
npm run cap:sync
npm run cap:android
npm run cap:ios
```

iOS builds require macOS with Xcode; Android builds require Android Studio and the Android SDK. In each native project, set store-specific signing, bundle/version numbers, privacy disclosures, notification/orientation choices and launch assets. Generate the required PNG icon and splash-screen sets before release; validate VoiceOver/TalkBack, safe areas, audio behavior, offline launch, and gameplay on physical devices. Submit iOS builds through App Store Connect/TestFlight and Android builds through Play Console internal testing before production release.

Capacitor packaging is a native web container, not an automatic store approval. Store certificates, screenshots, privacy labels, legal policies, domain/DNS and Supabase project credentials are deployment-specific and are intentionally not included in source control.

## Gameplay notes

- Timed modes use an absolute `Date.now()` deadline, so delayed intervals do not extend the 120-second run.
- Division generators construct whole-number quotients. Decimal/percentage questions specify two-decimal rounding where needed; answers are checked against that rounded value.
- Classic and Speed Rush permit retries; Sudden Death and Endless end on the first incorrect submission.
- Base points scale with difficulty (Beginner starts at one point); combos multiply the base, Sudden Death doubles it, and Speed Rush adds a response-time bonus.
- Endless has no timer. Completed runs update local game totals; quitting an active run abandons it without saving or submitting a score.
- Personal bests are stored for every difficulty/mode combination, plus difficulty-wide and mode-wide summaries.
- On each device, the selected difficulty, mode and sound preference are saved locally.
