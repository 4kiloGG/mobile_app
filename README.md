# Gibi Gubae app

The Android app of a university fellowship: courses, attendance by QR code, events, families, a blog and forum, a resource library and notifications, plus the staff tools for running them.

Built with Expo (React Native) and TypeScript. All data comes from the [backend API](https://github.com/4kiloGG/backend_service); the app has no other data source and holds no secret keys.

## Documentation

| Read this | To find out |
| --- | --- |
| [Architecture](docs/architecture.md) | Screens, sign-in, requests, cached data, notifications, staff access |
| [Design system](docs/design-system.md) | Colours, text, components, accessibility and what only breaks on a real phone |
| [Release guide](docs/release.md) | Building the APK and sharing it on Telegram |
| [Code guide](CODE_GUIDE.md) | How we write code here |
| [Glossary](https://github.com/4kiloGG/backend_service/blob/dev-main/GLOSSARY.md) | What Batch, Course Run, Offering and the other project words mean |
| [Roles and permissions](https://github.com/4kiloGG/backend_service/blob/dev-main/docs/roles-and-permissions.md) | Who can do what |
| [Decision log](https://github.com/4kiloGG/backend_service/blob/dev-main/docs/open-decisions.md) | What was decided for both the app and the backend |

`docs/courses_ux_redesign.md` and `docs/course_modularization/` are older plans, kept for history.

## Run it locally

You need Node.js 20 and, for Android, [Android Studio with an emulator or a phone](https://docs.expo.dev/get-started/set-up-your-environment/).

**1. Start the backend** on your computer by following its [README](https://github.com/4kiloGG/backend_service#run-it-locally). Don't develop against the live server: real students use it.

**2. Install the packages**

```bash
npm ci --legacy-peer-deps
```

**3. Create `.env`** with the backend's address. This is the only setting the app needs.

| Where the app runs | `EXPO_PUBLIC_API_BASE_URL` |
| --- | --- |
| Web browser | `http://localhost:8000` |
| Android emulator | `http://10.0.2.2:8000` |
| Phone on the same Wi-Fi | `http://<your computer's IP address>:8000` |
| Phone connected by USB | `http://localhost:8000`, after `adb reverse tcp:8000 tcp:8000` |

Anything named `EXPO_PUBLIC_...` ends up readable inside the app, so never put a secret there.

**4. Start the app**

```bash
npx expo run:android   # builds and installs the development app; needed the first time
npm start              # afterwards, while no native package has changed
npm run web            # quick look in a browser; no camera or push
```

Expo Go doesn't work for this project, because it uses native packages that Expo Go lacks. After pulling a change that adds a native package, run `npx expo run:android` again.

**5. Sign in** with a demo account from the backend's `scripts/seed_demo_users.py`.

## Test

```bash
npx tsc --noEmit                          # types
npx jest --ci --runInBand --forceExit     # tests
```

CI runs both on every pull request into `dev` or `main`.

## Contribute

1. Branch from `dev` and open the pull request into `dev`. Nobody pushes to `dev` or `main` directly.
2. Add a test for every change in behaviour.
3. Try your change on an Android phone or emulator. The tests and the web version miss [several kinds of bug](docs/design-system.md#only-breaks-on-a-real-phone).
4. Update the document your change makes wrong.
5. Never commit `.env`, `google-services.json` or keys. This repository is public.

`main` is the released version. It changes only through a release pull request that a teammate approves.

## Where things are

```
app/            one file per screen (Expo Router)
components/     primitives (Button, Typography ...), forms, and larger pieces in composite/
contexts/       who is signed in, theme, notifications
hooks/          data loading and shared screen logic
services/       calls to the API, one file per feature; api/client.ts sends them
  cache/        cache settings and the keys of cached data
schemas/        response and form shapes (Zod)
theme/          colours, spacing, text sizes
utils/          small helpers: dates, Ethiopian calendar, permissions, error texts
tests/          Jest tests
```
