// 18 original stamped dockyard crate items with comeback weighting and real gameplay effects.

export const ITEMS = [
  { id: 'crane-hook', code: 'CH-01', name: 'CRANE HOOK', short: 'HOOK', category: 'crane', color: '#f7b801', bg: '#26200d', desc: 'Grapple leader & yank forward', duration: 0.9, weightFront: 1, weightMid: 5, weightBack: 10 },
  { id: 'nitro-can', code: 'NC-02', name: 'NITRO CAN', short: 'NITRO', category: 'boost', color: '#ff5a1f', bg: '#2c150c', desc: '1.6s surge boost', duration: 1.6, weightFront: 4, weightMid: 8, weightBack: 5 },
  { id: 'twin-nitro', code: 'TN-03', name: 'TWIN NITRO', short: '2X NITRO', category: 'boost', color: '#ff7b00', bg: '#2b1908', desc: '2.8s high-output burn', duration: 2.8, weightFront: 0, weightMid: 4, weightBack: 9 },
  { id: 'weld-shield', code: 'WS-04', name: 'WELD SHIELD', short: 'SHIELD', category: 'shield', color: '#00d2ff', bg: '#0c242b', desc: 'Blocks one hit for 6s', duration: 6.0, weightFront: 9, weightMid: 6, weightBack: 2 },
  { id: 'rivet-mine', code: 'RM-05', name: 'RIVET MINE', short: 'MINE', category: 'hazard', color: '#ef4444', bg: '#2b1012', desc: 'Drop steel mine behind', duration: 18.0, weightFront: 10, weightMid: 5, weightBack: 1 },
  { id: 'oil-drum', code: 'OD-06', name: 'OIL DRUM', short: 'OIL', category: 'hazard', color: '#a3a3a3', bg: '#1e1f22', desc: 'Leaves slick puddle', duration: 16.0, weightFront: 9, weightMid: 5, weightBack: 1 },
  { id: 'bolt-slug', code: 'BS-07', name: 'BOLT SLUG', short: 'BOLT', category: 'projectile', color: '#38bdf8', bg: '#0b2230', desc: 'Fast straight steel bolt', duration: 4.0, weightFront: 5, weightMid: 8, weightBack: 4 },
  { id: 'homing-buoy', code: 'HB-08', name: 'HOMING BUOY', short: 'BUOY', category: 'projectile', color: '#ff3b30', bg: '#2d1110', desc: 'Tracks kart ahead', duration: 6.0, weightFront: 1, weightMid: 7, weightBack: 8 },
  { id: 'turntable-spin', code: 'TS-09', name: 'TURNTABLE SPIN', short: 'SPIN', category: 'crane', color: '#eab308', bg: '#2a2208', desc: 'Force nearest ring to rotate', duration: 1.8, weightFront: 5, weightMid: 7, weightBack: 6 },
  { id: 'ring-lock', code: 'RL-10', name: 'RING LOCK', short: 'LOCK', category: 'crane', color: '#2bd97c', bg: '#0f291c', desc: 'Freeze shortcut open 8s', duration: 8.0, weightFront: 6, weightMid: 6, weightBack: 4 },
  { id: 'magnet-tow', code: 'MT-11', name: 'MAGNET TOW', short: 'TOW', category: 'swap', color: '#a855f7', bg: '#21132f', desc: 'Draft-pull behind rival ahead', duration: 2.2, weightFront: 0, weightMid: 5, weightBack: 9 },
  { id: 'emp-horn', code: 'EH-12', name: 'FOGHORN EMP', short: 'EMP', category: 'hazard', color: '#22d3ee', bg: '#0c262b', desc: 'Shockwave spins nearby karts', duration: 0.7, weightFront: 4, weightMid: 6, weightBack: 5 },
  { id: 'kerb-grip', code: 'KG-13', name: 'TACKY TIRES', short: 'GRIP', category: 'boost', color: '#84cc16', bg: '#1e2b0d', desc: 'Zero off-track drag for 5s', duration: 5.0, weightFront: 4, weightMid: 7, weightBack: 6 },
  { id: 'gantry-drop', code: 'GD-14', name: 'BEAM DROP', short: 'BEAM', category: 'crane', color: '#f97316', bg: '#2d180a', desc: 'Drops barrier on leader line', duration: 12.0, weightFront: 0, weightMid: 3, weightBack: 9 },
  { id: 'triple-bolt', code: 'TB-15', name: 'TRIPLE BOLT', short: '3X BOLT', category: 'projectile', color: '#60a5fa', bg: '#111e33', desc: 'Fires 3-bolt fan volley', duration: 3.5, weightFront: 2, weightMid: 6, weightBack: 7 },
  { id: 'drift-coil', code: 'DC-16', name: 'DRIFT COIL', short: 'COIL', category: 'boost', color: '#ec4899', bg: '#2c1120', desc: '2x drift turbo charge 7s', duration: 7.0, weightFront: 5, weightMid: 7, weightBack: 5 },
  { id: 'flare-decoy', code: 'FD-17', name: 'FLARE DECOY', short: 'FLARE', category: 'shield', color: '#fb7185', bg: '#2b1318', desc: 'Blinds homing buoy & boosts', duration: 4.5, weightFront: 8, weightMid: 5, weightBack: 2 },
  { id: 'overdrive-lift', code: 'OL-18', name: 'CRANE LIFT', short: 'LIFT', category: 'crane', color: '#fde047', bg: '#2b2509', desc: 'Brief air-lift over hazards', duration: 3.4, weightFront: 0, weightMid: 2, weightBack: 11 },
];

export const ITEM_BY_ID = Object.fromEntries(ITEMS.map((item) => [item.id, item]));
