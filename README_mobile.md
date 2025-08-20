# Mobile App (Expo)

## Quick Start
1. Install dependencies
2. Set env vars
3. Run metro server

```bash
npm install
npm run start
```

## Environment Variables
Create `.env` (already added) with public values only:
```
EXPO_PUBLIC_API_BASE_URL=https://backend-service-0duc.onrender.com
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLIC_KEY
```
Prefix must be `EXPO_PUBLIC_` to be embedded. Never add secrets (service role keys) here.

## Testing
Run watch mode:
```bash
npm test
```
CI mode:
```bash
npm run test:ci
```

## Architecture Highlights
- Expo Router route groups `(auth)` and `(main)` for guarded navigation.
- Fetch-based API client with error normalization.
- Zod schemas for form validation (login & registration).
- Primitives (`Button`, `TextField`, `Typography`, `Card`, `SocialButton`) for consistent styling.
- AuthContext handles token persistence (SecureStore), hydration, signIn/signOut.

## Adding a New Form
1. Create schema in `schemas/` with Zod
2. Build UI using primitives
3. Validate via `.safeParse()` before network
4. Write tests (error + success)

## Adding a New Service
Create `services/<feature>.ts` and use `apiGet/apiPost` from `services/api/client`.

## Future Enhancements
- Token refresh / silent reauth
- TanStack Query for server state
- E2E via Detox

---
Keep style tokens DRY, prefer composition, and update the code guide when introducing new patterns.
