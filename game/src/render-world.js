// Rich 2D canvas renderer for dockyard circuits, turntable sections, overhead cranes, crates, and karts.

import { getShortcutEndpoints } from './track-geometry.js';

export function renderRaceWorld(ctx, width, height, state, textures, time) {
  const { track, karts, worldObjects, particles, camera } = state;
  const pal = track.circuit.palette;

  // Backdrop sky / apron gradient so edges feel deep and atmospheric.
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, pal.ground);
  bgGrad.addColorStop(1, pal.turf);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(width * 0.5, height * 0.5);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  // Subtle concrete yard grid texture.
  if (textures.concrete) {
    ctx.fillStyle = textures.concrete;
    ctx.fillRect(camera.x - 1600, camera.y - 1100, 3200, 2200);
  }

  // Painted yard bay markings for dockyard realism.
  drawYardMarkings(ctx, track, pal);

  // Outer trees / foliage clusters.
  drawTrees(ctx, track.props.trees, pal.isNight);

  // Turf infield contour.
  drawInfieldIsland(ctx, track, pal);

  // Shipping containers & grandstands with spectators.
  drawContainers(ctx, track.props.containers);
  drawGrandstands(ctx, track.props.grandstands, pal);

  // Main track layers: shadow rim -> kerbs -> asphalt -> painted lines -> start/finish gantry.
  drawTrackRibbon(ctx, track, textures, pal);

  // Rotating turntable rings (pit + ghost preview + rotating deck + shortcut chevrons).
  for (const section of track.sections) {
    drawTurntableSection(ctx, section, pal, textures, time, state.highlightedSectionId === section.id);
  }

  // Boost pads.
  for (const pad of track.boostPads) {
    drawBoostPad(ctx, pad, time);
  }

  // Start/finish checkered stripe.
  drawStartFinishLine(ctx, track);

  // Tire skidmarks under karts.
  drawSkidTrails(ctx, karts);

  // Ground hazards (oil, mines, beams).
  drawWorldObjectsGround(ctx, worldObjects, karts, time);

  // Stamped dockyard item crates.
  for (const crate of track.crates) {
    if (crate.respawnTimer <= 0) {
      drawItemCrate(ctx, crate, time);
    }
  }

  // Karts sorted by Y for crisp overlap.
  const sortedKarts = [...karts].sort((a, b) => a.y - b.y);
  for (const kart of sortedKarts) {
    drawKart(ctx, kart, time);
  }

  // Airborne projectiles, crane hooks, EMP rings.
  drawWorldObjectsAir(ctx, worldObjects, karts, time);

  // Drift sparks, dust, confetti particles.
  drawParticles(ctx, particles);

  // Overhead gantry crane shadow + boom + cables + hook hovering over active rotating section.
  const activeSec =
    track.sections.find((s) => s.id === state.highlightedSectionId) ||
    track.sections.find((s) => s.rotating) ||
    track.sections[2] ||
    track.sections[0];
  if (activeSec) {
    drawOverheadCrane(ctx, activeSec, time, pal.isNight);
  }

  // Floodlight towers casting warm pools.
  drawFloodlights(ctx, track.props.floodlights, pal.isNight);

  ctx.restore();

  // Ambient directional lighting & warm focal vignette.
  const vig = ctx.createRadialGradient(
    width * 0.5,
    height * 0.44,
    width * 0.14,
    width * 0.5,
    height * 0.5,
    width * 0.72,
  );
  vig.addColorStop(0, pal.ambientLight);
  vig.addColorStop(0.65, 'rgba(0,0,0,0)');
  vig.addColorStop(1, pal.isNight ? 'rgba(5,9,20,0.62)' : 'rgba(15,20,30,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);
}

function drawYardMarkings(ctx, track, pal) {
  ctx.save();
  ctx.strokeStyle = pal.isNight ? 'rgba(255,255,255,0.06)' : 'rgba(28,34,42,0.12)';
  ctx.lineWidth = 4;
  ctx.setLineDash([28, 20]);
  const b = track.bounds;
  ctx.strokeRect(b.minX - 180, b.minY - 160, b.maxX - b.minX + 360, b.maxY - b.minY + 320);
  ctx.setLineDash([]);
  ctx.restore();
}

function drawInfieldIsland(ctx, track, pal) {
  ctx.save();
  ctx.beginPath();
  track.samples.forEach((p, idx) => {
    if (idx === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.fillStyle = pal.turf;
  ctx.fill();
  ctx.strokeStyle = pal.isNight ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.restore();
}

function drawTrees(ctx, trees, isNight) {
  for (const t of trees) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.arc(t.x + 6, t.y + 8, t.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isNight ? '#1c3b2e' : '#2e5d3c';
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isNight ? '#285240' : '#437c52';
    ctx.beginPath();
    ctx.arc(t.x - t.r * 0.24, t.y - t.r * 0.24, t.r * 0.62, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawContainers(ctx, containers) {
  for (const c of containers) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angle);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(-c.w * 0.5 + 6, -c.h * 0.5 + 7, c.w, c.h);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
    // Corrugation ribs.
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5;
    for (let x = -c.w * 0.5 + 8; x < c.w * 0.5; x += 9) {
      ctx.beginPath();
      ctx.moveTo(x, -c.h * 0.5 + 2);
      ctx.lineTo(x, c.h * 0.5 - 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawGrandstands(ctx, grandstands, pal) {
  for (const g of grandstands) {
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(g.angle);
    // Drop shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.36)';
    ctx.fillRect(-g.w * 0.5 + 8, -g.h * 0.5 + 10, g.w, g.h);
    // Roof / base deck.
    ctx.fillStyle = '#2b313c';
    ctx.fillRect(-g.w * 0.5, -g.h * 0.5, g.w, g.h);
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(-g.w * 0.5, -g.h * 0.5, g.w, g.h);

    // Bleacher tiers with crowd dots.
    const crowdColors = ['#f6f2e8', '#ff5a1f', '#00d2ff', '#f7b801', '#ef4444', '#2bd97c'];
    for (let row = 0; row < 4; row++) {
      const ry = -g.h * 0.5 + 10 + row * 12;
      ctx.fillStyle = row % 2 === 0 ? '#3a4250' : '#313845';
      ctx.fillRect(-g.w * 0.5 + 6, ry - 4, g.w - 12, 9);
      for (let col = 0; col < Math.floor(g.w / 10) - 2; col++) {
        const cx = -g.w * 0.5 + 14 + col * 10;
        ctx.fillStyle = crowdColors[(row * 7 + col * 3) % crowdColors.length];
        ctx.fillRect(cx, ry - 2, 5, 5);
      }
    }
    ctx.restore();
  }
}

function traceTrackPath(ctx, samples) {
  ctx.beginPath();
  samples.forEach((p, idx) => {
    if (idx === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
}

function drawTrackRibbon(ctx, track, textures, pal) {
  const w = track.width;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Gravel runoff shoulder & cast shadow.
  traceTrackPath(ctx, track.samples);
  ctx.strokeStyle = 'rgba(0,0,0,0.34)';
  ctx.lineWidth = w + 38;
  ctx.stroke();

  // Outer kerb alternating stripes.
  traceTrackPath(ctx, track.samples);
  ctx.strokeStyle = pal.kerbB;
  ctx.lineWidth = w + 22;
  ctx.stroke();

  traceTrackPath(ctx, track.samples);
  ctx.strokeStyle = pal.kerbA;
  ctx.lineWidth = w + 22;
  ctx.setLineDash([28, 28]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Main textured asphalt roadbed.
  traceTrackPath(ctx, track.samples);
  ctx.strokeStyle = textures.asphalt || pal.asphalt;
  ctx.lineWidth = w;
  ctx.stroke();

  // Subtle dark rubber racing groove.
  traceTrackPath(ctx, track.samples);
  ctx.strokeStyle = 'rgba(10,12,16,0.28)';
  ctx.lineWidth = w * 0.44;
  ctx.stroke();

  // Crisp chalk-white outer edge lines.
  traceTrackPath(ctx, track.samples);
  ctx.strokeStyle = 'rgba(246,242,232,0.72)';
  ctx.lineWidth = w - 6;
  ctx.stroke();

  traceTrackPath(ctx, track.samples);
  ctx.strokeStyle = textures.asphalt || pal.asphalt;
  ctx.lineWidth = w - 14;
  ctx.stroke();

  // Dashed center lane guide.
  traceTrackPath(ctx, track.samples);
  ctx.strokeStyle = 'rgba(247,184,1,0.35)';
  ctx.lineWidth = 3;
  ctx.setLineDash([22, 26]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawTurntableSection(ctx, section, pal, textures, time, isHighlighted) {
  ctx.save();
  const { cx, cy, radius } = section;

  // Recessed steel turntable pit shadow.
  ctx.fillStyle = '#14181f';
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 16, 0, Math.PI * 2);
  ctx.fill();

  // Hazard steel ring border with bolts/teeth.
  ctx.strokeStyle = isHighlighted || section.rotating ? '#f7b801' : '#525d6d';
  ctx.lineWidth = isHighlighted ? 12 : 9;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 10, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#1b1f26';
  ctx.lineWidth = 9;
  ctx.setLineDash([14, 18]);
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Dark turntable basin interior with compass tick marks.
  ctx.fillStyle = '#1c212b';
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(247,184,1,0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (radius - 14), cy + Math.sin(a) * (radius - 14));
    ctx.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
    ctx.stroke();
  }

  // Ghost outline preview of the NEXT/ALTERNATE orientation (makes rotation mechanic unmistakable!).
  const ghostAngle = section.isOpen && !section.rotating ? section.closedAngle : section.openAngle;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ghostAngle);
  ctx.strokeStyle = section.targetOpen ? 'rgba(43,217,124,0.88)' : 'rgba(255,90,31,0.75)';
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 10]);
  ctx.strokeRect(-radius * 0.94, -section.deckWidth * 0.5, radius * 1.88, section.deckWidth);
  ctx.setLineDash([]);
  // Ghost arrow chevrons showing new line.
  ctx.fillStyle = 'rgba(43,217,124,0.26)';
  ctx.fillRect(-radius * 0.92, -section.deckWidth * 0.46, radius * 1.84, section.deckWidth * 0.92);
  ctx.restore();

  // Active rotating asphalt deck.
  const ends = getShortcutEndpoints(section);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(section.currentAngle);

  // Deck drop shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(-radius * 0.94 + 8, -section.deckWidth * 0.5 + 10, radius * 1.88, section.deckWidth);

  // Hazard yellow side girders.
  ctx.fillStyle = textures.chevron || '#f7b801';
  ctx.fillRect(-radius * 0.96, -section.deckWidth * 0.58, radius * 1.92, section.deckWidth * 1.16);

  // Drivable deck asphalt.
  ctx.fillStyle = textures.asphalt || '#2d333d';
  ctx.fillRect(-radius * 0.94, -section.deckWidth * 0.46, radius * 1.88, section.deckWidth * 0.92);

  // Animated green/amber shortcut chevrons along the deck when open.
  const pulse = 0.65 + 0.35 * Math.sin(time * 7);
  ctx.strokeStyle = section.isOpen ? `rgba(43,217,124,${pulse})` : 'rgba(247,184,1,0.6)';
  ctx.lineWidth = 6;
  const shift = (time * 48) % 36;
  for (let x = -radius * 0.72 + shift; x < radius * 0.72; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x - 10, -16);
    ctx.lineTo(x + 8, 0);
    ctx.lineTo(x - 10, 16);
    ctx.stroke();
  }

  // Center pivot steel hub.
  ctx.fillStyle = '#f7b801';
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#151920';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Entry/exit glowing gate beacons.
  [
    [ends.ax, ends.ay],
    [ends.bx, ends.by],
  ].forEach(([px, py]) => {
    ctx.fillStyle = section.isOpen ? '#2bd97c' : '#ff5a1f';
    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  // Stenciled section letter right on the steel ring.
  ctx.save();
  ctx.fillStyle = '#151920';
  ctx.fillRect(cx - 26, cy - radius - 26, 52, 24);
  ctx.strokeStyle = '#f7b801';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - 26, cy - radius - 26, 52, 24);
  ctx.fillStyle = '#f7b801';
  ctx.font = '900 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SEC ${section.slot}`, cx, cy - radius - 14);
  ctx.restore();

  // Lock badge if frozen by RING LOCK item.
  if (section.lockTimer > 0) {
    ctx.strokeStyle = '#2bd97c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 20, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawOverheadCrane(ctx, section, time, isNight) {
  ctx.save();
  const { cx, cy, radius } = section;
  const sway = Math.sin(time * 1.4) * 8;

  // Dramatic spotlight cone illuminating the rotating section.
  const spot = ctx.createRadialGradient(cx, cy, 12, cx, cy, radius * 1.5);
  spot.addColorStop(0, isNight ? 'rgba(255,224,130,0.38)' : 'rgba(255,236,170,0.28)');
  spot.addColorStop(0.6, 'rgba(255,200,80,0.08)');
  spot.addColorStop(1, 'rgba(255,200,80,0)');
  ctx.fillStyle = spot;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Crane mast anchor outside the ring.
  const baseX = cx + radius + 125;
  const baseY = cy - radius - 85;
  const tipX = cx + sway;
  const tipY = cy - 18;

  // Shadow of crane boom on ground.
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(baseX + 24, baseY + 34);
  ctx.lineTo(tipX + 22, tipY + 36);
  ctx.stroke();

  // Yellow steel truss boom.
  ctx.save();
  ctx.strokeStyle = '#151920';
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.moveTo(baseX, baseY);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();

  ctx.strokeStyle = '#f2b705';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(baseX, baseY);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();

  // Diagonal lattice bracing.
  const steps = 10;
  ctx.strokeStyle = '#151920';
  ctx.lineWidth = 3;
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps;
    const t1 = (i + 1) / steps;
    const x0 = baseX + (tipX - baseX) * t0;
    const y0 = baseY + (tipY - baseY) * t0;
    const x1 = baseX + (tipX - baseX) * t1;
    const y1 = baseY + (tipY - baseY) * t1;
    ctx.beginPath();
    ctx.moveTo(x0, y0 - 7);
    ctx.lineTo(x1, y1 + 7);
    ctx.moveTo(x0, y0 + 7);
    ctx.lineTo(x1, y1 - 7);
    ctx.stroke();
  }
  ctx.restore();

  // Tension cables to turntable deck edges.
  ctx.strokeStyle = 'rgba(20,24,30,0.88)';
  ctx.lineWidth = 2.5;
  [
    [cx - 48, cy - 10],
    [cx + 48, cy - 10],
    [cx, cy + 44],
  ].forEach(([tx, ty]) => {
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tx, ty);
    ctx.stroke();
  });

  // Pulley hook block.
  ctx.fillStyle = '#ff5a1f';
  ctx.fillRect(tipX - 16, tipY - 12, 32, 24);
  ctx.strokeStyle = '#151920';
  ctx.lineWidth = 3;
  ctx.strokeRect(tipX - 16, tipY - 12, 32, 24);
  ctx.fillStyle = '#f6f2e8';
  ctx.fillRect(tipX - 10, tipY - 4, 20, 8);

  // Crane cab base.
  ctx.fillStyle = '#f2b705';
  ctx.beginPath();
  ctx.arc(baseX, baseY, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#151920';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#151920';
  ctx.fillRect(baseX - 10, baseY - 10, 20, 20);
  ctx.fillStyle = '#ff5a1f';
  ctx.beginPath();
  ctx.arc(baseX, baseY, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawStartFinishLine(ctx, track) {
  const s = track.sampleAt(0);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  const half = track.halfWidth;
  const rows = 2;
  const cols = 10;
  const cellW = 11;
  const cellH = (half * 2) / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f6f2e8' : '#151920';
      ctx.fillRect((r - 1) * cellW, -half + c * cellH, cellW, cellH);
    }
  }
  // Overhead start gantry shadow + pillars.
  ctx.fillStyle = '#f2b705';
  ctx.fillRect(-6, -half - 18, 12, 14);
  ctx.fillRect(-6, half + 4, 12, 14);
  ctx.restore();
}

function drawBoostPad(ctx, pad, time) {
  ctx.save();
  ctx.translate(pad.x, pad.y);
  ctx.rotate(pad.angle);
  ctx.fillStyle = '#151920';
  ctx.fillRect(-pad.width * 0.5, -pad.height * 0.5, pad.width, pad.height);
  const pulse = (time * 6) % 3;
  for (let i = 0; i < 3; i++) {
    const lit = Math.floor(pulse) === i;
    ctx.strokeStyle = lit ? '#00d2ff' : '#f7b801';
    ctx.lineWidth = 4;
    const x = -14 + i * 12;
    ctx.beginPath();
    ctx.moveTo(x - 6, -9);
    ctx.lineTo(x + 5, 0);
    ctx.lineTo(x - 6, 9);
    ctx.stroke();
  }
  ctx.restore();
}

function drawItemCrate(ctx, crate, time) {
  const bob = Math.sin(time * 4 + crate.bobPhase) * 3;
  ctx.save();
  ctx.translate(crate.x, crate.y + bob);
  ctx.rotate(Math.sin(time * 2 + crate.bobPhase) * 0.08);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fillRect(-13, -10 - bob * 0.5, 28, 28);
  // Wooden dockyard crate base.
  ctx.fillStyle = '#f7b801';
  ctx.fillRect(-15, -15, 30, 30);
  ctx.strokeStyle = '#151920';
  ctx.lineWidth = 3;
  ctx.strokeRect(-15, -15, 30, 30);
  // Cross brace.
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-12, -12);
  ctx.lineTo(12, 12);
  ctx.moveTo(12, -12);
  ctx.lineTo(-12, 12);
  ctx.stroke();
  // Stamped '?' label.
  ctx.fillStyle = '#151920';
  ctx.fillRect(-9, -9, 18, 18);
  ctx.fillStyle = '#f7b801';
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, 1);
  ctx.restore();
}

function drawSkidTrails(ctx, karts) {
  for (const k of karts) {
    for (const s of k.skidTrail) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.fillStyle = s.hot ? `rgba(255,140,0,${s.alpha})` : `rgba(12,14,18,${s.alpha})`;
      ctx.fillRect(-4, -9, 8, 4);
      ctx.fillRect(-4, 5, 8, 4);
      ctx.restore();
    }
  }
}

export function drawKart(ctx, kart, time, scale = 1) {
  const d = kart.driver;
  const liftOffset = kart.liftTimer > 0 ? 12 + Math.sin(time * 12) * 3 : 0;

  ctx.save();
  ctx.translate(kart.x, kart.y);
  ctx.scale(scale, scale);

  // Soft grounded shadow (expands slightly when crane-lifted).
  ctx.save();
  ctx.translate(5 + liftOffset * 0.4, 7 + liftOffset * 0.6);
  ctx.rotate(kart.angle + kart.spinAngle);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 21, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.translate(0, -liftOffset);
  ctx.rotate(kart.angle + kart.spinAngle);

  // Exhaust flame when boosting.
  if (kart.boostTimer > 0) {
    const flameLen = 14 + Math.sin(time * 40) * 6;
    ctx.fillStyle = '#ff5a1f';
    ctx.beginPath();
    ctx.moveTo(-18, -6);
    ctx.lineTo(-18 - flameLen, -3);
    ctx.lineTo(-18, 0);
    ctx.moveTo(-18, 0);
    ctx.lineTo(-18 - flameLen * 1.1, 3);
    ctx.lineTo(-18, 6);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(-18, -3);
    ctx.lineTo(-18 - flameLen * 0.55, 0);
    ctx.lineTo(-18, 3);
    ctx.fill();
  }

  // Four rubber racing tires (front wheels turn with steering).
  const drawWheel = (wx, wy, w, h, ang = 0) => {
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(ang);
    ctx.fillStyle = '#14171d';
    ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
    ctx.fillStyle = '#3b4350';
    ctx.fillRect(-w * 0.25, -h * 0.35, w * 0.5, h * 0.7);
    ctx.restore();
  };
  drawWheel(-11, -12, 11, 6, 0);
  drawWheel(-11, 12, 11, 6, 0);
  drawWheel(10, -11, 9, 5, kart.steerInput * 0.35);
  drawWheel(10, 11, 9, 5, kart.steerInput * 0.35);

  // Sidepods & chassis body.
  ctx.fillStyle = d.bodyColor;
  ctx.beginPath();
  ctx.moveTo(20, -4);
  ctx.lineTo(13, -10);
  ctx.lineTo(-14, -11);
  ctx.lineTo(-19, -7);
  ctx.lineTo(-19, 7);
  ctx.lineTo(-14, 11);
  ctx.lineTo(13, 10);
  ctx.lineTo(20, 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#11151b';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Accent racing stripe & front bumper.
  ctx.fillStyle = d.accentColor;
  ctx.fillRect(-16, -3.5, 34, 7);
  ctx.fillStyle = '#f6f2e8';
  ctx.fillRect(15, -6, 4, 12);

  // Rear wing / engine cowling.
  ctx.fillStyle = '#1d222b';
  ctx.fillRect(-20, -9, 5, 18);

  // Driver torso.
  ctx.fillStyle = '#202630';
  ctx.beginPath();
  ctx.ellipse(-3, 0, 7, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glossy helmet + visor.
  ctx.fillStyle = d.helmetColor;
  ctx.beginPath();
  ctx.arc(-2, 0, 6.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#151920';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = d.visorColor;
  ctx.beginPath();
  ctx.arc(1.5, 0, 4.2, -0.95, 0.95);
  ctx.closePath();
  ctx.fill();

  // Drift charge sparks off rear tires.
  if (kart.drifting && kart.driftCharge > 0.25) {
    const sparkColor = kart.driftCharge >= 1.5 ? '#00d2ff' : kart.driftCharge >= 0.9 ? '#ff7b00' : '#fde047';
    ctx.fillStyle = sparkColor;
    for (let i = 0; i < 3; i++) {
      const ox = -18 - Math.random() * 10;
      const oy = (i % 2 === 0 ? -12 : 12) + (Math.random() - 0.5) * 6;
      ctx.beginPath();
      ctx.arc(ox, oy, 2.5 + Math.random() * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Active shield bubble.
  if (kart.shieldTimer > 0) {
    ctx.strokeStyle = '#00d2ff';
    ctx.lineWidth = 3;
    ctx.fillStyle = 'rgba(0,210,255,0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  // Player highlight chevron ring so you're unmistakable in tight packs.
  if (kart.isPlayer) {
    ctx.save();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(kart.x, kart.y - liftOffset, 27 * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawWorldObjectsGround(ctx, objects, _karts, time) {
  for (const obj of objects) {
    if (obj.type === 'oil') {
      ctx.save();
      ctx.translate(obj.x, obj.y);
      ctx.fillStyle = 'rgba(18,20,24,0.85)';
      ctx.beginPath();
      ctx.ellipse(0, 0, obj.radius, obj.radius * 0.72, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,160,210,0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    } else if (obj.type === 'mine') {
      ctx.save();
      ctx.translate(obj.x, obj.y);
      ctx.fillStyle = '#2b2f36';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = Math.sin(time * 12) > 0 ? '#ef4444' : '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (obj.type === 'beam') {
      ctx.save();
      ctx.translate(obj.x, obj.y);
      ctx.rotate(obj.angle + Math.PI * 0.5);
      ctx.fillStyle = '#f7b801';
      ctx.fillRect(-36, -10, 72, 20);
      ctx.strokeStyle = '#151920';
      ctx.lineWidth = 3;
      ctx.strokeRect(-36, -10, 72, 20);
      ctx.restore();
    }
  }
}

function drawWorldObjectsAir(ctx, objects, karts, time) {
  for (const obj of objects) {
    if (obj.type === 'bolt') {
      ctx.save();
      ctx.translate(obj.x, obj.y);
      ctx.rotate(Math.atan2(obj.vy, obj.vx));
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-10, -4, 20, 8);
      ctx.fillStyle = '#f6f2e8';
      ctx.fillRect(-4, -2, 12, 4);
      ctx.restore();
    } else if (obj.type === 'buoy') {
      ctx.save();
      ctx.translate(obj.x, obj.y);
      ctx.fillStyle = '#ff3b30';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f6f2e8';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    } else if (obj.type === 'emp') {
      const p = 1 - obj.life / obj.maxLife;
      ctx.save();
      ctx.strokeStyle = `rgba(34,211,238,${1 - p})`;
      ctx.lineWidth = 8 * (1 - p) + 2;
      ctx.beginPath();
      ctx.arc(obj.x, obj.y, obj.radius * p, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (obj.type === 'hook') {
      const from = karts.find((k) => k.id === obj.fromKartId);
      const to = karts.find((k) => k.id === obj.targetKartId);
      if (from && to) {
        ctx.save();
        ctx.strokeStyle = '#f7b801';
        ctx.lineWidth = 5;
        ctx.setLineDash([10, 6]);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#ff5a1f';
        ctx.beginPath();
        ctx.arc(to.x, to.y, 8 + Math.sin(time * 24) * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawFloodlights(ctx, lights, isNight) {
  for (const l of lights) {
    if (isNight) {
      const g = ctx.createRadialGradient(l.x, l.y, 8, l.x, l.y, 260);
      g.addColorStop(0, 'rgba(255,232,160,0.28)');
      g.addColorStop(1, 'rgba(255,232,160,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 260, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#1d222b';
    ctx.fillRect(l.x - 8, l.y - 8, 16, 16);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(l.x - 5, l.y - 5, 10, 10);
  }
}
