# OTA (EAS Update) Cheat Sheet — Flipbook Cleaner

Already done in code (nothing linked yet):
- `expo-updates` installed in package.json → run `npm install`
- app.json: `runtimeVersion: appVersion`, `updates.url` + `extra.eas.projectId`
  are placeholders `REPLACE_WITH_EAS_PROJECT_ID`
- eas.json: channels development / preview / production

## One-time setup (you run these)
```bash
npm install
npm i -g eas-cli        # or use npx eas-cli@latest everywhere below
eas login               # your Expo account
eas init                # creates/links the EAS project, writes the real projectId
eas update:configure    # fills updates.url automatically
```
After `eas init`, check app.json — placeholders should be replaced with the real ID.

## Store builds
Built by fastlane in GitHub Actions, not by EAS Build. See [docs/RELEASE.md](docs/RELEASE.md).
Every such build listens to the `production` channel, set in app.json under
`updates.requestHeaders`. The channels in eas.json apply only if you use `eas build`.

## Ship a JS/UI/animation fix over the air (no store review)
```bash
eas update --channel production --environment production --message "fix home wheel"
```
Or run the "OTA update" workflow on GitHub, which does the same.
Users get it on next app load (checkAutomatically: ON_LOAD).

## Rules that matter
- OTA only ships JS/assets. New native module, permission, icon, or SDK
  upgrade = new native build + store submission.
- runtimeVersion policy is `appVersion`: bump `version` in app.json for every
  native release, or old builds will receive incompatible updates.
- Rollback: `eas update:rollback`.
- Check what users are running: `eas update:list --branch production`
