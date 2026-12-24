/* ARCADE RIG — lempengan 3D kaku ("action figure").
 * Saben lempengan = poligon saka gambar gear asli + kandel + pinggir miring. Ditempel kaku neng balung, ora tau melar.
 * Ruang: x,y padha karo ruang bodi 394x702 (y mudhun), z = metu menyang kamera pas awak madhep ngarep. */
(function () {
  const AXIS = 198.5;
  /* p: garis pinggir neng gambar. z: [dhuwur neng tengah, miring saben x, miring saben y]. t: kandel. b: amba pinggir miring.
   * on: 'chest' | 'pad'. Digawe sisih kiwa, sisih tengen kaca. back: digandakake neng geger. */
  const SHAPES = {
    lv1: {
      plates: [
        { on: 'pad', p: [[71, 103], [100, 116], [121, 134], [128, 158], [145, 174], [131, 186], [112, 170], [103, 156], [84, 122]], z: [16, 0.55, 0.05], t: 20 },
        { on: 'pad', p: [[62, 71], [74, 62], [147, 133], [146, 140], [137, 144], [128, 134], [98, 116], [70, 97]], z: [20, 0.6, 0], t: 15, b: 2.4 },
        { on: 'pad', p: [[75, 130], [82, 127], [90, 135], [102, 153], [102, 165], [97, 166]], z: [15, 0.8, 0], t: 8 },
        // dhadha: up = dhuwure saka kulit awak; lempengane ditekuk ngetutake lengkung dhadha (SKIN)
        { on: 'chest', p: [[132, 86], [135, 75], [141, 69], [139, 80], [147, 98], [159, 117], [154, 121], [134, 99]], up: 7, t: 5 },
        { on: 'chest', p: [[142, 76], [146, 60], [153, 48], [155, 50], [154, 82], [150, 97], [147, 97], [142, 88]], up: 10, t: 6 },
        { on: 'chest', p: [[156, 89], [175, 108], [178, 118], [173, 131], [152, 102]], up: 9, t: 7 },
        // lempengan dhadha samping: ora ana neng gambar, dadi bahane njupuk saka lempengan weteng (src: x0 y0 x1 y1)
        { on: 'chest', p: [[151, 106], [171, 125], [180, 131], [180, 150], [161, 157], [138, 146], [134, 122]], up: 4, t: 5, b: 1.8, src: [171, 205, 187, 240] },
        { on: 'chest', p: [[128, 150], [133, 146], [150, 141], [159, 158], [145, 172], [141, 166], [139, 157]], up: 4, t: 5, flat: 165, wide: 1.3 },
        { on: 'chest', p: [[122, 198], [131, 189], [162, 160], [165, 160], [173, 177], [173, 180], [140, 208], [137, 208]], up: 6, t: 8, b: 2, flat: 172, wide: 1.4 },
        { on: 'chest', p: [[179, 147], [184, 150], [189, 163], [181, 167], [177, 158]], up: 5, t: 5 },
        { on: 'chest', p: [[198.5, 110], [189, 110], [184, 122], [183, 150], [190, 164], [198.5, 165]], up: 9, t: 8, half: true, back: true },
        { on: 'chest', p: [[198.5, 166], [193, 168], [184, 163], [178, 176], [180, 183], [190, 201], [198.5, 201]], up: 8, t: 8, half: true, back: true },
        { on: 'chest', p: [[178, 193], [188, 211], [188, 252], [180, 245], [169, 202]], up: 5, t: 6, flat: 222 },
        { on: 'chest', p: [[198.5, 204], [189, 205], [189, 253], [198.5, 253]], up: 4, t: 5, half: true, back: true },
      ],
      ring: { x: AXIS, y: 60, rx: 38, ry: 27, rz: 35, h: 23 }, // gelang gulu: ring tenan
    },
    lv32: {
      plates: [
        { on: 'pad', p: [[100, 98], [122, 106], [146, 140], [141, 160], [124, 190], [112, 160], [100, 130]], z: [12, 0.5, 0], t: 10 }, // alas peteng
        { on: 'pad', p: [[90, 62], [108, 68], [121, 76], [134, 90], [146, 112], [128, 106], [112, 92], [100, 82]], z: [24, 0.45, 0], t: 14 }, // penyangga bilah ndhuwur
        { on: 'pad', p: [[41, 11], [68, 27], [86, 36], [114, 55], [125, 71], [120, 79], [108, 71], [98, 71], [80, 58], [64, 46], [56, 33]], z: [22, 0.5, 0], t: 12, b: 2 },
        { on: 'pad', p: [[68, 68], [94, 74], [103, 80], [113, 90], [128, 101], [138, 95], [146, 114], [155, 124], [163, 141], [158, 150], [147, 137], [136, 121], [122, 105], [110, 94], [92, 90]], z: [34, 0.38, 0], t: 10, b: 1.8 },
        { on: 'pad', p: [[87, 105], [101, 113], [112, 135], [108, 139], [96, 126]], z: [17, 0.5, 0], t: 7 },
        { on: 'pad', p: [[108, 116], [128, 138], [141, 151], [141, 160], [128, 163], [118, 142]], z: [29, 0.4, 0], t: 8 },
        { on: 'pad', p: [[100, 138], [114, 154], [115, 162], [112, 173]], z: [22, 0.5, 0], t: 6 },
        { on: 'chest', p: [[154, 72], [158, 70], [161, 90], [153, 98], [151, 82]], up: 9, t: 6 },
        { on: 'chest', p: [[158, 90], [165, 100], [163, 111], [154, 108]], up: 10, t: 7 },
        { on: 'chest', p: [[198.5, 127], [176, 120], [180, 134], [193, 145], [198.5, 145]], up: 5, t: 6, half: true },
        { on: 'chest', p: [[198.5, 145], [193, 145], [180, 134], [179, 137], [180, 171], [187, 177], [198.5, 181]], up: 10, t: 9, half: true, back: true },
        { on: 'chest', p: [[163, 111], [168, 110], [175, 121], [174, 130], [179, 137], [180, 171], [170, 161], [162, 150]], up: 7, t: 7, back: true },
        { on: 'chest', p: [[151, 112], [161, 120], [161, 152], [150, 155], [138, 146], [136, 122]], up: 4, t: 5, b: 1.8, src: [148, 162, 164, 184] }, // dhadha samping, bahan saka lempengan iga
        { on: 'chest', p: [[142, 152], [150, 157], [156, 158], [168, 178], [172, 187], [182, 226], [168, 215], [160, 203], [147, 184]], up: 7, t: 8, b: 1.8, flat: 178, wide: 1.25 },
        { on: 'chest', p: [[198.5, 182], [186, 178], [180, 186], [186, 203], [191, 213], [198.5, 223]], up: 6, t: 7, half: true, back: true },
        { on: 'chest', p: [[198.5, 224], [191, 214], [185, 206], [181, 222], [187, 250], [198.5, 254]], up: 4, t: 5, half: true, back: true },
        { on: 'chest', p: [[150, 208], [164, 230], [168, 253], [151, 236]], up: 5, t: 5, flat: 222, wide: 1.2 },
      ],
      ring: { x: AXIS, y: 88, rx: 40, ry: 46, rz: 35, h: 24, ball: 0.55, art: [62, 129] }, // art: dhuwur gambar neng mburi lan ngarep
    },
    lv42: {
      plates: [
        { on: 'pad', p: [[92, 108], [100, 118], [126, 138], [138, 168], [126, 192], [112, 165], [90, 148], [84, 125]], z: [12, 0.5, 0], t: 10 }, // alas peteng
        { on: 'pad', p: [[76, 25], [82, 42], [92, 66], [98, 85], [95, 92], [97, 102], [91, 112], [84, 122], [78, 100], [74, 68], [74, 45]], z: [16, 0.5, 0], t: 11, b: 2 }, // sungu ndhuwur
        { on: 'pad', p: [[66, 99], [74, 112], [83, 130], [87, 148], [100, 158], [110, 166], [121, 171], [127, 190], [120, 192], [104, 184], [92, 173], [82, 163], [72, 145], [66, 122]], z: [20, 0.5, 0], t: 11, b: 2 }, // sungu ngisor
        { on: 'pad', p: [[92, 110], [97, 113], [105, 124], [113, 133], [123, 138], [122, 145], [118, 153], [108, 148], [98, 132]], z: [27, 0.4, 0], t: 8 },
        { on: 'pad', p: [[95, 105], [100, 101], [106, 111], [116, 121], [123, 130], [127, 137], [118, 136], [110, 130], [103, 120]], z: [33, 0.4, 0], t: 9, b: 1.8 },
        { on: 'pad', p: [[106, 100], [112, 84], [117, 78], [121, 92], [131, 106], [148, 130], [146, 136], [138, 140], [128, 137], [117, 122], [108, 112]], z: [29, 0.1, 0], t: 9, b: 1.8 }, // tutup bal pundhak
        { on: 'chest', p: [[138, 64], [150, 49], [157, 72], [164, 90], [172, 105], [165, 111], [160, 107], [150, 94], [143, 84]], up: 7, t: 6, flat: 100, wide: 1.3 },
        { on: 'chest', p: [[124, 28], [129, 45], [137, 70], [141, 84], [150, 96], [162, 110], [167, 125], [165, 132], [160, 131], [150, 115], [135, 98], [130, 88], [122, 62], [122, 45]], up: 13, t: 9, b: 2, flat: 100, wide: 1.3 }, // sungu putih
        { on: 'chest', p: [[171, 104], [180, 117], [187, 127], [189, 145], [190, 160], [184, 160], [178, 145], [168, 131], [166, 115]], up: 9, t: 8, back: true },
        { on: 'chest', p: [[128, 128], [137, 136], [150, 149], [159, 166], [158, 190], [150, 182], [141, 165], [133, 150], [127, 140]], up: 6, t: 7, flat: 150, wide: 1.2 },
        { on: 'chest', p: [[162, 148], [168, 132], [176, 145], [182, 163], [180, 180], [185, 200], [178, 200], [168, 190], [161, 180]], up: 7, t: 7, back: true },
        { on: 'chest', p: [[198.5, 110], [191, 110], [188, 128], [191, 158], [196, 178], [198.5, 180]], up: 13, t: 11, half: true, back: true },
        { on: 'chest', p: [[198.5, 180], [191, 180], [188, 172], [181, 168], [180, 180], [186, 198], [194, 209], [198.5, 212]], up: 9, t: 9, half: true, back: true },
        { on: 'chest', p: [[160, 192], [170, 202], [187, 215], [189, 225], [192, 240], [180, 222], [170, 209]], up: 7, t: 6, flat: 215 },
        { on: 'chest', p: [[150, 186], [160, 194], [172, 212], [182, 226], [188, 244], [188, 254], [170, 250], [156, 226]], up: 4, t: 5, flat: 222, wide: 1.2, src: [162, 172, 180, 198] },
        { on: 'chest', p: [[198.5, 212], [190, 214], [192, 238], [198.5, 246]], up: 4, t: 5, half: true, back: true },
      ],
      ring: { x: AXIS, y: 88, rx: 40, ry: 46, rz: 35, h: 22, ball: 0.6, art: [76, 104] },
    },
    lv55: {
      plates: [
        { on: 'pad', p: [[68, 62], [76, 60], [84, 84], [100, 104], [103, 130], [120, 160], [138, 180], [124, 188], [104, 160], [80, 136], [70, 110]], z: [13, 0.5, 0], t: 10 }, // alas peteng
        { on: 'pad', p: [[42, 131], [49, 126], [62, 111], [74, 120], [72, 134], [74, 141], [66, 148], [52, 140]], z: [18, 0.5, 0], t: 12 }, // pendorong roket
        { on: 'pad', p: [[52, 90], [62, 95], [72, 108], [78, 120], [70, 118], [58, 106], [52, 98]], z: [22, 0.5, 0], t: 7 },
        { on: 'pad', p: [[40, 56], [64, 58], [68, 68], [76, 84], [80, 90], [88, 97], [93, 105], [101, 121], [90, 122], [80, 121], [72, 106], [62, 92], [44, 77]], z: [30, 0.42, 0], t: 11, b: 2 }, // swiwi ndhuwur
        { on: 'pad', p: [[71, 141], [77, 138], [92, 148], [101, 157], [105, 165], [122, 178], [123, 184], [119, 194], [127, 212], [131, 226], [122, 221], [110, 210], [99, 195], [86, 183], [78, 178], [69, 154]], z: [26, 0.4, 0], t: 11, b: 2 }, // swiwi ngisor
        { on: 'pad', p: [[121, 194], [127, 181], [142, 191], [136, 206], [134, 216], [138, 233], [131, 227], [126, 212]], z: [30, 0.3, 0], t: 8 },
        { on: 'pad', p: [[112, 97], [122, 98], [136, 108], [146, 120], [149, 140], [140, 151], [132, 137], [122, 122]], z: [27, 0.08, 0], t: 9, b: 2 }, // tutup bal pundhak
        { on: 'pad', p: [[101, 114], [108, 112], [118, 121], [128, 130], [130, 142], [138, 158], [130, 156], [118, 147], [98, 127]], z: [32, 0.15, 0], t: 9, b: 1.8 },
        { on: 'chest', p: [[126, 46], [124, 56], [130, 68], [142, 80], [148, 82], [146, 112], [143, 118], [138, 112], [134, 92], [124, 80], [118, 68], [118, 56]], up: 7, t: 7, flat: 100, wide: 1.3 },
        { on: 'chest', p: [[109, 50], [114, 51], [116, 64], [122, 76], [134, 92], [138, 112], [130, 121], [120, 112], [117, 98], [104, 86], [102, 74], [105, 60]], up: 10, t: 8, b: 2, flat: 100, wide: 1.3 },
        { on: 'chest', p: [[136, 130], [150, 148], [160, 168], [160, 192], [146, 180], [134, 158]], up: 4, t: 5, b: 1.8, src: [140, 124, 156, 160] }, // iga samping, bahan saka lempengan dhadha
        { on: 'chest', p: [[130, 122], [136, 113], [144, 118], [152, 128], [160, 147], [162, 162], [166, 171], [156, 168], [143, 158], [138, 145], [132, 135]], up: 9, t: 8, b: 1.8, flat: 130, wide: 1.2 },
        { on: 'chest', p: [[171, 104], [178, 112], [190, 132], [191, 146], [187, 148], [178, 136], [173, 128], [172, 114]], up: 7, t: 6 },
        { on: 'chest', p: [[157, 92], [168, 100], [171, 116], [172, 130], [160, 121], [153, 128], [155, 115], [151, 104]], up: 10, t: 8, back: true },
        { on: 'chest', p: [[198.5, 183], [192, 170], [191, 154], [178, 138], [172, 130], [160, 121], [155, 128], [160, 145], [170, 165], [184, 182], [198.5, 194]], up: 11, t: 10, half: true, back: true },
        { on: 'chest', p: [[198.5, 103], [190, 110], [187, 120], [190, 132], [191, 145], [191, 156], [192, 170], [198.5, 183]], up: 13, t: 11, half: true, back: true },
        { on: 'chest', p: [[166, 165], [172, 168], [184, 183], [188, 187], [182, 196], [170, 180]], up: 7, t: 7, back: true },
        { on: 'chest', p: [[198.5, 194], [188, 186], [182, 196], [190, 203], [198.5, 211]], up: 7, t: 8, half: true, back: true },
        { on: 'chest', p: [[198.5, 211], [190, 203], [183, 197], [188, 212], [190, 217], [198.5, 224]], up: 9, t: 8, half: true, back: true },
        { on: 'chest', p: [[170, 187], [178, 191], [188, 204], [186, 219], [176, 212], [168, 200]], up: 6, t: 6 },
        { on: 'chest', p: [[150, 186], [160, 194], [172, 212], [182, 226], [188, 250], [170, 250], [156, 226]], up: 4, t: 5, flat: 222, wide: 1.2, src: [170, 189, 184, 212] },
      ],
      ring: { x: AXIS, y: 88, rx: 40, ry: 46, rz: 35, h: 22, ball: 0.6, art: [22, 48] },
    },
    // Ranger: jagoan bedhil neng stage
    rg32: {
      plates: [
        { on: 'pad', p: [[74, 138], [92, 154], [112, 168], [118, 178], [126, 188], [112, 190], [84, 180], [69, 162]], z: [12, 0.5, 0], t: 10 }, // alas peteng
        { on: 'pad', p: [[63, 88], [86, 81], [104, 91], [108, 101], [113, 106], [101, 105], [86, 110], [74, 104]], z: [24, 0.45, -0.1], t: 13, b: 2 }, // tutup ndhuwur
        { on: 'pad', p: [[86, 111], [101, 105], [112, 106], [115, 130], [118, 153], [91, 138], [86, 124]], z: [31, 0.42, 0], t: 13, b: 2 },
        { on: 'pad', p: [[116, 133], [128, 141], [132, 162], [118, 154]], z: [33, 0.3, 0], t: 11, b: 1.8 },
        { on: 'pad', p: [[104, 91], [121, 92], [126, 97], [126, 110], [112, 106], [107, 100]], z: [31, 0.2, 0], t: 11, b: 1.8 },
        { on: 'pad', p: [[113, 107], [127, 112], [136, 124], [143, 142], [151, 160], [155, 200], [146, 188], [136, 172], [134, 160], [129, 141], [116, 131]], z: [27, 0.25, 0], t: 9 }, // sinar biru
        { on: 'pad', p: [[128, 98], [139, 102], [145, 111], [149, 126], [148, 137], [143, 141], [136, 124], [128, 112]], z: [23, 0.1, 0], t: 9, b: 1.8 },
        { on: 'chest', p: [[155, 38], [157, 50], [168, 67], [162, 96], [147, 95], [150, 80], [145, 62], [148, 46]], up: 10, t: 8, b: 2, flat: 100, wide: 1.3 }, // krah
        { on: 'chest', p: [[147, 96], [161, 97], [166, 108], [179, 116], [178, 122], [171, 127], [177, 140], [184, 150], [176, 158], [168, 140], [158, 124]], up: 9, t: 8, b: 1.8 },
        { on: 'chest', p: [[140, 105], [156, 122], [168, 142], [166, 152], [156, 158], [142, 150], [138, 125]], up: 4, t: 5, b: 1.8, src: [90, 112, 112, 134] }, // dhadha samping, bahan saka pundhak
        { on: 'chest', p: [[198.5, 97], [190, 97], [180, 103], [175, 111], [180, 116], [190, 108], [198.5, 107]], up: 12, t: 9, half: true, back: true },
        { on: 'chest', p: [[198.5, 108], [190, 109], [180, 117], [177, 128], [180, 142], [188, 152], [198.5, 156]], up: 14, t: 11, b: 2, half: true, back: true }, // permata
        { on: 'chest', p: [[198.5, 157], [188, 153], [182, 150], [177, 158], [179, 172], [185, 190], [191, 208], [198.5, 208]], up: 11, t: 10, half: true, back: true },
        { on: 'chest', p: [[169, 148], [173, 165], [186, 209], [179, 203], [171, 185], [158, 170], [157, 160], [164, 154]], up: 7, t: 7, back: true },
        { on: 'chest', p: [[146, 156], [157, 165], [160, 181], [170, 195], [176, 206], [164, 208], [150, 188]], up: 5, t: 6, flat: 178, wide: 1.25, src: [160, 172, 174, 200] },
        { on: 'chest', p: [[198.5, 209], [188, 209], [180, 204], [184, 213], [190, 217], [198.5, 219]], up: 9, t: 8, half: true, back: true },
        { on: 'chest', p: [[198.5, 219], [186, 215], [182, 232], [186, 248], [198.5, 254]], up: 4, t: 5, half: true, back: true },
        { on: 'chest', p: [[198.5, 257], [185, 250], [178, 246], [170, 237], [168, 249], [185, 264], [198.5, 269]], up: 8, t: 8, half: true, back: true }, // gesper
        { on: 'chest', p: [[150, 204], [166, 208], [180, 212], [184, 235], [180, 250], [168, 250], [156, 230]], up: 3, t: 5, flat: 222, wide: 1.2, src: [160, 172, 174, 200] },
      ],
      ring: { x: AXIS, y: 88, rx: 40, ry: 46, rz: 35, h: 22, ball: 0.7, art: [44, 62] },
    },
    // Technician: jagoan pedhang neng stage
    tc32: {
      plates: [
        { on: 'pad', p: [[95, 138], [112, 138], [134, 144], [140, 167], [125, 178], [112, 170], [98, 153]], z: [12, 0.5, 0], t: 10 }, // alas peteng
        { on: 'pad', p: [[122, 80], [136, 73], [140, 95], [140, 115], [128, 120], [124, 108]], z: [20, 0.1, 0], t: 9 },
        { on: 'pad', p: [[62, 91], [70, 93], [88, 105], [95, 118], [80, 112], [62, 102]], z: [17, 0.5, 0], t: 10 },
        { on: 'pad', p: [[67, 81], [97, 71], [104, 76], [107, 84], [105, 93], [123, 122], [121, 128], [110, 120], [90, 99], [86, 93], [76, 86]], z: [32, 0.4, 0], t: 13, b: 2 }, // tutup abang
        { on: 'pad', p: [[104, 77], [117, 74], [119, 90], [123, 98], [124, 109], [121, 118], [113, 104], [106, 92]], z: [30, 0.2, 0], t: 10, b: 1.8 },
        { on: 'pad', p: [[120, 128], [124, 123], [128, 132], [134, 144], [127, 138]], z: [29, 0.3, 0], t: 7 },
        { on: 'pad', p: [[98, 124], [104, 122], [122, 138], [128, 142], [110, 137], [102, 132]], z: [22, 0.4, 0], t: 8 },
        { on: 'pad', p: [[84, 119], [92, 124], [98, 134], [90, 132]], z: [20, 0.4, 0], t: 7 },
        { on: 'pad', p: [[110, 150], [136, 159], [139, 167], [124, 161], [112, 154]], z: [21, 0.4, 0], t: 8 },
        { on: 'chest', p: [[140, 69], [150, 66], [153, 86], [162, 92], [163, 106], [150, 96], [146, 84]], up: 12, t: 9, b: 1.8, flat: 120, wide: 1.3 }, // krah emas
        { on: 'chest', p: [[158, 67], [173, 57], [177, 65], [172, 72], [165, 78], [160, 73]], up: 8, t: 7, flat: 120, wide: 1.3 },
        { on: 'chest', p: [[142, 108], [156, 107], [163, 117], [151, 127], [146, 124], [140, 116]], up: 8, t: 7 },
        { on: 'chest', p: [[136, 124], [149, 130], [150, 155], [156, 170], [146, 178], [136, 160]], up: 3, t: 5, b: 1.8, src: [144, 110, 156, 124] }, // iga samping
        { on: 'chest', p: [[134, 128], [145, 137], [151, 155], [143, 149], [134, 134]], up: 7, t: 6 },
        { on: 'chest', p: [[150, 127], [162, 119], [170, 144], [175, 159], [168, 168], [156, 162], [150, 152]], up: 11, t: 10, b: 2, back: true }, // dhadha abang
        { on: 'chest', p: [[198.5, 110], [186, 110], [177, 105], [173, 114], [181, 123], [185, 118], [198.5, 117]], up: 13, t: 9, half: true, back: true },
        { on: 'chest', p: [[198.5, 118], [186, 119], [185, 126], [190, 140], [195, 147], [198.5, 148]], up: 14, t: 10, half: true, back: true }, // reaktor
        { on: 'chest', p: [[198.5, 149], [192, 146], [184, 128], [174, 124], [176, 150], [180, 162], [186, 166], [192, 174], [198.5, 174]], up: 7, t: 7, half: true, back: true },
        { on: 'chest', p: [[198.5, 174], [191, 174], [186, 166], [180, 163], [180, 175], [188, 188], [198.5, 183]], up: 11, t: 9, half: true, back: true },
        { on: 'chest', p: [[198.5, 191], [188, 190], [184, 192], [184, 202], [190, 208], [198.5, 209]], up: 10, t: 9, half: true, back: true },
        { on: 'chest', p: [[148, 170], [156, 164], [168, 170], [180, 180], [184, 200], [182, 220], [168, 212], [156, 196]], up: 5, t: 6, flat: 185, wide: 1.15, back: true, src: [144, 110, 156, 124] },
        { on: 'chest', p: [[180, 225], [188, 230], [191, 242], [185, 241], [180, 232]], up: 8, t: 6, back: true },
        { on: 'chest', p: [[198.5, 209], [186, 207], [180, 222], [186, 244], [187, 258], [198.5, 258]], up: 5, t: 6, half: true, back: true, src: [178, 128, 184, 154] },
        { on: 'chest', p: [[152, 202], [168, 214], [180, 226], [186, 258], [170, 258], [156, 246]], up: 3, t: 5, flat: 222, wide: 1.2, src: [144, 110, 156, 124] },
      ],
      ring: { x: AXIS, y: 88, rx: 40, ry: 46, rz: 35, h: 22, ball: 0.7, art: [62, 114] },
    },
  };

  /* Kulit dhadha: [y, amba separo, kandel/amba]. */
  const SKIN = [[40, 30, 0.8], [70, 40, 0.68], [92, 52, 0.56], [110, 60, 0.55], [150, 62, 0.55], [175, 57, 0.6], [198, 47, 0.68], [225, 42, 0.72], [262, 46, 0.68]];
  const skin = (y) => { let i = 0; while (i < SKIN.length - 2 && y > SKIN[i + 1][0]) i++; const a = SKIN[i], b = SKIN[i + 1], q = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))); return [a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q]; };
  /** Titik gambar -> titik ing kulit dhadha, didhuwurake h metu. */
  function hug(x, y, h, g, flat, wide = 1.08) { // flat: lengkunge dijupuk saka siji dhuwur, dadi lempengan dawa ora mlintir
    const [R, d] = skin(flat ?? y), t = (x - AXIS) / (R * wide), s = Math.sin(t), c = Math.cos(t), l = Math.hypot(s * d, c);
    return [AXIS + R * s + h * s * d / l, y, g * (R * d * c + h * c / l)];
  }

  /** Ear clipping: poligon -> segitiga. */
  function tri(p) {
    const area = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    let s = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; }); s = Math.sign(s);
    const ix = p.map((_, i) => i), out = [];
    for (let guard = 0; ix.length > 3 && guard < 200; guard++) for (let i = 0; i < ix.length; i++) {
      const [a, b, c] = [ix[(i + ix.length - 1) % ix.length], ix[i], ix[(i + 1) % ix.length]];
      if (area(p[a], p[b], p[c]) * s <= 0) continue;
      if (ix.some((k) => k !== a && k !== b && k !== c && area(p[a], p[b], p[k]) * s >= 0 && area(p[b], p[c], p[k]) * s >= 0 && area(p[c], p[a], p[k]) * s >= 0)) continue;
      out.push(a, b, c); ix.splice(i, 1); break;
    }
    out.push(...ix.slice(0, 3)); return out;
  }
  /** Pinggir poligon digeser mlebu d satuan. */
  function inset(p, d) {
    const n = p.length; let s = 0; p.forEach((a, i) => { const b = p[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; }); s = Math.sign(s);
    const nm = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l * s, x / l * s]; };
    return p.map((q, i) => { const u = nm(p[(i + n - 1) % n], q), v = nm(q, p[(i + 1) % n]), k = Math.max(0.45, 1 + u[0] * v[0] + u[1] * v[1]); return [q[0] + (u[0] + v[0]) / k * d, q[1] + (u[1] + v[1]) / k * d]; });
  }
  /** Lempengan -> larik puncak [x y z, nx ny nz, u v, padhang]. org = poros nempel. */
  function solid(def, on, right, org, tex) {
    const v = [], uv = (q) => [(q[0] - tex.x) / tex.w, (q[1] - tex.y) / tex.h];
    const face = (P, T, k, want) => { // P: 3 titik 3D, T: 3 titik gambar; want = arah normal kira-kira
      const a = P[1].map((q, i) => q - P[0][i]), b = P[2].map((q, i) => q - P[0][i]); let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const l = Math.hypot(...n) || 1, s = n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0 ? -1 : 1; n = n.map((q) => q / l * s);
      P.forEach((q, i) => v.push(q[0] - org[0], q[1] - org[1], q[2], ...n, ...uv(T[i]), k));
    };
    const bent = (d, flip, rear) => { // lempengan dhadha: dipecah cilik-cilik terus ditekuk ngetutake kulit
      const X = (x) => (flip ? 2 * AXIS - x : x), g = rear ? -1 : 1, bw = d.b ?? 1.5, A = d.p, mid = (L) => L.map((q, i) => (d.half && A[i][0] === AXIS ? [AXIS, q[1]] : q)), I = mid(inset(A, bw)), J = mid(inset(A, bw + 1.2));
      const pt = (q, h) => hug(X(q[0]), q[1], h, g, d.flat, d.wide), im = (q) => (box ? [X(d.src[0] + (q[0] - box[0]) / (box[2] - box[0]) * (d.src[2] - d.src[0])), d.src[1] + (q[1] - box[1]) / (box[3] - box[1]) * (d.src[3] - d.src[1])] : [X(q[0]), q[1]]), half = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const box = d.src && [Math.min(...A.map((q) => q[0])), Math.min(...A.map((q) => q[1])), Math.max(...A.map((q) => q[0])), Math.max(...A.map((q) => q[1]))];
      const push = (P, n, T, k) => v.push(P[0] - org[0], P[1] - org[1], P[2], ...n, ...uv(T), k);
      const nrm = (q) => { const a = pt(q, 0), b = pt(q, 1); return [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; };
      const cut = (T, f) => { const L = [0, 1, 2].map((i) => Math.hypot(T[i][0] - T[(i + 1) % 3][0], T[i][1] - T[(i + 1) % 3][1])), m = Math.max(...L); if (m < 6) return f(T); const i = L.indexOf(m), a = T[i], b = T[(i + 1) % 3], c = T[(i + 2) % 3], h = half(a, b); cut([a, h, c], f); cut([h, b, c], f); };
      const t = tri(I); for (let i = 0; i < t.length; i += 3) cut([I[t[i]], I[t[i + 1]], I[t[i + 2]]], (T) => T.forEach((q) => push(pt(q, d.up), nrm(q), im(q), rear ? 0.8 : 1)));
      const c = A.reduce((a, q) => [a[0] + q[0] / A.length, a[1] + q[1] / A.length], [0, 0]);
      A.forEach((q, i) => {
        const j = (i + 1) % A.length; if (d.half && q[0] === AXIS && A[j][0] === AXIS) return;
        const n = Math.max(1, Math.ceil(Math.hypot(q[0] - A[j][0], q[1] - A[j][1]) / 6)), on = (L, k) => [L[i][0] + (L[j][0] - L[i][0]) * k / n, L[i][1] + (L[j][1] - L[i][1]) * k / n];
        for (let k = 0; k < n; k++) for (const [a, b, ha, hb, sh] of [[I, A, d.up, d.up - bw, 1.12], [A, A, d.up - bw, d.up - d.t - 3, 0.6]]) {
          const P = [pt(on(a, k), ha), pt(on(a, k + 1), ha), pt(on(b, k + 1), hb), pt(on(b, k), hb)], T = [im(on(J, k)), im(on(J, k + 1))], m = half(on(A, k), on(A, k + 1)), N = nrm(m), w = [(X(m[0]) - X(c[0])) + N[0] * 6, m[1] - c[1], N[2] * 6];
          face([P[0], P[1], P[2]], [T[0], T[1], T[1]], sh, w); face([P[0], P[2], P[3]], [T[0], T[1], T[0]], sh, w);
        }
      });
    };
    const plate = (d, flip, rear) => {
      const X = (x) => (flip ? 2 * AXIS - x : x), c = d.p.reduce((a, q) => [a[0] + q[0] / d.p.length, a[1] + q[1] / d.p.length], [0, 0]), g = rear ? -1 : 1, bw = d.b ?? 1.5;
      const Z = (q, o) => g * (d.z[0] + d.z[1] * (q[0] - c[0]) + d.z[2] * (q[1] - c[1]) + o);
      const A = d.p, mid = (L) => L.map((q, i) => (d.half && A[i][0] === AXIS ? [AXIS, q[1]] : q)), I = mid(inset(A, bw)), J = mid(inset(A, bw + 1.2)), p3 = (q, o) => [X(q[0]), q[1], Z(q, o)], im = (q) => [X(q[0]), q[1]], t = tri(I), seam = (i, j) => d.half && A[i][0] === AXIS && A[j][0] === AXIS;
      for (let i = 0; i < t.length; i += 3) { const T = [t[i], t[i + 1], t[i + 2]]; face(T.map((k) => p3(I[k], 0)), T.map((k) => im(I[k])), rear ? 0.72 : 1, [0, 0, g]); face(T.map((k) => p3(A[k], -d.t)), T.map((k) => im(J[k])), 0.4, [0, 0, -g]); }
      A.forEach((q, i) => {
        const j = (i + 1) % A.length; if (seam(i, j)) return; const m = [X((q[0] + A[j][0]) / 2) - X(c[0]), (q[1] + A[j][1]) / 2 - c[1], 0], wall = (a, b, oa, ob, k, w) => { face([p3(a[i], oa), p3(a[j], oa), p3(b[j], ob)], [im(J[i]), im(J[j]), im(J[j])], k, w); face([p3(a[i], oa), p3(b[j], ob), p3(b[i], ob)], [im(J[i]), im(J[j]), im(J[i])], k, w); };
        wall(I, A, 0, -bw, 1.12, [m[0], m[1], g * 20]); wall(A, A, -bw, -d.t, 0.62, m);
      });
    };
    for (const d of def.plates) {
      if (d.on !== on) continue;
      if (on === 'pad') { plate(d, right); continue; }
      for (const f of [false, true]) { bent(d, f); if (d.back) bent(d, f, true); }
    }
    if (on === 'chest' && def.ring) {
      const { x, y, rx, ry, rz, h, art: ay } = def.ring, N = 28, at = (i, o, k = 1) => { const a = i / N * Math.PI * 2; return [x + rx * k * Math.sin(a), y + ry * k * Math.cos(a) * 0.55 + o, rz * k * Math.cos(a)]; };
      const art = (i, o) => { const a = i / N * Math.PI * 2; return [x + (rx - 3) * Math.sin(a), ay ? ay[0] + (ay[1] - ay[0]) * (1 + Math.cos(a)) / 2 + o - 4 : y + (ry - 1) * Math.cos(a) + (Math.cos(a) > 0 ? 3 : 0) + o]; };
      for (let i = 0; i < N; i++) for (const [k0, o0, k1, o1, sh, s, e0, e1] of [[1, 0, 1.06, h, 0.95, 1, 4, 18], [0.9, 0, 0.94, h, 0.55, -1, 4, 18], [0.9, 0, 1, 0, 1.25, 0, 0, 2]]) {
        const A = at(i, o0, k0), B = at(i + 1, o0, k0), Cc = at(i + 1, o1, k1), E = at(i, o1, k1), w = s ? [(A[0] - x) * s, 0, A[2] * s] : [0, -1, 0];
        face([A, B, Cc], [art(i, e0), art(i + 1, e0), art(i + 1, e1)], sh, w); face([A, Cc, E], [art(i, e0), art(i + 1, e1), art(i, e1)], sh, w);
      }
    }
    return new Float32Array(v);
  }
  /** Tabung awak lan bal pundhak: ora digambar, mung nutupi lempengan sing ana neng mburine. */
  function occluder(on, org) {
    const v = [], N = 20, R = on === 'pad' ? [-24, -20, -12, 0, 12, 20, 24].map((y) => [org[1] + y, Math.sqrt(Math.max(0, 25 * 25 - y * y)), 1]) : SKIN.map(([y, r, d]) => [y, r - 3, d]);
    const at = (r, i) => { const a = i / N * Math.PI * 2; return [(on === 'pad' ? 0 : AXIS - org[0]) + r[1] * Math.sin(a), r[0] - org[1], r[1] * r[2] * Math.cos(a), 0, 0, 1, 0, 0, 1]; };
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < N; i++) v.push(...at(R[j], i), ...at(R[j], i + 1), ...at(R[j + 1], i + 1), ...at(R[j], i), ...at(R[j + 1], i + 1), ...at(R[j + 1], i));
    return new Float32Array(v);
  }
  /** Gambar gear dikandelake pinggire, dadi UV neng pojok ora tau kena piksel bolong. */
  function opaque(b) {
    const c = document.createElement('canvas'); c.width = b.canvas.width; c.height = b.canvas.height; const x = c.getContext('2d');
    x.fillStyle = '#17181b'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b.canvas, 0, 0); return { ...b, canvas: c };
  }
  function parts(id, baked) {
    const def = SHAPES[id]; if (!def) return [];
    const tex = opaque(baked), mk = (bone, z, on, right, org) => ({ bone, z, tex, solid: { ball: def.ring.ball, v: solid(def, on, right, org, tex), o: occluder(on, org) } });
    return [mk('torso', 42, 'chest', false, [AXIS, 240]), mk('nPad', 72, 'pad', false, [122, 124]), mk('fPad', 12, 'pad', true, [2 * AXIS - 122, 124])];
  }
  window.ArcadePlates = { SHAPES, parts };
})();
