# Project status

## V3 farmhouse milestone

The original village and farm remain playable in guest mode. Tala Cottage now has an interactive door, an indoor tilemap, furniture collision, and a return door. The bed restores farming energy, the wardrobe applies one of four palettes, and the kitchen cooks four meals from collected crops. Food can be eaten at the table or from the satchel.

The redesigned satchel supports tools, seeds, crops, and food. The chest has 40 stack slots with quantity transfers, full-stack transfers, search, category filters, sorting, and single-item drag and drop. The guest save keeps older farm and inventory data and adds house position, stored items, meals, energy, and the selected wardrobe palette. Existing account saves receive these new fields as gameplay uses them.

The additive account migration extends the authenticated save RPC with row-locked, revision-checked transfers, cooking, energy, and indoor checkpoints. The previous RPC is no longer exposed to authenticated browser callers. The app still needs a dedicated production Supabase connection. Guest mode is available while that setup is pending.

## Remaining work

- Verify live registration, email delivery and cross-device saves on the dedicated Supabase project.
- V2 extras still pending include movable furniture, hotbar drag assignment, the larger recipe roster, the expanded HUD, and additional inventory categories.
- V3 advanced sprite customization, animal companions, house upgrades, day/night, fantasy encounters and equipment, new regions and travel, and real multiplayer are pending. The wardrobe currently offers the four existing outfits.

## Age of Kingdoms Phase 1

The stability patch comes from the named GitHub repository. It fixes global keyboard capture and preserves existing migrations, saves, and Gmail SMTP. The production account confirmation, recovery email, and cross-device persistence checks remain a release gate for Phase 2. Multiplayer has not been implemented in this patch.

## Age of Kingdoms V5

- Implemented a kingdom directory, eight-member public and private rooms, invitation-code joining, membership changes, private Realtime Broadcast and Presence, movement interpolation, topic rotation, session lease counts, and a shared garden.
- Added the walkable Tala Keep, a striped market stall, smithy, bakery, tavern, paths, and four scheduled villagers. Lina trades at the marketplace. The smithy, bakery, and tavern currently offer informational interactions.
- Guest and authenticated farms, wardrobes, recipes, storage, and progression use their existing saves. Private farmhouses remain isolated.
- Managed Supabase Realtime and production Vercel deployment still need verification. The browser and SQL test notes describe the local environment used for this release.
- Farmer, Merchant, Builder, and Explorer have persistent choices, skill XP, levels, and cosmetic titles. The other eight requested professions and advanced sprite customization remain pending.
- Pets, dragons, equipment upgrades, personal and community building upgrades, fantasy adventures, and additional regions remain pending.
