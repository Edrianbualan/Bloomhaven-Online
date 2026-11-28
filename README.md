# Bloomhaven Online: Age of Kingdoms V5

[Start with the current V5 setup and test guide](V5_RELEASE.md). The Phase 1 notes below describe a prior release.

Bloomhaven is a pixel-art farming RPG built with Next.js, TypeScript, and Phaser. The title screen opens onto the original village. Age of Kingdoms begins with the stability update and keeps the playable farmhouse. Guests can keep playing the Phase 1 farm on their current browser. Configured builds also offer email accounts and server-owned farming saves.

## Run locally

1. Install Node.js 22 and run `npm ci`.
2. Run `npm run dev` and open http://localhost:3000.
3. Select **Play as guest** for a local farm, or configure cloud accounts using the steps below.

| Input | Action |
| --- | --- |
| WASD / arrows | Walk |
| 1 / 2 / 3 / 4 | Hoe / seeds / water / harvest |
| Space or click a nearby plot | Use equipped tool |
| E | Interact or harvest a targeted ripe crop |
| I / M / Esc | Satchel / map / settings |
| Touch | Joystick, Interact, Use, and hotbar |

Lina is northeast of the garden. Equip seeds from the satchel and follow the field journal for the first farming cycle.

## Farmhouse, storage, and meals

Follow the garden path north to Tala Cottage and interact at the front door with **E** or **Interact**. The door at the foot of the interior returns outside. Walk up to the bed to restore energy, the wardrobe to change outfits, or the stove to cook. Recipes consume crops from your backpack. Meals restore energy and can be eaten from the Food tab or at the dining table. Working a plot successfully costs two energy. Walking and trading remain available at zero.

Open the chest next to the east wall to see both inventories. Choose a stack and transfer a quantity or the whole stack. On desktop, drag a stack to the other panel to transfer one item. Chest items, cooked meals, energy, and the current map are included in saves. Successful account farming and chest actions are handled by the database transaction.

## Use the existing Bloomhaven Supabase project

1. Use the existing **bloomhaven-online** Supabase project. Its three baseline migrations are already applied. Leave Gmail SMTP and authentication redirect settings as configured.
2. There are no new migrations for this release. Keep the existing migration history and rows intact.
3. Use the existing production email redirects. For local testing, use an isolated fixture or add localhost redirect URLs only if you manage the project and need live development callbacks.
4. Copy `.env.example` to `.env.local`. Get the URL and **publishable key** from the project's Connect dialog and set the two variables. Keep private keys and database credentials out of this file and the browser.
5. Restart the dev server or rebuild the production export. Public configuration is compiled into the static build. Confirm that **Create account** and **Sign in** are enabled.
6. For live email tests, use an inbox you control that can receive messages from the existing Gmail SMTP configuration.
7. For a real end-to-end smoke test, register, follow the email link, choose an outfit, water and harvest a crop, buy or sell at Lina's, then return to Settings → Account settings → Sign out. Sign in to the same account from a different browser profile, verify the saved farm and checkpoint, then test password recovery from the sign-in screen.
8. Realtime needs no setup for this release. Phase 2 will introduce private channels and authorization. The current build has no room, presence, visitor, or cross-map replication code.

Official setup references are the [Supabase Auth redirect guide](https://supabase.com/docs/guides/auth/redirect-urls), [email configuration guide](https://supabase.com/docs/guides/auth/auth-smtp), and [database migration guide](https://supabase.com/docs/guides/deployment/database-migrations).

## Guest and cloud saves

The original guest save stays in browser storage. A fresh signed-in farm can import prepared soil once through **Settings → Account settings → Import guest soil**. The operation leaves guest data on the device and preserves the cloud farm's coins, crops, seeds, items, and rewards. Import becomes unavailable after the first recorded cloud gameplay change. Unsigned local data has no trusted economy history, so the import accepts only soil preparation.

Cloud farming, trades, and profile changes save after server confirmation. A checkpoint is sent shortly after movement stops or periodically while moving. Immediately closing a tab or losing connection can leave the last confirmed checkpoint a little behind. Reconnection reloads the farm. Gameplay mutations with an uncertain outcome are not replayed automatically, which avoids repeating a purchase or reward. The server decides when a crop is ready.

## Checks and deployment

Run `npm test`, `npm run check`, and `npm run build`. The tests use embedded Postgres for migrations and SQL authorization rules, and include the original farm and map tests. A full email and two-device test requires a configured Supabase project.

Vercel's existing project remains the production target. A local static export is available under `out` after `npm run build`. Serve that directory over HTTP.



## Age of Kingdoms stability milestone

Keyboard movement is active only during gameplay with ordinary focus. Account forms, character names, satchel searches, and editable elements use native browser input. Gameplay keys clear when a menu opens, focus moves to an editor, or the window loses focus.

For the existing GitHub and Vercel projects, apply the source changes on a review branch in Edrianbualan/Bloomhaven-Online. Run npm ci, npm test, npm run check, and npm run build. Merge the reviewed branch to trigger the existing Vercel deployment. Keep the two current public Supabase environment variables, Gmail SMTP, authentication redirects, and existing database records. The Phase 1 patch requires zero database migrations on the already configured project.

To apply the ZIP to an existing clone:

```powershell
git switch -c age-of-kingdoms/stability
# Extract the release ZIP over your Bloomhaven checkout.
git status --short
npm ci
npm test
npm run check
npm run build
git add --all
git commit -m "Fix gameplay keyboard capture during text entry"
git push -u origin age-of-kingdoms/stability
```

Open a pull request in the existing repository, check its Vercel preview, and confirm all gates before deploying through the production branch.

For the live verification gate, register a dedicated test account with an inbox you control. Follow confirmation, sign in, water a crop, use the cottage chest, choose an outfit, then sign out. Sign in from another browser or device and verify its farm, energy, chest, outfit, and current map. Follow the reset link and confirm that the new password works from a clean browser session. Once real kingdoms ship, test with two separate confirmed accounts and include room-capacity, unauthorized join, disconnect, reconnect, and inventory-isolation cases. This release contains no kingdom rooms.

## Age of Kingdoms V5

See [the V5 release and migration guide](V5_RELEASE.md) before deploying. Its existing-project update uses two new additive migrations and keeps Gmail SMTP and the two public environment variables.

## V6

[Read the V6 expansion, migration, and test guide](V6_RELEASE.md). The V5 guide describes the previous release and contains the local Realtime test setup.
