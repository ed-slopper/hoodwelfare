# MODERN WELFARE 2

A free first-person shooter that runs in the browser. Two broke crews, the EBT Mob and the WIC Side, fight over nothing in particular.

**Play: https://ed-slopper.github.io/hoodwelfare/**

An original game, not affiliated with any other game. The maps, guns, cars, menus and most effects are built in code. Photo-scanned textures and props, the people, the gunshots, the voices and the menu pictures are files in `assets/`; where they come from is listed under [Credits](#credits).

## Modes

- **Team Deathmatch**: two teams, first to 50 kills
- **Hardpoint**: hold the marked zone, and the zone moves
- **Domination**: red against blue. Three poles, A, B and C. Stand by one to run your bandana up it, first to 200
- **Capture the Flag**: take theirs, bring it to yours, first to three
- **Kill Confirmed**: the dead drop their chain. Grab theirs to score, grab your team's to deny it, first to 40
- **Search & Destroy**: one life a round. Grab the pack of drugs off the ground and drop it off at A or B, or stop the other side doing it. First to four rounds
- **Free for All**: no teams, first to 25 kills
- **Gun Game**: every kill moves you to the next of 16 weapons. Win with the knife. A knife kill knocks the victim back one
- **Zombies**: co-op zombie survival with your sick kid strapped to your chest. Endless rounds, boarded windows and doors, roadblocks to buy, wall guns, a mystery car trunk, a rare wonder weapon, runners, leashed pitbulls, crawlers and grenades. Three maps, each with its own quest to finish and secrets to find
- **Extraction** (test version): one big map with a city, the woods behind it and an old plant. Go in with what you packed and a knife, by yourself, online with strangers, or with friends in a room of your own. Search shelves, bags and bodies, find the right kind of ammo, and hold out for 10 seconds at one of the ways out on your map. Rooms are dark, and the clock runs seven times as fast as a real one, so there is day and night. Put a flashlight under your gun, but everybody sees it. Tools, electronics and junk can be sold or made into ammo, armor and gun parts at the workbench. Guns only fire what is in their magazine, so bring spare ones or push loose rounds in one by one. Grenades, smoke and throwing knives can be found and bought too. Found guns are worn and can jam. Wear a backpack to carry more. Four sellers have guns ready to go, and doing their jobs opens the better ones. Scavs live there, and every so often you can go in as one of them with borrowed things and keep what you carry out. You have 45 minutes. Die in there and what you carried is gone. Works on phones Your character gets stronger, faster and steadier by doing things, and the screen shows no crosshair or ammo count.

Windows shatter, cars burn and then blow up, and red gas bottles go off at once. Knifing somebody a few steps away makes you lunge at them. Aiming turns pistols sideways and holds long guns out in one hand. Press F to look your gun over, and F again for the knife.

## Maps

The Courts, Payday Plaza, Suburbs, The Hood, The Corner Stoe, The Parking Lot, Downtown, O-Block, The Trenches and Chicago Mall. Zombies has Kensington Ave, County General and The Car Barn.

## Shooting range

In the multiplayer menu. Paper targets at 10, 100 and 1000 meters show an orange dot for every hit, and a red plate on each one counts how many players those hits would have killed. The red button at the firing line puts up fresh paper, and the pause menu lets you change any gun or part without leaving.

## Killstreaks (pick 3)

| Kills | Streak | What it does | How to beat it |
|---|---|---|---|
| 3 | Raccoon | Shows enemies on the map, 20s | Crouch |
| 4 | Prison Drone Drop | A drone flies in a package: random killstreak, health, armor, ammo. Hold X to open | Steal it |
| 5 | Homies | Three AI friends fight beside you, 60s | Shoot them |
| 6 | Pig | A cop guards the spot you put him, 60s | 260 HP, or the Ghost perk |
| 7 | Suicide Bomber | Runs at the closest enemy and blows up | 160 HP, shoot him first |
| 8 | Trap Drone | A drone you fly, with three grenades to drop | Shoot it down, or get under a roof |
| 9 | Drive-By | An SUV with three shooters works the street, 45s | 800 HP, stays on the road |
| 10 | Child Support | Takes 40 HP (never lethal), slows, marks | Hide and heal |
| 11 | Pig Patrol | A police chopper circles and shoots by itself, 50s | 900 HP, get inside, or the Ghost perk |
| 12 | Ghost Gun | A full auto Glock in a 3D printed shell that hits like a sniper, 150 rounds, no reload | Kill the person holding it |
| 14 | Pig Copter | You are on the gun of a police chopper, 40s | 1100 HP, or find the body the gunner left behind |
| 15 | Flipper Zero | Jams the other team: their HUD glitches out, no sights or killstreaks, 30s. Their choppers crash | Wait it out |
| 25 | SWAT | Ten second countdown, then every enemy dies and you win | Kill them before they get to 25 |

Kills made by a streak do not count toward the next one. In Team Deathmatch, a team that is 10 behind gets streaks one kill cheaper.

## Ranks

16 guns including an RPG, 32 attachments (akimbo pistols too) and 15 perks to build classes from. 70 ranks, each with its own badge, then 10 prestiges. Ranks open guns, perks, grenades, killstreaks, emblems and banners. Kills and headshots with a gun open its attachments and skins. Challenges pay extra XP. Everything is saved in the browser on your own phone or computer, so clearing browser data resets it.

## Multiplayer

Online play is peer to peer over WebRTC. One player's browser hosts, up to 8 humans. Find game searches for real players for up to a minute, then bots fill the empty places. Bots are always marked BOT. The free public [PeerJS](https://peerjs.com) broker introduces players to each other, and there is no game server.

- **Can't connect?** Players connect straight to each other, and most VPNs block that. On Proton VPN, set **NAT type** to **Moderate** in the advanced connection settings and reconnect. On any other VPN, turn it off, or keep your browser out of it with split tunneling. On mobile data, try wifi.
- If the host leaves, somebody else in the room takes over. In a match the score, clock, kills and streaks carry on.
- Your level and classes are saved in your browser. **Options, Move my profile** gives you 12 words or a link to play as yourself on another device. There is no account and no database, and a password can lock it.
- Public lobbies vote on the next match: three maps and three gamemodes, and the ones with the most votes get played. Nobody can change the map, the mode or the bots there, not even the host.
- Voice chat is always on in online rooms, after the browser asks for the microphone. In a match only your team hears you. In the lobby, in free-for-all, in zombies and after a match everybody does. Turn your microphone off in Options, or mute somebody from the lobby or the scoreboard.
- Voice goes straight between players, so everybody in your room can see your IP address.
- Some strict networks cannot connect directly.
- The host is trusted, and if the host leaves the room closes.

Couch play: up to 4 in split-screen, and couch players can join online rooms together. Player 1 uses keyboard and mouse or a controller, the rest use gamepads (player 2 can use arrows and numpad).

Phones and tablets: open the same page and touch controls show up on their own. Left thumb moves, right thumb looks, buttons do the rest. Play it sideways. A Bluetooth controller paired with the phone works too: press a button on it and the screen buttons go away until you touch the screen. On iPhone, swipe up on the page to tuck the browser bar away. To never see it, use Share, then Add to Home Screen, and start the game from its icon. The icon has its own profile, so bring your level over with Options, Move my profile.

## Run it locally

    npx http-server . -p 8123

There is no build step. Uses [three.js](https://threejs.org) and PeerJS, both MIT, bundled in `vendor/`.

## Look

One look: grimy streets under dirty clouds with a low sun breaking through, contact shading, weathered walls and lit haze on the versus maps, night on the zombies maps. OPTIONS has low, medium, high and ultra graphics. Guns, cars and buildings are generated in code. If a match runs slow, the graphics go down one step by themselves (OPTIONS can turn that off).

Walk over a gun dropped by a fallen player and press X (also X on a pad) to swap it for yours, or to grab ammo if you already carry one.

## Credits

Textures and props:

Brick, asphalt, concrete, metal and wood textures and the street props in `assets/` are from [Poly Haven](https://polyhaven.com), released under CC0 (public domain). They were resized and simplified for the web, and some were baked into new textures. Grime, blood, bullet marks, smoke, gun detail and some wall textures are computed by the scripts in `raw/`.

The people are [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) avatars, Copyright (c) 2020 Microsoft, MIT License (see `assets/people/LICENSE`). They were re-fitted to the game's skeleton, recoloured, and given zips, pockets, hair and dirt in code.

Gunshots are simulated from scratch for this game. Reload sounds are OpenGameArt recordings, CC0. The announcer and the chant are synthetic voices made with [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) (Apache 2.0) from written descriptions, not copies of any real person.

The zombies menu picture is rendered from the game's own models. The menu fonts were drawn for this game.

[three.js](https://threejs.org) and [PeerJS](https://peerjs.com) are MIT licensed.
