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
