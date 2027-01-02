# Release guide

The app is an Android APK that the team shares on Telegram. It isn't in any app store, by [decision](https://github.com/4kiloGG/backend_service/blob/dev-main/docs/adr/0008-apk-on-telegram.md). iPhone users will get a separate Telegram mini app later.

## First-time setup

Someone with access to the Expo account `4kilogg` does this once.

1. **Firebase file.** Push on Android needs `google-services.json` for the package `com.gibigubae.mobile_app`. It isn't in the repository, so store it in Expo as a file variable named `GOOGLE_SERVICES_JSON`. Without it the build fails.
2. **Firebase key.** Upload the service account key for push (FCM V1) to the Expo project. Without it the app works but no push arrives. [Expo's guide](https://docs.expo.dev/push-notifications/fcm-credentials/)
3. **Signing key.** Expo creates it with the first build and keeps it. Don't reset it: Android refuses an update signed with another key, and everyone would have to uninstall first. Download a copy with `eas credentials` and keep it somewhere safe and private.

## Before each release

- [ ] The backend release is live, with its migrations
- [ ] CI passes on `dev`
- [ ] `version` in `app.config.js` is raised, so people can say which version they have
- [ ] The release pull request from `dev` into `main` is approved and merged

## Build

```bash
git switch main && git pull
npm ci --legacy-peer-deps
npx eas-cli login
npx eas-cli build -p android --profile preview
```

Expo builds it on its own servers and gives you a link to the APK. The `preview` profile in `eas.json` makes an installable file that uses the live server, `https://backend-service-0duc.onrender.com`. The `production` profile makes a store bundle, which can't be installed from Telegram.

## Check the APK

Install it on two real Android phones, over the previous version if there is one. Then run the "Must pass" part of the [test plan](https://github.com/4kiloGG/backend_service/blob/dev-main/docs/guides/test-plan.md). At the least:

- [ ] It installs and is called "Gibi Gubae"
- [ ] You are still signed in after an update
- [ ] One phone shows a class QR and the other checks in with it
- [ ] A notification arrives with the app closed, and opens the right screen
- [ ] A recording plays

## Share it

Post the file in the Telegram group with the version, what changed, and the [student guide](https://github.com/4kiloGG/backend_service/blob/dev-main/docs/guides/student-guide.md). People install it over the old version and keep their account. Android asks them to allow installing from Telegram the first time.

Then set two values on the live backend in Render, so older copies of the app show "A new version is out" on the home page:

- `APP_LATEST_VERSION`: the version you just shared, such as `1.1.0`. It must match `version` in `app.config.js`.
- `APP_DOWNLOAD_URL`: the link to the Telegram post.

Share files only in the official group, and tell people not to install copies from anywhere else.

## If a release is bad

Delete the file from the group, fix the problem, raise the version and share a new APK. Don't send people back to an older file: Android may refuse it, and the backend may have moved on.

## App identity

| | |
| --- | --- |
| Name | Gibi Gubae |
| Android package | `com.gibigubae.mobile_app`. Never change it, or phones will treat it as another app |
| Link scheme | `mobile` |
| Expo project | `4kilogibigubae`, owner `4kilogg` |
| Permissions removed on purpose | Microphone, draw over other apps |

Name, icon, permissions and package are in `app.config.js`.

## If the app goes to a store later

That needs a newer Expo version for Google's Android requirement, account deletion in the app and on a web page, a privacy policy, a 1024 by 1024 icon and developer accounts.
