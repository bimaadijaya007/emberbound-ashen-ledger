// Procedural canvas art for Emberbound: painted tower backgrounds per act,
// hand-drawn vector sprites for the keeper and every enemy, and card icons.
// No image assets, no libraries — everything is shapes and gradients.
import { W, H } from './state.js';

export const ACT_PALETTES = [
  { sky: ['#0b2536', '#123a4d', '#1a5a63'], glow: '#7fd4c1', floor: '#0d2f3a', accent: '#57b6e8', name: 'Flooded Stacks' },
  { sky: ['#241430', '#3d1f3a', '#6b2d3a'], glow: '#ffb36b', floor: '#2c1830', accent: '#f2762e', name: 'Wax Galleries' },
  { sky: ['#1a0b12', '#38121c', '#5c1a1a'], glow: '#ff8a5e', floor: '#240d12', accent: '#ff4757', name: 'Ashen Crown' },
];
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export { rr };
function ell(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function poly(ctx, pts, color) {
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fill();
}
function line(ctx, x1, y1, x2, y2, color, w = 3) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
// Deterministic pseudo-random from an integer (stable scenery, no flicker).
const prand = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export function drawBackground(ctx, act, time, opts = {}) {
  const p = ACT_PALETTES[act] || ACT_PALETTES[0];
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, p.sky[0]); g.addColorStop(0.55, p.sky[1]); g.addColorStop(1, p.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Great arched window with moon / burning crown.
  const wx = W / 2, wy = 300;
  const glow = ctx.createRadialGradient(wx, wy, 40, wx, wy, 460);
  glow.addColorStop(0, p.glow + '55'); glow.addColorStop(1, p.glow + '00');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(wx - 190, 560); ctx.lineTo(wx - 190, 260);
  ctx.quadraticCurveTo(wx - 190, 60, wx, 52);
  ctx.quadraticCurveTo(wx + 190, 60, wx + 190, 260);
  ctx.lineTo(wx + 190, 560); ctx.closePath(); ctx.clip();
  const wg = ctx.createLinearGradient(0, 40, 0, 560);
  wg.addColorStop(0, act === 2 ? '#5c2430' : '#9fc6d8'); wg.addColorStop(1, act === 2 ? '#2a1016' : '#33566b');
  ctx.fillStyle = wg; ctx.fillRect(wx - 190, 40, 380, 520);
  ell(ctx, wx + 70, 170, 52, 52, act === 2 ? '#ffb36b' : '#f4ecd8');
  ell(ctx, wx + 52, 158, 46, 46, act === 2 ? '#8a3a34' : '#b9d2de');
  // Distant flooded rooftops / spires.
  ctx.fillStyle = 'rgba(10,18,28,0.75)';
  for (let i = 0; i < 9; i++) {
    const bx = wx - 190 + i * 46, bh = 90 + prand(i * 7 + act) * 170;
    ctx.fillRect(bx, 560 - bh, 34, bh);
    poly(ctx, [[bx - 3, 560 - bh], [bx + 17, 560 - bh - 42], [bx + 37, 560 - bh]], 'rgba(10,18,28,0.85)');
    ctx.fillStyle = 'rgba(255,196,110,0.85)';
    for (let k = 0; k < 4; k++) if (prand(i * 31 + k) > 0.45)
      ctx.fillRect(bx + 6 + prand(i + k * 3) * 20, 560 - bh + 16 + k * 34, 5, 8);
    ctx.fillStyle = 'rgba(10,18,28,0.75)';
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(8,12,20,0.9)'; ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(wx - 190, 560); ctx.lineTo(wx - 190, 260);
  ctx.quadraticCurveTo(wx - 190, 60, wx, 52);
  ctx.quadraticCurveTo(wx + 190, 60, wx + 190, 260);
  ctx.lineTo(wx + 190, 560); ctx.stroke();
  line(ctx, wx, 56, wx, 560, 'rgba(8,12,20,0.75)', 8);
  line(ctx, wx - 190, 300, wx + 190, 300, 'rgba(8,12,20,0.6)', 6);
  // Bookshelf walls left and right with hundreds of spines.
  for (const side of [0, 1]) {
    const sx = side ? W - 168 : 0;
    ctx.fillStyle = 'rgba(16,12,18,0.88)'; ctx.fillRect(sx, 70, 168, 520);
    for (let shelf = 0; shelf < 6; shelf++) {
      const sy = 96 + shelf * 84;
      for (let i = 0; i < 11; i++) {
        const bw = 9 + prand(shelf * 40 + i + side * 99) * 6;
        const bh = 52 + prand(shelf * 17 + i * 3 + side) * 18;
        const hue = ['#7a3b34', '#33566b', '#6b5a2e', '#3f5a3a', '#5a3a6b', '#8a6a3a'][Math.floor(prand(i * 7 + shelf) * 6)];
        ctx.fillStyle = hue; ctx.globalAlpha = 0.82;
        ctx.fillRect(sx + 8 + i * 14.5, sy + 70 - bh, bw, bh);
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(242,193,78,0.5)';
        ctx.fillRect(sx + 8 + i * 14.5, sy + 70 - bh + 7, bw, 2);
      }
      ctx.fillStyle = '#241a20'; ctx.fillRect(sx, sy + 70, 168, 9);
    }
  }
  // Hanging lanterns on chains.
  for (const lx of [238, 1042, 420, 860]) {
    const sway = Math.sin(time * 0.9 + lx) * 5;
    line(ctx, lx, 0, lx + sway, 118, 'rgba(0,0,0,0.55)', 3);
    const lg = ctx.createRadialGradient(lx + sway, 138, 4, lx + sway, 138, 74);
    lg.addColorStop(0, 'rgba(255,196,110,0.75)'); lg.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = lg; ctx.fillRect(lx + sway - 76, 62, 152, 152);
    rr(ctx, lx + sway - 13, 118, 26, 38, 6); ctx.fillStyle = '#2c2018'; ctx.fill();
    ell(ctx, lx + sway, 137, 7, 11, '#ffd98a');
    poly(ctx, [[lx + sway - 16, 120], [lx + sway, 106], [lx + sway + 16, 120]], '#1c1410');
  }
  // Flooded floor with reflections and ripples.
  const fg = ctx.createLinearGradient(0, 560, 0, H);
  fg.addColorStop(0, p.floor); fg.addColorStop(1, '#06090f');
  ctx.fillStyle = fg; ctx.fillRect(0, 560, W, H - 560);
  ctx.fillStyle = p.glow + '22'; ctx.fillRect(wx - 170, 560, 340, H - 560);
  for (let i = 0; i < 46; i++) {
    const rx = prand(i * 13 + act) * W, ry = 574 + prand(i * 29) * 200;
    const len = 26 + prand(i * 7) * 90, a = 0.05 + 0.1 * Math.abs(Math.sin(time * 1.3 + i));
    ctx.fillStyle = `rgba(190,225,235,${a})`;
    ctx.fillRect(rx + Math.sin(time + i) * 6, ry, len, 2.5);
  }
  line(ctx, 0, 560, W, 560, 'rgba(255,220,170,0.16)', 3);
  // Drifting embers / motes.
  for (let i = 0; i < 42; i++) {
    const ex = (prand(i * 3) * W + time * (9 + prand(i) * 16)) % W;
    const ey = 700 - ((prand(i * 11) * 640 + time * (14 + prand(i * 5) * 26)) % 660);
    ell(ctx, ex, ey, 1.8 + prand(i * 7) * 2.4, 1.8 + prand(i * 7) * 2.4,
      act === 0 ? 'rgba(170,230,220,0.5)' : 'rgba(255,170,90,0.65)');
  }
  if (opts.vignette !== false) {
    const v = ctx.createRadialGradient(W / 2, H / 2, 340, W / 2, H / 2, 860);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.52)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }
}

function shadow(ctx, x, y, rx) { ell(ctx, x, y, rx, rx * 0.22, 'rgba(0,0,0,0.42)'); }
function eyes(ctx, x, y, gap, color = '#ffd98a', r = 4) {
  ell(ctx, x - gap, y, r, r * 1.25, color); ell(ctx, x + gap, y, r, r * 1.25, color);
}

export function drawKeeper(ctx, x, y, s = 1, time = 0) {
  const bob = Math.sin(time * 2.1) * 4 * s;
  shadow(ctx, x, y + 8, 74 * s);
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(s, s);
  // Cloak: layered teal robe with gold trim, wind-torn hem.
  const cg = ctx.createLinearGradient(0, -190, 0, 0);
  cg.addColorStop(0, '#2e7d86'); cg.addColorStop(0.6, '#1d5566'); cg.addColorStop(1, '#123a4a');
  ctx.fillStyle = cg; ctx.beginPath();
  ctx.moveTo(0, -196);
  ctx.quadraticCurveTo(56, -182, 62, -110);
  ctx.quadraticCurveTo(76, -40, 88, 2);
  ctx.lineTo(52, -14); ctx.lineTo(30, 2); ctx.lineTo(4, -16); ctx.lineTo(-24, 2);
  ctx.lineTo(-50, -14); ctx.lineTo(-86, 2);
  ctx.quadraticCurveTo(-74, -50, -60, -112);
  ctx.quadraticCurveTo(-54, -184, 0, -196); ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.85)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-58, -112); ctx.quadraticCurveTo(0, -88, 60, -112); ctx.stroke();
  // Hood and shadowed face.
  ell(ctx, 0, -178, 40, 44, '#17424f');
  ell(ctx, 0, -172, 29, 33, '#0c1c26');
  eyes(ctx, 0, -176, 11, '#ffd98a', 4.2);
  poly(ctx, [[-40, -196], [0, -238], [42, -194], [18, -206], [-16, -208]], '#1d5566');
  // Ember scarf.
  ctx.fillStyle = '#c65a2e'; ctx.beginPath();
  ctx.moveTo(-30, -140); ctx.quadraticCurveTo(0, -124, 32, -140);
  ctx.quadraticCurveTo(40, -112, 18, -104); ctx.quadraticCurveTo(-4, -116, -26, -106);
  ctx.quadraticCurveTo(-38, -122, -30, -140); ctx.fill();
  poly(ctx, [[24, -112], [66, -66 + Math.sin(time * 3) * 6], [34, -58], [12, -98]], '#a84a24');
  // Belt, satchel, potion bottles.
  ctx.fillStyle = '#4a3220'; ctx.fillRect(-46, -78, 92, 13);
  rr(ctx, -44, -66, 34, 40, 6); ctx.fillStyle = '#6b4a2a'; ctx.fill();
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(-44, -66, 34, 8);
  ell(ctx, 34, -52, 9, 12, '#e84a6f'); ell(ctx, 52, -50, 8, 11, '#57b6e8');
  ctx.fillStyle = '#3a2a1c'; ctx.fillRect(30, -70, 8, 8); ctx.fillRect(48, -68, 8, 8);
  // Ledger in left arm.
  ctx.save(); ctx.translate(-62, -96); ctx.rotate(-0.24);
  rr(ctx, -30, -40, 60, 80, 6); ctx.fillStyle = '#5a2e2e'; ctx.fill();
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 3; rr(ctx, -24, -34, 48, 68, 4); ctx.stroke();
  ell(ctx, 0, 0, 13, 13, '#f2c14e'); ell(ctx, 0, 0, 8, 8, '#5a2e2e');
  ctx.restore();
  // Lantern arm (right) with warm glow.
  line(ctx, 48, -118, 92, -84, '#1d5566', 17);
  const lg = ctx.createRadialGradient(102, -58, 4, 102, -58, 92);
  lg.addColorStop(0, 'rgba(255,205,120,0.8)'); lg.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = lg; ctx.fillRect(8, -152, 188, 188);
  rr(ctx, 88, -84, 28, 44, 6); ctx.fillStyle = '#2c2018'; ctx.fill();
  ell(ctx, 102, -62, 8, 13, '#ffe2a0');
  poly(ctx, [[86, -84], [102, -98], [118, -84]], '#1c1410');
  line(ctx, 92, -84, 102, -98, '#1c1410', 4);
  ctx.restore();
}

export function drawEnemy(ctx, id, x, y, s = 1, time = 0, flash = 0) {
  const bob = Math.sin(time * 1.9 + x * 0.01) * 5 * s;
  shadow(ctx, x, y + 10, 82 * s);
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(s, s);
  const P = {
    dark: '#23202e', cloth: '#3a3350', skin: '#c9b8a3', bone: '#e8dcc4',
    red: '#b03a2e', orange: '#f2762e', gold: '#f2c14e', teal: '#2e7d86', ink: '#141824',
  };
  switch (id) {
    case 'soot_imp': {
      poly(ctx, [[-30, -90], [-96, -150], [-64, -66], [-104, -44], [-34, -52]], '#4a2430');
      poly(ctx, [[30, -90], [96, -150], [64, -66], [104, -44], [34, -52]], '#4a2430');
      ell(ctx, 0, -66, 40, 48, '#6b3436'); ell(ctx, 0, -52, 25, 30, '#9a5a4a');
      ell(ctx, 0, -126, 34, 30, '#7a3b34');
      poly(ctx, [[-26, -146], [-58, -188], [-12, -158]], P.bone);
      poly(ctx, [[26, -146], [58, -188], [12, -158]], P.bone);
      poly(ctx, [[-34, -126], [-64, -112], [-32, -104]], '#7a3b34');
      poly(ctx, [[34, -126], [64, -112], [32, -104]], '#7a3b34');
      eyes(ctx, 0, -130, 13, '#ffd166', 5);
      poly(ctx, [[-14, -108], [-6, -94], [0, -108], [7, -94], [14, -108], [10, -98], [-10, -98]], P.bone);
      line(ctx, -36, -84, -70, -40, '#6b3436', 13); line(ctx, 36, -84, 70, -40, '#6b3436', 13);
      poly(ctx, [[-70, -40], [-86, -22], [-60, -26]], P.bone);
      poly(ctx, [[70, -40], [86, -22], [60, -26]], P.bone);
      ctx.strokeStyle = '#6b3436'; ctx.lineWidth = 8; ctx.beginPath();
      ctx.moveTo(30, -24); ctx.quadraticCurveTo(88, -16, 82, -64); ctx.stroke();
      poly(ctx, [[82, -64], [68, -84], [96, -82]], P.orange);
      break;
    }
    case 'flood_rat': {
      ctx.strokeStyle = '#8a6a72'; ctx.lineWidth = 9; ctx.beginPath();
      ctx.moveTo(66, -34); ctx.quadraticCurveTo(140, -20, 128, -78); ctx.stroke();
      ell(ctx, 0, -52, 76, 44, '#5a4a52'); ell(ctx, -8, -40, 54, 30, '#77626c');
      ell(ctx, -72, -66, 34, 27, '#65525c');
      ell(ctx, -58, -96, 15, 18, '#77626c'); ell(ctx, -58, -96, 8, 11, '#c98a96');
      ell(ctx, -88, -72, 5, 6, '#ffd166'); ell(ctx, -104, -58, 7, 6, '#c98a96');
      poly(ctx, [[-102, -48], [-94, -32], [-86, -48]], P.bone);
      for (const lx of [-44, -16, 30, 56]) line(ctx, lx, -18, lx - 4, 2, '#4a3a42', 11);
      for (let i = 0; i < 7; i++) line(ctx, -40 + i * 15, -92, -34 + i * 15, -112 - (i % 3) * 6, '#3f323a', 4);
      ell(ctx, 24, -78, 20, 12, 'rgba(87,182,232,0.35)');
      break;
    }
    case 'paper_moth': {
      const flap = Math.sin(time * 7) * 0.22;
      for (const dir of [-1, 1]) {
        ctx.save(); ctx.scale(dir, 1); ctx.rotate(flap * dir * -0.4);
        ell(ctx, 74, -128, 66, 40, '#d8c9a8'); ell(ctx, 62, -70, 50, 30, '#c4b08c');
        ell(ctx, 88, -132, 17, 17, '#6b4a5e'); ell(ctx, 88, -132, 8, 8, P.gold);
        ell(ctx, 52, -66, 11, 11, '#8a5a4a');
        ctx.restore();
      }
      ell(ctx, 0, -92, 24, 58, '#8a7358'); ell(ctx, 0, -92, 13, 46, '#a8906c');
      ell(ctx, 0, -158, 21, 20, '#77624a'); eyes(ctx, 0, -162, 9, '#2c2018', 5);
      ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 4;
      for (const dir of [-1, 1]) { ctx.beginPath(); ctx.moveTo(dir * 8, -174);
        ctx.quadraticCurveTo(dir * 38, -206, dir * 56, -196); ctx.stroke();
        ell(ctx, dir * 58, -195, 6, 6, P.gold); }
      for (let i = 0; i < 4; i++) line(ctx, -14, -122 + i * 24, 14, -122 + i * 24, '#6b563e', 4);
      break;
    }
    case 'drowned_clerk': case 'auditor': {
      const tall = id === 'auditor' ? 1.12 : 1;
      ctx.scale(1, tall);
      poly(ctx, [[-42, -150], [42, -150], [56, 0], [-56, 0]], id === 'auditor' ? '#2c2438' : '#2e3a44');
      poly(ctx, [[-16, -150], [0, -96], [16, -150], [8, -70], [-8, -70]], '#d8d2c4');
      poly(ctx, [[-5, -146], [5, -146], [3, -92], [0, -80], [-3, -92]], P.red);
      ell(ctx, 0, -176, 27, 32, '#b9c4bd');
      ell(ctx, 0, -196, 30, 16, '#1c2028');
      eyes(ctx, 0, -180, 10, id === 'auditor' ? '#ff6b5e' : '#9fd8e8', 4);
      line(ctx, -10, -158, 10, -158, '#5a6a66', 4);
      if (id === 'auditor') {
        ctx.strokeStyle = P.gold; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(-13, -180, 12, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.arc(13, -180, 12, 0, 7); ctx.stroke();
        poly(ctx, [[-24, -202], [-44, -238], [-8, -212]], P.bone);
        poly(ctx, [[24, -202], [44, -238], [8, -212]], P.bone);
      }
      line(ctx, -42, -132, -76, -74, id === 'auditor' ? '#2c2438' : '#2e3a44', 16);
      line(ctx, 42, -132, 76, -74, id === 'auditor' ? '#2c2438' : '#2e3a44', 16);
      ctx.save(); ctx.translate(76, -66); ctx.rotate(0.18);
      rr(ctx, -26, -34, 52, 68, 5); ctx.fillStyle = '#4a2e3a'; ctx.fill();
      ctx.strokeStyle = P.gold; ctx.lineWidth = 3; rr(ctx, -20, -28, 40, 56, 4); ctx.stroke();
      for (let i = 0; i < 4; i++) line(ctx, -13, -16 + i * 11, 13, -16 + i * 11, 'rgba(242,193,78,0.7)', 3);
      ctx.restore();
      for (let i = 0; i < 5; i++) ell(ctx, -36 + i * 18, -6 - (i % 2) * 8, 4, 9, 'rgba(127,212,193,0.65)');
      break;
    }
    case 'wax_golem': {
      ell(ctx, 0, -78, 66, 78, '#d8c49a'); ell(ctx, 0, -66, 48, 58, '#e8d8b0');
      ell(ctx, -62, -104, 26, 52, '#cbb488'); ell(ctx, 62, -104, 26, 52, '#cbb488');
      ell(ctx, -66, -40, 22, 20, '#bfa87c'); ell(ctx, 66, -40, 22, 20, '#bfa87c');
      ell(ctx, 0, -168, 36, 34, '#e2d0a4');
      for (let i = 0; i < 6; i++) {
        const dx = -44 + i * 18;
        poly(ctx, [[dx, -138], [dx + 7, -102 - (i % 3) * 16], [dx + 14, -138]], '#efe0ba');
      }
      ell(ctx, 0, -214, 7, 16, P.orange); ell(ctx, 0, -208, 4, 9, '#ffd98a');
      line(ctx, 0, -198, 0, -188, '#3a2a1c', 4);
      eyes(ctx, 0, -170, 14, '#7a3b1e', 5);
      ell(ctx, 0, -146, 12, 7, '#8a6a42');
      ell(ctx, 0, -84, 17, 22, '#f2762e'); ell(ctx, 0, -84, 9, 13, '#ffd98a');
      break;
    }
    case 'ink_wraith': {
      const cg = ctx.createLinearGradient(0, -210, 0, 0);
      cg.addColorStop(0, '#2c3350'); cg.addColorStop(1, 'rgba(20,24,40,0.25)');
      ctx.fillStyle = cg; ctx.beginPath();
      ctx.moveTo(0, -212);
      ctx.quadraticCurveTo(58, -196, 52, -110);
      ctx.quadraticCurveTo(70, -40, 44, -8); ctx.lineTo(24, -34); ctx.lineTo(6, -4);
      ctx.lineTo(-14, -36); ctx.lineTo(-34, -6); ctx.lineTo(-52, -40);
      ctx.quadraticCurveTo(-66, -120, -50, -176);
      ctx.quadraticCurveTo(-38, -208, 0, -212); ctx.fill();
      ell(ctx, 0, -178, 30, 36, '#0c0f1c');
      eyes(ctx, 0, -182, 12, '#b48ce8', 5);
      ell(ctx, 0, -156, 8, 12, '#05070e');
      ctx.strokeStyle = 'rgba(90,70,160,0.8)'; ctx.lineWidth = 7;
      for (const dir of [-1, 1]) { ctx.beginPath(); ctx.moveTo(dir * 44, -120);
        ctx.quadraticCurveTo(dir * 96, -92, dir * 88, -40 + Math.sin(time * 3 + dir) * 8); ctx.stroke();
        poly(ctx, [[dir * 88, -40], [dir * 104, -18], [dir * 74, -22]], '#4a3a78'); }
      ell(ctx, 0, -104, 15, 19, 'rgba(180,140,232,0.55)');
      break;
    }
    case 'cinder_hound': {
      ctx.strokeStyle = '#4a2c28'; ctx.lineWidth = 10; ctx.beginPath();
      ctx.moveTo(72, -88); ctx.quadraticCurveTo(126, -110, 118, -160); ctx.stroke();
      ell(ctx, 118, -166, 10, 18, P.orange);
      ell(ctx, 0, -76, 78, 42, '#5a3630'); ell(ctx, -6, -64, 56, 28, '#74463c');
      for (const lx of [-52, -28, 38, 60]) { line(ctx, lx, -44, lx - 3, -2, '#4a2c28', 13);
        poly(ctx, [[lx - 10, 0], [lx + 8, 0], [lx, -12]], P.bone); }
      ell(ctx, -84, -104, 36, 29, '#65403a');
      poly(ctx, [[-112, -96], [-142, -80], [-108, -72]], '#54322e');
      poly(ctx, [[-140, -82], [-128, -62], [-118, -80]], P.bone);
      poly(ctx, [[-96, -130], [-108, -168], [-72, -138]], '#4a2c28');
      poly(ctx, [[-66, -132], [-62, -172], [-40, -136]], '#4a2c28');
      ell(ctx, -92, -110, 6, 7, '#ffd166');
      for (let i = 0; i < 6; i++) poly(ctx, [[-58 + i * 19, -112], [-48 + i * 19, -148 - (i % 2) * 14], [-38 + i * 19, -112]], i % 2 ? P.orange : '#c65a2e');
      break;
    }
    case 'bell_ringer': {
      poly(ctx, [[-38, -146], [38, -146], [62, 0], [-62, 0]], '#4a3a5e');
      poly(ctx, [[-38, -146], [0, -60], [38, -146], [24, -30], [-24, -30]], '#5e4a78');
      ell(ctx, 0, -172, 26, 30, P.skin);
      poly(ctx, [[-30, -188], [30, -188], [16, -224], [-16, -224]], P.gold);
      ell(ctx, 0, -186, 33, 8, '#c99a34');
      eyes(ctx, 0, -174, 10, '#2c2018', 4);
      ell(ctx, 0, -152, 9, 11, '#6b4a42');
      line(ctx, 40, -126, 84, -96, '#4a3a5e', 15);
      poly(ctx, [[66, -128], [102, -128], [112, -74], [56, -74]], '#d8a83e');
      ell(ctx, 84, -70, 30, 8, '#b98a2e'); ell(ctx, 84, -60, 8, 8, '#6b563e');
      line(ctx, -40, -126, -72, -70, '#4a3a5e', 15);
      ctx.strokeStyle = 'rgba(242,193,78,0.5)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(84, -100, 52 + Math.sin(time * 4) * 5, -0.7, 0.9); ctx.stroke();
      break;
    }
    case 'rust_knight': {
      poly(ctx, [[-44, -138], [44, -138], [54, -30], [-54, -30]], '#6b4a3e');
      poly(ctx, [[-44, -138], [0, -100], [44, -138], [38, -60], [-38, -60]], '#85604e');
      ell(ctx, 0, -172, 32, 36, '#7a5a48');
      poly(ctx, [[-32, -186], [32, -186], [24, -140], [-24, -140]], '#8a6a54');
      ctx.fillStyle = '#1c1410'; ctx.fillRect(-22, -178, 44, 8);
      eyes(ctx, 0, -174, 11, '#ff8a5e', 3.6);
      poly(ctx, [[0, -208], [54, -238 + Math.sin(time * 3) * 5], [16, -196], [58, -202], [6, -190]], P.red);
      ell(ctx, -52, -132, 24, 22, '#85604e'); ell(ctx, 52, -132, 24, 22, '#85604e');
      poly(ctx, [[-96, -128], [-52, -140], [-46, -60], [-72, -22], [-96, -60]], '#5e4234');
      ctx.strokeStyle = P.gold; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-88, -118); ctx.lineTo(-56, -126); ctx.lineTo(-54, -66); ctx.lineTo(-72, -38); ctx.lineTo(-88, -66); ctx.closePath(); ctx.stroke();
      line(ctx, 56, -120, 96, -158, '#85604e', 15);
      line(ctx, 92, -154, 138, -216, '#c8ccd2', 8);
      poly(ctx, [[138, -216], [128, -190], [150, -196]], '#c8ccd2');
      line(ctx, 78, -140, 106, -168, P.gold, 7);
      ctx.fillStyle = '#4a3226'; ctx.fillRect(-40, -34, 80, 34);
      break;
    }
    case 'tide_hag': case 'furnace_widow': {
      const widow = id === 'furnace_widow';
      poly(ctx, [[-40, -150], [40, -150], [72, 0], [-72, 0]], widow ? '#3a1e2c' : '#24424a');
      poly(ctx, [[-40, -150], [0, -70], [40, -150], [52, -10], [-52, -10]], widow ? '#52283c' : '#2e5560');
      ell(ctx, 0, -176, 27, 31, widow ? '#d8b8a8' : '#a8bfae');
      for (let i = 0; i < 7; i++) {
        const hx = -30 + i * 10;
        ctx.strokeStyle = widow ? '#1c1016' : '#d8e2d2'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(hx, -198);
        ctx.quadraticCurveTo(hx * 1.7, -140, hx * 1.5 + Math.sin(time * 2 + i) * 5, -92); ctx.stroke();
      }
      eyes(ctx, 0, -180, 10, widow ? '#ff8a5e' : '#7fd4c1', 4);
      poly(ctx, [[-9, -156], [9, -156], [0, -142]], widow ? '#6b3a42' : '#4a6a5e');
      if (widow) {
        ell(ctx, 0, -96, 24, 28, '#2c1418'); ell(ctx, 0, -96, 16, 20, P.orange); ell(ctx, 0, -92, 8, 12, '#ffd98a');
        ctx.strokeStyle = 'rgba(20,10,16,0.75)'; ctx.lineWidth = 3;
        for (let i = 0; i < 5; i++) line(ctx, -34 + i * 17, -206, -40 + i * 20, -150, 'rgba(20,10,16,0.6)', 3);
      } else {
        ell(ctx, 0, -98, 16, 20, 'rgba(127,212,193,0.5)');
        line(ctx, 52, -150, 74, -6, '#4a3220', 8);
        ell(ctx, 50, -166, 14, 17, '#7fd4c1'); ell(ctx, 50, -166, 7, 9, '#e8fff8');
      }
      line(ctx, -42, -128, -78, -78, widow ? '#3a1e2c' : '#24424a', 14);
      line(ctx, 42, -128, 74, -84, widow ? '#3a1e2c' : '#24424a', 14);
      break;
    }
    case 'drowned_archivist': {
      // Halo ring of keys behind the crown.
      ctx.strokeStyle = 'rgba(242,193,78,0.75)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, -196, 74, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + time * 0.25;
        const kx = Math.cos(a) * 74, ky = -196 + Math.sin(a) * 74;
        ell(ctx, kx, ky, 7, 7, P.gold);
        line(ctx, kx, ky, kx + Math.cos(a) * 16, ky + Math.sin(a) * 16, P.gold, 4);
      }
      const cg = ctx.createLinearGradient(0, -220, 0, 0);
      cg.addColorStop(0, '#33243e'); cg.addColorStop(0.6, '#241a30'); cg.addColorStop(1, '#140e1e');
      ctx.fillStyle = cg; ctx.beginPath();
      ctx.moveTo(0, -224);
      ctx.quadraticCurveTo(74, -208, 84, -110);
      ctx.quadraticCurveTo(104, -30, 118, 2);
      ctx.lineTo(70, -20); ctx.lineTo(38, 2); ctx.lineTo(0, -24); ctx.lineTo(-38, 2);
      ctx.lineTo(-72, -20); ctx.lineTo(-118, 2);
      ctx.quadraticCurveTo(-102, -40, -84, -112);
      ctx.quadraticCurveTo(-72, -210, 0, -224); ctx.fill();
      ctx.strokeStyle = 'rgba(242,193,78,0.8)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-80, -120); ctx.quadraticCurveTo(0, -88, 82, -120); ctx.stroke();
      ell(ctx, 0, -196, 38, 44, '#c4b4a4');
      poly(ctx, [[-38, -220], [-20, -258], [0, -228], [20, -258], [38, -220], [22, -210], [-22, -210]], P.gold);
      eyes(ctx, 0, -200, 14, '#ff4757', 5.5);
      line(ctx, -13, -168, 13, -168, '#5e4a42', 5);
      for (let i = 0; i < 6; i++) ell(ctx, -44 + i * 18, -150 + (i % 2) * 10, 4, 10, 'rgba(127,212,193,0.7)');
      // Great open ledger held before him.
      ctx.save(); ctx.translate(0, -78);
      poly(ctx, [[0, -52], [-78, -66], [-78, 22], [0, 8]], '#e8dcc4');
      poly(ctx, [[0, -52], [78, -66], [78, 22], [0, 8]], '#dcccae');
      poly(ctx, [[0, -52], [-84, -68], [-84, 28], [0, 14]], 'rgba(90,46,46,0.9)');
      poly(ctx, [[0, -52], [84, -68], [84, 28], [0, 14]], 'rgba(74,36,36,0.9)');
      poly(ctx, [[0, -50], [-72, -62], [-72, 18], [0, 6]], '#efe4c8');
      poly(ctx, [[0, -50], [72, -62], [72, 18], [0, 6]], '#e4d6b4');
      for (let i = 0; i < 5; i++) {
        line(ctx, -62, -44 + i * 13, -12, -36 + i * 13, 'rgba(90,60,40,0.75)', 3.5);
        line(ctx, 12, -36 + i * 13, 62, -44 + i * 13, 'rgba(90,60,40,0.75)', 3.5);
      }
      ell(ctx, 0, -16, 13, 13, P.red); ell(ctx, 0, -16, 7, 7, '#ffd98a');
      ctx.restore();
      line(ctx, -76, -128, -118, -70, '#241a30', 20);
      line(ctx, 76, -128, 118, -70, '#241a30', 20);
      ell(ctx, -122, -62, 13, 16, '#c4b4a4'); ell(ctx, 122, -62, 13, 16, '#c4b4a4');
      break;
    }
    default: ell(ctx, 0, -90, 50, 80, P.cloth);
  }
  if (flash > 0) {
    ctx.globalAlpha = Math.min(0.75, flash * 3);
    ell(ctx, 0, -100, 62, 100, '#ffffff');
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// Small vector icons for cards, intents, relics, map nodes and statuses.
export function drawIcon(ctx, name, x, y, s, color = '#f2e8d8') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 24, s / 24);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const P = (pts, fill = true) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    pts.slice(1).forEach(([a, b]) => ctx.lineTo(a, b)); ctx.closePath(); fill ? ctx.fill() : ctx.stroke(); };
  const L = (a, b, c, d) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); };
  const C = (a, b, r, fill = true) => { ctx.beginPath(); ctx.arc(a, b, r, 0, 7); fill ? ctx.fill() : ctx.stroke(); };
  switch (name) {
    case 'sword': case 'verdict': case 'final':
      P([[4, -20], [10, -8], [2, 10], [-4, 4], [0, -12]]); L(-2, 8, -10, 16); L(-12, 4, -2, 14); C(-12, 18, 3.4); break;
    case 'shield': case 'armor': case 'gate':
      P([[0, -19], [15, -13], [15, 2], [0, 19], [-15, 2], [-15, -13]], false);
      P([[0, -12], [9, -8], [9, 1], [0, 12], [-9, 1], [-9, -8]]); break;
    case 'flame': case 'pyre': case 'rain': case 'memory':
      ctx.beginPath(); ctx.moveTo(0, -20);
      ctx.quadraticCurveTo(14, -4, 10, 8); ctx.quadraticCurveTo(6, 18, 0, 18);
      ctx.quadraticCurveTo(-12, 16, -11, 2); ctx.quadraticCurveTo(-10, -8, -3, -13);
      ctx.quadraticCurveTo(-4, -5, 1, -3); ctx.quadraticCurveTo(2, -11, 0, -20); ctx.fill(); break;
    case 'quill': case 'draft': case 'note':
      ctx.beginPath(); ctx.moveTo(14, -19);
      ctx.quadraticCurveTo(-8, -12, -12, 12); ctx.quadraticCurveTo(6, 6, 12, -8);
      ctx.quadraticCurveTo(15, -14, 14, -19); ctx.fill();
      ctx.strokeStyle = 'rgba(20,16,24,0.55)'; L(12, -16, -13, 17); break;
    case 'dart': case 'needle':
      P([[16, -16], [2, 2], [-4, -2], [8, -12]]); L(0, 4, -14, 16); P([[-14, 16], [-6, 14], [-12, 8]]); break;
    case 'arc': case 'waltz': case 'cyclone': case 'storm':
      ctx.beginPath(); ctx.arc(0, 2, 15, Math.PI * 0.9, Math.PI * 1.95); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 2, 8, Math.PI * 1.1, Math.PI * 2.2); ctx.stroke();
      P([[13, -12], [20, -2], [8, -3]]); break;
    case 'eye': case 'gaze':
      ctx.beginPath(); ctx.moveTo(-19, 0); ctx.quadraticCurveTo(0, -16, 19, 0);
      ctx.quadraticCurveTo(0, 16, -19, 0); ctx.stroke(); C(0, 0, 6.5); break;
    case 'coin': case 'pearl':
      C(0, 0, 15, false); C(0, 0, 10, false);
      ctx.font = 'bold 17px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('G', 0, 1); break;
    case 'heart':
      ctx.beginPath(); ctx.moveTo(0, 16);
      ctx.bezierCurveTo(-20, 2, -16, -14, -6, -14);
      ctx.bezierCurveTo(-1, -14, 0, -9, 0, -7);
      ctx.bezierCurveTo(0, -9, 1, -14, 6, -14);
      ctx.bezierCurveTo(16, -14, 20, 2, 0, 16); ctx.fill(); break;
    case 'book': case 'ledger':
      P([[-14, -16], [0, -11], [0, 16], [-14, 11]], false);
      P([[14, -16], [0, -11], [0, 16], [14, 11]], false); L(0, -11, 0, 16); break;
    case 'mark': case 'brand':
      P([[0, -19], [5, -6], [18, -6], [8, 3], [12, 17], [0, 9], [-12, 17], [-8, 3], [-18, -6], [-5, -6]]); break;
    case 'veil': case 'shroud': case 'ashfall':
      for (let i = 0; i < 4; i++) { ctx.beginPath();
        ctx.moveTo(-16, -12 + i * 8);
        ctx.bezierCurveTo(-6, -18 + i * 8, 6, -6 + i * 8, 16, -12 + i * 8); ctx.stroke(); } break;
    case 'redact': case 'clause':
      ctx.fillRect(-16, -14, 32, 7); ctx.fillRect(-16, -3, 24, 7); ctx.fillRect(-16, 8, 28, 7); break;
    case 'bind':
      L(-6, -16, 6, 16); L(6, -16, -6, 16); C(0, 0, 6, false); break;
    case 'wings': case 'moth':
      ell(ctx, -11, -7, 11, 7, color); ell(ctx, 11, -7, 11, 7, color);
      ell(ctx, -9, 8, 8, 6, color); ell(ctx, 9, 8, 8, 6, color);
      ell(ctx, 0, 0, 3.4, 13, color); break;
    case 'inkwell':
      P([[-11, -4], [11, -4], [14, 16], [-14, 16]], false); ell(ctx, 0, -4, 11, 4, color);
      L(4, -6, 14, -19); break;
    case 'teeth':
      for (let i = 0; i < 4; i++) P([[-16 + i * 9, -12], [-11 + i * 9, 8 - (i % 2) * 5], [-6 + i * 9, -12]]);
      ctx.fillRect(-17, -16, 34, 5); break;
    case 'bolt':
      P([[4, -20], [-9, 3], [-1, 3], [-5, 20], [10, -4], [2, -4]]); break;
    case 'bell':
      P([[-12, 10], [-8, -8], [0, -15], [8, -8], [12, 10]], false); L(-15, 13, 15, 13); C(0, 17, 3.4); break;
    case 'glass':
      P([[-11, -17], [11, -17], [3, 0], [11, 17], [-11, 17], [-3, 0]], false);
      P([[-6, 12], [6, 12], [0, 2]]); break;
    case 'key':
      C(-8, -8, 8, false); L(-2, -2, 15, 15); L(9, 9, 15, 4); L(13, 13, 18, 8); break;
    case 'skull':
      ell(ctx, 0, -4, 14, 13, color); ctx.fillRect(-8, 6, 16, 8);
      ctx.fillStyle = 'rgba(16,12,20,0.9)';
      ell(ctx, -6, -5, 4, 5, ctx.fillStyle); ell(ctx, 6, -5, 4, 5, ctx.fillStyle);
      P([[0, 1], [-3, 8], [3, 8]]); break;
    case 'chest':
      ctx.strokeRect(-16, -6, 32, 20); ctx.beginPath(); ctx.arc(0, -6, 16, Math.PI, 0); ctx.stroke();
      L(-16, -6, 16, -6); ctx.fillRect(-3, -9, 6, 10); break;
    case 'crown':
      P([[-17, 13], [-17, -8], [-7, 2], [0, -16], [7, 2], [17, -8], [17, 13]]); break;
    case 'up': P([[0, -17], [13, 2], [5, 2], [5, 17], [-5, 17], [-5, 2], [-13, 2]]); break;
    case 'down': P([[0, 17], [13, -2], [5, -2], [5, -17], [-5, -17], [-5, -2], [-13, -2]]); break;
    default: C(0, 0, 9, false); C(0, 0, 3.5);
  }
  ctx.restore();
}
