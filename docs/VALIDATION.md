# Validation record — 19 December 2026

The owner applied the SQL migration to the existing project. The checks below
include the live public API. Device installation and staff entry still require
the actual phone and the employee session.

## Passed

- **102/102 Node tests**, zero failures or skipped tests. Coverage includes the
  existing navigation/GPS/camera state, shared public-data pagination and cache,
  staff access gates, actual desktop DOM behavior with mocked server responses,
  registry markers, catalogue/passports, and the SQL migration in PGlite.
- The PostgreSQL fixture applies the migration twice, verifies publication and
  role boundaries, preserves existing plant RLS, exercises revision conflicts,
  rejects invalid coordinates/images/prices, and proves rollback when unexpected
  catalogue policies or anonymous base-table grants exist.
- The desktop DOM tests verify failed/server-confirmed saves, public/private
  separation, logout cleanup, delayed responses, concurrent edit rejection, and
  import retries after interruption or lost acknowledgement.
- Full mobile DOM smoke initializes the actual visitor/map/scene scripts,
  displays all four sections, reconciles shared records, selects real trees,
  clears deleted destinations and starts no GPS merely because data refreshed.
  First-load failure messages distinguish pending activation, refused access
  and network failure. Canvas and layout dimensions were simulated.
- **43/43 Java native network-policy checks** against the class used by Android.
- Android source compiled and assembled using JDK 17, Gradle 8.13, SDK 36 and
  build tools 36.0.0. The final unsigned QA APK passed ZIP integrity and alignment
  checks. Its exact 17-asset whitelist matched the frozen repository byte for byte.
- JavaScript syntax, changed-file whitespace, source asset existence and absence
  of private signing files in the repository were checked.

## Initial unsigned build evidence (before configuring the public key)

Package `uz.tashkentgarden.guide.live`, version code `4`, version `2.0-unified`.
Size: **2,414,670 bytes**. SHA-256:

```text
61b6f43f795a05bd846588a332c471c219f17cfdac7e863729849e7d104fc55a
```

The APK is deliberately **unsigned**. It is excluded from Git and has not been
distributed as an installable update. Official `apksigner` and signing-block
inspection confirmed that it carries no substitute signing identity.

## Configured Android release candidate

The configured release build passed Gradle release lint and assembly.
Android SDK apksigner verified v2 and v3 signatures against the same certificate
as the existing 1.3 APK. The application ID is unchanged and the version code
increases from 3 to 4. The release passed 16 KiB zipalign and CRC checks.
All 17 shared assets match the source, and the two binary ART profiles match
their Gradle outputs. No signing key or password is present in the archive.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| Garden-GPS-2.0.apk | 1,888,858 | `30b10eefa0494a54569fa3386646f134989cd1a8561b4a7222b46748bc766016` |
| Garden-GPS-2.0.zip | 1,820,517 | `76466eec0bb04bb3e04729cffd24b1a19dbf6a519c8e6d534dccfba3527b96c8` |

## Live Supabase activation verified

- SQL Editor returned TBG_OK with zero published passports, zero map points and
  zero active products. These counts exclude drafts and old local records.
- On 19 December 2026, `npm run check:public` verified both public RPCs and the
  expected permission denials on all four direct tables. No staff rows were read.
- The signed APK's embedded configuration and data module were extracted and
  executed with a Node harness. Both RPCs returned HTTP 200, allowed the Android
  WebView origin and produced a live state. No production test records were added.
- The previous static sales catalogue remains in the repository for import.
  Both the dedicated legacy backup and the pre-restore snapshot use local
  records, independent of the current public or staff view.

## Remaining device and account checks

- Staff writes and automatic readback across a real computer and phone have not
  been demonstrated against production.
- No rendered-browser, physical-phone GPS, CORS-on-device or update-installation
  result is claimed.

Commands and activation requirements are documented in the main README,
`android/README.md`, and `docs/FAOLLASHTIRISH.md`.
