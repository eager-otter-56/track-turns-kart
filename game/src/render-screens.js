// Hero cover grid, full season/circuit board, and finish-line tuning decision screens.

import { CIRCUITS, SEASON_RACES, SECTIONS_BY_CIRCUIT } from './data-circuits.js';
import { ITEMS } from './data-items.js';
import { RIVAL_DRIVERS } from './data-drivers.js';
import { drawKart } from './render-world.js';

export function drawCoverGrid(ctx, width, height, state, time, showButtons = true) {
  const { track, karts, race } = state;
  const pal = track.circuit.palette;

  // 1. Layered golden-hour harbor sky.
  const sky = ctx.createLinearGradient(0, 0, 0, height * 0.44);
  sky.addColorStop(0, '#163254');
  sky.addColorStop(0.55, '#3b668c');
  sky.addColorStop(1, '#f2b868');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height * 0.46);

  // Warm setting sun glow behind crane gantry.
  const sun = ctx.createRadialGradient(width * 0.72, height * 0.34, 18, width * 0.72, height * 0.34, 340);
  sun.addColorStop(0, 'rgba(255,244,196,0.95)');
  sun.addColorStop(0.35, 'rgba(255,190,92,0.52)');
  sun.addColorStop(1, 'rgba(255,150,40,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, width, height * 0.65);

  // Distant industrial skyline & harbor cranes.
  drawSkylineSilhouettes(ctx, width, height * 0.38);

  // Grandstand band across horizon.
  drawHeroGrandstand(ctx, width, height * 0.36);

  // Ground dockyard concrete apron.
  const ground = ctx.createLinearGradient(0, height * 0.39, 0, height);
  ground.addColorStop(0, '#9e927c');
  ground.addColorStop(1, '#58534a');
  ctx.fillStyle = ground;
  ctx.fillRect(0, height * 0.39, width, height * 0.61);

  // 2. Angled perspective starting grid roadbed receding toward the turntable crane.
  drawAngledGridRoad(ctx, width, height, pal);

  // 3. Giant overhead gantry crane physically lifting a glowing rotating track section!
  drawHeroCraneAndDeck(ctx, width * 0.69, height * 0.37, time);

  // 4. Starting grid karts in dramatic angled hero formation (player P3 prominent in cyan).
  const gridSlots = [
    { x: width * 0.57, y: height * 0.62, s: 1.55, angle: -0.58 }, // P1
    { x: width * 0.70, y: height * 0.66, s: 1.62, angle: -0.62 }, // P2
    { x: width * 0.45, y: height * 0.73, s: 2.35, angle: -0.52, hero: true }, // P3 YOU
    { x: width * 0.62, y: height * 0.79, s: 2.1, angle: -0.56 }, // P4
    { x: width * 0.30, y: height * 0.80, s: 2.15, angle: -0.46 }, // P5
    { x: width * 0.79, y: height * 0.82, s: 1.98, angle: -0.62 }, // P6
    { x: width * 0.22, y: height * 0.89, s: 1.85, angle: -0.44 }, // P7
    { x: width * 0.49, y: height * 0.91, s: 1.9, angle: -0.5 }, // P8
    { x: width * 0.72, y: height * 0.93, s: 1.82, angle: -0.55 }, // P9
  ];

  // Order back-to-front by Y.
  const drawList = gridSlots.map((slot, idx) => {
    const k = karts[idx] || karts[0];
    return { slot, k, idx };
  });
  for (const { slot, k, idx } of drawList) {
    const fakeKart = {
      ...k,
      x: slot.x,
      y: slot.y,
      angle: slot.angle,
      spinAngle: 0,
      steerInput: 0,
      boostTimer: slot.hero ? 0.8 : idx < 2 ? 0.5 : 0,
      liftTimer: 0,
      drifting: false,
      shieldTimer: 0,
      isPlayer: Boolean(slot.hero),
    };
    drawKart(ctx, fakeKart, time, slot.s);

    // Floating P-number badge above top-3 karts.
    if (idx < 3) {
      ctx.save();
      ctx.fillStyle = slot.hero ? '#00d2ff' : '#151920';
      ctx.strokeStyle = slot.hero ? '#fde047' : '#f7b801';
      ctx.lineWidth = 3;
      const bx = slot.x;
      const by = slot.y - 46 * (slot.hero ? 1.05 : 0.78);
      ctx.fillRect(bx - 42, by - 16, 84, 32);
      ctx.strokeRect(bx - 42, by - 16, 84, 32);
      ctx.fillStyle = slot.hero ? '#151920' : '#f6f2e8';
      ctx.font = '900 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(slot.hero ? 'P3 YOU' : `P${idx + 1}`, bx, by + 1);
      ctx.restore();
    }
  }

  // Atmospheric golden diagonal beam across the hero track.
  const beam = ctx.createLinearGradient(width * 0.68, 0, width * 0.36, height * 0.88);
  beam.addColorStop(0, 'rgba(255,230,145,0.22)');
  beam.addColorStop(1, 'rgba(255,230,145,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(width * 0.55, 0);
  ctx.lineTo(width * 0.84, 0);
  ctx.lineTo(width * 0.62, height);
  ctx.lineTo(width * 0.14, height);
  ctx.closePath();
  ctx.fill();

  // 5. Giant high-contrast stencil headline on top-left.
  ctx.save();
  ctx.fillStyle = 'rgba(12,16,23,0.62)';
  ctx.fillRect(28, 22, 740, 212);
  ctx.fillStyle = '#f7b801';
  ctx.fillRect(28, 22, 12, 212);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = '900 66px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#10141c';
  ctx.strokeText('THE TRACK TURNS', 56, 36);
  ctx.fillStyle = '#f6f2e8';
  ctx.fillText('THE TRACK TURNS', 56, 36);

  ctx.font = '900 72px system-ui, sans-serif';
  ctx.strokeText('EVERY LAP', 56, 108);
  ctx.fillStyle = '#f7b801';
  ctx.fillText('EVERY LAP', 56, 108);

  // Subtle circuit subtitle.
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillStyle = '#00d2ff';
  ctx.fillText(`${track.circuit.name} · CRANE-ROTATED TURNTABLE RACING`, 58, 194);
  ctx.restore();

  // 6. Top-right Race Stamp & Start Position badges.
  drawCornerStamp(ctx, width - 252, 26, 224, 62, `RACE ${race.round}/12`, '#f7b801', '#151920');
  drawCornerStamp(ctx, width - 252, 98, 224, 62, 'START P3 / 9', '#00d2ff', '#151920');

  // 7. Bottom volume banner spanning full width for instant readability at 400px.
  const barY = height - 62;
  ctx.save();
  ctx.fillStyle = '#141820';
  ctx.fillRect(0, barY, width, 62);
  ctx.fillStyle = '#f7b801';
  ctx.fillRect(0, barY, width, 5);
  ctx.fillStyle = '#f6f2e8';
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('12 RACES · 6 CIRCUITS · 24 ROTATING SECTIONS · 18 ITEMS · 8 RIVALS', width * 0.5, barY + 34);
  ctx.restore();

  // Interactive buttons shown on live title screen (omitted only if requested).
  if (showButtons) {
    drawActionButton(ctx, 56, 254, 232, 58, 'PLAY RACE', '#ff5a1f', '#f6f2e8', 'play');
    drawActionButton(ctx, 304, 254, 232, 58, 'SEASON BOARD', '#1c222d', '#f7b801', 'board');
  }

  return [
    { id: 'play', x: 56, y: 254, w: 232, h: 58 },
    { id: 'board', x: 304, y: 254, w: 232, h: 58 },
  ];
}

function drawSkylineSilhouettes(ctx, width, horizonY) {
  ctx.save();
  ctx.fillStyle = '#26384d';
  // Distant warehouses and silos.
  const blocks = [
    [0, 120, 75], [115, 95, 58], [210, 160, 44], [380, 110, 68],
    [520, 140, 52], [820, 175, 62], [1005, 130, 82], [1135, 160, 60],
  ];
  for (const [x, w, h] of blocks) {
    ctx.fillRect(x, horizonY - h, w, h + 16);
  }
  // Distant port gantry cranes.
  ctx.strokeStyle = '#1f2e40';
  ctx.lineWidth = 6;
  [180, 460, 1080].forEach((cx) => {
    ctx.beginPath();
    ctx.moveTo(cx, horizonY);
    ctx.lineTo(cx, horizonY - 140);
    ctx.lineTo(cx + 120, horizonY - 175);
    ctx.moveTo(cx - 42, horizonY - 125);
    ctx.lineTo(cx + 110, horizonY - 165);
    ctx.stroke();
  });
  ctx.restore();
}

function drawHeroGrandstand(ctx, width, baseY) {
  ctx.save();
  ctx.fillStyle = '#212731';
  ctx.fillRect(0, baseY - 24, width * 0.56, 56);
  ctx.fillStyle = '#f7b801';
  ctx.fillRect(0, baseY - 26, width * 0.56, 6);
  const crowd = ['#f6f2e8', '#ff5a1f', '#00d2ff', '#fde047', '#ef4444'];
  for (let row = 0; row < 3; row++) {
    for (let x = 14; x < width * 0.55; x += 14) {
      ctx.fillStyle = crowd[(x + row * 7) % crowd.length];
      ctx.fillRect(x, baseY - 10 + row * 12, 6, 7);
    }
  }
  // Floodlight towers.
  [width * 0.08, width * 0.48, width * 0.92].forEach((fx) => {
    ctx.fillStyle = '#1b2029';
    ctx.fillRect(fx - 5, baseY - 120, 10, 126);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(fx - 26, baseY - 134, 52, 20);
    const glow = ctx.createRadialGradient(fx, baseY - 124, 6, fx, baseY - 124, 85);
    glow.addColorStop(0, 'rgba(255,244,180,0.65)');
    glow.addColorStop(1, 'rgba(255,244,180,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(fx, baseY - 124, 85, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawAngledGridRoad(ctx, width, height, pal) {
  ctx.save();
  // Trapezoidal road receding up-right into the crane turntable ring.
  ctx.fillStyle = pal.asphalt;
  ctx.beginPath();
  ctx.moveTo(width * 0.02, height);
  ctx.lineTo(width * 0.98, height);
  ctx.lineTo(width * 0.86, height * 0.46);
  ctx.lineTo(width * 0.42, height * 0.46);
  ctx.closePath();
  ctx.fill();

  // Alternating vermilion & bone kerbs along both perspective edges.
  const segments = 10;
  for (let i = 0; i < segments; i++) {
    const t0 = i / segments;
    const t1 = (i + 1) / segments;
    const lx0 = width * (0.02 + 0.4 * t0);
    const lx1 = width * (0.02 + 0.4 * t1);
    const rx0 = width * (0.98 - 0.12 * t0);
    const rx1 = width * (0.98 - 0.12 * t1);
    const y0 = height * (1 - 0.54 * t0);
    const y1 = height * (1 - 0.54 * t1);

    ctx.fillStyle = i % 2 === 0 ? '#ff5a1f' : '#f6f2e8';
    ctx.beginPath();
    ctx.moveTo(lx0 - 24, y0);
    ctx.lineTo(lx0 + 18, y0);
    ctx.lineTo(lx1 + 12, y1);
    ctx.lineTo(lx1 - 14, y1);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(rx0 - 18, y0);
    ctx.lineTo(rx0 + 24, y0);
    ctx.lineTo(rx1 + 14, y1);
    ctx.lineTo(rx1 - 12, y1);
    ctx.closePath();
    ctx.fill();
  }

  // Painted starting grid boxes.
  ctx.strokeStyle = 'rgba(246,242,232,0.72)';
  ctx.lineWidth = 4;
  [
    [0.52, 0.61, 88, 22],
    [0.65, 0.65, 92, 24],
    [0.37, 0.72, 128, 30],
    [0.55, 0.78, 120, 28],
    [0.24, 0.79, 122, 28],
    [0.72, 0.81, 114, 28],
  ].forEach(([xf, yf, w, h]) => {
    ctx.strokeRect(width * xf, height * yf, w, h);
  });

  // Checkered start stripe across foreground.
  const stripeY = height * 0.56;
  const cols = 14;
  const xL = width * 0.34;
  const xR = width * 0.88;
  const cw = (xR - xL) / cols;
  for (let c = 0; c < cols; c++) {
    ctx.fillStyle = c % 2 === 0 ? '#f6f2e8' : '#151920';
    ctx.fillRect(xL + c * cw, stripeY, cw, 11);
    ctx.fillStyle = c % 2 === 0 ? '#151920' : '#f6f2e8';
    ctx.fillRect(xL + c * cw, stripeY + 11, cw, 11);
  }
  ctx.restore();
}

function drawHeroCraneAndDeck(ctx, cx, cy, time) {
  ctx.save();
  const sway = Math.sin(time * 1.4) * 6;

  // Giant turntable ring visible beneath the suspended deck.
  ctx.fillStyle = '#181d25';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 128, 185, 58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f7b801';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 128, 185, 58, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Suspended rotating asphalt track section!
  ctx.save();
  ctx.translate(cx + sway, cy + 32);
  ctx.rotate(-0.14 + Math.sin(time * 1.2) * 0.04);
  // Drop shadow on turntable below.
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fillRect(-130, 82, 260, 42);
  // Hazard steel frame.
  ctx.fillStyle = '#f7b801';
  ctx.fillRect(-140, -28, 280, 56);
  ctx.strokeStyle = '#151920';
  ctx.lineWidth = 5;
  ctx.strokeRect(-140, -28, 280, 56);
  // Asphalt deck top.
  ctx.fillStyle = '#2b313c';
  ctx.fillRect(-132, -16, 264, 32);
  // Glowing green shortcut arrows on lifted deck.
  ctx.strokeStyle = '#2bd97c';
  ctx.lineWidth = 6;
  for (let x = -80; x <= 80; x += 52) {
    ctx.beginPath();
    ctx.moveTo(x - 12, -9);
    ctx.lineTo(x + 8, 0);
    ctx.lineTo(x - 12, 9);
    ctx.stroke();
  }
  ctx.restore();

  // Massive lattice yellow gantry boom descending from top-right.
  const bx = cx + 340;
  const by = -40;
  const tx = cx + sway;
  const ty = cy - 92;

  ctx.strokeStyle = '#151920';
  ctx.lineWidth = 42;
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.strokeStyle = '#f2b705';
  ctx.lineWidth = 32;
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(tx, ty);
  ctx.stroke();

  // Lattice diagonals.
  ctx.strokeStyle = '#151920';
  ctx.lineWidth = 4;
  for (let i = 0; i < 10; i++) {
    const t0 = i / 10;
    const t1 = (i + 1) / 10;
    const x0 = bx + (tx - bx) * t0;
    const y0 = by + (ty - by) * t0;
    const x1 = bx + (tx - bx) * t1;
    const y1 = by + (ty - by) * t1;
    ctx.beginPath();
    ctx.moveTo(x0, y0 - 12);
    ctx.lineTo(x1, y1 + 12);
    ctx.moveTo(x0, y0 + 12);
    ctx.lineTo(x1, y1 - 12);
    ctx.stroke();
  }

  // Steel cables from hook block to suspended section corners.
  ctx.strokeStyle = '#10141c';
  ctx.lineWidth = 4;
  [
    [-110, 12],
    [110, -2],
    [-40, 26],
    [40, 22],
  ].forEach(([ox, oy]) => {
    ctx.beginPath();
    ctx.moveTo(tx, ty + 18);
    ctx.lineTo(cx + sway + ox, cy + 32 + oy);
    ctx.stroke();
  });

  // Heavy orange-white crane hook pulley block.
  ctx.fillStyle = '#ff5a1f';
  ctx.fillRect(tx - 26, ty - 14, 52, 34);
  ctx.strokeStyle = '#151920';
  ctx.lineWidth = 4;
  ctx.strokeRect(tx - 26, ty - 14, 52, 34);
  ctx.fillStyle = '#f6f2e8';
  ctx.fillRect(tx - 16, ty - 3, 32, 12);

  ctx.restore();
}

function drawCornerStamp(ctx, x, y, w, h, text, bg, fg) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(x + 5, y + 6, w, h);
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#151920';
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = fg;
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w * 0.5, y + h * 0.5 + 1);
  ctx.restore();
}

function drawActionButton(ctx, x, y, w, h, label, bg, fg) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  ctx.fillRect(x + 5, y + 6, w, h);
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = fg;
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w * 0.5, y + h * 0.5 + 1);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 3. SEASON & CIRCUIT BOARD (meta breadth showcase: 6/12/24/18/8 visually!)
// ---------------------------------------------------------------------------
export function drawSeasonBoard(ctx, width, height, state) {
  const activeRound = state.race ? state.race.round : 7;

  // Riveted industrial steel backdrop.
  ctx.fillStyle = '#12161d';
  ctx.fillRect(0, 0, width, height);

  // Subtle diagonal background grid.
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Top Header Bar.
  ctx.fillStyle = '#f7b801';
  ctx.fillRect(0, 0, width, 66);
  ctx.fillStyle = '#151920';
  ctx.font = '900 32px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SEASON BOARD', 26, 34);

  ctx.font = '900 18px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('6 CIRCUITS · 24 ROTATING SECTIONS · 12 RACES · 18 ITEMS · 8 RIVALS', width - 178, 34);

  drawActionButton(ctx, width - 158, 12, 134, 42, 'RACE NOW', '#ff5a1f', '#f6f2e8');

  // Panel A (Top-Left): 6 Circuits with Mini-Maps & 4 Rotating-Section Markers each.
  const cPanel = { x: 20, y: 80, w: 780, h: 318 };
  drawBoardFrame(ctx, cPanel.x, cPanel.y, cPanel.w, cPanel.h, '6 CIRCUITS · 24 ROTATING SECTIONS (4 EACH)', '#f7b801');

  CIRCUITS.forEach((circuit, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const cw = 242;
    const ch = 128;
    const cx = cPanel.x + 14 + col * (cw + 12);
    const cy = cPanel.y + 42 + row * (ch + 12);

    ctx.fillStyle = '#1c222d';
    ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = circuit.palette.accent;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(cx, cy, cw, ch);

    ctx.fillStyle = circuit.palette.accent;
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${circuit.code} · ${circuit.name}`, cx + 10, cy + 16);

    // Draw real circuit mini-map silhouette from points!
    const pts = circuit.points;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    pts.forEach((p) => {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    });
    const scale = Math.min((cw - 44) / (maxX - minX), (ch - 52) / (maxY - minY));
    const ox = cx + cw * 0.5 - ((minX + maxX) * 0.5) * scale;
    const oy = cy + ch * 0.58 - ((minY + maxY) * 0.5) * scale;

    ctx.save();
    ctx.beginPath();
    pts.forEach((p, pi) => {
      const px = ox + p.x * scale;
      const py = oy + p.y * scale;
      if (pi === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.strokeStyle = '#6f798a';
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = '#f6f2e8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 4 rotating section dots anchored on the circuit.
    const secs = SECTIONS_BY_CIRCUIT[circuit.id] || [];
    secs.forEach((sec, si) => {
      const p = pts[Math.floor((si * pts.length) / 4) % pts.length];
      const sx = ox + p.x * scale;
      const sy = oy + p.y * scale;
      ctx.fillStyle = sec.defaultOpen ? '#2bd97c' : '#ff5a1f';
      ctx.beginPath();
      ctx.arc(sx, sy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#12161d';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });
    ctx.restore();
  });

  // Panel B (Top-Right): 12-Race Calendar.
  const rPanel = { x: 816, y: 80, w: 444, h: 318 };
  drawBoardFrame(ctx, rPanel.x, rPanel.y, rPanel.w, rPanel.h, '12-RACE SEASON CALENDAR', '#00d2ff');

  SEASON_RACES.forEach((r, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const rx = rPanel.x + 12 + col * 214;
    const ry = rPanel.y + 42 + row * 44;
    const isCurrent = r.round === activeRound;
    const isDone = r.round < activeRound;

    ctx.fillStyle = isCurrent ? '#00d2ff' : isDone ? '#1f2a38' : '#1b2029';
    ctx.fillRect(rx, ry, 206, 38);
    ctx.strokeStyle = isCurrent ? '#fde047' : '#3a4252';
    ctx.lineWidth = isCurrent ? 3 : 1.5;
    ctx.strokeRect(rx, ry, 206, 38);

    ctx.fillStyle = isCurrent ? '#151920' : '#f7b801';
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`R${String(r.round).padStart(2, '0')}`, rx + 8, ry + 13);

    ctx.fillStyle = isCurrent ? '#151920' : '#f6f2e8';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText(r.name, rx + 42, ry + 13);

    ctx.fillStyle = isCurrent ? '#0c242b' : '#9aa3b2';
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.fillText(`${r.timeOfDay} · ROT ${r.rotationInterval}s · ${r.laps} LAPS`, rx + 8, ry + 28);
  });

  // Panel C (Bottom-Left): 18 Stamped Crate Items Grid.
  const iPanel = { x: 20, y: 412, w: 780, h: 288 };
  drawBoardFrame(ctx, iPanel.x, iPanel.y, iPanel.w, iPanel.h, '18 CRATE ITEMS', '#ff5a1f');

  ITEMS.forEach((item, idx) => {
    const col = idx % 6;
    const row = Math.floor(idx / 6);
    const iw = 118;
    const ih = 72;
    const ix = iPanel.x + 14 + col * (iw + 9);
    const iy = iPanel.y + 42 + row * (ih + 10);

    ctx.fillStyle = item.bg;
    ctx.fillRect(ix, iy, iw, ih);
    ctx.strokeStyle = item.color;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(ix, iy, iw, ih);

    // Top stamped code bar.
    ctx.fillStyle = item.color;
    ctx.fillRect(ix, iy, iw, 18);
    ctx.fillStyle = '#151920';
    ctx.font = '900 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.code, ix + iw * 0.5, iy + 9);

    ctx.fillStyle = '#f6f2e8';
    ctx.font = '900 14px system-ui, sans-serif';
    ctx.fillText(item.short, ix + iw * 0.5, iy + 39);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 9px system-ui, sans-serif';
    ctx.fillText(item.category.toUpperCase(), ix + iw * 0.5, iy + 58);
  });

  // Panel D (Bottom-Right): 8 Rival Drivers with Helmets & Traits.
  const dPanel = { x: 816, y: 412, w: 444, h: 288 };
  drawBoardFrame(ctx, dPanel.x, dPanel.y, dPanel.w, dPanel.h, '8 RIVAL DRIVERS & TRAITS', '#2bd97c');

  RIVAL_DRIVERS.forEach((drv, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const dx = dPanel.x + 12 + col * 214;
    const dy = dPanel.y + 42 + row * 60;

    ctx.fillStyle = '#1b2029';
    ctx.fillRect(dx, dy, 206, 52);
    ctx.strokeStyle = drv.bodyColor;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(dx, dy, 206, 52);

    // Painted driver helmet badge.
    ctx.fillStyle = drv.helmetColor;
    ctx.beginPath();
    ctx.arc(dx + 24, dy + 26, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f6f2e8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = drv.visorColor;
    ctx.beginPath();
    ctx.arc(dx + 29, dy + 26, 8, -0.8, 0.8);
    ctx.closePath();
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f6f2e8';
    ctx.font = '900 14px system-ui, sans-serif';
    ctx.fillText(`#${drv.number} ${drv.name}`, dx + 46, dy + 19);

    ctx.fillStyle = drv.bodyColor;
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.fillText(drv.trait, dx + 46, dy + 37);
  });

  return [{ id: 'play', x: width - 158, y: 12, w: 134, h: 42 }];
}

function drawBoardFrame(ctx, x, y, w, h, title, accent) {
  ctx.save();
  ctx.fillStyle = 'rgba(22,27,36,0.96)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);

  ctx.fillStyle = accent;
  ctx.fillRect(x, y, w, 30);
  ctx.fillStyle = '#151920';
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, x + 12, y + 15);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 4. FINISH LINE + BETWEEN-RACE TUNING DECISION (1 or 2)
// ---------------------------------------------------------------------------
export function drawFinishTuningOverlay(ctx, width, height, state) {
  const player = state.karts.find((k) => k.isPlayer) || state.karts[0];
  const pair = state.tuningPair;
  const race = state.race;
  const isWin = player.position === 1;

  // Semi-transparent dark gradient letting finish-line crossing & fireworks shine through!
  const shade = ctx.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, 'rgba(12,16,23,0.72)');
  shade.addColorStop(0.36, 'rgba(12,16,23,0.28)');
  shade.addColorStop(0.68, 'rgba(12,16,23,0.72)');
  shade.addColorStop(1, 'rgba(12,16,23,0.92)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);

  // Checkered banner across top.
  const sq = 22;
  for (let x = 0; x < width; x += sq) {
    ctx.fillStyle = Math.floor(x / sq) % 2 === 0 ? '#f6f2e8' : '#151920';
    ctx.fillRect(x, 0, sq, 18);
  }

  // Hero finish headline.
  const headline = isWin ? 'P1 — CROSSED FIRST' : `P${player.position} — RACE COMPLETE`;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#10141c';
  ctx.strokeText(headline, width * 0.5, 92);
  ctx.fillStyle = isWin ? '#f7b801' : '#00d2ff';
  ctx.fillText(headline, width * 0.5, 92);

  ctx.font = '900 24px system-ui, sans-serif';
  ctx.fillStyle = '#f6f2e8';
  ctx.fillText(
    `RACE ${race.round}/12 · ${state.track.circuit.name} · LAP 3/3 · +${isWin ? 25 : Math.max(2, 22 - player.position * 2)} PTS`,
    width * 0.5,
    146,
  );
  ctx.restore();

  // Between-Race Tuning Choice Cards (bottom half).
  const cardW = 500;
  const cardH = 196;
  const gap = 44;
  const startX = width * 0.5 - cardW - gap * 0.5;
  const cardY = height - 266;

  // Section header plate.
  ctx.fillStyle = '#151920';
  ctx.fillRect(width * 0.5 - 260, cardY - 46, 520, 36);
  ctx.strokeStyle = '#f7b801';
  ctx.lineWidth = 3;
  ctx.strokeRect(width * 0.5 - 260, cardY - 46, 520, 36);
  ctx.fillStyle = '#f7b801';
  ctx.font = '900 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NEXT RACE TUNING — PRESS 1 OR 2', width * 0.5, cardY - 28);

  const buttons = [];
  pair.forEach((opt, idx) => {
    const cx = startX + idx * (cardW + gap);
    const accent = idx === 0 ? '#ff5a1f' : '#00d2ff';

    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.52)';
    ctx.fillRect(cx + 6, cardY + 8, cardW, cardH);
    ctx.fillStyle = 'rgba(18,23,31,0.96)';
    ctx.fillRect(cx, cardY, cardW, cardH);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    ctx.strokeRect(cx, cardY, cardW, cardH);

    // Key number stamp.
    ctx.fillStyle = accent;
    ctx.fillRect(cx + 18, cardY + 18, 66, 66);
    ctx.fillStyle = '#151920';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(idx + 1), cx + 51, cardY + 52);

    // Option name.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f6f2e8';
    ctx.font = '900 36px system-ui, sans-serif';
    ctx.fillText(opt.name, cx + 104, cardY + 46);

    // Concrete trade-off numbers.
    const parts = opt.summary.split(' / ');
    ctx.fillStyle = '#2bd97c';
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillText(parts[0] || opt.summary, cx + 104, cardY + 102);

    if (parts[1]) {
      ctx.fillStyle = '#ff6b6b';
      ctx.font = '900 22px system-ui, sans-serif';
      ctx.fillText(parts[1], cx + 104, cardY + 138);
    }

    ctx.fillStyle = '#9aa3b2';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillText(`CLICK OR PRESS [${idx + 1}] FOR RACE ${Math.min(12, race.round + 1)}/12`, cx + 104, cardY + 172);
    ctx.restore();

    buttons.push({ id: `tune-${idx}`, x: cx, y: cardY, w: cardW, h: cardH });
  });

  // Footer strip.
  ctx.fillStyle = '#f7b801';
  ctx.fillRect(0, height - 38, width, 38);
  ctx.fillStyle = '#151920';
  ctx.font = '900 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('9 KARTS ON TRACK · SEASON STANDINGS & TUNING PERSIST ACROSS ALL 12 RACES', width * 0.5, height - 19);

  return buttons;
}
