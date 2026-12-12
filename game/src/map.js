// Branching tower map: 15 rows (3 acts of 5) plus the boss at the crown.
// Each row has 3-4 rooms; edges connect a room to the nearest rooms above it,
// so every route is walkable and the player always has a real choice.
export const ROWS = 15;
export const ACTS = [
  { name: 'Act I — The Flooded Stacks', rows: [0, 4] },
  { name: 'Act II — The Wax Galleries', rows: [5, 9] },
  { name: 'Act III — The Ashen Crown', rows: [10, 14] },
];
export const NODE_INFO = {
  battle:   { label: 'Battle',   icon: 'sword',  color: '#e0655a' },
  elite:    { label: 'Elite',    icon: 'skull',  color: '#f2762e' },
  rest:     { label: 'Rest',     icon: 'flame',  color: '#7ec86f' },
  shop:     { label: 'Shop',     icon: 'coin',   color: '#f2c14e' },
  event:    { label: 'Event',    icon: 'eye',    color: '#b48ce8' },
  treasure: { label: 'Treasure', icon: 'chest',  color: '#57b6e8' },
  boss:     { label: 'BOSS',     icon: 'crown',  color: '#ff4757' },
};

function typeFor(row, rng) {
  if (row === 0) return 'battle';
  if (row === 7) return rng.chance(0.7) ? 'treasure' : 'event';
  if (row === 14) return 'rest'; // a breath before the crown
  const r = rng.next();
  if (r < 0.44) return 'battle';
  if (r < 0.56) return row >= 3 ? 'elite' : 'battle';
  if (r < 0.68) return 'event';
  if (r < 0.79) return 'shop';
  if (r < 0.90) return 'rest';
  return 'treasure';
}

export function genMap(rng) {
  const rows = [];
  for (let row = 0; row < ROWS; row++) {
    const count = row === 14 ? 3 : rng.int(3, 4);
    const nodes = [];
    for (let col = 0; col < count; col++) {
      nodes.push({
        id: `${row}-${col}`, row, col, type: typeFor(row, rng),
        x: count === 1 ? 0.5 : 0.14 + (0.72 * col) / (count - 1) + rng.range(-0.025, 0.025),
        next: [], visited: false,
      });
    }
    rows.push(nodes);
  }
  // Guarantee each act offers a shop and a rest somewhere.
  for (const [lo, hi] of [[1, 4], [5, 9], [10, 13]]) {
    const flat = rows.slice(lo, hi + 1).flat();
    if (!flat.some((n) => n.type === 'shop')) rng.pick(flat).type = 'shop';
    if (!flat.some((n) => n.type === 'rest')) rng.pick(flat).type = 'rest';
  }
  for (let row = 0; row < ROWS - 1; row++) {
    for (const node of rows[row]) {
      const above = [...rows[row + 1]].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(above[0].id);
      if (above[1] && rng.chance(0.65)) node.next.push(above[1].id);
    }
    // No orphan rooms: every room above needs at least one path in.
    for (const up of rows[row + 1]) {
      if (!rows[row].some((n) => n.next.includes(up.id))) {
        const near = [...rows[row]].sort((a, b) => Math.abs(a.x - up.x) - Math.abs(b.x - up.x))[0];
        near.next.push(up.id);
      }
    }
  }
  const boss = { id: 'boss', row: ROWS, col: 0, type: 'boss', x: 0.5, next: [], visited: false };
  for (const node of rows[ROWS - 1]) node.next.push('boss');
  return { rows, boss, byId: Object.fromEntries([...rows.flat(), boss].map((n) => [n.id, n])) };
}
export function actForRow(row) { return row < 5 ? 0 : row < 10 ? 1 : 2; }
