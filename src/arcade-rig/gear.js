/* ARCADE RIG — data gear + pemotong part otomatis.
 * Kabeh part dipanggang neng "ruang bodi" 394x702 (pose ngadeg arctron_warrior.png) nganggo
 * kalibrasi sing padha karo LOCK-GEARS-CALIBRATION.json, banjur dipotong miturut slot.
 * Gear anyar = tambah siji baris neng CATALOG. Ora perlu rigging maneh. */
(function () {
  const BASE = window.ARCADE_BASE || '', A = BASE + '/assets/arctron/', W = BASE + '/assets/weapons/defallfactions'; // bengkel: '/public', game: ''
  const AXIS = 198.5, K = 1.6;                       // sumbu simetri bodi, resolusi panggang
  const REG = { x: -150, y: -130, w: 700, h: 900 };  // area panggang (body px)

  const CAL = {
    armor:   { x: 0.002, y: 0.05,  ax: 0.5, ay: 0.15, size: 0.457 },
    pants:   { x: 0.003, y: 0.341, ax: 0.5, ay: 0.22, size: 0.414 },
    boots_l: { x: 0.128, y: 0.652, ax: 0.5, ay: 0.15, size: 0.394, sx: 1.07, sy: 1.125 },
    boots_r: { x: -0.132, y: 0.651, ax: 0.5, ay: 0.15, size: 0.424, sx: 0.94, sy: 1.045 },
    gloves_l: { x: 0.209, y: 0.354, ax: 0.52, ay: 0.22, size: 0.248, sy: 1.065 },
    gloves_r: { x: -0.181, y: 0.329, ax: 0.5, ay: 0.23, size: 0.258, sx: 1.035, sy: 1.2, rot: -1 },
    helmet:  { x: 0.001, y: 0.066, ax: 0.5, ay: 0.5, size: 0.123, sx: 0.97, sy: 1.045 },
  };

  const mir = (p) => p.map(([x, y]) => [2 * AXIS - x, y]);
  /* Bodi polosan: dipotong saka lembar arah (art/). a -> b = sumbu part neng gambar -> balung neng ruang bodi,
   * w = skala amba, v = 34 (3/4 ngarep) utawa side (samping). Dawane otomatis manut balung. */
  const ART = A + 'rig/arctron_body_';
  const FOOT = [[25, 592], [38, 580], [75, 582], [84, 600], [94, 594], [107, 611], [103, 629], [112, 634], [124, 637], [149, 657], [149, 669], [84, 669], [80, 660], [60, 663], [58, 666], [21, 663], [21, 630], [23, 610]];
  const KNEE = [[56, 413], [65, 407], [80, 404], [93, 408], [103, 408], [110, 403], [116, 411], [119, 425], [116, 438], [106, 455], [92, 453], [80, 456], [65, 455], [53, 444], [50, 428]]; // piringan + tutup dengkul, muter separo-separo
  const SHIN = [[52, 428], [92, 428], [97, 448], [101, 464], [98, 482], [90, 520], [85, 555], [95, 575], [97, 590], [82, 602], [60, 622], [40, 612], [30, 598], [27, 580], [29, 560], [38, 550], [39, 530], [33, 505], [28, 488], [34, 465], [41, 450], [52, 438], [50, 420]];
  const BODY = {
    nUpper: { v: 'side', a: [[58, 120], [57, 203]], b: [[122, 124], [88, 217]], w: 1.05, joint: 34, p: [[34, 146], [80, 148], [87, 165], [83, 185], [71, 203], [44, 206], [34, 192], [29, 165]] },
    nFore: { v: 'side', a: [[57, 203], [78, 306]], b: [[88, 217], [50, 312]], w: 1.05, p: [[28, 198], [45, 197], [59, 197], [74, 213], [84, 233], [85, 262], [91, 284], [98, 292], [96, 304], [91, 310], [70, 313], [59, 307], [57, 291], [46, 263], [37, 240], [26, 222]] },
    // lengen ngisor & tangan pedhang: dikethok saka gambar pose Qwen (T1 = armT/handT, panel 1 = handA)
    nForeT: { v: 'armT', a: [[725, 205], [530, 530]], b: [[88, 217], [50, 312]], w: 0.25, p: [[430, 60], [850, 60], [850, 545], [430, 545]] },
    nHand: { v: 'side', a: [[78, 306], [92, 378]], b: [[50, 312], [30, 366]], w: 1, p: [[62, 309], [92, 307], [104, 321], [113, 338], [117, 350], [109, 353], [113, 374], [105, 378], [92, 380], [82, 378], [74, 371], [68, 356], [66, 330]] },
    nPad: { v: 'side', a: [[60, 122], [60, 222]], b: [[122, 124], [122, 230]], w: 1.06, p: [[28, 108], [36, 94], [50, 87], [70, 87], [84, 94], [92, 110], [95, 128], [86, 142], [82, 150], [68, 166], [51, 166], [37, 148], [29, 140], [25, 124]] },
    fFore: { v: 'armPF', a: [[120, 125], [525, 265]], b: [[309, 217], [347, 312]], w: 0.235, p: [[0, 0], [960, 0], [960, 400], [0, 400]] }, // lengen ngarep pedhang/tameng/bedhil (panel 1 asline Qwen)
    fHand: { v: 'handPF', a: [[525, 265], [809, 363]], b: [[347, 312], [373, 377]], w: 0.235, p: [[0, 0], [960, 0], [960, 400], [0, 400]] },
    fUpperK: { v: 'armKU', a: [[130, 120], [245, 455]], b: [[275, 124], [309, 217]], w: 0.3, p: [[0, 0], [400, 0], [400, 740], [0, 740]] }, // lengen ngarep kapak (K2 asline Qwen): kekar, tameng pundhak wis katut
    fForeK: { v: 'armKF', a: [[270, 505], [92, 645]], b: [[309, 217], [347, 312]], w: 0.3, p: [[0, 0], [400, 0], [400, 740], [0, 740]] },
    nThigh: { v: '34', a: [[118, 268], [100, 426]], b: [[150, 278], [131, 430]], w: 1.04, p: [[84, 246], [101, 240], [118, 262], [140, 280], [144, 310], [141, 340], [133, 372], [122, 406], [80, 406], [77, 380], [76, 320], [81, 290], [79, 262]] },
    fThigh: { v: '34', a: [[200, 268], [207, 428]], b: [[247, 278], [266, 430]], w: 1.04, p: [[204, 240], [216, 249], [222, 280], [227, 310], [229, 350], [229, 401], [186, 409], [177, 380], [167, 345], [162, 312], [170, 300], [186, 270], [195, 262]] },
    nShin: { v: 'side', a: [[72, 430], [56, 598]], b: [[131, 430], [116, 612]], w: 1.05, p: SHIN }, fShin: { v: 'side', a: [[72, 430], [56, 598]], b: [[266, 430], [281, 612]], w: 1.05, p: SHIN },
    nKnee: { v: 'side', a: [[72, 430], [56, 598]], b: [[131, 430], [116, 612]], w: 1.12, p: KNEE }, fKnee: { v: 'side', a: [[72, 430], [56, 598]], b: [[266, 430], [281, 612]], w: 1.12, p: KNEE },
    nFoot: { v: 'side', a: [[56, 598], [56, 668]], b: [[116, 612], [116, 690]], w: 1.08, p: FOOT }, fFoot: { v: 'side', a: [[56, 598], [56, 668]], b: [[281, 612], [281, 690]], w: 1.08, p: FOOT },
    torso: { v: '34', a: [[151, 118], [151, 218]], b: [[AXIS, 124], [AXIS, 228]], w: 1.04, p: [[112, 54], [117, 46], [122, 51], [128, 63], [140, 85], [156, 92], [180, 91], [183, 66], [178, 56], [190, 74], [197, 88], [209, 97], [215, 115], [218, 130], [215, 152], [211, 170], [200, 196], [192, 206], [191, 222], [200, 226], [205, 245], [185, 264], [150, 264], [101, 241], [105, 227], [116, 224], [115, 210], [111, 198], [99, 182], [87, 168], [83, 150], [84, 128], [87, 98], [92, 90], [102, 82], [103, 68]] },
    torsoB: { v: 'back34', a: [[125, 118], [125, 218]], b: [[AXIS, 124], [AXIS, 228]], w: 1.04, p: [[104, 46], [130, 43], [152, 52], [163, 58], [175, 84], [178, 92], [175, 102], [172, 120], [172, 140], [178, 166], [183, 184], [172, 195], [170, 215], [175, 228], [181, 240], [160, 254], [135, 264], [100, 264], [82, 250], [84, 232], [92, 224], [92, 210], [84, 194], [70, 178], [60, 158], [54, 135], [54, 112], [62, 96], [75, 86], [80, 70], [88, 54]] },
    pelvis: { v: '34', a: [[151, 118], [151, 218]], b: [[AXIS, 124], [AXIS, 228]], w: 1.04, p: [[100, 225], [118, 225], [150, 242], [185, 242], [200, 225], [205, 240], [204, 262], [186, 285], [183, 300], [172, 314], [150, 311], [139, 285], [126, 270], [104, 246]] },
    // sirah & krah 3/4 ngarep: siji gambar, ukuran padha karo arctron_warrior.webp (sirah nyempit mlebu krah amba)
    head: { v: 'head34', a: [[323.5, 25], [323.5, 395]], b: [[197.5, 8], [197.5, 108]], w: 0.27, p: [[0, 0], [672, 0], [672, 378], [0, 378]] },
    collar: { v: 'collar34', a: [[323.5, 25], [323.5, 395]], b: [[197.5, 8], [197.5, 108]], w: 0.27, p: [[0, 0], [672, 0], [672, 378], [0, 378]] },
  };
  const big = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const G = {
    belt: [[140, 150], [257, 150], [252, 262], [240, 300], [232, 500], [165, 500], [157, 300], [145, 262]],
    tasset: big(-150, 150, 178, 600),
  };

  /* toe: arah sikil neng gambar asli (dibalik otomatis ben madhep mungsuh)
   * tint: warna kanggo part bodi sing ngintip neng ngisor armor/celana
   * legTint: tint khusus sikil (Lv.1 peteng, ben dengkul awak ora katon dadi bal sewarna armor)
   * hug: [amba, dawa, geser mlebu] lempengan celana dirapetake menyang sumbu paha, ben sikile nututi polosan
   * knee: [amba, dhuwur] tutup dengkul sepatu, kanggo gambar sing dengkule kegedhen
   * turn: sepatu sing digambar madhep kamera -> garis tengahe dipindhah saka [0] menyang [1] (1 = sisih mungsuh)
   * pair: loro-lorone sikil nganggo gambar sepatu tengen (luwih nyamping)
   * cuff: garis ndhuwur gelang tungkak (ruang bodi, sikil cedhak); gelang tungkak duweke telapak, tulang kering mlebu neng njerone
   * side: helm gambar profil (madhep kiwa) -> dibalik, ora nganggo yaw */
  const tier = (t, o = {}) => ({ dir: A + 'def_warrior_armor_set_' + t + '/', ...o });
  /* fit: ukuran khusus saben tier (nimpa CAL), amarga gambar saben tier beda bentuk.
   * bootL/bootR: titik [pucuk, tungkak] neng gambar 400x400 -> ditempelake pas neng tulang kering;
   * u = pucuk sepatu neng sepira adohe saka dengkul (0 = pas dengkul) */
  const T = {
    lv1: tier('lv1', { toeL: 'L', toeR: 'L', tint: '#8d877b', u: 0, bootR: [[203, 87], [212, 278]], bootL: [[203, 87], [212, 278]], legTint: '#50555f', knee: [0.76, 0.8], turn: [0.62, 0.79], tight: true, pair: true, cuff: [[80, 625], [92, 619], [100, 619], [104, 613], [112, 602], [121, 593], [131, 588], [142, 584.5], [148, 584], [155, 587]], fit: { pants: { size: 0.385 } } }),
    lv32: tier('lv32', { toeL: 'R', toeR: 'L', tint: '#66707f', u: -0.06, tight: true, hug: [0.9, 1.1, 13], knee: [0.62, 0.9], bootR: [[222, 62], [236, 256]], bootL: [[180, 62], [164, 256]],
      fit: { armor: { size: 0.415, y: 0.05 }, pants: { size: 0.375 } } }),
    lv42: tier('lv42', { toeL: 'L', toeR: 'L', tint: '#5c5672', u: -0.06, tight: true, hug: [0.84, 1.04, 14], knee: [0.64, 0.9], bootR: [[232, 66], [246, 246]], bootL: [[224, 66], [238, 246], [130, 400]],
      fit: { armor: { size: 0.395, y: 0.068 }, pants: { size: 0.36 } }, side: { size: 0.17, ax: 0.4, ay: 0.62, y: 0.09 } }),
    lv55: tier('lv55', { toeL: 'L', toeR: 'L', tint: '#5a4a4b', u: -0.06, tight: true, hug: [0.88, 1.2, 14], hugW: [[0.72, 1, 10], [0.56, 0.97, 4]], tail: [[300, 560], [386, 540], [472, 560], [488, 645], [456, 830], [386, 940], [316, 830], [284, 645]], knee: [0.64, 0.9], bootR: [[230, 60], [240, 250], null, [[222, 288], [276, 288], [283, 318], [283, 340], [222, 343]]], bootL: [[228, 60], [238, 250], [126, 322], [[212, 288], [264, 288], [271, 318], [271, 341], [212, 344]]],
      fit: { armor: { size: 0.375, y: 0.07 }, pants: { size: 0.32 } }, side: { size: 0.165, ax: 0.42, ay: 0.62, y: 0.092 } }),
    // set asline Ranger & Technician (dienggo regu neng stage)
    rg32: tier('', { dir: A + 'def_ranger_armor_set_lv32/', toeL: 'L', toeR: 'L', tint: '#5f7390', u: -0.06, tight: true, hug: [0.84, 1.08, 14], knee: [0.66, 0.9], bootR: [[226, 62], [240, 250]], bootL: [[208, 62], [202, 250], [135, 262, 265]],
      fit: { armor: { size: 0.4, x: 0.0115, y: 0.06 }, pants: { size: 0.35 } }, side: { size: 0.165, ax: 0.4, ay: 0.62, y: 0.09 } }),
    tc32: tier('', { dir: A + 'def_technician_armor_set_lv32/', toeL: 'L', toeR: 'L', tint: '#4a3d3c', u: -0.06, tight: true, hug: [0.86, 1.12, 14], knee: [0.66, 0.9], bootR: [[222, 92], [214, 238]], bootL: [[215, 92], [206, 238], [155, 262, 245]], top: 38,
      fit: { armor: { size: 0.488, y: 0.0255 }, pants: { size: 0.525, y: 0.265 }, gloves_l: { size: 0.3 }, gloves_r: { size: 0.31 } }, side: { size: 0.2, ax: 0.38, ay: 0.56, y: 0.078 } }),
  };
  /* Garis sambungan lempengan pundhak <-> dhadha neng gambar armor (kiwa, ndhuwur -> ngisor; tengen = kaca).
   * Potongan ngetutake lempengan asli, dadi ora ana pinggir lurus kaya kertas digunting. */
  const SEAM = {
    lv1: [[86, 40], [100, 68], [147, 120], [147, 142], [131, 147], [121, 188], [40, 200]],
    lv32: [[62, 0], [131, 64], [131, 82], [143, 92], [151, 112], [163, 138], [158, 151], [141, 143], [128, 152], [128, 196], [40, 198]],
    lv42: [[88, 10], [101, 80], [113, 103], [129, 128], [127, 142], [119, 151], [131, 172], [129, 196], [40, 200]],
    lv55: [[82, 46], [92, 75], [104, 108], [119, 112], [141, 145], [139, 160], [129, 163], [147, 184], [147, 240]],
    rg32: [[114, 12], [120, 66], [133, 89], [143, 146], [151, 203], [139, 224], [60, 245]],
    tc32: [[120, 38], [131, 64], [141, 96], [146, 123], [138, 145], [68, 161]],
  };
  const padCut = (t) => [[-150, -130], [SEAM[t][0][0], -130], ...SEAM[t], [-150, SEAM[t].at(-1)[1]]];
  const chestCut = (t) => { const s = [[SEAM[t][0][0], T[t].top ?? -130], ...SEAM[t], [SEAM[t].at(-1)[0], 400]]; return [...s, ...mir(s).reverse()]; };
  const fit = (t, slot) => ({ ...CAL[slot], ...T[t].fit[slot] });
  const TIER = [['lv1', 'Lv.1'], ['lv32', 'Lv.32'], ['lv42', 'Lv.42'], ['lv55', 'Lv.55']];
  const slotRow = (file) => [['none', 'Empty', null], ...TIER.map(([k, n]) => [k, n, T[k].dir + file])];

  // grip/tip = piksel gambar asli; len = dawa neng ruang bodi; flip = mata bilah madhep ngarep
  const WEAPON = {
    sword1:  { src: W + 'lv1sword1.png',  grip: [66, 256], tip: [306, 16], len: 400 },
    sword2:  { src: W + 'lv1sword2.png',  grip: [62, 260], tip: [300, 24], len: 400, haft: [-46, 44, '#8fb4d8'] },
    sword3:  { src: W + 'lv1sword3.png',  grip: [60, 262], tip: [298, 22], len: 400, haft: [-40, 40, '#c9a878'] },
    sword4:  { src: W + 'lv1sword4.png',  grip: [62, 260], tip: [300, 26], len: 400, haft: [-46, 44, '#5aa0ff'] },
    sword32: { src: W + 'lv32sword.png',  grip: [135, 262], tip: [505, 222], len: 400 },
    sword42: { src: W + 'lv42sword.png',  grip: [292, 231], tip: [14, 88], len: 465, flip: true, haft: [-46, 44, '#7fb4e8'] },
    sword55: { src: W + 'lv55sword.png',  grip: [247, 219], tip: [18, 75], len: 452, flip: true, fat: 1.25, haft: [-46, 44, '#d8cbb4'] },
    axe32:   { src: W + 'lv32axe.png',    grip: [250, 210], tip: [50, 92], len: 340, flip: true },
    axe42:   { src: W + 'lv42axe.png',    grip: [250, 210], tip: [50, 92], len: 340, flip: true },
    axe55:   { src: W + 'lv55axe.png',    grip: [250, 210], tip: [50, 92], len: 340, flip: true },
    // bedhil: tip = titik sejajar laras (dudu pucuk larase), ben larase lurus
    gun1:    { src: W + 'lv1gun.png',     grip: [260, 100], tip: [60, 318], len: 250, flip: true },
    gun32:   { src: W + 'lv32gun.png',    grip: [244, 124], tip: [54, 338], len: 262, flip: true },
    gun42:   { src: W + 'lv42gun.png',    grip: [236, 132], tip: [26, 347], len: 282, flip: true },
    gun55:   { src: W + 'lv55gun.png',    grip: [176, 244], tip: [326, 91], len: 185 },
  };
  // Class nemtokake jenis senjata, jenis senjata nemtokake jurus (moves.js -> SETS).
  const CLASSES = {
    warrior:    { name: 'Warrior', weapons: ['sword', 'axe'], shield: true },
    ranger:     { name: 'Ranger', weapons: ['gun'], shield: true },
    technician: { name: 'Technician', weapons: ['gun', 'sword'], shield: true },
  };
  const kindOf = (id) => (/^(sword|axe|gun)/.exec(id || '') || [null])[0];
  const canEquip = (cls, slot, id) => id === 'none' || (slot === 'weapon' ? CLASSES[cls].weapons.includes(kindOf(id)) : slot === 'shield' ? CLASSES[cls].shield : true);
  const SHIELD = {
    s1: { src: A + 'arctron_shield_1_rembg.png', h: 235 },
    s2: { src: A + 'arctron_shield_2_rembg.png', h: 235 },
    s3: { src: A + 'arctron_shield_3_rembg.png', h: 215 },
  };
  const CATALOG = {
    helmet: slotRow('helmet.png'), armor: slotRow('armor.png'), pants: slotRow('pants.png'),
    gloves: slotRow('gloves_r.png'), boots: slotRow('boots_l.png'),
    mantle: [['none', 'Empty', null], ['lv1', 'Mantle', T.lv1.dir + 'mantle.png']],
    shield: [['none', 'Empty', null], ['s1', 'Shield B', SHIELD.s1.src], ['s2', 'Shield A', SHIELD.s2.src], ['s3', 'Shield SSS', SHIELD.s3.src]],
    weapon: [['none', 'Empty', null], ['sword1', 'Sword 1', WEAPON.sword1.src], ['sword2', 'Sword 1b', WEAPON.sword2.src], ['sword3', 'Sword 1c', WEAPON.sword3.src], ['sword4', 'Sword 1d', WEAPON.sword4.src], ['sword32', 'Sword 32', WEAPON.sword32.src], ['sword42', 'Sword 42', WEAPON.sword42.src],
      ['sword55', 'Sword 55', WEAPON.sword55.src], ['axe32', 'Axe 32', WEAPON.axe32.src], ['axe42', 'Axe 42', WEAPON.axe42.src], ['axe55', 'Axe 55', WEAPON.axe55.src],
      ['gun1', 'Gun 1', W + 'lv1gun.png'], ['gun32', 'Gun 32', W + 'lv32gun.png'], ['gun42', 'Gun 42', W + 'lv42gun.png'], ['gun55', 'Gun 55', W + 'lv55gun.png']],
  };

  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  const imgs = {};
  const full = (x, im) => x.drawImage(im, 0, 0, im.width / (im.zoom || 1), im.height / (im.zoom || 1)); // ukuran asli, sanajan gambare luwih gedhe
  /** Muat gambar + buwang serpihan sisa rembg (komponen cilik sing ora nyambung). */
  function load(src) {
    return imgs[src] ||= new Promise((ok, no) => {
      const im = new Image(), skin = window.ARCADE_SKIN?.[src]; // kutha: versi wesi tempa (gear-forged.js)
      im.onload = () => {
        if (skin) { const c = mk(im.naturalWidth, im.naturalHeight); c.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0); c.zoom = skin[1]; return ok(c); }
        const w = im.naturalWidth, h = im.naturalHeight, c = mk(w, h), x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(im, 0, 0);
        const d = x.getImageData(0, 0, w, h), a = d.data, lab = new Int32Array(w * h), sizes = [0], st = [];
        for (let i = 0; i < w * h; i++) {
          if (lab[i] || a[i * 4 + 3] < 24) continue;
          const id = sizes.length; let n = 0; st.push(i); lab[i] = id;
          while (st.length) {
            const p = st.pop(), px = p % w; n++;
            for (const q of [px > 0 ? p - 1 : -1, px < w - 1 ? p + 1 : -1, p - w, p + w])
              if (q >= 0 && q < w * h && !lab[q] && a[q * 4 + 3] >= 24) { lab[q] = id; st.push(q); }
          }
          sizes.push(n);
        }
        const max = Math.max(...sizes);
        for (let i = 0; i < w * h; i++) if (sizes[lab[i]] < max * 0.05) a[i * 4 + 3] = 0;
        x.putImageData(d, 0, 0); ok(c);
      };
      im.onerror = () => { delete imgs[src]; no(new Error('Image not found: ' + src)); };
      const real = skin ? BASE + skin[0] : window.ARCADE_WEBP?.has(src) ? src.replace(/png$/, 'webp') : src; im.src = window.optAsset?.(real) ?? real; // salinan WebP sing pikselle persis padha
    });
  }

  function crop(c, ox, oy, k) {
    const x = c.getContext('2d', { willReadFrequently: true }), { width: w, height: h } = c, a = x.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) if (a[(y * w + i) * 4 + 3] > 6) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    x0 -= 3; y0 -= 3; const cw = x1 - x0 + 4, ch = y1 - y0 + 4, o = mk(cw, ch);
    o.getContext('2d').drawImage(c, -x0, -y0);
    return { canvas: o, x: ox + x0 / k, y: oy + y0 / k, w: cw / k, h: ch / k };
  }

  /** Panggang gambar -> ruang bodi, potong nganggo poligon. */
  function bake(im, cal, poly, { flip = false, flipAxis = null, pre = null } = {}) {
    const c = mk(REG.w * K, REG.h * K), x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high';
    x.setTransform(K, 0, 0, K, -REG.x * K, -REG.y * K);
    if (pre) pre(x);
    x.save();
    if (flipAxis != null) { x.translate(2 * flipAxis, 0); x.scale(-1, 1); }
    if (cal) {
      const h = cal.size * 702, w = h * im.width / im.height;
      x.translate(197 + cal.x * 704.7, cal.y * 702); x.rotate((cal.rot || 0) * Math.PI / 180);
      x.scale((cal.sx || 1) * (flip ? -1 : 1), cal.sy || 1);
      x.drawImage(im, -(flip ? 1 - cal.ax : cal.ax) * w, -cal.ay * h, w, h);
    } else if (im) x.drawImage(im, 0, 0, 394, 702);
    x.restore();
    if (poly) {
      x.globalCompositeOperation = 'destination-in'; x.beginPath();
      poly.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill();
    }
    return crop(c, REG.x, REG.y, K);
  }

  /** Sepatu: sumbu gambar (pucuk->tungkak) ditempelake neng balung dengkul->tungkak.
   *  Telapak ora melu diputer, ben tetep rata neng lemah. */
  function boot(im, [top, ank, trim, fill], kn, an, u, flip, foot, cuff) {
    const c = mk(im.width, im.height), x = c.getContext('2d'), q = im.width / 400, m = ([a, b]) => [(flip ? 400 - a : a) * q, b * q];
    if (flip) { x.translate(im.width, 0); x.scale(-1, 1); } if (fill) { x.fillStyle = '#241a1b'; x.beginPath(); fill.forEach(([a, b]) => x.lineTo(a * q, b * q)); x.fill(); } x.drawImage(im, 0, 0); // fill: tumit sing bolong neng gambar asli ditutup peteng
    if (trim) x.clearRect((trim[2] || 0) * q, 0, trim[0] * q, trim[1] * q); // serpihan sisa rembg
    const a = m(top), b = m(ank), t = [kn[0] + (an[0] - kn[0]) * u, kn[1] + (an[1] - kn[1]) * u];
    const k = Math.hypot(an[0] - t[0], an[1] - t[1]) / Math.hypot(b[0] - a[0], b[1] - a[1]);
    const r = foot ? 0 : Math.atan2(an[1] - t[1], an[0] - t[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
    const heel = [[-150, 640], [an[0] - 46, 640], [an[0] - 40, 618], [an[0] - 26, 604], [an[0], 599], [550, 599], [550, 770], [-150, 770]]; // pojok ndhuwur telapak dibunder, dadi ora njedhul neng mburi tungkak
    const end = Array.from({ length: 9 }, (_, i) => { const w = i / 8 * Math.PI; return [an[0] + 40 * Math.cos(w), 594 + 30 * Math.sin(w)]; }); // cuff: ujung tulang kering bunder, mlebu neng gelang tungkak
    return bake(null, null, foot ? (cuff ? big(-150, 582, 550, 770) : heel) : cuff ? [[-150, 330], [550, 330], [550, 594], ...end, [-150, 594]] : [[-150, 330], [550, 330], [550, 618], [an[0], 620], ...end.slice(5), [-150, 594]], { pre: (g) => { g.save(); g.translate(...an); g.rotate(r); g.scale(k, k); g.drawImage(c, -b[0], -b[1]); g.restore(); } });
  }

  /** Rampingke tutup dengkul sepatu: ambane x kx, dhuwure x ky, alon-alon bali normal neng tulang kering. */
  function slimKnee(b, kn, an, [kx, ky]) {
    const c = mk(b.canvas.width, b.canvas.height), x = c.getContext('2d'), s = b.canvas.width / b.w; x.imageSmoothingQuality = 'high';
    for (let j = 0; j < c.height; j++) {
      const y = b.y + j / s, src = y < kn[1] ? kn[1] + (y - kn[1]) / ky : y, sj = (src - b.y) * s; if (sj < 0) continue;
      const q = Math.min(1, Math.max(0, (y - 478) / 58)), k = kx + (1 - kx) * q * q * (3 - 2 * q), ax = (kn[0] + (an[0] - kn[0]) * (y - kn[1]) / (an[1] - kn[1]) - b.x) * s;
      x.drawImage(b.canvas, 0, Math.min(sj, c.height - 1), c.width, 1, ax * (1 - k), j, c.width * k, 1.02);
    }
    return { ...b, canvas: c };
  }

  /** Puter gambar sing madhep kamera dadi nyerong nengen: saben larik dianggep tabung, garis tengahe digeser menyang sisih ngarep (tengen).
   *  mid(y) = panggonan garis tengah gambar (0..1 saka pinggir kiwa), to(y) = panggonan anyar, push(y) = geseran larik (satuan bodi). */
  function face34(b, mid, to, push = () => 0) {
    const W = b.canvas.width, H = b.canvas.height, s = W / b.w, pad = Math.ceil(12 * s), c = mk(W + pad, H), x = c.getContext('2d'), S = b.canvas.getContext('2d').getImageData(0, 0, W, H).data, O = x.createImageData(W + pad, H), E = [];
    for (let j = 0; j < H; j++) { let l = -1, r = -1; for (let i = 0; i < W; i++) if (S[(j * W + i) * 4 + 3] > 90) { if (l < 0) l = i; r = i; } E.push(l < 0 ? null : [l, r]); }
    for (let j = 0; j < H; j++) {
      if (!E[j]) continue; let l = 0, r = 0, n = 0; for (let q = -9; q <= 9; q++) if (E[j + q]) { l += E[j + q][0]; r += E[j + q][1]; n++; } l /= n; r /= n;
      const y = b.y + j / s, w = Math.max(1, r - l), m = mid(y), t = to(y), d = push(y) * s, A0 = m / t, A1 = (1 - m) / (1 - t), R = 0.12, bend = (u) => { const q = Math.min(1, Math.max(0, (u - t + R) / (2 * R))); return A0 * u + (A1 - A0) * (q < 1 ? R * q * q : u - t); }; // rong lereng disambung alus: mburi melar sithik, ngarep mampet
      for (let i = 0; i < W + pad; i++) {
        const u = (i - d - l) / w, g = u <= 0 ? u : u >= 1 ? u : bend(u), f = l + g * w, a = Math.floor(f), z = f - a, o = (j * (W + pad) + i) * 4; if (a < 0 || a >= W - 1) continue;
        const p = (j * W + a) * 4, A = S[p + 3] * (1 - z), B = S[p + 7] * z, al = A + B; if (al < 1) continue;
        for (let h = 0; h < 3; h++) O.data[o + h] = (S[p + h] * A + S[p + 4 + h] * B) / al; O.data[o + 3] = al;
      }
    }
    x.putImageData(O, 0, 0); return { ...b, canvas: c, w: b.w + pad / s };
  }

  /** Lempengan tengah celana: ngisor y0 mung sing nyambung karo garis tengah sing dienggo; strip sisa pinggiran pupu dibuwang. */
  const LOIN = { lv32: 300, lv42: 300, lv55: 300 };
  function lone(b, y0) {
    if (!y0 || !b) return b;
    const x = b.canvas.getContext('2d', { willReadFrequently: true }), { width: w, height: h } = b.canvas, k = w / b.w, d = x.getImageData(0, 0, w, h), a = d.data, mid = Math.round((AXIS - b.x) * k), gap = Math.round(1.5 * k);
    for (let j = Math.max(0, Math.round((y0 - b.y) * k)); j < h; j++) for (const s of [-1, 1]) {
      let i = mid, n = 0, edge = 0; const on = (q) => a[(j * w + q) * 4 + 3] > 60;
      for (; i >= 0 && i < w; i += s) { if (on(i)) { n = 0; edge = 1; } else if (++n > gap && (edge || Math.abs(i - mid) > 14 * k)) break; }
      for (; i >= 0 && i < w; i += s) a[(j * w + i) * 4 + 3] = 0;
    }
    x.putImageData(d, 0, 0); return b;
  }

  /** Buwang kabeh sing ana neng ndhuwur garis (kiwa -> tengen, ruang bodi). */
  function trimTo(b, line) {
    const x = b.canvas.getContext('2d'), k = b.canvas.width / b.w, p = [[line[0][0] - 300, line[0][1]], ...line, [line.at(-1)[0] + 300, line.at(-1)[1]]];
    x.save(); x.setTransform(k, 0, 0, k, -b.x * k, -b.y * k); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(p[0][0], b.y - 9); p.forEach((q) => x.lineTo(...q)); x.lineTo(p.at(-1)[0], b.y - 9); x.closePath(); x.fill(); x.restore(); return b;
  }

  /* Sirah samping (madhep tengen) kanggo set sing gambar helm-e mung saka ngarep.
   * poly = potongan neng gambar asal; tone = pewarnaan ulang saben piksel; cal = ukuran & posisi. */
  const SIDE = {
    lv1: { src: A + 'arctron_warrior_battle_gen.png', box: [506, 50, 126, 150], cal: { x: 0.012, y: 0.065, ax: 0.5, ay: 0.5, size: 0.148 },
      poly: [[517, 52], [532, 63], [548, 57], [564, 55], [578, 56], [589, 58], [591, 53], [600, 65], [608, 71], [617, 81], [624, 92], [628, 105], [628, 120], [622, 136], [618, 148], [611, 167], [604, 195], [593, 186], [580, 168], [567, 157], [565, 164], [547, 141], [537, 143], [518, 127], [510, 108], [513, 96], [525, 93], [520, 70]],
      tone: (r, g, b) => { const l = 0.3 * r + 0.59 * g + 0.11 * b, k = r - b > 40 ? 0 : 0.8; return [r + (l * 1.12 - r) * k, g + (l * 1.09 - g) * k, b + (l * 1.0 - b) * k]; } },
    lv32: { src: A + 'def_technician_armor_set_lv1/helmet-battle.png', flip: true, box: [26, 32, 266, 252], cal: { x: 0.008, y: 0.062, ax: 0.5, ay: 0.5, size: 0.148, rot: -6 },
      tone: (r, g, b) => { if (r <= b + 12) return [r, g, b]; const l = 0.45 * r + 0.45 * g + 0.1 * b; return [l * 1.16, l * 1.24, l * 1.38]; } },
  };
  const sideHead = (k) => memo('side:' + k, async () => {
    const s = SIDE[k], [bx, by, w, h] = s.box, c = mk(w, h), x = c.getContext('2d', { willReadFrequently: true });
    const im = await load(s.src);
    if (s.poly) { x.beginPath(); s.poly.forEach(([a, b], i) => i ? x.lineTo(a - bx, b - by) : x.moveTo(a - bx, b - by)); x.clip(); }
    if (s.flip) { x.translate(w, 0); x.scale(-1, 1); } x.drawImage(im, -bx, -by);
    const d = x.getImageData(0, 0, w, h), a = d.data;
    for (let i = 0; i < a.length; i += 4) if (a[i + 3]) [a[i], a[i + 1], a[i + 2]] = s.tone(a[i], a[i + 1], a[i + 2]);
    x.putImageData(d, 0, 0);
    return c;
  });

  /** Part bodi diwarnani miturut set, ben ora belang karo gear-e. */
  const dye = (b, color) => {
    const c = mk(b.canvas.width, b.canvas.height), x = c.getContext('2d'); x.drawImage(b.canvas, 0, 0);
    x.globalAlpha = 0.8; x.globalCompositeOperation = 'color'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    x.globalAlpha = 0.8; x.globalCompositeOperation = 'multiply'; x.fillRect(0, 0, c.width, c.height);
    x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.drawImage(b.canvas, 0, 0);
    return { ...b, canvas: c };
  };
  const dyed = async (t, bones) => (await body()).always.filter((q) => bones.includes(q.bone)).map((q) => ({ ...q, z: q.z + 0.5, dyed: true, tex: dye(q.tex, (/Thigh|Shin|Knee/.test(q.bone) && T[t].legTint) || T[t].tint) }));

  /* Sarung tangan pas nyekel gaman (far/fs = tangan adoh, kapak & bedhil): lempengan lengen dipotong neng garis manset (cut, ruang bodi), diulur s saka sikut ben manset pas ugel-ugel,
   * tangane nganggo gegeman bodi polosan (handA) sing diwarnani miturut set (hand). */
  const GRIP = {
    lv1: { fs: 0.95, far: [[305, 318], [333, 318], [346, 332], [354, 319], [366, 317], [381, 321], [390, 330]], s: 0.98, hand: '#efe6d2', cut: [[26, 335], [30, 333], [41, 321], [50, 314], [56, 319], [66, 319], [72, 325], [77, 332], [100, 332]] },
    lv32: { fs: 0.95, far: [[320, 318], [330, 320], [345, 323], [358, 329], [370, 338], [380, 340]], s: 0.9, hand: '#a9b3c4', cut: [[28, 334], [38, 333.5], [54, 329.5], [80, 326], [100, 324]] },
    lv42: { fs: 1.1, far: [[312, 318], [322, 314], [332, 303], [345, 295], [358, 295], [368, 301], [376, 310]], s: 1.16, hand: '#cdc3f0', cut: [[28, 296], [33, 289], [43, 282], [50, 284], [62, 291], [70, 302], [78, 312], [100, 314]] },
    lv55: { fs: 0.92, far: [[330, 330], [340, 328], [350, 331], [362, 338], [372, 345], [378, 352], [386, 345], [392, 330]], s: 0.94, hand: '#f2ebe8', cut: [[19, 342], [24, 339], [33, 329], [50, 322], [58, 317], [66, 319], [74, 325], [80, 331], [100, 331]] },
    rg32: { fs: 0.95, far: [[305, 322], [345, 318], [390, 330]], s: 0.95, hand: '#dfe8f6', cut: [[20, 330], [50, 320], [100, 330]] },
    tc32: { fs: 0.95, far: [[305, 322], [345, 318], [390, 330]], s: 0.95, hand: '#9a8a7c', cut: [[20, 330], [50, 320], [100, 330]] },
  };
  const cutBelow = (b, line) => { // buwang sing ana neng ngisor garis
    const c = mk(b.canvas.width, b.canvas.height), x = c.getContext('2d'), k = c.width / b.w, y1 = b.y + b.h + 9; x.drawImage(b.canvas, 0, 0);
    x.setTransform(k, 0, 0, k, -b.x * k, -b.y * k); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(line[0][0] - 300, y1); x.lineTo(line[0][0] - 300, line[0][1]); line.forEach((q) => x.lineTo(...q)); x.lineTo(line.at(-1)[0] + 300, line.at(-1)[1]); x.lineTo(line.at(-1)[0] + 300, y1); x.closePath(); x.fill(); return { ...b, canvas: c };
  };

  const cache = {};
  const memo = (k, f) => cache[k] ||= f().catch((e) => { delete cache[k]; throw e; });
  // part = { bone, tex:{canvas,x,y,w,h}, z }
  const part = (bone, z, tex, o) => tex && { bone, z, tex, ...o };
  const list = (...a) => a.filter(Boolean);

  /** Potong siji part bodi: gambar diputer lan diulur supaya sumbune pas karo balung. */
  const slice = async (k, pre) => {
    const { v, a: [p, q], b: [r, t], w, p: poly, joint } = BODY[k], im = await load(ART + v + '.png'), la = Math.hypot(q[0] - p[0], q[1] - p[1]), lb = Math.hypot(t[0] - r[0], t[1] - r[1]);
    return bake(null, null, null, { pre: (x) => {
      if (joint) { // bal sendi peteng, ben lengen ora tau katon pedhot saka pundhak
        const c = [r[0] + (t[0] - r[0]) * 0.45, r[1] + (t[1] - r[1]) * 0.45], g = x.createLinearGradient(r[0] - joint / 2, 0, r[0] + joint / 2, 0); g.addColorStop(0, '#0d1015'); g.addColorStop(0.45, '#4b525d'); g.addColorStop(1, '#0d1015');
        x.strokeStyle = g; x.lineCap = 'round'; x.lineWidth = joint; x.beginPath(); x.moveTo(...r); x.lineTo(...c); x.stroke();
      }
      x.save(); x.translate(...r); x.rotate(Math.atan2(t[1] - r[1], t[0] - r[0])); x.scale(lb / la, w); x.rotate(-Math.atan2(q[1] - p[1], q[0] - p[0])); x.translate(-p[0], -p[1]);
      if (pre) pre(x);
      x.beginPath(); poly.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.clip(); full(x, im); x.restore();
    } });
  };
  /** Kepelan nggegem (zoom gegeman saka Qwen, art/arctron_body_fist.png): x = sejajar gagang, jempol neng -x (sisih bilah), y = adohe saka ugel-ugel. */
  const fist = async () => { const im = await load(ART + 'fist.png'), c = mk(im.width, im.height); c.getContext('2d').drawImage(im, 0, 0); return { canvas: c, x: -42, y: -8, w: 84, h: 76 }; };
  /** Kepelan tangan adoh: katon sisih drijine (dijupuk saka gambar gripK, tanpa gelange), jempol neng ngarep. */
  const palm = async () => { const im = await load(ART + 'gripK.png'), k = im.width / 500, c = mk(Math.round(270 * k), Math.round(290 * k)), x = c.getContext('2d'); x.translate(c.width, 0); x.scale(-k, k); x.translate(-125, -150); x.beginPath(); for (const q of [[128, 236], [150, 196], [240, 150], [322, 150], [335, 205], [395, 290], [388, 375], [345, 405], [220, 437], [140, 405]]) x.lineTo(...q); x.clip(); x.drawImage(im, 0, 0, 500, 500); return { canvas: c, x: -35, y: -4, w: 70, h: 75 }; };
  const holds = async (f = (t) => t) => [part('nHandK', 75.5, f(await grip2('nearK')), { own: true, two: 1 }), part('nHandS', 75.5, f(await grip2('nearK')), { own: true, two: 1 }), part('fGripK', 74.6, f(await grip2('gripK')), { own: true, two: 1 }), part('fGripK2', 74.6, f(await grip2('farK')), { own: true, two: 1 }), part('fGripB', 74.6, f(await grip2('gripB')), { own: true, two: 1 })];
  const grip2 = async (k) => ({ ...(await hand(k)), x: -45, y: -45, w: 90, h: 90 }); // tangan kiwa sing nyekel kapak (K1) / bedhil (B1), titik 0 = gagang
  const hand = async (k) => { const im = await load(ART + k + '.png'), c = mk(im.width, im.height); c.getContext('2d').drawImage(im, 0, 0); return { canvas: c, x: -50, y: -16, w: 100, h: 100 }; };
  const body = () => memo('body', async () => {
    const collar = (x) => { const g = x.createLinearGradient(122, 0, 184, 0); g.addColorStop(0, '#07090d'); g.addColorStop(0.5, '#262b34'); g.addColorStop(1, '#07090d'); x.fillStyle = g;
      x.beginPath(); x.moveTo(119, 50); x.quadraticCurveTo(150, 60, 181, 58); x.lineTo(185, 92); x.lineTo(156, 95); x.lineTo(136, 86); x.fill(); };
    const one = async (bone, z, k = bone, o) => part(bone, z, await slice(k, k === 'torso' ? collar : null), { own: true, ...o });
    return {
      always: await Promise.all([one('torso', 40), one('torso', 40.2, 'collar'), one('torso', 40, 'torsoB', { back: true }), one('pelvis', 44), one('nUpper', 70), one('fUpper', 10, 'fUpperK', { rig: true }), one('nPad', 71, 'nPad', { bare: true }),
        one('nFore', 76, 'nFore', { hold: 0 }), one('nFore', 76, 'nForeT', { hold: 1 }), one('fFore', 60, 'fFore', { arm: 0, rig: true }), one('fFore', 60, 'fForeK', { arm: 1, rig: true }), one('nThigh', 30), one('fThigh', 20), one('nShin', 34), one('fShin', 24), one('nKnee', 34.2), one('fKnee', 24.2)]), // dengkul tetep ana neng ngisor sepatu
      helmet: [await one('head', 50)],
      gloves: await Promise.all([part('nHand', 75.5, await fist(), { own: true, hold: 0 }), part('nHandA', 75.5, await hand('handA'), { own: true, hold: 1 }), one('fFore', 59.5, 'fHand', { open: true, rig: true }), part('fHand', 74.6, await fist(), { own: true, grip: true }), part('fHand', 74.6, await palm(), { own: true, palm: true }), ...await holds()]),
      boots: await Promise.all([one('nFoot', 32), one('fFoot', 22)]),
    };
  });

  /** Lempengan buntut celana, dijupuk saka gambar geger set iku. Mung digambar pas mlaku / neng kutha (walk). */
  const tail = async (t) => { const im = await load(A + `facing/${t}_back.webp`), P = T[t].tail, X = P.map((q) => q[0]), Y = P.map((q) => q[1]), x0 = Math.min(...X), y0 = Math.min(...Y), w = Math.max(...X) - x0, h = Math.max(...Y) - y0, c = mk(w, h), x = c.getContext('2d'); x.beginPath(); for (const q of P) x.lineTo(q[0] - x0, q[1] - y0); x.clip(); x.drawImage(im, -x0, -y0); return { canvas: c, x: -w * 0.24, y: 0, w: w * 0.48, h: h * 0.48 }; };
  /** Sabuk mlaku / kutha: gambar sabuk ngarep lan geger (facing) dililitake mubeng pinggang. Ukurane padha karo tampilan ngarep, dadi sabuke mapan ing pinggang, ora munggah nutupi weteng. */
  const belt = async (t) => { const F = window.ArcadeFacing?.ART[t]; if (!F) return []; const V = await Promise.all(['front', 'back'].map(async (v) => {
    const im = await load(A + `facing/${t}_${v}.webp`), a = F[v], L = Array.isArray(a.P.pelvis[0][0]) ? a.P.pelvis : [a.P.pelvis], P = L.flat(), X = P.map((q) => q[0]), Y = P.map((q) => q[1]), x0 = Math.min(...X), y0 = Math.min(...Y), w = Math.max(...X) - x0, h = Math.min(v === 'back' ? a.hip[1] + 75 - y0 : 1e4, Math.max(...Y) - y0), c = mk(w, h), x = c.getContext('2d');
    x.beginPath(); for (const p of L) { p.forEach((q, i) => i ? x.lineTo(q[0] - x0, q[1] - y0) : x.moveTo(q[0] - x0, q[1] - y0)); x.closePath(); } x.clip(); x.drawImage(im, -x0, -y0);
    const R = Math.max(62, w * 0.25), k = R * 2 / w; return part('pelvis', v === 'back' ? 45.9 : 46, { canvas: c, x: AXIS - R, y: 262 + (y0 - a.hip[1]) * 0.5, w: k * w, h: h * 0.5 }, { depth: 1.2, walk: true, wrap: v === 'back' ? -1 : 1, R }); })); return V; };
  const build = {
    helmet: async (t) => T[t].side
      ? list(part('head', 52, bake(await load(T[t].dir + 'helmet.png'), { ...CAL.helmet, ...T[t].side }, null, { flip: true })))
      : list(part('head', 52, bake(await sideHead(t), SIDE[t].cal))),
    armor: async (t) => { const im = await load(T[t].dir + 'armor.png');
      const S = window.ArcadePlates?.parts(t, bake(im, fit(t, 'armor'))) || [], flat = S.length > 0; // set sing wis duwe lempengan 3D
      return list(...S, part('torso', 42, bake(im, fit(t, 'armor'), chestCut(t)), { depth: 1.25, flat }), part('nPad', 72, bake(im, fit(t, 'armor'), padCut(t)), { flat }), part('fPad', 12, bake(im, fit(t, 'armor'), mir(padCut(t))), { flat }), ...await dyed(t, ['nUpper', 'fUpper', 'nPad', 'fPad', 'torso'])); },
    pants: async (t) => { const im = await load(T[t].dir + 'pants.png'), wrap = await belt(t);
      return list(part('pelvis', 46, lone(bake(im, fit(t, 'pants'), G.belt), LOIN[t]), { depth: 1.2, still: wrap.length > 0 }), ...wrap, part('nTasset', 36, bake(im, fit(t, 'pants'), G.tasset), { tight: T[t].tight, hug: T[t].hug, hugW: T[t].hugW?.[0] }), part('fTasset', 26, bake(im, fit(t, 'pants'), mir(G.tasset)), { tight: T[t].tight, hug: T[t].hug, hugW: T[t].hugW?.[1] }), T[t].tail && part('tail', 14, await tail(t), { walk: true }), ...await dyed(t, ['pelvis', 'nThigh', 'fThigh'])); },
    gloves: async (t) => { const [l, r] = await Promise.all([load(T[t].dir + 'gloves_l.png'), load(T[t].dir + 'gloves_r.png')]);
      const g = GRIP[t], c = cutBelow(bake(r, fit(t, 'gloves_r')), g.cut), far = bake(l, fit(t, 'gloves_l')), fc = cutBelow(far, g.far), tint = (b) => dye(b, g.hand);
      return list(part('nFore', 78, { ...c, y: 217 + (c.y - 217) * g.s, h: c.h * g.s }), part('nHandA', 75.5, tint(await hand('handA')), { own: true, hold: 1 }), part('nHand', 75.5, tint(await fist()), { own: true, hold: 0 }), part('fHand', 74.6, tint(await fist()), { own: true, grip: true }), part('fHand', 74.6, tint(await palm()), { own: true, palm: true }), ...await holds(tint),
        part('fFore', 62, far, { open: true }), part('fFore', 62, { ...fc, y: 217 + (fc.y - 217) * g.fs, h: fc.h * g.fs }, { shut: true }), ...(await dyed(t, ['nFore', 'fFore'])).filter((q) => !q.hold)); },
    boots: async (t) => { const [l, r] = await Promise.all([load(T[t].dir + (T[t].pair ? 'boots_r.png' : 'boots_l.png')), load(T[t].dir + 'boots_r.png')]);
      const c = T[t], fl = c.toeL === 'L', fr = c.toeR === 'L', nk = [131, 430], na = [116, 612], fk = [266, 430], fa = [281, 612], foot = (b, a) => (c.cuff ? trimTo(face34(b, () => c.turn[0], (y) => c.turn[1] - (c.turn[1] - c.turn[0]) * Math.min(1, Math.max(0, (y - 600) / 60))), c.cuff.map(([x, y]) => [x + a[0] - na[0], y])) : b), slim = (b, k, a) => (c.knee && !c.turn ? slimKnee(b, k, a, c.knee) : c.knee ? face34(slimKnee(b, k, a, c.knee), () => c.turn[0], () => c.turn[1], (y) => 7 * Math.exp(-(((y - 425) / 38) ** 2))) : b);
      return list(part('nFoot', c.cuff ? 35.6 : 32, foot(boot(r, c.bootR, nk, na, c.u, fr, true, c.cuff), na), { cuff: c.cuff }), part('nShin', 35, slim(boot(r, c.bootR, nk, na, c.u, fr, false, c.cuff), nk, na)),
        part('fFoot', c.cuff ? 25.6 : 22, foot(boot(l, c.bootL, fk, fa, c.u, fl, true, c.cuff), fa), { cuff: c.cuff }), part('fShin', 25, slim(boot(l, c.bootL, fk, fa, c.u, fl, false, c.cuff), fk, fa)), ...await dyed(t, ['nShin', 'fShin', 'nKnee', 'fKnee'])); },
    mantle: async (t) => { const im = await load(T[t].dir + 'mantle.png');
      return [{ bone: 'cape', z: 0, tex: { canvas: im, x: -5, y: 70, w: 407, h: 480 } }]; },
    shield: async (t) => { const s = SHIELD[t], im = await load(s.src), c = crop(im, 0, 0, 1), k = s.h / c.h;
      return [{ bone: 'shield', z: 64, tex: { canvas: c.canvas, x: -c.w * k / 2, y: -s.h / 2, w: c.w * k, h: s.h } }]; },
    weapon: async (t) => { // dinormalisasi: gagang = (0,0), bilah madhep +x
      const s = WEAPON[t], im = await load(s.src), [gx, gy] = s.grip, [tx, ty] = s.tip;
      const k = s.len / Math.hypot(tx - gx, ty - gy), a = Math.atan2(ty - gy, tx - gx), M = 1.5, c = mk(620 * M, 420 * M), x = c.getContext('2d', { willReadFrequently: true });
      x.imageSmoothingQuality = 'high'; x.setTransform(M, 0, 0, M, 130 * M, 210 * M); if (s.haft) { // gambare ora duwe gagang (utawa mung sak kawat): gawe gagang gulungan ben ana sing digegem
        const [a0, a1, col] = s.haft, g = x.createLinearGradient(0, -8, 0, 8); g.addColorStop(0, '#6b625c'); g.addColorStop(0.35, '#3a3432'); g.addColorStop(1, '#0e0c0d'); x.fillStyle = g; x.fillRect(a0, -7.5, a1 - a0, 15);
        x.strokeStyle = 'rgba(0,0,0,.65)'; x.lineWidth = 1.6; for (let i = a0 + 5; i < a1; i += 7) { x.beginPath(); x.moveTo(i, -7.5); x.lineTo(i + 3, 7.5); x.stroke(); }
        const h = x.createLinearGradient(0, -10, 0, 10); h.addColorStop(0, '#fff'); h.addColorStop(0.3, col); h.addColorStop(1, '#1c2230'); x.fillStyle = h;
        for (const c of [a0, a1 - 12]) x.fillRect(c, -9.5, 7, 19); x.beginPath(); x.moveTo(a0, -9.5); x.lineTo(a0 - 11, -6); x.lineTo(a0 - 19, 0); x.lineTo(a0 - 11, 6); x.lineTo(a0, 9.5); x.fill();
      }
      if (s.flip) x.scale(1, -1);
      x.scale(1, s.fat || 1); x.rotate(-a); x.scale(k, k); x.translate(-gx, -gy); full(x, im);
      return [{ bone: 'weapon', z: 74, len: s.len, tex: crop(c, -130, -210, M) }]; },
  };

  window.ArcadeGear = {
    AXIS, CATALOG, CLASSES, kindOf, canEquip, SLOTS: Object.keys(CATALOG), load, body,
    /** Part kanggo siji slot; slot kosong bali menyang awak asli. */
    async parts(slot, id) {
      if (id === 'none') return (await body())[slot] || [];
      return memo(slot + ':' + id, () => build[slot](id));
    },
  };
})();
