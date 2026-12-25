// The zombies mode. A map describes itself in world.z (raw/DESIGN.md part C) and these files do the rest, by adding to Game:
import './z-core.js'; // rooms, doors, paths, what travels to guests
import './z-rounds.js'; // rounds, the crowd's head, damage, drops, traps
import './z-buy.js'; // everything you walk up to and use, and your guns
import './z-quest.js'; // main quest, side secrets, song, way out
import './z-mobs.js'; // drawing the crowd
import './z-hud.js'; // events and the extra words on screen
