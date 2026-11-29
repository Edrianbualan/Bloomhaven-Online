# Bloomhaven Online: Age of Kingdoms V6.2

[Open the V6.2 play, migration, and verification guide](V6.2_RELEASE.md). This release continues the existing Bloomhaven farm and account system with career progression, regional activities, community construction, new home decor, and a working bakery.

## Run locally

1. Install Node.js 22 and run `npm ci`.
2. Run `npm run dev` and open http://localhost:3000.
3. Choose **Play as guest** for local play. Accounts, saved journeys, and kingdoms need the existing Supabase URL and publishable key in `.env.local`, starting from `.env.example`.

WASD or arrows move. E interacts. I opens the satchel, M opens the map, J opens the atlas, and Escape opens settings. Touch controls remain available.

## Play

Explore the original farm and seven regions, meet scheduled villagers, discover landmarks, raise a dragon, visit the smithy, and enter Tala Keep. Regional landmarks offer mining, timber gathering, magic, and non-graphic adventures. The Coral Islands pier offers fishing. Dragon sanctuaries now appear at each regional landmark. The Hearth Bakery sells energy-restoring goods.

All twelve roles can be selected: Farmer, Blacksmith, Miner, Merchant, Builder, Fisherman, Explorer, Knight, Mage, Dragon Keeper, Lumberjack, and Village Leader. Earn role XP from the matching activities and unlock title rewards. Accounts can build shared kingdom stages using their coins, ore, and timber. Personal house plans now include selectable furniture.

## Existing Supabase project

V6.2 adds migrations **202611290010_roles_and_adventures.sql**, **202611290011_development_and_moderation.sql**, and **202611290012_hearth_bakery.sql**, after the V5/V6 migrations 004–009. Apply only missing migrations, in order. They preserve existing accounts and saves. The ZIP does not connect to your hosted database, apply migrations, push source, or deploy.

See V6.2_RELEASE.md for controls, migration sequence, moderator setup, test results, and live rollout limits.
