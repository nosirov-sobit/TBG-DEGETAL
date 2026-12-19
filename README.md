# Tashkent Botanical Garden — shared web and Android data

The desktop platform and Android visitor app are maintained in this repository.
Both read published plant records, exact stored coordinates, profile images and
the active sales catalogue from the existing Supabase project. Staff edits go
through authenticated database permissions and the existing publication workflow.

**Activation is pending.** The public key is intentionally empty in
`shared-config.js`. This branch must not replace the working site or be delivered
as an Android update until the live database migration, public configuration and
read-only release gate have been verified. No production synchronization is
claimed by a successful local test or unsigned APK build.

## Entry points

| File | Purpose |
| --- | --- |
| `index.html` | Desktop platform, authenticated staff workspace and public map |
| `mobile.html` | Four visitor sections: map, navigator, passports, catalogue |
| `katalog.html` | Standalone multilingual catalogue using the same live data |
| `shared-data.js` | Public-only data contract, pagination, cache and refresh |
| `shared-ui.js` | Shared database writes from the original desktop forms |
| `staff-31.js` | Verified staff identity, roles and publication workflow |
| `sql/001_unified_public_data.sql` | Additive migration for the existing database |
| `android/` | Android source; bundles an explicit list of shared repository files |

## Activate the existing project

See [FAOLLASHTIRISH.md](docs/FAOLLASHTIRISH.md) for Uzbek instructions, existing
local-record migration, the publication boundary and the remaining live checks.
The fixed backend is `https://kiravyopkjjtxqkioyes.supabase.co`.

Only a public **publishable/anon** key belongs in the bundle. Employee credentials,
session tokens and privileged/service keys never belong in this repository or
the Android assets. The original private signing backup also stays separate.

## Run checks

Node.js 20 or later:

```sh
npm ci --ignore-scripts
npm test
npm run test:mobile
npm run check:public
```

`npm test` uses an isolated PostgreSQL engine with synthetic users, actual
application DOM scripts with mocked network responses, and navigation/state
tests. It does not connect to or modify production. DOM/canvas simulation does
not constitute a rendered-browser or physical-device test.

`check:public` is a separate read-only live release check. It fails while the
public key is empty, verifies both public RPCs when configured, and checks that
anonymous access to staff/base tables remains denied. It never prints a key or
staff data and never writes database records.

See [android/README.md](android/README.md) for the source build and exact asset
audit. A build without the original signing directory is deliberately unsigned
and must not be given to users as an installable update.

## Shared data behavior

- Trees retain stable IDs. Published records appear in the desktop map, phone
  map, passports and navigator selection. Records without valid coordinates
  remain readable without inventing a map point.
- Draft/submitted/approved trees remain in the authenticated workspace until
  publication. Public responses omit staff identities and internal metadata.
- Active products, prices, stock and contacts come from the database. Sales
  managers and administrators can update them directly; no JSON upload is
  needed for normal catalogue updates after activation.
- Foreground clients refresh about every 20 seconds and on focus/online/manual
  refresh. A last successful public snapshot remains available offline, with
  its update time. A successful empty result removes deleted/unpublished rows;
  a failed read does not erase the last complete snapshot.
- Optimistic revisions reject stale edits. Late reads/writes cannot repopulate
  private records or reset another login's forms after sign-out.
- Old browser records remain untouched in their original local storage until
  an employee deliberately imports them as drafts. Stable import IDs permit
  retry after interruption or lost acknowledgement without duplicates.
- Historical local monitoring, extended galleries and research notes remain in
  the original local backup; they are not silently published by this change.

For a large collection, use approved Supabase public-storage URLs for published
images. Inline legacy images are supported, but increase snapshot size and
refresh traffic; the live dataset size should be checked before rollout.
