// Shared mutable game state plus fixed stage layout (1280x800 logical canvas).
export const W = 1280, H = 800;
export const PLAYER_POS = { x: 248, y: 478 };
export function enemyPos(i, n) {
  if (n <= 1) return { x: 930, y: 462 };
  if (n === 2) return [{ x: 768, y: 452 }, { x: 1018, y: 472 }][i];
  return [{ x: 652, y: 446 }, { x: 874, y: 486 }, { x: 1086, y: 446 }][i];
}
export const G = {
  screen: 'title', // title | map | combat | reward | shop | rest | event | treasure | picker | victory | defeat
  seed: 1, rng: null, run: null, combat: null,
  reward: null, shop: null, event: null, treasure: null, picker: null,
  overlay: null, // 'help' | 'deck' | null
  mouse: { x: -99, y: -99, down: false },
  buttons: [], hoverCard: -1, selectedCard: -1, hoverRelic: -1, hoverPotion: -1,
  time: 0, shake: 0, message: '', messageT: 0, log: [],
  fx: { floaters: [], particles: [], ghosts: [], flash: {} },
  quiet: false, shotMode: false, startedAt: 0,
};
export function say(msg) {
  G.message = msg; G.messageT = 3.2;
  G.log.push(msg); if (G.log.length > 6) G.log.shift();
}
export function floater(x, y, text, color = '#fff', size = 30) {
  if (G.quiet) return;
  G.fx.floaters.push({ x, y, text, color, size, t: 0, life: 1.15 });
  if (G.fx.floaters.length > 40) G.fx.floaters.shift();
}
export function burst(x, y, color, count = 16, speed = 190) {
  if (G.quiet) return;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.9);
    G.fx.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70,
      life: 0.45 + Math.random() * 0.6, t: 0, color, r: 2 + Math.random() * 4 });
  }
  if (G.fx.particles.length > 320) G.fx.particles.splice(0, G.fx.particles.length - 320);
}
