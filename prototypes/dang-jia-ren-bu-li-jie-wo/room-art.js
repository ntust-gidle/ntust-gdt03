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
