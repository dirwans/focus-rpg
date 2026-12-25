/* KUTHA ARCTRON — denah: panggonan, NPC, lampu, alangan. Mung data & itungan, butuh world-nav.js.
 * X = kiwa -> tengen, Z = ngarep (0, cedhak kamera) -> mburi (tembok lor). 680 satuan = Warrior 220 cm.
 * open = isi app sing dibukak: { npc: subView NpcModal } | { screen: layar App } | { modal: jendhela liyane }. */
(function (root) {
  const X0 = 0, X1 = 13000, Z0 = 0, Z1 = 5000, BODY = 105, O = [1, 0.42, 0.1], C = [0.1, 0.8, 0.95], R = [1, 0.16, 0.1], W = [1, 0.78, 0.5], M = [0.85, 0.35, 1], G = [0.25, 1, 0.5];
  const HALL = 5000, SPAWN = { x: 6500, z: 1250 }, TOWER = typeof location !== 'undefined' && location.search.includes('spire') ? 'spire' : 'dock', CORE = { x: 6500, z: 2700, r: TOWER === 'dock' ? 285 : 430 }; // TOWER: 'dock' = menara dermaga, 'spire' = menara kaca lawas (jajal: ?spire)

  // gedhong neng tembok lor: w = separo amba, h = dhuwur
  const halls = [
    { id: 'mine', name: 'T-Mine Lift', tag: 'T-MINE', x: 900, w: 640, h: 1500, hue: 1, glow: C, kind: 'lift', open: { screen: 'mine' }, info: 'Descend to the Trinity Mine' },
    { id: 'gears', name: 'Gear Lockers', tag: 'GEARS', x: 2700, w: 780, h: 1650, hue: 0, glow: O, open: { screen: 'inventory' }, info: 'Equip and remove gear' },
    { id: 'char', name: 'Frame Bay', tag: 'CHAR', x: 3980, w: 420, h: 1300, hue: 0, glow: O, open: { screen: 'unit' }, info: 'Your stats and job' },
    { id: 'base', name: 'Command Center', tag: 'BASE', x: 6500, w: 980, h: 2500, hue: 0, glow: O, open: { screen: 'main' }, info: 'Focus timer and missions' },
    { id: 'asc', name: 'Ascension Altar', tag: 'ASCENSION', x: 8750, w: 720, h: 1900, hue: 4, glow: M, open: { screen: 'ascension' }, info: 'Ascend your frame' },
    { id: 'arena', name: 'Arena', tag: 'BATTLE', x: 10300, w: 780, h: 1600, hue: 2, glow: R, open: { screen: 'battle' }, info: 'Fight other players' },
    { id: 'gate', name: 'War Gate', tag: 'DEPLOY', x: 12100, w: 700, h: 1750, hue: 2, glow: R, kind: 'gate', open: { modal: 'map' }, info: 'Leave for fields and dungeons' },
  ].map((h) => ({ ...h, type: 'hall', z: HALL, px: h.x, pz: HALL - 230 }));
  const stall = (id, npc, name, x, z, hue, glow, icon, wear, info) => ({ id, type: 'stall', name, tag: name.toUpperCase(), x, z, hue, glow, icon, wear, open: { npc }, info, px: x - 290, pz: z - 400 });
  const stalls = [
    stall('potion', 'potion_merchant', 'Potion Merchant', 1100, 2950, 5, G, 'potion', ['technician', 'tc32'], 'HP and FP potions'),
    stall('weapon', 'arsenal_keeper', 'Weapon Master', 2550, 2950, 0, O, 'sword', ['warrior', 'lv42', 'axe42'], 'Weapons'),
    stall('armor', 'armory_keeper', 'Armor Master', 4000, 2950, 1, C, 'shield', ['warrior', 'lv42'], 'Armor and shields'),
    stall('mining', 'mining_supplier', 'Mining Supplier', 1100, 1000, 3, W, 'pick', ['technician', 'lv1'], 'Mining tools and batteries'),
    stall('enchant', 'forge_master', 'Enchantment Master', 2550, 1000, 0, O, 'spark', ['technician', 'lv55'], 'Upgrade your gear'),
    stall('craft', 'master_artisan', 'Craft Master', 4000, 1000, 2, R, 'hammer', ['warrior', 'lv32', 'axe32'], 'Craft items'),
    stall('ware', 'vault_keeper', 'Warehouse Keeper', 9000, 2950, 1, C, 'box', ['warrior', 'lv1'], 'Item storage'),
    stall('auction', 'trade_broker', 'Auction Manager', 10450, 2950, 3, W, 'coin', ['ranger', 'rg32'], 'Player market'),
    stall('premium', 'premium_shop_mgr', 'Premium Shop', 11900, 2950, 4, M, 'gem', ['ranger', 'lv42'], 'Premium items'),
    stall('guild', 'guild_steward', 'Guild Manager', 9000, 1000, 0, O, 'castle', ['warrior', 'lv55', 'axe55'], 'Create or join a guild'),
    stall('quest', 'grand_warden', 'Quest Manager', 10450, 1000, 4, M, 'scroll', ['ranger', 'lv32'], 'Under construction'),
    stall('eminence', 'eminence_qm', 'Eminence QM', 11900, 1000, 3, W, 'medal', ['ranger', 'lv55'], 'Under construction'),
  ];
  const post = (id, name, tag, x, z, hue, glow, icon, open, info) => ({ id, type: 'post', name, tag, x, z, hue, glow, icon, open, info, px: x, pz: z - 330 });
  const posts = [
    post('mail', 'Mail Terminal', 'MAILBOX', 5250, 1450, 1, C, 'mail', { modal: 'mail' }, 'Mail and rewards'),
    post('ranks', 'Rankings Board', 'RANKS', 7750, 1450, 3, W, 'medal', { screen: 'ranks' }, 'Player rankings'),
    post('event', 'Event Board', 'EVENT', 5250, 3900, 2, R, 'spark', { modal: 'event' }, 'Current events'),
    post('library', 'City Archive', 'LIBRARY', 7750, 3900, 1, C, 'scroll', { modal: 'library' }, 'Items, monsters and lore'),
  ];
  const PLACES = [...halls, ...stalls, ...posts];

  /* ---------- barang neng dalan ---------- */
  const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const OBJ = [], solid = [[CORE.x, CORE.z, CORE.r]], rects = [], LIGHTS = TOWER === 'dock' ? [[CORE.x, CORE.z, 1500, W, 0.55], [CORE.x, CORE.z - 260, 620, O, 0.7]] : [[CORE.x, CORE.z, 1700, C, 0.85], [CORE.x, CORE.z, 700, C, 1.1]], VENTS = [];
  const put = (k, x, z, o = {}) => { OBJ.push({ k, x, z, ...o }); return OBJ[OBJ.length - 1]; }, light = (x, z, r, c, a) => LIGHTS.push([x, z, r, c, a]);
  halls.forEach((h, i) => { put('hall', h.x, h.z, { i, place: h }); light(h.x, h.z - 130, 760, h.glow, 0.95); light(h.x, h.z - 60, 330, h.glow, 1.2); });
  stalls.forEach((s) => { put('stall', s.x, s.z, { hue: s.hue, place: s }); rects.push([s.x, s.z + 60, 330, 165]); solid.push([s.x, s.z - 215, 62]); light(s.x, s.z - 240, 620, s.glow, 0.8); light(s.x, s.z - 160, 300, W, 0.75); });
  posts.forEach((p) => { put('post', p.x, p.z, { hue: p.hue, place: p }); solid.push([p.x, p.z, 105]); light(p.x, p.z - 120, 480, p.glow, 0.85); });
  put('core', CORE.x, CORE.z);
  for (const [x, z] of [[300, 3750], [1850, 3750], [3300, 3750], [9750, 3750], [11200, 3750], [12700, 3750], [1850, 2050], [3300, 2050], [300, 2050], [9750, 2050], [11200, 2050], [12700, 2050], [5000, 2350], [8000, 2350], [4760, 480], [8240, 480], [3300, 350], [9750, 350], [1850, 350], [11200, 350]]) { put('lamp', x, z); solid.push([x, z, 48]); light(x, z, 820, W, 0.62); }
  const r = seeded(77), rr = (a, b) => a + r() * (b - a);
  for (const [x, z, n] of [[500, 3050, 3], [1850, 3080, 2], [3300, 3080, 2], [4720, 3080, 3], [8330, 3080, 2], [9750, 3080, 2], [11200, 3080, 3], [12600, 3000, 2], [420, 1080, 2], [1850, 1130, 3], [3300, 1130, 2], [8330, 1130, 3], [9750, 1130, 2], [11200, 1130, 2], [12640, 1080, 3], [1830, 4780, 2], [3630, 4800, 2], [9420, 4800, 2], [11210, 4780, 2]]) { put('crates', x, z, { n, i: r() * 3 | 0, flip: r() < 0.5 }); rects.push([x, z, 125, 85]); }
  for (let x = 250; x < X1; x += 500) put('rail', x, -70); // pager ngarep, cendhek
  for (let z = 330; z < Z1; z += 660) { put('wall', X0 - 210, z, { side: 1 }); put('wall', X1 + 210, z, { side: -1 }); }
  for (const x of [1800, 3600, 5360, 7640, 9400, 11200]) { put('gap', x, HALL + 260, { i: r() * 3 | 0 }); }
  for (const [x, z] of [[1700, 4300], [5350, 3300], [7700, 3300], [11300, 4300], [3250, 1650], [9800, 1650], [600, 1700], [12500, 1700]]) { put('vent', x, z); VENTS.push([x, z]); }
  const MASTS = [[5560, 4330], [7440, 4330], [5450, 1890], [7550, 1890]]; for (const [x, z] of MASTS) { put('mast', x, z); solid.push([x, z, 95]); } // menara sorot: 2 ing ngarep HQ, 2 ing alun-alun (city-life.js)

  // reklame ngambang & gapura cilik mlebu alun-alun
  for (const x of [4850, 8150]) { put('arch', x, 2650); solid.push([x, 2650 - 520, 75], [x, 2650 + 520, 75]); }
  for (const x of [4650, 5150, 5650, 7350, 7850]) put('rail', x, HALL - 20); // pager pinggir dermaga, mburine mbukak menyang cakrawala

  /* ---------- Skydock (city-kit.js): off = barang lawas sing disingkirake, set = tatanan sing gantine ---------- */
  const armor = stalls.find((s) => s.id === 'armor'), char = halls.find((h) => h.id === 'char'), mail = posts.find((p) => p.id === 'mail'), ranks = posts.find((p) => p.id === 'ranks'), ware = stalls.find((s) => s.id === 'ware'), base = halls.find((h) => h.id === 'base'), RUST = [0.95, 0.84, 0.8], at = (q, x, z) => Math.abs(q.x - x) < 30 && Math.abs(q.z - z) < 30;
  mail.up = ranks.up = 960; rects.push([3830, 3540, 520, 300], [4570, 3460, 215, 405], [9170, 3540, 520, 300], [8430, 3460, 215, 405]);
  // baris mburi: gedhong dhuwur diganti dermaga cendhek (low = ukuran anyar sawise barang tekstur kundhuh), ben langite katon
  for (const h of halls) h.low = h === base ? { w: 620, h: 1300, up: 1230, dx: -650 } : h === char ? { w: 420, h: 1300, up: 830 } : { w: 500, h: 900, up: h.id === 'asc' ? 1060 : 800, door: 590, dx: h.id === 'asc' ? 90 : 0 };
  const STEEL = [0.86, 0.84, 0.92], ROW = (q) => ({ key: HALL + 40, near: 0.45, tint: STEEL, w: 560, z: HALL, ...q }), PADX = 4921;
  // sakjabane tembok kiwa-tengen: dermaga diterusake lan lapangan kontainer, ben pinggir kutha ora kothong nalika zoom paling amba
  const OUT = []; for (const s of [-1, 1]) { const X = (d) => (s < 0 ? -d : X1 + d), tint = s < 0 ? RUST : [1.05, 1.06, 1.12];
    for (let i = 0; i < 8; i++) { OUT.push(ROW({ set: 'fill', glow: 'fillGlow', x: X((s < 0 ? 1900 : 2000) + i * 800) })); if (i % 2 === 0) OUT.push(ROW({ set: i % 4 ? 'stackS' : 'stack', x: X(2200 + i * 800), sx: i % 4 ? s : -s, key: HALL + 38, tint })); }
    for (const [d, z, k, f] of [[1050, 4300, 0, 1], [2100, 4350, 1, -1], [3250, 4250, 0, -1], [4500, 4350, 1, 1], [1000, 3250, 1, -1], [2050, 3150, 0, 1], [3200, 3250, 1, 1], [950, 2150, 0, -1], [2000, 2050, 1, 1], [950, 1050, 1, -1]]) OUT.push(ROW({ set: k ? 'stackS' : 'stack', x: X(d), z, y: -730, sx: f, key: z, near: 0.3, tint })); }
  const DOCK = [
    { off: (q) => q.place === armor || q.place === ware || q.place?.type === 'hall' || q.z === HALL + 260 || q.place === mail || q.place === ranks || at(q, 4720, 3080) || at(q, 3300, 3080) || at(q, 8330, 3080) || at(q, 9750, 3080) || (TOWER === 'dock' && at(q, CORE.x, CORE.z)) },
    ...(TOWER === 'dock' ? [{ set: 'tower', glow: 'towerGlow', x: CORE.x, z: CORE.z, hue: 3, w: 300, hide: 1, tower: 1, tint: [0.74, 0.72, 0.76] }] : []),
    { set: 'stall', glow: 'stallGlow', x: armor.x, z: armor.z, hue: armor.hue, place: armor, w: 420, hide: 1, tint: RUST },
    { set: 'deck', x: 3830, z: 3540, w: 540, hide: 1, tint: [0.86, 0.84, 0.9] }, { set: 'stair', x: 4570, z: 3460, w: 240, hide: 1, tint: [0.86, 0.84, 0.9] },
    { set: 'stall', glow: 'stallGlow', x: ware.x, z: ware.z, hue: ware.hue, place: ware, w: 420, hide: 1, sx: -1, tint: [1.12, 1.16, 1.22] },
    { set: 'deck', x: 9170, z: 3540, w: 540, hide: 1, sx: -1, tint: [1.0, 1.02, 1.08] }, { set: 'stair', x: 8430, z: 3460, w: 240, hide: 1, sx: -1, tint: STEEL },
    ...halls.map((h) => ROW({ set: h === base ? 'hq' : h === char ? 'dock' : 'bay', glow: h === base ? 'hqGlow' : h === char ? 'dockGlow' : 'bayGlow', x: h.x, hue: h.hue, place: h })),
    ...[[-1100, 800], [-300, 800], [250, 300], [1800, 800], [3380, 360], [9525, 550], [11200, 800], [12800, 400], [13400, 800], [14200, 800]].map(([x, w]) => ROW({ set: 'fill', glow: 'fillGlow', x, sx: w / 800 })),
    ...[[2480, 1], [3180, -1, 'stackS'], [900, 1, 'stackS'], [-300, 1], [10520, -1], [9820, 1, 'stackS'], [12100, -1, 'stackS'], [13300, -1]].map(([x, sx, set = 'stack']) => ROW({ set, x, sx, key: HALL + 38, tint: x > 6500 ? [1.05, 1.06, 1.12] : RUST })),
    ROW({ set: 'pad', glow: 'padGlow', x: PADX, z: HALL + 480, key: HALL + 36, hue: 3 }), ROW({ set: 'pad', glow: 'padGlow', x: 7690, z: HALL + 480, key: HALL + 36, hue: 3 }),
    ROW({ set: 'ship', x: 7690, z: HALL + 480, y: 188, ry: -0.35, key: HALL + 36, near: 0.55, tint: [1.5, 1.35, 1.3] }),
    ...OUT,
    { set: 'term', x: ranks.x, z: ranks.z, hue: ranks.hue, place: ranks, w: 180, hide: 1, sx: -1 },
    { set: 'cargo', x: 9750, z: 3080, w: 200, tint: [0.78, 0.86, 1] },
    { set: 'term', x: mail.x, z: mail.z, hue: mail.hue, place: mail, w: 180, hide: 1 },
    { set: 'cargo', x: 3300, z: 3080, w: 200, tint: [0.78, 0.86, 1] },
  ];

  const edge = (x, z) => Math.min(x - X0, X1 - x, z - Z0, Z1 - z);
  const nav = root.ArcadeNav.make({ X0, X1, Z0, Z1, BODY, solid, rects, field: edge });
  /** Panggonan sing cukup cedhak kanggo dibukak. */
  const near = (x, z) => { let b = null, d = 400; for (const p of PLACES) { const q = Math.hypot((x - p.px) * (p.type === 'hall' ? 0.7 : 0.9), z - p.pz); if (q < d) { d = q; b = p; } } return b; };
  /* Warga: mlaku saka panggonan siji menyang liyane. */
  const CROWD = [['warrior', 'lv32', 'sword32'], ['ranger', 'rg32', 'gun42'], ['technician', 'tc32', 'none'], ['warrior', 'lv1', 'none']];
  root.ArcadeCityMap = { X0, X1, Z0, Z1, BODY, HALL, SPAWN, CORE, PADX, TOWER, DOCK, PLACES, OBJ, LIGHTS, VENTS, MASTS, CROWD, solid, rects, seeded, near, ...nav };
})(typeof window !== 'undefined' ? window : globalThis);
