// Enemy roster for Emberbound. Each enemy has a readable intent pattern: a list of
// moves cycled (with a little seeded variation). Move kinds:
//   atk {dmg, hits} · defend {block} · buff {str} · debuff {weak/frail/vuln/burn on player}
//   drain {dmg, heal} · summon is boss-only.
export const ENEMIES = {
  soot_imp:    { name: 'Soot Imp',      hp: 22, tier: 1, scale: 0.82, moves: [
    { kind: 'atk', dmg: 6 }, { kind: 'atk', dmg: 4, hits: 2 }, { kind: 'debuff', weak: 1 } ] },
  drowned_clerk:{ name: 'Drowned Clerk', hp: 30, tier: 1, scale: 0.95, moves: [
    { kind: 'atk', dmg: 7 }, { kind: 'defend', block: 8 }, { kind: 'atk', dmg: 9 } ] },
  flood_rat:   { name: 'Flood Rat',     hp: 18, tier: 1, scale: 0.72, moves: [
    { kind: 'atk', dmg: 5 }, { kind: 'atk', dmg: 3, hits: 2 } ] },
  paper_moth:  { name: 'Paper Moth',    hp: 24, tier: 1, scale: 0.85, moves: [
    { kind: 'debuff', frail: 1 }, { kind: 'atk', dmg: 7 }, { kind: 'buff', str: 1 } ] },
  wax_golem:   { name: 'Wax Golem',     hp: 46, tier: 2, scale: 1.12, moves: [
    { kind: 'atk', dmg: 10 }, { kind: 'defend', block: 12 }, { kind: 'atk', dmg: 13 } ] },
  ink_wraith:  { name: 'Ink Wraith',    hp: 34, tier: 2, scale: 1.0, moves: [
    { kind: 'debuff', vuln: 1 }, { kind: 'atk', dmg: 9 }, { kind: 'drain', dmg: 7, heal: 5 } ] },
  cinder_hound:{ name: 'Cinder Hound',  hp: 38, tier: 2, scale: 0.98, moves: [
    { kind: 'atk', dmg: 6, hits: 2 }, { kind: 'atk', dmg: 11 }, { kind: 'debuff', burn: 2 } ] },
  bell_ringer: { name: 'Bell Ringer',   hp: 40, tier: 2, scale: 1.02, moves: [
    { kind: 'buff', str: 2 }, { kind: 'atk', dmg: 10 }, { kind: 'debuff', weak: 2 } ] },
  rust_knight: { name: 'Rust Knight',   hp: 52, tier: 3, scale: 1.1, moves: [
    { kind: 'defend', block: 14 }, { kind: 'atk', dmg: 14 }, { kind: 'atk', dmg: 7, hits: 2 } ] },
  tide_hag:    { name: 'Tide Hag',      hp: 48, tier: 3, scale: 1.0, moves: [
    { kind: 'debuff', frail: 2 }, { kind: 'drain', dmg: 10, heal: 8 }, { kind: 'atk', dmg: 12 } ] },
};
export const ELITES = {
  auditor: { name: 'The Auditor', hp: 88, tier: 3, scale: 1.25, elite: true, moves: [
    { kind: 'debuff', weak: 2 }, { kind: 'atk', dmg: 15 }, { kind: 'defend', block: 16 },
    { kind: 'atk', dmg: 8, hits: 2 }, { kind: 'buff', str: 2 } ] },
  furnace_widow: { name: 'Furnace Widow', hp: 80, tier: 3, scale: 1.2, elite: true, moves: [
    { kind: 'atk', dmg: 12 }, { kind: 'debuff', burn: 3 }, { kind: 'atk', dmg: 7, hits: 3 },
    { kind: 'buff', str: 2 } ] },
};
export const BOSS = {
  drowned_archivist: { name: 'The Drowned Archivist', hp: 195, tier: 4, scale: 1.65, boss: true, moves: [
    { kind: 'atk', dmg: 14 }, { kind: 'debuff', frail: 2 }, { kind: 'atk', dmg: 8, hits: 2 },
    { kind: 'defend', block: 20 }, { kind: 'buff', str: 2 }, { kind: 'drain', dmg: 12, heal: 10 } ] },
};
export const ALL_ENEMIES = { ...ENEMIES, ...ELITES, ...BOSS };

// Encounter table by tower row (0 = ground floor). Returns enemy ids.
export function encounterFor(row, rng, kind) {
  if (kind === 'boss') return ['drowned_archivist'];
  if (kind === 'elite') return [rng.pick(Object.keys(ELITES))];
  const t1 = ['soot_imp', 'drowned_clerk', 'flood_rat', 'paper_moth'];
  const t2 = ['wax_golem', 'ink_wraith', 'cinder_hound', 'bell_ringer'];
  const t3 = ['rust_knight', 'tide_hag', 'ink_wraith', 'cinder_hound'];
  if (row <= 1) return [rng.pick(t1)];
  if (row <= 4) return rng.chance(0.55) ? [rng.pick(t1), rng.pick(t1)] : [rng.pick(t2)];
  if (row <= 8) return rng.chance(0.5) ? [rng.pick(t2), rng.pick(t1)] : [rng.pick(t2), rng.pick(t2)];
  if (row <= 11) return rng.chance(0.45) ? [rng.pick(t3), rng.pick(t2)] : [rng.pick(t3), rng.pick(t1), rng.pick(t1)];
  return [rng.pick(t3), rng.pick(t2)];
}
export function intentText(move, str = 0) {
  if (!move) return '';
  switch (move.kind) {
    case 'atk': return `${move.dmg + str}${move.hits ? `×${move.hits}` : ''}`;
    case 'drain': return `${move.dmg + str}`;
    case 'defend': return `${move.block}`;
    case 'buff': return `+${move.str} STR`;
    case 'debuff': return Object.entries(move).filter(([k]) => k !== 'kind')
      .map(([k, v]) => `${k.slice(0, 4).toUpperCase()} ${v}`).join(' ');
    default: return '';
  }
}
