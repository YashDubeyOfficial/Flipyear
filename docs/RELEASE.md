# Release guide

| You changed | Use this workflow |
| --- | --- |
| JavaScript, styles or images | **OTA update** (no store review) |
| A native library, permission, icon, app name or Expo version | **Store release**, after raising `version` in `app.json` |

Run both from [GitHub Actions](https://github.com/YashDubeyOfficial/Flipyear/actions): choose the
workflow, then **Run workflow**. Nothing runs by itself on a push.

## What you need to do

Do step 1 now if you like, since it's free. Steps 2 and 3 need the store accounts.

Every secret below goes in
[repository secrets](https://github.com/YashDubeyOfficial/Flipyear/settings/secrets/actions)
under the exact name shown. **This repo is public, so never commit a real key.**

### 1. Link EAS Update (free Expo account)

```bash
npx eas-cli@latest login
```

```bash
npx eas-cli@latest init
```

1. Check `app.json`. Both `REPLACE_WITH_EAS_PROJECT_ID` placeholders must now be your project ID.
   If `updates.url` still has the placeholder, put the ID there yourself: `https://u.expo.dev/<ID>`.
   Keep `requestHeaders` as it is.
2. Create the channel that store builds listen to:

   ```bash
   npx eas-cli@latest channel:create production
   ```

3. Create a token at [expo.dev/settings/access-tokens](https://expo.dev/settings/access-tokens) and
   save it as the secret `EXPO_TOKEN`.
4. Commit and push `app.json`.

This must be done **before the first store build**. Users on a build without it can never get OTA
updates, so the Store release workflow stops if the placeholder is still there.

### 2. App Store

1. Join the [Apple Developer Program](https://developer.apple.com/programs/enroll/).
2. Register the App ID `com.yashdubey.flipbookcleaner` under
   [Identifiers](https://developer.apple.com/account/resources/identifiers/list).
3. Create the app in [App Store Connect](https://appstoreconnect.apple.com/apps) with that ID.
4. In App Store Connect, open **Users and Access > Integrations** and create a **Team Key** with the
   **Admin** role. The `.p8` file can be downloaded only once.
5. Create a second GitHub repo that is **private** and empty, such as `flipyear-certificates`. It
   will hold your encrypted signing certificate.
6. Create a [fine-grained token](https://github.com/settings/personal-access-tokens) for that private
   repo only, with **Contents: Read and write**.
7. Add these secrets:

   | Secret | Value |
   | --- | --- |
   | `ASC_KEY_ID` | Key ID, shown next to the key |
   | `ASC_ISSUER_ID` | Issuer ID, shown above the key list |
   | `ASC_KEY_P8` | The whole text of the `.p8` file |
   | `APPLE_TEAM_ID` | From [Membership details](https://developer.apple.com/account#MembershipDetailsCard) |
   | `MATCH_GIT_URL` | HTTPS address of the private repo |
   | `MATCH_GIT_TOKEN` | The token from step 6 |
   | `MATCH_PASSWORD` | A strong password you make up. Keep a copy in your password manager |

8. Create the certificate, once, on your Mac. Copy `credentials/credentials.env.example` to
   `credentials/credentials.env`, fill in the Apple part, save the key as `credentials/AuthKey.p8`,
   then run:

   ```bash
   bundle install
   ```

   ```bash
   bundle exec fastlane ios certificates
   ```

   Run the same command again when the certificate expires, which is after a year.

### 3. Play Store

1. Create a [Play Console](https://play.google.com/console/signup) account and create the app.
2. Create the upload key. It asks you to make up a password:

   ```bash
   keytool -genkeypair -v -keystore credentials/release.keystore -alias upload -keyalg RSA -keysize 2048 -validity 10000
   ```

   Back up this file and its password somewhere safe.
3. Copy the key as text, ready to paste into a secret:

   ```bash
   base64 -i credentials/release.keystore | pbcopy
   ```

4. Create a service account and its JSON key by following
   [fastlane's Google setup](https://docs.fastlane.tools/getting-started/android/setup/#collect-your-google-credentials),
   then invite its email under **Users and permissions** in Play Console with release permissions for
   this app.
5. Add these secrets:

   | Secret | Value |
   | --- | --- |
   | `ANDROID_KEYSTORE_BASE64` | The text from step 3 |
   | `ANDROID_KEYSTORE_PASSWORD` | The password you made up |
   | `ANDROID_KEY_ALIAS` | `upload` |
   | `ANDROID_KEY_PASSWORD` | The same password |
   | `PLAY_SERVICE_ACCOUNT_JSON` | The whole text of the JSON file |

6. **The first upload is by hand.** Run Store release with `android` and `build-only`, download
   `android-bundle` from the finished run within a day, and upload it in Play Console under
   **Testing > Internal testing**. Later uploads are automatic.

New personal accounts must also run a
[closed test with at least 12 testers for 14 days](https://support.google.com/googleplay/android-developer/answer/14151465)
before Google allows a public release. Plan for it.

## Store release options

| Destination | iPhone | Android |
| --- | --- | --- |
| `build-only` | Builds and signs, uploads nothing | Same, and keeps the bundle for download |
| `testing` | TestFlight | Internal testing, as a draft |
| `store` | Creates the App Store version and uploads the build | Production, as a draft |

Nothing goes public by itself. For iPhone, pick the build in App Store Connect and press **Submit for
Review**. For Android, review the draft in Play Console and roll it out.

After the Android app is live, you can skip the draft step for internal testing: add a repository
**variable** (not a secret) called `PLAY_INTERNAL_STATUS` with the value `completed`.

Build numbers are set automatically. You only change `version` in `app.json`.

## OTA rules

- Updates reach only users on the same `version`. If `version` is `1.1.0`, users still on `1.0.0`
  don't get them.
- After adding or upgrading anything native, raise `version` and do a store release first. Otherwise
  the update can crash the app for people on the old build.
- Users get an update on the launch after it downloads.
- To undo an update:

  ```bash
  npx eas-cli@latest update:rollback
  ```

## Before you submit

### Fix in the app first
- [ ] The Pro screen shows "Not wired yet". Connect real purchases or hide it.
- [ ] Create Video shows "Export coming next". Finish it or hide it.
- [ ] Replace the app icon and splash logo. They are still Expo's default ones, on both phones.
- [ ] Settle the app name and ID. `com.yashdubey.flipbookcleaner` can't change after the first upload.

### Both stores
- [ ] Read [PRIVACY.md](../PRIVACY.md) and make it yours. It's a draft, not legal advice. Add your
      name or company as it appears in the store, and a contact address.
- [ ] Privacy policy link: `https://github.com/YashDubeyOfficial/Flipyear/blob/main/PRIVACY.md`.
      If you make this repo private, host the page elsewhere and change `src/lib/links.ts`.

### App Store Connect
- [ ] **App Privacy:** choose "Yes, we collect data". Add **Device ID** (App Functionality, Analytics)
      and **Crash Data** (App Functionality). Not linked to identity, not used for tracking. This is
      for EAS Update. Photos stay on the phone, so they aren't "collected".
- [ ] **Export compliance:** you'll be asked about encryption on each build. The app's own code adds
      none beyond standard HTTPS, but the answer is yours to give.
- [ ] **Review notes**, suggested: "The app needs photo library access to build flipbooks and suggest
      clean-up. It also works with selected photos only. Everything is processed on the device."

### Play Console
- [ ] **Photo and video permissions declaration** (App content). Suggested answer: "Flipbook Cleaner's
      core function is managing the user's whole photo and video library. It shows every photo by year
      and month and finds screenshots, similar shots and long videos to delete. The Android photo picker
      only returns items the user picks one by one, so it can't show the full library or find items to
      clean up." Google decides whether the app qualifies.
- [ ] **Data safety:** data is collected, encrypted in transit and not shared. Add **Device or other
      IDs** (App functionality, Analytics) and **Crash logs** (Analytics). Both required.
- [ ] A short screen recording of the permission pop-up and clean-up flow helps if Google asks for proof.

The privacy answers come from
[Expo's store declarations page](https://docs.expo.dev/eas-update/store-privacy-declarations/). Update
them if you add analytics, ads or purchases.
