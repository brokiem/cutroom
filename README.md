# Cutroom

A public-to-browse, curator-only-to-edit music library for video editors. Runs entirely in the browser on GitHub Pages and Firebase.

## Local development

Local development runs against the Firebase Emulator Suite (`demo-cutroom`) so no production credentials are needed.

```bash
npm install
npm run dev
```

This starts the Auth (`9099`) and Firestore (`8080`) emulators, runs `scripts/seed.ts --if-empty` to create the demo curator account (leaving the library empty), and starts the Vite dev server on `http://localhost:5173`.

- **Demo curator login:** `curator@cutroom.local` / `cutroom123`
- **Emulator UI:** `http://localhost:4000`

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Firebase emulators, seed if empty, and launch Vite |
| `npm run seed` | Ensure the demo curator account exists in the local emulator |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run build` | Type check and build to `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run deploy:rules` | Deploy `firestore.rules` and `firestore.indexes.json` |

## Production setup

1. Copy `.env.example` to `.env.production` (or set the same `VITE_*` variables in GitHub **Settings → Secrets and variables → Actions → Variables**).
2. Deploy Firestore security rules and indexes:
   ```bash
   npm run deploy:rules
   ```
3. In Firebase Console → Firestore Database, add an `admins/{uid}` document for each curator account's Auth UID.
4. Push to `main` to deploy via [.github/workflows/deploy.yml](.github/workflows/deploy.yml).
