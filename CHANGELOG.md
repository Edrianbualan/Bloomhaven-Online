# Changelog

## Age of Kingdoms Phase 1

- Fixed WASD entering text in authentication, character, and inventory forms. Browser shortcuts and text composition retain native behavior.
- Removed Phaser global keyboard capture, including in the animated menu background. Gameplay uses a scoped key state, which clears when opening or closing menus, focusing a text editor, switching tabs, or leaving the window.
- Modified game/input.ts, game/engine.ts, and app/play.tsx. Added .env.example and .gitignore in the GitHub checkout.
- Preserved the existing guest and cloud save formats, authentication flows, and three database migrations. No new migration, email change, or environment variable rename is required.
- Phase 2, including public and private kingdoms, invitations, actual presence, and movement synchronization, follows live Phase 1 verification. Medieval maps, professions, village schedules, dragons, and the remaining expansion phases are pending.

## Verification and limitations

The production static export, TypeScript check, and five automated tests passed. Edge browser tests verified text entry in registration, sign-in, password recovery and reset, character setup, inventory search, and a contenteditable element. They also verified that held movement clears across menus and arrow movement resumes. Registration, confirmation and recovery callbacks, sign-out, and saved farm mutations across two browser profiles ran against a local Auth test service and the existing migrations in embedded PostgreSQL.

Live email delivery, production cross-device saves, and multiplayer remain unverified. The source has not been pushed or deployed. The production dependency audit still flags two inherited findings in Next.js's PostCSS dependency. The package versions stay on the existing major version in this patch.

Production guest browser checks passed for farming, timed harvest, trading, save reload, farmhouse travel, storage transfers, cooking, resting, wardrobe, and mobile entry controls.

## Age of Kingdoms V5

- New migration 202611280004_kingdoms.sql adds private-channel authorization, membership and invitation RPCs, eight-seat capacity, a session lease directory, and server-validated garden contributions. Existing migration files and saved records are preserved.
- Added app/kingdom-panel.tsx, game/kingdom.ts, game/medieval.ts, and game/villagers.ts. Updated the existing Phaser world, play HUD, and account client. Added SQL and map regression tests.
- Added the enterable central keep, a working seed market stall, themed facades, and four collision-routed NPC schedules. Existing guest and farmhouse functionality still uses the original save format.
- No environment variable names changed. This source package does not apply the migration or deploy to production.
- Migration 202611280005_professions.sql adds persistent Farmer, Merchant, Builder and Explorer selection, activity-based levels and unlockable titles.

### Verified in local testing

- Seven automated tests passed, including the original farm and farmhouse suite, all five migrations, private topic RLS, invitation and capacity checks, topic rotation, distinct session counts, garden persistence, profession rewards, map collision, and NPC routes.
- Two independent Edge sessions used the actual Supabase JavaScript client with a local Auth and WebSocket protocol fixture and real migration SQL. Verified public and private joining, invalid codes, two-player presence, mutually rendered avatars, movement and outfits, a shared garden contribution from the game's UI, presence removal on leave, a fresh session on reload, castle entry and exit, and the Explorer level reward.
- Production Supabase and Vercel were outside this local test. Apply migrations 004 and 005 to the existing project and perform the two-device rollout check in V5_RELEASE.md.
- TypeScript and the production static build passed. Production guest browser checks also passed for farming, timed harvest, trading, reload persistence, farmhouse travel, storage, cooking, wardrobe, and mobile door and satchel controls.

## Age of Kingdoms V6

- Added seven chunk-rendered outdoor regions, region-sensitive multiplayer avatars, travel stones, a zoomable atlas, landmark discoveries, and rations.
- Added the sanctuary, seven animated dragon species, naming, companion following, friendship, three growth stages, cloud saves, and regional Broadcast data.
- Enlarged Tala Keep's exterior and interior. Added the east wing and extended NPC schedules to 20 villagers with profession effects.
- Added eight collectible smithy equipment tiers and validated upgrades against real coins and rations.
- Redesigned the title screen and added a visible V6 marker. Preserved the existing farms, inputs, stores, sign-in, and recovery flows.
- Added migration 202611280006_journeys.sql and test coverage for terrain area, NPC schedules, journey access, equipment costs and dragon ownership. Configuration names are unchanged.

### V6 verification

- Ten automated tests passed, including measured walkable area, all 20 villager schedules and routes, the additive PostgreSQL migrations and permissions, guest farm and home rules, kingdom authorization, and transaction validation for journeys, dragons and smithy upgrades.
- The two-browser suite signed in separately through a local Auth and Realtime protocol fixture with real migration SQL. It covered joining by code, presence, movement, regional companions, reload and isolated dragon ownership. Managed Supabase and external-device networking remain unverified.
- The Auth browser suite exercised registration, confirmation, sign-in, password recovery, save reload, sign-out and text-entry behavior with a local fixture. Production email delivery was outside that test.
- TypeScript and the production static build passed. Edge browser checks visited all seven new regions, walked to the sanctuary, named and hatched a dragon, fed it, verified guest reload persistence, purchased the first smithy tier, and entered the expanded keep.
