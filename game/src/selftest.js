// Automated logic & volume self-test invoked via ?test=1 (renders summary and logs JSON).

import { CIRCUITS, ROTATING_SECTIONS, SEASON_RACES, TUNING_PAIRS } from './data-circuits.js';
import { RIVAL_DRIVERS } from './data-drivers.js';
import { ITEMS } from './data-items.js';
import { createRng } from './random.js';
import {
  buildTrack,
  measureSectionShortcutGain,
  queryTrackSurface,
  triggerSectionRotation,
  updateTrackSections,
} from './track-geometry.js';
import { createKart, stepKartPhysics, triggerSpin } from './physics.js';
import { rollItemForPosition, spawnTrackCrates } from './items.js';

export function runSelfTest() {
  const checks = [];
  const assert = (name, ok, detail) => checks.push({ name, ok: Boolean(ok), detail });

  // 1. Volume data counts: 12 / 6 / 24 / 18 / 8.
  assert('season_races_12', SEASON_RACES.length === 12, SEASON_RACES.length);
  assert('circuits_6', CIRCUITS.length === 6, CIRCUITS.length);
  assert('rotating_sections_24', ROTATING_SECTIONS.length === 24, ROTATING_SECTIONS.length);
  assert('items_18', ITEMS.length === 18, ITEMS.length);
  assert('rival_drivers_8', RIVAL_DRIVERS.length === 8, RIVAL_DRIVERS.length);

  // 2. Track geometry & real rotating shortcut path delta.
  const track = buildTrack(CIRCUITS[0]);
  spawnTrackCrates(track);
  const secC = track.sections[2];
  const gain = measureSectionShortcutGain(track, secC);
  assert('shortcut_shorter_than_outer', gain.savedLen > 40, Math.round(gain.savedLen));

  // Verify rotating deck actually toggles open <-> closed surface check!
  triggerSectionRotation(secC, true);
  for (let i = 0; i < 120; i++) updateTrackSections(track, 1 / 60);
  const openSurf = queryTrackSurface(track, secC.cx, secC.cy);
  triggerSectionRotation(secC, false);
  for (let i = 0; i < 120; i++) updateTrackSections(track, 1 / 60);
  const closedSurf = queryTrackSurface(track, secC.cx, secC.cy);
  assert('rotation_changes_surface', openSurf.surface === 'shortcut' && closedSurf.surface !== 'shortcut', `${openSurf.surface}->${closedSurf.surface}`);

  // 3. Item comeback rolling works deterministically.
  const rng = createRng(1);
  const rolled = rollItemForPosition(8, 9, rng);
  assert('item_roll_valid', Boolean(rolled && rolled.id), rolled?.id);

  // 4. Kart physics step, single spin-out, and tuning stats mutation.
  const start = track.sampleAt(0);
  const baseKart = createKart(RIVAL_DRIVERS[0], true, 0, start, null);
  const tunedKart = createKart(RIVAL_DRIVERS[0], true, 0, start, TUNING_PAIRS[0][0].mods);
  assert('tuning_mutates_speed', tunedKart.stats.maxSpeed > baseKart.stats.maxSpeed, `${baseKart.stats.maxSpeed}->${tunedKart.stats.maxSpeed.toFixed(1)}`);

  for (let i = 0; i < 40; i++) {
    stepKartPhysics(baseKart, { throttle: 1, brake: 0, steer: 0, drift: false }, track, 1 / 60, 3);
  }
  assert('kart_accelerates', baseKart.speed > 100, Math.round(baseKart.speed));

  const hit1 = triggerSpin(baseKart, 0.72);
  const hit2 = triggerSpin(baseKart, 0.72);
  assert('spin_exactly_once', hit1 === true && hit2 === false, `${hit1}/${hit2}`);

  const passed = checks.every((c) => c.ok);
  return { passed, total: checks.length, checks };
}
