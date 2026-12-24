/* ARCADE RIG — koreografi. Kabeh wektu = frame 60fps, kabeh sudut = derajat donya:
 * 0 = mudhun, 90 = maju (menyang mungsuh), 180 = munggah, negatif = mburi.
 * hx,hy  geser pinggul (hy + = ndhodhok)     lean  mbungkuk maju     yaw/hyaw puteran semu dada/pinggul
 * nu,nf  lengen ndhuwur/ngisor tangan pedang  w  sudut pedang        fu,ff tangan tameng
 * nx,ny,na / fx,fy,fa  telapak mburi / ngarep (x, angkat, sudut)     ry  mabur (negatif = munggah)
 * pl  bidang ayunan tangan & senjata: 0 = tegak (munggah-mudhun), 82 = mendatar. Neng bidang mendatar w 0 = madhep kamera, 90 = maju, 180 = adoh
 * rl  bidange dimiringke (+ = sisih ngarep mudhun), kanggo sabetan serong
 * e   sisih landhep (1 / -1), nyebrang 0 = gagang muter neng tangan
 * two tangan tameng melu nyekel gagang (0..1, mung yen ora nganggo tameng)
 * gs,tw  panggonan tangan cedhak / adoh neng gagang (gaman loro tangan; 0 = gagang asli, + = menyang pucuk)
 * ty  geseran tangan adoh metu saka garis gagang (laras bedhil)
 * sp  puteran sak awak wutuh (+ = guling maju, - = salto mundur); jurus nembak: fire = frame metu peluru, path = [frame, geser saka omah, true = mundur saka panggonane saiki]
 * ns  tangan mbesar nyedhaki kamera           ws  dawane pedang (smear)   head  sudut sirah */
(function () {
  /* PATOKAN SIKIL kabeh stance (referensi Qwen 1, T1, K1, B1): kuda-kuda amba, dengkul ngarep nekuk, sikil mburi mancal adoh.
   * Gaman mung ngowahi awak & tangan. Gear manut sikil iki, dudu suwalike. */
  const LEGS = { hx: 4, hy: 98, hyaw: 30, nx: -258, ny: 0, na: 0, fx: 186, fy: 0, fa: 0 };
  const GUARD = { ...LEGS, lean: 7, yaw: 30, head: -2, nu: -50, nf: -50, w: -40, fu: 66, ff: 88, ry: 0, ns: 1, ws: 1, two: 0, e: 1, ne: 1, fo: 0, pl: 0, rl: 0, li: 0, sp: 0, gs: 0, tw: 96, ty: 0 };
  /** Lakon kepental: ngglewang, gebruk, mantul, ngglethak, lungguh, jengkeng, ngadeg. */
  const tumble = (G) => {
    const q = (o) => ({ ...G, ne: 1, fo: 0, ws: 1, two: 0, yaw: 24, hyaw: 24, ...o }), lie = (o) => q({ li: 1, lean: -88, hy: 366, hx: -60, head: 6, nu: 76, nf: 86, w: 92, fu: -96, ff: -84, nx: 300, ny: -8, na: -62, fx: 250, fy: -8, fa: -66, ...o });
    return { name: 'Knockdown', key: 'H', gap: null, hit: [24], len: 156, cancel: 99, enemyHits: 'hurt', stop: 10, shake: 14, zoom: 1.04, thud: [44, 56], knock: [24, 46, 120, 104, 140], fast: [24, 60],
      keys: [
        [24, G, 'lin'],
        [28, q({ hx: -50, hy: 60, ry: -40, lean: -36, li: 0.3, yaw: 0, hyaw: 6, head: 30, nu: 56, nf: 96, w: 60, fu: 84, ff: 112, nx: -40, ny: 10, na: -10, fx: 120, fy: 40, fa: -30 }), 'out'],
        [36, q({ hx: -60, hy: 190, ry: -110, lean: -66, li: 0.8, head: 22, nu: 84, nf: 116, w: 100, fu: 100, ff: 126, nx: 130, ny: 20, na: -40, fx: 210, fy: 90, fa: -60 }), 'io'],
        [44, lie({ lean: -84, hy: 372, head: 20, nu: 118, nf: 138, w: 120, fu: 130, ff: 150, nx: 190, ny: 150, na: -80, fx: 220, fy: 210, fa: -90 }), 'in'],
        [50, lie({ lean: -96, hy: 326, head: -8, nu: 92, nf: 100, w: 98, fu: -140, ff: -120, nx: 280, ny: 60, na: -66, fx: 260, fy: 110, fa: -76 }), 'out'],
        [56, lie({ lean: -88, hy: 370, head: 10, nu: 80, nf: 84, w: 90, fu: -104, ff: -80, nx: 300, ny: 10, fx: 240, fy: 40 }), 'in'],
        [62, lie({ hy: 364, head: 2, nx: 300, fx: 210 }), 'out'],
        [84, lie({ head: 5, fx: 200, fy: -4 }), 'io'],
        [91, q({ li: 0.85, lean: -66, hy: 362, hx: -56, head: 20, nu: 14, nf: 96, w: 90, fu: -20, ff: 30, nx: 230, na: -34, fx: 160, fa: -30 }), 'io'],
        [98, q({ li: 0.7, lean: -46, hy: 356, hx: -50, head: 26, nu: -78, nf: -26, w: 86, fu: 40, ff: 84, nx: 170, na: -8, fx: 130, fa: 0 }), 'io'],
        [112, q({ li: 0.2, lean: 22, hy: 262, hx: -10, head: -4, nu: 34, nf: 74, w: 46, fu: 40, ff: 96, nx: -90, na: 26, ny: 14, fx: 100 }), 'io'],
        [122, q({ lean: 26, hy: 236, hx: -6, head: -14, nu: 34, nf: 72, w: 48, fu: 36, ff: 96, nx: -100, na: 24, ny: 12, fx: 100 }), 'io'],
        [138, q({ lean: 14, hy: 84, head: -6, nu: -10, nf: 50, w: 100, fu: 38, ff: 104, yaw: 40, hyaw: 30 }), 'io'],
        [156, G, 'io']] };
  };
  // key: [frame, pose, ease] ; ease = carane TEKAN menyang key iki
  const swordMoves = (GUARD, shield) => { const g = (o) => ({ ...GUARD, ...o });
  const MOVES = {
    light: { name: 'Quick Slash', key: 'J', gap: 520, hit: [8], active: [7, 11], len: 27, cancel: 12, trail: [4, 12], stop: 6, dmg: 980, push: 26, shake: 7, zoom: 1.05,
      keys: [
        [4, g({ hx: -34, hy: 66, lean: -8, yaw: -4, hyaw: 8, head: 6, nu: -78, nf: 38, w: 208, fu: 62, ff: 112, fx: 110 }), 'out'],
        [8, g({ hx: 46, hy: 92, lean: 18, yaw: 58, hyaw: 40, head: -8, nu: 80, nf: 88, w: 96, fu: -10, ff: 62, nx: -158, na: 14, ny: 10, fx: 172, ns: 1.12, ws: 1.12 }), 'in'],
        [12, g({ hx: 54, hy: 98, lean: 24, yaw: 66, hyaw: 44, head: -12, nu: 44, nf: 50, w: 14, fu: -26, ff: 44, nx: -158, na: 16, ny: 12, fx: 172, ns: 1.08 }), 'out'],
        [18, g({ hx: 50, hy: 94, lean: 21, yaw: 60, hyaw: 42, head: -10, nu: 40, nf: 48, w: 4, fu: -20, ff: 50, nx: -158, na: 14, ny: 10, fx: 172, ns: 1.05 }), 'out'],
        [27, GUARD, 'io']] },
    medium: { name: 'Rising Slash', key: 'K', gap: 480, hit: [11], active: [9, 14], len: 36, cancel: 16, trail: [6, 16], stop: 8, dmg: 1240, push: 14, lift: true, shake: 10, zoom: 1.08,
      keys: [
        [6, g({ hx: 6, hy: 128, lean: 32, yaw: 14, hyaw: 20, head: -16, nu: -46, nf: -6, w: -52, fu: 30, ff: 92, nx: -150, na: 14, ny: 10, fx: 150 }), 'out'],
        [11, g({ hx: 52, hy: 62, lean: 6, yaw: 62, hyaw: 46, head: 2, nu: 96, nf: 112, w: 112, fu: -34, ff: 26, nx: -140, na: 26, ny: 24, fx: 150, ns: 1.14, ws: 1.15 }), 'in'],
        [15, g({ hx: 50, hy: 8, lean: -14, yaw: 40, hyaw: 40, head: 12, nu: 158, nf: 176, w: 208, fu: -48, ff: 10, nx: -92, na: 34, ny: 34, fx: 130, ns: 1.08 }), 'out'],
        [24, g({ hx: 44, hy: 16, lean: -15, yaw: 36, hyaw: 38, head: 12, nu: 160, nf: 180, w: 220, fu: -44, ff: 14, nx: -96, na: 32, ny: 32, fx: 130, ns: 1.05 }), 'out'],
        [36, GUARD, 'io']] },
    heavy: { name: 'Sky Cleaver', key: 'L', gap: 500, hit: [27], active: [25, 31], len: 66, cancel: 99, trail: [21, 31], stop: 13, dmg: 2400, push: 70, shake: 20, zoom: 1.2, slam: true, impact: true,
      keys: [
        [7, g({ hx: -10, hy: 136, lean: 26, yaw: 20, hyaw: 22, head: -10, nu: -20, nf: 40, w: 160, fu: 20, ff: 90, nx: -120, fx: 100 }), 'out'],
        [14, g({ hx: 0, hy: 10, ry: -100, lean: -12, yaw: 6, hyaw: 14, head: 10, nu: 176, nf: 206, w: 236, fu: 100, ff: 140, nx: -70, ny: 30, na: 40, fx: 60, fy: 70, fa: 10 }), 'out'],
        [21, g({ hx: 6, hy: 20, ry: -135, lean: -22, yaw: -8, hyaw: 8, head: 16, nu: 196, nf: 226, w: 262, fu: 108, ff: 128, nx: -96, ny: 60, na: 48, fx: 74, fy: 104, fa: -8 }), 'out'],
        [27, g({ hx: 62, hy: 146, lean: 38, yaw: 62, hyaw: 46, head: -24, nu: 74, nf: 66, w: 66, fu: -46, ff: 4, nx: -196, na: 20, ny: 14, fx: 196, ns: 1.18, ws: 1.18 }), 'in3'],
        [31, g({ hx: 66, hy: 156, lean: 44, yaw: 66, hyaw: 48, head: -28, nu: 60, nf: 54, w: 58, fu: -54, ff: -6, nx: -196, na: 22, ny: 16, fx: 196, ns: 1.14 }), 'out'],
        [50, g({ hx: 62, hy: 150, lean: 41, yaw: 62, hyaw: 46, head: -24, nu: 58, nf: 54, w: 57, fu: -48, ff: 0, nx: -196, na: 20, ny: 14, fx: 196, ns: 1.1 }), 'io'],
        [66, GUARD, 'io']] },
    special: { name: 'Rocket Thrust', key: 'U', gap: 560, hit: [25, 31, 37], active: [23, 39], len: 68, cancel: 99, trail: [22, 27], thrust: true, stop: 6, lastStop: 15, dmg: 1650, push: 34, shake: 13, zoom: 1.16, ghost: [20, 40], dark: [6, 24], impact: true,
      keys: [
        [8, g({ hx: -56, hy: 104, lean: 0, yaw: -14, hyaw: 6, head: 4, nu: -86, nf: 64, w: 92, fu: 78, ff: 98, nx: -170, fx: 104 }), 'out'],
        [21, g({ hx: -72, hy: 116, lean: -5, yaw: -22, hyaw: 2, head: 7, nu: -98, nf: 60, w: 91, fu: 82, ff: 98, nx: -176, fx: 100 }), 'io'],
        [25, g({ hx: 96, hy: 128, lean: 28, yaw: 74, hyaw: 52, head: -18, nu: 88, nf: 90, w: 90, fu: -70, ff: -40, nx: -220, na: 26, ny: 22, fx: 214, ns: 1.2, ws: 1.2 }), 'in'],
        [40, g({ hx: 108, hy: 132, lean: 31, yaw: 76, hyaw: 54, head: -20, nu: 90, nf: 90, w: 90, fu: -76, ff: -46, nx: -222, na: 28, ny: 24, fx: 214, ns: 1.18, ws: 1.1 }), 'lin'],
        [52, g({ hx: 92, hy: 124, lean: 26, yaw: 68, hyaw: 50, head: -16, nu: 80, nf: 84, w: 82, fu: -60, ff: -24, nx: -214, na: 22, ny: 18, fx: 210, ns: 1.1 }), 'io'],
        [68, GUARD, 'io']] },
    guard: { name: 'Parry', key: 'S', gap: null, hit: [24], len: 48, cancel: 99, enemyHits: 'block', stop: 7, shake: 6, zoom: 1.04,
      keys: [
        [6, g({ hx: -18, hy: 88, lean: 8, yaw: 6, hyaw: 14, head: -4, nu: -48, nf: 30, w: 118, fu: 74, ff: 122, nx: -140, fx: 100 }), 'out'],
        [24, g({ hx: -20, hy: 90, lean: 9, yaw: 4, hyaw: 14, head: -5, nu: -50, nf: 28, w: 118, fu: 76, ff: 124, nx: -140, fx: 100 }), 'lin'],
        [28, g({ hx: -44, hy: 96, lean: -6, yaw: -8, hyaw: 8, head: 6, nu: -58, nf: 20, w: 110, fu: 66, ff: 128, nx: -146, fx: 92 }), 'out'],
        [48, GUARD, 'io']] },
    hurt: { name: 'Hit Reaction', key: '', gap: null, hit: [24], len: 54, cancel: 99, enemyHits: 'hurt', stop: 8, shake: 10, zoom: 1.04,
      keys: [
        [24, GUARD, 'lin'],
        [27, g({ hx: -56, hy: 64, lean: -28, yaw: -6, hyaw: 6, head: -20, nu: 24, nf: 76, w: 40, fu: 74, ff: 126, nx: -126, fx: 70, fa: -18, fy: 12 }), 'out'],
        [38, g({ hx: -44, hy: 84, lean: -16, yaw: 6, hyaw: 10, head: -8, nu: -10, nf: 48, w: 70, fu: 56, ff: 112, nx: -130, fx: 80 }), 'io'],
        [54, GUARD, 'io']] },
    fall: tumble(GUARD),
    hop: { name: 'Step Back', key: '', gap: null, hit: [], len: 22, cancel: 0, home: true,
      keys: [
        [4, g({ hy: 92, lean: 14 }), 'out'],
        [11, g({ hy: 30, ry: -46, lean: 12, nx: -70, ny: 26, na: 24, fx: 66, fy: 26, fa: 16, nu: -10, fu: 54 }), 'out'],
        [17, g({ hy: 96, lean: 10 }), 'in'],
        [22, GUARD, 'io']] },
    // Uji kelenturan rig tanpa attack
    flex: { name: 'Joint Test', key: '', gap: null, hit: [], len: 250, cancel: 0,
      keys: [
        [30, g({ yaw: -55, hyaw: -30, nu: -60, nf: 20, w: 60, fu: 60, ff: 100 }), 'io'],
        [70, g({ yaw: 65, hyaw: 45, nu: 60, nf: 120, w: 170, fu: -20, ff: 50 }), 'io'],
        [105, g({ hy: 170, lean: 30, nx: -170, fx: 170, nu: -50, nf: 60, w: 130 }), 'io'],
        [140, g({ hy: 0, lean: -20, nu: 170, nf: 190, w: 180, fu: 150, ff: 170, nx: -50, fx: 60 }), 'io'],
        [180, g({ hy: 20, lean: -14, yaw: 20, fx: 190, fy: 230, fa: -40, nx: -30, nu: -60, nf: 40, w: 110 }), 'io'],
        [215, g({ hy: 90, lean: 24, yaw: 60, nu: 88, nf: 92, w: 90, fx: 170, nx: -170 }), 'io'],
        [250, GUARD, 'io']] },
  };
  if (shield) MOVES.guard = { ...MOVES.guard, name: 'Shield Block', keys: [ // T3: tameng nutupi rai & dhadha, pedhang neng mburi
    [6, g({ hx: -10, hy: 132, lean: 10, head: -6, nu: -34, nf: -8, w: -34, fu: 22, ff: 142 }), 'out'], [24, g({ hx: -12, hy: 134, lean: 11, head: -6, nu: -34, nf: -8, w: -34, fu: 24, ff: 144 }), 'lin'],
    [28, g({ hx: -38, hy: 140, lean: -3, head: 4, nu: -42, nf: -14, w: -40, fu: 14, ff: 146 }), 'out'], [48, GUARD, 'io']] };
  return MOVES; };

  /* ---------- SABETAN MENYAMPING: awak muter, bilah nyebrang ngarep kamera ----------
   * o: G kuda-kuda, t skala wektu, n/k jeneng & tombol, d damage. Key +0.001 = sudut w dibungkus 360 (ora obah). */
  const sideways = (G, { t, n, d, stop, push, gap }) => {
    const q = (o) => ({ ...G, ne: 1, fo: 0, ws: 1, gs: G.gs && 20, ...o }), F = (f) => Math.round(f * t);
    const go = (a, b, c) => ({ gap, hit: [F(a)], active: [F(a) - 1, F(b)], len: F(c), cancel: F(b) + 1, stop, zoom: 1.08 });
    const wind = { hx: -44, hy: 92, lean: 2, yaw: -6, hyaw: 10, head: 4, nu: -84, nf: -66, fu: 66, ff: 104, nx: -150, fx: 112, e: 1, two: 0 }; // tangan kiwa ucul pas ancang-ancang
    const cut = { hx: 48, hy: 108, lean: 14, yaw: 64, hyaw: 46, head: -8, nu: 62, nf: 72, fu: -10, ff: 60, nx: -170, na: 16, ny: 12, fx: 180, ws: 1.1, e: 1 };
    const over = { hx: 64, hy: 116, lean: 20, yaw: 124, hyaw: 64, head: -12, nu: 104, nf: 128, fu: -44, ff: 10, nx: -178, na: 24, ny: 18, fx: 184, e: 1 };
    return {
      side: { name: n[0], key: 'I', ...go(9, 14, 34), trail: [F(6), F(14)], dmg: d, push, shake: 10,
        keys: [[F(6), q({ ...wind, w: 262, pl: 82, rl: 12 }), 'out'], [F(6) + 0.001, q({ ...wind, w: -98, pl: 82, rl: 12 }), 'lin'],
          [F(9), q({ ...cut, w: 66, pl: 82, rl: 12 }), 'in'], [F(14), q({ ...over, w: 138, pl: 82, rl: 12 }), 'out'], [F(22), q({ ...over, yaw: 118, w: 146, pl: 80, rl: 12 }), 'io'], [F(34), G, 'io']] },
      back: { name: n[1], key: 'O', ...go(9, 14, 34), trail: [F(5), F(14)], dmg: d * 1.1, push, shake: 11,
        keys: [[F(5), q({ ...over, hx: 20, w: 154, yaw: 116, pl: 82, rl: -8, e: -1 }), 'out'],
          [F(9), q({ ...cut, nu: 84, nf: 88, w: 84, yaw: 58, pl: 82, rl: -8, e: -1 }), 'in'], [F(14), q({ hx: 40, hy: 96, lean: 2, yaw: -4, hyaw: 14, head: 6, nu: -24, nf: -30, w: -58, fu: 60, ff: 110, nx: -160, na: 12, ny: 8, fx: 178, pl: 82, rl: -10, e: -1, two: 0 }), 'out'],
          [F(22), q({ hx: 36, hy: 92, lean: 1, yaw: -2, hyaw: 14, head: 6, nu: -28, nf: -32, w: -64, fu: 58, ff: 110, nx: -160, na: 10, ny: 6, fx: 178, pl: 80, rl: -10, e: -1, two: 0 }), 'io'], [F(34), G, 'io']] },
      diag: { name: n[2], key: 'P', ...go(11, 16, 42), trail: [F(8), F(16)], dmg: d * 1.35, push: push * 1.4, shake: 14,
        keys: [[F(8), q({ ...wind, hy: 40, lean: -14, w: 262, pl: 76, rl: 36 }), 'out'], [F(8) + 0.001, q({ ...wind, hy: 40, lean: -14, w: -98, pl: 76, rl: 36 }), 'lin'],
          [F(11), q({ ...cut, hy: 120, lean: 24, w: 62, pl: 76, rl: 32 }), 'in3'], [F(16), q({ ...over, hy: 146, lean: 36, yaw: 112, head: -24, nu: 92, nf: 104, w: 128, pl: 76, rl: 32 }), 'out'], [F(27), q({ ...over, hy: 142, lean: 34, yaw: 108, head: -22, nu: 92, nf: 106, w: 134, pl: 74, rl: 32 }), 'io'], [F(42), G, 'io']] },
    };
  };
  const sword = (G, shield) => ({ guard: G, moves: Object.assign(swordMoves(G, shield), sideways(G, { t: 1, n: ['Side Slash', 'Back Slash', 'Diagonal Slash'], d: 1100, stop: 7, push: 30, gap: 500 })) });
  const SWORD = sword(GUARD), MOVES = SWORD.moves, SHIELD = sword({ ...GUARD, fu: 42, ff: 124 }, true); // T1: tangan ngarep nyekel tameng

  /* ---------- KAPAK: abot, ancang-ancang dawa, hitstop gedhe ---------- */
  const AXE = { ...GUARD, lean: 9, yaw: 28, nu: -40, nf: 182, ne: 0.6, fo: 0.8, w: -131, ws: 1.18, two: 1, e: -1, gs: 145, tw: -66 }; // K2: kapak diangkat neng pundhak, kepelan cedhak sirah kapak, tangan ngarep neng pucuk gagang
  const a = (o) => ({ ...AXE, ne: 1, fo: 0, ws: 1, gs: 20, tw: -55, ...o }); // pas ngayun tangane mlorot nyedhaki pucuk gagang
  const AXE_MOVES = {
    ...MOVES,
    light: { name: 'Axe Swing', key: 'J', gap: 455, hit: [13], active: [11, 17], len: 42, cancel: 20, trail: [9, 19], stop: 10, dmg: 1560, push: 44, shake: 12, zoom: 1.08,
      keys: [
        [9, a({ hx: -48, hy: 84, lean: -14, yaw: -6, hyaw: 8, head: 8, nu: -66, nf: 176, ne: 0.75, gs: 60, w: 240, fu: 70, ff: 112, nx: -140, fx: 100 }), 'out'],
        [13, a({ hx: 58, hy: 108, lean: 24, yaw: 64, hyaw: 46, head: -10, nu: 72, nf: 84, w: 90, fu: 10, ff: 60, nx: -172, na: 16, ny: 12, fx: 184, ns: 1.14, ws: 1.1 }), 'in3'],
        [19, a({ hx: 66, hy: 112, lean: 33, yaw: 74, hyaw: 50, head: -20, nu: -4, nf: 2, w: -62, fu: -30, ff: 30, nx: -176, na: 20, ny: 14, fx: 184, ns: 1.08 }), 'out'],
        [28, a({ hx: 62, hy: 110, lean: 31, yaw: 70, hyaw: 48, head: -17, nu: -8, nf: -2, w: -70, fu: -26, ff: 34, nx: -176, na: 18, ny: 12, fx: 184, ns: 1.05 }), 'io'],
        [42, AXE, 'io']] },
    medium: { name: 'Mountain Lifter', key: 'K', gap: 430, hit: [17], active: [15, 21], len: 54, cancel: 26, trail: [12, 23], stop: 12, dmg: 2050, push: 24, lift: true, shake: 15, zoom: 1.1,
      keys: [
        [12, a({ e: 1, hx: -6, hy: 142, lean: 36, yaw: 6, hyaw: 16, head: -20, nu: -52, nf: -34, w: -84, fu: 26, ff: 70, nx: -164, na: 14, ny: 10, fx: 150 }), 'out'],
        [17, a({ e: 1, hx: 56, hy: 74, lean: 6, yaw: 64, hyaw: 46, head: 2, nu: 82, nf: 98, w: 96, fu: 0, ff: 60, nx: -156, na: 24, ny: 20, fx: 160, ns: 1.16, ws: 1.12 }), 'in3'],
        [23, a({ e: 1, hx: 48, hy: 8, lean: -20, yaw: 40, hyaw: 40, head: 16, nu: 150, nf: 172, w: 214, fu: 96, ff: 130, nx: -98, na: 34, ny: 34, fx: 132, ns: 1.08 }), 'out'],
        [36, a({ e: 1, hx: 40, hy: 18, lean: -22, yaw: 36, hyaw: 38, head: 16, nu: 154, nf: 180, w: 228, fu: 100, ff: 134, nx: -104, na: 30, ny: 30, fx: 132, ns: 1.05 }), 'io'],
        [54, AXE, 'io']] },
    heavy: { name: 'Skyfall', key: 'L', gap: 440, hit: [34], active: [32, 38], len: 86, cancel: 99, trail: [29, 38], stop: 18, dmg: 3900, push: 96, shake: 30, zoom: 1.24, slam: true, impact: true,
      keys: [
        [10, a({ hx: -18, hy: 150, lean: 28, yaw: 18, hyaw: 20, head: -12, nu: -30, nf: 30, w: 176, fu: 20, ff: 80, nx: -134, fx: 108 }), 'out'],
        [20, a({ hx: 0, hy: 10, ry: -84, lean: -16, yaw: 6, hyaw: 14, head: 12, nu: 168, nf: 196, w: 236, fu: 130, ff: 170, nx: -76, ny: 34, na: 40, fx: 62, fy: 76, fa: 10 }), 'out'],
        [29, a({ hx: 6, hy: 18, ry: -112, lean: -30, yaw: -6, hyaw: 8, head: 22, nu: 190, nf: 222, w: 276, fu: 150, ff: 190, nx: -104, ny: 66, na: 48, fx: 80, fy: 112, fa: -8 }), 'io'],
        [34, a({ hx: 66, hy: 162, lean: 42, yaw: 62, hyaw: 46, head: -28, nu: 70, nf: 62, w: 62, fu: 10, ff: 40, nx: -204, na: 20, ny: 14, fx: 200, ns: 1.2, ws: 1.15 }), 'in3'],
        [38, a({ hx: 72, hy: 174, lean: 50, yaw: 66, hyaw: 48, head: -34, nu: 54, nf: 50, w: 52, fu: -4, ff: 30, nx: -204, na: 22, ny: 16, fx: 200, ns: 1.15 }), 'out'],
        [64, a({ hx: 68, hy: 168, lean: 47, yaw: 62, hyaw: 46, head: -30, nu: 52, nf: 50, w: 52, fu: 0, ff: 34, nx: -204, na: 20, ny: 14, fx: 200, ns: 1.1 }), 'io'],
        [86, AXE, 'io']] },
    special: { name: 'Axe Tempest', key: 'U', gap: 440, hit: [20, 35, 52], active: [18, 56], len: 92, cancel: 99, trail: [16, 56], stop: 8, lastStop: 20, dmg: 2700, push: 52, shake: 18, zoom: 1.16, ghost: [14, 56], dark: [4, 18], impact: true,
      keys: [
        [15, a({ hx: -58, hy: 98, lean: -18, yaw: -18, hyaw: 2, head: 10, nu: -74, nf: 178, ne: 0.75, gs: 60, w: 246, fu: 78, ff: 116, nx: -168, fx: 100 }), 'out'],
        [20, a({ hx: 60, hy: 112, lean: 22, yaw: 64, hyaw: 46, head: -10, nu: 74, nf: 86, w: 92, fu: 10, ff: 60, nx: -182, na: 18, ny: 14, fx: 190, ns: 1.16, ws: 1.12 }), 'in3'],
        [26, a({ hx: 66, hy: 132, lean: 34, yaw: 72, hyaw: 50, head: -20, nu: 10, nf: 14, w: -40, fu: -20, ff: 30, nx: -182, na: 20, ny: 14, fx: 190, ns: 1.06 }), 'out'],
        [30, a({ e: 1, hx: 60, hy: 140, lean: 32, yaw: 44, hyaw: 40, head: -18, nu: -30, nf: -20, w: -76, fu: 0, ff: 40, nx: -182, na: 20, ny: 14, fx: 190 }), 'io'],
        [35, a({ e: 1, hx: 78, hy: 84, lean: 6, yaw: 66, hyaw: 48, head: 2, nu: 82, nf: 98, w: 98, fu: 0, ff: 60, nx: -170, na: 24, ny: 20, fx: 190, ns: 1.18, ws: 1.14 }), 'in3'],
        [45, a({ hx: 48, hy: 16, lean: -28, yaw: 6, hyaw: 24, head: 20, nu: 184, nf: 214, w: 266, fu: 140, ff: 180, nx: -110, na: 32, ny: 32, fx: 168 }), 'out'],
        [52, a({ hx: 88, hy: 166, lean: 42, yaw: 66, hyaw: 50, head: -28, nu: 70, nf: 62, w: 62, fu: 8, ff: 40, nx: -206, na: 20, ny: 14, fx: 212, ns: 1.22, ws: 1.18 }), 'in3'],
        [56, a({ hx: 92, hy: 176, lean: 49, yaw: 68, hyaw: 50, head: -33, nu: 54, nf: 50, w: 52, fu: -4, ff: 30, nx: -206, na: 22, ny: 16, fx: 212, ns: 1.16 }), 'out'],
        [72, a({ hx: 86, hy: 170, lean: 46, yaw: 64, hyaw: 48, head: -30, nu: 52, nf: 50, w: 52, fu: 0, ff: 34, nx: -206, na: 20, ny: 14, fx: 212, ns: 1.1 }), 'io'],
        [92, AXE, 'io']] },
    guard: { ...MOVES.guard, name: 'Shaft Guard', stop: 9, // gagang dipalangake, awak mung kegeser sithik
      keys: [
        [7, a({ hx: -10, hy: 104, lean: 10, yaw: 28, hyaw: 24, head: -4, nu: 18, nf: 74, w: 172, fu: 62, ff: 116, nx: -156, fx: 122 }), 'out'],
        [24, a({ hx: -12, hy: 106, lean: 11, yaw: 26, hyaw: 24, head: -5, nu: 20, nf: 72, w: 172, fu: 62, ff: 116, nx: -156, fx: 122 }), 'lin'],
        [28, a({ hx: -24, hy: 112, lean: 4, yaw: 20, hyaw: 20, head: 2, nu: 8, nf: 70, w: 180, fu: 58, ff: 120, nx: -158, fx: 118 }), 'out'],
        [48, AXE, 'io']] },
    hurt: { ...MOVES.hurt, keys: [
      [24, AXE, 'lin'],
      [27, a({ hx: -48, hy: 70, lean: -24, yaw: 0, hyaw: 10, head: -18, nu: 10, nf: 70, w: 120, fu: 70, ff: 120, nx: -134, fx: 80, fa: -14, fy: 10, two: 0.3 }), 'out'],
      [38, a({ hx: -38, hy: 86, lean: -12, yaw: 14, hyaw: 16, head: -8, nu: -16, nf: 58, w: 138, nx: -136, fx: 90 }), 'io'], [54, AXE, 'io']] },
    fall: tumble(AXE),
    hop: { ...MOVES.hop, len: 26, keys: [
      [5, a({ hy: 104, lean: 18 }), 'out'], [13, a({ hy: 36, ry: -30, lean: 14, nx: -78, ny: 22, na: 20, fx: 72, fy: 22, fa: 14 }), 'out'], [19, a({ hy: 112, lean: 14 }), 'in'], [26, AXE, 'io']] },
  };
  Object.assign(AXE_MOVES, sideways(AXE, { t: 1.45, n: ['Axe Sweep', 'Reverse Sweep', 'Diagonal Chop'], d: 1700, stop: 11, push: 48, gap: 450 }));
  /* ---------- BEDHIL: kuda-kuda B1, jurus saka 8 panel gunner Qwen (njaga jarak, mlayu, lompat, ngindar) ---------- */
  const GUN = { ...GUARD, lean: 5, nu: -42, nf: 58, w: 88, two: 1, e: -1, gs: 0, tw: 122, ty: -28 };
  const b = (o) => ({ ...GUN, ...o });
  // B: bedhil diangkat sak pundhak, kabeh pose nembak mangkat saka kene
  const B = b({ hx: 0, hy: 104, lean: 4, yaw: 34, head: 2, nu: 16, nf: 96, w: 87 }), s = (o) => ({ ...B, ...o });
  // bal: awak nglinting, dengkul nempel dhadha, bedhil dikekep neng dhadha
  const ball = (o) => b({ hy: 286, lean: 80, li: 1, head: 34, yaw: 24, hyaw: 24, nu: 66, nf: -20, w: 142, ws: 0.72, two: 1, nx: 40, ny: 6, na: 30, fx: 66, fy: 14, fa: 20, ...o });
  const RUN = 7, stride = (base, lift, fwd) => (i) => { // siji langkah: sikil gantian ngarep/mburi, awak munggah pas mabur
    const a = i % 2 === 0, back = { x: fwd ? -236 : -210, y: 34, a: 40 }, front = fwd ? { x: 58, y: 128, a: 42 } : { x: 176, y: 40, a: -22 };
    const [n, f] = a ? [back, front] : [front, back];
    return { ...base, hy: 62, ry: -lift, nx: n.x - (a ? 0 : 34), ny: n.y, na: n.a, fx: f.x + (a ? 0 : 34), fy: f.y, fa: f.a, yaw: base.yaw + (a ? -4 : 5) };
  };
  const pass = (base) => ({ ...base, hy: 84, ry: 0, nx: -70, ny: 4, na: 6, fx: 50, fy: 34, fa: 14 }); // sikil simpangan neng ngisor awak
  const gait = (base, n, fwd, from = 0) => Array.from({ length: n }, (_, i) => [[from + i * 2 * RUN + RUN, stride(base, 16, fwd)(i), 'io'], [from + (i + 1) * 2 * RUN, pass(base), 'io']]).flat();
  const go = { gap: 800, cancel: 99, stop: 3, push: 16, shake: 5, zoom: 1.03, travel: 4 };
  const shoot = (fire, o) => ({ ...go, fire, hit: fire.map((f) => f + (o.travel || go.travel)), active: [fire[0], fire[fire.length - 1] + 4], ...o });
  const GUN_MOVES = { fall: tumble(GUN), flex: MOVES.flex,
    // panel 1: kuda-kuda, rong peluru cepet
    light: shoot([9, 16], { name: 'Quick Shot', key: 'J', len: 36, cancel: 21, dmg: 900, path: [[36, null]], keys: [[7, B, 'out'], [22, B, 'lin'], [36, GUN, 'io']] }),
    // panel 2: mlayu maju karo nembak
    side: shoot([10, 21, 32], { name: 'Run and Gun', key: 'I', len: 56, cancel: 38, dmg: 1000, slide: [38, 48], path: [[6, -60], [36, 115], [46, 150, false, 'out'], [56, 150]], keys: [...gait(s({ hx: 14, lean: 25, head: -16, nu: 30, nf: 98, w: 86 }), 3, true).slice(0, -1), [41, s({ hx: -20, hy: 178, lean: -4, head: 6, nx: -262, fx: 226, fa: -10, fy: 4 }), 'out'], [48, s({ hx: -14, hy: 170, lean: 2, nx: -262, fx: 220 }), 'out'], [56, GUN, 'io']] }),
    // panel 3: dash mundur sniper (referensi Qwen 8 panel): ndhodhok, njejak, mabur njengkang sikil neng ngarep, nembak neng dhuwur, nglinting, mendarat sikil dawa, ngesot cendhek, jengkeng mbidik
    back: shoot([18, 25, 48], { name: 'Retreat Shot', key: 'O', len: 62, cancel: 52, dmg: 1000, zoom: 0.95, burst: [9, 37], ghost: [8, 44], slide: [37, 52], sparks: [37, 50], land: 36,
      path: [[6, null], [11, -60, true, 'in'], [20, -215, true, 'lin'], [28, -275, true, 'lin'], [36, -335, true, 'lin'], [52, -390, true, 'out'], [62, -390, true]],
      keys: [[6, s({ hx: 40, hy: 232, lean: 36, head: -18, nu: 6, nf: 70, w: 80, nx: -230, na: 34, ny: 18, fx: 170 }), 'out'],
        [11, s({ hx: -90, hy: 112, lean: -30, li: 0.5, head: 20, nu: 52, nf: 116, w: 92, nx: -310, ny: 10, na: 26, fx: 270, fa: 10 }), 'out'],
        [17, s({ hx: -60, hy: 60, ry: -120, lean: -52, li: 0.95, head: 36, nu: 74, nf: 120, w: 90, nx: 260, ny: 70, na: -36, fx: 330, fy: 150, fa: -40 }), 'out'],
        [25, s({ hx: -60, hy: 60, ry: -150, lean: -60, li: 1, head: 42, nu: 80, nf: 122, w: 90, nx: 330, ny: 110, na: -44, fx: 190, fy: 130, fa: 16 }), 'io'],
        [29, s({ hx: -60, hy: 60, ry: -140, lean: -48, li: 0.95, head: 34, nu: 68, nf: 116, w: 90, nx: 290, ny: 60, na: -34, fx: 250, fy: 150, fa: -10 }), 'lin'],
        [33, s({ hx: -50, hy: 84, ry: -84, lean: 14, li: 0.5, head: -4, nu: 24, nf: 92, w: 84, nx: -200, ny: 96, na: 56, fx: 250, fy: 56, fa: -22 }), 'io'],
        [37, s({ hx: -90, hy: 206, lean: -4, head: 6, nx: -250, ny: 0, na: 16, fx: 280, fy: 0, fa: -18 }), 'in'],
        [42, s({ hx: -70, hy: 272, lean: 44, head: -30, nu: 34, nf: 94, w: 88, nx: -290, ny: 16, na: 40, fx: 290, fa: -16 }), 'out'],
        [52, s({ hx: -50, hy: 244, lean: 22, head: -12, nx: -286, ny: 14, na: 34, fx: 262, fa: -6 }), 'io'],
        [62, s({ hx: -30, hy: 206, lean: 16, head: -6, nx: -280, ny: 10, na: 24, fx: 226 }), 'io']] }),
    // panel 6: sliding ngisor, tembakan munggah ngangkat mungsuh
    medium: shoot([17], { name: 'Slide Shot', key: 'K', len: 52, cancel: 27, stop: 8, dmg: 1500, lift: true, shake: 10, zoom: 1.08, kick: 1.6, big: 1.4, path: [[4, -40], [18, 70], [30, 100], [52, 90]], slide: [7, 24],
      keys: [[6, s({ hy: 122, lean: 20 }), 'out'], [14, s({ hx: -20, hy: 232, lean: 12, head: -4, nu: 20, nf: 92, w: 100, nx: -250, ny: 6, na: 62, fx: 168, fa: -6 }), 'out'], [30, s({ hx: -14, hy: 236, lean: 12, head: -4, nu: 20, nf: 92, w: 102, nx: -250, ny: 6, na: 62, fx: 168, fa: 0 }), 'lin'], [40, s({ hy: 140, lean: 14 }), 'io'], [52, GUN, 'io']] }),
    // panel 7: lompat, brondong mengisor
    diag: shoot([18, 24, 30], { name: 'Jump Shot', key: 'P', len: 62, cancel: 48, dmg: 1050, shake: 7, zoom: 0.98, beam: 1, path: [[6, null], [40, -60, true], [62, -60, true]], land: 42,
      keys: [[7, s({ hy: 158, lean: 16 }), 'out'], [16, s({ hy: 40, ry: -190, lean: 12, head: -10, nu: 4, nf: 72, w: 62, nx: -84, ny: 160, na: 56, fx: 26, fy: 176, fa: 44 }), 'out'], [31, s({ hy: 40, ry: -216, lean: 14, head: -12, nu: 2, nf: 70, w: 60, nx: -90, ny: 170, na: 60, fx: 20, fy: 184, fa: 48 }), 'lin'],
        [41, s({ hy: 92, ry: -10, lean: 8, nx: -190, fx: 130, ny: 20, fy: 24 }), 'in'], [46, s({ hy: 160, lean: 16 }), 'out'], [62, GUN, 'io']] }),
    // panel 4: ngisi daya, meriam gedhe, awak kesurung mundur
    heavy: shoot([28], { name: 'Final Cannon', key: 'L', len: 78, stop: 14, dmg: 3300, push: 60, shake: 22, zoom: 1, impact: true, kick: 2.6, big: 2.4, beam: 2, travel: 3, charge: [8, 27], dark: [8, 27], path: [[28, null], [44, -95, true], [78, -95, true]], slide: [29, 42],
      keys: [[10, s({ hx: -14, hy: 124, lean: 10, nu: 6, nf: 92, w: 88 }), 'out'], [28, s({ hx: -22, hy: 136, lean: 12, nu: 4, nf: 90, w: 88 }), 'io'], [34, s({ hx: -58, hy: 158, lean: -16, head: 10, nu: 2, nf: 92, w: 91, nx: -214, fx: 214, fa: -12 }), 'out'], [52, s({ hx: -48, hy: 150, lean: -10, head: 8, nu: 4, nf: 96, w: 94, nx: -224, fx: 206, fa: -4 }), 'io'], [78, GUN, 'io']] }),
    // panel 8: salto mundur, nembak pas awak isih kewalik, terus pas mendarat
    special: shoot([7, 27, 33, 48], { name: 'Bullet Flip', key: 'U', len: 78, stop: 4, lastStop: 13, dmg: 1500, push: 34, shake: 12, zoom: 0.88, impact: true, kick: 1.5, big: 1.7, beam: 1, ray: 20, ghost: [10, 40], dark: [3, 16], land: 41, slide: [42, 54], path: [[6, null], [40, -240, true], [56, -270, true], [78, -270, true]],
      keys: [[6, s({ hy: 150, lean: 6 }), 'out'], [13, s({ hy: 30, ry: -130, lean: -14, head: 8, sp: -50, nu: 40, nf: 110, w: 100, nx: -60, ny: 40, na: 30, fx: 170, fy: 130, fa: -30 }), 'out'],
        [20, s({ hy: 30, ry: -165, lean: -8, head: 10, sp: -165, nu: 120, nf: 170, w: 170, nx: 110, ny: 150, na: -20, fx: 190, fy: 190, fa: -20 }), 'lin'],
        [27, s({ hy: 30, ry: -185, lean: -22, yaw: 14, head: -14, sp: -224, nu: 168, nf: 216, w: 226, nx: 150, ny: 120, na: 10, fx: 220, fy: 180, fa: 0 }), 'lin'],
        [33, s({ hy: 30, ry: -180, lean: -6, head: 8, sp: -292, nu: 96, nf: 158, w: 158, nx: 20, ny: 70, na: 20, fx: 130, fy: 130, fa: 0 }), 'lin'],
        [41, s({ hy: 110, ry: -6, lean: 14, sp: -360, nx: -200, fx: 150 }), 'in'], [41.001, s({ hy: 110, ry: -6, lean: 14, sp: 0, nx: -200, fx: 150 }), 'lin'],
        [46, s({ hx: 10, hy: 176, lean: 16, nx: -236, fx: 180, w: 88 }), 'out'], [56, s({ hx: -14, hy: 160, lean: 2, nx: -236, fx: 190, w: 90 }), 'out'], [78, GUN, 'io']] }),
    hop: { ...MOVES.hop, len: 24, burst: [3], ghost: [4, 16], land: 18, // bali: dash maju ngisor, sikil mbukak amba
      keys: [[3, s({ hx: -10, hy: 196, lean: 28, nx: -270, na: 24, ny: 12, fx: 200 }), 'out'], [8, s({ hx: 20, hy: 150, ry: -58, lean: 34, head: -18, nx: -286, ny: 60, na: 54, fx: 210, fy: 70, fa: -16 }), 'out'], [14, s({ hx: 20, hy: 158, ry: -40, lean: 30, head: -16, nx: -286, ny: 48, na: 48, fx: 230, fy: 36, fa: -18 }), 'lin'], [18, s({ hx: 10, hy: 196, lean: 20, head: -8, nx: -262, na: 14, ny: 8, fx: 214 }), 'in'], [24, GUN, 'io']] },
    // panel 5: gunner ora nangkis, nanging guling mundur ngadohi mungsuh
    guard: { ...MOVES.guard, name: 'Dodge Roll', hit: [22], len: 58, evade: true, stop: 0, shake: 2, ghost: [8, 32], land: 34, path: [[4, null], [34, -340, true], [58, -340, true]],
      keys: [[6, b({ hy: 186, lean: 30, nu: 20, nf: 40, w: 96, ws: 0.85 }), 'out'], [12, ball({ ry: -30, sp: -60 }), 'io'], [30, ball({ ry: -16, sp: -300 }), 'lin'],
        [36, b({ hy: 196, lean: 26, sp: -360 }), 'out'], [36.001, b({ hy: 196, lean: 26, sp: 0 }), 'lin'], [44, s({ hy: 136, lean: 8 }), 'out'], [58, GUN, 'io']] },
    hurt: { ...MOVES.hurt, keys: [[24, GUN, 'lin'], [27, b({ hx: -52, hy: 110, lean: -26, yaw: 4, head: -20, nu: -30, nf: 80, w: 112, fx: 130, fa: -16, fy: 12 }), 'out'], [38, b({ hx: -40, hy: 124, lean: -12, head: -8, w: 98 }), 'io'], [54, GUN, 'io']] } };
  /** Jenis senjata -> kuda-kuda + jurus. */
  const SETS = { sword: SWORD, shield: SHIELD, gun: { guard: GUN, moves: GUN_MOVES }, axe: { guard: AXE, moves: AXE_MOVES } };
  // langkah nyerang ora oleh luwih ciut tinimbang kuda-kuda: sikil mburi ditarik mundur, kajaba pas mabur
  for (const { guard, moves } of [SWORD, SHIELD, SETS.axe]) for (const n of ['light', 'medium', 'heavy', 'special', 'side', 'back', 'diag', 'guard', 'hurt']) {
    if (!moves[n]) continue;
    moves[n] = { ...moves[n], keys: moves[n].keys.map(([f, p, e]) => [f, p === guard || p.ry || p.nx < -215 ? p : { ...p, nx: Math.max(-232, p.nx - 48), fx: p.fx + 8 }, e]) };
  }
  window.ArcadeMoves = { GUARD, MOVES, SETS };
})();
