# Age of Kingdoms V5

V5 introduces the online kingdom foundation and Tala Keep. It retains the existing farms, inventories, guest saves, keyboard behavior, profile outfits, SMTP, password recovery, and farmhouse systems.

## Play

Signed-in players can open **Kingdoms** from the game HUD. Join Tala Commons, create a private kingdom, or join by its owner's invitation code. There are eight persistent membership seats. A player can hold one active membership at a time. Leaving releases the seat and rotates the old Realtime topic. An invitation can be reused while seats are available. Online counts update from live Realtime Presence in the active room and short session leases in the directory.

Visitors share the outdoor village and Tala Keep. A signed-in kingdom member can walk to the royal garden northeast of the farm, press E or tap Interact, and plant one flower for the kingdom. There are eight beds. The contribution is durable and does not use personal crops. The account's farm, storage, inventory, and coin balance remain private. Farmhouses are private instances and do not render remote players.

Tala Keep is west of the player's farm. Approach the southern door and use Interact to enter. Follow the carpet to the throne, library, gallery, or council table. Use the southern doorway indoors to return. Guest saves can resume in the keep. Account players resume at its outdoor door when logging out inside. Talk to scheduled villagers near their workplaces. Morning and evening routes avoid solid terrain.

### Professions

Open **Settings → Professions** to choose Farmer, Merchant, Builder, or Explorer. Each role has an activity and earns a title at level 2. Switching does not discard other roles' experience. XP comes from existing farm or trade actions, confirmed kingdom garden contributions, and the first visit to Tala Keep. Keep exploration XP is cosmetic and uses the existing client-reported checkpoint; future competitive rewards would need authoritative position validation.

## Update the existing Supabase and Vercel projects

1. Review migration history in the existing Bloomhaven project. V5 adds `202611280004_kingdoms.sql` and `202611280005_professions.sql`. Apply both in order to the existing database after the three baseline migrations. Via linked Supabase CLI, verify `npx supabase db push --dry-run --remote` lists only 004 and 005, then run `npx supabase db push --remote`. If older migrations were applied via SQL Editor and the CLI history is missing, apply only 004 and 005 in SQL Editor and reconcile history separately.
2. In the existing project's Realtime settings, disable **Allow public access** so the project enforces private channels. Keep the deployed sites' normal Supabase URL and publishable key, Auth redirects, and Gmail SMTP settings. No database password or secret key is needed by the frontend.
3. Run `npm ci`, `npm test`, `npm run check`, and `npm run build`. Push a branch of the existing GitHub repository and verify its Vercel preview. Merge through the existing Vercel workflow. The app still produces a static export. Use the existing environment variable names.
4. Use two confirmed test accounts in separate browsers or devices. Create and join a private kingdom using the invitation, verify both avatars move, join a public kingdom, reject a bad code, check the royal garden in both sessions, and confirm either account's inventory remains private. Close one browser, verify its avatar disappears, reopen it, and confirm membership returns. Try leaving and rejoining. Confirm two accounts on different networks can repeat this test before public rollout.

Movement uses Realtime, at most about nine publishes per second while moving, plus idle keepalives. No per-frame coordinates are saved to the database. Session leases expire after 45 seconds; browser disconnect events usually clear avatars sooner. The deployment requires Supabase Auth and Realtime quotas for the chosen plan. Public rooms use authenticated private channels so policies apply to both types of kingdom.

See the [Supabase Realtime Authorization guide](https://supabase.com/docs/guides/realtime/authorization) for the production setting and published channel limits.


Public and private rooms contain no chat or peer access to inventories. Broadcast avatar poses are client-reported, so they must never determine ownership, XP, or trades. Topic rotation is observed on the next room refresh, typically within 12 seconds. Managed Realtime integration and quota behavior still require the two-device production check above.

## Local multi-client smoke test

The included tests/kingdom-browser.cjs runs two independent browser contexts against the application, a local Auth and Realtime protocol fixture, and embedded PostgreSQL running all five migrations. It uses test-only accounts and never contacts the production Supabase project.

Install the optional browser tools with `npm install --no-save --package-lock=false playwright-core ws`. Set `BLOOMHAVEN_TEST_BROWSER` to an installed Chromium or Edge binary, or install Playwright Chromium with `npx playwright-core install chromium`. In one terminal, run the dev server on port 3281 with `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:3282` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_fixture_only`. In a second terminal, run `node tests/kingdom-browser.cjs`. The fixture starts on port 3282. Never use its test values in Vercel.
