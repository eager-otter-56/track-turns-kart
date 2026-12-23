// Deterministic Mulberry32 PRNG for reproducible races, crates, and shot scenes.

export function createRng(seed = 1) {
  let state = (seed >>> 0) || 1;
  return {
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    range(min, max) {
      return min + (max - min) * this.next();
    },
    int(min, max) {
      return Math.floor(min + (max - min + 1) * this.next());
    },
    pick(list) {
      return list[Math.floor(this.next() * list.length) % list.length];
    },
  };
}
