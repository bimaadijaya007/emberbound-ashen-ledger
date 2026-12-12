// Emberbound entry point: canvas, input dispatch, game loop, screenshot scenes
// (?shot=play|map|reward|boss) and the headless autopilot test hook.
import { G, W, H, PLAYER_POS, enemyPos, say } from './state.js';
import { draw } from './render.js';
import { makeCard, cardDef } from './cards.js';
import {
  newRun, enterNode, startCombat, playCard, endTurn, usePotion, chooseRewardCard,
  buyShopItem, restHeal, openPicker, pickCard, chooseEvent, autopilot, livingEnemies,
} from './combat.js';
import { ensureAudio, setMusic, audioState, sfx } from './audio.js';

const canvas = document.getElementById('game');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
G.seed = Number(params.get('seed')) || Math.floor(1 + Math.random() * 999998);
G.shotMode = params.has('shot');

function toLogical(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * (W / r.width), y: (ev.clientY - r.top) * (H / r.height) };
}
canvas.addEventListener('pointermove', (ev) => { Object.assign(G.mouse, toLogical(ev)); });
canvas.addEventListener('pointerdown', (ev) => {
  Object.assign(G.mouse, toLogical(ev), { down: true });
  ensureAudio(); if (audioState.music) setMusic(true);
  const b = [...G.buttons].reverse().find((btn) =>
    G.mouse.x >= btn.x && G.mouse.x <= btn.x + btn.w && G.mouse.y >= btn.y && G.mouse.y <= btn.y + btn.h);
  if (b) dispatch(b);
});
canvas.addEventListener('pointerup', () => { G.mouse.down = false; });

function needsTarget(card) {
  const d = cardDef(card);
  return !d.aoe && (d.dmg || d.vuln || d.weak || d.burn) && livingEnemies().length > 1;
}
function tryPlayCard(idx, targetIdx = -1, fromBtn = null) {
  const c = G.combat;
  if (!c || idx < 0 || idx >= c.hand.length) return;
  const card = c.hand[idx], d = cardDef(card);
  if (d.cost > c.energy) { say('Not enough Energy.'); return; }
  if (targetIdx < 0 && needsTarget(card)) {
    G.selectedCard = G.selectedCard === idx ? -1 : idx;
    if (G.selectedCard >= 0) say('Choose a target.');
    return;
  }
  const target = targetIdx >= 0 ? enemyPos(targetIdx, c.enemies.length)
    : (d.dmg && livingEnemies().length ? enemyPos(livingEnemies()[0][1], c.enemies.length) : PLAYER_POS);
  G.fx.ghosts.push({
    card, t: 0, tx: target.x, ty: target.y - 90,
    x: fromBtn ? fromBtn.x + fromBtn.w / 2 : 640, y: fromBtn ? fromBtn.y + fromBtn.h / 2 : 690,
  });
  playCard(idx, targetIdx);
}

function dispatch(b) {
  sfx.click();
  switch (b.action) {
    case 'newRun': newRun(G.screen === 'title' ? G.seed : G.seed + 1); break;
    case 'title': G.screen = 'title'; break;
    case 'help': G.overlay = G.overlay === 'help' ? null : 'help'; break;
    case 'deck': if (G.run) G.overlay = G.overlay === 'deck' ? null : 'deck'; break;
    case 'closeOverlay': G.overlay = null; break;
    case 'music': ensureAudio(); setMusic(!audioState.music); break;
    case 'node': enterNode(G.run.map.byId[b.id]); break;
    case 'card': tryPlayCard(b.idx, -1, b); break;
    case 'enemy': if (G.selectedCard >= 0) tryPlayCard(G.selectedCard, b.idx); break;
    case 'endTurn': endTurn(); break;
    case 'potion': usePotion(b.idx); break;
    case 'rewardCard': chooseRewardCard(b.idx); break;
    case 'buyCard': buyShopItem('card', b.idx); break;
    case 'buyRelic': buyShopItem('relic'); break;
    case 'buyPotion': buyShopItem('potion'); break;
    case 'removeCard':
      if (G.run.gold >= G.shop.removePrice && !G.shop.removed) openPicker('remove');
      else say(G.shop.removed ? 'The merchant has done enough cutting.' : 'Not enough gold.');
      break;
    case 'leaveShop': G.screen = 'map'; break;
    case 'restHeal': restHeal(); break;
    case 'restUpgrade': openPicker('upgrade'); break;
    case 'eventChoice': chooseEvent(b.idx); break;
    case 'eventDone': G.event = null; G.screen = 'map'; break;
    case 'treasureDone': G.treasure = null; G.screen = 'map'; break;
    case 'pickCard': pickCard(b.idx); break;
    case 'pickerCancel': G.screen = G.picker.mode === 'upgrade' ? 'rest' : 'shop'; G.picker = null; break;
    case 'drawPile': say(`${G.combat.drawPile.length} cards in your draw pile. Press D for your deck.`); break;
    case 'discardPile': say(`${G.combat.discard.length} cards in discard — they reshuffle when draw runs out.`); break;
    case 'exhaustPile': say(`${G.combat.exhaust.length} cards exhausted for this fight.`); break;
    default: break;
  }
}

window.addEventListener('keydown', (ev) => {
  ensureAudio(); if (audioState.music) setMusic(true);
  const k = ev.key.toLowerCase();
  if (k === 'escape') { G.selectedCard = -1; G.overlay = null; return; }
  if (k === 'h') { G.overlay = G.overlay === 'help' ? null : 'help'; return; }
  if (k === 'm') { setMusic(!audioState.music); return; }
  if (k === 'd' && G.run) { G.overlay = G.overlay === 'deck' ? null : 'deck'; return; }
  if (G.overlay) return;
  if (G.screen === 'title' && (k === 'enter' || k === ' ')) { newRun(G.seed); return; }
  if (G.screen !== 'combat') return;
  if (k === 'e' || k === ' ') { ev.preventDefault(); endTurn(); return; }
  const n = Number(k);
  if (n >= 1 && n <= 9) tryPlayCard(n - 1);
});

// ---------- deterministic screenshot scenes (real game state, posed) ----------
function enrichRun() {
  const run = G.run;
  run.deck.push(makeCard('cinder_arc'), makeCard('branding_iron', true), makeCard('ink_veil'),
    makeCard('twin_quills'), makeCard('kindle_heart'), makeCard('floodgate'), makeCard('ashen_waltz'));
  run.relics = ['iron_seal', 'ember_charm', 'brass_bookmark', 'soot_bell'];
  run.potions = ['ember', 'healing'];
  run.gold = 143; run.hp = 58;
}
function setupShot(name) {
  newRun(G.seed);
  G.time = 2.35; G.messageT = 99;
  if (name === 'play') {
    enrichRun();
    G.run.row = 6;
    startCombat('battle');
    const c = G.combat;
    // Guarantee two readable foes with varied intents and statuses.
    while (c.enemies.length < 2) c.enemies.push({ ...c.enemies[0], st: { vuln: 0, weak: 0, burn: 0, str: 0 } });
    c.enemies = c.enemies.slice(0, 2);
    const [a, b] = c.enemies;
    a.name = 'Cinder Hound'; a.id = 'cinder_hound'; a.scale = 1.0;
    a.hp = 24; a.maxHp = 42; a.block = 0; a.st = { vuln: 2, weak: 0, burn: 3, str: 0 };
    a.intent = { kind: 'atk', dmg: 6, hits: 2 };
    b.name = 'Bell Ringer'; b.id = 'bell_ringer'; b.scale = 1.04;
    b.hp = 37; b.maxHp = 44; b.block = 8; b.st = { vuln: 0, weak: 1, burn: 0, str: 2 };
    b.intent = { kind: 'buff', str: 2 };
    c.hand = [makeCard('ember_rain'), makeCard('branding_iron', true), makeCard('ink_veil'),
      makeCard('twin_quills'), makeCard('kindle_heart')];
    c.energy = 3; c.block = 9; c.turn = 3; c.st.str = 1;
    c.discard = Array.from({ length: 7 }, () => makeCard('ember_strike'));
    c.exhaust = [makeCard('marginalia'), makeCard('pyre_offering')];
    c.drawPile = Array.from({ length: 6 }, () => makeCard('ledger_guard'));
    say('Floor 7 · The Wax Galleries — the hound is Vulnerable and Burning!');
    G.fx.floaters.push({ x: 800, y: 300, text: '12', color: '#ffd166', size: 38, t: 0.25, life: 99 });
  } else if (name === 'map') {
    enrichRun();
    let node = G.run.map.rows[0][1];
    for (let r = 0; r < 7; r++) {
      node.visited = true;
      G.run.nodeId = node.id; G.run.row = node.row;
      const next = node.next.map((id) => G.run.map.byId[id]);
      node = next[Math.min(1, next.length - 1)];
    }
    G.screen = 'map';
    say('Act II — choose your route to the crown.');
  } else if (name === 'reward') {
    enrichRun();
    G.run.row = 8; G.run.relics.push('gilded_quill');
    G.reward = {
      gold: 64, kind: 'elite', relic: 'gilded_quill', potion: 'ember', picked: false,
      cards: [makeCard('ember_rain'), makeCard('inkwell'), makeCard('final_entry')],
    };
    G.screen = 'reward';
  } else if (name === 'boss') {
    enrichRun();
    G.run.row = 15; G.run.hp = 62; G.run.potions = ['ember', 'healing', 'energy'];
    startCombat('boss');
    const c = G.combat, boss = c.enemies[0];
    boss.hp = 138; boss.maxHp = 195; boss.block = 15; boss.phase = 1;
    boss.st = { vuln: 2, weak: 0, burn: 4, str: 2 };
    boss.intent = { kind: 'atk', dmg: 8, hits: 2 };
    c.enemies.push({
      id: 'soot_imp', name: 'Soot Imp', hp: 26, maxHp: 26, block: 0, scale: 0.82,
      elite: false, boss: false, phase: 0, moveIdx: 1, intent: { kind: 'atk', dmg: 6 },
      st: { vuln: 0, weak: 1, burn: 0, str: 0 }, flash: 0, dead: false,
    });
    c.hand = [makeCard('final_entry', true), makeCard('ashfall'), makeCard('floodgate'),
      makeCard('ashen_waltz'), makeCard('pyre_offering')];
    c.energy = 3; c.block = 12; c.turn = 6; c.st.str = 2;
    c.discard = Array.from({ length: 11 }, () => makeCard('ember_strike'));
    c.exhaust = [makeCard('marginalia')];
    c.drawPile = Array.from({ length: 4 }, () => makeCard('ledger_guard'));
    say('Phase II — the ink rises. Every debt comes due.');
  }
  G.messageT = 99;
}

// ---------- autopilot verification hook ----------
window.__game = { G, autopilot, newRun };
if (params.has('autopilot')) {
  const count = Math.max(1, Number(params.get('autopilot')) || 5);
  const results = [];
  for (let i = 0; i < count; i++) {
    try { results.push(autopilot(G.seed + i)); }
    catch (err) { results.push({ seed: G.seed + i, result: 'ERROR', error: String(err && err.stack || err) }); }
  }
  const json = JSON.stringify(results);
  document.title = `AUTOPILOT ${json}`;
  document.getElementById('status').textContent = `AUTOPILOT ${json}`;
  console.log('AUTOPILOT', json);
  G.screen = 'title';
} else if (G.shotMode) {
  setupShot(params.get('shot'));
}

let last = performance.now(), statusTick = 0;
function frame(now) {
  const dt = G.shotMode ? 0 : Math.min(0.05, (now - last) / 1000);
  last = now;
  G.time += dt;
  if (G.messageT > 0 && G.messageT < 90) G.messageT -= dt;
  G.shake = Math.max(0, G.shake - dt * 26);
  for (const f of G.fx.floaters) f.t += dt;
  G.fx.floaters = G.fx.floaters.filter((f) => f.t < f.life);
  for (const p of G.fx.particles) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt;
  }
  G.fx.particles = G.fx.particles.filter((p) => p.t < p.life);
  for (const g of G.fx.ghosts) g.t += dt;
  G.fx.ghosts = G.fx.ghosts.filter((g) => g.t < 0.4);
  if (G.combat) for (const e of G.combat.enemies) e.flash = Math.max(0, e.flash - dt);
  draw(ctx, dt);
  if (++statusTick % 30 === 0) {
    document.getElementById('status').textContent = G.run
      ? `Emberbound: ${G.screen}, HP ${G.run.hp}/${G.run.maxHp}, gold ${G.run.gold}, floor ${G.run.row + 1}`
      : 'Emberbound: title screen';
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
