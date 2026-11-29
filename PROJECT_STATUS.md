# Project status — Age of Kingdoms V6.2

| Feature | Status |
| --- | --- |
| Original farm, accounts, recovery, and saves | Preserved. No hosted account or saved-progress records were changed. |
| World | Original village and farm, seven expanded outdoor regions, travel stones, landmarks, Tala Keep with enterable halls and wing, and scheduled villagers. |
| Buildings and NPCs | Market, smithy, bakery, tavern, cottages, keep, and royal garden are represented in the village. Twenty named villagers use scheduled movement and workplace states. Bakery, smithy, market, and community garden activities are functional. |
| Professions | All 12 roles are selectable. Existing farming/trading/garden/keep activities and new mining, fishing, lumber, magic, adventures, smithy work, dragon care, and kingdom construction award role XP. Level titles appear in the HUD. |
| Dragons | Seven species palettes, egg hatching in Dragon’s Reach, companion growth and feeding, regional sanctuaries, ration scouting, and unlocked-region flight. |
| Adventures | Non-graphic landmark activities award supplies or coins. There is no combat system. |
| Housing | Five persistent house levels plus selectable personal furniture unlocked by home tier. |
| Community construction | Five shared kingdom development stages use member coins, ore, and timber. Visual stages update in the village garden and Tala Keep. |
| Multiplayer | Eight-seat public/private kingdoms, invites, Presence, movement and companion broadcasts, shared garden, and separate player saves. Two local browser accounts were tested with an Auth/Realtime fixture and actual migration SQL. Managed Supabase and external-network verification remain outstanding. |
| Moderation | Private reports, block/unblock, preset greetings, and moderator queue with review outcomes. Moderator accounts must be provisioned by an administrator through Supabase SQL. |
| Deployment | Source and ZIP only. The hosted Supabase database, Gmail settings, GitHub repository, and Vercel deployment were not changed. |

See [V6.2_RELEASE.md](V6.2_RELEASE.md) for migration order, moderator provisioning, tests, and remaining live rollout steps.
