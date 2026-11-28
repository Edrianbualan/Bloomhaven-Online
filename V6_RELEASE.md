# Bloomhaven Online V6 deployment and play guide

## Play the expansion

- Start a guest session or sign in. The title and in-game banner show **V6**.
- Open **Atlas** or press **J** at the trail marker just south of Tala Farm. Choose one of seven destinations. To travel again, return to the travel stone near that region's southern entrance. The atlas reports visited destinations and supports zooming and scrolling.
- Follow a main trail north to the landmark. Press **E** or **Interact** near its sign to discover the site and gather a ration. The region centers are designed to be reachable on foot. Rivers and landmark structures have collision.
- Visit Dragon’s Reach, gather a ration at the sanctuary, select one of seven egg species, and name your dragon. A hatchling follows you on outdoor maps. Use **Dragon** to feed it. Friendship of 4 and 10 unlocks the young and adult sprites, and growth caps at 12 friendship. Trail rations replenish at landmarks after a short cooldown.
- Approach Ironleaf Smithy in Bloomhaven and interact. Each upgrade spends coins and trail rations and equips the next collectible blade. Arcana is a display stat. There is no combat in V6.
- Tala Keep has a larger exterior and a walkable east wing. The east passage connects to the pantry, guest quarters, and dragon quarters. The existing south gate returns to the village.

## Existing production project

1. Use the same GitHub, Vercel, and Supabase projects. Keep the existing Vercel environment variables and Auth configuration.
2. Verify which migrations already ran. Apply **202611280006_journeys.sql** after migrations 001–005. If V5's 004 or 005 is missing, apply the missing migrations in numerical order before 006. The new migration creates private journeys and RPC actions. It preserves existing rows.
3. Keep **Allow public access** off in Supabase Realtime so kingdom channels are private. Keep Gmail SMTP and redirect settings as configured.
4. Run `npm ci`, `npm test`, `npm run check`, and `npm run build`. Push a review branch to the existing GitHub repo and verify the Vercel preview. Next.js still produces a static export.
5. Sign in using two confirmed accounts in separate browsers or devices. Join the same private kingdom by invitation. Both should see the other's avatar and matching online count in Bloomhaven. Walk away and back, then join the same regional map. Hatch a dragon in one account and verify its companion appears alongside that avatar. Enter a different map or a private farmhouse and confirm the remote avatar disappears from that map. Reload both accounts and verify membership and separate inventory and dragon ownership. Test on distinct networks for production confirmation.
6. Verify production registration, email confirmation and password recovery with an inbox you control. These tests need the existing managed Supabase and mail configuration. The ZIP performs no deployment or migration by itself.

See V5_RELEASE.md for the local two-browser test setup. In V6 the same included tests/kingdom-browser.cjs also tests cloud dragon hatching and regional Broadcast against the local Realtime protocol fixture and migration SQL.
