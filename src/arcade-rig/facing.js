/* Tampilan madhep NGAREP lan GEGER: boneka 2D dhewe, balunge siji kanggo kabeh set, saben slot iso diganti dhewe-dhewe.
 * Gambar: public/assets/arctron/facing/<set>_<front|back>.webp (digawe tools/facing-matte.py saka gambar telung arah Flow).
 * Mlaku: sudut pupu & dengkul diitung 3D, terus dicendhekake (foreshortening) miturut adoh-cedhake kamera. */
(() => {
  const S = Math.sin, C = Math.cos, lerp = (a, b, t) => a + (b - a) * t, ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  const K = 0.45, SOLE = 1385; // satuan balung -> satuan rig, dhuwure telapak
  // Balung baku (x = 0 tengah awak, y saka pucuk helm). Sisih L = kiwane layar.
  const BONE = { neck: [0, 165], hip: [0, 510], arm: [[190, 262], [242, 432], [318, 610]], leg: [[118, 575], [138, 900], [155, 1235]] };
  const mirror = (c) => (p) => p.map(([x, y]) => [2 * c - x, y]);
  /** Set simetris: cukup nulis sisih kiwa. half = separo tengah (poligon tutup), separone dicerminake; ketemune ditumpuk 2 px ben ora ana garis. */
  const sym = (c, { arm, leg, neck, hip, half, side, fist }) => {
    const m = mirror(c), P = {}; for (const k in half) { const h = half[k].map(([x, y]) => [x === c ? c + 2 : x, y]); P[k] = [h, m(h).reverse()]; }
    for (const k in side) { P[k + 'L'] = side[k]; P[k + 'R'] = m(side[k]); }
    return { neck: [c, neck], hip: [c, hip], w: 1, armL: arm, armR: m(arm), legL: leg, legR: m(leg), P, fist: { foreL: fist, foreR: { at: m([fist.at])[0], edge: m(fist.edge) }, W: 140, tint: fist.tint } };
  };
  const ART = {
    bare: {
      front: { neck: [320, 150], hip: [317, 500], w: 1.14, fist: { foreL: { at: [43, 606], edge: [[0, 628], [122, 628]] }, foreR: { at: [571, 610], edge: [[440, 630], [630, 630]] }, W: 122, tint: '#d8d0c4' }, armL: [[155, 265], [92, 420], [45, 625]], armR: [[480, 270], [512, 425], [575, 630]], legL: [[215, 600], [203, 890], [150, 1230]], legR: [[410, 600], [432, 890], [450, 1230]], P: {
        head: [[245, -5], [380, -5], [377, 135], [345, 155], [330, 152], [300, 132], [262, 118], [245, 90]],
        waist: [[225, 405], [235, 440], [232, 462], [228, 500], [250, 525], [305, 545], [372, 545], [400, 515], [405, 480], [392, 455], [388, 430], [395, 400], [380, 375], [290, 370]],
        neck: [[262, 88], [215, 145], [222, 235], [365, 235], [378, 110]],
        torso: [[262, 90], [205, 150], [180, 190], [168, 210], [165, 300], [180, 350], [235, 400], [240, 460], [205, 490], [250, 520], [305, 525], [380, 520], [412, 480], [390, 440], [410, 380], [440, 340], [447, 200], [400, 180], [378, 110]],
        pelvis: [[205, 480], [245, 465], [300, 498], [385, 498], [408, 468], [422, 500], [457, 560], [440, 600], [385, 645], [340, 650], [300, 650], [275, 645], [262, 600], [200, 590], [160, 602], [163, 550], [175, 510]],
        upperL: [[38, 160], [150, 160], [166, 186], [180, 216], [186, 300], [160, 310], [122, 432], [58, 425], [38, 340]], foreL: [[0, 400], [45, 395], [60, 415], [122, 422], [122, 500], [88, 640], [108, 730], [88, 785], [0, 785]],
        upperR: [[433, 170], [480, 168], [548, 250], [548, 342], [522, 350], [527, 432], [468, 432], [433, 300]], foreR: [[463, 425], [530, 425], [545, 400], [582, 480], [618, 600], [618, 780], [545, 780], [535, 640], [463, 520]],
        thighL: [[150, 600], [200, 570], [265, 595], [285, 650], [282, 740], [247, 855], [150, 850]], shinL: [[125, 845], [180, 818], [250, 840], [257, 930], [230, 1050], [205, 1402], [85, 1402], [85, 1200], [108, 960]],
        thighR: [[333, 640], [385, 635], [440, 568], [472, 600], [478, 838], [375, 855], [343, 735]], shinR: [[352, 870], [375, 842], [425, 815], [482, 828], [485, 960], [478, 1100], [577, 1345], [577, 1378], [385, 1355], [385, 1200], [395, 1100], [352, 1000]] } },
      back: { neck: [250, 125], hip: [258, 500], w: 1.14, fist: { foreL: { at: [38, 608], edge: [[0, 630], [122, 630]] }, foreR: { at: [519, 614], edge: [[390, 634], [590, 634]] }, W: 122, tint: '#d8d0c4' }, armL: [[75, 265], [72, 425], [40, 625]], armR: [[406, 265], [438, 425], [525, 640]], legL: [[180, 600], [155, 890], [105, 1230]], legR: [[350, 600], [365, 890], [370, 1240]], P: {
        head: [[200, -5], [350, -5], [348, 95], [310, 108], [255, 95], [205, 90]],
        waist: [[185, 395], [190, 420], [188, 450], [180, 470], [175, 500], [200, 545], [262, 545], [340, 515], [352, 474], [345, 440], [348, 400]],
        torso: [[205, 84], [340, 88], [362, 172], [364, 205], [360, 232], [387, 340], [382, 362], [355, 400], [350, 470], [362, 492], [275, 525], [205, 505], [180, 482], [190, 420], [170, 392], [105, 342], [98, 250], [125, 180], [165, 165]],
        pelvis: [[163, 478], [205, 478], [275, 508], [362, 472], [402, 530], [410, 612], [385, 648], [275, 658], [255, 662], [210, 648], [160, 642], [133, 598], [131, 560], [146, 518]],
        upperL: [[28, 160], [132, 168], [107, 250], [112, 330], [137, 362], [112, 432], [43, 425], [23, 340]], foreL: [[0, 408], [50, 398], [112, 425], [107, 520], [78, 640], [107, 710], [92, 772], [13, 772], [0, 600]],
        upperR: [[353, 180], [400, 158], [472, 190], [494, 342], [466, 350], [472, 445], [398, 440], [385, 370], [353, 290]], foreR: [[398, 398], [463, 465], [480, 403], [527, 480], [562, 620], [573, 772], [493, 777], [480, 650], [398, 480]],
        thighL: [[119, 632], [134, 612], [165, 606], [210, 645], [258, 648], [247, 800], [222, 855], [195, 855], [123, 825]], shinL: [[118, 808], [200, 815], [227, 850], [222, 920], [172, 1100], [207, 1352], [48, 1377], [48, 1200], [85, 1080], [68, 1000], [93, 890]],
        thighR: [[273, 650], [340, 588], [408, 598], [430, 700], [427, 855], [390, 855], [298, 805]], shinR: [[308, 805], [395, 830], [434, 860], [432, 920], [412, 1100], [437, 1240], [527, 1350], [522, 1377], [400, 1402], [298, 1387], [298, 1200], [288, 1000], [298, 870]] } },
    },
    lv1: {
      front: sym(372, { fist: { at: [80, 628], tint: '#d9ccb0', edge: [[0, 690], [24, 686], [44, 655], [66, 646], [80, 648], [100, 660], [115, 666], [135, 660]] }, neck: 180, hip: 525, arm: [[180, 250], [140, 440], [75, 650]], leg: [[262, 590], [230, 915], [195, 1250]],
        half: { head: [[285, -5], [283, 85], [292, 110], [298, 150], [303, 180], [322, 192], [340, 185], [372, 207], [372, -5]],
          torso: [[240, 85], [282, 85], [291, 111], [297, 151], [302, 181], [322, 193], [340, 186], [372, 190], [372, 550], [330, 545], [322, 500], [300, 478], [270, 470], [262, 430], [236, 400], [232, 310], [246, 285], [240, 200]],
          pelvis: [[238, 470], [300, 473], [322, 500], [345, 462], [372, 462], [372, 815], [345, 800], [330, 690], [330, 645], [300, 650], [292, 620], [250, 590], [238, 530]] },
        side: { upper: [[45, 95], [90, 95], [160, 185], [225, 183], [243, 200], [246, 290], [232, 312], [222, 345], [218, 440], [190, 448], [130, 425], [108, 435], [90, 425], [95, 360], [70, 300], [68, 190]],
          fore: [[45, 392], [60, 440], [108, 436], [130, 428], [150, 450], [190, 450], [188, 540], [140, 580], [135, 660], [122, 745], [100, 795], [20, 795], [5, 680], [5, 520], [5, 450]],
          tasset: [[190, 540], [215, 545], [250, 600], [285, 660], [292, 690], [262, 800], [245, 850], [200, 855], [125, 770], [140, 700], [145, 640]],
          thigh: [[245, 560], [300, 600], [335, 700], [345, 760], [325, 890], [300, 905], [190, 880], [180, 800], [200, 650]],
          shin: [[185, 900], [195, 850], [210, 838], [250, 838], [262, 855], [270, 905], [300, 905], [318, 915], [330, 960], [328, 1050], [300, 1110], [285, 1410], [85, 1410], [85, 1340], [125, 1250], [150, 1100], [140, 1000], [150, 930], [165, 895]] } }),
      back: sym(366, { fist: { at: [80, 636], tint: '#d9ccb0', edge: [[0, 690], [28, 686], [44, 660], [58, 650], [62, 658], [110, 664], [135, 650]] }, neck: 180, hip: 525, arm: [[180, 250], [140, 440], [75, 650]], leg: [[258, 600], [240, 920], [205, 1290]],
        half: { head: [[280, -5], [280, 118], [300, 118], [318, 98], [366, 95], [366, -5]],
          torso: [[280, 110], [300, 118], [320, 100], [366, 97], [366, 580], [350, 555], [340, 528], [300, 500], [268, 475], [262, 440], [218, 400], [214, 350], [230, 300], [234, 270], [222, 240], [221, 180], [253, 162], [262, 140]],
          pelvis: [[238, 485], [240, 470], [276, 470], [305, 500], [322, 505], [335, 488], [366, 487], [366, 852], [342, 852], [311, 806], [301, 700], [290, 685], [256, 640], [225, 595], [222, 552], [212, 545], [218, 488]] },
        side: { upper: [[40, 100], [80, 100], [160, 185], [215, 183], [222, 235], [235, 275], [228, 305], [216, 350], [215, 400], [185, 450], [165, 515], [120, 515], [100, 490], [100, 350], [70, 300], [58, 195]],
          fore: [[30, 400], [88, 405], [100, 440], [108, 490], [130, 518], [165, 512], [180, 480], [182, 540], [140, 590], [122, 640], [122, 745], [100, 795], [30, 795], [5, 680], [5, 480]],
          tasset: [[185, 540], [215, 545], [258, 640], [258, 690], [215, 820], [190, 852], [125, 770], [140, 640]],
          thigh: [[225, 590], [262, 650], [300, 690], [312, 806], [326, 816], [308, 885], [290, 870], [285, 825], [240, 812], [205, 845], [185, 850], [180, 780], [200, 700]],
          shin: [[178, 850], [205, 845], [240, 813], [285, 823], [300, 885], [308, 930], [320, 945], [320, 1040], [290, 1120], [262, 1260], [262, 1400], [88, 1400], [88, 1330], [120, 1270], [150, 1100], [140, 1000], [155, 920]] } }),
    },
    lv32: {
      front: sym(380, { fist: { at: [82, 662], tint: '#a9b3c4', edge: [[0, 705], [22, 705], [42, 712], [42, 692], [60, 680], [78, 672], [120, 690], [140, 680]] }, neck: 225, hip: 570, arm: [[195, 320], [145, 490], [85, 690]], leg: [[265, 640], [245, 965], [205, 1300]],
        half: { head: [[280, -5], [278, 130], [285, 180], [272, 210], [280, 250], [300, 258], [312, 238], [345, 222], [365, 250], [380, 262], [380, -5]],
          torso: [[20, 0], [45, 5], [130, 50], [215, 120], [225, 165], [245, 225], [272, 225], [282, 252], [300, 260], [313, 240], [345, 224], [365, 252], [380, 250], [380, 545], [330, 545], [300, 525], [285, 490], [240, 450], [230, 400], [245, 330], [242, 285], [195, 248], [120, 205], [65, 145], [75, 100]],
          pelvis: [[240, 490], [285, 490], [302, 525], [335, 528], [380, 528], [380, 895], [330, 850], [300, 800], [298, 700], [275, 650], [270, 600], [240, 590], [238, 530]] },
        side: { upper: [[110, 235], [150, 220], [200, 240], [243, 288], [244, 330], [232, 400], [215, 440], [185, 515], [125, 505], [100, 465], [105, 400], [125, 340], [125, 280]],
          fore: [[75, 440], [100, 462], [128, 505], [185, 515], [190, 560], [140, 640], [135, 690], [132, 775], [112, 838], [30, 838], [15, 690], [5, 600], [25, 520]],
          tasset: [[185, 590], [240, 515], [262, 600], [300, 700], [300, 740], [262, 810], [205, 840], [145, 885], [130, 870], [170, 660], [200, 630]],
          thigh: [[265, 610], [305, 680], [310, 810], [340, 860], [330, 900], [310, 955], [185, 920], [185, 850], [255, 800]],
          shin: [[215, 870], [265, 868], [300, 905], [318, 960], [318, 1150], [290, 1250], [290, 1420], [225, 1450], [80, 1450], [80, 1410], [110, 1290], [155, 1220], [145, 1100], [170, 1020], [172, 955], [195, 920]] } }),
      back: sym(379, { fist: { at: [82, 676], tint: '#a9b3c4', edge: [[0, 715], [36, 718], [46, 695], [62, 694], [120, 702], [140, 690]] }, neck: 225, hip: 570, arm: [[195, 320], [145, 490], [85, 690]], leg: [[265, 640], [250, 965], [210, 1330]],
        half: { head: [[280, -5], [280, 140], [300, 185], [330, 168], [379, 165], [379, -5]],
          torso: [[20, 0], [45, 5], [130, 50], [215, 120], [225, 165], [245, 225], [270, 205], [272, 180], [303, 186], [330, 170], [379, 167], [379, 600], [350, 580], [340, 545], [300, 510], [275, 490], [225, 405], [245, 330], [242, 285], [195, 248], [120, 205], [65, 145], [75, 100]],
          pelvis: [[245, 490], [300, 508], [340, 545], [350, 570], [379, 565], [379, 904], [340, 880], [308, 846], [302, 700], [275, 700], [260, 640], [250, 590], [245, 540]] },
        side: { upper: [[100, 235], [145, 220], [200, 240], [243, 288], [245, 330], [228, 370], [222, 430], [180, 500], [160, 552], [110, 545], [105, 470], [115, 400], [88, 395], [102, 290]],
          fore: [[75, 440], [100, 465], [106, 545], [160, 553], [182, 520], [190, 560], [135, 645], [130, 690], [132, 780], [112, 838], [30, 838], [15, 700], [5, 600], [25, 520]],
          tasset: [[188, 590], [245, 520], [256, 600], [290, 640], [280, 700], [255, 790], [205, 830], [145, 890], [135, 870], [170, 660], [200, 630]],
          thigh: [[250, 620], [300, 680], [304, 842], [330, 864], [305, 925], [300, 880], [285, 855], [245, 852], [205, 900], [190, 900], [190, 830], [260, 790]],
          shin: [[185, 915], [200, 895], [245, 855], [290, 857], [300, 920], [318, 940], [315, 1150], [270, 1290], [262, 1450], [95, 1450], [95, 1390], [125, 1290], [165, 1240], [148, 1100], [172, 1020], [180, 960]] } }),
    },
    lv55: {
      front: sym(387, { fist: { at: [90, 658], tint: '#d6ccc8', edge: [[0, 716], [42, 712], [50, 694], [70, 676], [82, 680], [125, 682], [150, 670]] }, neck: 190, hip: 535, arm: [[200, 290], [150, 465], [95, 660]], leg: [[275, 610], [240, 935], [195, 1270]],
        half: { head: [[268, -5], [285, 90], [298, 140], [298, 180], [315, 195], [335, 205], [350, 240], [387, 255], [387, -5]],
          torso: [[240, 90], [262, 90], [280, 150], [297, 181], [315, 196], [335, 207], [350, 242], [387, 245], [387, 570], [355, 550], [300, 530], [283, 500], [285, 460], [240, 400], [240, 360], [262, 330], [262, 270], [250, 235]],
          pelvis: [[285, 535], [300, 530], [352, 552], [387, 570], [387, 805], [362, 790], [330, 690], [295, 640], [285, 600]] },
        side: { upper: [[15, 98], [105, 98], [155, 235], [180, 215], [225, 215], [262, 270], [263, 335], [240, 375], [222, 450], [195, 485], [180, 520], [115, 515], [105, 465], [118, 440], [115, 405], [80, 405], [98, 345], [60, 332], [5, 285], [35, 190], [60, 190]],
          fore: [[55, 435], [108, 440], [112, 510], [180, 522], [192, 520], [188, 570], [135, 650], [140, 770], [118, 825], [45, 825], [20, 700], [10, 560], [25, 480]],
          tasset: [[195, 570], [235, 515], [270, 515], [285, 590], [330, 690], [330, 900], [305, 900], [250, 850], [205, 790], [185, 845], [145, 790], [170, 690]],
          thigh: [[275, 600], [360, 700], [350, 860], [320, 915], [295, 925], [205, 870], [205, 790], [250, 700]],
          shin: [[200, 858], [265, 868], [280, 905], [320, 925], [330, 1080], [290, 1240], [295, 1370], [215, 1415], [78, 1415], [78, 1380], [115, 1260], [150, 1230], [148, 1050], [165, 985], [190, 910]] } }),
      back: sym(387, { fist: { at: [90, 662], tint: '#d6ccc8', edge: [[0, 712], [42, 712], [50, 690], [70, 676], [125, 684], [150, 675]] }, neck: 190, hip: 535, arm: [[200, 290], [150, 465], [95, 660]], leg: [[275, 610], [250, 940], [205, 1290]],
        half: { head: [[268, -5], [300, 110], [310, 160], [345, 155], [387, 150], [387, -5]],
          torso: [[232, 90], [258, 90], [300, 170], [315, 160], [345, 152], [387, 148], [387, 590], [345, 572], [300, 535], [285, 460], [235, 400], [238, 360], [250, 300], [243, 240]],
          pelvis: [[270, 540], [283, 522], [300, 527], [345, 548], [355, 544], [387, 542], [387, 943], [348, 896], [340, 852], [307, 690], [298, 655], [288, 610], [272, 585]] },
        side: { upper: [[15, 98], [105, 98], [155, 235], [180, 213], [225, 215], [250, 270], [248, 320], [238, 385], [222, 450], [190, 475], [175, 542], [112, 540], [105, 465], [118, 440], [115, 405], [80, 405], [98, 345], [60, 332], [5, 285], [35, 190], [60, 190]],
          fore: [[55, 435], [108, 440], [112, 535], [175, 540], [192, 515], [188, 570], [135, 650], [140, 770], [118, 825], [45, 825], [20, 700], [10, 560], [25, 480]],
          tasset: [[195, 570], [230, 515], [265, 515], [282, 552], [285, 592], [296, 625], [295, 690], [286, 760], [274, 854], [210, 790], [185, 845], [145, 790], [170, 690]],
          thigh: [[280, 600], [299, 655], [308, 690], [341, 852], [325, 910], [305, 880], [245, 865], [205, 900], [203, 800], [240, 700]],
          shin: [[195, 870], [215, 895], [245, 866], [305, 882], [320, 920], [320, 1100], [270, 1250], [270, 1412], [85, 1412], [85, 1330], [120, 1260], [155, 1200], [148, 1060], [165, 1000], [180, 950]] } }),
    },
    lv42: {
      front: sym(408, { fist: { at: [78, 672], tint: '#b9acdf', edge: [[0, 670], [12, 668], [40, 694], [80, 690], [118, 708], [150, 690]] }, neck: 235, hip: 580, arm: [[205, 330], [155, 505], [75, 680]], leg: [[285, 640], [262, 975], [240, 1305]],
        half: { head: [[285, -5], [289, 75], [291, 100], [312, 150], [325, 170], [335, 195], [352, 205], [368, 245], [408, 272], [408, -5]],
          torso: [[266, 60], [287, 60], [291, 104], [312, 152], [325, 172], [335, 197], [352, 207], [368, 247], [408, 262], [408, 590], [372, 560], [345, 521], [306, 521], [288, 480], [247, 420], [250, 332], [268, 320], [262, 250], [266, 225]],
          pelvis: [[278, 525], [345, 518], [372, 560], [408, 570], [408, 890], [366, 862], [364, 655], [290, 562]] },
        side: { upper: [[60, 30], [170, 30], [215, 170], [262, 228], [269, 320], [253, 340], [252, 420], [205, 495], [192, 536], [112, 510], [108, 440], [70, 330]],
          fore: [[60, 440], [98, 440], [106, 500], [120, 503], [126, 520], [190, 530], [210, 528], [204, 585], [178, 625], [140, 690], [137, 800], [92, 872], [15, 872], [-5, 640], [15, 480]],
          tasset: [[222, 552], [258, 538], [298, 572], [303, 640], [290, 705], [228, 805], [152, 945], [130, 885], [160, 660]],
          thigh: [[278, 570], [368, 570], [372, 880], [346, 948], [228, 918], [220, 808], [284, 708]],
          shin: [[188, 912], [245, 893], [297, 893], [306, 935], [378, 938], [378, 1468], [108, 1468], [108, 1300], [148, 1100], [180, 1000]] } }),
      back: sym(410, { fist: { at: [78, 684], tint: '#b9acdf', edge: [[0, 690], [30, 692], [60, 708], [115, 714], [150, 700]] }, neck: 235, hip: 580, arm: [[205, 330], [155, 505], [75, 680]], leg: [[285, 640], [270, 975], [240, 1305]],
        half: { head: [[285, -5], [289, 75], [291, 92], [316, 172], [350, 172], [410, 172], [410, -5]],
          torso: [[268, 60], [287, 60], [291, 96], [322, 178], [357, 156], [410, 150], [410, 590], [372, 562], [342, 524], [310, 524], [262, 435], [252, 360], [268, 330], [264, 235], [270, 225]],
          pelvis: [[280, 527], [342, 525], [410, 568], [410, 890], [376, 885], [298, 803], [310, 645], [292, 575]] },
        side: { upper: [[60, 30], [170, 30], [215, 170], [262, 228], [269, 325], [253, 360], [252, 420], [205, 505], [180, 568], [102, 545], [112, 440], [70, 330]],
          fore: [[60, 440], [98, 440], [110, 500], [205, 520], [210, 540], [204, 585], [178, 625], [140, 690], [137, 800], [92, 872], [15, 872], [-5, 640], [15, 480]],
          tasset: [[222, 552], [258, 538], [298, 572], [306, 640], [292, 705], [228, 805], [152, 945], [130, 885], [160, 660]],
          thigh: [[278, 600], [372, 600], [380, 885], [342, 948], [226, 918], [220, 808], [286, 708]],
          shin: [[192, 912], [240, 888], [262, 866], [300, 864], [338, 888], [346, 928], [378, 945], [378, 1468], [105, 1468], [105, 1380], [148, 1100], [184, 1000]] } }),
    },
  };
  const SLOT = { helmet: ['head'], armor: ['torso', 'upperL', 'upperR'], pants: ['pelvis', 'tassetL', 'tassetR', 'thighL', 'thighR'], gloves: ['foreL', 'foreR'], boots: ['shinL', 'shinR'] };
  const has = (id) => id === 'none' || !id || !!ART[id], ready = (equip) => Object.keys(SLOT).every((s) => has(equip[s]));
  const cache = {}, done = {};
  const cut = (im, poly) => {
    const L = Array.isArray(poly[0][0]) ? poly : [poly], all = L.flat(), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), x0 = Math.max(0, Math.floor(Math.min(...xs))), y0 = Math.max(0, Math.floor(Math.min(...ys))), w = Math.min(im.width, Math.ceil(Math.max(...xs))) - x0, h = Math.min(im.height, Math.ceil(Math.max(...ys))) - y0;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.beginPath(); for (const q of L) { q.forEach(([a, b], i) => i ? x.lineTo(a - x0, b - y0) : x.moveTo(a - x0, b - y0)); x.closePath(); } x.clip(); x.drawImage(im, -x0, -y0); return { canvas: c, x: x0, y: y0, w, h };
  };
  /** Tangan ing gambar asline megar, saka adoh katon kaya capit: ing ngisor garis ugel-ugel (edge) diganti kepelan rig 3/4, diwarnani miturut set. */
  const clench = (b, im, { at, edge }, W, tint, flip) => {
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }, [t, y] = mk(im.width, im.height), [c, x] = mk(b.w, b.h);
    y.drawImage(im, 0, 0); y.globalCompositeOperation = 'multiply'; y.fillStyle = tint; y.fillRect(0, 0, t.width, t.height); y.globalCompositeOperation = 'destination-in'; y.drawImage(im, 0, 0);
    x.drawImage(b.canvas, 0, 0); x.globalCompositeOperation = 'destination-out'; x.beginPath(); const e = edge[0][0] < edge.at(-1)[0] ? edge : [...edge].reverse(); x.moveTo(-9, b.h + 9); x.lineTo(-9, e[0][1] - b.y); for (const q of e) x.lineTo(q[0] - b.x, q[1] - b.y); x.lineTo(b.w + 9, e.at(-1)[1] - b.y); x.lineTo(b.w + 9, b.h + 9); x.fill();
    x.globalCompositeOperation = 'destination-over'; x.translate(at[0] - b.x, at[1] - b.y); x.scale(flip ? -1 : 1, 1); x.drawImage(t, -W / 2, 0, W, W * im.height / im.width); return { ...b, canvas: c };
  };
  /** Kepelan saka MBURI: sing katon sisih jenthik lan telapak, dudu geger tangan. Gambare digawe tools/back-fist.py (sisih kiwa, 2x), sing tengen dicerminake. */
  const HAND = { bare: { y: 600, mir: 557, dy: 6 }, lv1: { y: 630 }, lv32: { y: 664 }, lv42: { y: 664 }, lv55: { y: 650 } };
  const clenchB = (b, im, set, edge, flip) => {
    const H = HAND[set], c = document.createElement('canvas'); c.width = b.w; c.height = b.h; const x = c.getContext('2d'), e = edge[0][0] < edge.at(-1)[0] ? edge : [...edge].reverse();
    x.drawImage(b.canvas, 0, 0); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(-9, b.h + 9); x.lineTo(-9, e[0][1] - b.y); for (const q of e) x.lineTo(q[0] - b.x, q[1] - b.y); x.lineTo(b.w + 9, e.at(-1)[1] - b.y); x.lineTo(b.w + 9, b.h + 9); x.fill();
    x.globalCompositeOperation = 'destination-over'; x.translate(-b.x, -b.y); if (flip) { x.translate(H.mir || 2 * ART[set].back.neck[0], H.dy || 0); x.scale(-1, 1); } x.drawImage(im, -10, H.y, im.width / 2, im.height / 2); return { ...b, canvas: c };
  };
  const cells = (part) => /^(thigh|shin|fore|upper|tasset)/.test(part) ? [8, 22] : [12, 14];
  /** Potong kabeh bagean siji set (sepisan wae). */
  const load = (set) => cache[set] ||= Promise.all(['front', 'back'].map(async (v) => {
    const imgUrl = `${window.ARCADE_BASE || ""}/assets/arctron/facing/${set}_${v}.webp`, fistUrl = `${window.ARCADE_BASE || ""}/assets/arctron/${v === 'back' ? `facing/${set}_back_hand.webp` : 'rig/arctron_body_fist.png'}`, im = await window.ArcadeGear.load(window.optAsset?.(imgUrl) ?? imgUrl), A = ART[set][v], fist = A.fist && await window.ArcadeGear.load(window.optAsset?.(fistUrl) ?? fistUrl).catch((e) => { if (v !== 'back') throw e; console.warn('Back hand art missing, open hand shown'); });
    return [v, Object.fromEntries(Object.entries(A.P).map(([k, p]) => { const b = cut(im, p); return [k, fist && A.fist[k] ? v === 'back' ? clenchB(b, fist, set, A.fist[k].edge, k === 'foreR') : clench(b, fist, A.fist[k], A.fist.W, A.fist.tint, k === 'foreL') : b]; }))];
  })).then((r) => { done[set] = Object.fromEntries(r); }).catch((e) => { delete cache[set]; throw e; });

  /** Siklus siji sikil. u = 0..1 (0 = tungkak napak ing ngarep), run 0 = mlaku, 1 = mlayu. z = maju, up = dhuwure ankle, tip = telapak njinjit (+) / tungkak (-). */
  function step(u, run, slip = 0) {
    u = ((u % 1) + 1) % 1; const w = window.ArcadeRig.walkFoot(u, slip), W = { z: w.x * 2, up: w.y * 2.1, tip: w.a * Math.PI / 180 }; if (!run) return W; // mlaku: langkah sing padha karo pose 3/4, diwaca saka klip
    const r = window.ArcadeRig.runFoot(u), z = r.x * 1.5, up = r.y * 1.7, tip = r.a * Math.PI / 180; return { z: lerp(W.z, z, run), up: lerp(W.up, up, run), tip: lerp(W.tip, tip, run) };
  }
  /** Pose: f = fase mlaku (radian), amp 0..1, run 0..1. Kabeh titik = [x, y, z], z+ = nyedhak kamera. Dhengkul diitung saka pinggul lan ankle (IK). */
  function solve(view, f, amp, t, run = 0, slip = 0) {
    const F = view === 'front' ? 1 : -1, out = { tip: {} }, u = f / (Math.PI * 2), cyc = C(f), [h, kn, an] = BONE.leg, L1 = kn[1] - h[1], L2 = an[1] - kn[1];
    const yaw = -amp * lerp(0.05, 0, run) * cyc, hipYaw = -0.75 * yaw, pitch = amp * lerp(0.05, 0.3, run), breath = (1 - amp) * S(t * 0.05) * 3;
    const drop = amp * lerp(36 + 14 * C(2 * f - 1), 30 + 30 * C(2 * f - 2.1), run), sway = -amp * lerp(5, 8, run) * C(f - 1.9), roll = amp * lerp(0.008, 0.012, run) * C(f - 1.9), H = BONE.hip[1] - BONE.neck[1];
    const neck = [0, H * (1 - C(pitch)), F * H * S(pitch)]; // awak mungkur maju
    for (const [s, sx, ph] of [['L', -1, 0], ['R', 1, 0.5]]) {
      const q = step(u + ph, run, slip), hz = sx * h[0] * S(hipYaw), hx = sx * h[0] * C(hipYaw) + sway, hy = h[1] + drop - sx * roll * h[0], dz = amp * q.z - hz, dy = an[1] - amp * q.up - hy;
      const D = Math.min(Math.hypot(dz, dy), L1 + L2), a = Math.atan2(dz, dy) + Math.acos(Math.min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D))), kz = L1 * S(a), ky = L1 * C(a), g = D / Math.hypot(dz, dy);
      out['leg' + s] = [[hx, hy, F * hz], [sx * lerp(kn[0], lerp(100, 122, run), amp) + sway * 0.6, hy + ky, F * (hz + kz)], [sx * lerp(an[0], lerp(84, 104, run), amp), hy + dy * g, F * (hz + dz * g)]]; out.tip[s] = amp * q.tip;
      const w = C(f + ph * 2 * Math.PI), b = -amp * lerp(0.42, 0.62, run) * w, e = Math.min(F > 0 ? 0.92 : 0.45 /* saka mburi: lengen sing maju ngadoh saka kamera, yen luwih nekuk katon gepeng */, b + amp * (lerp(0.3, 0.85, run) + 0.22 * Math.max(0, -w))), [p0, p1, p2] = BONE.arm, U = p1[1] - p0[1], V = p2[1] - p1[1];
      const ax = sx * p0[0] * C(yaw) + sway * 0.7, ay = p0[1] + drop + breath + neck[1] + sx * roll * 120, az = F * sx * p0[0] * S(yaw) + neck[2] * 0.75;
      const A = [[ax, ay, az], [ax + sx * (p1[0] - p0[0]), ay + U * C(b), az + F * U * S(b)], [ax + sx * (F > 0 ? lerp(p2[0] - p0[0], 84, amp) - amp * 70 * ease((1 - w) / 2) : p2[0] - p0[0] + amp * (-8 - 64 * ease(-w))) /* ngarep: lengen maju nekuk mlebu sithik. Mburi: tangan ing sandhing pinggul, mlebu mung yen wis ketutupan awak */, ay + U * C(b) + V * C(e), az + F * (U * S(b) + V * S(e))]];
      if (F < 0) out.hide = { ...out.hide, [s]: amp > 0.25 && w < 0 }; // saka mburi: lengen sing ngayun maju ana ing walike awak
      if (run > 0) { // mlayu (saka klip Lv.42): sikut nekuk 90 derajat. Lengen maju = kepelan nyabrang ngarep dhadha; lengen mundur = sikut munggah ing mburi, kepelan ing sandhing pinggul
        const q = ease((1 - w) / 2), B = lerp(-0.95, 0.5, q), d = norm([F > 0 ? lerp(0.02, -0.74, q) : lerp(0.14, -0.74, ease(q * 2 - 1)), lerp(0.95, -0.12, q), lerp(0.3, 0.62, q)]), L = Math.hypot(U, p1[0] - p0[0]), o = lerp(0.42, 0.3, q), k = amp * run, E = [ax + sx * L * S(o), ay + L * C(o) * C(B), az + F * L * C(o) * S(B)], H2 = [E[0] + sx * V * d[0], E[1] + V * d[1], E[2] + F * V * d[2]];
        A[1] = A[1].map((v, i) => lerp(v, E[i], k)); A[2] = A[2].map((v, i) => lerp(v, H2[i], k)); out.fwd = { ...out.fwd, [s]: k * q };
      }
      out['arm' + s] = A;
    }
    return { ...out, dy: drop, breath, sway, lean: roll, yaw, hipYaw, neck, H, F };
  }
  let tilt = 0.17; const proj = (p) => { const s = 1 + p[2] * 0.0005; return [p[0] * s, p[1] + p[2] * tilt, s]; }; // kamera rada ndhuwur: sing maju katon luwih ngisor & gedhe
  const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); };

  /** Peta kulit tangan/sikil. Saben balung dianggep TABUNG 3D: gambar nempel ing lengkunge, dadi pas miring garis-garise mlengkung & padhange melu owah, ora gepeng kaya kertas.
   * Asile [x, y, skala, padhang]. foot = { tip, F } telapak muter ing ankle; cuff = eri sarung melu lengen ngisor. */
  function limbMap(rest, pose, R, foot, cuff, body, base, roll = 0) {
    const [a, b, c] = rest, seg = (p, q, P, Q) => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uy = (q[1] - p[1]) / l, d = Q.map((v, i) => (v - P[i]) / l), n = norm(d), X0 = norm([1 - n[0] * n[0], -n[0] * n[1], -n[0] * n[2]]), X = roll > 0 ? norm([1 - n[0] * n[0] / (1.02 + n[1]), -n[0], -n[0] * n[2] / (1.02 + n[1])].map((v, i) => lerp(X0[i], v, roll))) : X0, /* roll: lengen nekuk nyabrang dhadha = muter wutuh, ora gepeng */ N = [X[1] * n[2] - X[2] * n[1], X[2] * n[0] - X[0] * n[2], X[0] * n[1] - X[1] * n[0]];
      return (x, y) => { const dx = x - p[0], dy = y - p[1], t = dx * ux + dy * uy, w = dx * uy - dy * ux, m = w / R, r = R * Math.max(0, 1 - m * m * 0.7) ** 2, e = t < 0 ? n : t > l ? n : d, o = t > l ? l : 0, B = t > l ? Q : P;
        return [B[0] + e[0] * (t - o) + X[0] * w + N[0] * r, B[1] + e[1] * (t - o) + X[1] * w + N[1] * r, B[2] + e[2] * (t - o) + X[2] * w + N[2] * r - r, 1 - 0.42 * N[1] - 0.1 * Math.abs(N[1])]; };
    }, up = seg(a, b, pose[0], pose[1]), lo = seg(b, c, pose[1], pose[2]), mix = (p, r, w) => p.map((v, i) => lerp(v, r[i], w));
    return (x, y) => {
      const w = ease((y - b[1] + 45 + (cuff ? 100 * ease((Math.abs(x - b[0]) - 35) / 30) : 0)) / 90); let q = w <= 0 ? up(x, y) : w >= 1 ? lo(x, y) : mix(up(x, y), lo(x, y), w);
      if (foot) { const v = ease((y - c[1] + 60) / 90); if (v > 0) { const h = y - c[1], z = h > 0 ? h * (foot.F > 0 ? 1.1 : -0.5) : 0, s = S(foot.tip), k = C(foot.tip), D = pose[2]; q = mix(q, [D[0] + x - c[0], D[1] + (foot.F < 0 && h > 0 ? h * Math.max(0.72, k + 0.3 * s) : h * k + z * s), D[2] + foot.F * (z * k - h * s - z), foot.F < 0 ? 1 - 0.45 * Math.max(0, s) * ease(h / 60) : 1 - 0.22 * s], v); } }
      const o = proj(q); o.push(Math.min(1.28, Math.max(0.5, q[3] * (1 + Math.min(0, q[2]) * 0.0011))));
      const top = ease((a[1] + 60 - y) / 110); return top > 0 ? mix(o, body(base[0] + x - a[0], base[1] + y - a[1]), top) : o; // pucuk pundhak / pupu nempel awak, ora melu miring
    };
  }
  /** Lempengan gear = wesi kaku: peta lentur diganti siji peta lurus (geser, puter, ukuran) sing paling pas, diukur mung saka bageyan ing antarane sendi. */
  function rigid(f, x0, x1, y0, y1, least = 0) {
    let n = 0, X = 0, Y = 0, U = 0, V = 0; const L = []; for (let i = 0; i <= 2; i++) for (let j = 0; j <= 4; j++) { const x = lerp(x0, x1, i / 2), y = lerp(y0, y1, j / 4), q = f(x, y); L.push([x, y, q[0], q[1]]); n++; X += x; Y += y; U += q[0]; V += q[1]; }
    X /= n; Y /= n; U /= n; V /= n; let xx = 0, xy = 0, yy = 0, xu = 0, yu = 0, xv = 0, yv = 0; for (const [x, y, u, v] of L) { const a = x - X, b = y - Y; xx += a * a; xy += a * b; yy += b * b; xu += a * (u - U); yu += b * (u - U); xv += a * (v - V); yv += b * (v - V); }
    const d = xx * yy - xy * xy, a = (xu * yy - yu * xy) / d, c = (xv * yy - yv * xy) / d; let b = (yu * xx - xu * xy) / d, e = (yv * xx - xv * xy) / d;
    if (e < least) { V += (y0 - Y) * (e - least); e = least; } /* sikil nekuk adoh saka kamera: katon cendhak, nanging ora nganti dadi garis; pangkale tetep ing dhengkul */ return (x, y) => [U + a * (x - X) + b * (y - Y), V + c * (x - X) + e * (y - Y)];
  }
  /** Lempengan kaku dipaku pas ing sendine: siji titik = digeser, loro titik = uga dijipukake dawane (pupu saka pinggul tekan dhengkul), dadi celana karo boots ora tau pisah. */
  function pinned(m, soft, p, e) {
    const P0 = soft(...p), O = m(...p); if (!e) return (x, y) => { const q = m(x, y); return [q[0] + P0[0] - O[0], q[1] + P0[1] - O[1]]; };
    const E0 = soft(...e), ux = [0, 1].map((i) => m(p[0] + 1, p[1])[i] - O[i]), uy = [0, 1].map((i) => (E0[i] - P0[i] - ux[i] * (e[0] - p[0])) / (e[1] - p[1])); return (x, y) => [0, 1].map((i) => P0[i] + ux[i] * (x - p[0]) + uy[i] * (y - p[1]));
  }
  /** Balung wutuh: mung diputer ing sendi lan digedhekake rata, ora dipenyet utawa dimiringake. a->A, b->B ; w = ukuran ambane. */
  function boneMap(a, b, A, B, w) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, vx = (B[0] - A[0]) / L, vy = (B[1] - A[1]) / L, k = L / l;
    return (x, y) => { const dx = x - a[0], dy = y - a[1], t = (dx * ux + dy * uy) * k, n = (dx * uy - dy * ux) * w; return [A[0] + vx * t + vy * n, A[1] + vy * t - vx * n]; };
  }
  function draw(rig, pose, X) {
    tilt = lerp(0.17, pose.tilt || 0.17, pose.amp || 0); const view = pose.view, P = solve(view, pose.stride || 0, pose.amp || 0, rig.idle || 0, pose.run || 0, pose.slip || 0), back = view === 'back', eq = rig.equip || rig.me?.equip || {}, gl = rig.gl, u = rig.P.tex.u;
    const setOf = (slot) => { const id = eq[slot]; return id && id !== 'none' && done[id] ? id : 'bare'; }, slotOf = (part) => Object.keys(SLOT).find((s) => SLOT[s].includes(part));
    const lc = C(P.lean), ls = S(P.lean), W = 200;
    const body = (px, Y) => { // awak = tabung gepeng: pundhak lan pinggul muter kosok balen. px, Y = panggonan ing balung baku
      const q = Math.min(1, Math.max(0, (Y - BONE.neck[1]) / P.H)), py = Y - BONE.hip[1], w = P.F * lerp(P.yaw, P.hipYaw, q), d = 0.6 * W * Math.sqrt(Math.max(0, 1 - (px / W) ** 2));
      const o = proj([(px * C(w) - d * S(w)) * lc - py * ls + P.sway, BONE.hip[1] + px * ls + py * lc + P.dy + P.breath * (1 - q) + P.neck[1] * (1 - q), d * (C(w) - 1) + px * S(w) + P.neck[2] * (1 - q)]); o.push(1 + 0.9 * S(w) * Math.max(-1, Math.min(1, px / W))); return o;
    };
    const trunk = (A) => { const sy = P.H / (A.hip[1] - A.neck[1]); return (x, y) => body((x - lerp(A.neck[0], A.hip[0], (y - A.neck[1]) / (A.hip[1] - A.neck[1]))) * A.w, BONE.neck[1] + (y - A.neck[1]) * sy); };
    const base = (k, s) => [(s === 'L' ? -1 : 1) * BONE[k][0][0], BONE[k][0][1]];
    const head = (A) => { const w = P.F * P.yaw * 0.35; return (x, y) => { const px = x - A.neck[0], d = 45 * Math.sqrt(Math.max(0, 1 - (px / 90) ** 2)); return proj([px * C(w) - d * S(w) + P.sway + P.H * P.lean, y - A.neck[1] + BONE.neck[1] + P.dy + P.breath * 1.2 + P.neck[1], P.neck[2] + px * S(w)]); }; };
    const arm2 = Object.fromEntries(['L', 'R'].map((s) => { // pundhak, sikut, ugel-ugel ing layar; dawane meh ajeg, dadi lengen ora mungkret kaya kertas
      const J = BONE.arm, S0 = body(...base('arm', s)), P1 = proj(P['arm' + s][1]), P2 = proj(P['arm' + s][2]), go = (A, V, l, least = 0.93) => { const L = Math.hypot(...V) || 1, k = Math.min(1.06, Math.max(least, L / l)) * l / L; return [A[0] + V[0] * k, A[1] + V[1] * k]; };
      const E = go(S0, [P1[0] - S0[0], P1[1] - S0[1]], Math.hypot(J[1][0] - J[0][0], J[1][1] - J[0][1])); return [s, { S: S0, E, H: go(E, [P2[0] - P1[0], P2[1] - P1[1]], Math.hypot(J[2][0] - J[1][0], J[2][1] - J[1][1]), back ? 0.84 : 0.93), w: (P1[2] + P2[2]) / 2 }];
    }));
    const map = (part, A) => {
      const s = part.at(-1);
      if (part === 'head') return head(A); if (part === 'torso' || part === 'neck' || part === 'waist') return trunk(A);
      if (part === 'pelvis') { const m = trunk(A), kL = proj(P.legL[1]), kR = proj(P.legR[1]), z = Math.max(P.legL[1][2], P.legR[1][2], 0), dx = (kL[0] + kR[0]) * 0.12; return (x, y) => { const q = m(x, y), h = ease((y - A.hip[1] - 70) / 230); return [q[0] * (1 + z * 0.0004 * h) + dx * h, q[1] + z * 0.1 * h]; }; } // lempengan ngarep kesurung pupu
      if (/^tasset/.test(part)) { const m = trunk(A), l = limbMap(A['leg' + s], P['leg' + s], 95, null, false, body, base('leg', s)); return (x, y) => { const p = m(x, y), q = l(x, y), h = 0.75 * ease((y - A.hip[1]) / 200); return p.map((v, i) => lerp(v, q[i], h)); }; }
      return /^(thigh|shin)/.test(part) ? limbMap(A['leg' + s], P['leg' + s], 78, { tip: P.tip[s], F: P.F }, false, body, base('leg', s)) : limbMap(A['arm' + s], P['arm' + s], 58, null, part.startsWith('fore'), body, base('arm', s), Math.min(1, 1.6 * (P.fwd?.[s] || 0)));
    };
    const legs = P.legL[2][2] < P.legR[2][2] ? ['L', 'R'] : ['R', 'L'], arms = P.armL[2][2] < P.armR[2][2] ? ['L', 'R'] : ['R', 'L'];
    const leg = legs.flatMap((s) => back ? ['shin' + s, 'thigh' + s] : ['thigh' + s, 'shin' + s]), arm = arms.flatMap((s) => back ? ['fore' + s, 'upper' + s] : ['upper' + s, 'fore' + s]);
    const mixed = setOf('armor') !== 'bare' && setOf('armor') !== setOf('pants'); // beda set: weteng polosan nutup celah pinggang
    const order = [...leg, ...(mixed ? ['waist'] : []), 'tassetL', 'tassetR', ...(back ? [...(setOf('helmet') !== 'bare' && setOf('armor') === 'bare' ? ['neck'] : []), 'head', 'torso', 'pelvis'] : [...(setOf('armor') !== 'bare' ? ['neck'] : []), 'torso', 'pelvis']), ...arm, ...(back ? [] : ['head'])];
    if (back) for (const s of ['L', 'R']) if (P.hide[s]) { order.splice(order.indexOf('fore' + s), 1); order.unshift('fore' + s); } // saka mburi: lengen sing maju ketutupan awak
    for (let part of order) {
      const under = part === 'neck' || part === 'waist'; if (part === 'neck' && back) part = 'head'; // gulu polosan ing ngisor helm / armor, ben sirah ora ngambang
      const slot = slotOf(part) || 'armor', set = under ? 'bare' : setOf(slot), tex = done[set]?.[view][part]; if (!tex) continue;
      const soft = map(part, ART[set][view]); let f = soft;
      if (set !== 'bare' && part !== 'head') {
        const A = ART[set][view], s = part.at(-1), x0 = tex.x, x1 = tex.x + tex.w, leg = A['leg' + s], arm = A['arm' + s], y = /^upper/.test(part) ? [arm[0][1] + 60, arm[1][1] - 45] : /^fore/.test(part) ? [arm[1][1] + 45, arm[2][1]] : /^thigh/.test(part) ? [leg[0][1] + 60, leg[1][1] - 45] : /^shin/.test(part) ? [leg[1][1] + 45, leg[2][1] - 60] : [tex.y, tex.y + tex.h];
        const m0 = rigid(soft, x0, x1, ...y, /^shin/.test(part) ? 0.5 : 0), pin = /^thigh/.test(part) ? [leg[0], leg[1]] : /^shin/.test(part) ? [leg[1]] : /^fore/.test(part) ? [arm[1]] : null, m = pin ? pinned(m0, soft, ...pin) : m0; f = m; if (/^shin/.test(part)) { const c = leg[2][1] - 10, g0 = rigid(soft, x0, x1, leg[2][1] + 30, tex.y + tex.h, 0.6), j = m(leg[2][0], leg[2][1]), h = g0(leg[2][0], leg[2][1]), g = (x, q) => { const o = g0(x, q); return [o[0] + j[0] - h[0], o[1] + j[1] - h[1]]; }, w = (q) => ease((q - c + 22) / 44); f = (x, q) => { const k = w(q); if (k <= 0) return m(x, q); const a = m(x, q), b = g(x, q); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; }; } // siji-sijine engsel: ankle
        if (/^upper/.test(part)) { // tameng pundhak nancep ing awak (ora melu mungkret-mulur), lengene muter ing engsel pundhak
          const [p, e] = arm, [bx, by] = base('arm', s), G = rigid((x, q) => body(bx + x - p[0], by + q - p[1]), x0, x1, tex.y, p[1] + 20), B = boneMap(p, e, G(...p), arm2[s].E, 1);
          f = (x, q) => { const k = ease((q - p[1] + 5) / 60); if (k <= 0) return G(x, q); const g = G(x, q), h = B(x, q); return [lerp(g[0], h[0], k), lerp(g[1], h[1], k)]; };
        }
      }
      if (set === 'bare' && /^upper/.test(part)) { const A = ART.bare[view], s = part.at(-1), p = A['arm' + s][0], [bx, by] = base('arm', s), G = rigid((x, q) => body(bx + x - p[0], by + q - p[1]), tex.x, tex.x + tex.w, tex.y, p[1] + 60), B = boneMap(p, A['arm' + s][1], G(...p), arm2[s].E, 1); f = (x, q) => { const k = ease((q - p[1] - 45) / 95); if (k >= 1) return B(x, q); const g = G(x, q); if (k <= 0) return g; const h = B(x, q); return [lerp(g[0], h[0], k), lerp(g[1], h[1], k)]; }; } // bodi polosan: tameng pundhak uga nancep ing awak
      if (/^fore/.test(part)) { const A = ART[set][view]['arm' + part.at(-1)], J = arm2[part.at(-1)]; const k = Math.hypot(J.H[0] - J.E[0], J.H[1] - J.E[1]) / Math.hypot(A[2][0] - A[1][0], A[2][1] - A[1][1]); f = boneMap(A[1], A[2], J.E, J.H, Math.min(k * 1.04, Math.max(k * 0.96, J.w))); } // lengen ngisor: muter ing sikut
      const at = (x, y) => { const q = f(x, y); return [X + q[0] * K, (q[1] - SOLE) * K]; }, g = cells(part), k = set === 'bare' ? 0.95 : 1.05;
      gl.uniform4f(u.flash, 1, 1, 1, Math.min(1, (rig.flashT[slot] || 0) / 9));
      if (rig.opt.volume) rig.shadow(tex, at, g[0], g[1], 0.42);
      rig.mesh(tex, at, g[0], g[1], [k, k, k, 1], false, 0.35, (x, y) => soft(x, y)[3] ?? 1);
    }
  }
  /** Lebokno gambar set menyang GPU saiki, sethithik-sethithik, ben ora sendhat pas pisanan noleh. */
  async function warm(rig, set) {
    for (const v of Object.values(done[set] || {})) for (const t of Object.values(v)) { if (!t?.canvas) continue; rig.texture(rig.form(t.canvas).canvas); await new Promise((r) => setTimeout(r)); }
  }
  window.ArcadeFacing = { ART, warm, SLOT, has, ready, load, draw, solve, step, sets: () => Object.keys(ART), loaded: (equip) => !!done.bare && Object.keys(SLOT).every((s) => !equip[s] || equip[s] === 'none' || done[equip[s]]) };
})();
