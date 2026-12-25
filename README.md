# MODERN WELFARE 2

A free first-person shooter that runs in the browser. Two broke crews, the EBT Mob and the WIC Side, fight over nothing in particular.

**Play: https://ed-slopper.github.io/hoodwelfare/**

An original game, not affiliated with any other game. The maps, guns, cars, menus and most effects are built in code. Photo-scanned textures and props, the people, the gunshots, the voices and the menu pictures are files in `assets/`; where they come from is listed under [Credits](#credits).

## Modes

- **Beef**: team vs team, first to 50
- **Turf Tax**: hold the corner, and the corner moves
- **Everybody Hates Everybody**: free for all, first to 25
- **Gun Game**: every kill moves you to the next of 9 weapons. Win with the knife. A knife kill knocks the victim back one
- **Zombies**: co-op zombie survival with your sick kid strapped to your chest. Endless rounds, boarded windows and doors, roadblocks to buy, wall guns, a mystery car trunk, a rare wonder weapon, runners, leashed pitbulls, crawlers and grenades. Three maps, each with its own quest to finish and secrets to find

## Maps

The Courts, Payday Plaza, Suburbs, The Hood, The Corner Stoe, The Parking Lot, Downtown, O-Block, The Trenches and Chicago Mall. Zombies has Kensington Ave, County General and The Car Barn.

## Killstreaks (pick 3)

| Kills | Streak | What it does | How to beat it |
|---|---|---|---|
| 3 | Nosy Auntie | Shows enemies on the map, 15s | Crouch |
| 4 | Benefits Drop | Cheese crate: heal, armor, ammo, 4 uses | Steal it |
| 5 | Gas Station Pills | Speed and 35% damage resistance, 12s | Wait it out |
| 6 | Baby Mama | Chases enemies with a slipper, 20s | 260 HP, shoot her |
| 7 | Grandma's Buick | Drive-by granny | 450 HP, stays on the road |
| 8 | Pigeon Strike | Area damage and blinding poop | Get under a roof |
| 9 | Child Support | Takes 40 HP (never lethal), slows, marks | Hide and heal |
| 11 | Direct Deposit | 18s of free ammo, healing, double points | Run |

Kills made by a streak do not count toward the next one. In Beef, a crew that is 10 behind gets streaks one kill cheaper.

## Multiplayer

Online play is peer to peer over WebRTC. One player's browser hosts, up to 8 humans, bots fill the rest. The free public [PeerJS](https://peerjs.com) broker introduces players to each other, and there is no game server.

- People in your room can see your IP address.
- Some strict networks cannot connect directly.
- The host is trusted, and if the host leaves the room closes.

Couch play: up to 4 in split-screen, and couch players can join online rooms together. Player 1 uses keyboard and mouse, the rest use gamepads (player 2 can use arrows and numpad).

Phones and tablets: open the same page and touch controls show up on their own. Left thumb moves, right thumb looks, buttons do the rest. Play it sideways. On iPhone, use Share, then Add to Home Screen, for full screen.

## Run it locally

    npx http-server . -p 8123

There is no build step. Uses [three.js](https://threejs.org) and PeerJS, both MIT, bundled in `vendor/`.

## Look

Realistic street look by default: low sun, contact shading, weathered walls and haze on the versus maps, night on the zombies maps. The older cartoon look and two steps in between are in OPTIONS under Style. Guns, cars and buildings are generated in code.

Walk over a gun dropped by a fallen player and press E (X on a pad) to swap it for yours, or to grab ammo if you already carry one.

## Credits

Textures and props:

Brick, asphalt, concrete, metal and wood textures and the street props in `assets/` are from [Poly Haven](https://polyhaven.com), released under CC0 (public domain). They were resized and simplified for the web, and some were baked into new textures. Grime, blood, bullet marks, smoke, gun detail and some wall textures are computed by the scripts in `raw/`.

The people are [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) avatars, Copyright (c) 2020 Microsoft, MIT License (see `assets/people/LICENSE`). They were re-fitted to the game's skeleton, recoloured, and given zips, pockets, hair and dirt in code.

Gunshots are layered from [The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library) and reload sounds from OpenGameArt recordings, all CC0. The announcer and the chant are synthetic voices made with [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) (Apache 2.0) from written descriptions, not copies of any real person.

The zombies menu picture is rendered from the game's own models. The menu fonts were drawn for this game.

[three.js](https://threejs.org) and [PeerJS](https://peerjs.com) are MIT licensed.
