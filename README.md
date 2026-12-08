# Endless Zone Leveling

A mobile-first, portrait (vertical), 2D side-scrolling action platformer with an endless MapleStory-style grind
and a randomized, stacking upgrade system. Phaser 3 + TypeScript + Vite, installable as a PWA.

Play: https://hudsonmazzanti-ui.github.io/endless-zone-leveling/

## Controls

- **Touch (two hands):** hold the left or right side of the play area to run that way (slide up/down while
  holding to climb ladders or drop through platforms). Big Jump and Special buttons sit in the panel below.
  The basic attack fires on its own when an enemy is in reach. Pause button top right.
- **Keyboard:** arrows or WASD move, Space jump, J attack, K special, Esc pause, ` (backquote) dev panel.
- **Dev panel:** backquote, or tap the zone number 5 times quickly. Shows FPS, clear time, kills/min, DPS;
  buttons for +1 level, zone jumps, reroll offer, +50 upgrades (stress test), and a test bot.
  Clear times are logged to the console as `[clear] ...`. `?bot` in the URL starts the bot.

## Develop

```
npm install
npm run dev       # local dev server (also on your LAN for phone testing)
npm test          # unit tests: 2,000-level reachability, save-code round trip, RNG
npm run build     # production build in dist/
```

Every push to `main` builds, tests and deploys to GitHub Pages.

## Where things live

| Folder | What |
| --- | --- |
| `src/data/` | Content and numbers only: `balance.ts` (every curve), `upgrades/*.ts` (the pool), `enemies.ts`, `components.ts`, `kits.ts`, `palette.ts`, `physics.ts` |
| `src/core/` | Pure game rules, no Phaser: RNG, level generator, character, build computation, upgrade offers, naming, saves |
| `src/systems/` | Runtime systems: attacks, combat, enemies, bosses, effects, level rendering |
| `src/scenes/` | Phaser scenes: slots, create, game, UI/HUD, level-up, pause, build screen |

## How to add things

**A new upgrade piece.** Add a record to the right file in `src/data/upgrades/` (stats, components,
elements, modifiers, special, triggers, milestones). Give it a unique `id`, a `category`, a `desc` with
`{rollKey}` placeholders (add `%` after it for percent display), its `rolls` ranges, and a list of
`effects` (`statFlat`, `statPct`, `component`, `mod`, `element`, `special`, `twin`, `trigger`, `flag`).
Use `requires` (for example `hasProjectile:basic` or `hasElement:fire`) so it is only offered when it
builds on what the character has, and `unique` or `maxStacks` to limit it. Nothing else needs to change.
A brand-new delivery shape goes in `src/data/components.ts`; if it needs new behaviour, add a `kind` case
in `src/systems/Attacks.ts`.

**A new enemy type.** Add an entry to `src/data/enemies.ts` with its shape, stats multipliers, speed,
`unlockLevel` and spawn `weight`. Reuse an existing `behavior` or add a new case in
`Enemies.behave()` (`src/systems/Enemies.ts`).

**A new class starting kit.** Add an entry to `KITS` in `src/data/kits.ts`: base stats, per-level growth,
and the starting components of the basic attack and special (component ids from `components.ts`), plus
the nouns used in generated names. Characters store `classId`, so a class picker in the create screen is
the only UI needed.

## Saves

Three slots in localStorage, versioned JSON (`saveVersion: 1`) with a `migrate()` hook in
`src/core/save.ts`. Saves store the list of upgrades taken with their exact rolls, never computed stats,
so balance changes apply to old saves. Save codes are deflated, base64url, with a checksum.
