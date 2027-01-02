# Architecture

How the Gibi Gubae app is built. For the server side, read the [backend architecture](https://github.com/4kiloGG/backend_service/blob/dev-main/docs/architecture.md).

## The layers

```mermaid
flowchart TD
  S[Screen in app/] --> H[Hook in hooks/]
  S --> C[Components]
  H --> Q[React Query cache]
  Q --> V[Service in services/]
  V --> Z[Zod schema checks the answer]
  V --> A[services/api/client.ts]
  A -->|HTTPS| B[Backend API]
```

| Layer | Does | Doesn't |
| --- | --- | --- |
| Screen (`app/`) | Puts components together, handles navigation | Call `fetch` |
| Hook (`hooks/`) | Loads and changes data, and says what is loading or failed | Draw anything |
| Service (`services/`) | One function per endpoint, returning typed data | Keep state |
| Component (`components/`) | Draws what it is given | Know about endpoints, if it is a primitive |

To follow a feature, start at its screen. For example: `app/(main)/hub/register-course.tsx` → `hooks/useCourseRegistration.ts` → `services/course-runs.ts` → `schemas/course-runs.ts`.

Some older screens still call a service directly and keep the result in `useState`. Use a hook with React Query for anything new.

## Screens

Expo Router turns each file in `app/` into a screen. Folders in brackets group screens and don't appear in the address.

| Folder | Holds |
| --- | --- |
| `app/index.tsx` | Welcome |
| `app/(auth)/` | Login, sign-up, password reset, pending approval |
| `app/(onboarding)/` | Complete your profile |
| `app/(main)/` | The five tabs: Home, Events, Community, Hub, More |
| `app/(main)/hub/` | The student's courses, attendance, scorecard, family |
| `app/(main)/(admin)/` | Staff tools, opened from More → Admin Dashboard |

- The tab bar is `components/navigation/MainTabBar.tsx`. Announcements and notifications are screens in the same group without a tab of their own.
- `app/(main)/_layout.tsx` draws the strip under the status bar, so screens inside the tabs must not add a top inset.
- Use a route for every page. A page drawn through a state flag can't be left with the back button.

## Who sees what

`hooks/useAuthGate.ts` is the only place that decides where a person belongs:

```mermaid
flowchart TD
  A{Signed in?} -->|no| L[Login or Welcome]
  A -->|yes| B{Account status}
  B -->|pending, rejected, disabled| P[Pending approval]
  B -->|graduated| M[Main app, read only]
  B -->|active| C{Profile complete?}
  C -->|no| O[Complete profile]
  C -->|yes| M2[Main app]
```

Staff screens are guarded by `app/(main)/(admin)/_layout.tsx` using `utils/staff-access.ts`. What each role may do with attendance is in `utils/attendance-permissions.ts`. Both copy the backend's rules so that people don't see buttons that would fail. The backend is what actually protects the data.

## Sign-in and sessions

- `contexts/AuthContext.tsx` keeps the access token, refresh token and profile. Tokens are stored in the phone's secure storage (SecureStore), or in `localStorage` on the web.
- When a request gets a 401, the client renews the token once and repeats the request. Requests that fail together share one renewal.

| Renewal result | The app |
| --- | --- |
| New tokens | Repeats the request |
| Refused | Signs the user out |
| No connection, or a server problem | Keeps the user signed in and shows an error |
| Account no longer active | Shows the pending approval screen |

- **Every request belongs to the session it started in.** If someone signs out and another person signs in, a late answer for the first person is dropped. Keep this in mind when you change `services/api/client.ts`; `startSession` and `sessionOf` do the work.

## Requests and errors

- Use `apiGet`, `apiPost`, `apiPut`, `apiDelete`, `apiRequest` or `apiUpload` from `services/api/client.ts`. Nothing else should call the API.
- Every error arrives as `{ code, message, status }`, with `message` ready to show.
- The backend sends short codes such as `wrong_batch`. Their sentences are in `friendlyMap` in the client, with more for scanning in `utils/attendance-errors.ts` and for course content in `utils/course-errors.ts`. Add the sentence when you start using a new code.

## Cached data

React Query holds everything that comes from the server (`services/cache/queryClient.ts`).

| Setting | Value |
| --- | --- |
| Data counts as fresh for | 1 minute |
| Unused data is dropped after | 5 minutes |
| Retries | Two, and only for a lost connection or a server error |
| Reloads | When the app comes back to the front or the network returns |
| Changes (mutations) | Never retried, and never queued while offline |

- **Keys** live in `services/cache/keys-*.ts` and `queryClient.ts`. Put every filter in the key.
- **After a change**, invalidate the keys it affects. Attendance and events have helpers: `invalidate-attendance.ts` and `invalidate-events.ts`.
- **Long lists** use `hooks/usePagedList.ts`, which follows the backend's `next_cursor`, removes repeats and handles pull-to-refresh.
- Use React context only for what the whole app needs: sign-in, theme and notifications.

## Notifications

- `contexts/ExpoNotificationContext.tsx` asks for permission, registers the phone and handles taps. `contexts/NotificationContext.tsx` holds the list and the unread count.
- `utils/notification-path.ts` turns the backend's links into screens. When the backend sends a new kind of link, add a case there, or the tap leads nowhere.
- Push needs a real build with Firebase set up ([release guide](release.md#first-time-setup)).

## QR codes

- `components/QRScanner.tsx` reads codes and `components/QRCodeGenerator.tsx` shows them.
- Attendance codes change about every 20 seconds, so the phone showing one must be online.
- `run:<id>` is a registration code. Scanning one on the attendance screen registers the student in the course.

## Dates

- The backend sends times in UTC. Send times with an offset too: `utils/datetime.ts`.
- Class times follow the Offering's own timezone: `utils/class-times.ts`.
- Batch and year of study use the Ethiopian calendar: `utils/ethiopian-calendar.ts`.

## Old app versions

The app is shared as a file and doesn't update itself, so people keep old versions for a long time. Ask the backend to add fields, not rename or remove them, and make a new field optional in the schema.

## Testing

| Kind | Where |
| --- | --- |
| Helpers and services | `tests/utils/`, `tests/services/` |
| Hooks | `tests/hooks/` |
| Screens and components | `tests/components/` |
| Rules for the whole code base | `tests/components/PhoneLayout.test.tsx`, `tests/theme-contrast.test.ts` |

Jest replaces the camera, push, secure storage and NativeWind with stand-ins. It can't tell you that a screen looks right or that scanning works.

## Known gaps

- Blog and forum comments show no author names; the backend sends only ids.
- A father or mother has no screen to answer a leave request.
- Create Run and Extend have placeholders instead of labels, and a new offering starts on Monday 09:00.
- Nothing tells people that a newer version of the app is available.
- No automated test runs on a real device.
- Leftovers that can be removed: `components/composite/CommentSystem_backup.tsx`, `constants/Colors.ts`, and the `react-native-mmkv` package, which no code imports.
