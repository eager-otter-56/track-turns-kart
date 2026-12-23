// Main game simulation engine: state machine, fixed-timestep loop, rotation scheduler, and shot presets.

import { CIRCUIT_BY_ID, SEASON_RACES, TUNING_PAIRS } from './data-circuits.js';
import { ALL_DRIVERS } from './data-drivers.js';
import { ITEM_BY_ID } from './data-items.js';
import { createRng } from './random.js';
import {
  buildTrack,
  queryTrackSurface,
  triggerSectionRotation,
  updateTrackSections,
} from './track-geometry.js';
import { createKart, resolveKartCollisions, stepKartPhysics } from './physics.js';
import { computeAiInput } from './ai-rivals.js';
import {
  activateHeldItem,
  checkCratePickups,
  spawnTrackCrates,
  updateWorldObjects,
} from './items.js';
import { createSurfaceTextures } from './textures.js';
import { renderRaceWorld } from './render-world.js';
import { renderRaceHud } from './render-hud.js';
import { drawCoverGrid, drawFinishTuningOverlay, drawSeasonBoard } from './render-screens.js';
import { createAudioEngine } from './audio.js';

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

export function createGameEngine(canvas, options = {}) {
  const ctx = canvas.getContext('2d');
  const textures = createSurfaceTextures(ctx);
  const audio = createAudioEngine();

  const state = {
    mode: 'title', // title | racing | board | finish | season_end
    raceIndex: 6, // Start hero showcase at Race 7/12 for consistent numbers story.
    race: SEASON_RACES[6],
    totalLaps: 3,
    track: null,
    karts: [],
    worldObjects: [],
    particles: [],
    camera: { x: 0, y: 0, zoom: 1.0 },
    time: 0,
    raceClock: 0,
    rotationTimer: 12,
    rotationIndex: 2,
    nextRotationSection: null,
    nextRotationCountdown: null,
    rotationBanner: null,
    shortcutCallout: '',
    highlightedSectionId: null,
    tuningMods: { topSpeed: 0, accel: 0, grip: 0, driftCharge: 0 },
    tuningPair: TUNING_PAIRS[0],
    seasonPoints: 0,
    interactiveButtons: [],
    shotMode: options.shot || null,
    seed: Number(options.seed || 1),
    rng: createRng(Number(options.seed || 1)),
    keys: new Set(),
  };

  function setupRace(raceIdx, startMode = 'racing') {
    state.raceIndex = Math.max(0, Math.min(SEASON_RACES.length - 1, raceIdx));
    state.race = SEASON_RACES[state.raceIndex];
    const circuit = CIRCUIT_BY_ID[state.race.circuitId];
    state.track = buildTrack(circuit);
    spawnTrackCrates(state.track);
    state.worldObjects = [];
    state.particles = [];
    state.raceClock = 0;
    state.rotationIndex = 2;
    state.rotationTimer = state.race.rotationInterval;
    state.nextRotationSection = state.track.sections[2] || state.track.sections[0];
    state.nextRotationCountdown = state.rotationTimer;
    state.rotationBanner = null;
    state.shortcutCallout = '';
    state.highlightedSectionId = state.nextRotationSection?.id || null;
    state.tuningPair = TUNING_PAIRS[state.raceIndex % TUNING_PAIRS.length];
    state.rng = createRng(state.seed + state.raceIndex * 97);

    // Build 9-kart starting grid (player starts P3 in Race 7 hero story, P9 in normal opener).
    const playerStartSlot = state.raceIndex === 6 ? 2 : 8;
    const rivals = ALL_DRIVERS.slice(1);
    const orderedDrivers = [];
    let rPtr = 0;
    for (let slot = 0; slot < 9; slot++) {
      if (slot === playerStartSlot) orderedDrivers.push(ALL_DRIVERS[0]);
      else orderedDrivers.push(rivals[rPtr++]);
    }

    state.karts = orderedDrivers.map((drv, slot) => {
      const row = Math.floor(slot / 2);
      const col = slot % 2 === 0 ? -1 : 1;
      const frac = (0.985 - row * 0.022 + 1) % 1;
      const pt = state.track.sampleAt(frac);
      const lateral = col * 24;
      const startPos = {
        x: pt.x + pt.nx * lateral,
        y: pt.y + pt.ny * lateral,
        angle: pt.angle,
        frac,
      };
      return createKart(drv, drv.id === 'player', slot, startPos, drv.id === 'player' ? state.tuningMods : null);
    });

    const pKart = state.karts.find((k) => k.isPlayer) || state.karts[0];
    state.camera.x = pKart.x;
    state.camera.y = pKart.y;
    state.camera.zoom = 1.05;
    state.mode = startMode;
  }

  function applyShotPreset(shotName) {
    setupRace(6, 'title'); // Consistent Race 7/12 story across all 4 shots!
    const track = state.track;
    const secC = track.sections[2]; // SECTION C

    if (shotName === 'grid') {
      state.mode = 'title';
      state.time = 1.2;
      return;
    }

    if (shotName === 'board') {
      state.mode = 'board';
      state.time = 1.2;
      return;
    }

    if (shotName === 'race') {
      state.mode = 'racing';
      state.time = 2.4;
      state.highlightedSectionId = secC.id;
      secC.rotating = true;
      secC.targetOpen = true;
      secC.isOpen = true;
      secC.currentAngle = secC.openAngle - 0.36; // Visibly swinging into open shortcut alignment!
      state.nextRotationSection = secC;
      state.nextRotationCountdown = 3;
      state.rotationBanner = {
        headline: 'SECTION C ROTATES IN 3s',
        subline: 'GHOST OUTLINE: NEW SHORTCUT LINE',
        accent: '#f7b801',
      };
      state.shortcutCallout = 'SHORTCUT OPEN +2.4s';

      // Position player at P2 approaching Section C with CRANE HOOK pickup!
      const player = state.karts.find((k) => k.isPlayer);
      const entryFrac = secC.tStart - 0.045;
      const pPos = track.sampleAt(entryFrac);
      player.x = pPos.x + pPos.nx * -8;
      player.y = pPos.y + pPos.ny * -8;
      player.angle = pPos.angle;
      player.speed = 340;
      player.vx = Math.cos(player.angle) * 340;
      player.vy = Math.sin(player.angle) * 340;
      player.drifting = true;
      player.driftCharge = 1.25;
      player.boostTimer = 0.7;
      player.lap = 2;
      player.lastFrac = entryFrac;
      player.progress = 1 + entryFrac;
      player.position = 2;
      player.heldItem = ITEM_BY_ID['crane-hook'];

      // Place P1 just ahead near the rotating turntable entrance and rivals closely behind.
      const rivals = state.karts.filter((k) => !k.isPlayer);
      const leaderPos = track.sampleAt(secC.tStart + 0.015);
      rivals[0].x = leaderPos.x;
      rivals[0].y = leaderPos.y;
      rivals[0].angle = Math.atan2(secC.cy - leaderPos.y, secC.cx - leaderPos.x);
      rivals[0].lap = 2;
      rivals[0].position = 1;
      rivals[0].boostTimer = 0.4;
      rivals[0].progress = 1 + secC.tStart + 0.015;

      for (let i = 1; i < rivals.length; i++) {
        const f = (entryFrac - 0.025 * i + 1) % 1;
        const rp = track.sampleAt(f);
        rivals[i].x = rp.x + rp.nx * (i % 2 === 0 ? 22 : -22);
        rivals[i].y = rp.y + rp.ny * (i % 2 === 0 ? 22 : -22);
        rivals[i].angle = rp.angle;
        rivals[i].lap = 2;
        rivals[i].position = i + 2;
        rivals[i].progress = 1 + f;
      }

      // Dramatic crane hook tether preview toward leader.
      state.worldObjects.push({
        type: 'hook',
        fromKartId: player.id,
        targetKartId: rivals[0].id,
        life: 1.0,
        maxLife: 1.0,
      });

      // Add lively drift spark particles.
      for (let i = 0; i < 20; i++) {
        state.particles.push({
          x: player.x - Math.cos(player.angle) * 20 + (i - 10) * 2.5,
          y: player.y - Math.sin(player.angle) * 20 + ((i * 7) % 14) - 7,
          vx: -60,
          vy: (i % 2 === 0 ? -1 : 1) * 25,
          size: 3 + (i % 4),
          color: i % 2 === 0 ? '#ff7b00' : '#fde047',
          life: 0.7,
          maxLife: 0.8,
        });
      }

      state.camera.x = (player.x + secC.cx) * 0.52;
      state.camera.y = (player.y + secC.cy) * 0.52 - 14;
      state.camera.zoom = 1.08;
      return;
    }

    if (shotName === 'finish') {
      state.mode = 'finish';
      state.time = 3.1;
      const player = state.karts.find((k) => k.isPlayer);
      const finishPt = track.sampleAt(0.02);
      player.x = finishPt.x + 28;
      player.y = finishPt.y;
      player.angle = finishPt.angle;
      player.lap = 3;
      player.position = 1;
      player.boostTimer = 1.2;
      player.finished = true;

      const rivals = state.karts.filter((k) => !k.isPlayer);
      rivals.forEach((rv, i) => {
        const f = (0.992 - i * 0.018 + 1) % 1;
        const rp = track.sampleAt(f);
        rv.x = rp.x + rp.nx * (i % 2 === 0 ? -24 : 24);
        rv.y = rp.y + rp.ny * (i % 2 === 0 ? -24 : 24);
        rv.angle = rp.angle;
        rv.lap = 3;
        rv.position = i + 2;
      });

      // Celebratory confetti burst behind the overlay!
      const colors = ['#f7b801', '#00d2ff', '#ff5a1f', '#2bd97c', '#f6f2e8'];
      for (let i = 0; i < 65; i++) {
        const ang = (i / 65) * Math.PI * 2;
        const rad = 40 + (i % 5) * 45;
        state.particles.push({
          x: player.x + Math.cos(ang) * rad,
          y: player.y + Math.sin(ang) * rad * 0.65,
          vx: 0,
          vy: 0,
          size: 4 + (i % 4) * 1.5,
          color: colors[i % colors.length],
          life: 1.0,
          maxLife: 1.0,
        });
      }

      state.tuningPair = TUNING_PAIRS[0]; // LONG GEARS vs SOFT TIRES
      state.camera.x = finishPt.x - 40;
      state.camera.y = finishPt.y;
      state.camera.zoom = 1.38;
    }
  }

  function applyTuningChoice(choiceIndex) {
    if (state.mode !== 'finish') return;
    const option = state.tuningPair[choiceIndex];
    if (!option) return;
    state.tuningMods.topSpeed += option.mods.topSpeed;
    state.tuningMods.accel += option.mods.accel;
    state.tuningMods.grip += option.mods.grip;
    state.tuningMods.driftCharge += option.mods.driftCharge;

    if (state.raceIndex + 1 >= SEASON_RACES.length) {
      setupRace(0, 'racing');
    } else {
      setupRace(state.raceIndex + 1, 'racing');
    }
    audio.playPickup();
  }

  function emitParticles(x, y, count, color, speed = 100) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.8);
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        size: 3 + Math.random() * 3,
        color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
      });
    }
  }

  function updateSimulation(dt) {
    state.time += dt;
    if (state.mode !== 'racing') return;

    state.raceClock += dt;

    // Periodic crane rotation of turntable sections.
    state.rotationTimer -= dt;
    state.nextRotationCountdown = state.rotationTimer;
    if (state.rotationTimer <= 0) {
      const secs = state.track.sections;
      const sec = secs[state.rotationIndex % secs.length];
      triggerSectionRotation(sec);
      state.highlightedSectionId = sec.id;
      state.shortcutCallout = sec.targetOpen ? `SHORTCUT OPEN +${sec.shortcutGain.toFixed(1)}s` : 'OUTER LINE ACTIVE';
      state.rotationBanner = {
        headline: `${sec.name} ${sec.targetOpen ? 'OPENING' : 'ROTATING'}`,
        subline: sec.targetOpen ? `SHORTCUT OPEN +${sec.shortcutGain.toFixed(1)}s` : 'DETOUR DECK LOCKING IN',
        accent: sec.targetOpen ? '#2bd97c' : '#ff5a1f',
      };
      audio.playCrane();
      state.rotationIndex += 1;
      state.rotationTimer = state.race.rotationInterval;
      state.nextRotationSection = secs[state.rotationIndex % secs.length];
    } else if (state.rotationBanner && state.rotationTimer < state.race.rotationInterval - 3.0) {
      state.rotationBanner = null;
      state.shortcutCallout = '';
    }

    updateTrackSections(state.track, dt);

    const events = {
      onBoost: (k) => {
        if (k.isPlayer) audio.playBoost();
        emitParticles(k.x, k.y, 6, '#00d2ff', 95);
      },
      onShortcut: (k) => {
        if (k.isPlayer) {
          audio.playBoost();
          emitParticles(k.x, k.y, 10, '#2bd97c', 110);
        }
      },
      onLap: (k) => {
        if (k.isPlayer) audio.playLap();
      },
      onFinish: (k) => {
        k.finishTime = state.raceClock;
        if (k.isPlayer) {
          const pts = k.position === 1 ? 25 : Math.max(2, 22 - k.position * 2);
          state.seasonPoints += pts;
          state.mode = 'finish';
          audio.playFinish();
          emitParticles(k.x, k.y, 48, '#f7b801', 210);
        }
      },
    };

    // Player & AI inputs.
    for (const kart of state.karts) {
      if (kart.isPlayer) {
        const throttle = state.keys.has('ArrowUp') || state.keys.has('KeyW') ? 1 : 0;
        const brake = state.keys.has('ArrowDown') || state.keys.has('KeyS') ? 1 : 0;
        const steer =
          (state.keys.has('ArrowRight') || state.keys.has('KeyD') ? 1 : 0) -
          (state.keys.has('ArrowLeft') || state.keys.has('KeyA') ? 1 : 0);
        const drift = state.keys.has('ShiftLeft') || state.keys.has('ShiftRight');
        stepKartPhysics(kart, { throttle, brake, steer, drift }, state.track, dt, state.totalLaps, events);
      } else {
        const ai = computeAiInput(kart, state.track, state.karts, state.race, state.rng);
        stepKartPhysics(kart, ai, state.track, dt, state.totalLaps, events);
        if (ai.useItem && kart.heldItem) {
          activateHeldItem(kart, state.karts, state.track, state.worldObjects);
        }
      }
    }

    resolveKartCollisions(state.karts);

    checkCratePickups(state.karts, state.track, dt, state.rng, (kart, item) => {
      if (kart.isPlayer) {
        audio.playPickup();
        emitParticles(kart.x, kart.y, 8, item.color, 90);
      }
    });

    updateWorldObjects(state.worldObjects, state.karts, dt, (kart) => {
      if (kart.isPlayer) audio.playHit();
      emitParticles(kart.x, kart.y, 12, '#ff5a1f', 125);
    });

    // Update live race positions (1..9).
    const ranked = [...state.karts].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
    ranked.forEach((k, idx) => {
      k.position = idx + 1;
    });

    // Update particles.
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    // Smooth camera tracking ahead of player.
    const player = state.karts.find((k) => k.isPlayer) || state.karts[0];
    const targetX = player.x + Math.cos(player.angle) * 65;
    const targetY = player.y + Math.sin(player.angle) * 65;
    state.camera.x += (targetX - state.camera.x) * Math.min(1, dt * 6);
    state.camera.y += (targetY - state.camera.y) * Math.min(1, dt * 6);
    const desiredZoom = player.boostTimer > 0 ? 0.96 : 1.05;
    state.camera.zoom += (desiredZoom - state.camera.zoom) * Math.min(1, dt * 4);
  }

  function renderFrame() {
    ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    if (state.mode === 'title') {
      state.interactiveButtons = drawCoverGrid(ctx, VIEW_WIDTH, VIEW_HEIGHT, state, state.time, !state.shotMode);
      return;
    }

    if (state.mode === 'board') {
      state.interactiveButtons = drawSeasonBoard(ctx, VIEW_WIDTH, VIEW_HEIGHT, state);
      return;
    }

    // Live racing & finish backdrop.
    renderRaceWorld(ctx, VIEW_WIDTH, VIEW_HEIGHT, state, textures, state.time);
    if (state.mode === 'racing') {
      renderRaceHud(ctx, VIEW_WIDTH, VIEW_HEIGHT, state);
      state.interactiveButtons = [];
    } else if (state.mode === 'finish') {
      state.interactiveButtons = drawFinishTuningOverlay(ctx, VIEW_WIDTH, VIEW_HEIGHT, state);
    }
  }

  function handleKeyDown(code) {
    audio.unlock();
    state.keys.add(code);

    if (code === 'Space') {
      if (state.mode === 'racing') {
        const player = state.karts.find((k) => k.isPlayer);
        if (player?.heldItem) {
          activateHeldItem(player, state.karts, state.track, state.worldObjects, (type, payload) => {
            if (type === 'section-rotate' || type === 'section-lock') {
              audio.playCrane();
              state.highlightedSectionId = payload.id;
            }
          });
        }
      } else if (state.mode === 'title' || state.mode === 'board') {
        setupRace(state.raceIndex, 'racing');
      }
    } else if (code === 'Enter') {
      if (state.mode === 'title' || state.mode === 'board') {
        setupRace(state.raceIndex, 'racing');
      }
    } else if (code === 'KeyB') {
      if (state.mode === 'title' || state.mode === 'racing') {
        state.mode = 'board';
      } else if (state.mode === 'board') {
        state.mode = 'racing';
      }
    } else if (code === 'KeyR') {
      setupRace(state.raceIndex, 'racing');
    } else if (code === 'Digit1' && state.mode === 'finish') {
      applyTuningChoice(0);
    } else if (code === 'Digit2' && state.mode === 'finish') {
      applyTuningChoice(1);
    }
  }

  function handleKeyUp(code) {
    state.keys.delete(code);
  }

  function handleCanvasClick(canvasX, canvasY) {
    audio.unlock();
    for (const btn of state.interactiveButtons) {
      if (canvasX >= btn.x && canvasX <= btn.x + btn.w && canvasY >= btn.y && canvasY <= btn.y + btn.h) {
        if (btn.id === 'play') setupRace(state.raceIndex, 'racing');
        else if (btn.id === 'board') state.mode = 'board';
        else if (btn.id === 'tune-0') applyTuningChoice(0);
        else if (btn.id === 'tune-1') applyTuningChoice(1);
        return;
      }
    }
  }

  // Initialize deterministic scene.
  if (state.shotMode) {
    applyShotPreset(state.shotMode);
  } else {
    setupRace(6, 'title');
  }

  return {
    state,
    updateSimulation,
    renderFrame,
    handleKeyDown,
    handleKeyUp,
    handleCanvasClick,
    setupRace,
    queryTrackSurface,
  };
}
