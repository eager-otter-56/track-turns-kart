// Rival driver AI that follows the active turntable racing line, hunts open shortcuts, and uses items.

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function computeAiInput(kart, track, karts, race, rng) {
  const driver = kart.driver;
  const lookAheadFrac = 0.055;
  const currentFrac = kart.lastFrac;
  const targetFrac = (currentFrac + lookAheadFrac) % 1;
  let targetPt = track.sampleAt(targetFrac);

  // If approaching an open rotating shortcut, steer through its chord based on driver trait.
  for (const s of track.sections) {
    if (!s.isOpen) continue;
    const entering =
      (currentFrac >= s.tStart - 0.06 && currentFrac <= s.tEnd - 0.02) ||
      (s.tEnd < s.tStart && (currentFrac >= s.tStart - 0.06 || currentFrac <= s.tEnd - 0.02));
    if (entering && driver.shortcutChance > 0.55) {
      targetPt = { x: s.endPt.x, y: s.endPt.y };
      break;
    }
  }

  // Slight lateral lane spread so karts battle side-by-side instead of forming a single train.
  const laneOffset = ((driver.number % 5) - 2) * 14;
  const tx = targetPt.x + (targetPt.nx || 0) * laneOffset;
  const ty = targetPt.y + (targetPt.ny || 0) * laneOffset;

  const desiredAngle = Math.atan2(ty - kart.y, tx - kart.x);
  const diff = wrapAngle(desiredAngle - kart.angle);
  const steer = Math.max(-1, Math.min(1, diff * 2.5));

  // Subtle rubber-banding keeps packs exciting across the whole 3-lap race.
  const player = karts.find((k) => k.isPlayer);
  let pace = driver.skill * (race.rivalBoost || 1.0);
  if (player) {
    const gap = kart.progress - player.progress;
    if (gap > 0.35) pace *= 0.92;
    else if (gap < -0.35) pace *= 1.06;
  }

  const sharpTurn = Math.abs(diff) > 0.42;
  const drift = sharpTurn && driver.driftBias > 0.65 && kart.speed > 210;

  // Use held item opportunistically.
  let useItem = false;
  if (kart.heldItem && kart.itemCooldown <= 0 && rng.next() < 0.014 + driver.aggression * 0.01) {
    useItem = true;
  }

  return {
    throttle: Math.min(1.06, Math.max(0.75, pace * (sharpTurn ? 0.92 : 1.0))),
    brake: Math.abs(diff) > 1.25 ? 0.5 : 0,
    steer,
    drift,
    useItem,
  };
}
