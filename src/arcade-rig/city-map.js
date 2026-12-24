/* KUTHA ARCTRON — denah: panggonan, NPC, lampu, alangan. Mung data & itungan, butuh world-nav.js.
 * X = kiwa -> tengen, Z = ngarep (0, cedhak kamera) -> mburi (tembok lor). 680 satuan = Warrior 220 cm.
 * open = isi app sing dibukak: { npc: subView NpcModal } | { screen: layar App } | { modal: jendhela liyane }. */
(function (root) {
  const X0 = 0, X1 = 13000, Z0 = 0, Z1 = 5000, BODY = 105, O = [1, 0.42, 0.1], C = [0.1, 0.8, 0.95], R = [1, 0.16, 0.1], W = [1, 0.78, 0.5], M = [0.85, 0.35, 1], G = [0.25, 1, 0.5];
  const HALL = 5000, SPAWN = { x: 6500, z: 1250 }, CORE = { x: 6500, z: 2700, r: 430 };

  // gedhong neng tembok lor: w = separo amba, h = dhuwur
  const halls = [
    { id: 'mine', name: 'T-Mine Lift', tag: 'T-MINE', x: 900, w: 640, h: 1500, hue: 1, glow: C, kind: 'lift', open: { screen: 'mine' }, info: 'Descend to the Trinity Mine' },
    { id: 'gears', name: 'Gear Lockers', tag: 'GEARS', x: 2700, w: 780, h: 1650, hue: 0, glow: O, open: { screen: 'inventory' }, info: 'Equip and remove gear' },
    { id: 'char', name: 'Frame Bay', tag: 'CHAR', x: 4500, w: 720, h: 1850, hue: 0, glow: O, open: { screen: 'unit' }, info: 'Your stats and job' },
    { id: 'base', name: 'Command Center', tag: 'BASE', x: 6500, w: 980, h: 2500, hue: 0, glow: O, open: { screen: 'main' }, info: 'Focus timer and missions' },
    { id: 'asc', name: 'Ascension Altar', tag: 'ASCENSION', x: 8500, w: 720, h: 1900, hue: 4, glow: M, open: { screen: 'ascension' }, info: 'Ascend your frame' },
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
  const OBJ = [], solid = [[CORE.x, CORE.z, CORE.r]], rects = [], LIGHTS = [[CORE.x, CORE.z, 1700, C, 0.85], [CORE.x, CORE.z, 700, C, 1.1]], VENTS = [];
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
  const MASTS = [[5560, 4330], [7440, 4330], [5560, 1890], [7440, 1890]]; for (const [x, z] of MASTS) { put('mast', x, z); solid.push([x, z, 95]); } // menara sorot: 2 ing ngarep HQ, 2 ing alun-alun (city-life.js)
  // reklame ngambang & gapura cilik mlebu alun-alun
  for (const x of [4850, 8150]) { put('arch', x, 2650); solid.push([x, 2650 - 520, 75], [x, 2650 + 520, 75]); }

  const edge = (x, z) => Math.min(x - X0, X1 - x, z - Z0, Z1 - z);
  const nav = root.ArcadeNav.make({ X0, X1, Z0, Z1, BODY, solid, rects, field: edge });
  /** Panggonan sing cukup cedhak kanggo dibukak. */
  const near = (x, z) => { let b = null, d = 400; for (const p of PLACES) { const q = Math.hypot((x - p.px) * (p.type === 'hall' ? 0.7 : 0.9), z - p.pz); if (q < d) { d = q; b = p; } } return b; };
  /* Warga: mlaku saka panggonan siji menyang liyane. */
  const CROWD = [['warrior', 'lv32', 'sword32'], ['ranger', 'rg32', 'gun42'], ['technician', 'tc32', 'none'], ['warrior', 'lv1', 'none']];
  root.ArcadeCityMap = { X0, X1, Z0, Z1, BODY, HALL, SPAWN, CORE, PLACES, OBJ, LIGHTS, VENTS, MASTS, CROWD, solid, rects, seeded, near, ...nav };
})(typeof window !== 'undefined' ? window : globalThis);
