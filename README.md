# Bloomhaven Online V3

Bloomhaven is a pixel-art farming RPG built with Next.js, TypeScript, and Phaser. The title screen opens onto the original village. V3 starts by completing the playable farmhouse loop from the V2 brief. Guests can keep playing the Phase 1 farm on their current browser. Configured builds also offer email accounts and server-owned farming saves.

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

## Set up a separate Supabase project for Bloomhaven

1. Create a new project named **Bloomhaven Online** in the Supabase dashboard. Keep its database separate from CodeDojo.
2. In the project directory, run `npx supabase login`, then `npx supabase link --project-ref YOUR_BLOOMHAVEN_PROJECT_REF`. Check the project ref against the Bloomhaven dashboard. Run `npx supabase db push --dry-run --remote` to confirm the pending migrations, then run `npx supabase db push --remote`. If you previously applied any file through SQL Editor, reconcile the migration history before running the push.
3. In **Authentication → Providers → Email**, enable the email provider and email confirmation. Keep the standard confirmation and recovery email links. In **Authentication → URL Configuration**, set **Site URL** to your production origin. Add the following explicit callback URLs for local testing, then add the same two paths under your production origin.
   - `http://localhost:3000/?auth=confirmation`
   - `http://localhost:3000/?auth=recovery`
4. Copy `.env.example` to `.env.local`. Get the URL and **publishable key** from the project's Connect dialog and set the two variables. Keep private keys and database credentials out of this file and the browser.
5. Restart the dev server or rebuild the production export. Public configuration is compiled into the static build. Confirm that **Create account** and **Sign in** are enabled.
6. For live email tests, use an inbox that your Supabase email configuration can deliver to. Configure custom SMTP in Authentication for delivery to external testers. The built-in email provider is limited in recipients and rate. Check current limits in the official docs linked below.
7. For a real end-to-end smoke test, register, follow the email link, choose an outfit, water and harvest a crop, buy or sell at Lina's, then return to Settings → Account settings → Sign out. Sign in to the same account from a different browser profile, verify the saved farm and checkpoint, then test password recovery from the sign-in screen.
8. Realtime needs no setup for this release. For Phase E, plan private channels and authorization before enabling multiplayer. The current build has no room, presence, visitor, or cross-map replication code.

Official setup references are the [Supabase Auth redirect guide](https://supabase.com/docs/guides/auth/redirect-urls), [email configuration guide](https://supabase.com/docs/guides/auth/auth-smtp), and [database migration guide](https://supabase.com/docs/guides/deployment/database-migrations).

## Guest and cloud saves

The original guest save stays in browser storage. A fresh signed-in farm can import prepared soil once through **Settings → Account settings → Import guest soil**. The operation leaves guest data on the device and preserves the cloud farm's coins, crops, seeds, items, and rewards. Import becomes unavailable after the first recorded cloud gameplay change. Unsigned local data has no trusted economy history, so the import accepts only soil preparation.

Cloud farming, trades, and profile changes save after server confirmation. A checkpoint is sent shortly after movement stops or periodically while moving. Immediately closing a tab or losing connection can leave the last confirmed checkpoint a little behind. Reconnection reloads the farm. Gameplay mutations with an uncertain outcome are not replayed automatically, which avoids repeating a purchase or reward. The server decides when a crop is ready.

## Checks and deployment

Run `npm test`, `npm run check`, and `npm run build`. The tests use embedded Postgres for migrations and SQL authorization rules, and include the original farm and map tests. A full email and two-device test requires a configured Supabase project.

For GitHub, initialize Git if needed, add the source, and push it to a new Bloomhaven repository. For Vercel, import that repository, select the Next.js preset, and add the two public variables in **Project → Settings → Environment Variables** before deployment. Add the Vercel production callback URLs to Supabase and redeploy after changing either variable. The static production output is under `out` after `npm run build`. Serve it over HTTP. Vercel and Supabase quotas depend on account and plan. Email sending can require a separate SMTP provider. See [Supabase pricing](https://supabase.com/pricing) and [Vercel Hobby](https://vercel.com/docs/plans/hobby).


