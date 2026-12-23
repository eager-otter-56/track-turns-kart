// Procedural offscreen canvas textures for grained asphalt, concrete apron, and hazard chevrons.

export function createSurfaceTextures(ctx) {
  const asphalt = makeAsphaltPattern(ctx);
  const concrete = makeConcretePattern(ctx);
  const chevron = makeChevronPattern(ctx);
  return { asphalt, concrete, chevron };
}

function makeAsphaltPattern(ctx) {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#272c34';
  g.fillRect(0, 0, 96, 96);

  // Deterministic speckling so textures render identically across runs.
  let s = 1337;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 420; i++) {
    const x = Math.floor(rnd() * 96);
    const y = Math.floor(rnd() * 96);
    const v = rnd();
    g.fillStyle = v > 0.65 ? 'rgba(255,255,255,0.065)' : v > 0.3 ? 'rgba(0,0,0,0.16)' : 'rgba(180,190,205,0.045)';
    g.fillRect(x, y, rnd() > 0.75 ? 2 : 1, 1);
  }
  return ctx.createPattern(c, 'repeat');
}

function makeConcretePattern(ctx) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,0)';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(20,26,34,0.08)';
  g.lineWidth = 2;
  g.strokeRect(0, 0, 64, 64);
  g.strokeRect(64, 0, 64, 64);
  g.strokeRect(0, 64, 64, 64);
  g.strokeRect(64, 64, 64, 64);
  return ctx.createPattern(c, 'repeat');
}

function makeChevronPattern(ctx) {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#f7b801';
  g.fillRect(0, 0, 32, 32);
  g.fillStyle = '#1b1f26';
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(14, 0);
  g.lineTo(0, 14);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(32, 0);
  g.lineTo(32, 14);
  g.lineTo(14, 32);
  g.lineTo(0, 32);
  g.closePath();
  g.fill();
  return ctx.createPattern(c, 'repeat');
}
