// All screens and HUD for Emberbound. Rendering also registers clickable
// regions into G.buttons (action + data); main.js dispatches the clicks.
import { CARDS, RELICS, POTIONS, RARITY_COLOR, TYPE_COLOR, cardDef, cardName, cardText } from './cards.js';
import { intentText } from './enemies.js';
import { NODE_INFO, ACTS, actForRow } from './map.js';
import { G, W, H, PLAYER_POS, enemyPos } from './state.js';
import { drawBackground, drawKeeper, drawEnemy, drawIcon, rr } from './art.js';
import { audioState } from './audio.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", Arial, sans-serif';
export function txt(ctx, s, x, y, size = 18, color = '#f2e8d8', align = 'center', weight = 'bold', font = SANS) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillText(s, x + 1.5, y + 1.5);
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, size, color, lineH = size * 1.28, align = 'center') {
  ctx.font = `600 ${size}px ${SANS}`;
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      txt(ctx, line.trim(), x, yy, size, color, align, '600'); yy += lineH; line = '';
    }
    line += w + ' ';
  }
  if (line.trim()) txt(ctx, line.trim(), x, yy, size, color, align, '600');
  return yy;
}
function btn(x, y, w, h, action, data = {}) {
  G.buttons.push({ x, y, w, h, action, ...data });
  const m = G.mouse;
  return m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h;
}
function panel(ctx, x, y, w, h, fill = 'rgba(18,16,28,0.88)', border = 'rgba(242,193,78,0.55)') {
  rr(ctx, x, y, w, h, 16); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = border; ctx.lineWidth = 2.5; ctx.stroke();
}
export function bigButton(ctx, x, y, w, h, label, action, data = {}, color = '#8a5a24') {
  const hover = btn(x, y, w, h, action, data);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, hover ? '#c98a3e' : color); g.addColorStop(1, hover ? '#9a6528' : '#5e3d18');
  rr(ctx, x, y, w, h, 13); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = hover ? '#ffe2a0' : '#f2c14e'; ctx.lineWidth = hover ? 3.5 : 2.5; ctx.stroke();
  txt(ctx, label, x + w / 2, y + h / 2 + 1, Math.min(24, h * 0.42), '#fff6e0');
  return hover;
}

export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const d = cardDef(card), base = CARDS[card.id];
  ctx.save(); ctx.translate(x, y); ctx.rotate(opts.angle || 0);
  if (opts.glow) { ctx.shadowColor = opts.glow; ctx.shadowBlur = 26; }
  const frame = RARITY_COLOR[base.rarity];
  rr(ctx, -w / 2, -h / 2, w, h, 13);
  const bg = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  bg.addColorStop(0, '#2c2438'); bg.addColorStop(1, '#171222');
  ctx.fillStyle = bg; ctx.fill();
  ctx.strokeStyle = opts.selected ? '#ffe2a0' : frame;
  ctx.lineWidth = opts.selected ? 5 : 3.5; ctx.stroke();
  ctx.shadowBlur = 0;
  // Art window: painted gradient, rays, big icon.
  const aw = w - 18, ah = h * 0.40, ay = -h / 2 + 34;
  rr(ctx, -aw / 2, ay, aw, ah, 9);
  const ag = ctx.createRadialGradient(0, ay + ah * 0.55, 8, 0, ay + ah * 0.55, aw * 0.75);
  ag.addColorStop(0, TYPE_COLOR[d.type] + 'ee'); ag.addColorStop(1, '#14101e');
  ctx.fillStyle = ag; ctx.fill();
  ctx.save(); rr(ctx, -aw / 2, ay, aw, ah, 9); ctx.clip();
  ctx.strokeStyle = 'rgba(255,230,180,0.16)'; ctx.lineWidth = 5;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath(); ctx.moveTo(0, ay + ah * 0.6);
    ctx.lineTo(Math.cos(i * 0.9) * aw, ay + ah * 0.6 + Math.sin(i * 0.9) * aw); ctx.stroke();
  }
  ctx.restore();
  drawIcon(ctx, d.icon, 0, ay + ah / 2, Math.min(aw, ah) * 0.82, '#fff2d8');
  // Name banner + cost orb.
  let nameSize = Math.max(13, w * 0.105);
  ctx.font = `bold ${nameSize}px ${SANS}`;
  while (ctx.measureText(cardName(card)).width > w - 60 && nameSize > 10) {
    nameSize -= 1; ctx.font = `bold ${nameSize}px ${SANS}`;
  }
  txt(ctx, cardName(card), 9, -h / 2 + 17, nameSize,
    card.upgraded ? '#8ee08a' : '#fff6e0');
  ctx.beginPath(); ctx.arc(-w / 2 + 4, -h / 2 + 4, w * 0.135, 0, 7);
  const cg = ctx.createRadialGradient(-w / 2, -h / 2, 2, -w / 2 + 4, -h / 2 + 4, w * 0.14);
  cg.addColorStop(0, '#ffe9a8'); cg.addColorStop(1, '#c98a1e');
  ctx.fillStyle = cg; ctx.fill();
  ctx.strokeStyle = '#5e3d18'; ctx.lineWidth = 2.5; ctx.stroke();
  txt(ctx, `${d.cost}`, -w / 2 + 4, -h / 2 + 5, w * 0.17, '#2c1c08');
  // Type ribbon.
  const ty = ay + ah + 13;
  rr(ctx, -w * 0.31, ty - 11, w * 0.62, 22, 8);
  ctx.fillStyle = TYPE_COLOR[d.type]; ctx.fill();
  txt(ctx, `${d.type.toUpperCase()} · ${base.rarity.toUpperCase()}`, 0, ty + 1, Math.max(10, w * 0.072), '#fff');
  wrap(ctx, cardText(card), 0, ty + 30, w - 20, Math.max(11.5, w * 0.088), '#e8dfca', Math.max(15, w * 0.115));
  if (opts.disabled) {
    rr(ctx, -w / 2, -h / 2, w, h, 13); ctx.fillStyle = 'rgba(8,8,14,0.55)'; ctx.fill();
  }
  if (opts.price !== undefined) {
    rr(ctx, -46, h / 2 - 6, 92, 32, 10);
    ctx.fillStyle = opts.affordable ? '#3d2c12' : '#4a1e1e'; ctx.fill();
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2; ctx.stroke();
    drawIcon(ctx, 'coin', -26, h / 2 + 10, 22, '#f2c14e');
    txt(ctx, `${opts.price}`, 12, h / 2 + 11, 20, opts.affordable ? '#ffd98a' : '#ff9a8a');
  }
  ctx.restore();
}

function statusChips(ctx, list, x, y, alignCenter = true) {
  if (!list.length) return;
  ctx.font = `bold 14px ${SANS}`;
  const widths = list.map(([, label]) => ctx.measureText(label).width + 34);
  let cx = alignCenter ? x - widths.reduce((a, b) => a + b + 6, -6) / 2 : x;
  list.forEach(([icon, label, color], i) => {
    rr(ctx, cx, y, widths[i], 25, 8);
    ctx.fillStyle = 'rgba(12,12,22,0.82)'; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.stroke();
    drawIcon(ctx, icon, cx + 14, y + 12.5, 17, color);
    txt(ctx, label, cx + 27, y + 13, 14, '#f2e8d8', 'left');
    cx += widths[i] + 6;
  });
}
function enemyStatuses(e) {
  const out = [];
  if (e.st.str) out.push(['up', `STR ${e.st.str}`, '#f2762e']);
  if (e.st.vuln) out.push(['brand', `VULN ${e.st.vuln}`, '#ff8a7a']);
  if (e.st.weak) out.push(['down', `WEAK ${e.st.weak}`, '#b48ce8']);
  if (e.st.burn) out.push(['flame', `BURN ${e.st.burn}`, '#ffb36b']);
  return out;
}
function playerStatuses() {
  const c = G.combat, out = [];
  if (c.st.str) out.push(['up', `STR ${c.st.str}`, '#f2762e']);
  if (c.st.vuln) out.push(['brand', `VULN ${c.st.vuln}`, '#ff8a7a']);
  if (c.st.weak) out.push(['down', `WEAK ${c.st.weak}`, '#b48ce8']);
  if (c.st.frail) out.push(['veil', `FRAIL ${c.st.frail}`, '#9fd8e8']);
  if (c.st.burn) out.push(['flame', `BURN ${c.st.burn}`, '#ffb36b']);
  if (c.powers.blockPerTurn) out.push(['shield', `+${c.powers.blockPerTurn} BLK/T`, '#7ec8f2']);
  if (c.powers.drawPerTurn) out.push(['note', `+${c.powers.drawPerTurn} DRAW`, '#8ee08a']);
  if (c.powers.thorns) out.push(['teeth', `THORNS ${c.powers.thorns}`, '#d8b8e8']);
  return out;
}

function drawHUD(ctx) {
  const run = G.run;
  if (!run) return;
  ctx.fillStyle = 'rgba(10,10,18,0.86)'; ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = 'rgba(242,193,78,0.65)'; ctx.fillRect(0, 56, W, 2);
  drawIcon(ctx, 'heart', 34, 28, 30, '#e84a6f');
  rr(ctx, 56, 16, 190, 24, 8); ctx.fillStyle = '#33161e'; ctx.fill();
  const frac = Math.max(0, run.hp / run.maxHp);
  rr(ctx, 58, 18, 186 * frac, 20, 7);
  const hg = ctx.createLinearGradient(56, 0, 246, 0);
  hg.addColorStop(0, '#c62f4d'); hg.addColorStop(1, '#e84a6f');
  ctx.fillStyle = hg; ctx.fill();
  txt(ctx, `${run.hp} / ${run.maxHp}`, 151, 29, 17, '#fff');
  drawIcon(ctx, 'coin', 278, 28, 28, '#f2c14e');
  txt(ctx, `${run.gold}`, 298, 29, 20, '#ffd98a', 'left');
  const act = ACTS[actForRow(Math.max(0, run.row))];
  txt(ctx, run.row < 0 ? 'The Ashen Tower' : `Floor ${run.row + 1} · ${act.name.split('—')[1].trim()}`,
    356, 29, 17, '#cfe4ea', 'left', '600');
  // Relics.
  let rx = 640;
  G.hoverRelic = -1;
  run.relics.forEach((id, i) => {
    const hover = btn(rx, 9, 38, 38, 'relicInfo', { idx: i });
    if (hover) G.hoverRelic = i;
    ctx.beginPath(); ctx.arc(rx + 19, 28, 18, 0, 7);
    ctx.fillStyle = hover ? '#4a3a1c' : '#241c2c'; ctx.fill();
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2; ctx.stroke();
    drawIcon(ctx, RELICS[id].icon, rx + 19, 28, 25, '#ffd98a');
    rx += 44;
  });
  // Potions.
  let px = 1024;
  G.hoverPotion = -1;
  for (let i = 0; i < 3; i++) {
    const id = run.potions[i];
    const hover = btn(px, 7, 42, 42, 'potion', { idx: i });
    if (hover && id) G.hoverPotion = i;
    ctx.beginPath(); ctx.arc(px + 21, 28, 20, 0, 7);
    ctx.fillStyle = id ? '#2c2438' : 'rgba(30,28,40,0.6)'; ctx.fill();
    ctx.strokeStyle = id ? POTIONS[id].color : '#4a4658'; ctx.lineWidth = 2.5; ctx.stroke();
    if (id) {
      ell(ctx, px + 21, 33, 10, 12, POTIONS[id].color);
      ctx.fillStyle = '#3a2a1c'; ctx.fillRect(px + 17, 13, 8, 9);
      drawIcon(ctx, POTIONS[id].icon, px + 21, 34, 16, '#fff6e0');
    }
    px += 48;
  }
  // Deck / help / music buttons.
  const deckHover = btn(1172, 9, 46, 38, 'deck');
  rr(ctx, 1172, 9, 46, 38, 9); ctx.fillStyle = deckHover ? '#3d3350' : '#241c2c'; ctx.fill();
  ctx.strokeStyle = '#8a7aa8'; ctx.lineWidth = 2; ctx.stroke();
  drawIcon(ctx, 'book', 1184, 28, 22, '#d8c9f2');
  txt(ctx, `${run.deck.length}`, 1207, 29, 14, '#d8c9f2');
  const helpHover = btn(1224, 9, 24, 38, 'help');
  txt(ctx, '?', 1236, 29, 24, helpHover ? '#ffe2a0' : '#cfe4ea');
  const musHover = btn(1128, 9, 38, 38, 'music');
  txt(ctx, audioState.music ? '♪' : '✕', 1147, 29, 24, musHover ? '#ffe2a0' : '#cfe4ea');
  // Tooltips.
  if (G.hoverRelic >= 0) {
    const r = RELICS[run.relics[G.hoverRelic]];
    panel(ctx, 560, 64, 360, 64);
    txt(ctx, r.name, 740, 84, 19, '#ffd98a');
    txt(ctx, r.desc, 740, 110, 15, '#e8dfca', 'center', '600');
  }
  if (G.hoverPotion >= 0) {
    const p = POTIONS[run.potions[G.hoverPotion]];
    panel(ctx, 860, 64, 380, 64);
    txt(ctx, `${p.name} — click to use`, 1050, 84, 18, '#ffd98a');
    txt(ctx, p.desc, 1050, 110, 15, '#e8dfca', 'center', '600');
  }
}
function ell(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill();
}

function drawIntent(ctx, e, x, y) {
  const m = e.intent;
  if (!m) return;
  const conf = {
    atk: ['sword', '#ff6b5e', 'ATTACK'], drain: ['heart', '#e84a6f', 'DRAIN'],
    defend: ['shield', '#7ec8f2', 'DEFEND'], buff: ['up', '#f2762e', 'BUFF'],
    debuff: ['down', '#b48ce8', 'HEX'],
  }[m.kind];
  const label = intentText(m, e.st.str);
  ctx.font = `bold 21px ${SANS}`;
  const w = Math.max(96, ctx.measureText(label).width + 58);
  rr(ctx, x - w / 2, y - 24, w, 48, 14);
  ctx.fillStyle = 'rgba(14,12,24,0.92)'; ctx.fill();
  ctx.strokeStyle = conf[1]; ctx.lineWidth = 3; ctx.stroke();
  drawIcon(ctx, conf[0], x - w / 2 + 24, y, 30, conf[1]);
  txt(ctx, label, x + 16, y + 1, 21, '#fff6e0');
  txt(ctx, conf[2], x, y - 36, 12, conf[1]);
}

function handLayout(n) {
  const spacing = n <= 1 ? 0 : Math.min(134, 700 / (n - 1));
  return Array.from({ length: n }, (_, i) => {
    const off = i - (n - 1) / 2;
    return { x: 640 + off * spacing, y: 680 + Math.abs(off) * 12, angle: off * 0.05 };
  });
}

function drawCombat(ctx) {
  const c = G.combat, run = G.run;
  drawBackground(ctx, actForRow(Math.max(0, run.row)), G.time);
  // Keeper + player plate.
  drawKeeper(ctx, PLAYER_POS.x, PLAYER_POS.y, 1.06, G.time);
  txt(ctx, 'THE LEDGER-KEEPER', PLAYER_POS.x, PLAYER_POS.y + 34, 15, '#ffe2a0');
  rr(ctx, PLAYER_POS.x - 92, PLAYER_POS.y + 46, 184, 20, 7);
  ctx.fillStyle = '#33161e'; ctx.fill();
  rr(ctx, PLAYER_POS.x - 90, PLAYER_POS.y + 48, 180 * Math.max(0, run.hp / run.maxHp), 16, 6);
  ctx.fillStyle = '#e84a6f'; ctx.fill();
  txt(ctx, `${run.hp} / ${run.maxHp}`, PLAYER_POS.x, PLAYER_POS.y + 57, 15, '#fff');
  if (c.block > 0) {
    ctx.beginPath(); ctx.arc(PLAYER_POS.x - 112, PLAYER_POS.y + 56, 24, 0, 7);
    ctx.fillStyle = '#1d4a66'; ctx.fill();
    ctx.strokeStyle = '#7ec8f2'; ctx.lineWidth = 3; ctx.stroke();
    drawIcon(ctx, 'shield', PLAYER_POS.x - 112, PLAYER_POS.y + 50, 24, '#bfe6ff');
    txt(ctx, `${c.block}`, PLAYER_POS.x - 112, PLAYER_POS.y + 68, 16, '#fff');
  }
  statusChips(ctx, playerStatuses(), PLAYER_POS.x, PLAYER_POS.y + 74);
  // Enemies.
  const n = c.enemies.length;
  c.enemies.forEach((e, i) => {
    const pos = enemyPos(i, n);
    if (e.dead) {
      ell(ctx, pos.x, pos.y + 6, 62 * e.scale, 13, 'rgba(40,32,36,0.8)');
      drawIcon(ctx, 'ashfall', pos.x, pos.y - 16, 44, 'rgba(200,190,180,0.55)');
      return;
    }
    const targeting = G.selectedCard >= 0;
    if (targeting) {
      ctx.strokeStyle = `rgba(255,226,160,${0.65 + Math.sin(G.time * 6) * 0.3})`;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(pos.x, pos.y - 92 * e.scale, 86 * e.scale, 118 * e.scale, 0, 0, 7); ctx.stroke();
    }
    btn(pos.x - 88 * e.scale, pos.y - 230 * e.scale, 176 * e.scale, 240 * e.scale, 'enemy', { idx: i });
    drawEnemy(ctx, e.id, pos.x, pos.y, e.boss ? 1.3 : e.scale * 0.94, G.time + i * 1.7, e.flash);
    const topY = Math.max(104, pos.y - 252 * (e.boss ? 1.3 : e.scale));
    if (e.boss) drawIntent(ctx, e, pos.x - 228, pos.y - 215);
    else drawIntent(ctx, e, pos.x, topY);
    txt(ctx, e.name.toUpperCase() + (e.elite ? ' ★' : ''), pos.x, pos.y + 34, e.boss ? 19 : 16,
      e.boss ? '#ff8a7a' : '#ffe2a0');
    const bw = Math.min(230, 168 * e.scale);
    rr(ctx, pos.x - bw / 2, pos.y + 46, bw, 20, 7);
    ctx.fillStyle = '#33161e'; ctx.fill();
    rr(ctx, pos.x - bw / 2 + 2, pos.y + 48, (bw - 4) * Math.max(0, e.hp / e.maxHp), 16, 6);
    const eg = ctx.createLinearGradient(pos.x - bw / 2, 0, pos.x + bw / 2, 0);
    eg.addColorStop(0, '#a82c3e'); eg.addColorStop(1, '#e84a6f');
    ctx.fillStyle = eg; ctx.fill();
    txt(ctx, `${e.hp} / ${e.maxHp}`, pos.x, pos.y + 57, 15, '#fff');
    if (e.block > 0) {
      ctx.beginPath(); ctx.arc(pos.x - bw / 2 - 24, pos.y + 56, 21, 0, 7);
      ctx.fillStyle = '#1d4a66'; ctx.fill();
      ctx.strokeStyle = '#7ec8f2'; ctx.lineWidth = 3; ctx.stroke();
      txt(ctx, `${e.block}`, pos.x - bw / 2 - 24, pos.y + 57, 16, '#fff');
    }
    statusChips(ctx, enemyStatuses(e), pos.x, pos.y + 72);
  });
  // Turn + message banner.
  panel(ctx, 452, 66, 376, 40, 'rgba(14,12,24,0.78)', 'rgba(242,193,78,0.4)');
  txt(ctx, c.kind === 'boss' ? `⚔ FINAL BOSS — TURN ${c.turn}` : `TURN ${c.turn}`,
    640, 87, 18, '#ffd98a');
  if (G.message && G.messageT > 0) {
    ctx.font = `600 17px ${SANS}`;
    const w = Math.min(760, ctx.measureText(G.message).width + 44);
    panel(ctx, 640 - w / 2, 112, w, 36, 'rgba(14,12,24,0.72)', 'rgba(255,255,255,0.18)');
    txt(ctx, G.message, 640, 131, 17, '#f2e8d8', 'center', '600');
  }
  if (G.selectedCard >= 0)
    txt(ctx, 'Choose a target — click an enemy (Esc to cancel)', 640, 160, 20, '#ffe2a0');
  // Energy orb.
  const ex = 96, ey = 578;
  const eg2 = ctx.createRadialGradient(ex - 12, ey - 14, 6, ex, ey, 48);
  eg2.addColorStop(0, '#ffe9a8'); eg2.addColorStop(0.55, '#f2a83e'); eg2.addColorStop(1, '#a85e14');
  ctx.beginPath(); ctx.arc(ex, ey, 46, 0, 7); ctx.fillStyle = eg2; ctx.fill();
  ctx.strokeStyle = '#ffe2a0'; ctx.lineWidth = 3.5; ctx.stroke();
  drawIcon(ctx, 'flame', ex, ey - 14, 34, 'rgba(90,40,8,0.75)');
  txt(ctx, `${c.energy}/${c.maxEnergy}`, ex, ey + 20, 25, '#2c1c08');
  txt(ctx, 'ENERGY', ex, ey + 58, 13, '#ffd98a');
  // Piles.
  pile(ctx, 84, 724, c.drawPile.length, 'DRAW', '#2e6f8e', 'drawPile');
  pile(ctx, 1196, 724, c.discard.length, 'DISCARD', '#6b4a2a', 'discardPile');
  pile(ctx, 1104, 724, c.exhaust.length, 'EXHAUST', '#4a3358', 'exhaustPile', 0.78);
  // End turn.
  bigButton(ctx, 1064, 562, 176, 56, 'END TURN ▸', 'endTurn');
  txt(ctx, 'press E', 1152, 634, 13, 'rgba(240,230,210,0.75)', 'center', '600');
  // Hand (hover enlarges; number keys shown).
  const layout = handLayout(c.hand.length);
  G.hoverCard = -1;
  layout.forEach((p, i) => {
    if (G.mouse.x > p.x - 62 && G.mouse.x < p.x + 62 && G.mouse.y > p.y - 104) G.hoverCard = i;
  });
  const order = layout.map((_, i) => i).sort((a, b) =>
    (a === G.hoverCard ? 1 : 0) - (b === G.hoverCard ? 1 : 0));
  for (const i of order) {
    const card = c.hand[i], p = layout[i], d = cardDef(card);
    const hover = i === G.hoverCard, selected = i === G.selectedCard;
    const w = hover || selected ? 176 : 142, h = w * 1.4;
    const y = hover || selected ? p.y - 64 : p.y;
    btn(p.x - w / 2, y - h / 2, w, h, 'card', { idx: i });
    drawCard(ctx, card, p.x, y, w, h, {
      angle: hover || selected ? 0 : p.angle,
      disabled: d.cost > c.energy, selected,
      glow: selected ? '#ffe2a0' : hover ? 'rgba(255,210,130,0.8)' : null,
    });
    ctx.beginPath(); ctx.arc(p.x - w / 2 + 2, y + h / 2 - 4, 13, 0, 7);
    ctx.fillStyle = 'rgba(14,12,24,0.9)'; ctx.fill();
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2; ctx.stroke();
    txt(ctx, `${i + 1}`, p.x - w / 2 + 2, y + h / 2 - 3, 14, '#ffd98a');
  }
  drawHUD(ctx);
}
function pile(ctx, x, y, count, label, color, action, s = 1) {
  const hover = btn(x - 44 * s, y - 58 * s, 88 * s, 116 * s, action);
  for (let i = 2; i >= 0; i--) {
    rr(ctx, x - 40 * s + i * 4, y - 56 * s - i * 4, 80 * s, 112 * s, 10);
    ctx.fillStyle = i === 0 ? color : '#241c2c'; ctx.fill();
    ctx.strokeStyle = hover ? '#ffe2a0' : 'rgba(242,193,78,0.7)'; ctx.lineWidth = 2.5; ctx.stroke();
  }
  drawIcon(ctx, 'flame', x, y - 16 * s, 44 * s, 'rgba(255,240,210,0.9)');
  ctx.beginPath(); ctx.arc(x + 34 * s, y - 52 * s, 19 * s, 0, 7);
  ctx.fillStyle = '#f2c14e'; ctx.fill();
  txt(ctx, `${count}`, x + 34 * s, y - 51 * s, 19 * s, '#2c1c08');
  txt(ctx, label, x, y + 66 * s, 13, '#e8dfca');
}

function mapNodePos(node) {
  const y = node.type === 'boss' ? 134 : 700 - node.row * 37.5;
  return { x: 372 + node.x * 536, y };
}
function drawMap(ctx) {
  const run = G.run;
  drawBackground(ctx, actForRow(Math.max(0, run.row)), G.time);
  panel(ctx, 330, 66, 620, 716, 'rgba(16,14,26,0.82)');
  txt(ctx, 'THE ASHEN TOWER', 640, 88, 21, '#ffd98a', 'center', 'bold', SERIF);
  const { map } = run;
  const reachable = new Set((run.nodeId ? map.byId[run.nodeId].next : map.rows[0].map((n) => n.id)));
  // Act bands.
  ACTS.forEach((act, i) => {
    const yTop = 700 - act.rows[1] * 37.5 - 20, yBot = 700 - act.rows[0] * 37.5 + 20;
    ctx.fillStyle = ['rgba(87,182,232,0.07)', 'rgba(242,118,46,0.07)', 'rgba(255,71,87,0.08)'][i];
    ctx.fillRect(342, yTop, 596, yBot - yTop);
    txt(ctx, `ACT ${['I','II','III'][i]}`, 352, yTop + 12, 13,
      ['#9fd8e8', '#ffb36b', '#ff9a8a'][i], 'left');
  });
  // Paths.
  for (const node of [...map.rows.flat()]) {
    const a = mapNodePos(node);
    for (const nid of node.next) {
      const b = mapNodePos(map.byId[nid]);
      const live = reachable.has(nid) && (node.id === run.nodeId || (!run.nodeId && node.row === -1));
      ctx.strokeStyle = node.visited && map.byId[nid].visited ? 'rgba(242,193,78,0.75)'
        : live ? 'rgba(255,226,160,0.95)' : 'rgba(200,190,210,0.30)';
      ctx.lineWidth = live ? 3.5 : 2.2;
      ctx.setLineDash(live ? [] : [5, 6]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 8, b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  let hoverNode = null;
  for (const node of [...map.rows.flat(), map.boss]) {
    const p = mapNodePos(node), info = NODE_INFO[node.type];
    const isReach = reachable.has(node.id), isHere = node.id === run.nodeId;
    const r = node.type === 'boss' ? 30 : 19;
    const hover = isReach && btn(p.x - r - 4, p.y - r - 4, (r + 4) * 2, (r + 4) * 2, 'node', { id: node.id });
    if (hover) hoverNode = node;
    if (isReach) {
      ctx.beginPath(); ctx.arc(p.x, p.y, r + 7 + Math.sin(G.time * 4) * 2.5, 0, 7);
      ctx.strokeStyle = '#ffe2a0'; ctx.lineWidth = 3.5; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7);
    const ng = ctx.createRadialGradient(p.x - 6, p.y - 7, 3, p.x, p.y, r);
    ng.addColorStop(0, info.color); ng.addColorStop(1, '#1c1626');
    ctx.fillStyle = node.visited && !isHere ? '#3a3644' : ng; ctx.fill();
    ctx.strokeStyle = isHere ? '#fff' : info.color; ctx.lineWidth = isHere ? 4 : 2.5; ctx.stroke();
    drawIcon(ctx, info.icon, p.x, p.y, r * 1.25, node.visited && !isHere ? '#9a94a8' : '#fff6e0');
    if (node.type === 'boss') txt(ctx, 'THE DROWNED ARCHIVIST', p.x + 148, p.y, 14, '#ff8a7a', 'left');
    if (isHere) drawKeeper(ctx, p.x + 54, p.y + 18, 0.32, G.time);
  }
  // Side panels: legend + run summary.
  panel(ctx, 26, 86, 272, 356);
  txt(ctx, 'ROOMS', 162, 116, 20, '#ffd98a', 'center', 'bold', SERIF);
  Object.entries(NODE_INFO).forEach(([type, info], i) => {
    const y = 150 + i * 36;
    ctx.beginPath(); ctx.arc(66, y, 16, 0, 7);
    ctx.fillStyle = '#241c2c'; ctx.fill();
    ctx.strokeStyle = info.color; ctx.lineWidth = 2.5; ctx.stroke();
    drawIcon(ctx, info.icon, 66, y, 21, info.color);
    txt(ctx, info.label, 94, y, 17, '#f2e8d8', 'left', '600');
  });
  txt(ctx, 'Gold rings = rooms you', 162, 398, 15, '#cfe4ea', 'center', '600');
  txt(ctx, 'can enter next.', 162, 420, 15, '#cfe4ea', 'center', '600');
  panel(ctx, 982, 86, 272, 330);
  txt(ctx, 'YOUR LEDGER', 1118, 116, 20, '#ffd98a', 'center', 'bold', SERIF);
  const lines = [
    [`Health`, `${run.hp} / ${run.maxHp}`], ['Gold', `${run.gold}`],
    ['Deck', `${run.deck.length} cards`], ['Relics', `${run.relics.length}`],
    ['Potions', `${run.potions.length} / 3`],
    ['Floor', run.row < 0 ? 'Ground' : `${run.row + 1} of 16`],
    ['Seed', `${G.seed}`],
  ];
  lines.forEach(([k, v], i) => {
    txt(ctx, k, 1012, 156 + i * 36, 16, '#b8c8d2', 'left', '600');
    txt(ctx, v, 1224, 156 + i * 36, 17, '#fff6e0', 'right');
  });
  if (G.message && G.messageT > 0) {
    panel(ctx, 26, 440, 272, 92, 'rgba(16,14,26,0.85)');
    wrap(ctx, G.message, 162, 466, 240, 15.5, '#f2e8d8');
  }
  if (hoverNode) {
    const p = mapNodePos(hoverNode);
    panel(ctx, p.x - 90, p.y - 78, 180, 40);
    txt(ctx, NODE_INFO[hoverNode.type].label, p.x, p.y - 57, 18, '#ffd98a');
  }
  txt(ctx, 'Choose a glowing room to climb. The Archivist waits at the crown.',
    640, 772, 16, 'rgba(242,232,216,0.9)', 'center', '600');
  drawHUD(ctx);
}

function drawTitle(ctx) {
  drawBackground(ctx, 2, G.time);
  drawKeeper(ctx, 268, 612, 1.55, G.time);
  txt(ctx, 'EMBERBOUND', 742, 168, 92, '#ffd98a', 'center', 'bold', SERIF);
  txt(ctx, 'T H E   A S H E N   L E D G E R', 742, 228, 30, '#ffb36b', 'center', 'bold', SERIF);
  wrap(ctx, 'You are the last ledger-keeper of a flooded ash-tower. Burn memory-cards, '
    + 'outwit the things that collect old debts, and unwrite the Drowned Archivist at the crown.',
    742, 282, 660, 19, '#e8dfca', 27);
  bigButton(ctx, 592, 368, 300, 64, '▶  NEW RUN', 'newRun');
  bigButton(ctx, 592, 448, 300, 56, 'HOW TO PLAY', 'help', {}, '#2e5560');
  txt(ctx, `Seed ${G.seed} — add ?seed=N to the address for a fixed tower`, 742, 536, 15,
    'rgba(232,223,202,0.8)', 'center', '600');
  const feats = ['35 cards · upgrades', '12 relics · 6 potions', '12 foes · elite & boss', '15-floor branching tower'];
  feats.forEach((f, i) => {
    const x = 742 + (i % 2 ? 150 : -186), y = 576 + Math.floor(i / 2) * 38;
    drawIcon(ctx, 'flame', x - 128, y, 20, '#f2762e');
    txt(ctx, f, x - 112, y, 16.5, '#f2e8d8', 'left', '600');
  });
  // Decorative fan of sample cards.
  const samples = ['final_entry', 'ember_rain', 'kindle_heart'];
  samples.forEach((id, i) => {
    drawCard(ctx, { id, upgraded: i === 1 }, 1096 + (i - 1) * 80, 692, 118, 166,
      { angle: (i - 1) * 0.22, glow: 'rgba(255,180,90,0.55)' });
  });
}

function drawReward(ctx) {
  drawBackground(ctx, actForRow(Math.max(0, G.run.row)), G.time);
  drawKeeper(ctx, 150, 560, 0.95, G.time);
  txt(ctx, G.reward.kind === 'elite' ? 'ELITE UNWRITTEN!' : 'VICTORY!', 700, 118, 52, '#ffd98a', 'center', 'bold', SERIF);
  let sub = `+${G.reward.gold} gold`;
  if (G.reward.relic) sub += ` · Relic: ${RELICS[G.reward.relic].name}`;
  if (G.reward.potion) sub += ` · Potion: ${POTIONS[G.reward.potion].name}`;
  txt(ctx, sub, 700, 162, 21, '#ffe2a0');
  txt(ctx, 'Choose a card to add to your deck', 700, 198, 19, '#cfe4ea', 'center', '600');
  G.reward.cards.forEach((card, i) => {
    const x = 420 + i * 280, y = 452;
    const hover = btn(x - 105, y - 147, 210, 294, 'rewardCard', { idx: i });
    drawCard(ctx, card, x, y - (hover ? 14 : 0), hover ? 224 : 210, (hover ? 224 : 210) * 1.4,
      { glow: hover ? '#ffe2a0' : 'rgba(255,200,110,0.35)' });
  });
  bigButton(ctx, 610, 668, 180, 54, 'SKIP ▸', 'rewardCard', { idx: -1 }, '#4a4258');
  drawHUD(ctx);
}

function drawShop(ctx) {
  const s = G.shop, run = G.run;
  drawBackground(ctx, actForRow(Math.max(0, run.row)), G.time);
  drawEnemy(ctx, 'drowned_clerk', 138, 520, 1.15, G.time, 0);
  txt(ctx, '"Dry coins only, keeper."', 150, 566, 16, '#cfe4ea', 'center', '600');
  txt(ctx, 'THE DROWNED MARKET', 712, 104, 42, '#ffd98a', 'center', 'bold', SERIF);
  drawIcon(ctx, 'coin', 636, 146, 26, '#f2c14e');
  txt(ctx, `You have ${run.gold} gold`, 656, 147, 20, '#ffd98a', 'left');
  s.cards.forEach((item, i) => {
    const x = 408 + i * 248, y = 356;
    if (item.sold) {
      panel(ctx, x - 84, y - 118, 168, 236, 'rgba(20,18,28,0.7)');
      txt(ctx, 'SOLD', x, y, 26, '#8a94a8');
      return;
    }
    const hover = btn(x - 84, y - 118, 168, 252, 'buyCard', { idx: i });
    drawCard(ctx, item.card, x, y - (hover ? 8 : 0), 168, 236,
      { price: item.price, affordable: run.gold >= item.price, glow: hover ? '#ffe2a0' : null });
  });
  // Relic, potion, removal row.
  const tiles = [];
  if (s.relic) tiles.push({ kind: 'relic', title: RELICS[s.relic.id].name, icon: RELICS[s.relic.id].icon,
    desc: RELICS[s.relic.id].desc, price: s.relic.price, sold: s.relic.sold, action: 'buyRelic' });
  tiles.push({ kind: 'potion', title: POTIONS[s.potion.id].name, icon: POTIONS[s.potion.id].icon,
    desc: POTIONS[s.potion.id].desc, price: s.potion.price, sold: s.potion.sold, action: 'buyPotion' });
  tiles.push({ kind: 'remove', title: 'Strike a Memory', icon: 'redact',
    desc: 'Remove a card from your deck.', price: s.removePrice, sold: s.removed, action: 'removeCard' });
  tiles.forEach((t, i) => {
    const x = 296 + i * 292, y = 560;
    const hover = !t.sold && btn(x, y, 272, 132, t.action);
    panel(ctx, x, y, 272, 132, hover ? 'rgba(44,34,54,0.94)' : 'rgba(18,16,28,0.9)',
      hover ? '#ffe2a0' : 'rgba(242,193,78,0.55)');
    if (t.sold) { txt(ctx, 'SOLD', x + 136, y + 66, 26, '#8a94a8'); return; }
    drawIcon(ctx, t.icon, x + 38, y + 42, 38, '#ffd98a');
    txt(ctx, t.title, x + 74, y + 30, 18, '#fff6e0', 'left');
    wrap(ctx, t.desc, x + 152, y + 66, 216, 14.5, '#cfe4ea', 19);
    drawIcon(ctx, 'coin', x + 96, y + 112, 22, '#f2c14e');
    txt(ctx, `${t.price}`, x + 116, y + 113, 19, run.gold >= t.price ? '#ffd98a' : '#ff9a8a', 'left');
  });
  bigButton(ctx, 1024, 716, 200, 54, 'LEAVE ▸', 'leaveShop', {}, '#4a4258');
  if (G.message && G.messageT > 0) txt(ctx, G.message, 640, 742, 17, '#ffe2a0', 'center', '600');
  drawHUD(ctx);
}

function drawRest(ctx) {
  drawBackground(ctx, actForRow(Math.max(0, G.run.row)), G.time);
  drawKeeper(ctx, 330, 580, 1.25, G.time);
  // Brazier.
  ell(ctx, 640, 596, 120, 26, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = '#3a2c22';
  ctx.beginPath(); ctx.moveTo(556, 520); ctx.lineTo(724, 520); ctx.lineTo(688, 592); ctx.lineTo(592, 592); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 3; ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const fx = 592 + i * 24, fh = 74 + Math.sin(G.time * 5 + i * 1.7) * 18;
    ctx.fillStyle = i % 2 ? 'rgba(242,118,46,0.9)' : 'rgba(255,180,80,0.9)';
    ctx.beginPath(); ctx.moveTo(fx - 17, 522);
    ctx.quadraticCurveTo(fx, 522 - fh, fx + 17, 522);
    ctx.quadraticCurveTo(fx, 500, fx - 17, 522); ctx.fill();
  }
  txt(ctx, 'A DRY ALCOVE', 640, 150, 48, '#ffd98a', 'center', 'bold', SERIF);
  txt(ctx, `Health ${G.run.hp} / ${G.run.maxHp} — the brazier burns blue and patient.`,
    640, 196, 19, '#cfe4ea', 'center', '600');
  const healAmt = Math.round(G.run.maxHp * (G.run.relics.includes('paper_crane') ? 0.5 : 0.3));
  bigButton(ctx, 806, 300, 330, 72, `REST — HEAL ${healAmt} HP`, 'restHeal');
  bigButton(ctx, 806, 396, 330, 72, 'UPGRADE A CARD', 'restUpgrade', {}, '#2e5560');
  txt(ctx, 'Choose one. The tower waits.', 971, 506, 16, '#e8dfca', 'center', '600');
  drawHUD(ctx);
}

function drawEvent(ctx) {
  const ev = G.event;
  drawBackground(ctx, actForRow(Math.max(0, G.run.row)), G.time);
  panel(ctx, 290, 104, 700, 592);
  ctx.beginPath(); ctx.arc(640, 196, 46, 0, 7);
  ctx.fillStyle = '#241c2c'; ctx.fill();
  ctx.strokeStyle = '#b48ce8'; ctx.lineWidth = 3; ctx.stroke();
  drawIcon(ctx, ev.def.icon, 640, 196, 58, '#d8b8f2');
  txt(ctx, ev.def.title, 640, 282, 38, '#ffd98a', 'center', 'bold', SERIF);
  wrap(ctx, ev.def.text, 640, 330, 600, 18.5, '#e8dfca', 26);
  if (!ev.result) {
    ev.def.choices.forEach((ch, i) => {
      bigButton(ctx, 390, 428 + i * 78, 500, 60, ch.label, 'eventChoice', { idx: i },
        i === 0 ? '#6b3a5e' : '#3d3350');
    });
  } else {
    wrap(ctx, ev.result, 640, 452, 580, 20, '#ffe2a0', 28);
    bigButton(ctx, 540, 556, 200, 58, 'CONTINUE ▸', 'eventDone');
  }
  drawHUD(ctx);
}

function drawTreasure(ctx) {
  drawBackground(ctx, actForRow(Math.max(0, G.run.row)), G.time);
  drawKeeper(ctx, 300, 580, 1.15, G.time);
  const t = G.treasure;
  drawIcon(ctx, 'chest', 700, 330, 210, '#f2c14e');
  const glow = ctx.createRadialGradient(700, 330, 20, 700, 330, 260);
  glow.addColorStop(0, 'rgba(255,210,110,0.4)'); glow.addColorStop(1, 'rgba(255,210,110,0)');
  ctx.fillStyle = glow; ctx.fillRect(430, 60, 540, 540);
  txt(ctx, 'TREASURE!', 700, 140, 52, '#ffd98a', 'center', 'bold', SERIF);
  let y = 486;
  txt(ctx, `+${t.gold} gold`, 700, y, 24, '#ffe2a0'); y += 42;
  if (t.relic) {
    drawIcon(ctx, RELICS[t.relic].icon, 560, y, 36, '#ffd98a');
    txt(ctx, `${RELICS[t.relic].name} — ${RELICS[t.relic].desc}`, 590, y, 19, '#f2e8d8', 'left', '600');
    y += 42;
  }
  if (t.potion) { txt(ctx, `Potion: ${POTIONS[t.potion].name}`, 700, y, 20, '#cfe4ea'); y += 42; }
  bigButton(ctx, 600, y + 16, 200, 58, 'CONTINUE ▸', 'treasureDone');
  drawHUD(ctx);
}

function drawPicker(ctx) {
  drawBackground(ctx, actForRow(Math.max(0, G.run.row)), G.time);
  const mode = G.picker.mode;
  txt(ctx, mode === 'upgrade' ? 'CHOOSE A CARD TO UPGRADE' : 'CHOOSE A CARD TO REMOVE',
    640, 92, 34, '#ffd98a', 'center', 'bold', SERIF);
  const deck = G.run.deck, cols = 7, cw = 150, ch = 210;
  deck.forEach((card, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = 640 + (col - (cols - 1) / 2) * (cw + 14);
    const y = 252 + row * (ch * 0.82);
    const eligible = mode !== 'upgrade' || !card.upgraded;
    const hover = eligible && btn(x - cw / 2, y - ch / 2, cw, ch, 'pickCard', { idx: i });
    drawCard(ctx, mode === 'upgrade' && hover ? { ...card, upgraded: true } : card,
      x, y - (hover ? 10 : 0), cw, ch, { disabled: !eligible, glow: hover ? '#8ee08a' : null });
  });
  bigButton(ctx, 560, 726, 160, 50, 'CANCEL', 'pickerCancel', {}, '#4a4258');
  drawHUD(ctx);
}

function drawEnd(ctx, victory) {
  drawBackground(ctx, victory ? 0 : 2, G.time);
  if (victory) drawKeeper(ctx, 300, 600, 1.5, G.time);
  else drawEnemy(ctx, 'drowned_archivist', 300, 590, 1.35, G.time, 0);
  txt(ctx, victory ? 'THE LEDGER IS YOURS' : 'UNWRITTEN', 770, 150, victory ? 54 : 72,
    victory ? '#ffd98a' : '#ff8a7a', 'center', 'bold', SERIF);
  wrap(ctx, victory
    ? 'Dawn dries the crown. Every debt is settled, every name restored — including yours.'
    : 'The ink takes another keeper. Somewhere below, a new name is being written in.',
    770, 208, 620, 19, '#e8dfca', 27);
  const s = G.run.stats;
  const secs = Math.max(0, Math.round((Date.now() - G.startedAt) / 1000));
  const rows = [
    ['Floors climbed', `${s.floors} / 16`], ['Foes unwritten', `${s.kills}`],
    ['Elites defeated', `${s.elites}`], ['Cards played', `${s.cardsPlayed}`],
    ['Damage dealt', `${s.damageDealt}`], ['Damage taken', `${s.damageTaken}`],
    ['Deck size', `${G.run.deck.length} cards`], ['Relics', `${G.run.relics.length}`],
    ['Gold held', `${G.run.gold}`], ['Time', `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`],
  ];
  panel(ctx, 520, 252, 500, 356);
  rows.forEach(([k, v], i) => {
    const x = 770 + (i % 2 ? 128 : -128), y = 292 + Math.floor(i / 2) * 56;
    txt(ctx, k.toUpperCase(), x, y, 13, '#9fb8c4');
    txt(ctx, v, x, y + 24, 23, '#fff6e0');
  });
  const score = s.floors * 100 + s.kills * 25 + s.elites * 150 + s.damageDealt + G.run.gold
    + (victory ? 1000 + G.run.hp * 10 : 0);
  txt(ctx, `SCORE  ${score}`, 770, 640, 34, '#ffd98a');
  bigButton(ctx, 560, 682, 200, 56, '▶ NEW RUN', 'newRun');
  bigButton(ctx, 780, 682, 200, 56, 'TITLE', 'title', {}, '#4a4258');
}

function drawDeckOverlay(ctx) {
  ctx.fillStyle = 'rgba(6,6,12,0.88)'; ctx.fillRect(0, 0, W, H);
  txt(ctx, `YOUR DECK — ${G.run.deck.length} CARDS`, 640, 52, 32, '#ffd98a', 'center', 'bold', SERIF);
  const sorted = [...G.run.deck].sort((a, b) =>
    CARDS[a.id].type.localeCompare(CARDS[b.id].type) || cardDef(a).cost - cardDef(b).cost);
  const cols = 8, cw = 136, ch = 190;
  sorted.forEach((card, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = 640 + (col - (cols - 1) / 2) * (cw + 12);
    const y = 196 + row * (ch * 0.86);
    if (y < 760) drawCard(ctx, card, x, y, cw, ch);
  });
  bigButton(ctx, 560, 726, 160, 50, 'CLOSE (D)', 'closeOverlay', {}, '#4a4258');
}
function drawHelpOverlay(ctx) {
  ctx.fillStyle = 'rgba(6,6,12,0.9)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 190, 64, 900, 640);
  txt(ctx, 'HOW TO PLAY', 640, 112, 40, '#ffd98a', 'center', 'bold', SERIF);
  const cols = [
    ['THE CLIMB', [
      'Pick glowing rooms on the tower map.',
      'Battle, elite, shop, rest, event and',
      'treasure rooms branch across 3 acts.',
      'Defeat the Drowned Archivist on',
      'floor 16 to win the run.',
      '',
      'After each fight choose 1 of 3 cards',
      '(or skip). Elites and treasure grant',
      'relics — permanent passive powers.',
    ]],
    ['COMBAT', [
      'You have 3 Energy each turn.',
      'Click a card (or press 1–9) to play it;',
      'attack cards then ask for a target.',
      'Enemy INTENT bubbles show exactly',
      'what they will do next — plan Block!',
      '',
      'Block absorbs damage, then fades.',
      'Burn ticks each turn. Vulnerable',
      'takes +50%. Weak deals −25%.',
    ]],
    ['CONTROLS', [
      'Mouse — play cards, choose rooms',
      '1–9 — select / play a card',
      'E or Space — end turn',
      'D — view your deck',
      'Esc — cancel targeting / close',
      'M — toggle ambient music',
      'H — this help',
      '',
      'Click a potion (top right) to drink it.',
      'Rest to heal, or upgrade a card (+).',
    ]],
  ];
  cols.forEach(([title, lines], i) => {
    const x = 330 + i * 310;
    txt(ctx, title, x, 168, 21, '#ffb36b');
    lines.forEach((l, j) => txt(ctx, l, x, 206 + j * 30, 15.5, '#e8dfca', 'center', '600'));
  });
  bigButton(ctx, 540, 624, 200, 54, 'CLOSE', 'closeOverlay');
}

function drawFx(ctx, dt) {
  for (const g of G.fx.ghosts) {
    const t = Math.min(1, g.t / 0.38), e = 1 - (1 - t) * (1 - t);
    const x = g.x + (g.tx - g.x) * e, y = g.y + (g.ty - g.y) * e - Math.sin(t * Math.PI) * 90;
    ctx.globalAlpha = 1 - t * 0.55;
    drawCard(ctx, g.card, x, y, 120 * (1 - t * 0.4), 168 * (1 - t * 0.4), { angle: t * 0.5 });
    ctx.globalAlpha = 1;
  }
  for (const p of G.fx.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ell(ctx, p.x, p.y, p.r, p.r, p.color);
  }
  ctx.globalAlpha = 1;
  for (const f of G.fx.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - (f.t / f.life) ** 2);
    txt(ctx, f.text, f.x, f.y - f.t * 56, f.size, f.color, 'center', 'bold', SERIF);
  }
  ctx.globalAlpha = 1;
}

export function draw(ctx, dt = 0) {
  G.buttons = [];
  ctx.save();
  if (G.shake > 0.2) ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
  switch (G.screen) {
    case 'title': drawTitle(ctx); break;
    case 'map': drawMap(ctx); break;
    case 'combat': drawCombat(ctx); break;
    case 'reward': drawReward(ctx); break;
    case 'shop': drawShop(ctx); break;
    case 'rest': drawRest(ctx); break;
    case 'event': drawEvent(ctx); break;
    case 'treasure': drawTreasure(ctx); break;
    case 'picker': drawPicker(ctx); break;
    case 'victory': drawEnd(ctx, true); break;
    case 'defeat': drawEnd(ctx, false); break;
    default: drawTitle(ctx);
  }
  drawFx(ctx, dt);
  if (G.overlay === 'deck' && G.run) drawDeckOverlay(ctx);
  if (G.overlay === 'help') drawHelpOverlay(ctx);
  ctx.restore();
}
