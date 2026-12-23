// Browser entry point: DPR canvas scaling, URL shot/test hooks, input wiring, and fixed-timestep loop.

import { createGameEngine, VIEW_HEIGHT, VIEW_WIDTH } from './engine.js';
import { runSelfTest } from './selftest.js';

function boot() {
  const params = new URLSearchParams(window.location.search);
  const canvas = document.getElementById('game-canvas');
  if (!canvas) return;

  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;

  if (params.get('test') === '1') {
    const result = runSelfTest();
    console.log('SELFTEST_JSON:' + JSON.stringify(result));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = result.passed ? '#0f291c' : '#3a1014';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.fillStyle = '#f6f2e8';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillText(result.passed ? 'SELFTEST PASS' : 'SELFTEST FAIL', 60, 90);
    ctx.font = '700 22px monospace';
    result.checks.forEach((c, i) => {
      ctx.fillStyle = c.ok ? '#2bd97c' : '#ff5a1f';
      ctx.fillText(`${c.ok ? '[OK]' : '[FAIL]'} ${c.name}: ${c.detail}`, 60, 160 + i * 38);
    });
    return;
  }

  const shot = params.get('shot');
  const seed = params.get('seed') || '1';
  const engine = createGameEngine(canvas, { shot, seed });

  const toCanvasCoords = (ev) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * VIEW_WIDTH,
      y: ((ev.clientY - rect.top) / rect.height) * VIEW_HEIGHT,
    };
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    engine.handleKeyDown(e.code);
  });

  window.addEventListener('keyup', (e) => {
    engine.handleKeyUp(e.code);
  });

  canvas.addEventListener('click', (e) => {
    const pt = toCanvasCoords(e);
    engine.handleCanvasClick(pt.x, pt.y);
  });

  // Render immediately for instant first paint & deterministic screenshots.
  engine.renderFrame();

  if (shot) {
    // Freeze shot scenes deterministically so headless screenshots are crisp every time.
    return;
  }

  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    engine.updateSimulation(dt);
    engine.renderFrame();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

boot();
