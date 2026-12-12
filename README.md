[![Make the best roguelike deckbuilder game](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![Rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/bimaadijaya007/emberbound-ashen-ledger/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![Reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/bimaadijaya007/emberbound-ashen-ledger/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

# Emberbound: The Ashen Ledger

An original roguelike deckbuilder in a single static page — no libraries, no network, no image or audio assets. Everything is procedural canvas art and synthesized WebAudio.

You are the last ledger-keeper of a flooded ash-tower. Burn memory-cards to climb 15 branching floors across three acts — the Flooded Stacks, the Wax Galleries, the Ashen Crown — and unwrite the Drowned Archivist who collects old debts at the top.

## How to play

1. **Climb:** pick a glowing room on the tower map — battle, elite, rest, shop, event, or treasure. Every route branches; the boss waits on floor 16.
2. **Fight:** you have **3 Energy** per turn and a hand of 5 cards. Click a card (or press **1–9**) to play it; attacks ask you to click a target. Enemy **intent bubbles** show exactly what each foe will do next, so spend Block wisely.
3. **Build:** after each victory choose 1 of 3 cards (or skip). Elites and treasure grant **relics** with permanent passive effects. Rest to heal or upgrade a card (+). Shops sell cards, relics and potions — or strike a memory from your deck.
4. **Statuses:** Burn ticks every turn, Vulnerable takes +50% damage, Weak deals −25%, Frail blocks less. Exhaust removes a card for the fight; Retain keeps it in hand. Powers stay active all combat.

## Features

- **35 cards** (attack / skill / power, three rarities, costs 0–3, every card upgradeable): multi-hit, AoE, draw, energy gain, discard-scaling, heal-on-kill and more
- **12 foes** with distinct intent patterns — Soot Imps, Wax Golems, Ink Wraiths, Rust Knights — plus 2 elites and a three-phase boss that summons servants and gains Strength
- **12 relics, 6 potions**, a shop with card removal, rest sites, 5 branching story events, treasure rooms
- Branching 15-floor map over 3 acts, each with its own painted backdrop, flooded reflections and drifting embers
- Animations throughout: fanned hand with hover zoom, card flight, hit flash and shake, floating damage, particles
- Synthesized sound effects and an ambient pad (toggle with **M**)
- Deterministic seeded runs: add `?seed=N` to the address; victory/defeat screens report full run stats and score

## Controls

| Input | Action |
|---|---|
| Mouse | Play cards, pick targets, choose rooms and rewards |
| `1`–`9` | Select / play a card from hand |
| `E` or `Space` | End turn |
| `D` | View your deck |
| `H` | Help overlay |
| `M` | Toggle ambient music |
| `Esc` | Cancel targeting / close overlay |

Click a potion in the top-right to drink it. Run locally with `node serve.ts`, then open http://localhost:8080.

Built for the make.fun bounty [Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).
