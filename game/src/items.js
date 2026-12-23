// Crate placement, comeback-weighted item rolling, and execution of all 18 original items.

import { ITEMS } from './data-items.js';
import { applyBoost, triggerSpin } from './physics.js';
import { triggerSectionRotation } from './track-geometry.js';

export function spawnTrackCrates(track) {
  const crates = [];
  const positions = track.circuit.cratesAt || [0.1, 0.35, 0.6, 0.85];
  positions.forEach((frac, gIdx) => {
    const center = track.sampleAt(frac);
    [-34, 0, 34].forEach((offset, idx) => {
      crates.push({
        id: `crate-${gIdx}-${idx}`,
        x: center.x + center.nx * offset,
        y: center.y + center.ny * offset,
        respawnTimer: 0,
        bobPhase: gIdx * 1.1 + idx * 0.7,
      });
    });
  });
  track.crates = crates;
}

export function rollItemForPosition(position, totalKarts, rng) {
  const ratio = (position - 1) / Math.max(1, totalKarts - 1);
  const weights = ITEMS.map((item) => {
    if (ratio < 0.33) return item.weightFront;
    if (ratio < 0.7) return item.weightMid;
    return item.weightBack;
  });
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  let pick = rng.next() * total;
  for (let i = 0; i < ITEMS.length; i++) {
    pick -= weights[i];
    if (pick <= 0) return ITEMS[i];
  }
  return ITEMS[0];
}

export function checkCratePickups(karts, track, dt, rng, onPickup = null) {
  for (const crate of track.crates) {
    if (crate.respawnTimer > 0) {
      crate.respawnTimer = Math.max(0, crate.respawnTimer - dt);
      continue;
    }
    for (const kart of karts) {
      if (kart.heldItem || kart.liftTimer > 0) continue;
      if (Math.hypot(kart.x - crate.x, kart.y - crate.y) < 32) {
        const rolled = rollItemForPosition(kart.position, karts.length, rng);
        kart.heldItem = rolled;
        kart.itemCooldown = 0.25;
        crate.respawnTimer = 4.2;
        onPickup?.(kart, rolled);
        break;
      }
    }
  }
}

export function activateHeldItem(kart, karts, track, worldObjects, onEvent = null) {
  const item = kart.heldItem;
  if (!item) return null;
  kart.heldItem = null;
  kart.itemCooldown = 0.45;

  const fx = Math.cos(kart.angle);
  const fy = Math.sin(kart.angle);

  switch (item.id) {
    case 'nitro-can':
      applyBoost(kart, 1.6, 1.34);
      break;
    case 'twin-nitro':
      applyBoost(kart, 2.8, 1.4);
      break;
    case 'weld-shield':
      kart.shieldTimer = 6.0;
      break;
    case 'kerb-grip':
      kart.gripTimer = 5.0;
      applyBoost(kart, 0.9, 1.18);
      break;
    case 'drift-coil':
      kart.coilTimer = 7.0;
      break;
    case 'flare-decoy':
      kart.shieldTimer = 4.5;
      applyBoost(kart, 0.85, 1.2);
      worldObjects.push({ type: 'flare', x: kart.x - fx * 24, y: kart.y - fy * 24, life: 4.5, ownerId: kart.id });
      break;
    case 'overdrive-lift':
      kart.liftTimer = 3.4;
      applyBoost(kart, 3.0, 1.36);
      break;
    case 'crane-hook': {
      const ahead = findTargetAhead(kart, karts);
      applyBoost(kart, 1.25, 1.38);
      if (ahead) {
        worldObjects.push({
          type: 'hook',
          fromKartId: kart.id,
          targetKartId: ahead.id,
          life: 0.75,
          maxLife: 0.75,
        });
        const pullX = ahead.x - kart.x;
        const pullY = ahead.y - kart.y;
        const d = Math.hypot(pullX, pullY) || 1;
        kart.vx += (pullX / d) * 240;
        kart.vy += (pullY / d) * 240;
      }
      break;
    }
    case 'magnet-tow': {
      const ahead = findTargetAhead(kart, karts);
      applyBoost(kart, 1.8, 1.32);
      if (ahead) {
        worldObjects.push({ type: 'hook', fromKartId: kart.id, targetKartId: ahead.id, life: 0.9, maxLife: 0.9 });
      }
      break;
    }
    case 'rivet-mine':
    case 'oil-drum':
      worldObjects.push({
        type: item.id === 'rivet-mine' ? 'mine' : 'oil',
        x: kart.x - fx * 34,
        y: kart.y - fy * 34,
        radius: item.id === 'rivet-mine' ? 18 : 26,
        life: item.duration,
        ownerId: kart.id,
      });
      break;
    case 'bolt-slug':
      spawnBolt(worldObjects, kart, 0);
      break;
    case 'triple-bolt':
      spawnBolt(worldObjects, kart, -0.18);
      spawnBolt(worldObjects, kart, 0);
      spawnBolt(worldObjects, kart, 0.18);
      break;
    case 'homing-buoy': {
      const ahead = findTargetAhead(kart, karts);
      worldObjects.push({
        type: 'buoy',
        x: kart.x + fx * 30,
        y: kart.y + fy * 30,
        vx: fx * 540,
        vy: fy * 540,
        targetId: ahead ? ahead.id : null,
        ownerId: kart.id,
        life: 5.5,
      });
      break;
    }
    case 'emp-horn':
      worldObjects.push({ type: 'emp', x: kart.x, y: kart.y, radius: 170, life: 0.55, maxLife: 0.55, ownerId: kart.id });
      for (const other of karts) {
        if (other.id === kart.id) continue;
        if (Math.hypot(other.x - kart.x, other.y - kart.y) < 170) {
          triggerSpin(other, 0.72);
        }
      }
      break;
    case 'turntable-spin': {
      const nearest = findNearestSection(track, kart.x, kart.y);
      if (nearest) {
        triggerSectionRotation(nearest);
        onEvent?.('section-rotate', nearest);
      }
      break;
    }
    case 'ring-lock': {
      const nearest = findNearestSection(track, kart.x, kart.y);
      if (nearest) {
        triggerSectionRotation(nearest, true);
        nearest.lockTimer = 8.0;
        onEvent?.('section-lock', nearest);
      }
      break;
    }
    case 'gantry-drop': {
      const leader = karts.find((k) => k.position === 1 && k.id !== kart.id);
      const dropPos = leader ? track.sampleAt((leader.lastFrac + 0.08) % 1) : track.sampleAt((kart.lastFrac + 0.12) % 1);
      worldObjects.push({ type: 'beam', x: dropPos.x, y: dropPos.y, angle: dropPos.angle, radius: 34, life: 12.0, ownerId: kart.id });
      break;
    }
    default:
      applyBoost(kart, 1.2, 1.25);
  }

  onEvent?.('item-use', { kart, item });
  return item;
}

function spawnBolt(worldObjects, kart, angleOffset) {
  const a = kart.angle + angleOffset;
  worldObjects.push({
    type: 'bolt',
    x: kart.x + Math.cos(a) * 26,
    y: kart.y + Math.sin(a) * 26,
    vx: Math.cos(a) * 650,
    vy: Math.sin(a) * 650,
    ownerId: kart.id,
    life: 3.4,
  });
}

function findTargetAhead(kart, karts) {
  let best = null;
  let bestGap = Infinity;
  for (const other of karts) {
    if (other.id === kart.id) continue;
    const gap = other.progress - kart.progress;
    if (gap > 0 && gap < bestGap) {
      bestGap = gap;
      best = other;
    }
  }
  return best;
}

function findNearestSection(track, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const s of track.sections) {
    const d = Math.hypot(s.cx - x, s.cy - y);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
}

export function updateWorldObjects(worldObjects, karts, dt, onHit = null) {
  for (let i = worldObjects.length - 1; i >= 0; i--) {
    const obj = worldObjects[i];
    obj.life -= dt;
    if (obj.life <= 0) {
      worldObjects.splice(i, 1);
      continue;
    }

    if (obj.type === 'bolt' || obj.type === 'buoy') {
      if (obj.type === 'buoy' && obj.targetId) {
        const target = karts.find((k) => k.id === obj.targetId);
        if (target) {
          const dx = target.x - obj.x;
          const dy = target.y - obj.y;
          const d = Math.hypot(dx, dy) || 1;
          obj.vx += (dx / d) * 1450 * dt;
          obj.vy += (dy / d) * 1450 * dt;
          const spd = Math.hypot(obj.vx, obj.vy);
          if (spd > 560) {
            obj.vx = (obj.vx / spd) * 560;
            obj.vy = (obj.vy / spd) * 560;
          }
        }
      }
      obj.x += obj.vx * dt;
      obj.y += obj.vy * dt;

      for (const kart of karts) {
        if (kart.id === obj.ownerId) continue;
        if (Math.hypot(kart.x - obj.x, kart.y - obj.y) < 26) {
          const hit = triggerSpin(kart, 0.72);
          onHit?.(kart, obj);
          if (hit || kart.invulnTimer > 0) {
            worldObjects.splice(i, 1);
            break;
          }
        }
      }
    } else if (obj.type === 'mine' || obj.type === 'oil' || obj.type === 'beam') {
      for (const kart of karts) {
        if (kart.id === obj.ownerId && obj.life > 15.0) continue;
        if (Math.hypot(kart.x - obj.x, kart.y - obj.y) < obj.radius + 12) {
          const hit = triggerSpin(kart, obj.type === 'oil' ? 0.56 : 0.76);
          if (hit) onHit?.(kart, obj);
          if (obj.type !== 'oil') {
            worldObjects.splice(i, 1);
            break;
          }
        }
      }
    }
  }
}
