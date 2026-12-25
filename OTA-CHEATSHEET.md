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

## Build once per channel (native build includes the update client)
```bash
eas build --profile preview --platform ios       # internal test build
eas build --profile production --platform all    # store build
```

## Ship a JS/UI/animation fix over the air (no store review)
```bash
eas update --branch preview --message "fix home wheel"       # testers on preview
eas update --branch production --message "fix home wheel"    # store users
```
Users get it on next app load (checkAutomatically: ON_LOAD).

## Rules that matter
- OTA only ships JS/assets. New native module, permission, icon, or SDK
  upgrade = new native build + store submission.
- runtimeVersion policy is `appVersion`: bump `version` in app.json for every
  native release, or old builds will receive incompatible updates.
- Branch = channel mapping: preview build listens to `preview`,
  production build listens to `production`. Keep them separate.
- Rollback: `eas update --branch production --message "rollback"` after
  reverting code, or republish a previous update from the EAS dashboard.
- Check what users are running: `eas update:list --branch production`
