// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「探索 → 變強 → 對質」一整圈玩起來是不是真的在「玩」，而不是在看故事？
// Date: 2026-12-08
//
// 劇情 1、2 的房間：可點物件（HOTSPOT_SETS）與畫法（ROOM_DRAW）。共用的外殼、門、窗在 draw.js。
'use strict';

// ---------------------------------------------------------------------------------------------
// 劇情 1：阿澄的房間（夜裡，右手受傷）
HOTSPOT_SETS.story1 = [
  { id: 'door', x: 70, y: 300, w: 100, h: 240, walk: 150 },
  { id: 'window', x: 260, y: 110, w: 160, h: 170, walk: 340 },
  { id: 'bed', x: 200, y: 450, w: 290, h: 90, walk: 340 },
  { id: 'phone', x: 404, y: 438, w: 46, h: 24, walk: 420 },
  { id: 'frag_pillow', x: 262, y: 440, w: 40, h: 22, walk: 300, frag: true },
  { id: 'piggy', x: 596, y: 232, w: 54, h: 42, walk: 640 },
  { id: 'aidbox', x: 718, y: 222, w: 76, h: 52, walk: 760 },
  { id: 'pencup', x: 584, y: 382, w: 36, h: 48, walk: 620 },
  { id: 'book', x: 660, y: 410, w: 84, h: 24, walk: 700 },
  { id: 'frag_drawer', x: 700, y: 458, w: 36, h: 22, walk: 720, frag: true },
  { id: 'bag', x: 866, y: 468, w: 76, h: 72, walk: 860 },
  { id: 'trash', x: 958, y: 478, w: 50, h: 62, walk: 940 },
  { id: 'poster', x: 950, y: 120, w: 150, h: 120, walk: 1020 },
  { id: 'jacket', x: 1084, y: 196, w: 84, h: 200, walk: 1110 },
  { id: 'frag_jacket', x: 1112, y: 566, w: 36, h: 22, walk: 1110, frag: true },
  { id: 'money_bed', x: 316, y: 580, w: 38, h: 22, walk: 330, money: true },
];

/** 一小團紗布（藏起來的） */
function gauzeBit(x, y, R, t, rot = 0) {
  if (R.fragHint) glow(x, y, 30, 0.35 + 0.25 * Math.sin(t * 5));
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  poly([[-12, -5], [10, -8], [13, 4], [-9, 7]], '#FFFFFF', 'rgba(150,160,180,0.7)', 1);
  ctx.strokeStyle = 'rgba(200,205,215,0.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-6, -6); ctx.lineTo(-4, 6); ctx.moveTo(2, -7); ctx.lineTo(4, 5); ctx.stroke();
  ctx.restore();
}

ROOM_DRAW.story1 = function (R, t) {
  roomShell({ wall: '#DCE4EE', stripe: 'rgba(120,140,180,0.10)', wainscot: '#C9D3E0', rail: '#AFBBCB' });
  roomLamp(720, !R.dark); roomDoor(R, t); roomWindow(260, 110);
  // 窗簾
  ctx.fillStyle = '#8FA8C8'; poly([[248, 100], [282, 100], [272, 300], [244, 300]], '#8FA8C8'); poly([[398, 100], [432, 100], [436, 300], [408, 300]], '#8FA8C8');
  ctx.fillStyle = '#6E5238'; ctx.fillRect(240, 96, 200, 6);

  // 床
  ctx.fillStyle = '#8C6A4A'; ctx.fillRect(200, 470, 290, 26); ctx.fillRect(200, 420, 16, 120); ctx.fillRect(208, 496, 12, 44); ctx.fillRect(470, 496, 12, 44);
  ctx.fillStyle = '#F2F4F8'; rr(214, 448, 270, 26, 6); ctx.fill();
  ctx.fillStyle = '#7FA3CF'; rr(300, 446, 188, 34, 8); ctx.fill(); // 被子
  ctx.fillStyle = '#9DBBE0'; for (let i = 0; i < 4; i++) ctx.fillRect(316 + i * 44, 452, 18, 22);
  ctx.fillStyle = '#FFFFFF'; rr(222, 430, 76, 26, 10); ctx.fill(); // 枕頭
  ctx.strokeStyle = '#D5D9E2'; ctx.lineWidth = 1.5; ctx.stroke();
  if (!R.found.pillow) gauzeBit(282, 452, R, t, 0.2); // 枕頭下露出一角
  // 床上的手機
  ctx.save(); ctx.translate(427, 448); ctx.rotate(-0.15);
  ctx.fillStyle = '#2C3A6B'; rr(-18, -9, 36, 18, 4); ctx.fill(); ctx.fillStyle = R.phoneSeen ? '#4A5E8C' : '#BFD4FF'; ctx.fillRect(-14, -6, 28, 12);
  if (!R.clues.text) { ctx.fillStyle = '#E8564A'; ctx.beginPath(); ctx.arc(16, -8, 4, 0, 7); ctx.fill(); }
  ctx.restore();
  // 床底下的硬幣
  if (!R.moneyGot.s1_bed) { ctx.fillStyle = 'rgba(30,24,20,0.35)'; ctx.fillRect(220, 540, 250, 50); floorCoin(335, 590, t); }

  // 書架（撲滿、急救箱＝封印點）
  ctx.fillStyle = '#B38655'; ctx.fillRect(578, 274, 240, 10); ctx.fillStyle = '#8C6A4A'; ctx.fillRect(590, 284, 8, 16); ctx.fillRect(800, 284, 8, 16);
  ctx.fillStyle = '#F2A6B4'; ctx.beginPath(); ctx.ellipse(623, 256, 24, 17, 0, 0, 7); ctx.fill(); // 小豬撲滿
  ctx.beginPath(); ctx.arc(644, 252, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#D9839A'; ctx.fillRect(612, 241, 14, 3); ctx.fillStyle = '#3A2A1E'; ctx.beginPath(); ctx.arc(640, 250, 1.8, 0, 7); ctx.fill();
  ctx.fillStyle = '#F2A6B4'; ctx.fillRect(608, 270, 6, 5); ctx.fillRect(632, 270, 6, 5);
  ctx.fillStyle = '#FFFFFF'; rr(722, 228, 68, 46, 6); ctx.fill(); ctx.strokeStyle = '#C9CED8'; ctx.lineWidth = 2; ctx.stroke(); // 急救箱
  ctx.fillStyle = '#E8564A'; ctx.fillRect(750, 236, 12, 30); ctx.fillRect(741, 245, 30, 12);
  if (R.sealOpen) { ctx.fillStyle = '#FFE27A'; ctx.fillRect(776, 230, 12, 12); }
  sealGlow(R, t, 716, 222, 80, 56);
  ctx.fillStyle = '#5B7FB8'; ctx.fillRect(668, 238, 12, 36); ctx.fillStyle = '#E8786E'; ctx.fillRect(682, 244, 10, 30); ctx.fillStyle = '#5E8C4E'; ctx.fillRect(694, 240, 11, 34); // 幾本書

  // 書桌、抽屜、筆筒、聯絡簿、檯燈
  ctx.fillStyle = PAL.woodD; ctx.fillRect(560, 430, 300, 16);
  ctx.fillStyle = PAL.woodDD; ctx.fillRect(570, 446, 12, 94); ctx.fillRect(838, 446, 12, 94);
  ctx.fillStyle = '#C9A57A'; ctx.fillRect(600, 446, 150, 34); ctx.strokeStyle = '#8C6A4A'; ctx.lineWidth = 2; ctx.strokeRect(600, 446, 150, 34);
  ctx.fillStyle = '#8C6A4A'; ctx.fillRect(665, 460, 20, 5);
  if (!R.found.drawer) gauzeBit(718, 476, R, t, -0.1); // 抽屜縫卡著紗布
  ctx.fillStyle = '#5B7FB8'; rr(588, 398, 28, 32, 4); ctx.fill(); // 筆筒
  ctx.strokeStyle = '#E8564A'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(594, 400); ctx.lineTo(590, 380); ctx.stroke();
  ctx.strokeStyle = '#3B3B3B'; ctx.beginPath(); ctx.moveTo(606, 400); ctx.lineTo(610, 382); ctx.stroke();
  if (!R.clipTaken) { ctx.strokeStyle = '#C9D1DB'; ctx.lineWidth = 2; rr(598, 386, 8, 16, 4); ctx.stroke(); glow(602, 392, 14, 0.2 + 0.15 * Math.sin(t * 4)); }
  ctx.save(); ctx.translate(702, 424); ctx.rotate(0.04); // 聯絡簿
  ctx.fillStyle = '#E8786E'; rr(-40, -10, 80, 18, 3); ctx.fill(); ctx.fillStyle = '#FFFBF2'; ctx.fillRect(-34, -7, 68, 4);
  if (!R.bookSolved) poly([[18, -10], [30, -10], [24, 0], [34, 8], [16, 8]], PAL.cream);
  ctx.restore();
  ctx.strokeStyle = '#5A6280'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(820, 430); ctx.lineTo(808, 392); ctx.lineTo(830, 372); ctx.stroke(); // 檯燈
  poly([[818, 362], [852, 374], [842, 392], [814, 380]], '#F2C230', '#B5862D', 2); glow(842, 400, 70, 0.25);

  // 地上的書包（拉鍊卡住）
  ctx.save(); ctx.translate(904 + (R.bagShake || 0), 506);
  ctx.fillStyle = R.bagOpen ? '#4D6FA8' : '#3E5C93'; rr(-34, -36, 68, 70, 12); ctx.fill();
  ctx.fillStyle = '#2F4677'; rr(-26, -6, 52, 30, 6); ctx.fill();
  ctx.strokeStyle = '#C9D1DB'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-26, -24); ctx.lineTo(26, -24); ctx.stroke();
  ctx.fillStyle = '#E8C27A'; ctx.fillRect(R.bagOpen ? 22 : -4, -28, 6, 10); // 拉鍊頭
  if (R.bagOpen) { ctx.fillStyle = PAL.paper; ctx.fillRect(-16, -44, 26, 14); }
  ctx.restore();

  // 垃圾桶
  ctx.save(); ctx.translate(1003, 540); ctx.rotate(-(R.trashTip || 0) * 1.25);
  poly([[-38, -54], [4, -54], [0, 0], [-34, 0]], '#9AA6AE'); ctx.fillStyle = '#7A8590'; ctx.fillRect(-41, -60, 48, 8);
  ctx.restore();
  if (!R.trashTip) { ctx.fillStyle = '#FFFBF2'; ctx.fillRect(974, 478, 14, 8); ctx.fillStyle = '#E8786E'; ctx.fillRect(974, 478, 14, 3); } // 露出一角的紙
  if ((R.trashTip || 0) > 0.9) { ctx.fillStyle = '#EFE6D4'; ctx.beginPath(); ctx.arc(948, 534, 9, 0, 7); ctx.fill(); ctx.strokeStyle = '#C9BFA8'; ctx.lineWidth = 1; ctx.stroke(); } // 揉爛的那一頁

  // 課表
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(950, 120, 150, 120); ctx.strokeStyle = '#AFBBCB'; ctx.lineWidth = 2; ctx.strokeRect(950, 120, 150, 120);
  ctx.fillStyle = '#5B7FB8'; ctx.fillRect(950, 120, 150, 22);
  ctx.fillStyle = '#FFFFFF'; ctx.font = `bold 13px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('課表', 1025, 131);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { ctx.fillStyle = (r + c) % 3 ? '#E3ECFA' : '#FCE9C9'; ctx.fillRect(956 + c * 28, 148 + r * 22, 24, 18); }

  // 掛勾與外套（拿下來後攤在地上）
  ctx.fillStyle = '#6E5238'; ctx.fillRect(1100, 196, 50, 8); ctx.beginPath(); ctx.arc(1125, 210, 5, 0, 7); ctx.fill();
  if (!R.jacketDown) {
    poly([[1100, 214], [1150, 214], [1166, 380], [1084, 380]], '#5E8C6A', '#466E50', 2);
    ctx.fillStyle = '#466E50'; ctx.fillRect(1123, 214, 4, 160); ctx.fillRect(1094, 320, 22, 18); ctx.fillRect(1134, 320, 22, 18);
  } else {
    poly([[1060, 560], [1190, 552], [1200, 600], [1050, 606]], '#5E8C6A', '#466E50', 2);
    ctx.fillStyle = '#466E50'; ctx.fillRect(1104, 566, 34, 18);
    if (!R.found.jacket) gauzeBit(1130, 574, R, t, 0.3);
  }

  // 爸爸站在房門口（開場時）
  if (R.dadAlpha > 0) drawDad(222, 604, 1, 1, R.dadFace, false, R.dadAlpha);
};

/** 劇情 1 關燈後的黑暗：整片暗色，再挖出幾個亮的地方（手電筒、手機、月光、阿澄身邊） */
const DARK = document.createElement('canvas'); DARK.width = 1280; DARK.height = 720;
const DARK_CTX = DARK.getContext('2d');
ROOM_OVERLAY.story1 = function (R, t) {
  if (!R.dark) return;
  const d = DARK_CTX, hole = (x, y, r, a = 1) => {
    const g = d.createRadialGradient(x, y, r * 0.15, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = g; d.beginPath(); d.arc(x, y, r, 0, 7); d.fill();
  };
  d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H);
  d.fillStyle = `rgba(6,8,26,${tune.dark_alpha})`; d.fillRect(0, 0, W, H);
  d.globalCompositeOperation = 'destination-out';
  hole(340, 200, 150, 0.55); // 窗外的月光
  hole(R.hero.x, ROOM.floorY - 60, 70, 0.6); // 阿澄身邊
  if (!R.torch) hole(427, 448, 60 + 6 * Math.sin(t * 3), 0.9); // 還亮著的手機
  if (R.torch) {
    const L = R.light || { x: R.hero.x + 60, y: 460 };
    R.lightS = R.lightS || { x: L.x, y: L.y };
    R.lightS.x += (L.x - R.lightS.x) * 0.35; R.lightS.y += (L.y - R.lightS.y) * 0.35;
    hole(R.lightS.x, R.lightS.y, tune.light_radius, 1);
  }
  ctx.drawImage(DARK, 0, 0, W, H);
  if (R.torch) glow(R.lightS.x, R.lightS.y, tune.light_radius * 0.8, 0.12, '255,240,200');
  if (R.fragHint) for (const h of HOTSPOTS) if (h.frag && !R.found[h.id.slice(5)] && (h.id !== 'frag_jacket' || R.jacketDown)) glow(h.x + h.w / 2, h.y + h.h / 2, 26, 0.35 + 0.25 * Math.sin(t * 5)); // 第三層提示
};

// ---------------------------------------------------------------------------------------------
// 劇情 2：新套房（紙箱還沒拆完，爸爸在筆電視訊裡）
HOTSPOT_SETS.story2 = [
  { id: 'door', x: 70, y: 300, w: 100, h: 240, walk: 150 },
  { id: 'letter', x: 184, y: 552, w: 60, h: 30, walk: 200 },
  { id: 'window', x: 220, y: 130, w: 160, h: 170, walk: 300 },
  { id: 'bed', x: 200, y: 466, w: 230, h: 74, walk: 320 },
  { id: 'flyer2', x: 440, y: 566, w: 72, h: 28, walk: 470 },
  { id: 'notes', x: 450, y: 110, w: 260, h: 180, walk: 580 },
  { id: 'drawer', x: 770, y: 450, w: 110, h: 40, walk: 820 },
  { id: 'laptop', x: 790, y: 348, w: 132, h: 84, walk: 850 },
  { id: 'lease', x: 930, y: 410, w: 72, h: 24, walk: 950 },
  { id: 'box', x: 1040, y: 440, w: 134, h: 100, walk: 1100 },
  { id: 'dorm', x: 1070, y: 418, w: 70, h: 30, walk: 1100 },
  { id: 'money_bed', x: 288, y: 582, w: 38, h: 22, walk: 310, money: true },
];

/** 筆電：開場時螢幕裡是視訊中的爸爸，之後是上鎖／打開的資料夾 */
function drawLaptop(R, t) {
  ctx.fillStyle = '#4A5062'; poly([[786, 432], [926, 432], [934, 440], [778, 440]], '#4A5062');
  ctx.fillStyle = '#3A3F4E'; rr(796, 350, 120, 82, 6); ctx.fill();
  const sx = 802, sy = 356, sw = 108, sh = 70;
  ctx.save(); ctx.beginPath(); ctx.rect(sx, sy, sw, sh); ctx.clip();
  if (R.dadAlpha > 0) {
    ctx.fillStyle = '#E9DCC4'; ctx.fillRect(sx, sy, sw, sh);
    ctx.globalAlpha = R.dadAlpha; drawDad(sx + sw / 2, sy + 118, 0.56, -1, R.dadFace, false); ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = '#26345C'; ctx.fillRect(sx, sy, sw, sh);
    ctx.fillStyle = R.folderOpen ? '#FFE27A' : '#E8C27A'; rr(sx + 34, sy + 18, 40, 30, 3); ctx.fill(); ctx.fillRect(sx + 34, sy + 14, 16, 6);
    if (!R.folderOpen) { ctx.fillStyle = '#6E6878'; rr(sx + 48, sy + 30, 12, 10, 2); ctx.fill(); ctx.strokeStyle = '#6E6878'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx + 54, sy + 30, 4, Math.PI, 0); ctx.stroke(); }
    ctx.fillStyle = '#BFD4FF'; ctx.font = `10px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('實付金額', sx + 54, sy + 58);
  }
  ctx.restore();
  glow(856, 392, 80, R.dadAlpha > 0 ? 0.3 : 0.15, '190,210,255');
}

ROOM_DRAW.story2 = function (R, t) {
  roomShell({ wall: '#F1EADF', stripe: 'rgba(190,170,140,0.08)', wainscot: '#E6DCCB', rail: '#CDBFA6', floor: '#C9A87E' });
  // 吸頂燈
  ctx.fillStyle = '#FFF6DE'; ctx.beginPath(); ctx.ellipse(700, 76, 60, 12, 0, 0, Math.PI); ctx.fill(); glow(700, 120, 240, 0.18);
  roomDoor(R, t); roomWindow(220, 130);
  ctx.fillStyle = '#B5C7A0'; poly([[208, 120], [238, 120], [230, 310], [204, 310]], '#B5C7A0'); poly([[362, 120], [392, 120], [396, 310], [370, 310]], '#B5C7A0');
  // 門口地上的信封（補助核定）
  ctx.save(); ctx.translate(214, 568); ctx.rotate(-0.08);
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-28, -13, 56, 26); ctx.strokeStyle = '#C9C2B0'; ctx.lineWidth = 1.5; ctx.strokeRect(-28, -13, 56, 26);
  ctx.beginPath(); ctx.moveTo(-28, -13); ctx.lineTo(0, 4); ctx.lineTo(28, -13); ctx.stroke(); ctx.fillStyle = '#4F7CB8'; ctx.fillRect(12, -9, 10, 7);
  ctx.restore();
  // 低床
  ctx.fillStyle = '#8C6A4A'; ctx.fillRect(200, 500, 230, 20); ctx.fillRect(206, 520, 10, 20); ctx.fillRect(414, 520, 10, 20);
  ctx.fillStyle = '#FFFFFF'; rr(204, 476, 222, 28, 6); ctx.fill(); ctx.fillStyle = '#E8786E'; rr(290, 474, 138, 30, 8); ctx.fill();
  ctx.fillStyle = '#F7EFD9'; rr(210, 466, 64, 22, 8); ctx.fill();
  if (!R.moneyGot.s2_bed) floorCoin(307, 592, t);
  // 地上的仲介傳單（誤導）
  if (!R.clues.flyer2) { ctx.save(); ctx.translate(476, 580); ctx.rotate(0.1); ctx.fillStyle = '#E3F0FF'; ctx.fillRect(-34, -12, 68, 24); ctx.fillStyle = '#C0392B'; ctx.font = `bold 11px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('套房2萬起', 0, 0); ctx.restore(); }

  // 軟木板上的看房便條（排好前歪斜錯位）
  ctx.fillStyle = '#C79A64'; ctx.fillRect(450, 110, 260, 180); ctx.strokeStyle = '#8C6A4A'; ctx.lineWidth = 6; ctx.strokeRect(450, 110, 260, 180);
  const notes = STORY2.puzzles.sort.items, mess = [2, 4, 0, 3, 1];
  for (let i = 0; i < 5; i++) {
    const k = R.wallSolved ? i : mess[i], x = 476 + i * 46, y = 160 + (R.wallSolved ? 0 : ((i * 37) % 3 - 1) * 26), rot = R.wallSolved ? 0 : ((i * 53) % 5 - 2) * 0.12;
    ctx.save(); ctx.translate(x + 18, y + 20); ctx.rotate(rot);
    ctx.fillStyle = notes[k].color; ctx.fillRect(-20, -22, 40, 44);
    ctx.fillStyle = 'rgba(90,70,50,0.5)'; for (let l = 0; l < 4; l++) ctx.fillRect(-14, -10 + l * 8, 26 - l * 4, 2);
    ctx.fillStyle = '#E8564A'; ctx.beginPath(); ctx.arc(0, -20, 3, 0, 7); ctx.fill();
    ctx.restore();
  }
  if (R.wallSolved) { ctx.strokeStyle = 'rgba(255,210,122,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(480, 238); ctx.lineTo(690, 238); ctx.stroke(); }

  // 書桌、抽屜、筆電、租約
  ctx.fillStyle = PAL.woodD; ctx.fillRect(740, 432, 280, 16);
  ctx.fillStyle = PAL.woodDD; ctx.fillRect(750, 448, 12, 92); ctx.fillRect(998, 448, 12, 92);
  ctx.fillStyle = '#C9A57A'; ctx.fillRect(770, 448, 110, 38); ctx.strokeStyle = '#8C6A4A'; ctx.lineWidth = 2; ctx.strokeRect(770, 448, 110, 38); ctx.fillStyle = '#8C6A4A'; ctx.fillRect(815, 464, 20, 5);
  if (!R.cutterTaken) { ctx.fillStyle = '#F2C230'; ctx.fillRect(850, 482, 18, 4); }
  drawLaptop(R, t);
  ctx.save(); ctx.translate(966, 424); ctx.rotate(-0.05); ctx.fillStyle = '#FFFBF2'; ctx.fillRect(-34, -10, 68, 18); ctx.fillStyle = '#C9C2B0'; for (let l = 0; l < 3; l++) ctx.fillRect(-28, -6 + l * 5, 50, 2); ctx.fillStyle = '#C0392B'; ctx.beginPath(); ctx.arc(24, 4, 4, 0, 7); ctx.fill(); ctx.restore();

  // 媽媽寄來的紙箱
  ctx.fillStyle = '#C79A64'; ctx.fillRect(1040, 448, 134, 92); ctx.strokeStyle = '#9C7646'; ctx.lineWidth = 2; ctx.strokeRect(1040, 448, 134, 92);
  if (!R.boxOpen) { ctx.fillStyle = 'rgba(230,220,190,0.85)'; ctx.fillRect(1100, 448, 14, 92); ctx.fillRect(1040, 440, 134, 10); }
  else { poly([[1040, 448], [1076, 448], [1060, 418], [1030, 426]], '#D4AC78', '#9C7646', 2); poly([[1174, 448], [1138, 448], [1154, 418], [1184, 426]], '#D4AC78', '#9C7646', 2); }
  ctx.fillStyle = '#8C6A4A'; ctx.font = `bold 13px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('媽媽寄', 1072, 500);
  if (!R.moneyGot.s2_box) { ctx.fillStyle = '#E8564A'; ctx.fillRect(1146, 478, 18, 26); ctx.fillStyle = '#F2C230'; ctx.fillRect(1150, 486, 10, 3); }
  if (R.albumDone) { // 箱子上的宿舍照片（封印點）
    ctx.save(); ctx.translate(1105, 432); ctx.rotate(-0.06); ctx.fillStyle = '#F4EAD6'; ctx.fillRect(-30, -12, 60, 24); ctx.fillStyle = '#B8A88C'; ctx.fillRect(-26, -9, 52, 16); ctx.restore();
    sealGlow(R, t, 1068, 414, 74, 36);
  }
};

// ---------------------------------------------------------------------------------------------
// 劇情 4 的家人：媽媽（四種表情和爸爸一樣：stern / defensive / soft / neutral）
/** 媽媽。x,y 是腳底中心；seated 坐著（被餐桌擋住下半身時也可以用） */
function drawMom(x, y, s = 1, dir = -1, face = 'stern', seated = false, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(s * dir, s);
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(0, 0, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
  // 腿（深色長褲）與拖鞋
  ctx.strokeStyle = '#4A4E66'; ctx.lineWidth = 12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -52); ctx.lineTo(-7, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(7, -52); ctx.lineTo(8, -6); ctx.stroke();
  ctx.fillStyle = '#C9706A'; rr(-15, -8, 18, 8, 3); ctx.fill(); rr(0, -8, 18, 8, 3); ctx.fill();
  // 身體：玫瑰色上衣＋圍裙
  const top = '#C7756B';
  ctx.fillStyle = top; rr(-20, -110, 40, 62, 12); ctx.fill();
  ctx.fillStyle = '#F3E6CF'; rr(-14, -96, 28, 50, 6); ctx.fill();
  ctx.strokeStyle = '#E2CFA8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, -80); ctx.lineTo(14, -80); ctx.stroke();
  // 手臂：防衛時交叉
  ctx.strokeStyle = top; ctx.lineWidth = 12;
  if (face === 'defensive') {
    ctx.beginPath(); ctx.moveTo(-17, -100); ctx.lineTo(14, -80); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(17, -100); ctx.lineTo(-14, -84); ctx.stroke();
    ctx.fillStyle = PAL.skin; ctx.beginPath(); ctx.arc(16, -80, 5.5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(-16, -84, 5.5, 0, 7); ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(-18, -100); ctx.lineTo(-22, -60); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18, -100); ctx.lineTo(22, -60); ctx.stroke();
    ctx.fillStyle = PAL.skin; ctx.beginPath(); ctx.arc(-22, -56, 5.5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(22, -56, 5.5, 0, 7); ctx.fill();
  }
  // 頭與頭髮（後腦挽起的髮髻）
  ctx.fillStyle = '#3A2A24'; ctx.beginPath(); ctx.arc(-20, -150, 13, 0, 7); ctx.fill();
  ctx.fillStyle = PAL.skin; ctx.beginPath(); ctx.arc(0, -136, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3A2A24'; ctx.beginPath();
  ctx.moveTo(-27, -132); ctx.quadraticCurveTo(-30, -166, 0, -165); ctx.quadraticCurveTo(28, -166, 27, -136);
  ctx.quadraticCurveTo(18, -150, 2, -148); ctx.quadraticCurveTo(-16, -152, -22, -128); ctx.fill();
  ctx.fillStyle = '#E8564A'; ctx.fillRect(-26, -156, 8, 4); // 髮夾
  drawFace(0, -132, face, '#2A1E1A');
  ctx.restore();
}
/** 這個劇情的家人：媽媽或爸爸 */
function drawFam(x, y, s, dir, face, seated, alpha) { (ST.familyLook === 'mom' ? drawMom : drawDad)(x, y, s, dir, face, seated, alpha); }

// ---------------------------------------------------------------------------------------------
// 劇情 4：週末回家的房間（平常沒人住，被當成儲藏室）
HOTSPOT_SETS.story4 = [
  { id: 'door', x: 70, y: 300, w: 100, h: 240, walk: 150 },
  { id: 'window', x: 520, y: 110, w: 160, h: 150, walk: 600 },
  { id: 'boxes', x: 220, y: 330, w: 250, h: 210, walk: 350 },
  { id: 'jar', x: 590, y: 300, w: 44, h: 46, walk: 620 },
  { id: 'folder', x: 652, y: 296, w: 54, h: 50, walk: 680 },
  { id: 'photo', x: 724, y: 292, w: 56, h: 54, walk: 750 },
  { id: 'schedule', x: 600, y: 410, w: 100, h: 28, walk: 650 },
  { id: 'group', x: 726, y: 404, w: 64, h: 34, walk: 750 },
  { id: 'bed', x: 870, y: 440, w: 280, h: 100, walk: 980 },
  { id: 'phone', x: 1030, y: 432, w: 44, h: 24, walk: 1040 },
  { id: 'rack', x: 1170, y: 180, w: 90, h: 320, walk: 1160 },
  { id: 'money_bed', x: 930, y: 580, w: 38, h: 22, walk: 950, money: true },
];

ROOM_DRAW.story4 = function (R, t) {
  roomShell({ wall: '#EFE3D0', stripe: 'rgba(170,130,90,0.08)', wainscot: '#D9C6A8', rail: '#BFA27E' });
  roomLamp(720, true); roomDoor(R, t); roomWindow(520, 110);
  ctx.fillStyle = '#E8B04A'; poly([[508, 100], [540, 100], [532, 270], [504, 270]], '#E8B04A'); poly([[660, 100], [692, 100], [696, 270], [668, 270]], '#E8B04A');
  ctx.fillStyle = '#6E5238'; ctx.fillRect(500, 96, 200, 6);

  // 紙箱堆（左邊）：最上面一箱開著
  const box = (x, y, w, h, c = '#C99B6B') => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#8C6A4A'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h); ctx.fillStyle = '#B5864F'; ctx.fillRect(x + w / 2 - 8, y, 16, h); };
  box(230, 450, 130, 90); box(360, 460, 100, 80, '#D2A877'); box(250, 380, 110, 70, '#D2A877'); box(362, 400, 92, 60);
  if (!R.flyerFound) { // 開著的那箱，露出東西
    poly([[250, 380], [230, 352], [290, 362], [300, 380]], '#B5864F'); poly([[360, 380], [384, 350], [330, 360], [312, 380]], '#B5864F');
    ctx.fillStyle = '#B9746A'; rr(268, 368, 40, 16, 6); ctx.fill(); ctx.fillStyle = '#7FA3CF'; ctx.fillRect(310, 364, 30, 18);
    glow(305, 372, 40, 0.15 + 0.1 * Math.sin(t * 3));
  }
  ctx.fillStyle = '#5A4A3A'; ctx.font = `bold 14px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('冬衣', 295, 495); ctx.fillText('雜物', 410, 500);

  // 書架（零錢罐、資料夾＝封印點、阿嬤和姊姊的合照）
  ctx.fillStyle = '#B38655'; ctx.fillRect(578, 344, 220, 10); ctx.fillStyle = '#8C6A4A'; ctx.fillRect(590, 354, 8, 14); ctx.fillRect(780, 354, 8, 14);
  ctx.fillStyle = 'rgba(200,225,240,0.75)'; rr(594, 306, 36, 38, 6); ctx.fill(); ctx.strokeStyle = '#8FA8C8'; ctx.lineWidth = 2; ctx.stroke(); // 零錢罐
  if (!R.moneyGot.s4_jar) { ctx.fillStyle = '#E8B04A'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(604 + (i % 3) * 8, 336 - Math.floor(i / 3) * 6, 5, 3, 0, 0, 7); ctx.fill(); } }
  if (R.hasMirror && !R.sealOpen) glow(678, 322, 95, 0.5 + 0.3 * (0.5 + 0.5 * Math.sin(t * 2.4)), '120,150,255'); // 光在資料夾後面
  ctx.fillStyle = '#E8786E'; ctx.fillRect(656, 300, 44, 44); ctx.fillStyle = '#FFFBF2'; ctx.fillRect(662, 306, 32, 10); // 資料夾
  if (R.sealOpen) { ctx.fillStyle = '#FFE27A'; ctx.fillRect(688, 330, 10, 10); }
  sealGlow(R, t, 650, 294, 58, 54);
  if (R.hasMirror && !R.sealOpen) { // 資料夾在淺色牆前，光要再亮一點才看得出來
    const p = 0.5 + 0.5 * Math.sin(t * 2.4);
    ctx.strokeStyle = `rgba(110,140,255,${0.55 + 0.35 * p})`; ctx.lineWidth = 3; ctx.setLineDash([6, 4]); ctx.strokeRect(648, 292, 62, 58); ctx.setLineDash([]);
  }
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(726, 296, 52, 48); ctx.fillStyle = '#BCD9EE'; ctx.fillRect(730, 300, 44, 34); // 合照
  ctx.fillStyle = '#8C6A4A'; ctx.beginPath(); ctx.arc(744, 322, 6, 0, 7); ctx.arc(760, 320, 6, 0, 7); ctx.fill();

  // 書桌：課表、平板（同學群組）
  ctx.fillStyle = PAL.woodD; ctx.fillRect(560, 436, 260, 16);
  ctx.fillStyle = PAL.woodDD; ctx.fillRect(570, 452, 12, 88); ctx.fillRect(798, 452, 12, 88);
  ctx.save(); ctx.translate(650, 428); ctx.rotate(-0.03);
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-46, -12, 92, 22); ctx.strokeStyle = '#5B7FB8'; ctx.lineWidth = 2; ctx.strokeRect(-46, -12, 92, 22);
  for (let c = 0; c < 7; c++) for (let r = 0; r < 2; r++) { ctx.fillStyle = R.planDone && ((c === 4) || (c >= 5 && r === 0)) ? '#F2C230' : (c + r) % 3 ? '#E3ECFA' : '#FCE9C9'; ctx.fillRect(-42 + c * 12.5, -8 + r * 9, 10, 7); }
  ctx.restore();
  if (!R.clues.group) { ctx.fillStyle = '#3A3F4E'; rr(730, 410, 56, 26, 4); ctx.fill(); ctx.fillStyle = '#BFD4FF'; ctx.fillRect(734, 413, 48, 19); ctx.fillStyle = '#E8564A'; ctx.beginPath(); ctx.arc(784, 410, 4, 0, 7); ctx.fill(); }

  // 床（堆著媽媽收下來的衣服）＋姊姊傳訊息的手機
  ctx.fillStyle = '#8C6A4A'; ctx.fillRect(870, 480, 280, 24); ctx.fillRect(1134, 430, 16, 110); ctx.fillRect(878, 504, 12, 36); ctx.fillRect(1124, 504, 12, 36);
  ctx.fillStyle = '#F2F4F8'; rr(880, 458, 256, 26, 6); ctx.fill();
  ctx.fillStyle = '#C9B8E0'; rr(880, 452, 150, 32, 8); ctx.fill();
  [['#E8786E', 890, 440], ['#7FA3CF', 930, 436], ['#F3E6CF', 970, 442], ['#9FCB9A', 900, 428]].forEach(([c, x, y]) => { ctx.fillStyle = c; rr(x, y, 54, 16, 5); ctx.fill(); });
  ctx.save(); ctx.translate(1052, 450); ctx.rotate(0.1);
  ctx.fillStyle = '#2C3A6B'; rr(-18, -9, 36, 18, 4); ctx.fill(); ctx.fillStyle = R.voiceDone ? '#4A5E8C' : '#9FE1CB'; ctx.fillRect(-14, -6, 28, 12);
  if (!R.voiceDone) { ctx.fillStyle = '#E8564A'; ctx.beginPath(); ctx.arc(16, -8, 4, 0, 7); ctx.fill(); glow(0, 0, 30, 0.15 + 0.1 * Math.sin(t * 4)); }
  ctx.restore();
  if (!R.moneyGot.s4_bed) { ctx.fillStyle = 'rgba(30,24,20,0.3)'; ctx.fillRect(890, 540, 240, 50); floorCoin(948, 590, t); }

  // 曬衣架（媽媽的衣服）
  ctx.strokeStyle = '#9AA6AE'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(1180, 540); ctx.lineTo(1180, 190); ctx.moveTo(1250, 540); ctx.lineTo(1250, 190); ctx.moveTo(1170, 196); ctx.lineTo(1262, 196); ctx.stroke();
  [['#C7756B', 1186, 60], ['#F3E6CF', 1214, 80], ['#7FA3CF', 1236, 56]].forEach(([c, x, h]) => { ctx.strokeStyle = '#6E7480'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, 196); ctx.lineTo(x, 206); ctx.stroke(); poly([[x - 12, 206], [x + 12, 206], [x + 15, 206 + h], [x - 15, 206 + h]], c, 'rgba(0,0,0,0.15)', 1); });

  // 媽媽站在房門口（開場時）
  if (R.dadAlpha > 0) drawMom(222, 604, 1, 1, R.dadFace, false, R.dadAlpha);
};

/** 劇情 4 對質：餐桌。阿澄坐左邊、媽媽坐右邊、爸爸坐在中間後面；桌上有碗盤（推卡時會擋路） */
const DINNER = { top: 446, bot: 522, x0: 250, x1: 1030, dishes: [[540, 474, 30, 'soup'], [640, 496, 24, 'rice'], [716, 462, 26, 'veg'], [600, 458, 18, 'rice']], hand: [440, 486], goal: 800 };
function drawDinner(C, t) {
  ctx.fillStyle = '#E9DCC4'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#D9C6A8'; ctx.fillRect(0, 380, W, 340);
  ctx.fillStyle = '#C9B48E'; ctx.fillRect(0, 376, W, 6);
  // 牆上的月曆、時鐘、吊燈
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(120, 120, 100, 120); ctx.fillStyle = '#E8786E'; ctx.fillRect(120, 120, 100, 24);
  ctx.fillStyle = '#FFFBF2'; ctx.beginPath(); ctx.arc(1160, 150, 40, 0, 7); ctx.fill(); ctx.strokeStyle = '#8C6A4A'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = '#3B2B25'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(1160, 150); ctx.lineTo(1160, 124); ctx.moveTo(1160, 150); ctx.lineTo(1178, 158); ctx.stroke();
  ctx.strokeStyle = '#6E5238'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(640, 0); ctx.lineTo(640, 70); ctx.stroke();
  poly([[600, 70], [680, 70], [700, 100], [580, 100]], '#F2C230', '#B5862D', 2);
  ctx.fillStyle = `rgba(12,14,36,${0.1 + (C.max - C.open) * tune.mood_dim_per_close})`; ctx.fillRect(0, 0, W, H); // 心門關得越多越暗
  glow(640, 150, 260, 0.12 + 0.05 * C.open);
  // 人物（被桌子擋住下半身）
  drawHero(360, 600, 1.55, 1, 0, C.heroFace);
  drawDad(640, 560, 1.15, -1, 'neutral', false);
  drawMom(870, 600, 1.6, -1, C.dadFace, false);
  drawCat(190, 600, 1, 1, t, true);
  // 桌子
  poly([[DINNER.x0 + 30, DINNER.top], [DINNER.x1 - 30, DINNER.top], [DINNER.x1, DINNER.bot], [DINNER.x0, DINNER.bot]], '#B07A4A', '#7A5230', 3);
  ctx.fillStyle = '#8C5E36'; ctx.fillRect(DINNER.x0, DINNER.bot, DINNER.x1 - DINNER.x0, 16);
  // 推到這裡就到媽媽面前了
  ctx.fillStyle = `rgba(255,210,122,${C.push ? 0.18 + 0.1 * Math.sin(t * 5) : 0.06})`; ctx.fillRect(DINNER.goal, DINNER.top + 4, DINNER.x1 - 30 - DINNER.goal, DINNER.bot - DINNER.top - 8);
  // 碗盤
  for (const [x, y, r, k] of DINNER.dishes) {
    ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 5, r, r * 0.45, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.45, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#9DBBE0'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = k === 'soup' ? '#E8B04A' : k === 'veg' ? '#7FB069' : '#FFFBF2'; ctx.beginPath(); ctx.ellipse(x, y - 1, r * 0.72, r * 0.3, 0, 0, 7); ctx.fill();
    if (k === 'soup' && !RM()) for (let i = 0; i < 2; i++) { ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 6 + i * 12, y - 12); ctx.quadraticCurveTo(x - 10 + i * 12 + Math.sin(t * 2 + i) * 4, y - 26, x - 4 + i * 12, y - 38); ctx.stroke(); }
  }
  // 正在推的卡
  if (C.push) {
    const p = C.push;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0);
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(-30, -14, 64, 34);
    ctx.fillStyle = '#FFFBF2'; rr(-32, -18, 64, 34, 6); ctx.fill(); ctx.strokeStyle = p.k.startsWith('k_') ? '#E8B04A' : '#8C6A4A'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = PAL.ink; ctx.font = `bold 11px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const nm = clueData(p.k).name; ctx.fillText(nm.length > 6 ? nm.slice(0, 6) + '…' : nm, 0, -1);
    ctx.restore();
    if (!p.drag && !RM()) { ctx.fillStyle = 'rgba(255,240,210,0.9)'; ctx.font = `bold 26px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('→', p.x + 54 + Math.sin(t * 5) * 6, p.y + 2); }
  }
  drawHeartDoor(1100, 300, C.open, C.max, t, C.pulse);
}
