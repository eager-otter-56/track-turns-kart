// Arcade kart physics with drift charging, mini-turbo boosts, single-spin hits, and lap tracking.

import { queryTrackSurface } from './track-geometry.js';

export const BASE_KART_STATS = {
  maxSpeed: 390,
  accel: 540,
  brake: 620,
  turnRate: 3.15,
  grip: 7.4,
  driftGrip: 3.1,
  driftChargeRate: 1.0,
};

export function createKart(driver, isPlayer, startSlot, startPos, tuningMods = null) {
  const mods = tuningMods || { topSpeed: 0, accel: 0, grip: 0, driftCharge: 0 };
  return {
    id: driver.id,
    driver,
    isPlayer,
    x: startPos.x,
    y: startPos.y,
    vx: 0,
    vy: 0,
    angle: startPos.angle,
    speed: 0,
    steerInput: 0,
    drifting: false,
    driftDir: 0,
    driftCharge: 0,
    boostTimer: 0,
    boostStrength: 0,
    shieldTimer: 0,
    coilTimer: 0,
    gripTimer: 0,
    liftTimer: 0,
    spinTimer: 0,
    spinAngle: 0,
    invulnTimer: 0,
    heldItem: null,
    itemCooldown: 0,
    surface: 'asphalt',
    onShortcut: null,
    lap: 1,
    maxFracReached: 0,
    lastFrac: startPos.frac,
    progress: 0,
    position: startSlot + 1,
    finished: false,
    finishTime: 0,
    shortcutBonusText: '',
    shortcutBonusTimer: 0,
    skidTrail: [],
    stats: {
      maxSpeed: BASE_KART_STATS.maxSpeed * (1 + (mods.topSpeed || 0)),
      accel: BASE_KART_STATS.accel * (1 + (mods.accel || 0)),
      brake: BASE_KART_STATS.brake,
      turnRate: BASE_KART_STATS.turnRate * (1 + (mods.grip || 0) * 0.45),
      grip: BASE_KART_STATS.grip * (1 + (mods.grip || 0)),
      driftGrip: BASE_KART_STATS.driftGrip,
      driftChargeRate: BASE_KART_STATS.driftChargeRate * (1 + (mods.driftCharge || 0)),
    },
  };
}

export function triggerSpin(kart, duration = 0.72) {
  if (kart.invulnTimer > 0 || kart.liftTimer > 0) return false;
  if (kart.shieldTimer > 0) {
    kart.shieldTimer = 0;
    kart.invulnTimer = 0.9;
    return false;
  }
  kart.spinTimer = duration;
  kart.invulnTimer = duration + 0.85;
  kart.drifting = false;
  kart.driftCharge = 0;
  kart.boostTimer = 0;
  kart.speed *= 0.42;
  return true;
}

export function applyBoost(kart, duration = 1.2, strength = 1.32) {
  kart.boostTimer = Math.max(kart.boostTimer, duration);
  kart.boostStrength = Math.max(kart.boostStrength, strength);
}

export function stepKartPhysics(kart, input, track, dt, totalLaps, events = null) {
  // Timers tick down.
  kart.invulnTimer = Math.max(0, kart.invulnTimer - dt);
  kart.shieldTimer = Math.max(0, kart.shieldTimer - dt);
  kart.coilTimer = Math.max(0, kart.coilTimer - dt);
  kart.gripTimer = Math.max(0, kart.gripTimer - dt);
  kart.liftTimer = Math.max(0, kart.liftTimer - dt);
  kart.itemCooldown = Math.max(0, kart.itemCooldown - dt);
  kart.shortcutBonusTimer = Math.max(0, kart.shortcutBonusTimer - dt);

  if (kart.boostTimer > 0) {
    kart.boostTimer = Math.max(0, kart.boostTimer - dt);
    if (kart.boostTimer <= 0) kart.boostStrength = 0;
  }

  // Single clean 360-degree spin-out when hit.
  if (kart.spinTimer > 0) {
    kart.spinTimer = Math.max(0, kart.spinTimer - dt);
    kart.spinAngle += dt * (Math.PI * 2 / 0.72);
    kart.vx *= Math.pow(0.28, dt);
    kart.vy *= Math.pow(0.28, dt);
    kart.x += kart.vx * dt;
    kart.y += kart.vy * dt;
    if (kart.spinTimer <= 0) kart.spinAngle = 0;
    return;
  }

  const surfaceInfo = queryTrackSurface(track, kart.x, kart.y);
  const wasOnShortcut = kart.onShortcut;
  kart.surface = surfaceInfo.surface;
  kart.onShortcut = surfaceInfo.onShortcut;

  // Reward entering an open rotating shortcut!
  if (surfaceInfo.onShortcut && !wasOnShortcut && kart.shortcutBonusTimer <= 0) {
    kart.shortcutBonusText = `SHORTCUT OPEN +${surfaceInfo.onShortcut.shortcutGain.toFixed(1)}s`;
    kart.shortcutBonusTimer = 2.6;
    applyBoost(kart, 0.75, 1.18);
    if (events) events.onShortcut?.(kart, surfaceInfo.onShortcut);
  }

  const throttle = input.throttle || 0;
  const brake = input.brake || 0;
  const steer = input.steer || 0;
  const wantsDrift = Boolean(input.drift) && kart.speed > 170;

  kart.steerInput = steer;

  // Drift engagement & mini-turbo release.
  if (wantsDrift && !kart.drifting && Math.abs(steer) > 0.15) {
    kart.drifting = true;
    kart.driftDir = Math.sign(steer);
  } else if (!wantsDrift && kart.drifting) {
    if (kart.driftCharge >= 0.9) {
      applyBoost(kart, 0.75 + Math.min(0.65, kart.driftCharge * 0.3), 1.24);
      if (events) events.onBoost?.(kart, 'drift');
    }
    kart.drifting = false;
    kart.driftDir = 0;
    kart.driftCharge = 0;
  }

  if (kart.drifting) {
    const rate = kart.stats.driftChargeRate * (kart.coilTimer > 0 ? 2.0 : 1.0);
    kart.driftCharge = Math.min(2.2, kart.driftCharge + dt * rate * (0.75 + Math.abs(steer) * 0.65));
  }

  const fx = Math.cos(kart.angle);
  const fy = Math.sin(kart.angle);
  const rx = -fy;
  const ry = fx;

  let forwardVel = kart.vx * fx + kart.vy * fy;
  let lateralVel = kart.vx * rx + kart.vy * ry;

  // Surface multipliers.
  const isOfftrack = surfaceInfo.surface === 'offtrack' && kart.gripTimer <= 0 && kart.liftTimer <= 0;
  const speedCapMul =
    (kart.boostTimer > 0 ? kart.boostStrength : 1.0) *
    (surfaceInfo.surface === 'shortcut' ? 1.08 : 1.0) *
    (isOfftrack ? 0.64 : 1.0);
  const maxSpd = kart.stats.maxSpeed * speedCapMul;

  // Acceleration / braking.
  if (throttle > 0) {
    const boostAccel = kart.boostTimer > 0 ? 1.65 : 1.0;
    forwardVel += kart.stats.accel * throttle * boostAccel * dt;
  } else if (brake > 0) {
    forwardVel -= kart.stats.brake * brake * dt;
  } else {
    forwardVel *= Math.pow(0.42, dt);
  }

  if (kart.boostTimer > 0 && forwardVel < maxSpd * 0.94) {
    forwardVel += 520 * dt;
  }
  forwardVel = Math.max(-130, Math.min(maxSpd, forwardVel));

  // Steering authority scales nicely with speed.
  const speedFactor = Math.min(1, Math.abs(forwardVel) / 140);
  const reverseSign = forwardVel >= -10 ? 1 : -1;
  if (kart.drifting) {
    const driftSteer = kart.driftDir * 0.62 + steer * 0.65;
    kart.angle += driftSteer * kart.stats.turnRate * 0.96 * speedFactor * dt;
  } else {
    kart.angle += steer * kart.stats.turnRate * speedFactor * reverseSign * dt;
  }

  // Lateral grip vs controlled drift slide.
  const grip = kart.drifting ? kart.stats.driftGrip : isOfftrack ? 4.2 : kart.stats.grip;
  lateralVel *= Math.exp(-grip * dt);

  // Recombine velocity in new heading frame.
  const nfx = Math.cos(kart.angle);
  const nfy = Math.sin(kart.angle);
  const nrx = -nfy;
  const nry = nfx;
  kart.vx = nfx * forwardVel + nrx * lateralVel;
  kart.vy = nfy * forwardVel + nry * lateralVel;
  kart.speed = Math.hypot(kart.vx, kart.vy);

  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;

  // Soft outer safety barrier keeps karts inside the arena.
  const wallLimit = track.halfWidth * 1.9;
  if (!surfaceInfo.onShortcut && surfaceInfo.dist > wallLimit) {
    const nx = (surfaceInfo.nearestX - kart.x) / (surfaceInfo.dist || 1);
    const ny = (surfaceInfo.nearestY - kart.y) / (surfaceInfo.dist || 1);
    kart.x = surfaceInfo.nearestX - nx * wallLimit;
    kart.y = surfaceInfo.nearestY - ny * wallLimit;
    kart.vx *= 0.65;
    kart.vy *= 0.65;
  }

  // Boost pad check.
  for (const pad of track.boostPads) {
    if (Math.hypot(kart.x - pad.x, kart.y - pad.y) < 38) {
      if (kart.boostTimer < 0.7) {
        applyBoost(kart, 1.05, 1.28);
        if (events) events.onBoost?.(kart, 'pad');
      }
    }
  }

  // Leave subtle tire marks when drifting or off-track.
  if (kart.drifting || isOfftrack) {
    kart.skidTrail.push({
      x: kart.x - nfx * 11,
      y: kart.y - nfy * 11,
      angle: kart.angle,
      hot: kart.driftCharge >= 0.9,
      alpha: isOfftrack ? 0.28 : 0.36,
    });
    if (kart.skidTrail.length > 36) kart.skidTrail.shift();
  } else if (kart.skidTrail.length > 0 && Math.random() < 0.2) {
    kart.skidTrail.shift();
  }

  // Lap & race progress update (ignore noisy jumps across finish line).
  const prevFrac = kart.lastFrac;
  const nextFrac = surfaceInfo.frac;
  kart.lastFrac = nextFrac;

  if (nextFrac > kart.maxFracReached && nextFrac - kart.maxFracReached < 0.25) {
    kart.maxFracReached = nextFrac;
  }

  if (prevFrac > 0.75 && nextFrac < 0.25 && kart.maxFracReached > 0.65) {
    kart.lap += 1;
    kart.maxFracReached = nextFrac;
    if (events) events.onLap?.(kart, kart.lap);
    if (kart.lap > totalLaps && !kart.finished) {
      kart.finished = true;
      if (events) events.onFinish?.(kart);
    }
  }

  kart.progress = (kart.lap - 1) + nextFrac;
}

export function resolveKartCollisions(karts) {
  const minDist = 29;
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i];
      const b = karts[j];
      if (a.liftTimer > 0 || b.liftTimer > 0) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < minDist) {
        const push = (minDist - d) * 0.5;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
        const bump = 42;
        a.vx -= nx * bump;
        a.vy -= ny * bump;
        b.vx += nx * bump;
        b.vy += ny * bump;
      }
    }
  }
}
