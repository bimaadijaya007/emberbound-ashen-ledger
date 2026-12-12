// Emberbound card, relic and potion definitions. All names and effects are original
// to this game: a ledger-keeper burns memory-cards to climb a flooded ash-tower.
//
// Card fields: cost, type, rarity, icon, and effect numbers. `up` overrides numbers
// when the card is upgraded. Keywords: exhaust (removed for the fight), retain
// (stays in hand at end of turn), aoe (hits every enemy), hits (multi-hit).
export const CARDS = {
  ember_strike:  { name: 'Ember Strike',   cost: 1, type: 'attack', rarity: 'starter', icon: 'sword',  dmg: 6,  up: { dmg: 9 } },
  ledger_guard:  { name: 'Ledger Guard',   cost: 1, type: 'skill',  rarity: 'starter', icon: 'shield', block: 5, up: { block: 8 } },
  ash_dart:      { name: 'Ash Dart',       cost: 0, type: 'attack', rarity: 'common',  icon: 'dart',   dmg: 3, draw: 1, up: { dmg: 5 } },
  twin_quills:   { name: 'Twin Quills',    cost: 1, type: 'attack', rarity: 'common',  icon: 'quill',  dmg: 4, hits: 2, up: { dmg: 5 } },
  cinder_arc:    { name: 'Cinder Arc',     cost: 1, type: 'attack', rarity: 'common',  icon: 'arc',    dmg: 5, aoe: true, up: { dmg: 8 } },
  smolder:       { name: 'Smolder',        cost: 1, type: 'attack', rarity: 'common',  icon: 'flame',  dmg: 4, burn: 2, up: { dmg: 6, burn: 3 } },
  ink_veil:      { name: 'Ink Veil',       cost: 1, type: 'skill',  rarity: 'common',  icon: 'veil',   block: 6, draw: 1, up: { block: 9 } },
  marginalia:    { name: 'Marginalia',     cost: 0, type: 'skill',  rarity: 'common',  icon: 'note',   draw: 2, exhaust: true, up: { draw: 3 } },
  branding_iron: { name: 'Branding Iron',  cost: 1, type: 'attack', rarity: 'common',  icon: 'brand',  dmg: 7, vuln: 2, up: { dmg: 10, vuln: 3 } },
  ashen_waltz:   { name: 'Ashen Waltz',    cost: 1, type: 'attack', rarity: 'common',  icon: 'waltz',  dmg: 5, draw: 1, up: { dmg: 8 } },
  iron_bookmark: { name: 'Iron Bookmark',  cost: 0, type: 'skill',  rarity: 'common',  icon: 'mark',   block: 4, retain: true, up: { block: 7 } },
  soot_shroud:   { name: 'Soot Shroud',    cost: 1, type: 'skill',  rarity: 'common',  icon: 'shroud', block: 7, weak: 1, up: { block: 10, weak: 2 } },
  redaction:     { name: 'Redaction',      cost: 1, type: 'skill',  rarity: 'common',  icon: 'redact', weak: 2, vuln: 1, up: { weak: 3, vuln: 2 } },
  second_draft:  { name: 'Second Draft',   cost: 1, type: 'skill',  rarity: 'common',  icon: 'draft',  block: 4, draw: 2, up: { block: 7 } },
  burning_q:     { name: 'Burning Question', cost: 1, type: 'attack', rarity: 'common', icon: 'flame', dmg: 6, burn: 3, up: { dmg: 9, burn: 4 } },
  heavy_ledger:  { name: 'Heavy Ledger',   cost: 2, type: 'attack', rarity: 'uncommon', icon: 'book',  dmg: 14, up: { dmg: 19 } },
  quill_storm:   { name: 'Quill Storm',    cost: 2, type: 'attack', rarity: 'uncommon', icon: 'storm', dmg: 3, hits: 3, up: { dmg: 4 } },
  needle_stitch: { name: 'Needle Stitch',  cost: 2, type: 'attack', rarity: 'uncommon', icon: 'needle', dmg: 2, hits: 4, up: { dmg: 3 } },
  floodgate:     { name: 'Floodgate',      cost: 2, type: 'skill',  rarity: 'uncommon', icon: 'gate',  block: 14, up: { block: 19 } },
  pyre_offering: { name: 'Pyre Offering',  cost: 0, type: 'skill',  rarity: 'uncommon', icon: 'pyre',  energy: 2, selfDmg: 3, exhaust: true, up: { selfDmg: 0 } },
  counterfeit:   { name: 'Counterfeit Coin', cost: 0, type: 'skill', rarity: 'uncommon', icon: 'coin',  energy: 1, draw: 1, exhaust: true, up: { energy: 2 } },
  bind_wounds:   { name: 'Bind Wounds',    cost: 1, type: 'skill',  rarity: 'uncommon', icon: 'bind',  heal: 4, exhaust: true, up: { heal: 7 } },
  searing_clause:{ name: 'Searing Clause', cost: 1, type: 'attack', rarity: 'uncommon', icon: 'clause', dmg: 8, bonusVuln: 6, up: { dmg: 11, bonusVuln: 9 } },
  memory_burn:   { name: 'Memory Burn',    cost: 1, type: 'attack', rarity: 'uncommon', icon: 'memory', dmg: 4, dmgPerDiscard: 1, up: { dmg: 7 } },
  archivist_gaze:{ name: "Archivist's Gaze", cost: 1, type: 'skill', rarity: 'uncommon', icon: 'eye',   draw: 2, block: 3, up: { draw: 3, block: 5 } },
  waxen_wings:   { name: 'Waxen Wings',    cost: 1, type: 'skill',  rarity: 'uncommon', icon: 'wings', block: 6, energy: 1, exhaust: true, up: { block: 10 } },
  kindle_heart:  { name: 'Kindle Heart',   cost: 1, type: 'power',  rarity: 'uncommon', icon: 'heart', str: 2, up: { str: 3 } },
  paper_armor:   { name: 'Paper Armor',    cost: 2, type: 'power',  rarity: 'uncommon', icon: 'armor', blockPerTurn: 4, up: { blockPerTurn: 6 } },
  inkwell:       { name: 'Bottomless Inkwell', cost: 1, type: 'power', rarity: 'rare',   icon: 'inkwell', drawPerTurn: 1, up: { cost: 0 } },
  ledger_teeth:  { name: 'Ledger of Teeth', cost: 2, type: 'power', rarity: 'rare',     icon: 'teeth', thorns: 4, up: { thorns: 6 } },
  ember_rain:    { name: 'Ember Rain',     cost: 2, type: 'attack', rarity: 'rare',     icon: 'rain',  dmg: 9, aoe: true, burn: 2, up: { dmg: 13, burn: 3 } },
  soot_cyclone:  { name: 'Soot Cyclone',   cost: 2, type: 'attack', rarity: 'rare',     icon: 'cyclone', dmg: 6, aoe: true, weak: 1, up: { dmg: 9, weak: 2 } },
  ashfall:       { name: 'Ashfall',        cost: 2, type: 'skill',  rarity: 'rare',     icon: 'ashfall', vuln: 2, weak: 1, aoe: true, exhaust: true, up: { vuln: 3, weak: 2 } },
  final_entry:   { name: 'The Final Entry', cost: 3, type: 'attack', rarity: 'rare',    icon: 'final', dmg: 24, exhaust: true, up: { dmg: 32 } },
  gilded_verdict:{ name: 'Gilded Verdict', cost: 2, type: 'attack', rarity: 'rare',     icon: 'verdict', dmg: 12, healOnKill: 6, up: { dmg: 17 } },
};
export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
export const RARITY_COLOR = { starter: '#9aa3ad', common: '#c8ccd2', uncommon: '#57b6e8', rare: '#f2c14e' };
export const TYPE_COLOR = { attack: '#b03a2e', skill: '#2e6f8e', power: '#6c3fa0' };

let uid = 1;
export function makeCard(id, upgraded = false) { return { uid: uid++, id, upgraded }; }
export function cardDef(card) {
  const base = CARDS[card.id];
  return card.upgraded && base.up ? { ...base, ...base.up } : base;
}
export function cardName(card) { return CARDS[card.id].name + (card.upgraded ? '+' : ''); }

// Human-readable rules text, generated from the numbers so upgrades stay truthful.
export function cardText(card) {
  const d = cardDef(card), parts = [];
  if (d.dmg) parts.push(`Deal ${d.dmg}${d.hits ? `×${d.hits}` : ''} damage${d.aoe ? ' to ALL enemies' : ''}.`);
  if (d.dmgPerDiscard) parts.push(`+${d.dmgPerDiscard} per card in discard.`);
  if (d.bonusVuln) parts.push(`+${d.bonusVuln} if target is Vulnerable.`);
  if (d.block) parts.push(`Gain ${d.block} Block.`);
  if (d.burn) parts.push(`Apply ${d.burn} Burn${d.aoe ? ' to all' : ''}.`);
  if (d.vuln) parts.push(`Apply ${d.vuln} Vulnerable${d.aoe ? ' to all' : ''}.`);
  if (d.weak) parts.push(`Apply ${d.weak} Weak${d.aoe ? ' to all' : ''}.`);
  if (d.draw) parts.push(`Draw ${d.draw} card${d.draw > 1 ? 's' : ''}.`);
  if (d.energy) parts.push(`Gain ${d.energy} Energy.`);
  if (d.heal) parts.push(`Heal ${d.heal} HP.`);
  if (d.selfDmg) parts.push(`Lose ${d.selfDmg} HP.`);
  if (d.str) parts.push(`Gain ${d.str} Strength.`);
  if (d.blockPerTurn) parts.push(`At turn start, gain ${d.blockPerTurn} Block.`);
  if (d.drawPerTurn) parts.push(`Draw ${d.drawPerTurn} extra card each turn.`);
  if (d.thorns) parts.push(`Attackers take ${d.thorns} damage.`);
  if (d.healOnKill) parts.push(`If this kills, heal ${d.healOnKill} HP.`);
  if (d.retain) parts.push('Retain.');
  if (d.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

export const RELICS = {
  brass_bookmark: { name: 'Brass Bookmark', icon: 'mark',  desc: 'Draw 2 extra cards on turn 1.' },
  wax_heart:      { name: 'Wax Heart',      icon: 'heart', desc: '+10 Max HP and heal 10.' },
  ink_stone:      { name: 'Ink Stone',      icon: 'inkwell', desc: '+1 Energy on turn 1.' },
  soot_bell:      { name: 'Soot Bell',      icon: 'bell',  desc: 'Enemies start combat with 1 Weak.' },
  gilded_quill:   { name: 'Gilded Quill',   icon: 'quill', desc: 'Gain 25% more gold.' },
  ember_charm:    { name: 'Ember Charm',    icon: 'flame', desc: 'Your first attack each combat deals +4.' },
  paper_crane:    { name: 'Paper Crane',    icon: 'wings', desc: 'Resting heals 50% instead of 30%.' },
  flood_pearl:    { name: 'Flood Pearl',    icon: 'pearl', desc: 'Shop prices are 20% lower.' },
  iron_seal:      { name: 'Iron Seal',      icon: 'shield', desc: 'Start each combat with 6 Block.' },
  ash_hourglass:  { name: 'Ashen Hourglass', icon: 'glass', desc: 'Every 3rd turn, gain 1 Energy.' },
  moth_wing:      { name: 'Moth Wing',      icon: 'moth',  desc: 'Potions are 50% stronger.' },
  ledger_key:     { name: 'Ledger Key',     icon: 'key',   desc: 'Treasure rooms grant a bonus potion.' },
};
export const POTIONS = {
  healing: { name: 'Healing Draught', icon: 'bind',  color: '#e84a6f', desc: 'Heal 15 HP.' },
  ember:   { name: 'Ember Flask',     icon: 'flame', color: '#f2762e', desc: 'Deal 12 damage to ALL enemies.' },
  tonic:   { name: 'Block Tonic',     icon: 'shield', color: '#57b6e8', desc: 'Gain 12 Block.' },
  energy:  { name: 'Energy Tonic',    icon: 'bolt',  color: '#f2c14e', desc: 'Gain 2 Energy.' },
  strength:{ name: 'Strength Elixir', icon: 'sword', color: '#b03a2e', desc: 'Gain 2 Strength.' },
  smoke:   { name: 'Smoke Vial',      icon: 'shroud', color: '#9aa3ad', desc: 'Draw 3 cards.' },
};
