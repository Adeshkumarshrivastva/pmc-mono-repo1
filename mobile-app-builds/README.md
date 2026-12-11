# pmcapp — mobile app builds

## Current: `pmc-app-lan-test-2026-08-26_1247.apk` — LAN dev-server build

This is a signed release build of the `pmcapp` mobile app (source:
`Main-app/pmc-app/pmcapp`) that points at **this dev machine's own local
servers** over LAN, not production — `apps/landing-page/public/app-release.apk`
(served from the website's "Get the App" button) is a copy of this file.

**Why LAN, not production:** production (`https://positivemindcare.com`) is
running an older deploy of `pmc-mono-repo` that predates the public-read
access-control fix for `services`/`home`/`events`, and predates the
`news`/`souvenirs` collections entirely (confirmed via direct API checks:
`services`/`home`/`events` → 403, `news`/`souvenirs` → 404, `blog` → 200).
Those fixes exist only in this working tree — never committed/pushed/deployed
(no AWS/SST credentials available in this environment to do that deploy).
Until someone deploys `pmc-mono-repo` to production, a production-pointing
build would only show Blog data; everything else would be blank/erroring.

- `src/config/env.ts` has `USE_LAN_DEV_SERVERS_IN_RELEASE_BUILD = true` and
  `LAN_HOST = '192.168.1.6'` (this machine's current LAN IP — update both if
  it changes), so `API_BASE_URL` / `LANDING_PAGE_BASE_URL` resolve there
  instead of production.
- **Requires**: this machine's `apps/server` (port 4000) and
  `apps/landing-page` (port 3001) dev servers running, and the test device on
  the same WiFi network as this machine.
- `android/app/src/main/res/xml/network_security_config.xml` whitelists
  cleartext (plain HTTP) traffic to `192.168.1.6` — keep this in sync with
  `LAN_HOST` too. Android blocks cleartext by default on release builds
  (targetSdk 28+); forgetting to update this file after changing `LAN_HOST`
  is exactly what broke the `1651` build below.
- Still signed with the React Native **debug keystore**, not a Play Store
  key (see `android/app/build.gradle` → `signingConfigs`). Fine for direct
  APK distribution off the website; replace with a real release keystore
  before publishing to the Play Store (see
  https://reactnative.dev/docs/signed-apk-android).
- Rebuild with: `cd pmc-app/pmcapp/android && ./gradlew assembleRelease`,
  then copy `android/app/build/outputs/apk/release/app-release.apk` to both
  this folder (with a new timestamp) and
  `apps/landing-page/public/app-release.apk`.
- **Once production is deployed with the current fixes**: flip
  `USE_LAN_DEV_SERVERS_IN_RELEASE_BUILD` back to `false` in `env.ts`, rebuild,
  and this build becomes a normal production build again (no dev machine
  needed) — same as the `1126` build below was intended to be.

## Older builds — do not distribute

- `pmc-app-release-2026-08-26_1126.apk` — points at **production**, which is
  still missing the fixes described above, so Services/Package/Events/News/
  Souvenir won't show data in this build. Superseded by the LAN build above
  until production is redeployed.
- `pmc-app-lan-test-2026-08-19_1651.apk` — **broken**, OTP requests failed on
  a real device (cleartext HTTP blocked on release builds, targetSdk 28+).
- `pmc-app-lan-test-2026-08-19_1721.apk` — fixed the cleartext issue for the
  LAN IP current at the time (`10.186.64.80`), since superseded when the LAN
  IP changed to `192.168.1.6`.

Kept around for reference only — the current LAN build above supersedes all
of these for real device testing and for the website download button.
