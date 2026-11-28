# Game design

Tala Farm sits near the Malaya River. Its turquoise roof marks home. Lina trades seeds and produce east of the farm. Silong Hall and the orchid grove lie across the river. The title screen draws the same live village with a slow camera drift and animated river.

Each tile starts rough or tilled. Plant one seed in tilled soil and water it once to start the timer. Crops pass through three visible stages. Harvest the mature crop and sell it to replenish your seed budget. The opening journal steps through walking, hoeing, planting, watering, harvesting, buying, and selling. Planted rows start with examples, including ripe crops ready to pick.

The world uses a 16-pixel garden grid, a fixed regional layout, seeded terrain detail, and depth-ordered scenery. Collision follows trunks, building bases, fence lines, and river banks. Two bridges connect the banks. Four outfit palettes reuse the existing movement and tool frames.

The cloud server stores authoritative farm mutations and wall-clock timestamps. Clients use a monotonic timer for visual growth estimates anchored to the latest server response. Two signed-in sessions share the same save and resolve stale state using a save revision. Guest play retains its local-clock crop rules.

## Tala Cottage

The indoor map is 240 by 176 scene pixels. The player crosses an entry checkpoint through a camera fade. The furniture bounds leave independent paths along both side walls and below the dining rug. The south door restores the village position outside Tala Cottage. Guest saves retain that map and position locally. Account saves use the same checkpoint API with a map field.

Each successful farming action consumes two energy. The bed restores the energy bar without advancing the clock. Four recipes tie the kitchen to the outdoor harvest. The private chest stores stackable seeds, crops, and cooked meals. Tool ownership remains with the farmer.

Gameplay and text entry are separate input states. When any form or text editor owns focus, movement and gameplay shortcuts are inactive. Re-entering the world requires a fresh movement press, while the mobile joystick remains available during gameplay.
