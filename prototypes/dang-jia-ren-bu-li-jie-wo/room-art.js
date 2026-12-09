// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「探索 → 變強 → 對質」一整圈玩起來是不是真的在「玩」，而不是在看故事？
// Date: 2026-12-09
// 程式美術強化（config 的 room_art = 1）：同樣是程式畫，但加上光影、接觸陰影、材質、描邊與生活小物件。
// 不會動的部分先畫進一張快取圖（raCached），每一格只畫會動的東西，所以不會變慢。
// 動作照「克制」的原則：小幅度、附著在物件上、由時間 t 算出每一格；減少動態效果（RM）時全部停住。

/** 線稿色：家具、物件、角色描邊都用這個 */
const INK = '#4A3C34';
/** 固定的雜湊亂數（畫面裝飾用，不動到遊戲的 rng） */
function raHash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
/** 用線稿色描目前的路徑 */
function raInk(lw = 1.6, c = INK) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
/** 填色＋描邊的方塊；r 是圓角 */
function raBox(x, y, w, h, fill, r = 0, lw = 1.6) {
  ctx.beginPath(); if (r) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  ctx.fillStyle = fill; ctx.fill(); if (lw) raInk(lw);
}
function raVG(y0, y1, c0, c1) { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; }
function raHG(x0, x1, c0, c1) { const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; }
/** 柔和的影子：形狀畫在畫面外，只留下 shadowBlur 的影子。fn 只要建立路徑 */
function raSoft(fn, blur, color, ox = 0, oy = 0) {
  const m = ctx.getTransform(), k = Math.hypot(m.a, m.b) || 1;
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = blur * k; ctx.shadowOffsetX = (ox + 3000) * k; ctx.shadowOffsetY = oy * k;
  ctx.translate(-3000, 0); ctx.beginPath(); fn(); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore();
}
/** 木紋：在方塊裡畫幾條淡淡的波浪線 */
function raGrain(x, y, w, h, seed, col = 'rgba(110,78,48,0.22)', n = 4) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.strokeStyle = col; ctx.lineWidth = 1;
  for (let i = 0; i < n; i++) {
    const gy = y + h * (i + 0.5 + (raHash(seed + i) - 0.5) * 0.6) / n, a = 1.5 + raHash(seed + i * 7) * 2.5, f = 0.02 + raHash(seed + i * 3) * 0.03;
    ctx.beginPath(); for (let gx = x; gx <= x + w; gx += 6) ctx.lineTo(gx, gy + Math.sin(gx * f + i) * a); ctx.stroke();
  }
  ctx.restore();
}
/** 鑲板：門、衣櫃上的凹面板（左上亮、右下暗） */
function raPanel(x, y, w, h) {
  ctx.fillStyle = 'rgba(0,0,0,0.06)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,240,215,0.45)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + w, y + h); ctx.lineTo(x + w, y); ctx.moveTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.stroke();
  ctx.strokeStyle = 'rgba(70,45,25,0.4)'; ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
}

// ---------------------------------------------------------------------------------------------
// 快取：不會動的那一層只在 key 改變（或視窗大小改變）時重畫
const RA_CACHE = { key: null, cv: document.createElement('canvas') };
function raCached(key, fn) {
  if (ctx !== MAIN_CTX) { fn(); return; } // 畫進小畫布（例如截圖測試）時直接畫
  const m = ctx.getTransform(), k = Math.hypot(m.a, m.b) || 1, full = `${key}|${k.toFixed(3)}`;
  const cv = RA_CACHE.cv;
  if (RA_CACHE.key !== full) {
    cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    const old = ctx; ctx = cv.getContext('2d'); ctx.setTransform(k, 0, 0, k, 0, 0); ctx.imageSmoothingEnabled = true;
    try { fn(); } finally { ctx = old; }
    RA_CACHE.key = full;
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(cv, 0, 0); ctx.restore();
}

// ---------------------------------------------------------------------------------------------
// 房間的殼：牆（壁紙＋護牆板）、地板（木條往前變寬）、牆角陰影、外框
/** 牆與地板。col：wall 牆色、wains 護牆板色、floor 地板色 */
function raShell(col) {
  ctx.fillStyle = PAL.night; ctx.fillRect(0, 0, W, H);
  // 牆：上淡下深一點
  ctx.fillStyle = raVG(70, 420, col.wallTop, col.wall); ctx.fillRect(40, 70, 1200, 350);
  // 壁紙：細直紋＋小點
  ctx.fillStyle = 'rgba(120,140,150,0.07)'; for (let x = 40; x < 1240; x += 28) ctx.fillRect(x, 70, 10, 350);
  ctx.fillStyle = 'rgba(120,140,150,0.12)'; for (let y = 92; y < 410; y += 28) for (let x = 54 + ((y / 28) % 2) * 14; x < 1240; x += 28) { ctx.beginPath(); ctx.arc(x, y, 1.3, 0, 7); ctx.fill(); }
  // 護牆板：直條木板
  ctx.fillStyle = raVG(420, 540, col.wains, col.wainsD); ctx.fillRect(40, 420, 1200, 120);
  ctx.strokeStyle = 'rgba(80,90,90,0.18)'; ctx.lineWidth = 1; for (let x = 40; x < 1240; x += 40) { ctx.beginPath(); ctx.moveTo(x, 426); ctx.lineTo(x, 528); ctx.stroke(); }
  raBox(40, 414, 1200, 8, col.rail, 0, 1.2); // 腰線
  raBox(40, 526, 1200, 14, col.base, 0, 1.2); // 踢腳板
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(40, 527, 1200, 2);
  raFloor(40, 1240, 540, 670, col.floor);
  // 牆角陰影：天花板下、牆與地板交界、左右牆邊
  ctx.fillStyle = raVG(70, 110, 'rgba(40,40,60,0.22)', 'rgba(40,40,60,0)'); ctx.fillRect(40, 70, 1200, 40);
  ctx.fillStyle = raVG(540, 566, 'rgba(40,30,25,0.30)', 'rgba(40,30,25,0)'); ctx.fillRect(40, 540, 1200, 26);
  ctx.fillStyle = raHG(40, 90, 'rgba(40,40,60,0.18)', 'rgba(40,40,60,0)'); ctx.fillRect(40, 70, 50, 600);
  ctx.fillStyle = raHG(1240, 1190, 'rgba(40,40,60,0.18)', 'rgba(40,40,60,0)'); ctx.fillRect(1190, 70, 50, 600);
}
/** 木地板：一排一排往前（往下）變寬，每條木板顏色略不同，有接縫與木紋 */
function raFloor(x0, x1, y0, y1, base) {
  const rows = [14, 18, 22, 26, 30, 34], tot = rows.reduce((a, b) => a + b, 0), k = (y1 - y0) / tot;
  const tones = base; let y = y0;
  rows.forEach((rh0, i) => {
    const rh = rh0 * k; let x = x0 - raHash(i * 13) * 120;
    while (x < x1) {
      const len = 150 + raHash(i * 31 + x) * 110, tone = tones[Math.floor(raHash(i * 7 + x * 0.3) * tones.length)];
      const px = Math.max(x, x0), pw = Math.min(x + len, x1) - px;
      ctx.fillStyle = tone; ctx.fillRect(px, y, pw, rh);
      raGrain(px, y, pw, rh, i * 100 + x, 'rgba(110,78,48,0.16)', 2);
      ctx.strokeStyle = 'rgba(74,60,52,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + len, y); ctx.lineTo(x + len, y + rh); ctx.stroke();
      x += len;
    }
    ctx.strokeStyle = 'rgba(74,60,52,0.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    ctx.fillStyle = 'rgba(255,240,215,0.10)'; ctx.fillRect(x0, y + 1, x1 - x0, 1.5);
    y += rh;
  });
  ctx.fillStyle = raVG(y0 + 40, y1, 'rgba(50,35,28,0)', 'rgba(50,35,28,0.22)'); ctx.fillRect(x0, y0 + 40, x1 - x0, y1 - y0 - 40); // 越靠前越暗
}
/** 娃娃屋的外框（剖開的牆），最後畫，蓋住光影的邊 */
function raFrame() {
  ctx.fillStyle = PAL.night; ctx.fillRect(0, 0, W, 50); ctx.fillRect(0, 690, W, 30); ctx.fillRect(0, 0, 20, H); ctx.fillRect(1260, 0, 20, H);
  const fw = '#5B4636', fl = '#7A604A';
  ctx.fillStyle = fw; ctx.fillRect(20, 50, 1240, 20); ctx.fillRect(20, 50, 20, 640); ctx.fillRect(1240, 50, 20, 640); ctx.fillRect(20, 670, 1240, 20);
  ctx.fillStyle = fl; ctx.fillRect(20, 50, 1240, 4); ctx.fillRect(20, 50, 4, 640); // 切面的亮邊
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(20, 50, 1240, 640); ctx.strokeRect(40, 70, 1200, 600);
}
/** 夜晚的光：整體偏冷、吊燈的暖光圈、窗邊的月光（窗格的光斑落在地板） */
function raNightLight(lamp, win) {
  ctx.save(); ctx.beginPath(); ctx.rect(40, 70, 1200, 600); ctx.clip();
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#E2DDF0'; ctx.fillRect(40, 70, 1200, 600);
  ctx.globalCompositeOperation = 'screen';
  let g = ctx.createRadialGradient(lamp.x, lamp.y, 10, lamp.x, lamp.y, lamp.r);
  g.addColorStop(0, 'rgba(255,200,135,0.42)'); g.addColorStop(0.45, 'rgba(255,190,120,0.16)'); g.addColorStop(1, 'rgba(255,190,120,0)');
  ctx.fillStyle = g; ctx.fillRect(40, 70, 1200, 600);
  g = ctx.createRadialGradient(win.x + 80, win.y + 90, 10, win.x + 80, win.y + 90, 230);
  g.addColorStop(0, 'rgba(150,175,240,0.20)'); g.addColorStop(1, 'rgba(150,175,240,0)');
  ctx.fillStyle = g; ctx.fillRect(40, 70, 1200, 600);
  // 月光落在地板：窗戶往左下投影的四邊形，中間有窗框的十字
  const fx = win.fx, panes = [[0, 0], [1, 0], [0, 1], [1, 1]];
  panes.forEach(([i, j]) => {
    const u0 = i * 0.5 + 0.03, u1 = i * 0.5 + 0.47, v0 = j * 0.5 + 0.04, v1 = j * 0.5 + 0.46;
    const P = (u, v) => [fx + u * 150 - v * 70, 552 + v * 100];
    raSoft(() => { const a = P(u0, v0), b = P(u1, v0), c = P(u1, v1), d = P(u0, v1); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.lineTo(...d); ctx.closePath(); }, 10, 'rgba(175,195,255,0.26)');
  });
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------
// 劇情 5：程式美術強化版（版面和熱點都和原本一樣，只是畫得更細）
ROOM_PLUS.story5 = { lamp: { x: 480, y: 160, r: 560 }, win: { x: 880, y: 110, fx: 760 } };

/** 不會動的那一層（狀態改變才重畫） */
function raStory5Base(R) {
  const P = ROOM_PLUS.story5;
  raShell({ wallTop: '#EEF2F1', wall: '#E2EAEA', wains: '#CBD8D3', wainsD: '#BBCAC4', rail: '#A9BDB8', base: '#8E7A66', floor: ['#C9A274', '#C39C6E', '#CDA87B', '#BF9668'] });
  // 地毯（在地板上，角色可以走上去）
  ctx.save(); ctx.translate(650, 604); ctx.scale(1, 0.15);
  ctx.beginPath(); ctx.arc(0, 0, 230, 0, 7); ctx.fillStyle = '#C9A3A0'; ctx.fill(); raInk(8);
  ctx.beginPath(); ctx.arc(0, 0, 200, 0, 7); ctx.strokeStyle = '#E6CFC4'; ctx.lineWidth = 10; ctx.stroke();
  ctx.restore();

  // ---- 牆上的影子（吊燈在 x=480，左邊的東西影子往左、右邊的往右）----
  const cast = (x, y, w, h, r = 4) => raSoft(() => ctx.roundRect(x, y, w, h, r), 16, 'rgba(60,60,80,0.26)', (x + w / 2 - P.lamp.x) * 0.035, 7);
  cast(64, 294, 112, 246); cast(244, 200, 192, 340); cast(578, 148, 174, 134); cast(524, 430, 292, 16); cast(856, 410, 284, 130); cast(1066, 344, 168, 10); cast(872, 104, 176, 186);
  // 地上的接觸陰影
  const ao = (x, w, d = 14) => raSoft(() => ctx.ellipse(x + w / 2, 542, w / 2, d / 2, 0, 0, 7), 10, 'rgba(40,30,25,0.35)');
  ao(244, 192); ao(530, 100); ao(782, 26); ao(850, 300, 18); ao(1172, 60, 12);

  // ---- 房門＋「福」 ----
  raBox(58, 286, 124, 254, '#9A7652', 2); // 門框
  ctx.fillStyle = raHG(70, 170, '#B48660', '#A07650'); ctx.fillRect(70, 296, 100, 244); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(70, 296, 100, 244);
  raGrain(70, 296, 100, 244, 5, 'rgba(110,78,48,0.18)', 9);
  raPanel(84, 314, 72, 92); raPanel(84, 422, 72, 102);
  ctx.beginPath(); ctx.arc(156, 432, 6, 0, 7); ctx.fillStyle = '#D9B46A'; ctx.fill(); raInk(1.2); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(154, 430, 2, 0, 7); ctx.fill();
  // 「福」貼在上面那塊面板，避開鎖的位置（鎖在 y=380）
  ctx.save(); ctx.translate(120, 336); ctx.rotate(Math.PI / 4); raBox(-16, -16, 32, 32, '#C9483E', 0, 1.2); ctx.restore();
  ctx.fillStyle = '#EBC24A'; ctx.font = `bold 19px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('福', 120, 337);
  // 春聯
  ctx.fillStyle = raVG(298, 474, '#CF5146', '#B9413A'); ctx.fillRect(184, 298, 26, 176); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.strokeRect(184, 298, 26, 176);
  ctx.fillStyle = '#2A211C'; ctx.font = `bold 18px ${FONT}`; '家和萬事興'.split('').forEach((ch, i) => ctx.fillText(ch, 197, 316 + i * 34));

  // ---- 書包掛勾 ----
  ctx.fillStyle = '#7A6656'; ctx.beginPath(); ctx.arc(482, 296, 3, 0, 7); ctx.fill();
  ctx.strokeStyle = '#3E4F72'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(470, 318); ctx.quadraticCurveTo(482, 290, 494, 318); ctx.stroke();
  raBox(458, 314, 50, 58, '#4E6390', 10); raBox(458, 314, 50, 26, '#5B71A0', [10, 10, 4, 4]); ctx.fillStyle = '#C9A25A'; ctx.fillRect(480, 336, 6, 8);

  // ---- 衣櫃 ----
  if (R.wardrobeOpen) {
    ctx.fillStyle = raVG(216, 528, '#3E3128', '#2A211B'); ctx.fillRect(250, 214, 180, 316); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(250, 214, 180, 316);
    ctx.fillStyle = raHG(250, 290, 'rgba(0,0,0,0.25)', 'rgba(0,0,0,0)'); ctx.fillRect(250, 214, 40, 316);
    ctx.strokeStyle = '#A9B4BC'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(258, 250); ctx.lineTo(422, 250); ctx.stroke();
    // 高中制服、外套（衣架＋衣服）
    const hanger = x => { ctx.strokeStyle = '#B9C2C9'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, 250); ctx.lineTo(x, 256); ctx.moveTo(x - 20, 266); ctx.lineTo(x, 256); ctx.lineTo(x + 20, 266); ctx.stroke(); };
    hanger(310); hanger(375);
    ctx.beginPath(); ctx.moveTo(288, 266); ctx.lineTo(332, 266); ctx.lineTo(340, 384); ctx.lineTo(280, 384); ctx.closePath(); ctx.fillStyle = '#F4F7FC'; ctx.fill(); raInk(1.4);
    ctx.beginPath(); ctx.moveTo(298, 266); ctx.lineTo(310, 290); ctx.lineTo(322, 266); ctx.closePath(); ctx.fillStyle = '#2F4677'; ctx.fill(); raInk(1.2);
    ctx.beginPath(); ctx.moveTo(352, 266); ctx.lineTo(398, 266); ctx.lineTo(404, 372); ctx.lineTo(346, 372); ctx.closePath(); ctx.fillStyle = '#5E6F98'; ctx.fill(); raInk(1.4);
    ctx.fillStyle = '#D9B46A'; [290, 316, 342].forEach(y => ctx.fillRect(372, y, 6, 4));
    ctx.fillStyle = '#4A3A2E'; ctx.fillRect(254, 440, 172, 6); // 下層隔板
    if (!R.yarnDone) { // 一團打結的毛線
      ctx.lineWidth = 3;
      for (let i = 0; i < 9; i++) { ctx.strokeStyle = i % 2 ? '#C9A040' : '#78A563'; ctx.beginPath(); ctx.ellipse(340 + Math.sin(i * 2.1) * 18, 492 + Math.cos(i * 1.7) * 8, 32 - i * 2, 16 + (i % 3) * 4, i * 0.7, 0, 7); ctx.stroke(); }
      ctx.strokeStyle = '#C9B48E'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(352, 480); ctx.lineTo(380, 456); ctx.moveTo(358, 486); ctx.lineTo(388, 464); ctx.stroke();
    } else { drawScarf(330, 488, 110, '#78A563', -0.05); drawScarf(338, 512, 70, '#C9A040', 0.04); }
    // 兩扇打開的門板
    const leaf = (pts) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, p[0], p[1])); ctx.closePath(); ctx.fillStyle = '#B88F64'; ctx.fill(); raInk(1.6); };
    leaf([[250, 210], [212, 226], [212, 532], [250, 540]]); leaf([[430, 210], [468, 226], [468, 532], [430, 540]]);
  } else {
    ctx.fillStyle = raHG(250, 430, '#C59F72', '#B48C60'); ctx.fillRect(250, 212, 180, 318); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(250, 212, 180, 318);
    raGrain(254, 216, 84, 310, 11, 'rgba(110,78,48,0.2)', 12); raGrain(342, 216, 84, 310, 23, 'rgba(110,78,48,0.2)', 12);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(340, 214); ctx.lineTo(340, 528); ctx.stroke();
    raPanel(262, 232, 66, 110); raPanel(352, 232, 66, 110); raPanel(262, 400, 66, 116); raPanel(352, 400, 66, 116);
  }
  raBox(244, 198, 192, 16, '#A87D52', 2); ctx.fillStyle = 'rgba(255,235,205,0.35)'; ctx.fillRect(246, 200, 188, 3); // 頂冠
  raBox(250, 528, 180, 12, '#8A6646', 0, 1.2);
  raBox(262, 168, 62, 30, '#D8C3A0', 2); ctx.strokeStyle = 'rgba(74,60,52,0.5)'; ctx.beginPath(); ctx.moveTo(262, 178); ctx.lineTo(324, 178); ctx.stroke(); // 衣櫃上的紙箱
  raBox(332, 176, 52, 22, '#9FB0BE', 2);

  // ---- 牆上那張「我的家」 ----
  raBox(576, 146, 178, 138, '#A87D52', 3); ctx.fillStyle = 'rgba(255,235,205,0.35)'; ctx.fillRect(579, 149, 172, 3);
  ctx.fillStyle = R.traceDone ? '#FFFBF2' : '#EFE9DB'; ctx.fillRect(588, 158, 154, 114); ctx.strokeStyle = 'rgba(74,60,52,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(588, 158, 154, 114);
  ctx.fillStyle = raVG(158, 172, 'rgba(60,40,30,0.18)', 'rgba(60,40,30,0)'); ctx.fillRect(588, 158, 154, 14);
  drawHomePic(596, 164, 138, 102, R.traceDone ? { mom: '#E8564A', me: '#5FA05A', house: '#4F7CB8', sun: '#F0A35C' } : {}, 2.2);

  // ---- 窗戶（窗外：小年夜的巷子，對面樓的燈、遠處的紅燈籠）----
  const wx = P.win.x, wy = P.win.y;
  ctx.fillStyle = raVG(wy, wy + 170, '#1C274E', '#33467A'); ctx.fillRect(wx + 10, wy + 10, 140, 150);
  for (let i = 0; i < 6; i++) { const bx = wx + 12 + i * 24, bh = 60 + raHash(i + 3) * 50; ctx.fillStyle = i % 2 ? '#2A3866' : '#26325C'; ctx.fillRect(bx, wy + 160 - bh, 22, bh); for (let j = 0; j < 4; j++) if (raHash(i * 9 + j) > 0.55) { ctx.fillStyle = '#F2C778'; ctx.fillRect(bx + 4 + (j % 2) * 9, wy + 168 - bh + Math.floor(j / 2) * 16, 5, 6); } }
  [[wx + 40, wy + 128], [wx + 104, wy + 120]].forEach(([x, y]) => { ctx.fillStyle = '#D9483E'; ctx.beginPath(); ctx.ellipse(x, y, 5, 6, 0, 0, 7); ctx.fill(); });
  ctx.fillStyle = '#EDE6DA'; ctx.fillRect(wx, wy, 160, 10); ctx.fillRect(wx, wy + 160, 160, 10); ctx.fillRect(wx, wy, 10, 170); ctx.fillRect(wx + 150, wy, 10, 170); ctx.fillRect(wx + 76, wy + 10, 8, 150); ctx.fillRect(wx + 10, wy + 82, 140, 6);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(wx, wy, 160, 170); ctx.strokeRect(wx + 10, wy + 10, 140, 150);
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.moveTo(wx + 20, wy + 150); ctx.lineTo(wx + 60, wy + 20); ctx.lineTo(wx + 74, wy + 20); ctx.lineTo(wx + 34, wy + 150); ctx.fill(); // 玻璃反光
  raBox(wx - 8, wy + 168, 176, 12, '#E2D8C8', 2, 1.4); // 窗台
  ctx.strokeStyle = '#8A7A6A'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(wx - 28, wy - 10); ctx.lineTo(wx + 188, wy - 10); ctx.stroke(); // 窗簾桿

  // ---- 牆上的時鐘、中國結的掛勾 ----
  raBox(1128, 128, 4, 4, '#7A6656', 0, 0);
  ctx.beginPath(); ctx.arc(1150, 176, 24, 0, 7); ctx.fillStyle = '#F5EFE3'; ctx.fill(); raInk(3, '#8A6A4E'); ctx.beginPath(); ctx.arc(1150, 176, 24, 0, 7); raInk(1.2);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ctx.fillStyle = INK; ctx.fillRect(1150 + Math.cos(a) * 19 - 1, 176 + Math.sin(a) * 19 - 1, 2, 2); }
  ctx.fillStyle = '#7A6656'; ctx.beginPath(); ctx.arc(830, 140, 2.5, 0, 7); ctx.fill();

  // ---- 吊燈 ----
  ctx.strokeStyle = '#5B4636'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(P.lamp.x, 70); ctx.lineTo(P.lamp.x, 146); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(P.lamp.x - 30, 176); ctx.lineTo(P.lamp.x + 30, 176); ctx.lineTo(P.lamp.x + 16, 146); ctx.lineTo(P.lamp.x - 16, 146); ctx.closePath(); ctx.fillStyle = raVG(146, 176, '#F0D49A', '#D9AE68'); ctx.fill(); raInk(1.4);

  // ---- 書桌、抽屜、椅子、桌上的東西 ----
  raBox(536, 446, 90, 94, '#9A7550', 0, 1.4); raGrain(536, 446, 90, 94, 41, 'rgba(90,60,35,0.2)', 5);
  [[452, 40], [496, 40]].forEach(([y, h]) => { raPanel(544, y, 74, h - 6); ctx.fillStyle = '#D9B46A'; ctx.fillRect(573, y + 14, 16, 4); });
  raBox(788, 446, 12, 94, '#8A6646', 0, 1.2);
  ctx.fillStyle = raVG(430, 446, '#B28A60', '#8E6A47'); ctx.fillRect(524, 430, 292, 16); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(524, 430, 292, 16);
  ctx.fillStyle = 'rgba(255,235,205,0.45)'; ctx.fillRect(526, 431, 288, 2);
  // 蠟筆盒
  raBox(556, 420, 70, 16, '#F0C640', 2, 1.2); ['#E8564A', '#5FA05A', '#4F7CB8', '#F0A35C', '#9B6BC8'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(562 + i * 12, 410, 7, 11); ctx.beginPath(); ctx.moveTo(562 + i * 12, 410); ctx.lineTo(565.5 + i * 12, 405); ctx.lineTo(569 + i * 12, 410); ctx.fill(); });
  ctx.strokeStyle = 'rgba(74,60,52,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(556, 420, 70, 16);
  // 筆筒
  raBox(774, 406, 20, 24, '#7F9BB5', 3, 1.2); ctx.strokeStyle = '#3B3B3B'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(780, 406); ctx.lineTo(777, 392); ctx.moveTo(788, 406); ctx.lineTo(792, 394); ctx.stroke();
  // 表姊的喜帖
  if (!R.clues.invite) { ctx.save(); ctx.translate(722, 422); ctx.rotate(-0.08); raBox(-30, -14, 60, 30, '#C9483E', 2, 1.2); ctx.strokeStyle = '#E8C46A'; ctx.lineWidth = 1; ctx.strokeRect(-26, -10, 52, 22); ctx.fillStyle = '#EBC24A'; ctx.font = `bold 14px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('囍', 0, 1); ctx.restore(); }
  // 椅子（靠背在書桌前）
  raBox(686, 410, 8, 130, '#9A7550', 2, 1.2); raBox(636, 478, 58, 9, '#A87D52', 2, 1.2);
  raBox(640, 487, 6, 53, '#8A6646', 0, 1.1); raBox(680, 487, 6, 53, '#8A6646', 0, 1.1);
  ctx.strokeStyle = '#8A6646'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(690, 424); ctx.lineTo(690, 470); ctx.stroke();
  raBox(642, 472, 48, 7, '#9FB5AE', 3, 1); // 坐墊

  // ---- 床：床頭板在左、床尾在右，棉被有皺褶 ----
  raBox(856, 410, 18, 130, '#A87D52', [8, 8, 0, 0], 1.6); raGrain(856, 410, 18, 130, 61, 'rgba(90,60,35,0.2)', 3);
  raBox(1122, 466, 16, 74, '#A87D52', [6, 6, 0, 0], 1.4);
  raBox(866, 488, 262, 18, '#9A7550', 0, 1.4); raBox(872, 506, 10, 34, '#8A6646', 0, 1); raBox(1110, 506, 10, 34, '#8A6646', 0, 1);
  raBox(870, 462, 254, 28, '#F1F2F4', 6, 1.4);
  ctx.beginPath(); ctx.moveTo(928, 452); ctx.quadraticCurveTo(1020, 444, 1124, 454); ctx.lineTo(1124, 494); ctx.quadraticCurveTo(1024, 504, 922, 496); ctx.closePath();
  ctx.fillStyle = raVG(446, 500, '#A9D2C6', '#8DBBAE'); ctx.fill(); raInk(1.6);
  ctx.strokeStyle = 'rgba(60,100,92,0.35)'; ctx.lineWidth = 1.2; [[960, 456, 990, 492], [1012, 452, 1030, 494], [1068, 454, 1080, 492]].forEach(([a, b, c, d]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo((a + c) / 2 + 8, (b + d) / 2, c, d); ctx.stroke(); });
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(934, 456, 180, 3);
  raBox(876, 440, 62, 26, '#FFFFFF', 10, 1.4); ctx.strokeStyle = 'rgba(120,130,150,0.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(886, 452); ctx.quadraticCurveTo(906, 448, 928, 454); ctx.stroke();
  if (!R.moneyGot.s5_pillow) raBox(918, 460, 16, 8, '#C9483E', 1, 1);
  // 手機
  ctx.save(); ctx.translate(1058, 446); ctx.rotate(-0.08); raBox(-18, -9, 36, 18, '#2C3A6B', 4, 1.3); ctx.fillStyle = '#7FC6B4'; ctx.fillRect(-14, -6, 28, 12); ctx.restore();

  // ---- 牆上的層板：撲滿、素描本、幾本書 ----
  raBox(1066, 344, 168, 10, '#A87D52', 1, 1.4); ctx.fillStyle = 'rgba(255,235,205,0.4)'; ctx.fillRect(1068, 345, 164, 2);
  [1080, 1214].forEach(x => { ctx.beginPath(); ctx.moveTo(x, 354); ctx.lineTo(x + 8, 354); ctx.lineTo(x, 370); ctx.closePath(); ctx.fillStyle = '#8A6646'; ctx.fill(); raInk(1.1); });
  // 撲滿
  ctx.beginPath(); ctx.ellipse(1103, 324, 22, 18, 0, 0, 7); ctx.fillStyle = raVG(306, 342, '#F6B8C4', '#E58FA2'); ctx.fill(); raInk(1.4);
  ctx.beginPath(); ctx.ellipse(1124, 322, 6, 7, 0, 0, 7); ctx.fillStyle = '#E8879A'; ctx.fill(); raInk(1.1);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(1123, 320, 1, 0, 7); ctx.arc(1126, 324, 1, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(1112, 316, 1.6, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(1092, 308); ctx.lineTo(1098, 298); ctx.lineTo(1104, 308); ctx.fillStyle = '#E8879A'; ctx.fill(); raInk(1.1);
  raBox(1090, 338, 6, 7, '#E58FA2', 1, 1); raBox(1110, 338, 6, 7, '#E58FA2', 1, 1); ctx.fillStyle = INK; ctx.fillRect(1098, 307, 10, 2);
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(1095, 316, 6, 3, -0.5, 0, 7); ctx.fill();
  // 素描本
  raBox(1152, 300, 54, 44, '#4F7CB8', 2, 1.4); ctx.fillStyle = '#3D6398'; ctx.fillRect(1152, 300, 6, 44);
  raBox(1162, 306, 38, 12, '#FFFBF2', 1, 1); ctx.fillStyle = '#26304F'; ctx.font = `bold 9px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('素描本', 1181, 312.5);
  if (R.sealOpen) { ctx.fillStyle = '#FFE27A'; ctx.fillRect(1194, 330, 10, 10); }
  [['#C98A6A', 10, 40], ['#8FA9A0', 8, 36], ['#D9C27A', 9, 42]].forEach(([c, w, h], i) => raBox(1210 + i * 7, 344 - h, w - 1, h, c, 1, 1));

  // ---- 床邊的盆栽 ----
  raBox(1180, 504, 40, 36, '#C27A55', [2, 2, 8, 8], 1.4); ctx.fillStyle = '#A9643F'; ctx.fillRect(1180, 504, 40, 6);
  [[1188, 470, -0.5], [1200, 456, 0], [1212, 470, 0.5], [1194, 486, -0.9], [1208, 486, 0.9]].forEach(([x, y, r]) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.beginPath(); ctx.ellipse(0, 0, 8, 20, 0, 0, 7); ctx.fillStyle = '#6E9A6A'; ctx.fill(); raInk(1.1); ctx.restore(); });

  raNightLight(P.lamp, P.win);
  raFrame();
}

/** 會動的那一層：窗簾、中國結、時鐘、燈泡、窗外的燈、灰塵、各種提示光 */
function raStory5Live(R, t) {
  const P = ROOM_PLUS.story5, rm = RM(), wx = P.win.x, wy = P.win.y;
  // 窗外：對面樓偶爾有一盞燈亮起又熄
  if (!rm) { const k = Math.floor(t / 2.7), on = (t % 2.7) < 1.8; if (on) { const i = k % 6; ctx.fillStyle = 'rgba(242,199,120,0.85)'; ctx.fillRect(wx + 16 + i * 24, wy + 96 + (k % 3) * 12, 5, 6); } }
  // 窗簾：上端固定、下擺輕輕擺動
  const curtain = (x0, w, side, ph) => {
    const sw = rm ? 0 : Math.sin(t * 0.9 + ph) * 4;
    ctx.beginPath(); ctx.moveTo(x0, wy - 10); ctx.lineTo(x0 + w, wy - 10);
    ctx.quadraticCurveTo(x0 + w + side * 2 + sw * 0.5, wy + 100, x0 + w + sw, wy + 196);
    ctx.lineTo(x0 + sw, wy + 196); ctx.quadraticCurveTo(x0 - side * 2 + sw * 0.5, wy + 100, x0, wy - 10); ctx.closePath();
    ctx.fillStyle = raHG(x0, x0 + w, '#D9CBB6', '#C9B9A2'); ctx.fill(); raInk(1.4);
    ctx.strokeStyle = 'rgba(110,90,70,0.3)'; ctx.lineWidth = 1.2; for (let i = 1; i < 4; i++) { const fx = x0 + w * i / 4; ctx.beginPath(); ctx.moveTo(fx, wy - 6); ctx.quadraticCurveTo(fx + sw * 0.4, wy + 100, fx + sw * (0.6 + i * 0.1), wy + 192); ctx.stroke(); }
  };
  curtain(wx - 26, 38, -1, 0); curtain(wx + 148, 38, 1, 1.3);
  // 中國結：輕輕擺
  ctx.save(); ctx.translate(830, 140); ctx.rotate(rm ? 0 : Math.sin(t * 1.3) * 0.05);
  ctx.strokeStyle = '#B83A32'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 22); ctx.stroke();
  ctx.save(); ctx.translate(0, 38); ctx.rotate(Math.PI / 4); raBox(-11, -11, 22, 22, '#C9483E', 3, 1.2); ctx.strokeStyle = 'rgba(255,220,180,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(-6, -6, 12, 12); ctx.restore();
  ctx.strokeStyle = '#C9483E'; ctx.lineWidth = 2; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 2, 54); ctx.lineTo(i * 2.6, 82); ctx.stroke(); }
  ctx.fillStyle = '#E8C46A'; ctx.fillRect(-4, 52, 8, 4);
  ctx.restore();
  // 時鐘的指針（跟著遊戲時間走，秒針一秒跳一格）
  const sec = Math.floor(t), hand = (a, len, lw) => { ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(1150, 176); ctx.lineTo(1150 + Math.sin(a) * len, 176 - Math.cos(a) * len); ctx.stroke(); };
  hand(Math.PI * 2 * (10.5 / 12), 11, 2.5); hand(Math.PI * 2 * ((sec / 60 + 42) / 60), 16, 1.8);
  ctx.strokeStyle = '#C0392B'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(1150, 176); ctx.lineTo(1150 + Math.sin(sec * Math.PI / 30) * 19, 176 - Math.cos(sec * Math.PI / 30) * 19); ctx.stroke();
  // 燈泡的微光（很輕的呼吸）
  glow(P.lamp.x, 180, 90, 0.16 + (rm ? 0 : 0.03 * Math.sin(t * 1.7)));
  // 燈光裡飄的灰塵
  if (!rm) for (let i = 0; i < tune.dust_count; i++) {
    const sp = 0.05 + raHash(i) * 0.06, x = P.lamp.x - 160 + raHash(i * 3) * 320 + Math.sin(t * 0.4 + i) * 18, y = 200 + ((raHash(i * 5) * 300 + t * sp * 60) % 300);
    const a = 0.25 * Math.sin(Math.PI * ((y - 200) / 300));
    ctx.fillStyle = `rgba(255,236,200,${a})`; ctx.beginPath(); ctx.arc(x, y, 1.2 + raHash(i * 7), 0, 7); ctx.fill();
  }
  // ---- 提示光與鎖（和原本的版本相同的規則）----
  if (!R.tiles || !R.tiles.includes('過年')) glow(197, 386, 40, 0.1 + 0.08 * Math.sin(t * 3));
  if (R.wardrobeOpen) { if (!R.yarnDone) glow(340, 490, 60, 0.12 + 0.08 * Math.sin(t * 3)); }
  else {
    raBox(312, 356, 56, 30, '#5F5A66', 6, 1.4);
    ['#E8564A', '#5FA05A', '#4F7CB8', '#F0A35C'].forEach((c, i) => { ctx.fillStyle = R.traceDone ? c : '#9A9384'; ctx.beginPath(); ctx.arc(321 + i * 12.5, 371, 4.6, 0, 7); ctx.fill(); });
    glow(340, 371, 40, 0.1 + 0.07 * Math.sin(t * 3));
  }
  if (!R.traceDone) glow(665, 215, 90, 0.1 + 0.07 * Math.sin(t * 2.6));
  if (R.hasMirror && !R.sealOpen) glow(1179, 320, 90, 0.5 + 0.3 * (0.5 + 0.5 * Math.sin(t * 2.4)), '120,150,255');
  sealGlow(R, t, 1146, 294, 66, 54);
  if (!(R.clues.photo && R.clues.scarf && R.clues.unsent)) { ctx.save(); ctx.translate(1058, 446); ctx.rotate(-0.08); ctx.fillStyle = '#E8564A'; ctx.beginPath(); ctx.arc(16, -8, 4, 0, 7); ctx.fill(); raInk(1); glow(0, 0, 30, 0.15 + 0.1 * Math.sin(t * 4)); ctx.restore(); }
  if (R.locked) drawDoorLock(R, t, 120, 380);
  // 開場：爸媽站在房門口
  if (R.dadAlpha > 0) {
    const o = { sat: 1, tintA: 0.05, outline: tune.plus_char_outline, light: plusLight(P) };
    drawStyled(150, 604, 120, 185, () => drawDad(150, 604, 1, 1, R.dadFace, false, R.dadAlpha), '255,200,150', o);
    drawStyled(236, 606, 120, 185, () => drawMom(236, 606, 1, 1, R.dadFace, false, R.dadAlpha), '255,200,150', o);
  }
}
/**
 * 前景遮擋物：比房間更靠近鏡頭，所以偏暗偏冷、沒有吊燈的暖光。
 * 阿澄走到後面時會變淡（fg_fade），不會擋住人。
 */
function raFgAlpha(hx, x0, x1) { const d = Math.max(0, x0 - hx, hx - x1), k = Math.max(0, 1 - d / 60); return 1 - tune.fg_fade * k * k * (3 - 2 * k); }
ROOM_PLUS.story5.fg = function (R, t, hx) {
  ctx.save(); ctx.beginPath(); ctx.rect(40, 70, 1200, 600); ctx.clip();
  // 衣櫃前：一盆龜背芋（避開左下角的技能欄），葉子輕輕晃
  const sw = RM() ? 0 : Math.sin(t * 0.7) * 0.02;
  ctx.globalAlpha = raFgAlpha(hx, 236, 316);
  [[246, 640, -0.8, 40], [266, 638, -0.3, 56], [288, 640, 0.35, 48], [252, 642, -1.3, 30], [300, 644, 0.9, 34]].forEach(([x, y, r, len], i) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(r + sw * (i % 2 ? 1 : -1));
    ctx.strokeStyle = '#2F4A3A'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len); ctx.stroke();
    ctx.translate(0, -len); ctx.beginPath(); ctx.ellipse(0, -15, 16, 23, 0, 0, 7); ctx.fillStyle = i % 2 ? '#3E6450' : '#355A47'; ctx.fill(); raInk(1.6, '#26332C');
    ctx.strokeStyle = '#26332C'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -34); for (let j = 0; j < 3; j++) { ctx.moveTo(0, -4 - j * 10); ctx.lineTo(-11, -9 - j * 10); ctx.moveTo(0, -4 - j * 10); ctx.lineTo(11, -9 - j * 10); } ctx.stroke();
    ctx.restore();
  });
  raBox(240, 638, 68, 48, '#5E4A3E', [4, 4, 10, 10], 2); ctx.fillStyle = '#4E3D33'; ctx.fillRect(240, 638, 68, 8); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.strokeRect(240, 638, 68, 8);
  // 床前：一籃還沒摺的衣服（避開右下角的貓）
  ctx.globalAlpha = raFgAlpha(hx, 968, 1072);
  ctx.beginPath(); ctx.moveTo(974, 628); ctx.lineTo(1066, 628); ctx.lineTo(1058, 686); ctx.lineTo(982, 686); ctx.closePath(); ctx.fillStyle = '#B79A6E'; ctx.fill(); raInk(2);
  ctx.strokeStyle = 'rgba(74,60,52,0.45)'; ctx.lineWidth = 1.2; for (let y = 640; y < 684; y += 9) { ctx.beginPath(); ctx.moveTo(976 + (y - 628) * 0.14, y); ctx.lineTo(1064 - (y - 628) * 0.14, y); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(980, 630); ctx.quadraticCurveTo(1000, 608, 1024, 616); ctx.quadraticCurveTo(1046, 604, 1062, 630); ctx.closePath(); ctx.fillStyle = '#C9D4E3'; ctx.fill(); raInk(1.4); // 衣服堆
  ctx.beginPath(); ctx.moveTo(1050, 624); ctx.quadraticCurveTo(1074, 640, 1070, 668); ctx.lineTo(1060, 666); ctx.quadraticCurveTo(1062, 644, 1044, 632); ctx.closePath(); ctx.fillStyle = '#E39B6B'; ctx.fill(); raInk(1.3); // 垂出來的袖子
  raBox(972, 624, 96, 8, '#A5885E', 3, 1.6);
  ctx.globalAlpha = 1; ctx.restore();
};
ROOM_PLUS.story5.draw = function (R, t) {
  const key = ['s5', R.wardrobeOpen, R.yarnDone, R.traceDone, R.clues.invite, R.moneyGot.s5_pillow, R.sealOpen].join('|');
  raCached(key, () => raStory5Base(R));
  raStory5Live(R, t);
};

// ---------------------------------------------------------------------------------------------
// 劇情 2：程式美術強化版（新套房、搬家第一晚）。熱點和原本一樣（rooms-draw.js 的 HOTSPOT_SETS.story2）
ROOM_PLUS.story2 = { lamp: { x: 700, y: 120, r: 600 }, win: { x: 220, y: 130, fx: 330 } };

/** 劇情 2 不會動的那一層 */
function raStory2Base(R) {
  const P = ROOM_PLUS.story2, MP = STORY2.puzzles.map;
  raShell({ wallTop: '#F6F0E6', wall: '#EEE5D6', wains: '#E3D7C3', wainsD: '#D6C8B0', rail: '#C9B898', base: '#9A7E62', floor: ['#D3B48A', '#CCAC80', '#D8BA90', '#C8A67A'] });

  // ---- 牆上的影子（吊燈在 x=700）與地上的接觸陰影 ----
  const cast = (x, y, w, h, r = 4) => raSoft(() => ctx.roundRect(x, y, w, h, r), 16, 'rgba(60,60,80,0.24)', (x + w / 2 - P.lamp.x) * 0.035, 7);
  cast(58, 286, 124, 254); cast(450, 110, 260, 180); cast(740, 432, 280, 16); cast(212, 120, 176, 190); cast(1040, 440, 134, 100);
  const ao = (x, w, d = 14) => raSoft(() => ctx.ellipse(x + w / 2, 542, w / 2, d / 2, 0, 0, 7), 10, 'rgba(40,30,25,0.35)');
  ao(196, 238, 16); ao(744, 24); ao(994, 24); ao(1036, 142, 16); ao(1180, 56, 12); ao(458, 80, 12);

  // ---- 房門（線索齊了會稍微亮一點）----
  raBox(58, 286, 124, 254, '#9A7652', 2);
  ctx.fillStyle = raHG(70, 170, R.doorReady ? '#C08E5E' : '#B48660', R.doorReady ? '#AE7E52' : '#A07650'); ctx.fillRect(70, 296, 100, 244); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(70, 296, 100, 244);
  raGrain(70, 296, 100, 244, 7, 'rgba(110,78,48,0.18)', 9);
  raPanel(84, 314, 72, 92); raPanel(84, 422, 72, 102);
  ctx.beginPath(); ctx.arc(156, 432, 6, 0, 7); ctx.fillStyle = '#D9B46A'; ctx.fill(); raInk(1.2); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(154, 430, 2, 0, 7); ctx.fill();
  // 門邊的鑰匙掛勾（剛拿到的新鑰匙）
  ctx.fillStyle = '#7A6656'; ctx.fillRect(190, 352, 22, 5); ctx.strokeStyle = '#B9A06A'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(200, 357); ctx.lineTo(200, 368); ctx.stroke();
  raBox(195, 368, 10, 16, '#D9C27A', 2, 1); ctx.fillStyle = '#E8786E'; ctx.beginPath(); ctx.arc(200, 390, 5, 0, 7); ctx.fill(); raInk(1);
  // 門口地上的信封（補助核定）
  ctx.save(); ctx.translate(214, 568); ctx.rotate(-0.08);
  raSoft(() => ctx.rect(-28, -13, 56, 26), 6, 'rgba(40,30,25,0.3)', 2, 3);
  raBox(-28, -13, 56, 26, '#FFFFFF', 1, 1.3); ctx.strokeStyle = 'rgba(74,60,52,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-28, -13); ctx.lineTo(0, 4); ctx.lineTo(28, -13); ctx.stroke();
  ctx.fillStyle = '#4F7CB8'; ctx.fillRect(12, -9, 10, 7); ctx.restore();

  // ---- 窗戶（高樓層，窗外是城市夜景）＋窗簾桿 ----
  const wx = P.win.x, wy = P.win.y;
  ctx.fillStyle = raVG(wy, wy + 170, '#1A2550', '#3A4C82'); ctx.fillRect(wx + 10, wy + 10, 140, 150);
  for (let i = 0; i < 7; i++) { const bx = wx + 10 + i * 20, bh = 40 + raHash(i + 11) * 70; ctx.fillStyle = i % 2 ? '#2A3866' : '#24305A'; ctx.fillRect(bx, wy + 160 - bh, 19, bh); for (let j = 0; j < 6; j++) if (raHash(i * 13 + j) > 0.5) { ctx.fillStyle = raHash(j + i) > 0.7 ? '#F2C778' : '#8FA6D8'; ctx.fillRect(bx + 3 + (j % 2) * 8, wy + 166 - bh + Math.floor(j / 2) * 13, 4, 5); } }
  ctx.fillStyle = 'rgba(255,255,255,0.8)'; [[wx + 30, wy + 30], [wx + 118, wy + 22], [wx + 70, wy + 44]].forEach(([x, y]) => ctx.fillRect(x, y, 2, 2)); // 星星
  ctx.fillStyle = '#F4F1EA'; ctx.fillRect(wx, wy, 160, 10); ctx.fillRect(wx, wy + 160, 160, 10); ctx.fillRect(wx, wy, 10, 170); ctx.fillRect(wx + 150, wy, 10, 170); ctx.fillRect(wx + 76, wy + 10, 8, 150); ctx.fillRect(wx + 10, wy + 82, 140, 6);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(wx, wy, 160, 170); ctx.strokeRect(wx + 10, wy + 10, 140, 150);
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.moveTo(wx + 20, wy + 150); ctx.lineTo(wx + 60, wy + 20); ctx.lineTo(wx + 74, wy + 20); ctx.lineTo(wx + 34, wy + 150); ctx.fill();
  raBox(wx - 8, wy + 168, 176, 12, '#E9DCC4', 2, 1.4);
  raBox(wx + 104, wy + 150, 26, 18, '#C27A55', [2, 2, 5, 5], 1.2); // 窗台上的小多肉
  [[-6, -0.6], [0, 0], [6, 0.6]].forEach(([dx, r]) => { ctx.save(); ctx.translate(wx + 117 + dx, wy + 146); ctx.rotate(r); ctx.beginPath(); ctx.ellipse(0, 0, 4, 9, 0, 0, 7); ctx.fillStyle = '#7FAE7A'; ctx.fill(); raInk(1); ctx.restore(); });
  ctx.strokeStyle = '#8A7A6A'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(wx - 28, wy - 12); ctx.lineTo(wx + 188, wy - 12); ctx.stroke();

  // ---- 低床（床墊還套著一點塑膠）----
  raBox(198, 498, 234, 22, '#9A7550', 3, 1.5); raGrain(198, 498, 234, 22, 71, 'rgba(90,60,35,0.2)', 2);
  raBox(206, 520, 10, 20, '#8A6646', 0, 1.1); raBox(414, 520, 10, 20, '#8A6646', 0, 1.1);
  raBox(202, 474, 226, 28, '#F7F7F4', 7, 1.4);
  ctx.fillStyle = 'rgba(190,215,235,0.35)'; ctx.fillRect(206, 494, 218, 6); ctx.strokeStyle = 'rgba(150,180,210,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(206, 494); ctx.lineTo(424, 494); ctx.stroke(); // 塑膠套
  ctx.beginPath(); ctx.moveTo(288, 470); ctx.quadraticCurveTo(360, 464, 430, 472); ctx.lineTo(430, 502); ctx.quadraticCurveTo(356, 508, 284, 502); ctx.closePath();
  ctx.fillStyle = raVG(464, 506, '#EE8B80', '#D9706A'); ctx.fill(); raInk(1.5);
  ctx.strokeStyle = 'rgba(140,60,60,0.3)'; ctx.lineWidth = 1.2; [[320, 472, 330, 502], [372, 468, 380, 504]].forEach(([a, b, c, d]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo(a + 10, (b + d) / 2, c, d); ctx.stroke(); });
  raBox(210, 462, 66, 24, '#FFFFFF', 10, 1.4);
  if (!R.moneyGot.s2_bed) { /* 床底下的硬幣在會動的那一層畫（會閃） */ }
  // 床邊的小紙箱當床頭櫃，上面一盞小夜燈
  raBox(436, 486, 52, 54, '#D4AC78', 2, 1.4); ctx.strokeStyle = 'rgba(74,60,52,0.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(436, 498); ctx.lineTo(488, 498); ctx.stroke();
  raBox(450, 470, 22, 16, '#F2E3C0', [10, 10, 2, 2], 1.2);

  // ---- 牆上的城市地圖（沒釘好前便條夾在邊上；釘好後是圖釘和五週路線）----
  const mx = v => 460 + v * 240 / 560, my = v => 120 + v * 160 / 400;
  raBox(450, 110, 260, 180, '#9A7652', 3); ctx.fillStyle = 'rgba(255,235,205,0.3)'; ctx.fillRect(453, 113, 254, 3);
  ctx.fillStyle = '#F6EFDF'; ctx.fillRect(460, 120, 240, 160); ctx.strokeStyle = 'rgba(74,60,52,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(460, 120, 240, 160);
  ctx.save(); ctx.beginPath(); ctx.rect(460, 120, 240, 160); ctx.clip();
  ctx.strokeStyle = '#E4D8BF'; ctx.lineWidth = 3; [60, 120, 180, 320].forEach(y => { ctx.beginPath(); ctx.moveTo(460, my(y)); ctx.lineTo(700, my(y)); ctx.stroke(); }); [60, 160, 250, 400, 520].forEach(x => { ctx.beginPath(); ctx.moveTo(mx(x), 120); ctx.lineTo(mx(x), 280); ctx.stroke(); });
  ctx.fillStyle = '#BFD8EC'; ctx.beginPath(); ctx.moveTo(mx(0), my(300)); ctx.quadraticCurveTo(mx(120), my(280), mx(170), my(400)); ctx.lineTo(mx(0), my(400)); ctx.fill();
  ctx.strokeStyle = '#8FB5D6'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(mx(0), my(290)); ctx.quadraticCurveTo(mx(130), my(268), mx(186), my(400)); ctx.stroke();
  raBox(mx(200), my(30), 180 * 240 / 560, 120 * 160 / 400, '#CFE3C4', 2, 1);
  raBox(mx(40), my(152), 110 * 240 / 560, 44 * 160 / 400, '#F4D9A8', 1, 1);
  ctx.fillStyle = '#CFC6B6'; ctx.fillRect(460, my(246), 240, 30 * 160 / 400); ctx.strokeStyle = '#FFF'; ctx.lineWidth = 1; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(460, my(261)); ctx.lineTo(700, my(261)); ctx.stroke(); ctx.setLineDash([]);
  raBox(mx(380), my(296), 150 * 240 / 560, 84 * 160 / 400, '#A9D39A', 4, 1);
  ctx.fillStyle = '#4F7CB8'; ctx.fillRect(mx(452), my(250), 17, 9);
  ctx.restore();
  if (R.wallSolved) {
    const pts = MP.notes.map(n => MP.spots.find(q => q.id === n.spot));
    ctx.strokeStyle = '#E8786E'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 4]); ctx.beginPath();
    pts.forEach((q, i) => i ? ctx.lineTo(mx(q.x), my(q.y)) : ctx.moveTo(mx(q.x), my(q.y))); ctx.stroke(); ctx.setLineDash([]);
    pts.forEach((q, i) => { ctx.beginPath(); ctx.arc(mx(q.x), my(q.y), 7, 0, 7); ctx.fillStyle = MP.notes[i].color; ctx.fill(); raInk(1.2); ctx.beginPath(); ctx.arc(mx(q.x), my(q.y) - 6, 3.2, 0, 7); ctx.fillStyle = '#E8564A'; ctx.fill(); raInk(1); });
  } else {
    for (let i = 0; i < 5; i++) { // 便條夾在地圖右側，歪斜交疊
      const x = 650 + (i % 2) * 22, y = 140 + i * 26, rot = ((i * 53) % 5 - 2) * 0.14;
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      raSoft(() => ctx.rect(-20, -14, 40, 30), 5, 'rgba(40,30,25,0.25)', 1, 2);
      raBox(-20, -14, 40, 30, MP.notes[(i * 2) % 5].color, 1, 1.1);
      ctx.fillStyle = 'rgba(90,70,50,0.5)'; for (let l = 0; l < 3; l++) ctx.fillRect(-14, -6 + l * 7, 26 - l * 5, 2);
      ctx.restore();
    }
    ctx.fillStyle = '#E8564A'; ctx.beginPath(); ctx.arc(662, 128, 3.5, 0, 7); ctx.fill(); raInk(1);
  }

  // ---- 吸頂燈 ----
  ctx.beginPath(); ctx.ellipse(P.lamp.x, 74, 62, 13, 0, 0, Math.PI); ctx.fillStyle = raVG(70, 88, '#FFF8E4', '#F0DFB8'); ctx.fill(); raInk(1.4);

  // ---- 書桌、抽屜、桌上的東西 ----
  raBox(750, 448, 12, 92, '#8A6646', 0, 1.2); raBox(998, 448, 12, 92, '#8A6646', 0, 1.2);
  raBox(770, 448, 110, 38, '#C9A57A', 0, 1.4); raGrain(770, 448, 110, 38, 81, 'rgba(90,60,35,0.18)', 3); raPanel(776, 452, 98, 30);
  ctx.fillStyle = '#D9B46A'; ctx.fillRect(815, 464, 20, 4); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(815, 464, 20, 4);
  if (!R.cutterTaken) { raBox(848, 481, 22, 5, '#F2C230', 1, 1); }
  ctx.fillStyle = raVG(432, 448, '#B28A60', '#8E6A47'); ctx.fillRect(740, 432, 280, 16); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(740, 432, 280, 16);
  ctx.fillStyle = 'rgba(255,235,205,0.45)'; ctx.fillRect(742, 433, 276, 2);
  // 馬克杯
  raBox(752, 408, 18, 24, '#F4F1EA', [2, 2, 5, 5], 1.2); ctx.beginPath(); ctx.arc(772, 419, 5, -1.2, 1.2); raInk(1.6); ctx.fillStyle = '#7FA6C9'; ctx.fillRect(754, 416, 14, 5);
  // 租約（書桌右邊）
  ctx.save(); ctx.translate(966, 424); ctx.rotate(-0.05); raBox(-34, -10, 68, 18, '#FFFBF2', 1, 1.2);
  ctx.fillStyle = 'rgba(74,60,52,0.35)'; for (let l = 0; l < 3; l++) ctx.fillRect(-28, -6 + l * 5, 50, 1.5);
  ctx.fillStyle = '#C0392B'; ctx.beginPath(); ctx.arc(24, 4, 4, 0, 7); ctx.fill(); ctx.restore();
  // 牆上的月曆（10 號圈起來：繳房租的日子）
  raBox(946, 300, 52, 60, '#FFFFFF', 2, 1.3); ctx.fillStyle = '#E8786E'; ctx.fillRect(946, 300, 52, 12); ctx.strokeStyle = INK; ctx.lineWidth = 1.3; ctx.strokeRect(946, 300, 52, 60);
  ctx.fillStyle = 'rgba(74,60,52,0.35)'; for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) ctx.fillRect(951 + c * 7.6, 318 + r * 10, 4, 4);
  ctx.strokeStyle = '#E8564A'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(966, 330, 5, 0, 7); ctx.stroke();
  ctx.fillStyle = '#7A6656'; ctx.beginPath(); ctx.arc(972, 296, 2.5, 0, 7); ctx.fill();

  // ---- 媽媽寄來的紙箱 ----
  ctx.fillStyle = raHG(1040, 1174, '#D2A872', '#BF9562'); ctx.fillRect(1040, 448, 134, 92); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(1040, 448, 134, 92);
  ctx.strokeStyle = 'rgba(120,85,45,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(1040, 470); ctx.lineTo(1174, 470); ctx.stroke();
  if (!R.boxOpen) { ctx.fillStyle = 'rgba(232,222,192,0.9)'; ctx.fillRect(1100, 448, 14, 92); ctx.fillRect(1040, 442, 134, 9); ctx.strokeStyle = 'rgba(74,60,52,0.4)'; ctx.strokeRect(1100, 448, 14, 92); }
  else {
    const flap = pts => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, p[0], p[1])); ctx.closePath(); ctx.fillStyle = '#DDB683'; ctx.fill(); raInk(1.4); };
    ctx.fillStyle = '#6E5236'; ctx.fillRect(1044, 446, 126, 6);
    flap([[1040, 448], [1076, 448], [1060, 418], [1030, 426]]); flap([[1174, 448], [1138, 448], [1154, 418], [1184, 426]]);
    if (!R.albumDone) raBox(1080, 434, 54, 14, '#7A8FB5', 2, 1.2); // 露出來的相簿
  }
  ctx.fillStyle = '#7A5A3C'; ctx.font = `bold 14px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('媽媽寄', 1072, 504);
  ctx.strokeStyle = 'rgba(122,90,60,0.6)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(1052, 520); ctx.lineTo(1092, 520); ctx.stroke(); // 地址線
  if (!R.moneyGot.s2_box) { raBox(1146, 478, 18, 26, '#E8564A', 1, 1.2); ctx.fillStyle = '#F2C230'; ctx.fillRect(1150, 486, 10, 3); }
  if (R.albumDone) { ctx.save(); ctx.translate(1105, 432); ctx.rotate(-0.06); raBox(-30, -12, 60, 24, '#F4EAD6', 1, 1.2); ctx.fillStyle = '#B8A88C'; ctx.fillRect(-26, -9, 52, 16); ctx.restore(); }
  // 角落還沒拆的兩個小箱子
  raBox(1180, 494, 54, 46, '#C79A64', 1, 1.4); raBox(1186, 456, 44, 38, '#D4AC78', 1, 1.4);
  ctx.fillStyle = 'rgba(232,222,192,0.85)'; ctx.fillRect(1203, 456, 9, 38); ctx.fillRect(1202, 494, 9, 46);
  ctx.fillStyle = '#7A5A3C'; ctx.font = `bold 10px ${FONT}`; ctx.fillText('書', 1196, 520); ctx.fillText('雜', 1220, 472);

  raNightLight(P.lamp, P.win);
  raFrame();
}

/** 劇情 2 會動的那一層：筆電、窗簾、窗外的燈、地上的硬幣與傳單、灰塵、提示光 */
function raStory2Live(R, t) {
  const P = ROOM_PLUS.story2, rm = RM(), wx = P.win.x, wy = P.win.y;
  if (!rm) { const k = Math.floor(t / 3.1), on = (t % 3.1) < 2; if (on) { const i = k % 7; ctx.fillStyle = 'rgba(242,199,120,0.9)'; ctx.fillRect(wx + 13 + i * 20, wy + 120 + (k % 3) * 10, 4, 5); } }
  // 窗簾（淡綠色），下擺輕輕擺
  const curtain = (x0, w, side, ph) => {
    const sw = rm ? 0 : Math.sin(t * 0.8 + ph) * 4;
    ctx.beginPath(); ctx.moveTo(x0, wy - 12); ctx.lineTo(x0 + w, wy - 12);
    ctx.quadraticCurveTo(x0 + w + side * 2 + sw * 0.5, wy + 96, x0 + w + sw, wy + 186);
    ctx.lineTo(x0 + sw, wy + 186); ctx.quadraticCurveTo(x0 - side * 2 + sw * 0.5, wy + 96, x0, wy - 12); ctx.closePath();
    ctx.fillStyle = raHG(x0, x0 + w, '#BFD0AA', '#A9BE94'); ctx.fill(); raInk(1.4);
    ctx.strokeStyle = 'rgba(80,100,70,0.3)'; ctx.lineWidth = 1.2; for (let i = 1; i < 4; i++) { const fx = x0 + w * i / 4; ctx.beginPath(); ctx.moveTo(fx, wy - 8); ctx.quadraticCurveTo(fx + sw * 0.4, wy + 96, fx + sw * (0.6 + i * 0.1), wy + 182); ctx.stroke(); }
  };
  curtain(wx - 16, 32, -1, 0); curtain(wx + 144, 32, 1, 1.4);
  // 床頭小夜燈
  glow(461, 474, 40, 0.18 + (rm ? 0 : 0.03 * Math.sin(t * 1.3)), '255,220,160');
  // 地上的仲介傳單（誤導線索）與床底下的硬幣
  if (!R.clues.flyer2) { ctx.save(); ctx.translate(476, 580); ctx.rotate(0.1); raSoft(() => ctx.rect(-34, -12, 68, 24), 5, 'rgba(40,30,25,0.3)', 2, 3); raBox(-34, -12, 68, 24, '#E3F0FF', 1, 1.2); ctx.fillStyle = '#C0392B'; ctx.font = `bold 11px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('套房2萬起', 0, 0); ctx.restore(); }
  if (!R.moneyGot.s2_bed) floorCoin(307, 592, t);
  // 筆電：開場是視訊中的爸爸，之後是天秤／打開的資料夾
  raSoft(() => ctx.rect(786, 432, 148, 6), 8, 'rgba(40,30,25,0.35)', 0, 2);
  drawLaptop(R, t);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.roundRect(796, 350, 120, 82, 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(786, 432); ctx.lineTo(926, 432); ctx.lineTo(934, 440); ctx.lineTo(778, 440); ctx.closePath(); ctx.stroke();
  // 燈的微光、灰塵
  glow(P.lamp.x, 100, 120, 0.14 + (rm ? 0 : 0.03 * Math.sin(t * 1.7)));
  if (!rm) for (let i = 0; i < tune.dust_count; i++) {
    const sp = 0.05 + raHash(i + 50) * 0.06, x = P.lamp.x - 170 + raHash(i * 3 + 50) * 340 + Math.sin(t * 0.4 + i) * 18, y = 160 + ((raHash(i * 5 + 50) * 320 + t * sp * 60) % 320);
    const a = 0.25 * Math.sin(Math.PI * ((y - 160) / 320));
    ctx.fillStyle = `rgba(255,236,200,${a})`; ctx.beginPath(); ctx.arc(x, y, 1.2 + raHash(i * 7 + 50), 0, 7); ctx.fill();
  }
  // 提示光、封印點、門鎖（規則和原本的版本一樣）
  if (!R.wallSolved) glow(580, 200, 110, 0.08 + 0.06 * Math.sin(t * 2.6));
  if (R.albumDone) sealGlow(R, t, 1068, 414, 74, 36);
  if (R.locked) drawDoorLock(R, t, 120, 380);
}
ROOM_PLUS.story2.fg = function (R, t, hx) {
  ctx.save(); ctx.beginPath(); ctx.rect(40, 70, 1200, 600); ctx.clip();
  // 書桌前：一疊壓扁的紙箱，靠在一起（避開技能欄、背包欄與貓按鈕）
  ctx.globalAlpha = raFgAlpha(hx, 736, 836);
  [[742, 0.10, '#B98F5E'], [762, 0.04, '#C79A64'], [782, -0.05, '#B08656']].forEach(([x, r, c]) => {
    ctx.save(); ctx.translate(x + 30, 690); ctx.rotate(r); raBox(-30, -66, 60, 66, c, 2, 1.8);
    ctx.fillStyle = 'rgba(232,222,192,0.8)'; ctx.fillRect(-4, -66, 8, 66); ctx.restore();
  });
  // 床前：一個還沒拆的大塑膠袋（棉被）
  ctx.globalAlpha = raFgAlpha(hx, 340, 440);
  ctx.beginPath(); ctx.moveTo(346, 690); ctx.quadraticCurveTo(338, 640, 372, 628); ctx.quadraticCurveTo(394, 616, 418, 630); ctx.quadraticCurveTo(446, 646, 436, 690); ctx.closePath();
  ctx.fillStyle = 'rgba(206,222,236,0.92)'; ctx.fill(); raInk(1.8, '#3E4A5A');
  ctx.beginPath(); ctx.moveTo(356, 680); ctx.quadraticCurveTo(352, 652, 376, 644); ctx.quadraticCurveTo(398, 636, 420, 648); ctx.quadraticCurveTo(434, 660, 428, 684); ctx.closePath(); ctx.fillStyle = '#E8A8A0'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(366, 650); ctx.quadraticCurveTo(372, 640, 384, 636); ctx.stroke();
  ctx.strokeStyle = '#3E4A5A'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(388, 622); ctx.lineTo(396, 610); ctx.lineTo(404, 622); ctx.stroke(); // 袋口
  ctx.globalAlpha = 1; ctx.restore();
};
ROOM_PLUS.story2.draw = function (R, t) {
  const key = ['s2', R.wallSolved, R.cutterTaken, R.boxOpen, R.albumDone, R.moneyGot.s2_box, R.doorReady].join('|');
  raCached(key, () => raStory2Base(R));
  raStory2Live(R, t);
};

// ---------------------------------------------------------------------------------------------
// 劇情 1：程式美術強化版（阿澄的房間，夜裡）。熱點和原本一樣（rooms-draw.js 的 HOTSPOT_SETS.story1）
// 關燈後的黑暗仍由 ROOM_OVERLAY.story1 疊在最上面
ROOM_PLUS.story1 = { lamp: { x: 720, y: 160, r: 560 }, win: { x: 260, y: 110, fx: 420 } };

/** 劇情 1 不會動的那一層 */
function raStory1Base(R) {
  const P = ROOM_PLUS.story1;
  raShell({ wallTop: '#E6EDF5', wall: '#D9E2EC', wains: '#C7D2DF', wainsD: '#B8C4D3', rail: '#A7B4C6', base: '#7E6A58', floor: ['#C29C70', '#BB956A', '#C7A276', '#B79064'] });
  // 圓地毯（床和書桌之間）
  ctx.save(); ctx.translate(560, 608); ctx.scale(1, 0.15);
  ctx.beginPath(); ctx.arc(0, 0, 200, 0, 7); ctx.fillStyle = '#7F95B5'; ctx.fill(); raInk(8);
  ctx.beginPath(); ctx.arc(0, 0, 170, 0, 7); ctx.strokeStyle = '#A9BAD2'; ctx.lineWidth = 10; ctx.stroke();
  ctx.restore();

  // ---- 牆上的影子與地上的接觸陰影 ----
  const cast = (x, y, w, h, r = 4) => raSoft(() => ctx.roundRect(x, y, w, h, r), 16, 'rgba(50,60,90,0.26)', (x + w / 2 - P.lamp.x) * 0.035, 7);
  cast(58, 286, 124, 254); cast(252, 102, 176, 186); cast(578, 274, 240, 10); cast(560, 430, 300, 16); cast(950, 120, 150, 120); cast(196, 416, 24, 124); cast(470, 168, 72, 60);
  const ao = (x, w, d = 14) => raSoft(() => ctx.ellipse(x + w / 2, 542, w / 2, d / 2, 0, 0, 7), 10, 'rgba(30,25,25,0.35)');
  ao(196, 296, 16); ao(566, 20); ao(834, 20); ao(500, 50, 10);

  // ---- 房門 ----
  raBox(58, 286, 124, 254, '#8C6E50', 2);
  ctx.fillStyle = raHG(70, 170, R.doorReady ? '#B88A5C' : '#A9805A', R.doorReady ? '#A57A50' : '#966E4A'); ctx.fillRect(70, 296, 100, 244); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(70, 296, 100, 244);
  raGrain(70, 296, 100, 244, 3, 'rgba(110,78,48,0.18)', 9);
  raPanel(84, 314, 72, 92); raPanel(84, 422, 72, 102);
  ctx.beginPath(); ctx.arc(156, 432, 6, 0, 7); ctx.fillStyle = '#D9B46A'; ctx.fill(); raInk(1.2); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(154, 430, 2, 0, 7); ctx.fill();
  // 門上貼的球隊貼紙
  ctx.beginPath(); ctx.arc(120, 450, 13, 0, 7); ctx.fillStyle = '#E8864A'; ctx.fill(); raInk(1.2);
  ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(107, 450); ctx.lineTo(133, 450); ctx.moveTo(120, 437); ctx.lineTo(120, 463); ctx.arc(120, 450, 9, -0.9, 0.9); ctx.stroke();

  // ---- 窗戶（窗外：住宅區的夜，月亮）＋窗簾桿 ----
  const wx = P.win.x, wy = P.win.y;
  ctx.fillStyle = raVG(wy, wy + 170, '#16224A', '#2E3F72'); ctx.fillRect(wx + 10, wy + 10, 140, 150);
  ctx.beginPath(); ctx.arc(wx + 112, wy + 40, 13, 0, 7); ctx.fillStyle = '#F4EFD8'; ctx.fill(); ctx.beginPath(); ctx.arc(wx + 118, wy + 36, 11, 0, 7); ctx.fillStyle = '#1E2B58'; ctx.fill(); // 彎月
  for (let i = 0; i < 6; i++) { const bx = wx + 10 + i * 24, bh = 30 + raHash(i + 21) * 50; ctx.fillStyle = i % 2 ? '#24305A' : '#202B52'; ctx.fillRect(bx, wy + 160 - bh, 23, bh); ctx.beginPath(); ctx.moveTo(bx, wy + 160 - bh); ctx.lineTo(bx + 11, wy + 150 - bh); ctx.lineTo(bx + 23, wy + 160 - bh); ctx.fill(); for (let j = 0; j < 2; j++) if (raHash(i * 5 + j) > 0.45) { ctx.fillStyle = '#F2C778'; ctx.fillRect(bx + 5 + j * 9, wy + 172 - bh, 5, 6); } }
  ctx.fillStyle = '#EEF1F5'; ctx.fillRect(wx, wy, 160, 10); ctx.fillRect(wx, wy + 160, 160, 10); ctx.fillRect(wx, wy, 10, 170); ctx.fillRect(wx + 150, wy, 10, 170); ctx.fillRect(wx + 76, wy + 10, 8, 150); ctx.fillRect(wx + 10, wy + 82, 140, 6);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(wx, wy, 160, 170); ctx.strokeRect(wx + 10, wy + 10, 140, 150);
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.moveTo(wx + 20, wy + 150); ctx.lineTo(wx + 60, wy + 20); ctx.lineTo(wx + 74, wy + 20); ctx.lineTo(wx + 34, wy + 150); ctx.fill();
  raBox(wx - 8, wy + 168, 176, 12, '#E2E6EC', 2, 1.4);
  ctx.strokeStyle = '#6E5238'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(wx - 22, wy - 12); ctx.lineTo(wx + 182, wy - 12); ctx.stroke();

  // ---- 窗和書架之間：一面三角旗 ----
  ctx.fillStyle = '#7A6656'; ctx.beginPath(); ctx.arc(474, 170, 2.5, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(474, 170); ctx.lineTo(540, 192); ctx.lineTo(474, 216); ctx.closePath(); ctx.fillStyle = raHG(474, 540, '#3E5C93', '#5B7FB8'); ctx.fill(); raInk(1.4);
  ctx.fillStyle = '#F2C230'; ctx.beginPath(); ctx.moveTo(482, 186); ctx.lineTo(486, 194); ctx.lineTo(494, 194); ctx.lineTo(488, 199); ctx.lineTo(490, 207); ctx.lineTo(482, 202); ctx.lineTo(474, 207); ctx.fill();

  // ---- 床（床頭板在左）----
  raBox(198, 416, 20, 124, '#8C6A4A', [8, 8, 0, 0], 1.6); raGrain(198, 416, 20, 124, 91, 'rgba(90,60,35,0.2)', 3);
  raBox(204, 470, 288, 26, '#8C6A4A', 3, 1.5); raGrain(204, 470, 288, 26, 93, 'rgba(90,60,35,0.2)', 2);
  raBox(210, 496, 12, 44, '#7A5A3C', 0, 1.1); raBox(470, 496, 12, 44, '#7A5A3C', 0, 1.1);
  raBox(214, 448, 272, 26, '#F2F4F8', 6, 1.4);
  ctx.beginPath(); ctx.moveTo(298, 446); ctx.quadraticCurveTo(394, 438, 490, 446); ctx.lineTo(490, 482); ctx.quadraticCurveTo(392, 490, 294, 482); ctx.closePath();
  ctx.fillStyle = raVG(440, 488, '#8EB0D8', '#6F94C4'); ctx.fill(); raInk(1.6);
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; for (let i = 0; i < 4; i++) ctx.fillRect(316 + i * 44, 450, 18, 28); // 格紋
  ctx.strokeStyle = 'rgba(40,60,100,0.3)'; ctx.lineWidth = 1.2; [[340, 446, 350, 484], [420, 442, 432, 486]].forEach(([a, b, c, d]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo(a + 12, (b + d) / 2, c, d); ctx.stroke(); });
  raBox(222, 428, 76, 28, '#FFFFFF', 11, 1.4); ctx.strokeStyle = 'rgba(120,130,150,0.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(232, 442); ctx.quadraticCurveTo(258, 437, 288, 444); ctx.stroke();
  // 床底下暗暗的
  ctx.fillStyle = raVG(496, 540, 'rgba(25,20,30,0.45)', 'rgba(25,20,30,0.15)'); ctx.fillRect(222, 496, 248, 44);
  // 床尾地上的籃球
  ctx.beginPath(); ctx.arc(526, 522, 18, 0, 7); ctx.fillStyle = raVG(504, 540, '#EE9550', '#D9783A'); ctx.fill(); raInk(1.4);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(508, 522); ctx.lineTo(544, 522); ctx.moveTo(526, 504); ctx.lineTo(526, 540); ctx.stroke(); ctx.beginPath(); ctx.arc(512, 522, 12, -1, 1); ctx.stroke(); ctx.beginPath(); ctx.arc(540, 522, 12, Math.PI - 1, Math.PI + 1); ctx.stroke();

  // ---- 書架（撲滿、幾本書、急救箱＝封印點）----
  raBox(578, 274, 240, 10, '#A87D52', 1, 1.4); ctx.fillStyle = 'rgba(255,235,205,0.4)'; ctx.fillRect(580, 275, 236, 2);
  [590, 800].forEach(x => { ctx.beginPath(); ctx.moveTo(x, 284); ctx.lineTo(x + 8, 284); ctx.lineTo(x, 300); ctx.closePath(); ctx.fillStyle = '#8A6646'; ctx.fill(); raInk(1.1); });
  ctx.beginPath(); ctx.ellipse(623, 256, 24, 17, 0, 0, 7); ctx.fillStyle = raVG(239, 273, '#F6B8C4', '#E58FA2'); ctx.fill(); raInk(1.4);
  ctx.beginPath(); ctx.ellipse(645, 254, 7, 8, 0, 0, 7); ctx.fillStyle = '#E8879A'; ctx.fill(); raInk(1.1);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(644, 252, 1, 0, 7); ctx.arc(647, 256, 1, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(632, 248, 1.6, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(610, 242); ctx.lineTo(616, 232); ctx.lineTo(622, 242); ctx.fillStyle = '#E8879A'; ctx.fill(); raInk(1.1); ctx.fillStyle = INK; ctx.fillRect(615, 240, 12, 2);
  raBox(608, 268, 6, 6, '#E58FA2', 1, 1); raBox(632, 268, 6, 6, '#E58FA2', 1, 1);
  [['#5B7FB8', 12, 36], ['#E8786E', 10, 30], ['#5E8C4E', 11, 34], ['#D9C27A', 9, 28]].forEach(([c, w, h], i) => raBox(666 + i * 13, 274 - h, w, h, c, 1, 1.1));
  raBox(722, 228, 68, 46, '#FFFFFF', 6, 1.5); ctx.fillStyle = '#E8564A'; ctx.fillRect(750, 236, 12, 30); ctx.fillRect(741, 245, 30, 12);
  ctx.fillStyle = 'rgba(160,170,190,0.35)'; ctx.fillRect(722, 266, 68, 8);
  if (R.sealOpen) { ctx.fillStyle = '#FFE27A'; ctx.fillRect(776, 230, 12, 12); }

  // ---- 書桌、抽屜、筆筒、聯絡簿、檯燈座 ----
  raBox(570, 446, 12, 94, '#7A5A3C', 0, 1.2); raBox(838, 446, 12, 94, '#7A5A3C', 0, 1.2);
  raBox(600, 446, 150, 34, '#C9A57A', 0, 1.4); raGrain(600, 446, 150, 34, 101, 'rgba(90,60,35,0.18)', 3); raPanel(606, 450, 138, 26);
  ctx.fillStyle = '#D9B46A'; ctx.fillRect(665, 460, 20, 4); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(665, 460, 20, 4);
  ctx.fillStyle = raVG(430, 446, '#A88058', '#866244'); ctx.fillRect(560, 430, 300, 16); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(560, 430, 300, 16);
  ctx.fillStyle = 'rgba(255,235,205,0.45)'; ctx.fillRect(562, 431, 296, 2);
  raBox(588, 398, 28, 32, '#5B7FB8', 4, 1.3);
  ctx.strokeStyle = '#E8564A'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(594, 400); ctx.lineTo(590, 380); ctx.stroke();
  ctx.strokeStyle = '#3B3B3B'; ctx.beginPath(); ctx.moveTo(606, 400); ctx.lineTo(610, 382); ctx.stroke();
  ctx.save(); ctx.translate(702, 424); ctx.rotate(0.04);
  raBox(-40, -10, 80, 18, '#E8786E', 3, 1.3); ctx.fillStyle = '#FFFBF2'; ctx.fillRect(-34, -7, 68, 4);
  if (!R.bookSolved) { ctx.beginPath(); [[18, -10], [30, -10], [24, 0], [34, 8], [16, 8]].forEach((p, i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, p[0], p[1])); ctx.closePath(); ctx.fillStyle = '#F4EEE2'; ctx.fill(); raInk(1); }
  ctx.restore();
  // 檯燈（燈罩與燈臂）
  ctx.strokeStyle = '#4A5068'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(820, 428); ctx.lineTo(808, 392); ctx.lineTo(830, 372); ctx.stroke();
  raBox(806, 424, 28, 7, '#4A5068', 3, 1.2);
  ctx.beginPath(); [[818, 362], [852, 374], [842, 392], [814, 380]].forEach((p, i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, p[0], p[1])); ctx.closePath(); ctx.fillStyle = raVG(362, 392, '#F6D04A', '#D9AE2A'); ctx.fill(); raInk(1.4);

  // ---- 課表 ----
  raBox(950, 120, 150, 120, '#FFFFFF', 2, 1.5); ctx.fillStyle = '#5B7FB8'; ctx.fillRect(950, 120, 150, 22); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(950, 120, 150, 120);
  ctx.fillStyle = '#FFFFFF'; ctx.font = `bold 13px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('課表', 1025, 131);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { ctx.fillStyle = (r + c) % 3 ? '#E3ECFA' : '#FCE9C9'; ctx.fillRect(956 + c * 28, 148 + r * 22, 24, 18); }
  [[958, 118], [1092, 118]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y + 4, 3, 0, 7); ctx.fillStyle = '#E8564A'; ctx.fill(); raInk(0.8); }); // 圖釘

  // ---- 掛勾與外套（拿下來後攤在地上）----
  raBox(1100, 196, 50, 8, '#6E5238', 2, 1.2); ctx.beginPath(); ctx.arc(1125, 210, 5, 0, 7); ctx.fillStyle = '#6E5238'; ctx.fill(); raInk(1);
  if (!R.jacketDown) {
    raSoft(() => { ctx.moveTo(1100, 214); ctx.lineTo(1150, 214); ctx.lineTo(1166, 380); ctx.lineTo(1084, 380); ctx.closePath(); }, 12, 'rgba(50,60,90,0.25)', 6, 6);
    ctx.beginPath(); ctx.moveTo(1100, 214); ctx.lineTo(1150, 214); ctx.lineTo(1166, 380); ctx.lineTo(1084, 380); ctx.closePath(); ctx.fillStyle = raHG(1084, 1166, '#6A9A76', '#527E5E'); ctx.fill(); raInk(1.6);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(1125, 214); ctx.lineTo(1125, 376); ctx.stroke();
    raBox(1094, 320, 22, 18, '#466E50', 2, 1.1); raBox(1134, 320, 22, 18, '#466E50', 2, 1.1);
    ctx.beginPath(); ctx.moveTo(1110, 214); ctx.lineTo(1125, 236); ctx.lineTo(1140, 214); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke(); // 領口
  } else {
    raSoft(() => { ctx.moveTo(1060, 560); ctx.lineTo(1190, 552); ctx.lineTo(1200, 600); ctx.lineTo(1050, 606); ctx.closePath(); }, 8, 'rgba(30,25,25,0.35)', 2, 3);
    ctx.beginPath(); ctx.moveTo(1060, 560); ctx.lineTo(1190, 552); ctx.lineTo(1200, 600); ctx.lineTo(1050, 606); ctx.closePath(); ctx.fillStyle = '#5E8C6A'; ctx.fill(); raInk(1.6);
    raBox(1104, 566, 34, 18, '#466E50', 2, 1.1);
  }

  // ---- 吊燈 ----
  ctx.strokeStyle = '#5B4636'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(P.lamp.x, 70); ctx.lineTo(P.lamp.x, 146); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(P.lamp.x - 34, 178); ctx.lineTo(P.lamp.x + 34, 178); ctx.lineTo(P.lamp.x + 18, 146); ctx.lineTo(P.lamp.x - 18, 146); ctx.closePath();
  ctx.fillStyle = R.dark ? raVG(146, 178, '#B9B2A2', '#9A9282') : raVG(146, 178, '#F0D49A', '#D9AE68'); ctx.fill(); raInk(1.4);

  raNightLight(R.dark ? { x: P.lamp.x, y: P.lamp.y, r: 12 } : P.lamp, P.win);
  raFrame();
}

/** 劇情 1 會動的那一層：窗簾、手機、紗布、迴紋針、書包、垃圾桶、檯燈、灰塵、提示光 */
function raStory1Live(R, t) {
  const P = ROOM_PLUS.story1, rm = RM(), wy = P.win.y;
  // 窗簾（藍色），下擺輕輕擺
  const curtain = (x0, w, side, ph) => {
    const sw = rm ? 0 : Math.sin(t * 0.8 + ph) * 4;
    ctx.beginPath(); ctx.moveTo(x0, wy - 12); ctx.lineTo(x0 + w, wy - 12);
    ctx.quadraticCurveTo(x0 + w + side * 2 + sw * 0.5, wy + 100, x0 + w + sw, wy + 192);
    ctx.lineTo(x0 + sw, wy + 192); ctx.quadraticCurveTo(x0 - side * 2 + sw * 0.5, wy + 100, x0, wy - 12); ctx.closePath();
    ctx.fillStyle = raHG(x0, x0 + w, '#9AB2D0', '#8199BC'); ctx.fill(); raInk(1.4);
    ctx.strokeStyle = 'rgba(50,70,110,0.3)'; ctx.lineWidth = 1.2; for (let i = 1; i < 4; i++) { const fx = x0 + w * i / 4; ctx.beginPath(); ctx.moveTo(fx, wy - 8); ctx.quadraticCurveTo(fx + sw * 0.4, wy + 100, fx + sw * (0.6 + i * 0.1), wy + 188); ctx.stroke(); }
  };
  curtain(244, 36, -1, 0); curtain(400, 36, 1, 1.3);
  // 紗布（藏起來的三團）
  if (!R.found.pillow) gauzeBit(282, 452, R, t, 0.2);
  if (!R.found.drawer) gauzeBit(718, 476, R, t, -0.1);
  if (R.jacketDown && !R.found.jacket) gauzeBit(1130, 574, R, t, 0.3);
  // 床上的手機
  ctx.save(); ctx.translate(427, 448); ctx.rotate(-0.15);
  raBox(-18, -9, 36, 18, '#2C3A6B', 4, 1.3); ctx.fillStyle = R.phoneSeen ? '#4A5E8C' : '#BFD4FF'; ctx.fillRect(-14, -6, 28, 12);
  if (!R.clues.text) { ctx.beginPath(); ctx.arc(16, -8, 4, 0, 7); ctx.fillStyle = '#E8564A'; ctx.fill(); raInk(1); }
  ctx.restore();
  if (!R.phoneSeen) glow(427, 448, 30, 0.12 + 0.06 * Math.sin(t * 3), '190,210,255');
  // 床底下的硬幣
  if (!R.moneyGot.s1_bed) floorCoin(335, 590, t);
  // 筆筒裡的迴紋針
  if (!R.clipTaken) { ctx.strokeStyle = '#C9D1DB'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(598, 386, 8, 16, 4); ctx.stroke(); glow(602, 392, 14, 0.2 + 0.15 * Math.sin(t * 4)); }
  // 地上的書包（拉鍊卡住；會搖）
  ctx.save(); ctx.translate(904 + (R.bagShake || 0), 506);
  raSoft(() => ctx.ellipse(0, 34, 34, 6, 0, 0, 7), 8, 'rgba(30,25,25,0.4)');
  raBox(-34, -36, 68, 70, R.bagOpen ? '#4D6FA8' : '#3E5C93', 12, 1.6);
  raBox(-26, -6, 52, 30, '#2F4677', 6, 1.3);
  ctx.strokeStyle = '#C9D1DB'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-26, -24); ctx.lineTo(26, -24); ctx.stroke();
  raBox(R.bagOpen ? 22 : -4, -28, 6, 10, '#E8C27A', 1, 1);
  if (R.bagOpen) raBox(-16, -44, 26, 14, PAL.paper, 1, 1);
  ctx.strokeStyle = '#2F4677'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-20, -36); ctx.quadraticCurveTo(0, -52, 20, -36); ctx.stroke(); // 提把
  ctx.restore();
  // 垃圾桶（推倒的動畫）
  ctx.save(); ctx.translate(1003, 540); ctx.rotate(-(R.trashTip || 0) * 1.25);
  ctx.beginPath(); ctx.moveTo(-38, -54); ctx.lineTo(4, -54); ctx.lineTo(0, 0); ctx.lineTo(-34, 0); ctx.closePath(); ctx.fillStyle = raHG(-38, 4, '#A9B4BC', '#8C98A2'); ctx.fill(); raInk(1.5);
  ctx.strokeStyle = 'rgba(60,70,80,0.3)'; ctx.lineWidth = 1; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-28 + i * 10, -50); ctx.lineTo(-26 + i * 9, -4); ctx.stroke(); }
  raBox(-41, -60, 48, 8, '#7A8590', 2, 1.3);
  ctx.restore();
  if (!R.trashTip) { raBox(974, 478, 14, 8, '#FFFBF2', 0, 0.8); ctx.fillStyle = '#E8786E'; ctx.fillRect(974, 478, 14, 3); }
  if ((R.trashTip || 0) > 0.9) { ctx.beginPath(); ctx.arc(948, 534, 9, 0, 7); ctx.fillStyle = '#EFE6D4'; ctx.fill(); raInk(1); }
  // 檯燈的光、吊燈的微光、灰塵（關燈時沒有灰塵）
  glow(842, 400, 70, 0.25);
  if (!R.dark) {
    glow(P.lamp.x, 180, 90, 0.16 + (rm ? 0 : 0.03 * Math.sin(t * 1.7)));
    if (!rm) for (let i = 0; i < tune.dust_count; i++) {
      const sp = 0.05 + raHash(i + 90) * 0.06, x = P.lamp.x - 160 + raHash(i * 3 + 90) * 320 + Math.sin(t * 0.4 + i) * 18, y = 200 + ((raHash(i * 5 + 90) * 300 + t * sp * 60) % 300);
      const a = 0.25 * Math.sin(Math.PI * ((y - 200) / 300));
      ctx.fillStyle = `rgba(255,236,200,${a})`; ctx.beginPath(); ctx.arc(x, y, 1.2 + raHash(i * 7 + 90), 0, 7); ctx.fill();
    }
  }
  sealGlow(R, t, 716, 222, 80, 56);
  if (R.locked) drawDoorLock(R, t, 120, 380);
  // 開場：爸爸站在房門口
  if (R.dadAlpha > 0) {
    const o = { sat: 1, tintA: 0.05, outline: tune.plus_char_outline, light: plusLight(P) };
    drawStyled(222, 604, 120, 185, () => drawDad(222, 604, 1, 1, R.dadFace, false, R.dadAlpha), '255,200,150', o);
  }
}
ROOM_PLUS.story1.fg = function (R, t, hx) {
  ctx.save(); ctx.beginPath(); ctx.rect(40, 70, 1200, 600); ctx.clip();
  // 床前：一疊漫畫
  ctx.globalAlpha = raFgAlpha(hx, 440, 530);
  [['#E8786E', 0.04], ['#5B7FB8', -0.03], ['#F2C230', 0.05], ['#5E8C4E', -0.02]].forEach(([c, r], i) => { ctx.save(); ctx.translate(486, 684 - i * 13); ctx.rotate(r); raBox(-40, -12, 80, 13, c, 2, 1.8); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(-34, -9, 50, 2); ctx.restore(); });
  // 書包旁：一雙球鞋（避開背包欄與貓按鈕）
  ctx.globalAlpha = raFgAlpha(hx, 760, 860);
  [[784, 0.06], [828, -0.05]].forEach(([x, r]) => {
    ctx.save(); ctx.translate(x, 668); ctx.rotate(r);
    ctx.beginPath(); ctx.moveTo(-26, 10); ctx.lineTo(-24, -10); ctx.quadraticCurveTo(-6, -16, 6, -6); ctx.quadraticCurveTo(24, -4, 26, 6); ctx.lineTo(26, 10); ctx.closePath(); ctx.fillStyle = '#F4F4F2'; ctx.fill(); raInk(1.8, '#2E3440');
    ctx.fillStyle = '#C9483E'; ctx.fillRect(-24, 6, 50, 5); ctx.strokeStyle = '#2E3440'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-14, -10); ctx.lineTo(-4, -4); ctx.moveTo(-10, -12); ctx.lineTo(0, -6); ctx.stroke();
    ctx.restore();
  });
  ctx.globalAlpha = 1; ctx.restore();
};
ROOM_PLUS.story1.draw = function (R, t) {
  const key = ['s1', R.dark, R.sealOpen, R.bookSolved, R.jacketDown, R.doorReady].join('|');
  raCached(key, () => raStory1Base(R));
  raStory1Live(R, t);
};

// ---------------------------------------------------------------------------------------------
// 劇情 3：程式美術強化版（家裡的餐桌，晚飯後）。熱點和原本一樣（draw.js 的 HOTSPOT_SETS.story3）
ROOM_PLUS.story3 = { lamp: { x: 700, y: 200, r: 600 }, win: { x: 220, y: 130, fx: 330 } };

/** 劇情 3 的餐椅（x 是椅子中心，dir=1 椅背在左、-1 椅背在右） */
function raChair3(x, dir) {
  ctx.save(); ctx.translate(x, 0); ctx.scale(dir, 1);
  raSoft(() => ctx.ellipse(0, 541, 36, 5, 0, 0, 7), 8, 'rgba(30,25,25,0.35)');
  raBox(-30, 486, 7, 54, '#7A5A3C', 0, 1.1); raBox(23, 486, 7, 54, '#7A5A3C', 0, 1.1);
  raBox(-34, 380, 9, 106, '#8C6A4A', [3, 3, 0, 0], 1.3);
  raBox(-34, 392, 9, 14, '#A57E56', 0, 1); raBox(-34, 420, 9, 6, '#A57E56', 0, 1);
  raBox(-36, 474, 72, 12, '#A57E56', 3, 1.4); ctx.fillStyle = 'rgba(255,235,205,0.4)'; ctx.fillRect(-34, 475, 68, 2);
  ctx.restore();
}

/** 劇情 3 不會動的那一層 */
function raStory3Base(R) {
  const P = ROOM_PLUS.story3;
  raShell({ wallTop: '#F8EEDB', wall: '#F2E4C8', wains: '#E3CFA8', wainsD: '#D4BE94', rail: '#BFA477', base: '#8C6A4A', floor: ['#C9A276', '#C29B70', '#CFA97C', '#BE966A'] });

  // ---- 牆上的影子與地上的接觸陰影 ----
  const cast = (x, y, w, h, r = 4) => raSoft(() => ctx.roundRect(x, y, w, h, r), 16, 'rgba(70,55,60,0.24)', (x + w / 2 - P.lamp.x) * 0.035, 7);
  cast(58, 286, 124, 254); cast(212, 120, 176, 190); cast(772, 140, 116, 148); cast(1000, 300, 135, 240); cast(1027, 104, 72, 84); cast(1148, 196, 88, 344, 8); cast(926, 128, 48, 48, 24);
  const ao = (x, w, d = 14) => raSoft(() => ctx.ellipse(x + w / 2, 542, w / 2, d / 2, 0, 0, 7), 10, 'rgba(40,30,25,0.35)');
  ao(530, 22); ao(846, 22); ao(996, 143, 16); ao(1144, 96, 16);
  // 餐桌下的地墊
  ctx.save(); ctx.translate(700, 604); ctx.scale(1, 0.14); ctx.beginPath(); ctx.roundRect(-250, -150, 500, 300, 60); ctx.fillStyle = '#C7765E'; ctx.fill(); raInk(8);
  ctx.strokeStyle = '#E3B08E'; ctx.lineWidth = 12; ctx.beginPath(); ctx.roundRect(-220, -120, 440, 240, 40); ctx.stroke(); ctx.restore();

  // ---- 房門 ----
  raBox(58, 286, 124, 254, '#8C6E50', 2);
  ctx.fillStyle = raHG(70, 170, R.doorReady ? '#BC8C5C' : '#A9805A', R.doorReady ? '#A87C50' : '#966E4A'); ctx.fillRect(70, 296, 100, 244); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(70, 296, 100, 244);
  raGrain(70, 296, 100, 244, 5, 'rgba(110,78,48,0.18)', 9);
  raPanel(84, 314, 72, 92); raPanel(84, 422, 72, 102);
  ctx.beginPath(); ctx.arc(156, 432, 6, 0, 7); ctx.fillStyle = '#D9B46A'; ctx.fill(); raInk(1.2); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(154, 430, 2, 0, 7); ctx.fill();
  // 門上的春聯「福」
  ctx.save(); ctx.translate(120, 360); ctx.rotate(Math.PI / 4); raBox(-17, -17, 34, 34, '#D2493C', 1, 1.3); ctx.restore();
  ctx.fillStyle = '#F2C230'; ctx.font = `bold 20px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('福', 120, 361);

  // ---- 窗戶（窗外：巷子的夜，對面公寓）----
  const wx = P.win.x, wy = P.win.y;
  ctx.fillStyle = raVG(wy, wy + 170, '#1B2752', '#384A80'); ctx.fillRect(wx + 10, wy + 10, 140, 150);
  raBox(wx + 10, wy + 60, 140, 100, '#2A355E', 0, 0);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const on = raHash(r * 7 + c + 31) > 0.5; ctx.fillStyle = on ? (raHash(c + r) > 0.6 ? '#F2C778' : '#E8D9A8') : '#1E284C'; ctx.fillRect(wx + 18 + c * 22, wy + 72 + r * 22, 12, 12); }
  ctx.strokeStyle = '#4A5684'; ctx.lineWidth = 1; for (let c = 0; c < 6; c++) { ctx.beginPath(); ctx.moveTo(wx + 16 + c * 22, wy + 86); ctx.lineTo(wx + 32 + c * 22, wy + 86); ctx.stroke(); } // 鐵窗
  ctx.fillStyle = '#F4F1EA'; ctx.fillRect(wx, wy, 160, 10); ctx.fillRect(wx, wy + 160, 160, 10); ctx.fillRect(wx, wy, 10, 170); ctx.fillRect(wx + 150, wy, 10, 170); ctx.fillRect(wx + 76, wy + 10, 8, 150);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(wx, wy, 160, 170); ctx.strokeRect(wx + 10, wy + 10, 140, 150);
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.moveTo(wx + 20, wy + 150); ctx.lineTo(wx + 60, wy + 20); ctx.lineTo(wx + 74, wy + 20); ctx.lineTo(wx + 34, wy + 150); ctx.fill();
  raBox(wx - 8, wy + 168, 176, 12, '#E9DCC4', 2, 1.4);
  // 窗台的小盆栽（原本的位置）
  raBox(236, 270, 22, 28, '#C46A5A', [2, 2, 5, 5], 1.2);
  [[-7, -0.5], [0, 0], [7, 0.5]].forEach(([dx, r]) => { ctx.save(); ctx.translate(247 + dx, 262); ctx.rotate(r); ctx.beginPath(); ctx.ellipse(0, 0, 5, 11, 0, 0, 7); ctx.fillStyle = '#6E9E5E'; ctx.fill(); raInk(1); ctx.restore(); });
  // 半拉的捲簾
  raBox(wx + 4, wy + 4, 152, 30, '#EFE3C8', 2, 1.3); ctx.strokeStyle = 'rgba(140,110,70,0.35)'; ctx.lineWidth = 1; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(wx + 6, wy + 4 + i * 7.5); ctx.lineTo(wx + 154, wy + 4 + i * 7.5); ctx.stroke(); }
  raBox(wx + 70, wy + 34, 20, 6, '#C9B38A', 3, 1);

  // ---- 照片牆的木條 ----
  raBox(420, 110, 300, 6, '#A87D52', 2, 1.2);

  // ---- 月曆（家裡共用，好幾個標記）----
  ctx.save(); ctx.translate(830, 214);
  ctx.strokeStyle = '#8C6A4A'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -84); ctx.lineTo(0, -74); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -86, 3, 0, 7); ctx.fillStyle = '#8C6A4A'; ctx.fill();
  raBox(-58, -74, 116, 148, '#FFFFFF', 2, 1.5); ctx.fillStyle = '#E8786E'; ctx.fillRect(-58, -74, 116, 26); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(-58, -74, 116, 148);
  ctx.fillStyle = 'rgba(0,0,0,0.06)'; ctx.fillRect(-58, 66, 116, 8); // 底下撕過的痕跡
  ctx.fillStyle = '#FFFFFF'; ctx.font = `bold 15px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('10 月', 0, -61);
  for (let i = 0; i < 35; i++) { const cx = -50 + (i % 7) * 16.5, cy = -38 + Math.floor(i / 7) * 21; ctx.fillStyle = i % 7 === 0 ? '#F1C4BC' : '#DDD5C4'; ctx.fillRect(cx - 4, cy - 4, 8, 8); }
  [[6, '#C0392B'], [8, '#2F4677'], [15, '#8E44AD'], [27, '#1D9E75'], [31, '#B5862D']].forEach(([d, c]) => { const i = d + 3, cx = -50 + (i % 7) * 16.5, cy = -38 + Math.floor(i / 7) * 21; ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, 7); ctx.stroke(); });
  ctx.restore();

  // ---- 掛鐘（月曆和合照之間；時間停在晚上八點多）----
  ctx.beginPath(); ctx.arc(950, 152, 24, 0, 7); ctx.fillStyle = '#FFFBF2'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#8C6A4A'; ctx.stroke(); raInk(1.2);
  ctx.fillStyle = INK; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ctx.fillRect(950 + Math.cos(a) * 17 - 1, 152 + Math.sin(a) * 17 - 1, 2, 2); }

  // ---- 櫃子（抽屜在會動的那一層，因為會搖）----
  ctx.fillStyle = raHG(1000, 1135, '#DFC8A2', '#CDB48C'); ctx.fillRect(1000, 300, 135, 240); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(1000, 300, 135, 240);
  raGrain(1000, 300, 135, 240, 111, 'rgba(120,90,55,0.14)', 10);
  raBox(994, 292, 147, 10, '#A87D52', 2, 1.4); ctx.fillStyle = 'rgba(255,235,205,0.45)'; ctx.fillRect(996, 293, 143, 2);
  // 櫃子上：筆筒、小盆栽、一個熱水瓶
  raBox(1092, 266, 30, 28, '#5B7FB8', 4, 1.3);
  ctx.lineCap = 'round'; ctx.strokeStyle = '#E8564A'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(1098, 268); ctx.lineTo(1094, 246); ctx.stroke();
  ctx.strokeStyle = '#3B3B3B'; ctx.beginPath(); ctx.moveTo(1112, 268); ctx.lineTo(1116, 248); ctx.stroke();
  raBox(1018, 272, 24, 22, '#C46A5A', [2, 2, 5, 5], 1.2);
  ctx.beginPath(); ctx.arc(1030, 262, 12, 0, 7); ctx.fillStyle = raVG(250, 274, '#7FAE6A', '#5E8C4E'); ctx.fill(); raInk(1.2);
  raBox(1052, 250, 30, 44, '#F2F0E8', [8, 8, 3, 3], 1.3); ctx.fillStyle = '#E8786E'; ctx.fillRect(1052, 268, 30, 6); raBox(1060, 244, 14, 8, '#9AA6AE', 2, 1);
  // 高處的合照（要墊腳才拿得到；拿走後留一根釘子和一塊較亮的壁紙）
  ctx.strokeStyle = '#8C6A4A'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(1063, 96); ctx.lineTo(1063, 104); ctx.stroke();
  ctx.beginPath(); ctx.arc(1063, 96, 3, 0, 7); ctx.fillStyle = '#8C6A4A'; ctx.fill(); raInk(0.8);
  if (!R.hasPhoto) {
    ctx.save(); ctx.translate(1063, 146);
    raBox(-36, -42, 72, 84, '#8C6A4A', 4, 1.5); ctx.fillStyle = '#BCD9EE'; ctx.fillRect(-29, -35, 58, 70);
    ctx.fillStyle = '#F7EFD9'; ctx.fillRect(-24, -30, 48, 10); ctx.fillStyle = '#1D9E75'; ctx.font = `bold 8px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('CSF 2026', 0, -25);
    drawGroupPhotoMini(0, 8, 0.6);
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.moveTo(-29, 20); ctx.lineTo(-6, -35); ctx.lineTo(4, -35); ctx.lineTo(-19, 20); ctx.fill();
    ctx.restore();
  } else { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(1027, 104, 72, 84); }

  // ---- 冰箱與成績單（封印點）----
  ctx.beginPath(); ctx.roundRect(1148, 196, 88, 344, 8); ctx.fillStyle = raHG(1148, 1236, '#F1F5F8', '#D9E1E7'); ctx.fill(); raInk(1.6);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(1148, 340); ctx.lineTo(1236, 340); ctx.stroke();
  raBox(1156, 230, 6, 60, '#9AA6AE', 3, 1); raBox(1156, 360, 6, 80, '#9AA6AE', 3, 1);
  // 冰箱貼：水果磁鐵和一張外送菜單
  [[1222, 214, '#F2C230'], [1176, 470, '#E8786E'], [1214, 400, '#7FAE6A']].forEach(([x, y, c]) => { ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fillStyle = c; ctx.fill(); raInk(1); });
  ctx.save(); ctx.translate(1206, 428); ctx.rotate(-0.06); raBox(-18, -24, 36, 48, '#FFF3D6', 1, 1.1); ctx.fillStyle = '#D2493C'; ctx.fillRect(-14, -20, 28, 6); ctx.fillStyle = 'rgba(74,60,52,0.35)'; for (let l = 0; l < 4; l++) ctx.fillRect(-14, -8 + l * 7, 24, 2); ctx.restore();
  ctx.save(); ctx.translate(1196, 300); ctx.rotate(0.04);
  raBox(-25, -30, 50, 62, PAL.milk, 1, 1.2);
  ctx.fillStyle = '#C9C2B0'; for (let i = 0; i < 6; i++) ctx.fillRect(-19, -20 + i * 9, 30, 3);
  ctx.beginPath(); ctx.arc(0, -30, 5, 0, 7); ctx.fillStyle = '#E8564A'; ctx.fill(); raInk(1);
  if (R.sealOpen) { ctx.fillStyle = '#6E6878'; ctx.font = `italic 11px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('不錯', 14, 12); }
  ctx.restore();
  // 冰箱旁的電鍋（在冰箱上方）
  raBox(1162, 162, 56, 34, '#F4F1EA', [12, 12, 4, 4], 1.4); ctx.fillStyle = '#E8786E'; ctx.fillRect(1162, 182, 56, 5); raBox(1182, 154, 16, 8, '#9AA6AE', 3, 1);

  // ---- 吊燈 ----
  ctx.strokeStyle = '#5B4636'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(P.lamp.x, 70); ctx.lineTo(P.lamp.x, 150); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(P.lamp.x - 40, 180); ctx.lineTo(P.lamp.x + 40, 180); ctx.lineTo(P.lamp.x + 22, 150); ctx.lineTo(P.lamp.x - 22, 150); ctx.closePath();
  ctx.fillStyle = R.lampOn ? raVG(150, 180, '#F2D08A', '#D9A95E') : raVG(150, 180, '#C9B48A', '#A89470'); ctx.fill(); raInk(1.5);
  ctx.beginPath(); ctx.ellipse(P.lamp.x, 180, 40, 5, 0, 0, Math.PI); ctx.fillStyle = R.lampOn ? '#FFF6D8' : '#D8CCB0'; ctx.fill(); raInk(1.1);

  // ---- 餐桌 ----
  raBox(536, 446, 12, 94, '#7A5A3C', 0, 1.2); raBox(852, 446, 12, 94, '#7A5A3C', 0, 1.2);
  ctx.fillStyle = raVG(430, 446, '#A88058', '#866244'); ctx.fillRect(520, 430, 360, 16); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(520, 430, 360, 16);
  ctx.beginPath(); ctx.moveTo(530, 430); ctx.lineTo(870, 430); ctx.lineTo(878, 452); ctx.lineTo(522, 452); ctx.closePath(); ctx.fillStyle = '#F2E6CB'; ctx.fill(); raInk(1.3); // 桌巾
  ctx.strokeStyle = 'rgba(200,120,100,0.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(524, 446); ctx.lineTo(876, 446); ctx.stroke();
  // 桌上的晚餐：一盤青菜、兩副碗筷
  ctx.beginPath(); ctx.ellipse(700, 426, 34, 6, 0, 0, 7); ctx.fillStyle = '#FFFFFF'; ctx.fill(); raInk(1.2);
  ctx.fillStyle = '#6E9E5E'; ctx.beginPath(); ctx.ellipse(700, 422, 22, 5, 0, Math.PI, 0); ctx.fill();
  [[560, 1], [700 + 48, -1]].forEach(([x]) => { ctx.beginPath(); ctx.moveTo(x - 12, 418); ctx.lineTo(x + 12, 418); ctx.quadraticCurveTo(x + 10, 430, x, 430); ctx.quadraticCurveTo(x - 10, 430, x - 12, 418); ctx.fillStyle = '#FFFFFF'; ctx.fill(); raInk(1.1); ctx.fillStyle = '#5B7FB8'; ctx.fillRect(x - 10, 421, 20, 2); });
  ctx.strokeStyle = '#8C6A4A'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(574, 428); ctx.lineTo(596, 420); ctx.moveTo(575, 430); ctx.lineTo(597, 423); ctx.stroke();
  // 湯碗
  ctx.beginPath(); ctx.moveTo(778, 414); ctx.lineTo(822, 414); ctx.quadraticCurveTo(820, 431, 800, 431); ctx.quadraticCurveTo(780, 431, 778, 414); ctx.fillStyle = '#FFFFFF'; ctx.fill(); raInk(1.3);
  ctx.beginPath(); ctx.ellipse(800, 414, 22, 4, 0, 0, 7); ctx.fillStyle = '#E8C27A'; ctx.fill(); raInk(1);
  // 科系手冊（撕破的）
  ctx.save(); ctx.translate(630, 420); ctx.rotate(-0.06);
  raBox(-38, -10, 76, 18, R.bookSolved ? '#4F7CB8' : '#7FA3CF', 3, 1.3);
  if (!R.bookSolved) { ctx.beginPath(); [[10, -10], [24, -10], [16, 2], [28, 8], [12, 8]].forEach((p, i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, p[0], p[1])); ctx.closePath(); ctx.fillStyle = '#F2E6CB'; ctx.fill(); raInk(1); }
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-30, -6, 30, 3);
  ctx.restore();
  // 補習班傳單
  if (!R.clues.flyer) { ctx.save(); ctx.translate(768, 418); ctx.rotate(0.12); raBox(-30, -10, 54, 20, '#F6E27A', 1, 1.2); ctx.fillStyle = '#C0392B'; ctx.font = `bold 12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('+30', -4, 1); ctx.restore(); }

  raNightLight(R.lampOn ? P.lamp : { x: P.lamp.x, y: P.lamp.y, r: 280 }, P.win);
  raFrame();
}

/** 劇情 3 會動的那一層：照片牆、時鐘、椅子、書包、抽屜鎖、垃圾桶、湯的熱氣、碎片、灰塵、爸爸 */
function raStory3Live(R, t) {
  const P = ROOM_PLUS.story3, rm = RM();
  drawPhotoWall(R, t);
  // 時鐘的指針
  const sec = rm ? 0 : t, hA = -Math.PI / 2 + (8 + 12 / 60) * Math.PI / 6, mA = -Math.PI / 2 + (12 + sec / 60) * Math.PI / 30;
  ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(950, 152); ctx.lineTo(950 + Math.cos(hA) * 10, 152 + Math.sin(hA) * 10); ctx.stroke();
  ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(950, 152); ctx.lineTo(950 + Math.cos(mA) * 15, 152 + Math.sin(mA) * 15); ctx.stroke();
  if (!rm) { const sA = -Math.PI / 2 + t * Math.PI / 30; ctx.strokeStyle = '#D2493C'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(950, 152); ctx.lineTo(950 + Math.cos(sA) * 18, 152 + Math.sin(sA) * 18); ctx.stroke(); }
  // 櫃子的三格抽屜（中間那格有密碼鎖，會搖）
  for (let i = 0; i < 3; i++) {
    const open = i === 1 && R.cabinetOpen, dx = open ? 10 : 0, dy = open ? 8 : 0, y = 316 + i * 72;
    if (open) { ctx.fillStyle = '#5E4430'; ctx.fillRect(1010, y, 115, 62); }
    raBox(1010 - dx, y + dy, 115 + dx * 2, 62, '#E3CDA8', 2, 1.4); raPanel(1016 - dx, y + 6 + dy, 103 + dx * 2, 50);
    raBox(1058, y + 26 + dy, 20, 6, '#B5862D', 2, 1);
  }
  if (!R.cabinetOpen) {
    const lx = 1068, ly = 372 + (R.lockShake2 || 0);
    ctx.strokeStyle = '#8C6A2D'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(lx, ly, 6, Math.PI, 0); ctx.stroke();
    raBox(lx - 9, ly, 18, 15, '#E8C27A', 3, 1.2); ctx.fillStyle = '#6E5238'; ctx.fillRect(lx - 1, ly + 5, 2, 6);
  }
  // 垃圾桶（翻倒前看不到裡面的東西）
  ctx.save(); ctx.translate(993, 540); ctx.rotate(-(R.trashTip || 0) * 1.25);
  ctx.beginPath(); ctx.moveTo(-35, -50); ctx.lineTo(5, -50); ctx.lineTo(0, 0); ctx.lineTo(-30, 0); ctx.closePath(); ctx.fillStyle = raHG(-35, 5, '#8C98A2', '#6E7A84'); ctx.fill(); raInk(1.5);
  raBox(-38, -56, 46, 8, '#5E6872', 2, 1.3);
  ctx.restore();
  if ((R.trashTip || 0) > 0.9) {
    [[[930, 532], [948, 526], [952, 536]], [[912, 536], [924, 531], [928, 539]]].forEach((pts, i) => { ctx.beginPath(); pts.forEach((p, j) => (j ? ctx.lineTo : ctx.moveTo).call(ctx, p[0], p[1])); ctx.closePath(); ctx.fillStyle = i ? '#E9D6B4' : PAL.paper; ctx.fill(); raInk(1); });
  }
  // 湯的熱氣
  if (R.steam && !rm) for (let i = 0; i < 3; i++) { ctx.strokeStyle = `rgba(255,255,255,${0.55 - i * 0.12})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(792 + i * 8, 408); ctx.quadraticCurveTo(786 + i * 8 + Math.sin(t * 2 + i) * 5, 394, 794 + i * 8, 380); ctx.stroke(); }
  // 椅子：阿澄這邊（書包在上面）、爸爸的座位（可以拖走）
  raChair3(465, 1); raChair3(chairX(R), -1);
  ctx.save(); ctx.translate(465, 452);
  raBox(-30, -32, 60, 54, R.bagOpen ? '#4D6FA8' : '#3E5C93', 10, 1.5);
  raBox(-24, -10, 48, 26, '#2F4677', 6, 1.2);
  ctx.strokeStyle = '#2F4677'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -32, 12, Math.PI, 0); ctx.stroke();
  raBox(-14, -40, 22, 12, PAL.paper, 1, 1);
  ctx.restore();
  // 隱藏的手冊碎片
  for (const h of HOTSPOTS) if (h.frag && !R.found[h.id.slice(5)]) {
    const cx = h.x + h.w / 2, cy = h.y + h.h / 2;
    if (R.fragHint) glow(cx, cy, 30, 0.35 + 0.25 * Math.sin(t * 5));
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.3 + h.x * 0.01);
    ctx.beginPath(); [[-10, -6], [9, -8], [11, 5], [-6, 8]].forEach((p, i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, p[0], p[1])); ctx.closePath(); ctx.fillStyle = '#EEF2F8'; ctx.fill(); raInk(1);
    ctx.fillStyle = '#7FA3CF'; ctx.fillRect(-6, -3, 9, 2);
    ctx.restore();
  }
  if (R.chairMoved && !R.moneyGot.s3_chair) floorCoin(920, 596, t);
  // 燈的光、灰塵（關燈時沒有灰塵）
  glow(P.lamp.x, 200, 260, 0.2 * (R.lampOn ? 1 : 0.45));
  if (R.lampOn && !rm) for (let i = 0; i < tune.dust_count; i++) {
    const sp = 0.05 + raHash(i + 130) * 0.06, x = P.lamp.x - 170 + raHash(i * 3 + 130) * 340 + Math.sin(t * 0.4 + i) * 18, y = 200 + ((raHash(i * 5 + 130) * 300 + t * sp * 60) % 300);
    const a = 0.25 * Math.sin(Math.PI * ((y - 200) / 300));
    ctx.fillStyle = `rgba(255,236,200,${a})`; ctx.beginPath(); ctx.arc(x, y, 1.2 + raHash(i * 7 + 130), 0, 7); ctx.fill();
  }
  sealGlow(R, t, 1166, 264, 60, 72);
  if (R.locked) drawDoorLock(R, t, 120, 380);
  // 開場：爸爸坐在自己的位子
  if (R.dadAlpha > 0) {
    const o = { sat: 1, tintA: 0.05, outline: tune.plus_char_outline, light: plusLight(P) };
    drawStyled(930, 604, 130, 190, () => drawDad(930, 604, 1, -1, R.dadFace, true, R.dadAlpha), '255,200,150', o);
  }
}
ROOM_PLUS.story3.fg = function (R, t, hx) {
  ctx.save(); ctx.beginPath(); ctx.rect(40, 70, 1200, 600); ctx.clip();
  // 左邊：一盆大葉子的發財樹
  ctx.globalAlpha = raFgAlpha(hx, 290, 380);
  ctx.save(); ctx.translate(342, 690); ctx.scale(0.72, 0.72); ctx.translate(-342, -690);
  [[-0.9, 330, 600], [-0.4, 316, 584], [0.1, 340, 580], [0.6, 360, 590], [1.0, 368, 612], [-1.3, 312, 618]].forEach(([r, x, y]) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.beginPath(); ctx.ellipse(0, -26, 13, 30, 0, 0, 7); ctx.fillStyle = r > 0 ? '#5E8C4E' : '#6E9E5E'; ctx.fill(); raInk(1.8, '#2E3A28');
    ctx.strokeStyle = 'rgba(30,50,25,0.4)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(0, -50); ctx.stroke(); ctx.restore();
  });
  ctx.beginPath(); ctx.moveTo(314, 640); ctx.lineTo(370, 640); ctx.lineTo(362, 690); ctx.lineTo(322, 690); ctx.closePath(); ctx.fillStyle = raVG(640, 690, '#D2785E', '#B5604A'); ctx.fill(); raInk(1.8);
  raBox(308, 632, 68, 12, '#C46A5A', 3, 1.8);
  ctx.restore();
  // 右邊：一箱回收的寶特瓶（避開背包欄與貓按鈕）
  ctx.globalAlpha = raFgAlpha(hx, 900, 1000);
  [916, 936, 956, 976].forEach((x, i) => { raBox(x, 618 + (i % 2) * 6, 16, 40, 'rgba(190,225,235,0.85)', [6, 6, 2, 2], 1.4); raBox(x + 4, 612 + (i % 2) * 6, 8, 7, '#5B7FB8', 1, 1.1); });
  raBox(906, 646, 92, 44, '#5E8C6A', 3, 1.8); ctx.fillStyle = 'rgba(255,255,255,0.25)'; for (let i = 0; i < 4; i++) ctx.fillRect(914 + i * 22, 654, 14, 28);
  ctx.globalAlpha = 1; ctx.restore();
};
ROOM_PLUS.story3.draw = function (R, t) {
  const key = ['s3', R.lampOn, R.hasPhoto, R.sealOpen, R.bookSolved, R.clues.flyer, R.doorReady].join('|');
  raCached(key, () => raStory3Base(R));
  raStory3Live(R, t);
};

// ---------------------------------------------------------------------------------------------
// 劇情 4：程式美術強化版（週末回家的房間，平常被當成儲藏室）。熱點和原本一樣（rooms-draw.js 的 HOTSPOT_SETS.story4）
ROOM_PLUS.story4 = { lamp: { x: 720, y: 160, r: 580 }, win: { x: 520, y: 110, fx: 560 } };

/** 劇情 4 不會動的那一層 */
function raStory4Base(R) {
  const P = ROOM_PLUS.story4;
  raShell({ wallTop: '#F5EBDA', wall: '#EEE1CB', wains: '#DCC9A9', wainsD: '#CDB896', rail: '#BFA27E', base: '#8C6A4A', floor: ['#C7A07A', '#BF9970', '#CCA77F', '#BC946B'] });

  // ---- 牆上的影子與地上的接觸陰影 ----
  const cast = (x, y, w, h, r = 4) => raSoft(() => ctx.roundRect(x, y, w, h, r), 16, 'rgba(70,55,60,0.24)', (x + w / 2 - P.lamp.x) * 0.035, 7);
  cast(58, 286, 124, 254); cast(512, 102, 176, 166); cast(578, 344, 220, 10); cast(560, 436, 260, 16); cast(230, 380, 230, 160, 2); cast(1132, 428, 20, 112); cast(240, 160, 70, 52, 2); cast(330, 150, 70, 52, 2);
  const ao = (x, w, d = 14) => raSoft(() => ctx.ellipse(x + w / 2, 542, w / 2, d / 2, 0, 0, 7), 10, 'rgba(40,30,25,0.35)');
  ao(226, 238, 16); ao(566, 20); ao(794, 20); ao(866, 290, 16); ao(1168, 90, 12);

  // ---- 房門 ----
  raBox(58, 286, 124, 254, '#8C6E50', 2);
  ctx.fillStyle = raHG(70, 170, R.doorReady ? '#BC8C5C' : '#A9805A', R.doorReady ? '#A87C50' : '#966E4A'); ctx.fillRect(70, 296, 100, 244); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(70, 296, 100, 244);
  raGrain(70, 296, 100, 244, 7, 'rgba(110,78,48,0.18)', 9);
  raPanel(84, 314, 72, 92); raPanel(84, 422, 72, 102);
  ctx.beginPath(); ctx.arc(156, 432, 6, 0, 7); ctx.fillStyle = '#D9B46A'; ctx.fill(); raInk(1.2); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(154, 430, 2, 0, 7); ctx.fill();
  // 門後掛著一件雨衣
  ctx.fillStyle = '#7A6656'; ctx.beginPath(); ctx.arc(120, 318, 3, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(112, 322); ctx.lineTo(128, 322); ctx.lineTo(140, 400); ctx.lineTo(100, 400); ctx.closePath(); ctx.fillStyle = raHG(100, 140, '#F2C230', '#D9A82A'); ctx.fill(); raInk(1.3);

  // ---- 牆上的舊東西：兩張獎狀（阿澄和姊姊的），和一塊撕掉海報後比較亮的壁紙 ----
  [[240, 160, '#E8564A'], [330, 150, '#5B7FB8']].forEach(([x, y, c], i) => {
    raBox(x, y, 70, 52, '#B38655', 2, 1.4); raBox(x + 5, y + 5, 60, 42, '#FFFBF0', 1, 1);
    ctx.fillStyle = c; ctx.fillRect(x + 12, y + 10, 46, 5); ctx.fillStyle = 'rgba(74,60,52,0.3)'; for (let l = 0; l < 3; l++) ctx.fillRect(x + 12, y + 21 + l * 6, 46 - l * 8, 2);
    ctx.beginPath(); ctx.arc(x + 54, y + 38, 5, 0, 7); ctx.fillStyle = '#E8564A'; ctx.fill();
  });
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(900, 180, 120, 160); // 撕掉的海報
  ctx.fillStyle = 'rgba(160,140,110,0.35)'; [[900, 180], [1016, 180], [900, 336], [1016, 336]].forEach(([x, y]) => ctx.fillRect(x, y, 4, 4)); // 膠帶殘痕
  ctx.save(); ctx.translate(904, 184); ctx.rotate(0.6); raBox(0, 0, 18, 10, '#F6E7C0', 1, 1); ctx.restore(); // 留下的一角

  // ---- 窗戶（窗外：黃昏後的住宅區）＋窗簾桿 ----
  const wx = P.win.x, wy = P.win.y;
  ctx.fillStyle = raVG(wy, wy + 150, '#2B2E5E', '#7A5A78'); ctx.fillRect(wx + 10, wy + 10, 140, 130);
  ctx.fillStyle = 'rgba(255,190,140,0.35)'; ctx.fillRect(wx + 10, wy + 110, 140, 30);
  for (let i = 0; i < 5; i++) { const bx = wx + 10 + i * 28, bh = 26 + raHash(i + 41) * 40; ctx.fillStyle = i % 2 ? '#2A2C52' : '#25274A'; ctx.fillRect(bx, wy + 140 - bh, 27, bh); if (raHash(i + 3) > 0.35) { ctx.fillStyle = '#F2C778'; ctx.fillRect(bx + 8, wy + 150 - bh, 6, 7); } }
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(wx + 40, wy + 30, 2, 2); ctx.fillRect(wx + 112, wy + 22, 2, 2);
  ctx.fillStyle = '#F4F1EA'; ctx.fillRect(wx, wy, 160, 10); ctx.fillRect(wx, wy + 140, 160, 10); ctx.fillRect(wx, wy, 10, 150); ctx.fillRect(wx + 150, wy, 10, 150); ctx.fillRect(wx + 76, wy + 10, 8, 130);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(wx, wy, 160, 150); ctx.strokeRect(wx + 10, wy + 10, 140, 130);
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.moveTo(wx + 20, wy + 130); ctx.lineTo(wx + 56, wy + 20); ctx.lineTo(wx + 70, wy + 20); ctx.lineTo(wx + 34, wy + 130); ctx.fill();
  raBox(wx - 8, wy + 148, 176, 12, '#E9DCC4', 2, 1.4);
  ctx.strokeStyle = '#6E5238'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(wx - 22, wy - 12); ctx.lineTo(wx + 182, wy - 12); ctx.stroke();

  // ---- 紙箱堆（左邊）：最上面一箱開著 ----
  const box = (x, y, w, h, c = '#C99B6B', seed = 1) => {
    ctx.fillStyle = raHG(x, x + w, c, '#B98A5A'); ctx.fillRect(x, y, w, h); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = 'rgba(232,222,192,0.8)'; ctx.fillRect(x + w / 2 - 8, y, 16, h); ctx.strokeStyle = 'rgba(74,60,52,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(x + w / 2 - 8, y, 16, h);
    ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(x, y, w, 4);
    ctx.strokeStyle = 'rgba(120,85,45,0.25)'; ctx.beginPath(); ctx.moveTo(x + 6 + raHash(seed) * 20, y + h - 8); ctx.lineTo(x + 30 + raHash(seed) * 20, y + h - 14); ctx.stroke();
  };
  box(230, 450, 130, 90, '#C99B6B', 1); box(360, 460, 100, 80, '#D2A877', 2); box(250, 380, 110, 70, '#D2A877', 3); box(362, 400, 92, 60, '#C99B6B', 4);
  if (!R.flyerFound) {
    const flap = pts => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, p[0], p[1])); ctx.closePath(); ctx.fillStyle = '#DDB683'; ctx.fill(); raInk(1.3); };
    ctx.fillStyle = '#6E5236'; ctx.fillRect(254, 378, 102, 6);
    flap([[250, 380], [230, 352], [290, 362], [300, 380]]); flap([[360, 380], [384, 350], [330, 360], [312, 380]]);
    raBox(268, 366, 40, 16, '#B9746A', 6, 1.1); raBox(310, 362, 30, 18, '#7FA3CF', 1, 1.1);
  }
  ctx.fillStyle = '#5A4A3A'; ctx.font = `bold 14px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('冬衣', 295, 495); ctx.fillText('雜物', 410, 500);
  ctx.font = `bold 11px ${FONT}`; ctx.fillText('過年用', 305, 418);
  // 紙箱旁：一台收起來的電風扇
  ctx.strokeStyle = '#9AA6AE'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(492, 536); ctx.lineTo(492, 470); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(492, 540, 18, 4, 0, 0, 7); ctx.fillStyle = '#B9C4CC'; ctx.fill(); raInk(1.1);
  ctx.beginPath(); ctx.arc(492, 450, 24, 0, 7); ctx.fillStyle = 'rgba(220,230,236,0.9)'; ctx.fill(); raInk(1.4);
  ctx.strokeStyle = 'rgba(110,120,130,0.5)'; ctx.lineWidth = 1; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(492, 450); ctx.lineTo(492 + Math.cos(a) * 22, 450 + Math.sin(a) * 22); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(492, 450, 5, 0, 7); ctx.fillStyle = '#7FA6C9'; ctx.fill(); raInk(1);
  ctx.fillStyle = 'rgba(240,240,236,0.5)'; ctx.beginPath(); ctx.arc(492, 450, 26, 0, 7); ctx.fill(); // 罩著的塑膠袋

  // ---- 書架（零錢罐、資料夾＝封印點、阿嬤和姊姊的合照）----
  raBox(578, 344, 220, 10, '#A87D52', 1, 1.4); ctx.fillStyle = 'rgba(255,235,205,0.4)'; ctx.fillRect(580, 345, 216, 2);
  [590, 780].forEach(x => { ctx.beginPath(); ctx.moveTo(x, 354); ctx.lineTo(x + 8, 354); ctx.lineTo(x, 368); ctx.closePath(); ctx.fillStyle = '#8A6646'; ctx.fill(); raInk(1.1); });
  ctx.beginPath(); ctx.roundRect(594, 306, 36, 38, 6); ctx.fillStyle = 'rgba(205,228,242,0.8)'; ctx.fill(); raInk(1.4);
  raBox(596, 300, 32, 8, '#D9B46A', 2, 1.2);
  if (!R.moneyGot.s4_jar) for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(604 + (i % 3) * 8, 336 - Math.floor(i / 3) * 6, 5, 3, 0, 0, 7); ctx.fillStyle = '#E8B04A'; ctx.fill(); raInk(0.8); }
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(598, 310, 4, 28);
  raBox(656, 300, 44, 44, '#E8786E', 2, 1.4); ctx.fillStyle = '#FFFBF2'; ctx.fillRect(662, 306, 32, 10);
  if (R.sealOpen) { ctx.fillStyle = '#FFE27A'; ctx.fillRect(688, 330, 10, 10); }
  raBox(726, 296, 52, 48, '#FFFFFF', 2, 1.4); ctx.fillStyle = '#BCD9EE'; ctx.fillRect(730, 300, 44, 34);
  ctx.fillStyle = '#9FCB9A'; ctx.fillRect(730, 324, 44, 10);
  [[744, 322, '#C7C0B8'], [760, 320, '#3A2A24']].forEach(([x, y, hair]) => { ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fillStyle = PAL.skin; ctx.fill(); ctx.beginPath(); ctx.arc(x, y - 3, 6, Math.PI, 0); ctx.fillStyle = hair; ctx.fill(); });

  // ---- 書桌：課表、平板（同學群組）----
  raBox(570, 452, 12, 88, '#7A5A3C', 0, 1.2); raBox(798, 452, 12, 88, '#7A5A3C', 0, 1.2);
  ctx.fillStyle = raVG(436, 452, '#A88058', '#866244'); ctx.fillRect(560, 436, 260, 16); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(560, 436, 260, 16);
  ctx.fillStyle = 'rgba(255,235,205,0.45)'; ctx.fillRect(562, 437, 256, 2);
  ctx.save(); ctx.translate(650, 428); ctx.rotate(-0.03);
  raBox(-46, -12, 92, 22, '#FFFFFF', 1, 1.3); ctx.strokeStyle = '#5B7FB8'; ctx.lineWidth = 1.5; ctx.strokeRect(-44, -10, 88, 18);
  for (let c = 0; c < 7; c++) for (let r = 0; r < 2; r++) { ctx.fillStyle = R.planDone && ((c === 4) || (c >= 5 && r === 0)) ? '#F2C230' : (c + r) % 3 ? '#E3ECFA' : '#FCE9C9'; ctx.fillRect(-42 + c * 12.5, -8 + r * 9, 10, 7); }
  ctx.restore();
  if (!R.clues.group) { raBox(730, 410, 56, 26, '#3A3F4E', 4, 1.3); ctx.fillStyle = '#BFD4FF'; ctx.fillRect(734, 413, 48, 19); ctx.beginPath(); ctx.arc(784, 410, 4, 0, 7); ctx.fillStyle = '#E8564A'; ctx.fill(); raInk(1); }
  // 書桌下：一台縫紉機的箱子（媽媽放的）
  raBox(604, 496, 120, 44, '#8E9CA8', 4, 1.4); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(608, 500, 112, 4); raBox(650, 488, 28, 8, '#6E7A84', 3, 1);

  // ---- 床（堆著媽媽收下來的衣服）＋姊姊傳訊息的手機 ----
  raBox(1132, 428, 20, 112, '#8C6A4A', [8, 8, 0, 0], 1.6); raGrain(1132, 428, 20, 112, 141, 'rgba(90,60,35,0.2)', 3);
  raBox(868, 480, 270, 24, '#8C6A4A', 3, 1.5); raGrain(868, 480, 270, 24, 143, 'rgba(90,60,35,0.2)', 2);
  raBox(878, 504, 12, 36, '#7A5A3C', 0, 1.1); raBox(1120, 504, 12, 36, '#7A5A3C', 0, 1.1);
  raBox(880, 458, 254, 26, '#F2F4F8', 6, 1.4);
  ctx.beginPath(); ctx.moveTo(880, 454); ctx.quadraticCurveTo(956, 446, 1032, 452); ctx.lineTo(1030, 486); ctx.quadraticCurveTo(954, 492, 880, 486); ctx.closePath(); ctx.fillStyle = raVG(446, 490, '#D3C4E8', '#B9A6D6'); ctx.fill(); raInk(1.5);
  raBox(1070, 442, 60, 22, '#FFFFFF', 9, 1.3);
  [['#9FCB9A', 900, 428], ['#E8786E', 890, 440], ['#7FA3CF', 930, 436], ['#F3E6CF', 970, 442]].forEach(([c, x, y]) => { raBox(x, y, 54, 16, c, 5, 1.3); ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 6, y + 8); ctx.lineTo(x + 48, y + 8); ctx.stroke(); });
  ctx.save(); ctx.translate(1052, 450); ctx.rotate(0.1);
  raBox(-18, -9, 36, 18, '#2C3A6B', 4, 1.3); ctx.fillStyle = R.voiceDone ? '#4A5E8C' : '#9FE1CB'; ctx.fillRect(-14, -6, 28, 12);
  if (!R.voiceDone) { ctx.beginPath(); ctx.arc(16, -8, 4, 0, 7); ctx.fillStyle = '#E8564A'; ctx.fill(); raInk(1); }
  ctx.restore();
  ctx.fillStyle = raVG(504, 540, 'rgba(25,20,30,0.45)', 'rgba(25,20,30,0.15)'); ctx.fillRect(890, 504, 230, 36);

  // ---- 曬衣架（媽媽的衣服）----
  ctx.save(); ctx.beginPath(); ctx.rect(40, 70, 1200, 600); ctx.clip();
  ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(1180, 540); ctx.lineTo(1180, 190); ctx.moveTo(1250, 540); ctx.lineTo(1250, 190); ctx.moveTo(1170, 196); ctx.lineTo(1262, 196); ctx.stroke();
  ctx.strokeStyle = '#B9C4CC'; ctx.lineWidth = 4; ctx.stroke();
  [['#C7756B', 1186, 60], ['#F3E6CF', 1214, 80], ['#7FA3CF', 1236, 56]].forEach(([c, x, h]) => {
    ctx.strokeStyle = '#6E7480'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, 196); ctx.lineTo(x, 206); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 12, 206); ctx.lineTo(x + 12, 206); ctx.lineTo(x + 15, 206 + h); ctx.lineTo(x - 15, 206 + h); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); raInk(1.3);
  });
  ctx.restore();

  // ---- 吊燈 ----
  ctx.strokeStyle = '#5B4636'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(P.lamp.x, 70); ctx.lineTo(P.lamp.x, 146); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(P.lamp.x - 36, 178); ctx.lineTo(P.lamp.x + 36, 178); ctx.lineTo(P.lamp.x + 20, 146); ctx.lineTo(P.lamp.x - 20, 146); ctx.closePath();
  ctx.fillStyle = raVG(146, 178, '#F0D49A', '#D9AE68'); ctx.fill(); raInk(1.4);

  raNightLight(P.lamp, P.win);
  raFrame();
}

/** 劇情 4 會動的那一層：窗簾、各種提示光、硬幣、灰塵、媽媽 */
function raStory4Live(R, t) {
  const P = ROOM_PLUS.story4, rm = RM(), wy = P.win.y;
  // 窗簾（橘黃色），下擺輕輕擺
  const curtain = (x0, w, side, ph) => {
    const sw = rm ? 0 : Math.sin(t * 0.8 + ph) * 4;
    ctx.beginPath(); ctx.moveTo(x0, wy - 12); ctx.lineTo(x0 + w, wy - 12);
    ctx.quadraticCurveTo(x0 + w + side * 2 + sw * 0.5, wy + 90, x0 + w + sw, wy + 168);
    ctx.lineTo(x0 + sw, wy + 168); ctx.quadraticCurveTo(x0 - side * 2 + sw * 0.5, wy + 90, x0, wy - 12); ctx.closePath();
    ctx.fillStyle = raHG(x0, x0 + w, '#EEBB5A', '#D9A040'); ctx.fill(); raInk(1.4);
    ctx.strokeStyle = 'rgba(140,90,30,0.3)'; ctx.lineWidth = 1.2; for (let i = 1; i < 4; i++) { const fx = x0 + w * i / 4; ctx.beginPath(); ctx.moveTo(fx, wy - 8); ctx.quadraticCurveTo(fx + sw * 0.4, wy + 90, fx + sw * (0.6 + i * 0.1), wy + 164); ctx.stroke(); }
  };
  curtain(504, 36, -1, 0); curtain(660, 36, 1, 1.2);
  if (!R.flyerFound) glow(305, 372, 40, 0.15 + 0.1 * Math.sin(t * 3));
  if (R.hasMirror && !R.sealOpen) {
    const p = 0.5 + 0.5 * Math.sin(t * 2.4);
    glow(678, 322, 95, 0.5 + 0.3 * p, '120,150,255');
    ctx.strokeStyle = `rgba(110,140,255,${0.55 + 0.35 * p})`; ctx.lineWidth = 3; ctx.setLineDash([6, 4]); ctx.strokeRect(648, 292, 62, 58); ctx.setLineDash([]);
  }
  sealGlow(R, t, 650, 294, 58, 54);
  if (!R.voiceDone) glow(1052, 450, 30, 0.15 + 0.1 * Math.sin(t * 4));
  if (!R.moneyGot.s4_bed) floorCoin(948, 590, t);
  glow(P.lamp.x, 180, 90, 0.16 + (rm ? 0 : 0.03 * Math.sin(t * 1.7)));
  if (!rm) for (let i = 0; i < tune.dust_count; i++) {
    const sp = 0.05 + raHash(i + 170) * 0.06, x = P.lamp.x - 170 + raHash(i * 3 + 170) * 340 + Math.sin(t * 0.4 + i) * 18, y = 200 + ((raHash(i * 5 + 170) * 300 + t * sp * 60) % 300);
    const a = 0.25 * Math.sin(Math.PI * ((y - 200) / 300));
    ctx.fillStyle = `rgba(255,236,200,${a})`; ctx.beginPath(); ctx.arc(x, y, 1.2 + raHash(i * 7 + 170), 0, 7); ctx.fill();
  }
  if (R.locked) drawDoorLock(R, t, 120, 380);
  // 開場：媽媽站在房門口
  if (R.dadAlpha > 0) {
    const o = { sat: 1, tintA: 0.05, outline: tune.plus_char_outline, light: plusLight(P) };
    drawStyled(222, 604, 110, 180, () => drawMom(222, 604, 1, 1, R.dadFace, false, R.dadAlpha), '255,200,150', o);
  }
}
ROOM_PLUS.story4.fg = function (R, t, hx) {
  ctx.save(); ctx.beginPath(); ctx.rect(40, 70, 1200, 600); ctx.clip();
  // 左邊：一疊用繩子綁好的舊報紙
  ctx.globalAlpha = raFgAlpha(hx, 300, 390);
  for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(344, 682 - i * 12); ctx.rotate((i % 2 ? 1 : -1) * 0.03); raBox(-44, -12, 88, 13, i % 2 ? '#E9E2D0' : '#DDD5C0', 1, 1.8); ctx.fillStyle = 'rgba(74,60,52,0.25)'; ctx.fillRect(-36, -8, 60, 2); ctx.restore(); }
  ctx.strokeStyle = '#B5864F'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(330, 690); ctx.lineTo(330, 636); ctx.moveTo(360, 690); ctx.lineTo(360, 636); ctx.moveTo(300, 660); ctx.lineTo(388, 660); ctx.stroke();
  // 床前：媽媽放的一籃待摺衣服（避開背包欄與貓按鈕）
  ctx.globalAlpha = raFgAlpha(hx, 880, 990);
  [['#E8786E', 900, 632], ['#F3E6CF', 930, 626], ['#7FA3CF', 956, 634]].forEach(([c, x, y]) => { ctx.beginPath(); ctx.ellipse(x, y, 24, 12, 0, 0, 7); ctx.fillStyle = c; ctx.fill(); raInk(1.6); });
  ctx.beginPath(); ctx.moveTo(880, 640); ctx.lineTo(984, 640); ctx.lineTo(974, 692); ctx.lineTo(890, 692); ctx.closePath(); ctx.fillStyle = raVG(640, 692, '#7FB0C9', '#5E92AE'); ctx.fill(); raInk(1.8);
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) ctx.fillRect(892 + c * 14 + r * 3, 652 + r * 16, 8, 8);
  ctx.globalAlpha = 1; ctx.restore();
};
ROOM_PLUS.story4.draw = function (R, t) {
  const key = ['s4', R.flyerFound, R.moneyGot.s4_jar, R.sealOpen, R.planDone, R.clues.group, R.voiceDone, R.doorReady].join('|');
  raCached(key, () => raStory4Base(R));
  raStory4Live(R, t);
};
