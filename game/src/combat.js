// Core run + combat rules for Emberbound. Pure logic over G (fx/audio are
// fire-and-forget), so the autopilot can play whole runs headlessly for testing.
import { CARDS, RELICS, POTIONS, REWARD_POOL, makeCard, cardDef } from './cards.js';
import { ALL_ENEMIES, encounterFor } from './enemies.js';
import { genMap, actForRow } from './map.js';
import { makeRng, clamp } from './rng.js';
import { G, PLAYER_POS, enemyPos, say, floater, burst } from './state.js';
import { sfx } from './audio.js';

export function newRun(seed) {
  G.seed = seed; G.rng = makeRng(seed);
  const deck = [];
  for (let i = 0; i < 5; i++) deck.push(makeCard('ember_strike'));
  for (let i = 0; i < 4; i++) deck.push(makeCard('ledger_guard'));
  deck.push(makeCard('ash_dart'));
  G.run = {
    hp: 75, maxHp: 75, gold: 60, deck, relics: ['iron_seal'], potions: ['healing'],
    map: genMap(G.rng), nodeId: null, row: -1,
    stats: { floors: 0, cardsPlayed: 0, damageDealt: 0, damageTaken: 0, kills: 0, goldEarned: 0, elites: 0 },
  };
  G.combat = null; G.reward = null; G.shop = null; G.event = null; G.picker = null;
  G.overlay = null; G.selectedCard = -1; G.log = []; G.startedAt = Date.now();
  G.screen = 'map';
  say('The tower floods below you. Choose your first room.');
}
export const hasRelic = (id) => G.run.relics.includes(id);
export function reachableNodes() {
  const { map, nodeId } = G.run;
  if (!nodeId) return map.rows[0];
  return map.byId[nodeId].next.map((id) => map.byId[id]);
}
export function score() {
  const s = G.run.stats;
  return s.floors * 100 + s.kills * 25 + s.elites * 150 + s.damageDealt + G.run.gold
    + (G.screen === 'victory' ? 1000 + G.run.hp * 10 : 0);
}

export function enterNode(node) {
  const run = G.run;
  run.nodeId = node.id; run.row = node.row; node.visited = true;
  run.stats.floors = Math.max(run.stats.floors, node.row + 1);
  G.selectedCard = -1;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') startCombat(node.type);
  else if (node.type === 'shop') openShop();
  else if (node.type === 'rest') { G.screen = 'rest'; say('A dry alcove. The ledger rests.'); }
  else if (node.type === 'treasure') openTreasure();
  else if (node.type === 'event') openEvent();
}

function makeEnemy(id, row) {
  const def = ALL_ENEMIES[id];
  const scale = 1 + Math.max(0, row) * 0.04;
  const hp = Math.round(def.hp * (def.boss ? 1 : scale) * G.rng.range(0.94, 1.06));
  return {
    id, name: def.name, hp, maxHp: hp, block: 0, scale: def.scale,
    elite: !!def.elite, boss: !!def.boss, phase: 0, moveIdx: G.rng.int(0, def.moves.length - 1),
    intent: null, st: { vuln: 0, weak: 0, burn: 0, str: 0 }, flash: 0, dead: false,
  };
}
function nextIntent(e) {
  const moves = ALL_ENEMIES[e.id].moves;
  e.intent = moves[e.moveIdx % moves.length];
  e.moveIdx++;
}
export function startCombat(kind) {
  const run = G.run, row = run.row;
  const ids = encounterFor(row, G.rng, kind);
  G.combat = {
    kind, turn: 0, energy: 3, maxEnergy: 3, block: hasRelic('iron_seal') ? 6 : 0,
    hand: [], drawPile: G.rng.shuffle([...run.deck]), discard: [], exhaust: [],
    enemies: ids.map((id) => makeEnemy(id, row)),
    st: { vuln: 0, weak: 0, frail: 0, burn: 0, str: 0 },
    powers: { blockPerTurn: 0, drawPerTurn: 0, thorns: 0 },
    firstAttack: true, over: false,
  };
  if (hasRelic('soot_bell')) for (const e of G.combat.enemies) e.st.weak += 1;
  for (const e of G.combat.enemies) nextIntent(e);
  G.screen = 'combat';
  say(kind === 'boss' ? 'The Drowned Archivist opens your ledger.'
    : kind === 'elite' ? 'An elite bars the stair!' : 'Memory given teeth. Fight!');
  startPlayerTurn(true);
}
export function drawCards(n) {
  const c = G.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = G.rng.shuffle(c.discard); c.discard = [];
      say('Discard shuffled into draw pile.');
    }
    c.hand.push(c.drawPile.pop());
  }
  sfx.draw();
}
function startPlayerTurn(first = false) {
  const c = G.combat;
  c.turn++;
  c.block = first ? c.block : 0;
  c.energy = c.maxEnergy
    + (first && hasRelic('ink_stone') ? 1 : 0)
    + (c.turn % 3 === 0 && hasRelic('ash_hourglass') ? 1 : 0);
  if (c.st.burn > 0) { hurtPlayer(c.st.burn, true); c.st.burn--; if (checkEnd()) return; }
  if (c.powers.blockPerTurn) c.block += c.powers.blockPerTurn;
  drawCards(5 + c.powers.drawPerTurn + (first && hasRelic('brass_bookmark') ? 2 : 0));
  G.selectedCard = -1;
}
export function gainBlock(n) {
  const c = G.combat;
  const amt = c.st.frail > 0 ? Math.floor(n * 0.75) : n;
  c.block += amt;
  floater(PLAYER_POS.x, PLAYER_POS.y - 130, `+${amt} Block`, '#7ec8f2', 26);
  sfx.block();
}
function hurtPlayer(raw, ignoreBlock = false) {
  const c = G.combat, run = G.run;
  let dmg = c.st.vuln > 0 && !ignoreBlock ? Math.floor(raw * 1.5) : raw;
  if (!ignoreBlock && c.block > 0) {
    const absorbed = Math.min(c.block, dmg);
    c.block -= absorbed; dmg -= absorbed;
    if (absorbed) floater(PLAYER_POS.x + 40, PLAYER_POS.y - 110, `Blocked ${absorbed}`, '#7ec8f2', 22);
  }
  if (dmg > 0) {
    run.hp -= dmg; run.stats.damageTaken += dmg;
    floater(PLAYER_POS.x, PLAYER_POS.y - 150, `-${dmg}`, '#ff6b5e', 34);
    burst(PLAYER_POS.x, PLAYER_POS.y - 60, '#e84a6f', 12, 150);
    G.shake = Math.max(G.shake, 7); sfx.hurt();
  }
  return dmg;
}
function damageEnemy(e, raw, idx) {
  if (e.dead) return 0;
  let dmg = e.st.vuln > 0 ? Math.floor(raw * 1.5) : raw;
  if (e.block > 0) { const a = Math.min(e.block, dmg); e.block -= a; dmg -= a; }
  const pos = enemyPos(idx, G.combat.enemies.length);
  if (dmg > 0) {
    e.hp -= dmg; G.run.stats.damageDealt += dmg;
    floater(pos.x, pos.y - 150 * e.scale, `${dmg}`, '#ffd166', 36);
    burst(pos.x, pos.y - 60, '#f2762e', 14, 200);
    e.flash = 0.25; G.shake = Math.max(G.shake, 4); sfx.hit();
  } else floater(pos.x, pos.y - 150 * e.scale, 'Blocked', '#7ec8f2', 22);
  if (e.hp <= 0 && !e.dead) {
    e.dead = true; e.hp = 0; G.run.stats.kills++;
    floater(pos.x, pos.y - 190 * e.scale, 'UNWRITTEN', '#f2c14e', 28);
    burst(pos.x, pos.y - 60, '#f2c14e', 34, 280); sfx.death();
  } else if (e.boss) checkBossPhase(e, idx);
  return dmg;
}
function checkBossPhase(e, idx) {
  const frac = e.hp / e.maxHp;
  const phase = frac <= 0.33 ? 2 : frac <= 0.66 ? 1 : 0;
  if (phase <= e.phase) return;
  e.phase = phase; e.st.str += 2; e.block += 15;
  const pos = enemyPos(idx, G.combat.enemies.length);
  floater(pos.x, pos.y - 230, phase === 1 ? 'PHASE II — THE INK RISES' : 'PHASE III — FINAL AUDIT', '#ff4757', 30);
  say(phase === 1 ? 'The Archivist tears out a page — and calls a servant!'
    : 'The Archivist stands. Every debt comes due.');
  if (phase === 1 && G.combat.enemies.filter((x) => !x.dead).length === 1) {
    const imp = makeEnemy('soot_imp', G.run.row); imp.hp = imp.maxHp = 26;
    nextIntent(imp); G.combat.enemies.push(imp);
  }
  G.shake = 10;
}
export function livingEnemies() { return G.combat.enemies.map((e, i) => [e, i]).filter(([e]) => !e.dead); }

export function playCard(handIdx, targetIdx = -1) {
  const c = G.combat;
  if (!c || c.over || handIdx < 0 || handIdx >= c.hand.length) return false;
  const card = c.hand[handIdx], d = cardDef(card);
  if (d.cost > c.energy) { say('Not enough Energy.'); return false; }
  const living = livingEnemies();
  if (!living.length) return false;
  let targets = living;
  if (!d.aoe && (d.dmg || d.vuln || d.weak || d.burn)) {
    const t = targetIdx >= 0 && !c.enemies[targetIdx]?.dead ? targetIdx : living[0][1];
    targets = [[c.enemies[t], t]];
  }
  c.energy -= d.cost;
  c.hand.splice(handIdx, 1);
  G.run.stats.cardsPlayed++;
  sfx.play();
  if (d.type === 'power') sfx.power();
  // Attack resolution (multi-hit, AoE, vulnerability bonus, discard scaling).
  if (d.dmg) {
    let base = d.dmg + c.st.str;
    if (c.firstAttack && hasRelic('ember_charm')) base += 4;
    if (d.dmgPerDiscard) base += c.discard.length * d.dmgPerDiscard;
    if (c.st.weak > 0) base = Math.floor(base * 0.75);
    for (let h = 0; h < (d.hits || 1); h++) {
      for (const [e, i] of targets) {
        const extra = d.bonusVuln && e.st.vuln > 0 ? d.bonusVuln : 0;
        const wasAlive = !e.dead;
        damageEnemy(e, base + extra, i);
        if (d.healOnKill && wasAlive && e.dead) heal(d.healOnKill);
      }
    }
    c.firstAttack = false;
  }
  for (const [e] of targets) {
    if (e.dead) continue;
    if (d.burn) e.st.burn += d.burn;
    if (d.vuln) e.st.vuln += d.vuln;
    if (d.weak) e.st.weak += d.weak;
  }
  if (d.block) gainBlock(d.block);
  if (d.energy) c.energy += d.energy;
  if (d.heal) heal(d.heal);
  if (d.selfDmg) hurtPlayer(d.selfDmg, true);
  if (d.str) { c.st.str += d.str; floater(PLAYER_POS.x, PLAYER_POS.y - 170, `+${d.str} Strength`, '#f2c14e', 26); }
  if (d.blockPerTurn) c.powers.blockPerTurn += d.blockPerTurn;
  if (d.drawPerTurn) c.powers.drawPerTurn += d.drawPerTurn;
  if (d.thorns) c.powers.thorns += d.thorns;
  if (d.draw) drawCards(d.draw);
  if (d.type !== 'power') (d.exhaust ? c.exhaust : c.discard).push(card);
  else c.exhaust.push(card);
  G.selectedCard = -1;
  checkEnd();
  return true;
}
export function heal(n) {
  const run = G.run, before = run.hp;
  run.hp = clamp(run.hp + n, 0, run.maxHp);
  if (run.hp > before) floater(PLAYER_POS.x, PLAYER_POS.y - 150, `+${run.hp - before} HP`, '#7ec86f', 28);
}
export function endTurn() {
  const c = G.combat;
  if (!c || c.over) return;
  const kept = [];
  for (const card of c.hand) (cardDef(card).retain ? kept : c.discard).push(card);
  c.hand = kept;
  for (const k of ['vuln', 'weak', 'frail']) if (c.st[k] > 0) c.st[k]--;
  sfx.turn();
  enemyPhase();
}
function enemyPhase() {
  const c = G.combat;
  for (let i = 0; i < c.enemies.length; i++) {
    const e = c.enemies[i];
    if (e.dead) continue;
    e.block = 0;
    if (e.st.burn > 0) { damageEnemy(e, e.st.burn, i); e.st.burn--; if (e.dead) continue; }
    const m = e.intent;
    if (m) {
      if (m.kind === 'atk' || m.kind === 'drain') {
        let dmg = m.dmg + e.st.str;
        if (e.st.weak > 0) dmg = Math.floor(dmg * 0.75);
        for (let h = 0; h < (m.hits || 1); h++) {
          hurtPlayer(dmg);
          if (c.powers.thorns) damageEnemy(e, c.powers.thorns, i);
          if (G.run.hp <= 0) break;
        }
        if (m.kind === 'drain' && !e.dead) e.hp = Math.min(e.maxHp, e.hp + m.heal);
      } else if (m.kind === 'defend') e.block += m.block;
      else if (m.kind === 'buff') { e.st.str += m.str; floater(enemyPos(i, c.enemies.length).x, enemyPos(i, c.enemies.length).y - 170, `+${m.str} STR`, '#f2762e', 24); }
      else if (m.kind === 'debuff') {
        for (const k of ['weak', 'frail', 'vuln', 'burn']) if (m[k]) c.st[k] += m[k];
        say(`${e.name} marks your ledger.`);
      }
    }
    if (e.st.vuln > 0) e.st.vuln--;
    if (e.st.weak > 0) e.st.weak--;
    nextIntent(e);
    if (checkEnd()) return;
  }
  if (!checkEnd()) startPlayerTurn();
}
function checkEnd() {
  const c = G.combat;
  if (!c || c.over) return true;
  if (G.run.hp <= 0) {
    G.run.hp = 0; c.over = true; G.screen = 'defeat'; sfx.defeat();
    say('Your name fades from the ledger.');
    return true;
  }
  if (c.enemies.every((e) => e.dead)) {
    c.over = true;
    if (c.kind === 'boss') { G.screen = 'victory'; sfx.victory(); say('The crown is dry. The ledger is yours.'); }
    else { if (c.kind === 'elite') G.run.stats.elites++; rollReward(c.kind); }
    return true;
  }
  return false;
}

// ---------- rewards, relics, potions ----------
export function gainGold(n) {
  const amt = Math.round(n * (hasRelic('gilded_quill') ? 1.25 : 1));
  G.run.gold += amt; G.run.stats.goldEarned += amt; sfx.coin();
  return amt;
}
export function rollCardChoices(n = 3) {
  const out = [], seen = new Set();
  while (out.length < n) {
    const r = G.rng.next();
    const rarity = r < 0.08 ? 'rare' : r < 0.42 ? 'uncommon' : 'common';
    const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity && !seen.has(id));
    if (!pool.length) continue;
    const id = G.rng.pick(pool); seen.add(id); out.push(makeCard(id));
  }
  return out;
}
export function randomRelic() {
  const pool = Object.keys(RELICS).filter((id) => !hasRelic(id));
  return pool.length ? G.rng.pick(pool) : null;
}
export function addRelic(id) {
  if (!id || hasRelic(id)) return;
  G.run.relics.push(id);
  if (id === 'wax_heart') { G.run.maxHp += 10; heal(10); }
  say(`Relic gained: ${RELICS[id].name}.`);
}
export function addPotion(id) {
  if (G.run.potions.length >= 3) { say('Potion belt is full.'); return false; }
  G.run.potions.push(id); say(`Potion gained: ${POTIONS[id].name}.`);
  return true;
}
function rollReward(kind) {
  const gold = gainGold(kind === 'elite' ? G.rng.int(45, 70) : G.rng.int(14, 30) + G.run.row * 2);
  G.reward = {
    gold, cards: rollCardChoices(3), picked: false,
    potion: G.rng.chance(0.35) && G.run.potions.length < 3 ? G.rng.pick(Object.keys(POTIONS)) : null,
    relic: kind === 'elite' ? randomRelic() : null, kind,
  };
  if (G.reward.relic) addRelic(G.reward.relic);
  if (G.reward.potion) addPotion(G.reward.potion);
  G.screen = 'reward';
}
export function chooseRewardCard(idx) {
  if (!G.reward || G.reward.picked) return;
  if (idx >= 0) { G.run.deck.push(G.reward.cards[idx]); say('Card added to your deck.'); }
  G.reward.picked = true;
  G.screen = 'map'; G.reward = null;
}
export function usePotion(idx) {
  const run = G.run, id = run.potions[idx];
  if (!id) return false;
  const mult = hasRelic('moth_wing') ? 1.5 : 1;
  const c = G.combat;
  if (id === 'healing') heal(Math.round(15 * mult));
  else if (!c || c.over) { say('That potion needs a fight.'); return false; }
  else if (id === 'ember') livingEnemies().forEach(([e, i]) => damageEnemy(e, Math.round(12 * mult), i));
  else if (id === 'tonic') gainBlock(Math.round(12 * mult));
  else if (id === 'energy') c.energy += Math.round(2 * mult);
  else if (id === 'strength') c.st.str += Math.round(2 * mult);
  else if (id === 'smoke') drawCards(Math.round(3 * mult));
  run.potions.splice(idx, 1);
  sfx.potion();
  if (c) checkEnd();
  return true;
}

// ---------- shop / rest / treasure / events ----------
export function openShop() {
  const disc = hasRelic('flood_pearl') ? 0.8 : 1;
  const price = (base) => Math.round(base * disc * G.rng.range(0.9, 1.15));
  G.shop = {
    cards: rollCardChoices(3).map((card) => ({
      card, price: price({ common: 50, uncommon: 80, rare: 150 }[CARDS[card.id].rarity]), sold: false })),
    relic: (() => { const id = randomRelic(); return id ? { id, price: price(160), sold: false } : null; })(),
    potion: { id: G.rng.pick(Object.keys(POTIONS)), price: price(50), sold: false },
    removePrice: price(75), removed: false,
  };
  G.screen = 'shop';
  say('A drowned merchant polishes dry coins.');
}
export function buyShopItem(kind, idx = 0) {
  const s = G.shop, run = G.run;
  const item = kind === 'card' ? s.cards[idx] : kind === 'relic' ? s.relic : s.potion;
  if (!item || item.sold) return false;
  if (run.gold < item.price) { say('Not enough gold.'); return false; }
  if (kind === 'potion' && run.potions.length >= 3) { say('Potion belt is full.'); return false; }
  run.gold -= item.price; item.sold = true; sfx.coin();
  if (kind === 'card') run.deck.push(item.card);
  if (kind === 'relic') addRelic(item.id);
  if (kind === 'potion') addPotion(item.id);
  return true;
}
export function restHeal() {
  const frac = hasRelic('paper_crane') ? 0.5 : 0.3;
  heal(Math.round(G.run.maxHp * frac));
  G.screen = 'map';
}
export function openPicker(mode) { G.picker = { mode }; G.screen = 'picker'; }
export function pickCard(deckIdx) {
  const mode = G.picker?.mode, run = G.run;
  if (mode === 'upgrade') { run.deck[deckIdx].upgraded = true; say('Card upgraded at the brazier.'); G.screen = 'map'; }
  else if (mode === 'remove') {
    if (run.gold < G.shop.removePrice) { say('Not enough gold.'); G.screen = 'shop'; return; }
    run.gold -= G.shop.removePrice; G.shop.removed = true;
    run.deck.splice(deckIdx, 1); say('A memory, struck from the ledger.'); G.screen = 'shop';
  }
  G.picker = null;
}
export function openTreasure() {
  const gold = gainGold(G.rng.int(40, 80));
  const relic = randomRelic();
  if (relic) addRelic(relic);
  let potion = null;
  if (hasRelic('ledger_key') && G.run.potions.length < 3) {
    potion = G.rng.pick(Object.keys(POTIONS)); addPotion(potion);
  }
  G.treasure = { gold, relic, potion };
  G.screen = 'treasure';
}
export const EVENTS = [
  { title: 'The Sunken Shrine', icon: 'eye',
    text: 'A shrine of dry paper stands in knee-deep ink. An offering bowl waits, already full of other people\'s names.',
    choices: [
      { label: 'Offer 8 HP — gain a relic', run: () => { G.run.hp = Math.max(1, G.run.hp - 8); const r = randomRelic(); addRelic(r); return r ? `The bowl accepts. You take the ${RELICS[r].name}.` : 'The bowl accepts. Nothing remains to give.'; } },
      { label: 'Pray — heal 18 HP', run: () => { heal(18); return 'Warmth, like a page held to lamplight.'; } },
      { label: 'Walk away', run: () => 'The ink closes behind you.' } ] },
  { title: 'A Merchant of Memories', icon: 'coin',
    text: '"Your worst memory," she says, "for my finest card. Fair is fair." Her smile has too many teeth, all of them gold.',
    choices: [
      { label: 'Trade a random card for a rare card', run: () => {
          const i = G.rng.int(0, G.run.deck.length - 1); const gone = G.run.deck.splice(i, 1)[0];
          const rare = G.rng.pick(REWARD_POOL.filter((id) => CARDS[id].rarity === 'rare'));
          G.run.deck.push(makeCard(rare)); return `She pockets ${CARDS[gone.id].name}. You gain ${CARDS[rare].name}.`; } },
      { label: 'Pay 60 gold — upgrade 2 random cards', run: () => {
          if (G.run.gold < 60) return 'She counts your coins and shakes her head.';
          G.run.gold -= 60;
          const pool = G.rng.shuffle(G.run.deck.filter((c) => !c.upgraded));
          pool.slice(0, 2).forEach((c) => { c.upgraded = true; });
          return 'Her pen moves like a needle. Two memories sharpen.'; } },
      { label: 'Refuse politely', run: () => '"Suit yourself, keeper."' } ] },
  { title: 'The Flooded Vault', icon: 'chest',
    text: 'Gold glints under black water. Something with long fingers is counting it, slowly, in the dark.',
    choices: [
      { label: 'Dive in — gain 90 gold, lose 10 HP', run: () => { G.run.hp = Math.max(1, G.run.hp - 10); gainGold(90); return 'Cold hands. Colder gold. You surface richer.'; } },
      { label: 'Skim the surface — gain 35 gold', run: () => { gainGold(35); return 'A modest haul, uncounted by anything.'; } },
      { label: 'Leave it to its counting', run: () => 'The counting does not pause for you.' } ] },
  { title: 'The Copyist\'s Ghost', icon: 'quill',
    text: 'A translucent clerk copies your ledger, page by page, humming. "Almost done," it says. "Shall I improve the ending?"',
    choices: [
      { label: 'Let it edit — upgrade a random card, gain 5 Max HP', run: () => {
          const pool = G.run.deck.filter((c) => !c.upgraded);
          if (pool.length) G.rng.pick(pool).upgraded = true;
          G.run.maxHp += 5; heal(5); return 'The margins bloom with corrections.'; } },
      { label: 'Ask for a potion', run: () => addPotion(G.rng.pick(Object.keys(POTIONS))) ? 'It bottles a paragraph and hands it over.' : 'Your belt is full; it shrugs.' },
      { label: 'Close the book on it', run: () => 'The humming stops mid-note.' } ] },
  { title: 'Ember Rain Shelter', icon: 'flame',
    text: 'Burning pages drift down like slow snow. Under a stone arch, a brazier burns with a blue, patient flame.',
    choices: [
      { label: 'Burn a memory — remove a random starter card', run: () => {
          const i = G.run.deck.findIndex((c) => CARDS[c.id].rarity === 'starter');
          if (i < 0) return 'Nothing left that you are willing to forget.';
          const gone = G.run.deck.splice(i, 1)[0]; return `${CARDS[gone.id].name} curls into ash. Lighter.`; } },
      { label: 'Warm your hands — heal 12, gain 1 potion', run: () => { heal(12); addPotion(G.rng.pick(Object.keys(POTIONS))); return 'Blue flame, warm hands, full belt.'; } },
      { label: 'Press on through the rain', run: () => 'Pages hiss where they land.' } ] },
];
export function openEvent() {
  G.event = { def: G.rng.pick(EVENTS), result: null };
  G.screen = 'event';
}
export function chooseEvent(idx) {
  if (!G.event || G.event.result) return;
  G.event.result = G.event.def.choices[idx].run();
  sfx.power();
}

// ---------- autopilot (headless verification through the real rules) ----------
export function autopilot(seed) {
  G.quiet = true;
  newRun(seed);
  let steps = 0;
  while (steps++ < 4000 && G.screen !== 'victory' && G.screen !== 'defeat') {
    const run = G.run;
    if (G.screen === 'map') {
      const opts = reachableNodes();
      const want = run.hp < run.maxHp * 0.6 ? ['rest', 'shop', 'treasure', 'event', 'battle', 'elite', 'boss']
        : run.hp > run.maxHp * 0.85 && run.deck.length >= 14 ? ['elite', 'battle', 'treasure', 'shop', 'event', 'rest', 'boss']
        : ['battle', 'treasure', 'shop', 'event', 'rest', 'elite', 'boss'];
      const node = [...opts].sort((a, b) => want.indexOf(a.type) - want.indexOf(b.type))[0];
      enterNode(node);
    } else if (G.screen === 'combat') {
      const c = G.combat;
      const incoming = () => livingEnemies().reduce((sum, [e]) => {
        const m = e.intent;
        if (!m || (m.kind !== 'atk' && m.kind !== 'drain')) return sum;
        let dmg = m.dmg + e.st.str;
        if (e.st.weak > 0) dmg = Math.floor(dmg * 0.75);
        return sum + dmg * (m.hits || 1);
      }, 0);
      const healIdx = run.potions.indexOf('healing');
      if (run.hp < 28 && healIdx >= 0) usePotion(healIdx);
      const tonicIdx = run.potions.indexOf('tonic');
      if (incoming() > c.block + 14 && tonicIdx >= 0) usePotion(tonicIdx);
      const emberIdx = run.potions.indexOf('ember');
      if (livingEnemies().length >= 2 && emberIdx >= 0) usePotion(emberIdx);
      const value = (card) => {
        const d = cardDef(card);
        let v = 0;
        if (d.type === 'power') v += 26;
        if (d.dmg) v += d.dmg * (d.hits || 1) * (d.aoe ? livingEnemies().length : 1) * 1.15;
        if (d.block) v += d.block * (incoming() > c.block ? 1.25 : 0.35);
        if (d.draw) v += d.draw * 6;
        if (d.energy) v += d.energy * 7;
        if (d.burn) v += d.burn * 3; if (d.vuln) v += d.vuln * 4; if (d.weak) v += d.weak * 4;
        if (d.heal) v += run.hp < run.maxHp - 8 ? d.heal * 1.4 : -20;
        if (d.selfDmg && run.hp <= 6) v -= 40;
        return v - d.cost * 2;
      };
      let acted = true, guard = 0;
      while (acted && guard++ < 30 && G.screen === 'combat') {
        acted = false;
        const order = c.hand
          .filter((card) => cardDef(card).cost <= c.energy && value(card) > 0)
          .sort((a, b) => value(b) - value(a));
        for (const card of order) {
          const target = livingEnemies().sort((a, b) => a[0].hp - b[0].hp)[0]?.[1] ?? -1;
          if (playCard(c.hand.indexOf(card), target)) { acted = true; break; }
        }
      }
      if (G.screen === 'combat') endTurn();
    } else if (G.screen === 'reward') {
      const best = G.reward.cards.map((card, i) => [card, i])
        .sort((a, b) => (cardDef(b[0]).dmg || 0) - (cardDef(a[0]).dmg || 0))[0];
      chooseRewardCard(best ? best[1] : -1);
    } else if (G.screen === 'shop') {
      const s = G.shop;
      const cardIdx = s.cards.findIndex((it) => !it.sold && run.gold >= it.price + 40);
      if (cardIdx >= 0 && run.deck.length < 26) buyShopItem('card', cardIdx);
      else if (s.relic && !s.relic.sold && run.gold >= s.relic.price) buyShopItem('relic');
      else if (!s.potion.sold && run.gold >= s.potion.price && run.potions.length < 3) buyShopItem('potion');
      G.screen = 'map';
    } else if (G.screen === 'rest') {
      if (run.hp < run.maxHp * 0.65) restHeal();
      else {
        const i = run.deck.findIndex((c) => !c.upgraded && cardDef(c).dmg);
        if (i >= 0) { openPicker('upgrade'); pickCard(i); } else restHeal();
      }
    } else if (G.screen === 'event') {
      if (!G.event.result) chooseEvent(run.hp < 30 ? 1 : 0);
      else { G.event = null; G.screen = 'map'; }
    } else if (G.screen === 'treasure') { G.treasure = null; G.screen = 'map'; }
    else if (G.screen === 'picker') pickCard(0);
    else break;
  }
  const s = run0Stats();
  G.quiet = false;
  return { seed, result: G.screen, steps, ...s };
  function run0Stats() {
    const r = G.run;
    return { hp: r.hp, maxHp: r.maxHp, floor: r.stats.floors, deck: r.deck.length,
      relics: r.relics.length, kills: r.stats.kills, cardsPlayed: r.stats.cardsPlayed,
      damageDealt: r.stats.damageDealt, gold: r.gold, score: score() };
  }
}
export { actForRow };
