// Work-specific dockyard pit-board HUD: timing tower, stamped crate-label item card, turntable alerts, and radar minimap.

export function renderRaceHud(ctx, width, height, state) {
  const player = state.karts.find((k) => k.isPlayer) || state.karts[0];
  const { track, race, totalLaps } = state;

  // 1. Top-left Pit-Board Timing Tower.
  drawPitBoardTower(ctx, 22, 18, player, state.karts, race, totalLaps);

  // 2. Top-right Stamped Crate-Label Item Card.
  drawCrateItemCard(ctx, width - 252, 18, 230, 118, player.heldItem);

  // 3. Center-top Rotation Countdown & Shortcut Status Banners.
  if (state.rotationBanner) {
    drawIndustrialBanner(
      ctx,
      width * 0.5,
      20,
      state.rotationBanner.headline,
      state.rotationBanner.subline,
      state.rotationBanner.accent || '#f7b801',
    );
  } else if (state.nextRotationCountdown !== null && state.nextRotationSection) {
    const secs = Math.max(0, Math.ceil(state.nextRotationCountdown));
    const urgent = secs <= 4;
    drawIndustrialBanner(
      ctx,
      width * 0.5,
      20,
      `${state.nextRotationSection.name} ROTATES IN ${secs}s`,
      `SHORTCUT ${state.nextRotationSection.isOpen ? 'OPEN' : 'CLOSES'} +${state.nextRotationSection.shortcutGain.toFixed(1)}s`,
      urgent ? '#ff5a1f' : '#f7b801',
    );
  }

  // Secondary shortcut alert pill-free plate.
  if (state.shortcutCallout || (player.shortcutBonusTimer > 0 && player.shortcutBonusText)) {
    const text = state.shortcutCallout || player.shortcutBonusText;
    drawShortcutPlate(ctx, width * 0.5, 112, text);
  }

  // 4. Bottom-left Circuit Radar Minimap with rotating section markers.
  drawMinimap(ctx, 22, height - 178, 220, 156, track, state.karts);

  // 5. Bottom-right Speedometer, Drift Boost Gauge & Key Hints.
  drawGaugePanel(ctx, width - 270, height - 134, 248, 112, player);
}

function drawRivetedPanel(ctx, x, y, w, h, borderColor = '#f7b801') {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(x + 5, y + 6, w, h);

  ctx.fillStyle = 'rgba(18,22,29,0.94)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);

  // Corner steel rivets.
  ctx.fillStyle = '#9aa3b2';
  const r = 3;
  [
    [x + 8, y + 8],
    [x + w - 8, y + 8],
    [x + 8, y + h - 8],
    [x + w - 8, y + h - 8],
  ].forEach(([rx, ry]) => {
    ctx.beginPath();
    ctx.arc(rx, ry, r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawPitBoardTower(ctx, x, y, player, karts, race, totalLaps) {
  const w = 236;
  const h = 198;
  drawRivetedPanel(ctx, x, y, w, h, '#f7b801');

  // Header strip.
  ctx.fillStyle = '#f7b801';
  ctx.fillRect(x + 3, y + 3, w - 6, 32);
  ctx.fillStyle = '#151920';
  ctx.font = '900 18px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`RACE ${race.round}/12`, x + 14, y + 19);
  ctx.textAlign = 'right';
  ctx.fillText(`LAP ${Math.min(player.lap, totalLaps)}/${totalLaps}`, x + w - 14, y + 19);

  // Giant position readout.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#00d2ff';
  ctx.font = '900 58px system-ui, sans-serif';
  ctx.fillText(`P${player.position}`, x + 14, y + 72);
  ctx.fillStyle = '#b6becb';
  ctx.font = '800 28px system-ui, sans-serif';
  ctx.fillText(`/ ${karts.length}`, x + 104, y + 80);

  // Compact top-4 tower rows.
  const ordered = [...karts].sort((a, b) => a.position - b.position).slice(0, 4);
  ordered.forEach((k, idx) => {
    const ry = y + 112 + idx * 20;
    if (k.isPlayer) {
      ctx.fillStyle = 'rgba(0,210,255,0.22)';
      ctx.fillRect(x + 8, ry - 8, w - 16, 17);
    }
    ctx.fillStyle = k.driver.bodyColor;
    ctx.fillRect(x + 12, ry - 6, 8, 12);
    ctx.fillStyle = '#f6f2e8';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${k.position}. ${k.driver.shortName}`, x + 26, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = k.isPlayer ? '#fde047' : '#9aa3b2';
    ctx.fillText(`#${k.driver.number}`, x + w - 14, ry);
  });
}

function drawCrateItemCard(ctx, x, y, w, h, heldItem) {
  const border = heldItem ? heldItem.color : '#525d6d';
  drawRivetedPanel(ctx, x, y, w, h, border);

  // Top label bar.
  ctx.fillStyle = heldItem ? heldItem.color : '#2b323e';
  ctx.fillRect(x + 3, y + 3, w - 6, 26);
  ctx.fillStyle = heldItem ? '#151920' : '#9aa3b2';
  ctx.font = '900 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(heldItem ? `CRATE [${heldItem.code}]` : 'CRATE SLOT', x + 12, y + 16);
  ctx.textAlign = 'right';
  ctx.fillText('[SPACE]', x + w - 12, y + 16);

  if (heldItem) {
    ctx.fillStyle = '#f6f2e8';
    ctx.font = '900 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(heldItem.name, x + w * 0.5, y + 62);
    ctx.fillStyle = heldItem.color;
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(heldItem.desc.toUpperCase(), x + w * 0.5, y + 92);
  } else {
    ctx.fillStyle = '#6f798a';
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIT CRATE', x + w * 0.5, y + 70);
  }
}

function drawIndustrialBanner(ctx, centerX, y, headline, subline, accent) {
  const w = 520;
  const h = 80;
  const x = centerX - w * 0.5;
  drawRivetedPanel(ctx, x, y, w, h, accent);

  // Caution diagonal left/right caps.
  ctx.fillStyle = accent;
  ctx.fillRect(x + 3, y + 3, 14, h - 6);
  ctx.fillRect(x + w - 17, y + 3, 14, h - 6);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f6f2e8';
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillText(headline, centerX, y + 30);

  ctx.fillStyle = accent;
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText(subline, centerX, y + 58);
}

function drawShortcutPlate(ctx, centerX, y, text) {
  const w = 340;
  const h = 44;
  const x = centerX - w * 0.5;
  ctx.save();
  ctx.fillStyle = '#14532d';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#2bd97c';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#f6f2e8';
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, centerX, y + h * 0.5 + 1);
  ctx.restore();
}

function drawMinimap(ctx, x, y, w, h, track, karts) {
  drawRivetedPanel(ctx, x, y, w, h, '#525d6d');

  const b = track.bounds;
  const pad = 22;
  const spanX = Math.max(1, b.maxX - b.minX);
  const spanY = Math.max(1, b.maxY - b.minY);
  const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY);
  const ox = x + w * 0.5 - ((b.minX + b.maxX) * 0.5) * scale;
  const oy = y + h * 0.5 - ((b.minY + b.maxY) * 0.5) * scale;

  ctx.save();
  ctx.beginPath();
  track.samples.forEach((p, idx) => {
    const mx = ox + p.x * scale;
    const my = oy + p.y * scale;
    if (idx === 0) ctx.moveTo(mx, my);
    else ctx.lineTo(mx, my);
  });
  ctx.closePath();
  ctx.strokeStyle = '#6f798a';
  ctx.lineWidth = 7;
  ctx.stroke();

  // Draw rotating section markers.
  for (const s of track.sections) {
    const sx = ox + s.cx * scale;
    const sy = oy + s.cy * scale;
    ctx.fillStyle = s.rotating ? '#f7b801' : s.isOpen ? '#2bd97c' : '#ff5a1f';
    ctx.beginPath();
    ctx.arc(sx, sy, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#151920';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Draw karts on minimap.
  for (const k of karts) {
    const kx = ox + k.x * scale;
    const ky = oy + k.y * scale;
    ctx.fillStyle = k.driver.bodyColor;
    ctx.beginPath();
    ctx.arc(kx, ky, k.isPlayer ? 5.5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    if (k.isPlayer) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.restore();

  ctx.fillStyle = '#f6f2e8';
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(track.circuit.name, x + 12, y + 14);
}

function drawGaugePanel(ctx, x, y, w, h, player) {
  drawRivetedPanel(ctx, x, y, w, h, player.boostTimer > 0 ? '#00d2ff' : '#f7b801');

  const kmh = Math.round(player.speed * 0.36);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = player.boostTimer > 0 ? '#00d2ff' : '#f6f2e8';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText(String(kmh), x + 16, y + 40);
  ctx.fillStyle = '#9aa3b2';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('KM/H', x + 106, y + 46);

  // Drift turbo charge bar.
  ctx.fillStyle = '#252c38';
  ctx.fillRect(x + 16, y + 70, w - 32, 14);
  const chargeRatio = Math.min(1, player.driftCharge / 1.5);
  ctx.fillStyle = player.driftCharge >= 1.5 ? '#00d2ff' : player.driftCharge >= 0.9 ? '#ff7b00' : '#f7b801';
  ctx.fillRect(x + 16, y + 70, (w - 32) * chargeRatio, 14);
  ctx.strokeStyle = '#151920';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 16, y + 70, w - 32, 14);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD DRIVE · SHIFT DRIFT · SPACE ITEM', x + w * 0.5, y + 99);
}
