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
