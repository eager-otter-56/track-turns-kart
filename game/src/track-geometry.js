// Closed Catmull-Rom spline circuit builder and live rotating turntable section geometry.

import { SECTIONS_BY_CIRCUIT } from './data-circuits.js';

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x:
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y:
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function distToSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  const dx = px - cx;
  const dy = py - cy;
  return { dist: Math.hypot(dx, dy), cx, cy, t };
}

export function buildTrack(circuit) {
  const pts = circuit.points;
  const n = pts.length;
  const samplesPerSeg = 22;
  const samples = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let s = 0; s < samplesPerSeg; s++) {
      samples.push(catmullRom(p0, p1, p2, p3, s / samplesPerSeg));
    }
  }

  let totalLength = 0;
  const cumLen = [0];
  for (let i = 1; i <= samples.length; i++) {
    const a = samples[i - 1];
    const b = samples[i % samples.length];
    totalLength += Math.hypot(b.x - a.x, b.y - a.y);
    cumLen.push(totalLength);
  }

  // Compute bounding box for minimap and camera framing.
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of samples) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const sampleAt = (frac) => {
    const f = ((frac % 1) + 1) % 1;
    const targetLen = f * totalLength;
    let lo = 0;
    let hi = samples.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (cumLen[mid] <= targetLen) lo = mid;
      else hi = mid - 1;
    }
    const i0 = lo;
    const i1 = (lo + 1) % samples.length;
    const segLen = Math.max(0.0001, cumLen[lo + 1] - cumLen[lo]);
    const localT = (targetLen - cumLen[lo]) / segLen;
    const a = samples[i0];
    const b = samples[i1];
    const x = a.x + (b.x - a.x) * localT;
    const y = a.y + (b.y - a.y) * localT;
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    return { x, y, angle, frac: f, nx: -Math.sin(angle), ny: Math.cos(angle) };
  };

  // Build 4 live rotating turntable sections anchored on the circuit.
  const secDefs = SECTIONS_BY_CIRCUIT[circuit.id] || [];
  const sections = secDefs.map((def) => {
    const startPt = sampleAt(def.tStart);
    const endPt = sampleAt(def.tEnd);
    const midPt = sampleAt((def.tStart + def.tEnd) * 0.5);
    const chordAngle = Math.atan2(endPt.y - startPt.y, endPt.x - startPt.x);
    const chordLen = Math.hypot(endPt.x - startPt.x, endPt.y - startPt.y);

    // Center the turntable ring between midpoint and chord midpoint for dramatic shortcut geometry.
    const chordMidX = (startPt.x + endPt.x) * 0.5;
    const chordMidY = (startPt.y + endPt.y) * 0.5;
    const cx = chordMidX * 0.68 + midPt.x * 0.32;
    const cy = chordMidY * 0.68 + midPt.y * 0.32;
    const radius = Math.max(def.radius, chordLen * 0.44);

    // Shortcut deck aligns straight along start -> end; closed deck swings 72 deg off-axis to force outer line.
    const openAngle = chordAngle;
    const closedAngle = chordAngle + Math.PI * 0.42;

    return {
      ...def,
      cx,
      cy,
      radius,
      startPt,
      endPt,
      midPt,
      chordLen,
      openAngle,
      closedAngle,
      isOpen: def.defaultOpen,
      targetOpen: def.defaultOpen,
      currentAngle: def.defaultOpen ? openAngle : closedAngle,
      rotating: false,
      rotateTimer: 0,
      lockTimer: 0,
      bannerPulse: 0,
      deckWidth: Math.round(circuit.width * 0.58),
      pathSavingsMeters: Math.round((chordLen * 0.28 + def.shortcutGain * 14)),
    };
  });

  // Static props: shipping containers, grandstands, floodlight towers placed outside track envelope.
  const props = buildTrackProps(samples, circuit.width, minX, maxX, minY, maxY, sections);

  return {
    circuit,
    samples,
    cumLen,
    totalLength,
    width: circuit.width,
    halfWidth: circuit.width * 0.5,
    bounds: { minX, maxX, minY, maxY },
    sampleAt,
    sections,
    props,
    crates: [],
    boostPads: (circuit.padsAt || []).map((frac, idx) => {
      const p = sampleAt(frac);
      return { id: `pad-${idx}`, frac, x: p.x, y: p.y, angle: p.angle, width: 46, height: 28 };
    }),
  };
}

function buildTrackProps(samples, width, minX, maxX, minY, maxY, sections) {
  const safeDist = width * 1.15;
  const isClear = (x, y, pad = 0) => {
    for (let i = 0; i < samples.length; i += 3) {
      if (Math.hypot(x - samples[i].x, y - samples[i].y) < safeDist + pad) return false;
    }
    for (const s of sections) {
      if (Math.hypot(x - s.cx, y - s.cy) < s.radius + 54 + pad) return false;
    }
    return true;
  };

  const grandstands = [];
  // Place main grandstand parallel to the start/finish straight.
  const start = samples[0];
  grandstands.push({ x: start.x, y: start.y + width * 1.28, angle: 0, w: 320, h: 64, primary: true });
  grandstands.push({ x: start.x - 360, y: start.y + width * 1.32, angle: 0, w: 180, h: 56, primary: false });

  const containers = [];
  const palette = ['#d94e28', '#2563eb', '#e5a00d', '#1f7a5c', '#64748b'];
  const spots = [
    [-220, -40], [-140, 20], [180, -30], [260, 15], [40, 80],
    [-430, -10], [420, -25], [-310, 140], [330, 125], [-50, -90],
  ];
  spots.forEach(([ox, oy], i) => {
    if (isClear(ox, oy, 18)) {
      containers.push({
        x: ox,
        y: oy,
        w: 66,
        h: 28,
        angle: (i % 3 === 0 ? 0 : i % 2 === 0 ? 0.25 : -0.2),
        color: palette[i % palette.length],
      });
    }
  });

  const floodlights = [
    { x: minX - 110, y: maxY + 80 },
    { x: maxX + 110, y: maxY + 80 },
    { x: minX - 100, y: minY - 90 },
    { x: maxX + 100, y: minY - 90 },
    { x: 0, y: maxY + 135 },
  ];

  const trees = [];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const rx = (maxX - minX) * 0.5 + 150 + (i % 3) * 45;
    const ry = (maxY - minY) * 0.5 + 135 + ((i * 7) % 3) * 35;
    const tx = Math.cos(a) * rx;
    const ty = Math.sin(a) * ry;
    if (isClear(tx, ty, 8)) {
      trees.push({ x: tx, y: ty, r: 16 + (i % 4) * 5 });
    }
  }

  return { grandstands, containers, floodlights, trees };
}

export function getShortcutEndpoints(section) {
  const half = section.radius * 0.92;
  const dx = Math.cos(section.currentAngle) * half;
  const dy = Math.sin(section.currentAngle) * half;
  return {
    ax: section.cx - dx,
    ay: section.cy - dy,
    bx: section.cx + dx,
    by: section.cy + dy,
  };
}

export function updateTrackSections(track, dt) {
  for (const s of track.sections) {
    if (s.lockTimer > 0) s.lockTimer = Math.max(0, s.lockTimer - dt);
    if (s.bannerPulse > 0) s.bannerPulse = Math.max(0, s.bannerPulse - dt);
    const goal = s.targetOpen ? s.openAngle : s.closedAngle;
    const diff = normalizeAngle(goal - s.currentAngle);
    if (Math.abs(diff) > 0.008) {
      s.rotating = true;
      const step = Math.sign(diff) * Math.min(Math.abs(diff), dt * 1.15);
      s.currentAngle = normalizeAngle(s.currentAngle + step);
      s.rotateTimer = Math.max(0, s.rotateTimer - dt);
    } else {
      s.currentAngle = goal;
      s.rotating = false;
      s.isOpen = s.targetOpen;
    }
  }
}

export function triggerSectionRotation(section, forceOpen = null) {
  if (section.lockTimer > 0 && forceOpen === null) return false;
  const next = forceOpen === null ? !section.targetOpen : forceOpen;
  section.targetOpen = next;
  section.rotating = true;
  section.rotateTimer = 1.4;
  section.bannerPulse = 3.5;
  return true;
}

export function queryTrackSurface(track, x, y) {
  const samples = track.samples;
  let bestDist = Infinity;
  let bestIdx = 0;
  let bestPt = samples[0];

  for (let i = 0; i < samples.length; i++) {
    const a = samples[i];
    const b = samples[(i + 1) % samples.length];
    const res = distToSegment(x, y, a.x, a.y, b.x, b.y);
    if (res.dist < bestDist) {
      bestDist = res.dist;
      bestIdx = i;
      bestPt = { x: res.cx, y: res.cy, t: res.t };
    }
  }

  const nextIdx = (bestIdx + 1) % samples.length;
  const segLen = track.cumLen[bestIdx + 1] - track.cumLen[bestIdx];
  const frac = ((track.cumLen[bestIdx] + bestPt.t * segLen) / track.totalLength) % 1;
  const tangent = Math.atan2(
    samples[nextIdx].y - samples[bestIdx].y,
    samples[nextIdx].x - samples[bestIdx].x,
  );

  // Check if kart is driving across any aligned/open rotating turntable shortcut deck.
  let onShortcut = null;
  let minShortcutDist = Infinity;
  for (const s of track.sections) {
    const ends = getShortcutEndpoints(s);
    const seg = distToSegment(x, y, ends.ax, ends.ay, ends.bx, ends.by);
    const deckHalf = s.deckWidth * 0.62;
    const isUsable = s.isOpen || Math.abs(normalizeAngle(s.currentAngle - s.openAngle)) < 0.35;
    if (isUsable && seg.dist < deckHalf && seg.dist < minShortcutDist) {
      minShortcutDist = seg.dist;
      onShortcut = s;
    }
  }

  const half = track.halfWidth;
  let surface = 'offtrack';
  if (onShortcut) {
    surface = 'shortcut';
  } else if (bestDist <= half * 0.9) {
    surface = 'asphalt';
  } else if (bestDist <= half * 1.12) {
    surface = 'kerb';
  }

  return {
    surface,
    dist: bestDist,
    frac,
    nearestX: bestPt.x,
    nearestY: bestPt.y,
    tangent,
    onShortcut,
    effectiveDist: onShortcut ? Math.min(bestDist, minShortcutDist) : bestDist,
  };
}

// Compute path length difference between open shortcut and outer detour for self-test & UI telemetry.
export function measureSectionShortcutGain(track, section) {
  let startS = section.tStart * track.totalLength;
  let endS = section.tEnd * track.totalLength;
  if (endS < startS) endS += track.totalLength;
  const outerLen = endS - startS;
  const shortcutLen = Math.hypot(
    section.endPt.x - section.startPt.x,
    section.endPt.y - section.startPt.y,
  );
  return { outerLen, shortcutLen, savedLen: Math.max(0, outerLen - shortcutLen) };
}
