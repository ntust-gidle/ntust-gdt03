// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「探索 → 變強 → 對質」一整圈玩起來是不是真的在「玩」，而不是在看故事？
// Date: 2026-12-07
// 畫面：等角 2.5D 小城（大廳）、側面剖面娃娃屋（房間）、對質的鏡頭與心門、所有角色。
// 全部用 canvas 畫，不用 emoji、不用單純圓點代替角色。讀 index.html 的 ctx、W、H。

const PAL = {
  night: '#1B2547', night2: '#151D3A', bld: '#34457A', bldL: '#2C3A6B', bldR: '#3B4D86', roof: '#4C5E98',
  winDark: '#44558A', lamp: '#FFD27A', lampSoft: 'rgba(255,210,122,', cream: '#F3E6CF', creamD: '#E9D6B4',
  wood: '#C99B6B', woodD: '#8C6A4A', woodDD: '#6E5238', milk: '#FFFBF2', paper: '#F7EFD9', ink: '#3B2B25',
  skin: '#F2C9A5', skinD: '#D9A982', hair: '#2E2420', shirt: '#FFFFFF', navy: '#2F4677', dadSweater: '#6F6A5E',
  cat: '#E8A35C', catD: '#C77F3A', stone: '#3A4775', stone2: '#334069', street: '#2A3560',
};

// ---------------------------------------------------------------------------------------------
// 小工具
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function poly(pts, fill, stroke, lw = 1) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
/** 每種顏色一張預先畫好的光暈圖（中心不透明、邊緣透明），glow 縮放貼上，不用每格重建漸層 */
const GLOW_SPRITES = {};
function glowSprite(col) {
  let c = GLOW_SPRITES[col];
  if (!c) {
    c = GLOW_SPRITES[col] = document.createElement('canvas'); c.width = c.height = 128;
    const g2 = c.getContext('2d'), g = g2.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(1, `rgba(${col},0)`);
    g2.fillStyle = g; g2.fillRect(0, 0, 128, 128);
  }
  return c;
}
/** 圓形光暈：中心 (x,y)、半徑 r、中心透明度 a、顏色 col（'r,g,b'） */
function glow(x, y, r, a, col = '255,210,122') {
  if (!(a > 0) || !(r > 0)) return;
  const old = ctx.globalAlpha; ctx.globalAlpha = old * Math.min(1, a);
  ctx.drawImage(glowSprite(col), x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = old;
}
/** 拉長的光帶：從 (ax,ay) 到 (bx,by)，兩端與寬度各延伸半徑 r，中心透明度 a */
function glowBand(ax, ay, bx, by, r, a, col = '255,210,122') {
  if (!(a > 0) || !(r > 0)) return;
  const len = Math.hypot(bx - ax, by - ay) + r * 2;
  ctx.save(); ctx.translate((ax + bx) / 2, (ay + by) / 2); ctx.rotate(Math.atan2(by - ay, bx - ax));
  ctx.globalAlpha *= Math.min(1, a);
  ctx.drawImage(glowSprite(col), -len / 2, -r, len, r * 2);
  ctx.restore();
}
/** 小愛心（貓咪運好時冒出來） */
function heart(x, y, r, fill) {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.4, x, y - r * 0.5);
  ctx.bezierCurveTo(x + r * 0.7, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r); ctx.fill();
}
function star5(x, y, r, fill, stroke) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
}

// ---------------------------------------------------------------------------------------------
// 角色：阿澄（側面／正面皆可）、爸爸（四種表情）、橘貓
/** 阿澄。x,y 是腳底中心；s 比例；dir 1 朝右 -1 朝左；walk 走路相位；face 表情 */
/** 阿澄在不同劇情的樣子：null 制服、'bandage' 右手包紗布（劇情 1）、'casual' 便服（劇情 2）、'office' 白襯衫領帶（劇情 5） */
let HERO_LOOK = null;
/**
 * 房間裡阿澄的動作（drawRoomCommon 畫之前設定，畫完清回 null）：
 * look 頭轉向（-1..1，正值＝朝面向的那邊）、blink 眨眼（0/1）、arm 手臂擺動倍數、lag 頭髮衣角往後拖的距離（px）
 */
let HERO_POSE = null;
function drawHero(x, y, s = 1, dir = 1, walk = 0, face = 'calm') {
  const shirt = HERO_LOOK === 'casual' ? '#E39B6B' : HERO_LOOK === 'office' ? '#F4F7FC' : PAL.shirt;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s);
  const P = HERO_POSE || {}, look = P.look || 0, lag = P.lag || 0, ak = P.actK || 0;
  const sw = Math.sin(walk) * 8, sa = sw * (P.arm != null ? P.arm : 0.6);
  // 調查動作：cr 蹲低多少、up 抬頭多少；前面那隻手（+x）伸向物件
  const cr = P.act === 'crouch' ? 16 * ak : 0, up = P.act === 'up' ? ak : 0;
  const reachTo = { reach: [40, -92], up: [26, -150], crouch: [36, -34] }[P.act];
  const fhx = reachTo ? 18 + sa + (reachTo[0] - 18 - sa) * ak : 18 + sa, fhy = reachTo ? -54 + (reachTo[1] + 54) * ak : -54;
  // 影子
  if (!NO_SHADOW) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(0, 0, 26, 6, 0, 0, Math.PI * 2); ctx.fill(); }
  // 腿（深藍長褲）
  ctx.strokeStyle = PAL.navy; ctx.lineWidth = 11; ctx.lineCap = 'round';
  if (cr) { // 蹲下：膝蓋往前彎
    ctx.beginPath(); ctx.moveTo(-5, -46 + cr); ctx.lineTo(-5 + cr * 0.7, -26 + cr * 0.4); ctx.lineTo(-5, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -46 + cr); ctx.lineTo(6 + cr * 0.8, -26 + cr * 0.4); ctx.lineTo(6, -6); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(-5, -46); ctx.lineTo(-5 + sw, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -46); ctx.lineTo(6 - sw, -6); ctx.stroke();
  }
  // 鞋
  ctx.fillStyle = '#F5F5F0';
  rr(-12 + sw, -8, 16, 8, 3); ctx.fill(); rr(-1 - sw, -8, 16, 8, 3); ctx.fill();
  ctx.save(); ctx.translate(0, cr); // 蹲下時上半身一起往下
  // 身體（白襯衫＋領帶色條）；衣角跟著 lag 往後拖（上緣固定、下緣斜過去）
  ctx.save(); ctx.translate(0, -96); ctx.transform(1, 0, lag * 0.5 / 54, 1, 0, 0); ctx.translate(0, 96);
  ctx.fillStyle = shirt; rr(-16, -96, 32, 54, 10); ctx.fill();
  ctx.strokeStyle = HERO_LOOK === 'casual' ? '#C27A4E' : '#D8DCE6'; ctx.lineWidth = 1.5; ctx.stroke();
  if (HERO_LOOK === 'casual') { ctx.strokeStyle = '#FFF1E2'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, -94); ctx.lineTo(-4, -78); ctx.moveTo(6, -94); ctx.lineTo(4, -78); ctx.stroke(); }
  else if (HERO_LOOK === 'office') { poly([[-9, -96], [0, -86], [9, -96], [6, -99], [0, -92], [-6, -99]], '#C9D3E0'); poly([[-3.5, -89], [3.5, -89], [5, -62], [0, -56], [-5, -62]], '#5A6E8C'); } // 襯衫領子與鬆開一點的領帶
  else { ctx.fillStyle = PAL.navy; ctx.fillRect(-3, -92, 6, 22); }
  ctx.restore();
  // 手臂
  ctx.strokeStyle = shirt; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(-14, -88); ctx.lineTo(-18 - sa, -54); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -88); ctx.lineTo(fhx, fhy); ctx.stroke();
  ctx.fillStyle = PAL.skin;
  ctx.beginPath(); ctx.arc(-18 - sa, -51, 5, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(fhx, fhy + 3, 5, 0, 7); ctx.fill();
  if (HERO_LOOK === 'bandage') { // 右手包著紗布
    const bx = fhx - 6, by = fhy - 6;
    ctx.fillStyle = '#FFFFFF'; rr(bx, by, 13, 14, 4); ctx.fill();
    ctx.strokeStyle = '#D5D9E2'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(bx, by + 5); ctx.lineTo(bx + 13, by + 5); ctx.moveTo(bx, by + 10); ctx.lineTo(bx + 13, by + 10); ctx.stroke();
  }
  // 頭：轉頭時臉往那邊偏，後腦那側露出耳朵
  const hs = look * 1.5;
  if (Math.abs(look) > 0.2) { ctx.fillStyle = PAL.skin; ctx.globalAlpha *= Math.min(1, (Math.abs(look) - 0.2) * 3); ctx.beginPath(); ctx.ellipse(hs - Math.sign(look) * 25, -117, 5, 7, 0, 0, 7); ctx.fill(); ctx.globalAlpha /= Math.min(1, (Math.abs(look) - 0.2) * 3); }
  ctx.fillStyle = PAL.skin; ctx.beginPath(); ctx.arc(hs, -122, 26, 0, Math.PI * 2); ctx.fill();
  // 短髮（瀏海）＋頭頂一撮翹毛、後腦一撮，跟著 lag 晃
  ctx.save(); ctx.translate(hs + look * 1.2, 0);
  ctx.fillStyle = PAL.hair; ctx.beginPath();
  ctx.moveTo(-27, -120); ctx.quadraticCurveTo(-28, -152, 0, -151); ctx.quadraticCurveTo(28, -152, 27, -122);
  ctx.quadraticCurveTo(14, -136, 2, -132); ctx.quadraticCurveTo(-10, -138, -27, -120); ctx.fill();
  if (HERO_POSE) {
    ctx.strokeStyle = PAL.hair; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-1, -149); ctx.quadraticCurveTo(2 + lag * 0.6, -160, 9 + lag * 1.4, -162 + Math.abs(lag) * 0.3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-24, -128); ctx.quadraticCurveTo(-29 + lag * 0.3, -124, -30 + lag * 0.8, -117); ctx.lineTo(-25, -121); ctx.closePath(); ctx.fillStyle = PAL.hair; ctx.fill();
  }
  ctx.restore();
  // 臉
  drawFace(look * 5 + up * 1.5, -118 - up * 4, face, '#2A1E1A', false, P.blink || 0);
  ctx.restore();
  ctx.restore();
}

/** 爸爸。face: stern 嚴肅 / defensive 防衛 / soft 軟化 / neutral；seated 坐著 */
function drawDad(x, y, s = 1, dir = -1, face = 'stern', seated = false, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(s * dir, s);
  if (!NO_SHADOW) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(0, 0, 32, 7, 0, 0, Math.PI * 2); ctx.fill(); }
  const lift = seated ? 34 : 0;
  // 腿（灰褲）
  ctx.strokeStyle = '#4D4A44'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  if (seated) {
    ctx.beginPath(); ctx.moveTo(-4, -52); ctx.lineTo(22, -52); ctx.lineTo(24, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -52); ctx.lineTo(32, -52); ctx.lineTo(34, -6); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(-6, -54); ctx.lineTo(-7, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(7, -54); ctx.lineTo(8, -6); ctx.stroke();
  }
  ctx.fillStyle = '#2B2622';
  if (seated) { rr(16, -8, 20, 8, 3); ctx.fill(); rr(26, -8, 20, 8, 3); ctx.fill(); }
  else { rr(-15, -8, 18, 8, 3); ctx.fill(); rr(0, -8, 18, 8, 3); ctx.fill(); }
  ctx.translate(0, seated ? -4 : 0);
  // 身體（毛衣）
  ctx.fillStyle = PAL.dadSweater; rr(-21, -112, 42, 64, 12); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; poly([[-7, -112], [7, -112], [0, -100]], '#FFFFFF');
  ctx.strokeStyle = '#5E594E'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-18, -66 + i * 5); ctx.lineTo(18, -66 + i * 5); ctx.stroke(); }
  // 手臂：防衛時交叉
  ctx.strokeStyle = PAL.dadSweater; ctx.lineWidth = 13;
  if (face === 'defensive') {
    ctx.beginPath(); ctx.moveTo(-18, -100); ctx.lineTo(14, -80); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18, -100); ctx.lineTo(-14, -84); ctx.stroke();
    ctx.fillStyle = PAL.skin; ctx.beginPath(); ctx.arc(16, -80, 6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(-16, -84, 6, 0, 7); ctx.fill();
  } else if (seated) {
    ctx.beginPath(); ctx.moveTo(-18, -100); ctx.lineTo(-12, -70); ctx.lineTo(16, -66); ctx.stroke();
    ctx.fillStyle = PAL.skin; ctx.beginPath(); ctx.arc(20, -66, 6, 0, 7); ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(-19, -102); ctx.lineTo(-23, -60); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(19, -102); ctx.lineTo(23, -60); ctx.stroke();
    ctx.fillStyle = PAL.skin; ctx.beginPath(); ctx.arc(-23, -56, 6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(23, -56, 6, 0, 7); ctx.fill();
  }
  // 頭
  ctx.fillStyle = PAL.skin; ctx.beginPath(); ctx.arc(0, -140, 28, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PAL.skinD; ctx.beginPath(); ctx.arc(-27, -138, 6, 0, 7); ctx.fill();
  // 灰黑頭髮（髮線後退）
  ctx.fillStyle = '#4A4744'; ctx.beginPath();
  ctx.moveTo(-28, -142); ctx.quadraticCurveTo(-30, -172, 0, -170); ctx.quadraticCurveTo(30, -172, 28, -142);
  ctx.quadraticCurveTo(22, -160, 4, -158); ctx.quadraticCurveTo(-18, -162, -28, -142); ctx.fill();
  ctx.fillStyle = '#8D8A85'; ctx.fillRect(-29, -150, 4, 10);
  // 眼鏡
  ctx.strokeStyle = '#2A2A2A'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.roundRect(-20, -146, 15, 11, 3); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(5, -146, 15, 11, 3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-5, -141); ctx.lineTo(5, -141); ctx.stroke();
  drawFace(0, -136, face, '#2A1E1A', true);
  ctx.restore();
}

/** 表情：只靠眉毛與嘴巴。dad=true 時眼睛在眼鏡裡 */
function drawFace(x, y, face, col, dad = false, blink = 0) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  const ey = dad ? -5 : -4;
  if (blink > 0.5) { ctx.beginPath(); ctx.moveTo(-15, ey); ctx.lineTo(-9, ey); ctx.moveTo(9, ey); ctx.lineTo(15, ey); ctx.stroke(); } // 閉眼
  else { ctx.beginPath(); ctx.arc(-12, ey, 2.6, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(12, ey, 2.6, 0, 7); ctx.fill(); }
  const by = dad ? -18 : -14;
  const brow = { stern: [5, -3], defensive: [7, -5], soft: [-4, 2], calm: [0, 0], sad: [-5, 3], neutral: [1, -1], down: [-3, 2] }[face] || [0, 0];
  ctx.beginPath(); ctx.moveTo(-19, by - brow[1] * 0 + (brow[0] < 0 ? 2 : -1)); ctx.lineTo(-6, by + brow[0] * 0.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(19, by + (brow[0] < 0 ? 2 : -1)); ctx.lineTo(6, by + brow[0] * 0.6); ctx.stroke();
  ctx.beginPath();
  if (face === 'soft' || face === 'calm') ctx.arc(0, 6, 7, 0.15 * Math.PI, 0.85 * Math.PI);
  else if (face === 'defensive') { ctx.moveTo(-8, 12); ctx.quadraticCurveTo(0, 6, 8, 12); }
  else if (face === 'sad' || face === 'down') { ctx.moveTo(-6, 13); ctx.quadraticCurveTo(0, 9, 6, 13); }
  else { ctx.moveTo(-7, 10); ctx.lineTo(7, 10); }
  ctx.stroke();
  if (face === 'soft') { ctx.fillStyle = 'rgba(232,120,110,0.25)'; ctx.beginPath(); ctx.arc(-17, 4, 5, 0, 7); ctx.arc(17, 4, 5, 0, 7); ctx.fill(); }
  ctx.restore();
}

/** 橘貓。sit 坐姿；t 用來搖尾巴 */
/** 房間裡貓正在做的小動作（drawRoomCommon 設定）：{ act: 'groom' 理毛 | 'yawn' 打哈欠 | 'thump' 尾巴拍地 | 'rub' 蹭腳, k: 0..1 進度 } */
let CAT_POSE = null;
function drawCat(x, y, s = 1, dir = 1, t = 0, sit = true, walk = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s);
  if (!NO_SHADOW) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(0, 0, 24, 5, 0, 0, Math.PI * 2); ctx.fill(); }
  const A = CAT_POSE || {}, ak = A.k || 0, bell = Math.sin(Math.PI * ak); // bell：動作中段最大
  if (A.act === 'rub') { const r = Math.sin(ak * Math.PI * 4) * bell; ctx.translate(r * 3, 0); ctx.rotate(r * 0.05); } // 蹭腳：身體左右磨
  // 尾巴（拍地時往下甩兩三下）
  ctx.strokeStyle = PAL.cat; ctx.lineWidth = 7; ctx.lineCap = 'round';
  const th = A.act === 'thump' ? Math.abs(Math.sin(ak * Math.PI * 3)) : 0, wag = Math.sin(t * 2.2) * 8 * (1 - th) + (A.act === 'rub' ? -6 * bell : 0);
  ctx.beginPath(); ctx.moveTo(-14, -8); ctx.quadraticCurveTo(-34, -12 + wag, -30 - 10 * th, -36 + wag + 32 * th); ctx.stroke();
  if (sit) {
    ctx.fillStyle = PAL.cat; ctx.beginPath(); ctx.ellipse(-2, -18, 17, 19, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFF3E2'; ctx.beginPath(); ctx.ellipse(5, -14, 7, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PAL.cat; rr(-4, -6, 7, 6, 3); ctx.fill(); rr(6, -6, 7, 6, 3); ctx.fill();
  } else {
    const k = Math.sin(walk) * 4;
    ctx.fillStyle = PAL.cat; ctx.beginPath(); ctx.ellipse(0, -16, 22, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PAL.catD; ctx.lineWidth = 5;
    [[-13, k], [-6, -k], [9, -k], [15, k]].forEach(([lx, o]) => { ctx.beginPath(); ctx.moveTo(lx, -10); ctx.lineTo(lx + o, -1); ctx.stroke(); });
  }
  // 頭（打哈欠往後仰、理毛低頭舔、蹭腳抬頭）
  const hx = sit ? 4 : 20, hy = sit ? -42 : -26;
  const tilt = A.act === 'yawn' ? -0.22 * bell : A.act === 'groom' ? (0.18 + Math.sin(ak * Math.PI * 10) * 0.06) * bell : A.act === 'rub' ? -0.3 * bell : 0;
  if (A.act === 'groom') { const up = Math.min(1, bell * 1.6); ctx.fillStyle = PAL.cat; ctx.beginPath(); ctx.ellipse(hx + 4, hy + 22 - up * 12, 4.5, 6, -0.3, 0, 7); ctx.fill(); } // 舉起前腳
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(tilt); ctx.translate(-hx, -hy);
  ctx.fillStyle = PAL.cat; ctx.beginPath(); ctx.arc(hx, hy, 13, 0, Math.PI * 2); ctx.fill();
  poly([[hx - 12, hy - 4], [hx - 9, hy - 19], [hx - 2, hy - 10]], PAL.cat);
  poly([[hx + 12, hy - 4], [hx + 9, hy - 19], [hx + 2, hy - 10]], PAL.cat);
  poly([[hx - 9, hy - 7], [hx - 8, hy - 15], [hx - 4, hy - 10]], '#F2B8A0');
  poly([[hx + 9, hy - 7], [hx + 8, hy - 15], [hx + 4, hy - 10]], '#F2B8A0');
  ctx.strokeStyle = PAL.catD; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(hx - 3, hy - 12); ctx.lineTo(hx - 3, hy - 7); ctx.moveTo(hx + 3, hy - 12); ctx.lineTo(hx + 3, hy - 7); ctx.stroke();
  // 眼睛（瞇眼）、鼻子、鬍鬚
  ctx.strokeStyle = '#3A2A1E'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(hx - 5, hy, 2.5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  ctx.beginPath(); ctx.arc(hx + 5, hy, 2.5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  poly([[hx - 2, hy + 4], [hx + 2, hy + 4], [hx, hy + 6]], '#C0605A');
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(hx + 6, hy + 5); ctx.lineTo(hx + 16, hy + 3); ctx.moveTo(hx + 6, hy + 7); ctx.lineTo(hx + 16, hy + 8);
  ctx.moveTo(hx - 6, hy + 5); ctx.lineTo(hx - 16, hy + 3); ctx.moveTo(hx - 6, hy + 7); ctx.lineTo(hx - 16, hy + 8); ctx.stroke();
  if (A.act === 'yawn' && bell > 0.15) { ctx.fillStyle = '#7A3434'; ctx.beginPath(); ctx.ellipse(hx, hy + 8, 3.4, 5 * bell, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#E88A8A'; ctx.beginPath(); ctx.ellipse(hx, hy + 10 + 1.5 * bell, 2.2, 1.6 * bell, 0, 0, 7); ctx.fill(); }
  if (A.act === 'groom' && Math.sin(ak * Math.PI * 10) > 0) { ctx.fillStyle = '#E88A8A'; ctx.beginPath(); ctx.ellipse(hx + 2, hy + 8, 2, 2.6, 0, 0, 7); ctx.fill(); }
  if (CAT_ACC) drawCatAcc(CAT_ACC, hx, hy, sit);
  ctx.restore();
  if (A.act === 'rub') { ctx.save(); ctx.globalAlpha *= bell; ctx.scale(dir, 1); ctx.fillStyle = '#E8786E'; ctx.font = `14px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('♥', hx * dir, hy - 20 - ak * 12); ctx.restore(); }
  ctx.restore();
}
/** 陪伴貓目前戴的配件（寵物美容館換的）；null 表示不戴。所有畫貓的地方都會帶上 */
let CAT_ACC = null;
/** 在貓的區域座標裡畫配件：hx,hy 是頭的中心 */
function drawCatAcc(id, hx, hy, sit) {
  const nx = sit ? hx - 2 : hx - 7, ny = sit ? hy + 12 : hy + 9;
  if (id === 'bow') {
    poly([[nx, ny], [nx - 9, ny - 6], [nx - 9, ny + 6]], '#E24B4A', '#A32D2D', 1);
    poly([[nx, ny], [nx + 9, ny - 6], [nx + 9, ny + 6]], '#E24B4A', '#A32D2D', 1);
    ctx.fillStyle = '#A32D2D'; ctx.beginPath(); ctx.arc(nx, ny, 2.6, 0, 7); ctx.fill();
  } else if (id === 'scarf') {
    ctx.fillStyle = '#2F4677'; ctx.beginPath(); ctx.ellipse(nx, ny - 1, 12, 4.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#F0997B'; ctx.fillRect(nx - 10, ny - 2, 20, 1.6);
    ctx.fillStyle = '#2F4677'; rr(nx + 3, ny, 6, 15, 2); ctx.fill();
    ctx.fillStyle = '#F0997B'; ctx.fillRect(nx + 3, ny + 5, 6, 1.6); ctx.fillRect(nx + 3, ny + 10, 6, 1.6);
  } else if (id === 'hat') {
    ctx.fillStyle = '#F2C230'; ctx.beginPath(); ctx.ellipse(hx, hy - 11, 12, 3.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#FAD27A'; ctx.beginPath(); ctx.arc(hx, hy - 12, 8, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#E24B4A'; ctx.fillRect(hx - 8, hy - 15, 16, 2.5);
  } else if (id === 'flower') {
    const cols = ['#ED93B1', '#FAD27A', '#FFFFFF', '#F0997B', '#C9A8F0'];
    for (let i = 0; i < 5; i++) {
      const a = -2.5 + i * 0.42, x = hx + Math.cos(a) * 12.5, y = hy + Math.sin(a) * 12.5;
      ctx.fillStyle = '#4C8A4A'; ctx.beginPath(); ctx.arc(x, y + 1.5, 2.2, 0, 7); ctx.fill();
      ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 7); ctx.fill();
    }
  }
}

// ---------------------------------------------------------------------------------------------
// 等角小城
const ISO = { hw: 40, hh: 20 };
let camX = 0, camY = 0;
const TOWN_WEST = -84;  // 地面往左畫到這一格（卡丁車場在主街左下方，往左延伸到 gx -70）
const TOWN_SOUTH = 72;  // 地面往下畫到這一格（卡丁車場往下到 gy 48.5，轉彎後的河沿著它往下流）
function iso(gx, gy, z = 0) { return [(gx - gy) * ISO.hw - camX, (gx + gy) * ISO.hh - z - camY]; }
function screenToGrid(sx, sy) {
  const X = (sx + camX) / ISO.hw, Y = (sy + camY) / ISO.hh;
  return [(X + Y) / 2, (Y - X) / 2];
}

/** 一棟等角大樓：gx,gy0 為後角，w×d 佔地，h 高度（px）。b 為大樓資料 */
function drawBuilding(b, litAmt, flash) {
  const { gx, gy0, w, d, h } = b, gy1 = gy0 + d, gx1 = gx + w;
  const P = (u, z) => iso(gx + u, gy1, z), Q = (v, z) => iso(gx1, gy0 + v, z);
  // 左面（面向街道）、右面、屋頂
  poly([P(0, 0), P(w, 0), P(w, h), P(0, h)], dc(b.colL || PAL.bldL));
  poly([Q(0, 0), Q(d, 0), Q(d, h), Q(0, h)], dc(b.colR || PAL.bldR));
  poly([iso(gx, gy0, h), iso(gx1, gy0, h), iso(gx1, gy1, h), iso(gx, gy1, h)], dc(PAL.roof));
  // 屋頂矮牆與水塔
  ctx.strokeStyle = dc('#5A6CA8'); ctx.lineWidth = 2;
  poly([iso(gx, gy0, h + 6), iso(gx1, gy0, h + 6), iso(gx1, gy1, h + 6), iso(gx, gy1, h + 6)], null, dc('#5A6CA8'), 2);
  if (b.tank) {
    const [tx, ty] = iso(gx + w * 0.35, gy0 + d * 0.4, h);
    ctx.fillStyle = dc('#5F6E9E'); ctx.fillRect(tx - 10, ty - 26, 20, 22); ctx.fillStyle = dc('#6E7DB0'); ctx.beginPath(); ctx.ellipse(tx, ty - 26, 10, 4, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#4A5786'; ctx.beginPath(); ctx.moveTo(tx - 8, ty - 4); ctx.lineTo(tx - 8, ty + 4); ctx.moveTo(tx + 8, ty - 4); ctx.lineTo(tx + 8, ty + 4); ctx.stroke();
  }
  // 一般窗戶（有些亮著）
  const rows = Math.floor((h - 70) / 36);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < 3; c++) {
      if (r === b.storyRow && c === 1) continue;
      const u0 = 0.35 + c * 0.9, z0 = 70 + r * 36, lit = b.lit[(r * 3 + c) % b.lit.length];
      poly([P(u0, z0), P(u0 + 0.5, z0), P(u0 + 0.5, z0 + 22), P(u0, z0 + 22)], lit ? '#E8B860' : dc(PAL.winDark));
    }
    for (let c = 0; c < 3; c++) {
      const v0 = 0.35 + c * 0.9, z0 = 70 + r * 36, lit = b.lit[(r * 3 + c + 1) % b.lit.length];
      poly([Q(v0, z0), Q(v0 + 0.5, z0), Q(v0 + 0.5, z0 + 22), Q(v0, z0 + 22)], lit ? '#D9A856' : dc('#3D4D80'));
    }
  }
  // 故事之窗（大窗）：暗、閃爍或點亮
  const u0 = w / 2 - 0.62, u1 = w / 2 + 0.62, z0 = 70 + b.storyRow * 36 - 10, z1 = z0 + 42;
  const winPts = [P(u0, z0), P(u1, z0), P(u1, z1), P(u0, z1)];
  let col = '#3B4A7A';
  if (litAmt > 0) col = `rgb(${Math.round(59 + (255 - 59) * litAmt)},${Math.round(74 + (214 - 74) * litAmt)},${Math.round(122 + (130 - 122) * litAmt)})`;
  poly(winPts, col, dc('#22305A'), 2.5);
  if (litAmt > 0) {
    const [cx, cy] = P(w / 2, (z0 + z1) / 2);
    glow(cx, cy, 60 * litAmt, 0.45 * litAmt);
    // 窗內的結局剪影：兩個人影
    ctx.fillStyle = `rgba(140,90,40,${0.6 * litAmt})`;
    ctx.beginPath(); ctx.arc(cx - 8, cy - 2, 4, 0, 7); ctx.arc(cx + 8, cy - 3, 4.4, 0, 7); ctx.fill();
  } else if (flash > 0) {
    const [cx, cy] = P(w / 2, (z0 + z1) / 2);
    glow(cx, cy, 70, 0.5 * flash);
    poly(winPts, `rgba(255,210,122,${0.25 + 0.6 * flash})`);
    // 窗簾後的剪影：一張餐桌和兩個人
    ctx.fillStyle = `rgba(90,60,30,${0.5 * flash})`;
    ctx.beginPath(); ctx.arc(cx - 10, cy - 3, 4, 0, 7); ctx.arc(cx + 11, cy - 4, 4.5, 0, 7); ctx.fill();
    ctx.fillRect(cx - 14, cy + 5, 28, 3);
  }
  if (b.story) { // 窗框十字
    const m1 = P(w / 2, z0), m2 = P(w / 2, z1), h1 = P(u0, (z0 + z1) / 2), h2 = P(u1, (z0 + z1) / 2);
    ctx.strokeStyle = dc('#22305A'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(m1[0], m1[1]); ctx.lineTo(m2[0], m2[1]); ctx.moveTo(h1[0], h1[1]); ctx.lineTo(h2[0], h2[1]); ctx.stroke();
  }
  // 窗台花箱
  poly([P(u0 - 0.05, z0 - 4), P(u1 + 0.05, z0 - 4), P(u1 + 0.05, z0), P(u0 - 0.05, z0)], dc('#22305A'));
  // 門與門燈
  const du0 = w / 2 - 0.32, du1 = w / 2 + 0.32;
  poly([P(du0, 0), P(du1, 0), P(du1, 48), P(du0, 48)], dc('#22305A'));
  poly([P(du0 + 0.05, 0), P(du1 - 0.05, 0), P(du1 - 0.05, 44), P(du0 + 0.05, 44)], b.story ? '#7A5536' : dc('#3A3550'));
  const [lx, ly] = P(du1 + 0.12, 40); // 門燈在門邊（門牌在門上方，不擋到）
  ctx.fillStyle = PAL.lamp; ctx.beginPath(); ctx.arc(lx, ly, 3, 0, 7); ctx.fill(); glow(lx, ly, 22, 0.35);
  // 門牌（劇情編號、阿澄家）：釘在門上方的牆面，字跟著牆面斜（和商店招牌一樣，正面沿著 gx 往右下斜）
  const pu0 = w / 2 - 0.72, pu1 = w / 2 + 0.72; // 1 格寬 40 px：門牌約 58 px，放得下「劇情 5」「阿澄家」；上緣 67 不碰到一樓窗戶（70）
  poly([P(pu0, 51), P(pu1, 51), P(pu1, 67), P(pu0, 67)], '#F3E6CF', '#B5862D', 1.5); // 和商店招牌一樣不跟著晝夜變色（dc 在白天會把米色變深，字就看不清）
  const [sx, sy] = P(w / 2, 59);
  ctx.save(); ctx.translate(sx, sy); ctx.transform(1, 0.5, 0, 1, 0, 0);
  ctx.fillStyle = PAL.ink; ctx.font = `bold 12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.label, 0, 0.5); ctx.restore();
  if (b.story && litAmt > 0) drawBuildingLife(b, litAmt);
}
/** 破關後每棟樓的生活感：窗內換成那個劇情的場景剪影、曬衣繩、門口盆栽（劇情 5 加春聯）。a＝點亮程度 0–1，跟著窗光一起浮現 */
const BUILDING_LIFE = {
  story1: { scene: 'desk', clothes: ['#E8E2D6', '#7FA3CF'] },
  story2: { scene: 'boxes', clothes: ['#9FCB9A', '#F3E6CF'] },
  story3: { scene: 'table', clothes: ['#E8786E', '#F3E6CF', '#7FA3CF'] },
  story4: { scene: 'table', clothes: ['#C7756B', '#F3E6CF', '#B9A6D6', '#7FA3CF'] },
  story5: { scene: 'table', clothes: ['#E8786E', '#F2C230'], couplet: true },
};
function drawBuildingLife(b, a) {
  const L = BUILDING_LIFE[b.id]; if (!L) return;
  const { gx, gy0, w, d } = b, gy1 = gy0 + d, gx1 = gx + w;
  const P = (u, z, out = 0) => iso(gx + u, gy1 + out, z), Q = (v, z) => iso(gx1, gy0 + v, z);
  ctx.save(); ctx.globalAlpha *= a;
  // 窗內的場景剪影（畫在原本兩個人影旁邊）
  const z0 = 70 + b.storyRow * 36 - 10, [cx, cy] = P(w / 2, z0 + 21);
  ctx.fillStyle = 'rgba(110,70,35,0.55)';
  if (L.scene === 'table') { ctx.fillRect(cx - 15, cy + 4, 30, 3); ctx.fillRect(cx - 12, cy + 7, 2, 8); ctx.fillRect(cx + 10, cy + 7, 2, 8); ctx.beginPath(); ctx.ellipse(cx, cy + 3, 4, 1.6, 0, 0, 7); ctx.fill(); }
  else if (L.scene === 'desk') { ctx.fillRect(cx + 2, cy + 5, 18, 3); ctx.fillRect(cx + 17, cy + 8, 2, 7); ctx.beginPath(); ctx.moveTo(cx + 16, cy + 5); ctx.lineTo(cx + 13, cy - 4); ctx.lineTo(cx + 18, cy - 8); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(110,70,35,0.55)'; ctx.stroke(); ctx.beginPath(); ctx.arc(cx + 19, cy - 8, 3, 0, 7); ctx.fill(); }
  else if (L.scene === 'boxes') { ctx.fillRect(cx - 20, cy + 2, 12, 12); ctx.fillRect(cx - 18, cy - 7, 9, 9); ctx.fillRect(cx + 10, cy + 5, 10, 9); }
  // 右面牆的曬衣繩與衣服
  const zl = 70 + 36 + 30, v0 = 0.3, v1 = d - 0.3, A0 = Q(v0, zl), A1 = Q(v1, zl);
  ctx.strokeStyle = '#C9CFDA'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(A0[0], A0[1]); ctx.quadraticCurveTo((A0[0] + A1[0]) / 2, (A0[1] + A1[1]) / 2 + 4, A1[0], A1[1]); ctx.stroke();
  L.clothes.forEach((c, i) => {
    const v = v0 + (v1 - v0) * (i + 0.6) / (L.clothes.length + 0.2), sag = 3 * Math.sin(Math.PI * (v - v0) / (v1 - v0));
    const p = Q(v, zl), q = Q(v + 0.42, zl), dy = sag;
    poly([[p[0], p[1] + dy], [q[0], q[1] + dy], [q[0], q[1] + dy + 22], [p[0], p[1] + dy + 19]], c, 'rgba(20,28,60,0.6)', 1.2);
  });
  // 門口兩盆植物
  const du0 = w / 2 - 0.32, du1 = w / 2 + 0.32;
  [du0 - 0.28, du1 + 0.28].forEach(u => {
    const [x, y] = P(u, 0, 0.12);
    ctx.fillStyle = '#B5684E'; rr(x - 8, y - 14, 16, 14, 3); ctx.fill();
    ctx.fillStyle = '#5E9A6A'; ctx.beginPath(); ctx.arc(x, y - 22, 9, 0, 7); ctx.arc(x - 7, y - 17, 6.5, 0, 7); ctx.arc(x + 7, y - 17, 6.5, 0, 7); ctx.fill();
  });
  // 劇情 5：門邊的春聯與橫批
  if (L.couplet) {
    [[du0 - 0.16, du0 - 0.04], [du1 + 0.04, du1 + 0.16]].forEach(([u0, u1]) => poly([P(u0, 6), P(u1, 6), P(u1, 44), P(u0, 44)], '#D2493C'));
    poly([P(du0 - 0.1, 47), P(du1 + 0.1, 47), P(du1 + 0.1, 54), P(du0 - 0.1, 54)], '#D2493C');
  }
  ctx.restore();
}

/** 一盞等角路燈 */
function drawLamp(gx, gy, t) {
  const [x, y] = iso(gx, gy), on = LAMP_ON;
  ctx.strokeStyle = dc('#1A2244'); ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 86); ctx.quadraticCurveTo(x, y - 96, x + 10, y - 96); ctx.stroke();
  ctx.fillStyle = dc('#1A2244'); poly([[x + 4, y - 98], [x + 18, y - 98], [x + 14, y - 90], [x + 8, y - 90]], dc('#1A2244'));
  ctx.fillStyle = on > 0.5 ? PAL.lamp : '#B9B6A8'; ctx.beginPath(); ctx.arc(x + 11, y - 88, 3.5, 0, 7); ctx.fill();
  if (on <= 0) return;
  glow(x + 11, y - 88, 34, 0.4 * on);
  ctx.save(); ctx.globalAlpha = 0.18 * on; ctx.fillStyle = PAL.lamp;
  ctx.beginPath(); ctx.ellipse(x + 8, y, 40, 16, 0, 0, 7); ctx.fill(); ctx.restore();
}
/** 一棵等角的樹 */
function drawTree(gx, gy, t) {
  const [x, y] = iso(gx, gy), sway = Math.sin(t * 0.8 + gx) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x, y, 22, 9, 0, 0, 7); ctx.fill();
  ctx.fillStyle = dc('#3A2E3A'); ctx.fillRect(x - 4, y - 34, 8, 34);
  ctx.fillStyle = dc('#25456A'); ctx.beginPath(); ctx.arc(x + sway, y - 50, 24, 0, 7); ctx.fill();
  ctx.fillStyle = dc('#2E5580'); ctx.beginPath(); ctx.arc(x - 9 + sway, y - 58, 15, 0, 7); ctx.arc(x + 11 + sway, y - 46, 14, 0, 7); ctx.fill();
  ctx.fillStyle = dc('#3B6A96'); ctx.beginPath(); ctx.arc(x - 5 + sway, y - 64, 7, 0, 7); ctx.fill();
}
/** 長椅 */
function drawBench(gx, gy) {
  const a = iso(gx, gy, 14), b = iso(gx + 1.2, gy, 14), c = iso(gx + 1.2, gy + 0.35, 14), d = iso(gx, gy + 0.35, 14);
  poly([a, b, c, d], '#6E5238');
  poly([iso(gx, gy, 14), iso(gx + 1.2, gy, 14), iso(gx + 1.2, gy, 30), iso(gx, gy, 30)], '#7C5E42');
  ctx.strokeStyle = dc('#2A2440'); ctx.lineWidth = 3;
  [[gx + 0.1, gy + 0.3], [gx + 1.1, gy + 0.3]].forEach(([u, v]) => { const p = iso(u, v, 0), q = iso(u, v, 14); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); });
}

/** 公園一帶的格子是什麼：water 河、walk 河堤步道、path 公園小路，其他 null（草地或主街） */
function parkTile(gx, gy, PK) {
  const [r0, r1] = PK.river, tw = PK.riverTurn, tw1 = tw + (r1 - r0);
  if (gx >= tw && gy >= r0 && (gy < r1 || gx < tw1)) return 'water';            // 河：從右邊流過來，到 riverTurn 轉彎往下流
  if ((gy === r0 - 1 && gx >= tw - 1) || (gx === tw - 1 && gy >= r0 - 1)) return 'walk'; // 河堤步道：沿著河的這一岸，轉彎後跟著往下
  const bx = Math.floor(PK.branch[0] + 0.1), open = parkOpen();
  if (gy >= 6 && gy < PK.river[0] - 1 && gx >= bx && gx < bx + 2) return 'path';      // 路口往河邊的小路
  if (!open) return null;
  if (gy === 12 && gx >= 15 && gx <= 30) return 'path';                                 // 公園中間橫的步道
  if ((gx === 15 || gx === 30) && gy > 12 && gy < PK.river[0] - 1) return 'path';      // 兩側往河堤的步道
  return null;
}
/** 河：岸邊的線、水面的波光（白天亮一點）、往對岸的橋 */
function drawRiver(PK, t) {
  const [r0, r1] = PK.river, rm = RM(), tw = PK.riverTurn, tw1 = tw + (r1 - r0), ys = TOWN_SOUTH, bank = dc('#5A6694');
  // 岸邊的線：河從右邊流過來，到 riverTurn 轉彎往下（左邊是卡丁車場）
  poly([iso(tw, r0), iso(52, r0), iso(52, r0 + 0.1), iso(tw, r0 + 0.1)], bank);
  poly([iso(tw1, r1 - 0.1), iso(52, r1 - 0.1), iso(52, r1), iso(tw1, r1)], bank);
  poly([iso(tw, r0), iso(tw + 0.1, r0), iso(tw + 0.1, ys), iso(tw, ys)], bank);
  poly([iso(tw1 - 0.1, r1 - 0.1), iso(tw1, r1 - 0.1), iso(tw1, ys), iso(tw1 - 0.1, ys)], bank);
  // 波光：幾條短短的亮線順著水流慢慢漂（從下游的下面往上，轉彎後往右）
  ctx.strokeStyle = `rgba(${DAY_K > 0.5 ? '255,255,255' : '255,226,160'},${0.32 + 0.1 * DAY_K})`; ctx.lineWidth = 2; ctx.lineCap = 'round';
  const legS = ys - r1, legE = 48 - tw; // 轉彎後往下那段、往右那段的長度
  for (let i = 0; i < 34; i++) {
    const u = (i * 7.3 + (rm ? 0 : t * 0.35)) % (legS + legE), across = 0.4 + (i * 0.37) % (r1 - r0 - 0.7);
    const gx = u < legS ? tw + across : tw + u - legS, gy = u < legS ? ys - u : r0 + across;
    const [x, y] = iso(gx, gy); if (x < -40 || x > W + 40 || y < -20 || y > H + 20) continue;
    const w = 8 + (i % 3) * 5, a = 0.5 + 0.5 * Math.sin(t * 1.6 + i);
    ctx.globalAlpha = rm ? 0.7 : a; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x + w, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // 橋：木頭橋面，兩側欄杆
  const b0 = PK.bridge.gx, b1 = b0 + PK.bridge.w, y0 = r0 - 0.6, y1 = r1 + 0.6, z = 8;
  poly([iso(b0, y0, z), iso(b1, y0, z), iso(b1, y1, z), iso(b0, y1, z)], dc('#5A4636'), 'rgba(20,20,30,0.3)', 1);
  poly([iso(b0, y1, 0), iso(b1, y1, 0), iso(b1, y1, z), iso(b0, y1, z)], dc('#4A3A2E'));
  poly([iso(b0, y0, 0), iso(b0, y1, 0), iso(b0, y1, z), iso(b0, y0, z)], dc('#4A3A2E'));
  ctx.strokeStyle = 'rgba(20,20,30,0.25)'; ctx.lineWidth = 1;
  for (let k = y0 + 0.4; k < y1; k += 0.4) { const p = iso(b0, k, z), q = iso(b1, k, z); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); }
  ctx.strokeStyle = dc('#2A2440'); ctx.lineWidth = 3;
  for (const bx of [b0 + 0.08, b1 - 0.08]) {
    const p = iso(bx, y0, z + 16), q = iso(bx, y1, z + 16); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
    for (let k = y0; k <= y1 + 0.01; k += 0.9) { const a = iso(bx, k, z), c = iso(bx, k, z + 16); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.stroke(); }
  }
}
/** 路口的木牌 */
function drawSignpost(gx, gy, text) {
  const [x, y] = iso(gx, gy);
  ctx.fillStyle = dc('#3A2E3A'); ctx.fillRect(x - 3, y - 58, 6, 58);
  ctx.fillStyle = dc('#6E5238'); rr(x - 46, y - 72, 92, 26, 5); ctx.fill();
  ctx.fillStyle = '#FFF4DC'; ctx.font = `bold 15px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y - 59);
}
/** 施工圍欄：兩根柱子、黃黑斜紋的橫板、一塊小告示 */
function drawBarrier(gx0, gx1, gy, text) {
  const a = iso(gx0, gy), b = iso(gx1, gy);
  ctx.strokeStyle = dc('#3A3550'); ctx.lineWidth = 4;
  for (const p of [a, b]) { ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0], p[1] - 34); ctx.stroke(); }
  const top = [iso(gx0, gy, 32), iso(gx1, gy, 32), iso(gx1, gy, 22), iso(gx0, gy, 22)];
  poly(top, '#E8B860'); ctx.save(); ctx.beginPath(); ctx.moveTo(top[0][0], top[0][1]); top.forEach(q => ctx.lineTo(q[0], q[1])); ctx.closePath(); ctx.clip();
  ctx.strokeStyle = '#3A3550'; ctx.lineWidth = 5;
  for (let k = -60; k < (b[0] - a[0]) + 60; k += 16) { ctx.beginPath(); ctx.moveTo(a[0] + k, a[1] - 40); ctx.lineTo(a[0] + k + 14, a[1] - 10 + (b[1] - a[1]) * k / Math.max(1, b[0] - a[0])); ctx.stroke(); }
  ctx.restore();
  const m = iso((gx0 + gx1) / 2, gy, 46);
  ctx.fillStyle = '#FFF4DC'; rr(m[0] - 34, m[1] - 12, 68, 22, 4); ctx.fill(); ctx.strokeStyle = '#B5862D'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = PAL.ink; ctx.font = `bold 13px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, m[0], m[1] - 1);
}
/** 阿公的棋桌（石桌＋兩張小凳子＋棋盤） */
function drawChess(gx, gy) {
  const [x, y] = iso(gx, gy);
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, y, 26, 10, 0, 0, 7); ctx.fill();
  ctx.fillStyle = dc('#5F6E9E'); ctx.fillRect(x - 5, y - 22, 10, 22);
  ctx.fillStyle = dc('#6E7DB0'); ctx.beginPath(); ctx.ellipse(x, y - 24, 24, 10, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#E9D3A6'; poly([[x - 13, y - 24], [x, y - 30], [x + 13, y - 24], [x, y - 18]], '#E9D3A6');
  [[-6, -25, '#C8473B'], [3, -27, '#2E2A2A'], [5, -22, '#C8473B'], [-2, -21, '#2E2A2A']].forEach(([dx, dy, c]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + dx, y + dy, 2.2, 0, 7); ctx.fill(); });
  for (const sx of [-30, 30]) { ctx.fillStyle = dc('#5F6E9E'); ctx.beginPath(); ctx.ellipse(x + sx, y - 10 + (sx > 0 ? 6 : -6) * 0.3, 8, 4, 0, 0, 7); ctx.fill(); ctx.fillRect(x + sx - 3, y - 10, 6, 10); }
}
/**
 * 公園的路人（簡單的小人）。L = { skin, hair, style: bun | cap | bald, cap, glasses, top, bottom }
 * walk > 0 時擺腿；站著時輕輕呼吸
 */
function drawFolk(x, y, L, t, dir = 1, walk = 0) {
  const sw = walk ? Math.sin(walk) * 4 : 0, bob = walk ? Math.abs(Math.sin(walk)) * 2 : Math.sin(t * 2 + x * 0.1) * 0.8;
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, y, 14, 5, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = L.bottom; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4, y - 18); ctx.lineTo(x - 4 + sw, y - 3); ctx.moveTo(x + 4, y - 18); ctx.lineTo(x + 4 - sw, y - 3); ctx.stroke();
  const by = y - 44 - bob;
  ctx.fillStyle = L.top; rr(x - 11, by, 22, 28, 8); ctx.fill();
  ctx.strokeStyle = L.top; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x - 10, by + 6); ctx.lineTo(x - 13 - sw * 0.5, by + 20); ctx.moveTo(x + 10, by + 6); ctx.lineTo(x + 13 + sw * 0.5, by + 20); ctx.stroke();
  const hy = by - 10;
  ctx.fillStyle = L.skin; ctx.beginPath(); ctx.arc(x, hy, 11, 0, 7); ctx.fill();
  ctx.fillStyle = L.hair;
  if (L.style === 'bun') { ctx.beginPath(); ctx.arc(x, hy - 2, 11.5, Math.PI * 1.05, Math.PI * 1.95); ctx.fill(); ctx.beginPath(); ctx.arc(x - dir * 8, hy - 9, 5.5, 0, 7); ctx.fill(); }
  else if (L.style === 'cap') { ctx.beginPath(); ctx.arc(x, hy - 2, 11.5, Math.PI, 0); ctx.fill(); ctx.fillStyle = L.cap; ctx.beginPath(); ctx.arc(x, hy - 3, 11.5, Math.PI, 0); ctx.fill(); ctx.fillRect(x + (dir > 0 ? 2 : -16), hy - 5, 14, 4); }
  else { ctx.fillRect(x - 11, hy - 3, 4, 7); ctx.fillRect(x + 7, hy - 3, 4, 7); }
  ctx.fillStyle = '#2E2A2A'; ctx.beginPath(); ctx.arc(x + dir * 3, hy + 1, 1.6, 0, 7); ctx.arc(x + dir * 8, hy + 1, 1.6, 0, 7); ctx.fill();
  if (L.glasses) { ctx.strokeStyle = '#3A3550'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x + dir * 3, hy + 1, 3.2, 0, 7); ctx.moveTo(x + dir * 11.2, hy + 1); ctx.arc(x + dir * 8, hy + 1, 3.2, 0, 7); ctx.stroke(); }
}
/** 藏起來的小東西：走近才看得到，一閃一閃（越近越亮） */
function drawParkItem(it, t, k) {
  const [x, y] = iso(it.gx, it.gy), a = Math.max(0, Math.min(1, k * 1.6)), tw = RM() ? 1 : 0.6 + 0.4 * Math.sin(t * 5 + it.gx);
  ctx.save(); ctx.globalAlpha = a;
  glow(x, y - 6, 22, 0.45 * tw, '255,236,170');
  ctx.translate(x, y - 6);
  if (it.icon === 'boat') { poly([[-10, 0], [10, 0], [6, 5], [-6, 5]], '#F4F0E6', '#9AA0B0', 1); poly([[-1, 0], [-1, -11], [7, 0]], '#FFFFFF', '#9AA0B0', 1); }
  else if (it.icon === 'ticket') { ctx.fillStyle = '#F2D27A'; rr(-9, -5, 18, 10, 2); ctx.fill(); ctx.strokeStyle = '#B5862D'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = '#B5862D'; ctx.fillRect(-5, -1, 10, 1.5); }
  else if (it.icon === 'button') { ctx.fillStyle = '#2F4677'; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, 7); ctx.fill(); ctx.fillStyle = '#B9C6E6'; [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]].forEach(([u, v]) => { ctx.beginPath(); ctx.arc(u, v, 0.9, 0, 7); ctx.fill(); }); }
  else { ctx.strokeStyle = '#E2574C'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, 0, 8, 5, 0.3, 0, 7); ctx.moveTo(-7, 3); ctx.bezierCurveTo(-2, -6, 3, 6, 8, -3); ctx.stroke(); ctx.fillStyle = '#8C5A48'; ctx.fillRect(-2, -2, 4, 4); }
  if (!RM()) { ctx.fillStyle = '#FFF6D0'; const s = 2 + 1.5 * Math.sin(t * 6 + it.gy); ctx.beginPath(); ctx.moveTo(9, -12 - s); ctx.lineTo(10, -12); ctx.lineTo(9 + s, -11); ctx.lineTo(10, -10); ctx.lineTo(9, -10 + s); ctx.lineTo(8, -10); ctx.lineTo(9 - s, -11); ctx.lineTo(8, -12); ctx.fill(); }
  ctx.restore();
}
/** 小城裡的提示標籤（和門前提示同款） */
function bubbleTag(x, y, msg) {
  ctx.font = `bold 18px ${FONT}`; const tw = ctx.measureText(msg).width + 28;
  ctx.fillStyle = 'rgba(255,251,242,0.95)'; rr(x - tw / 2, y - 18, tw, 36, 18); ctx.fill();
  poly([[x - 7, y + 17], [x + 7, y + 17], [x, y + 26]], 'rgba(255,251,242,0.95)');
  ctx.fillStyle = PAL.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(msg, x, y);
}

/** 整個小城。T 為小城狀態 */
function drawTown(T, t) {
  // 天空：照天色階段（破了幾關）從深夜漸漸到早晨
  const S = dayState(T.day == null ? 0 : T.day), top = S.top.join(','), rm = RM();
  LAMP_ON = S.lamp; DAY_K = S.colK; DC_CACHE.k !== DAY_K && (DC_CACHE.k = DAY_K, DC_CACHE.m = {});
  const g = ctx.createLinearGradient(0, 0, 0, 380); g.addColorStop(0, `rgb(${top})`); g.addColorStop(0.62, `rgb(${S.mid})`); g.addColorStop(1, `rgb(${S.bot})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // 太陽（破曉後從左邊的遠景後面升起）
  if (S.sun[2] > 0) { const [ux, uy, ua] = S.sun; glow(ux, uy, 170, 0.45 * ua, '255,220,160'); ctx.globalAlpha = ua; ctx.fillStyle = S.day > 4.5 ? '#FFF6DA' : '#FFD58A'; ctx.beginPath(); ctx.arc(ux, uy, 32, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  // 白天的雲
  if (S.cloud > 0) for (let i = 0; i < 5; i++) { const cx = ((i * 330 + (rm ? 0 : t * 5)) % 1650) - 180, cy = 60 + (i % 3) * 46; ctx.fillStyle = `rgba(255,255,255,${0.75 * S.cloud})`; ctx.beginPath(); ctx.ellipse(cx, cy, 70, 16, 0, 0, 7); ctx.ellipse(cx + 34, cy - 12, 40, 16, 0, 0, 7); ctx.ellipse(cx - 30, cy - 6, 30, 12, 0, 0, 7); ctx.fill(); }
  // 星星與月亮（螢幕座標，不隨鏡頭）
  for (let i = 0; i < 70; i++) {
    const sx = (i * 197) % W, sy = (i * 113) % 300, tw = 0.5 + 0.5 * Math.sin(t * 1.3 + i);
    if (S.stars <= 0) break;
    ctx.fillStyle = `rgba(246,231,184,${(0.25 + 0.5 * tw) * S.stars})`; ctx.fillRect(sx, sy, 2, 2);
  }
  if (S.moon[2] > 0) { // 彎月往右下沉、慢慢淡掉
    const [mx, my, ma] = S.moon; ctx.globalAlpha = ma;
    ctx.fillStyle = '#F6E7B8'; ctx.beginPath(); ctx.arc(mx, my, 30, 0, 7); ctx.fill();
    ctx.fillStyle = `rgb(${dayState(T.day || 0, my / 380).sky})`; ctx.beginPath(); ctx.arc(mx + 14, my - 10, 27, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  }
  // 遠方剪影
  ctx.fillStyle = `rgba(${S.skyline},${S.skylineA})`;
  for (let i = 0; i < 14; i++) { const bx = i * 100 - ((camX * 0.2) % 100), bh = 60 + ((i * 37) % 70); ctx.fillRect(bx, 330 - bh, 70, bh + 200); }
  // 地面：人行道＋石板街（一路延伸到商店街）
  // 街道外側也鋪滿（人行道、再過去是草地），畫面下方才不會露出天空；只畫畫面裡看得到的格子
  const PK = CITY.park, rv = PK.river;
  for (let gy = -1; gy < TOWN_SOUTH; gy++) for (let gx = TOWN_WEST; gx < 66; gx++) {
    const a = iso(gx, gy), cxp = a[0], cyp = a[1];
    if (cxp < -ISO.hw * 2 || cxp > W + ISO.hw * 2 || cyp < -ISO.hh * 3 || cyp > H + ISO.hh) continue;
    const street = gy >= -1 && gy < 6 && gx >= -2 && gx < 56, edge = gy === 6 || gy === 7;
    if (gy < 6 && !street) continue;
    const kind = parkTile(gx, gy, PK) || (typeof kartTile === 'function' && kartTile(gx, gy)) || null; // 公園一帶，或往卡丁車場的小路
    if (kind === 'water') { // 河：深淺兩色，白天變淺藍
      poly([a, iso(gx + 1, gy), iso(gx + 1, gy + 1), iso(gx, gy + 1)], dc((gx + gy) % 2 ? '#1B2C66' : '#213574'));
      continue;
    }
    const c = street ? (gy < 0 ? dc('#46527F') : dc((gx + gy) % 2 ? PAL.stone : PAL.stone2)) : kind === 'walk' ? dc((gx + gy) % 2 ? PAL.stone : PAL.stone2) : edge || kind === 'path' ? dc('#3E5566') : dc((gx * 3 + gy) % 5 ? '#2A3F4E' : '#33495A');
    const paved = street || edge || kind === 'path' || kind === 'walk';
    poly([a, iso(gx + 1, gy), iso(gx + 1, gy + 1), iso(gx, gy + 1)], c, paved ? 'rgba(20,28,60,0.35)' : null, 1);
    if (!paved && (gx * 7 + gy * 13) % 9 === 0) { const [tx, ty] = iso(gx + 0.5, gy + 0.5); ctx.fillStyle = dc('#21323F'); ctx.beginPath(); ctx.arc(tx - 5, ty, 5, Math.PI, 0); ctx.arc(tx + 3, ty - 1, 6, Math.PI, 0); ctx.arc(tx + 10, ty, 4, Math.PI, 0); ctx.fill(); }
  }
  poly([iso(-2, 6), iso(51, 6), iso(51, 6.1), iso(-2, 6.1)], dc('#5A6694')); // 街道和外側人行道之間的路緣
  drawRiver(PK, t);
  if (typeof drawKartGround === 'function') drawKartGround(T, t); // 卡丁車場的柏油、賽道、胎痕
  // 人行道邊緣
  poly([iso(-2, 0), iso(51, 0), iso(51, 0.12), iso(-2, 0.12)], dc('#5A6694'));
  // 商店街的櫥窗光灑在人行道上
  const gk = 1 - DAY_K * tune.day_ground_glow_fade; // 白天陽光蓋過燈光：地上的櫥窗光、窗光跟著變淡
  for (const s of T.shops) { const [x, y] = iso(s.gx + 1.3, 0.6); glow(x, y, 130, (s.open ? 0.3 : 0.16) * gk); }
  // 窗光沿街擴散（招牌效果）
  for (const b of T.buildings) {
    const L = T.litAmt[b.id] || 0;
    if (L <= 0) continue;
    const spread = T.spread[b.id] == null ? 1 : T.spread[b.id];
    const [dx, dy] = iso(b.gx + b.w / 2, b.gy0 + b.d + 0.4);
    glow(dx, dy, 120 * L, 0.32 * L * gk);
    if (spread >= 1) { // 擴散完成：12 個重疊光暈合成一條沿街的光帶，同一塊地面不再重複塗
      const y0 = b.gy0 + b.d + 1.6, cxg = b.gx + b.w / 2;
      const [ax, ay] = iso(cxg - 6 * 1.6, y0 + 1.5), [bx, by] = iso(cxg + 6 * 1.6, y0 + 1.5);
      glowBand(ax, ay, bx, by, 110 * L, tune.glow_band_alpha * L * gk);
      continue;
    }
    for (let k = 1; k <= 6; k++) {
      const f = Math.min(1, Math.max(0, spread * 7 - k));
      if (f <= 0) continue;
      for (const side of [-1, 1]) {
        const [px, py] = iso(b.gx + b.w / 2 + side * k * 1.6, b.gy0 + b.d + 1.6 + k * 0.25);
        glow(px, py, 110 * f, 0.26 * f * gk);
      }
    }
  }
  // 大樓與商店
  if (typeof drawFinaleHome === 'function') drawFinaleHome(T); // 阿澄家（第 6 扇窗，全破演出時亮起）
  for (const b of T.buildings) drawBuilding(b, T.litAmt[b.id] || 0, b.story && !T.litAmt[b.id] ? 0.5 + 0.5 * Math.sin(t * 3.2) : 0);
  if (typeof drawFinaleGlow === 'function') drawFinaleGlow();
  for (const s of T.shops) s.kind === 'temple' ? drawTemple(s, t) : drawShop(s, t);
  // 故事之窗旁的三顆星
  for (const b of T.buildings) if (b.story) {
    const [sx, sy] = iso(b.gx + b.w + 0.2, b.gy0 + b.d, 70 + b.storyRow * 36 + 30);
    const st = T.stars[b.id] || [];
    for (let i = 0; i < 3; i++) star5(sx + 8 + i * 18, sy - 8, 7, st[i] ? PAL.lamp : 'rgba(255,255,255,0.08)', st[i] ? '#B5862D' : DAY_K > 0.5 ? 'rgba(74,60,52,0.55)' : 'rgba(255,255,255,0.5)');
  }
  // 還沒亮的故事之窗：門上方跳動的光標
  for (const b of T.buildings) if (b.story && !T.litAmt[b.id]) {
    const [mx, my] = iso(b.gx + b.w / 2, b.gy0 + b.d, 92 + Math.sin(t * 4) * 6);
    glow(mx, my, 26, 0.5);
    poly([[mx - 10, my - 12], [mx + 10, my - 12], [mx, my + 4]], PAL.lamp, '#B5862D', 2);
  }
  // 夜色遮罩
  ctx.fillStyle = `rgba(10,14,40,${S.mask})`; ctx.fillRect(0, 0, W, H);
  // 前景：依深度排序
  const items = [];
  T.props.forEach(p => items.push({ d: p.gx + p.gy, f: () => p.kind === 'lamp' ? drawLamp(p.gx, p.gy, t) : p.kind === 'tree' ? drawTree(p.gx, p.gy, t) : p.kind === 'chess' ? drawChess(p.gx, p.gy) : drawBench(p.gx, p.gy) }));
  T.coins.forEach((c, i) => { if (!c.got) items.push({ d: c.gx + c.gy, f: () => drawCoin(c.gx, c.gy, t, i, c) }); });
  for (const s of T.shops) if (s.kind === 'temple') items.push({ d: s.gx + 0.2 - 0.45, f: () => drawTownRack(s.gx + 0.2, -0.45, t) });
  for (const s of T.shops) if (s.id === 'flower') [[0.4, -0.3], [1.0, -0.25], [2.6, -0.3]].forEach(([a, b]) => items.push({ d: s.gx + a + b, f: () => drawBucket(s.gx + a, b) }));
  if (!T.kart) items.push({ d: T.cat.gx + T.cat.gy, f: () => { // 開卡丁車時，貓坐在後座（kart.js 畫）
    const [x, y] = iso(T.cat.gx, T.cat.gy); drawCat(x, y, 0.62, T.cat.dir, t, !T.cat.moving, T.cat.walk);
    const L = typeof todayLuck === 'function' ? todayLuck() : null; // 貓咪運好：頭上冒愛心
    if (L && L.catHappy) { const k = (t * 0.6) % 1; ctx.globalAlpha = 1 - k; heart(x + 6, y - 46 - k * 22, 7, '#F07A8C'); ctx.globalAlpha = 1; }
  } });
  if (typeof finaleItems === 'function') finaleItems(items, t);
  if (!T.kart) items.push({ d: T.p.gx + T.p.gy, f: () => { const [x, y] = iso(T.p.gx, T.p.gy); drawHero(x, y, 0.5, T.p.dir, T.p.moving ? T.p.walk : 0); } });
  // 河堤公園：路口的牌子、施工圍欄、橋頭的告示、路人、藏起來的小東西
  const open = parkOpen();
  items.push({ d: PK.sign.gx + PK.sign.gy, f: () => drawSignpost(PK.sign.gx, PK.sign.gy, PK.signText) });
  if (!open) items.push({ d: (PK.branch[0] + PK.branch[1]) / 2 + PK.gateGy, f: () => drawBarrier(PK.branch[0] - 0.1, PK.branch[1] + 0.1, PK.gateGy, PK.gateSign) });
  items.push({ d: PK.bridge.gx + PK.bridge.w / 2 + PK.area.y1 + 0.2, f: () => drawBarrier(PK.bridge.gx, PK.bridge.gx + PK.bridge.w, PK.area.y1 + 0.25, PK.bridgeSign) });
  if (open) {
    T.npcs.forEach(n => { const [gx, gy] = npcPos(n); items.push({ d: gx + gy, f: () => { const [x, y] = iso(gx, gy); drawFolk(x, y, n.look, t, n.dir, n.moving ? n.walk : 0); } }); });
    PK.items.forEach(it => { if (prog.parkItems.includes(it.id)) return; const d = Math.hypot(T.p.gx - it.gx, T.p.gy - it.gy); if (d < tune.park_item_reveal) items.push({ d: it.gx + it.gy, f: () => drawParkItem(it, t, 1 - d / tune.park_item_reveal) }); });
  }
  if (typeof kartItems === 'function') kartItems(items, t); // 卡丁車場：輪胎牆、三角錐、出租亭、車子
  items.sort((a, b) => a.d - b.d).forEach(i => i.f());
  if (typeof drawKartFx === 'function') drawKartFx(); // 甩尾的火花、煙
  drawStreetBanner(CITY.streetStart + 0.2);
  // 日光：天亮後整個小城蓋一層亮光（screen 讓夜晚的深藍變淺），日出時偏暖
  if (S.light[3] > 0) { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = `rgba(${S.light.slice(0, 3).join(',')},${S.light[3]})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  // 早晨的鳥（減少動態效果時停在原地）
  if (S.birds > 0) { ctx.strokeStyle = `rgba(60,70,100,${0.7 * S.birds})`; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) { const k = rm ? 0.3 : (t * 0.03 + i * 0.13) % 1, bx = -60 + k * (W + 120), by = 110 + i * 22 + Math.sin(t * 2 + i) * 4, fl = rm ? 4 : 4 + 3 * Math.sin(t * 9 + i * 2); ctx.beginPath(); ctx.moveTo(bx - 9, by - fl); ctx.quadraticCurveTo(bx - 4, by - 2, bx, by); ctx.quadraticCurveTo(bx + 4, by - 2, bx + 9, by - fl); ctx.stroke(); } }
  // 點擊目標
  if (T.target) {
    const [x, y] = iso(T.target[0], T.target[1]);
    ctx.strokeStyle = 'rgba(255,210,122,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y, 16 + Math.sin(t * 6) * 3, 7, 0, 0, 7); ctx.stroke();
  }
  // 路人旁的提示
  if (T.nearNpc && !T.nearDoor && !state.dialog) { const [gx, gy] = npcPos(T.nearNpc), [x, y] = iso(gx, gy, 92); bubbleTag(x, y, `${T.nearNpc.name}・${T.nearNpc.hint || PK.talkHint}`); }
  if (typeof drawKartPrompt === 'function') drawKartPrompt(T); // 出租亭前的提示
  if (typeof drawKartMap === 'function') drawKartMap(T, t); // 開車時左下角的賽道小地圖
  // 門前提示
  if (T.nearDoor) {
    const b = T.nearDoor, [x, y] = iso(b.gx + b.w / 2, b.gy0 + b.d, 120);
    const msg = b.shop ? (b.open ? `${b.name}（Enter）` : '準備中') : b.story ? (T.litAmt[b.id] ? '再進去一次（Enter）' : '進去（Enter）') : '之後開放';
    ctx.font = `bold 18px ${FONT}`; const tw = ctx.measureText(msg).width + 28;
    ctx.fillStyle = 'rgba(255,251,242,0.95)'; rr(x - tw / 2, y - 18, tw, 36, 18); ctx.fill();
    poly([[x - 7, y + 17], [x + 7, y + 17], [x, y + 26]], 'rgba(255,251,242,0.95)');
    ctx.fillStyle = PAL.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(msg, x, y);
  }
}
function mixCol(a, b, f) { return a.map((v, i) => Math.round(v + (b[i] - v) * f)).join(','); }

// ---------------------------------------------------------------------------------------------
// 小城的天色：每破一關天亮一階段（0 深夜、1 凌晨、2 天將亮、3 破曉、4 日出、5 早晨）
// 顏色都是 [r,g,b]；moon / sun 是 [x, y, 透明度]（螢幕座標）；light 是日光層 [r,g,b,強度]
const DAY_STAGES = [
  { top: [18, 26, 54],   mid: [26, 36, 74],    bot: [34, 46, 92],    stars: 1,    moon: [1120, 90, 1],   sun: [240, 420, 0],  skyline: [20, 28, 60],   skylineA: 0.8,  mask: 0.32, light: [0, 0, 0, 0],          cloud: 0,   birds: 0 },
  { top: [16, 24, 58],   mid: [30, 40, 84],    bot: [48, 56, 106],   stars: 0.7,  moon: [1135, 130, 1],  sun: [240, 420, 0],  skyline: [22, 30, 64],   skylineA: 0.8,  mask: 0.28, light: [0, 0, 0, 0],          cloud: 0,   birds: 0 },
  { top: [26, 34, 80],   mid: [58, 60, 120],   bot: [118, 92, 150],  stars: 0.4,  moon: [1150, 180, 0.9], sun: [240, 400, 0], skyline: [34, 36, 78],   skylineA: 0.82, mask: 0.2,  light: [120, 110, 170, 0.06], cloud: 0,   birds: 0 },
  { top: [56, 74, 136],  mid: [150, 120, 170], bot: [242, 168, 150], stars: 0.12, moon: [1165, 240, 0.45], sun: [240, 340, 0.35], skyline: [62, 56, 104], skylineA: 0.85, mask: 0.1, light: [255, 170, 150, 0.12], cloud: 0.15, birds: 0 },
  { top: [104, 150, 212], mid: [200, 190, 200], bot: [252, 204, 140], stars: 0,   moon: [1180, 300, 0],  sun: [250, 250, 1],  skyline: [150, 140, 170], skylineA: 0.65,  mask: 0.03, light: [255, 186, 120, 0.2],  cloud: 0.5, birds: 0.5 },
  { top: [110, 178, 236], mid: [170, 212, 242], bot: [214, 232, 246], stars: 0,   moon: [1180, 300, 0],  sun: [300, 120, 1],  skyline: [176, 196, 214], skylineA: 0.55, mask: 0,   light: [255, 245, 225, 0.08], cloud: 1,   birds: 1 },
];
/** 白天的顏色：天亮時小城本身的顏色從夜晚的深藍換成這些（鍵＝夜晚的顏色） */
const DAY_COL = {
  '#2C3A6B': '#D9C3A0', '#33406F': '#E2B49A', '#2E3D70': '#C7CDB0', '#3B4D86': '#C4AE8E', // 大樓左面、右面
  '#3A4A80': '#EFD9B4', '#34457A': '#D9C8E0', '#4A5C96': '#D2BC98', '#43558F': '#BFAFC8', // 店面
  '#4C5E98': '#A8705A', '#5A6CA8': '#8C5A48', '#44558A': '#8FA6BE', '#3D4D80': '#7F96AE', '#5F6E9E': '#B8BCC2', '#6E7DB0': '#CDD0D4', // 屋頂、窗、水塔
  '#22305A': '#6B5444', '#1A2244': '#5E6068', '#2A2440': '#5A4A40', '#3A3550': '#7A6A5E', // 門窗框、路燈桿、長椅腳、一般門
  '#2A3F4E': '#9CC27E', '#33495A': '#8DB872', '#3E5566': '#B9B2A2', '#21323F': '#6E9E5A', // 草地（兩色）、外側人行道、草叢
  '#1B2C66': '#7FB3DA', '#213574': '#8BBDE0', '#5A4636': '#B98E64', '#4A3A2E': '#9C7550', '#6E5238': '#9C7550', // 河、橋、木牌
  '#3A4775': '#CFC6B4', '#334069': '#C2B8A4', '#46527F': '#B4AC9C', '#5A6694': '#958E80', // 石板、人行道
  '#3A2E3A': '#6E5440', '#F3E6CF': '#4A3C34', // 樹幹、大樓招牌字
  '#25456A': '#4F8A4E', '#2E5580': '#62A05A', '#3B6A96': '#86BC6A', // 樹
};
let DAY_K = 0;
const DC_CACHE = { k: 0, m: {} };
/** 某個夜晚顏色在目前天色下的樣子（DAY_K 0＝夜晚原色、1＝DAY_COL 的白天色） */
function dc(hex) {
  const day = DAY_COL[hex]; if (!day || DAY_K <= 0) return hex;
  const m = DC_CACHE.m; if (m[hex]) return m[hex];
  const a = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16)), b = [1, 3, 5].map(i => parseInt(day.substr(i, 2), 16));
  return (m[hex] = `rgb(${mixCol(a, b, DAY_K)})`);
}
/** 路燈亮的程度（drawTown 每格更新，drawLamp 讀取） */
let LAMP_ON = 1;
/**
 * 某個天色程度（0–5，可以有小數）的樣子：前後兩個階段內插。
 * yk（0–1）給了的話，另外回傳天空在那個高度的顏色 sky（彎月缺角用）。
 */
function dayState(day, yk) {
  const d = Math.max(0, Math.min(DAY_STAGES.length - 1, day)), i = Math.min(DAY_STAGES.length - 2, Math.floor(d)), f = d - i, A = DAY_STAGES[i], B = DAY_STAGES[i + 1];
  const L = (a, b) => a + (b - a) * f, LA = (a, b) => a.map((v, k) => Math.round(L(v, b[k]) * 100) / 100);
  const o = { day: d };
  for (const k of ['top', 'mid', 'bot', 'skyline']) o[k] = LA(A[k], B[k]).map(Math.round);
  for (const k of ['moon', 'sun', 'light']) o[k] = LA(A[k], B[k]);
  for (const k of ['stars', 'skylineA', 'mask', 'cloud', 'birds']) o[k] = L(A[k], B[k]);
  o.mid = o.mid.join(','); o.bot = o.bot.join(','); o.skyline = o.skyline.join(',');
  const lo = tune.lamp_off_from, hi = Math.max(lo + 0.01, tune.lamp_off_to);
  o.lamp = 1 - Math.max(0, Math.min(1, (d - lo) / (hi - lo)));
  o.colK = Math.max(0, Math.min(1, (d - tune.day_color_from) / (5 - tune.day_color_from))); // 顏色從破曉開始換
  if (yk != null) { const top = o.top, mid = o.mid.split(',').map(Number), y = Math.max(0, Math.min(1, yk)); o.sky = (y < 0.62 ? top.map((v, k) => Math.round(v + (mid[k] - v) * y / 0.62)) : mid).join(','); }
  return o;
}

// ---------------------------------------------------------------------------------------------
// 商店街：店面、櫥窗、零錢、街口的布條
function clipPoly(pts, fn) { ctx.save(); ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => ctx.lineTo(p[0], p[1])); ctx.closePath(); ctx.clip(); fn(); ctx.restore(); }
/** 一間等角店面：s 來自 CITY.shops，加上 gy0、w、d、h、顏色 */
function drawShop(s, t) {
  const { gx, gy0, w, d, h } = s, gy1 = gy0 + d, gx1 = gx + w;
  const P = (u, z, out = 0) => iso(gx + u, gy1 + out, z), Q = (v, z) => iso(gx1, gy0 + v, z);
  poly([P(0, 0), P(w, 0), P(w, h), P(0, h)], dc(s.colL));
  poly([Q(0, 0), Q(d, 0), Q(d, h), Q(0, h)], dc(s.colR));
  poly([iso(gx, gy0, h), iso(gx1, gy0, h), iso(gx1, gy1, h), iso(gx, gy1, h)], dc(PAL.roof));
  poly([iso(gx, gy0, h + 6), iso(gx1, gy0, h + 6), iso(gx1, gy1, h + 6), iso(gx, gy1, h + 6)], null, dc('#5A6CA8'), 2);
  [0.5, w - 1.1].forEach((u, i) => poly([P(u, 118), P(u + 0.6, 118), P(u + 0.6, 142), P(u, 142)], i === 0 ? '#E8B860' : dc(PAL.winDark)));
  [0.6, 1.6].forEach(v => poly([Q(v, 118), Q(v + 0.6, 118), Q(v + 0.6, 142), Q(v, 142)], dc('#3D4D80')));
  // 一樓櫥窗：開店的亮暖光，準備中的暗一點
  const win = [P(0.25, 8), P(w - 1.05, 8), P(w - 1.05, 66), P(0.25, 66)];
  poly(win, s.open ? '#F7DFB0' : '#B9A88A');
  clipPoly(win, () => {
    const [cx, cy] = P((w - 0.8) / 2, 34);
    glow(cx, cy, 90, (s.open ? 0.25 : 0.1) * (1 - DAY_K * tune.day_ground_glow_fade), '255,190,110');
    (SHOP_WINDOW[s.window] || (() => {}))(cx, cy, t);
    if (!s.open) { ctx.fillStyle = 'rgba(40,40,70,0.35)'; ctx.fillRect(cx - 200, cy - 100, 400, 200); }
  });
  poly(win, null, dc('#22305A'), 3);
  // 門
  const du0 = w - 0.9, du1 = w - 0.3;
  poly([P(du0, 0), P(du1, 0), P(du1, 56), P(du0, 56)], dc('#22305A'));
  poly([P(du0 + 0.05, 0), P(du1 - 0.05, 0), P(du1 - 0.05, 52), P(du0 + 0.05, 52)], '#7A5536');
  poly([P(du0 + 0.12, 26), P(du1 - 0.12, 26), P(du1 - 0.12, 46), P(du0 + 0.12, 46)], s.open ? '#FFD9A0' : '#6E6070');
  if (!s.open) { // 門上掛的「準備中」小牌
    const [mx, my] = P((du0 + du1) / 2, 34);
    ctx.fillStyle = '#F3E6CF'; rr(mx - 16, my - 8, 32, 16, 3); ctx.fill();
    ctx.fillStyle = PAL.ink; ctx.font = `bold 9px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('準備中', mx, my + 1);
  }
  // 條紋遮陽棚
  const n = Math.round(w * 3);
  for (let i = 0; i < n; i++) {
    const u0 = 0.05 + (w - 0.1) * i / n, u1 = 0.05 + (w - 0.1) * (i + 1) / n;
    poly([P(u0, 84), P(u1, 84), P(u1, 76, 0.3), P(u0, 76, 0.3)], i % 2 ? '#FFF3E2' : s.awning);
  }
  for (let i = 0; i < n; i++) { const um = 0.05 + (w - 0.1) * (i + 0.5) / n, [x, y] = P(um, 76, 0.3); ctx.fillStyle = i % 2 ? '#FFF3E2' : s.awning; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI); ctx.fill(); }
  // 招牌（字跟著牆面斜：正面沿著 gx，往右下斜）
  poly([P(0.5, 92), P(w - 0.5, 92), P(w - 0.5, 112), P(0.5, 112)], '#F3E6CF', '#B5862D', 2);
  const [tx, ty] = P(w / 2, 102);
  ctx.save(); ctx.translate(tx, ty); ctx.transform(1, 0.5, 0, 1, 0, 0);
  ctx.fillStyle = PAL.ink; ctx.font = `bold 15px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s.name, 0, 1); ctx.restore();
  if (s.open) { const [lx, ly] = P(w / 2, 118); glow(lx, ly, 40, 0.3); }
}
/** 櫥窗裡的東西 */
const SHOP_WINDOW = {
  salon(cx, cy, t) { // 浴缸裡的小白狗和泡泡
    ctx.fillStyle = '#F7F2FF'; rr(cx - 46, cy + 6, 92, 26, 12); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(cx, cy - 6, 15, 0, 7); ctx.fill();
    ctx.fillStyle = '#C99B6B'; ctx.beginPath(); ctx.ellipse(cx - 13, cy - 2, 5, 10, 0.3, 0, 7); ctx.ellipse(cx + 13, cy - 2, 5, 10, -0.3, 0, 7); ctx.fill();
    ctx.fillStyle = '#3A2A1E'; ctx.beginPath(); ctx.arc(cx - 5, cy - 8, 2, 0, 7); ctx.arc(cx + 5, cy - 8, 2, 0, 7); ctx.arc(cx, cy - 2, 2.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + t, r = 5 + (i % 3) * 2; ctx.beginPath(); ctx.arc(cx - 40 + i * 10, cy + 6 - Math.abs(Math.sin(a)) * 10, r, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#C9A8F0'; rr(cx + 40, cy - 30, 26, 12, 5); ctx.fill(); ctx.fillRect(cx + 50, cy - 20, 6, 18);
  },
  flower(cx, cy) {
    const cols = ['#ED93B1', '#FAC775', '#F0997B', '#C9A8F0', '#FFFFFF'];
    for (let b = 0; b < 4; b++) {
      const x = cx - 54 + b * 36, y = cy + 26;
      ctx.fillStyle = '#5F6E9E'; rr(x - 13, y - 14, 26, 22, 4); ctx.fill();
      for (let k = 0; k < 6; k++) { ctx.fillStyle = '#4C8A4A'; ctx.fillRect(x - 6 + k * 2.5, y - 30, 1.5, 18); ctx.fillStyle = cols[(b + k) % 5]; ctx.beginPath(); ctx.arc(x - 8 + k * 3.5, y - 32 - (k % 2) * 6, 6, 0, 7); ctx.fill(); }
    }
  },
  cake(cx, cy) {
    ctx.fillStyle = '#E9D6B4'; rr(cx - 70, cy + 22, 140, 8, 3); ctx.fill();
    const cake = (x, s, c) => { ctx.fillStyle = '#FFF8EA'; ctx.beginPath(); ctx.ellipse(x, cy + 22, 26 * s, 6 * s, 0, 0, 7); ctx.fill(); ctx.fillStyle = c; rr(x - 22 * s, cy + 22 - 30 * s, 44 * s, 28 * s, 6 * s); ctx.fill(); ctx.fillStyle = '#FFFFFF'; rr(x - 22 * s, cy + 22 - 32 * s, 44 * s, 8 * s, 4 * s); ctx.fill(); ctx.fillStyle = '#E24B4A'; ctx.beginPath(); ctx.arc(x, cy + 22 - 36 * s, 4 * s, 0, 7); ctx.fill(); };
    cake(cx - 42, 0.8, '#F4C0D1'); cake(cx, 1.1, '#F5D9A8'); cake(cx + 44, 0.8, '#B9D9C0');
  },
};
/** 地上的零錢：發光、上下浮動 */
function drawCoin(gx, gy, t, i, c = {}) {
  const [x, y] = iso(gx, gy), b = Math.sin(t * 3 + i) * 3;
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x, y, 9, 4, 0, 0, 7); ctx.fill();
  if (c.lucky) { // 幸運地點的錢：大一圈的光，四周有小星星繞
    glow(x, y - 14 + b, 46, 0.5 + 0.2 * Math.sin(t * 4), '255,190,90');
    for (let k = 0; k < 4; k++) { const a = t * 1.6 + k * Math.PI / 2; star5(x + Math.cos(a) * 20, y - 14 + b + Math.sin(a) * 9, 3.5, '#FFE9A8', '#E8B04A'); }
  }
  glow(x, y - 14 + b, 22, 0.45);
  ctx.fillStyle = '#E8B04A'; ctx.beginPath(); ctx.arc(x, y - 14 + b, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#FAD27A'; ctx.beginPath(); ctx.arc(x - 1, y - 15 + b, 6, 0, 7); ctx.fill();
  ctx.fillStyle = '#B5862D'; ctx.font = `bold 9px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(c.value || tune.coin_value), x - 1, y - 15 + b);
}
/** 花店門口的花桶 */
function drawBucket(gx, gy) {
  const [x, y] = iso(gx, gy);
  ctx.fillStyle = '#5F6E9E'; rr(x - 10, y - 18, 20, 18, 3); ctx.fill();
  ['#ED93B1', '#FAC775', '#FFFFFF', '#F0997B'].forEach((c, k) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x - 7 + k * 5, y - 24 - (k % 2) * 5, 5, 0, 7); ctx.fill(); });
}
/** 商店街街口：兩根柱子和橫跨的布條 */
function drawStreetBanner(gx) {
  const a = iso(gx, -0.3), b = iso(gx, 4.7), H2 = 150;
  ctx.strokeStyle = dc('#1A2244'); ctx.lineWidth = 5;
  [a, b].forEach(p => { ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0], p[1] - H2); ctx.stroke(); });
  const c = iso(gx, 1.0, H2 - 6), d = iso(gx, 3.4, H2 - 6);
  poly([[c[0], c[1] - 22], [d[0], d[1] - 22], [d[0], d[1] + 8], [c[0], c[1] + 8]], '#F3E6CF', '#B5862D', 2);
  ctx.strokeStyle = '#B5862D'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(a[0], a[1] - H2 + 4); ctx.lineTo(c[0], c[1] - 18); ctx.moveTo(b[0], b[1] - H2 + 4); ctx.lineTo(d[0], d[1] - 18); ctx.stroke();
  const m = iso(gx, 2.2, H2 + 1); // 布條的上下緣是 H2-6 往上 22、往下 8，中心在 H2+1（原本 H2-13 會掉到布條下緣）
  ctx.save(); ctx.translate(m[0], m[1]); ctx.transform(1, -0.5, 0, 1, 0, 0); // 布條橫跨街道（沿著 gy），往右上斜
  ctx.fillStyle = PAL.ink; ctx.font = `bold 16px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('商　店　街', 0, 0); ctx.restore();
  [a, b].forEach(p => { ctx.fillStyle = PAL.lamp; ctx.beginPath(); ctx.arc(p[0], p[1] - H2, 4, 0, 7); ctx.fill(); glow(p[0], p[1] - H2, 26, 0.4); });
}

// ---------------------------------------------------------------------------------------------
// 寵物美容館的浴室（畫在美容館視窗裡的小畫布，900×460）
const SALON_CAT = { x: 450, y: 404, s: 3.6, body: [443, 339, 62, 70], head: [464, 253, 48] };
function drawSalon(S, t) {
  ctx.fillStyle = '#FFF3E6'; ctx.fillRect(0, 0, 900, 460);
  ctx.strokeStyle = 'rgba(200,170,130,0.35)'; ctx.lineWidth = 1;
  for (let x = 0; x < 900; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 330); ctx.stroke(); }
  for (let y = 0; y < 330; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(900, y); ctx.stroke(); }
  ctx.fillStyle = '#E9D6B4'; ctx.fillRect(0, 330, 900, 130);
  // 層架上的瓶瓶罐罐、鏡子
  ctx.fillStyle = PAL.woodD; ctx.fillRect(60, 150, 170, 8);
  [['#9FE1CB', 74], ['#F4C0D1', 112], ['#FAC775', 150], ['#C9A8F0', 188]].forEach(([c, x], i) => { ctx.fillStyle = c; rr(x, 104 + (i % 2) * 10, 26, 46 - (i % 2) * 10, 6); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x + 6, 120 + (i % 2) * 10, 14, 8); });
  ctx.fillStyle = '#DCE7F2'; rr(690, 70, 140, 170, 70); ctx.fill(); ctx.strokeStyle = '#E8C27A'; ctx.lineWidth = 6; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(722, 110); ctx.lineTo(742, 96); ctx.stroke();
  // 浴缸後緣
  ctx.fillStyle = '#C9D6E3'; ctx.beginPath(); ctx.ellipse(450, 384, 196, 34, 0, 0, 7); ctx.fill();
  // 貓（甩水時左右晃）
  const sh = S.shake > 0 && !S.reduce ? Math.sin(t * 60) * 10 * S.shake : 0;
  ctx.save(); ctx.translate(sh, 0);
  drawCat(SALON_CAT.x, SALON_CAT.y, SALON_CAT.s, 1, t, true);
  const [bx, by, brx, bry] = SALON_CAT.body, [hx, hy, hr] = SALON_CAT.head;
  if (S.fluff > 0) { // 吹蓬的毛
    const n = Math.round(18 * S.fluff);
    ctx.fillStyle = PAL.cat;
    for (let i = 0; i < n; i++) { const a = -0.4 + i * 0.36; ctx.beginPath(); ctx.arc(bx + Math.cos(a) * brx, by + Math.sin(a) * bry * 0.9, 10, 0, 7); ctx.fill(); }
    for (let i = 0; i < Math.round(8 * S.fluff); i++) { const a = -2.9 + i * 0.32; ctx.beginPath(); ctx.arc(hx + Math.cos(a) * hr * 0.95, hy + Math.sin(a) * hr * 0.95, 8, 0, 7); ctx.fill(); }
  }
  if (S.wet > 0) { // 濕答答：顏色變深、往下滴水
    ctx.fillStyle = `rgba(70,95,140,${0.32 * S.wet})`;
    ctx.beginPath(); ctx.ellipse(bx, by, brx - 4, bry - 4, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(hx, hy, hr - 6, 0, 7); ctx.fill();
    ctx.fillStyle = `rgba(133,183,235,${0.8 * S.wet})`;
    for (let i = 0; i < 6; i++) { const k = ((t * 0.9 + i * 0.37) % 1), x = bx - 40 + i * 16; ctx.beginPath(); ctx.ellipse(x, by + 30 + k * 40, 3, 5, 0, 0, 7); ctx.fill(); }
  }
  ctx.restore();
  // 泡泡
  for (const b of S.bubbles) {
    const r = b.r * (b.pop ? 1 + b.pop : 1), a = b.pop ? 1 - b.pop : 1;
    const bob = S.reduce ? 0 : Math.sin(t * 2 + b.r) * 1.5;
    ctx.fillStyle = `rgba(255,255,255,${0.92 * a})`; ctx.beginPath(); ctx.arc(b.x, b.y + bob, r, 0, 7); ctx.fill();
    ctx.strokeStyle = `rgba(160,190,230,${0.7 * a})`; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.arc(b.x - r * 0.35, b.y + bob - r * 0.35, r * 0.25, 0, 7); ctx.fill();
  }
  // 浴缸前面
  ctx.fillStyle = '#F7FBFF'; rr(254, 384, 392, 70, 30); ctx.fill(); ctx.strokeStyle = '#B9C4CC'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#B9C4CC'; ctx.fillRect(300, 452, 14, 8); ctx.fillRect(586, 452, 14, 8);
  if (S.step === 1 || S.step === 2) { ctx.fillStyle = 'rgba(160,200,240,0.55)'; rr(262, 388, 376, 10, 5); ctx.fill(); }
  // 飄起來的愛心與音符
  for (const f of S.fx) {
    ctx.globalAlpha = 1 - f.k;
    if (f.kind === 'heart') { const x = f.x, y = f.y - f.k * 50; ctx.fillStyle = '#E8786E'; ctx.beginPath(); ctx.arc(x - 5, y, 6, 0, 7); ctx.arc(x + 5, y, 6, 0, 7); ctx.fill(); poly([[x - 11, y + 2], [x + 11, y + 2], [x, y + 14]], '#E8786E'); }
    else { const x = f.x + f.k * 20, y = f.y - f.k * 40; ctx.fillStyle = '#85B7EB'; ctx.beginPath(); ctx.ellipse(x, y, 4, 6, 0, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  // 手上的工具
  if (S.px != null && S.tool) {
    const x = S.px, y = S.py;
    if (S.tool === 'brush') {
      ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5);
      ctx.fillStyle = '#C99B6B'; rr(-6, 6, 12, 40, 5); ctx.fill();
      ctx.fillStyle = '#F2C230'; rr(-20, -14, 40, 22, 8); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; for (let i = 0; i < 6; i++) ctx.fillRect(-17 + i * 6.5, -22, 3, 9);
      ctx.restore();
    } else if (S.tool === 'shower') {
      ctx.strokeStyle = '#9AA6AE'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x + 30, y - 56); ctx.quadraticCurveTo(x + 70, y - 90, x + 120, y - 60); ctx.stroke();
      ctx.fillStyle = '#CFD8DE'; ctx.beginPath(); ctx.ellipse(x, y - 50, 30, 12, -0.2, 0, 7); ctx.fill();
      if (S.down) { ctx.strokeStyle = 'rgba(133,183,235,0.8)'; ctx.lineWidth = 2; for (let i = 0; i < 9; i++) { const k = (t * 3 + i * 0.13) % 1, dx = -24 + i * 6; ctx.beginPath(); ctx.moveTo(x + dx, y - 40 + k * 60); ctx.lineTo(x + dx * 1.2, y - 30 + k * 60); ctx.stroke(); } }
    } else if (S.tool === 'dryer') {
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = '#C9A8F0'; rr(-70, -60, 60, 34, 12); ctx.fill(); ctx.fillStyle = '#9B7FD0'; rr(-46, -28, 14, 40, 5); ctx.fill();
      ctx.fillStyle = '#7F67B8'; ctx.beginPath(); ctx.ellipse(-12, -43, 6, 15, 0, 0, 7); ctx.fill();
      if (S.down) { ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { const k = (t * 2.5 + i * 0.33) % 1; ctx.beginPath(); ctx.moveTo(-4 + k * 50, -50 + i * 7); ctx.quadraticCurveTo(10 + k * 50, -55 + i * 7, 24 + k * 50, -48 + i * 7); ctx.stroke(); } }
      ctx.restore();
    }
  }
}

// ---------------------------------------------------------------------------------------------
// 房間：每個劇情一組可點物件（HOTSPOT_SETS）和一個畫法（ROOM_DRAW）；劇情 1、2 在 rooms-draw.js
const ROOM = { floorY: 600, wallTop: 70, wallBot: 540 };
const HOTSPOT_SETS = {}, ROOM_DRAW = {}, ROOM_OVERLAY = {};
/** 手繪背景版的可點物件（config 的 room_art 開著時，setStory 改用這一組） */
const HOTSPOT_SETS_ART = {};
/** 手繪背景版的房間設定：bg 背景圖、scale／foot 角色大小與腳底高度（config 的鍵名）、tint 房間光色 */
const ROOM_VIEW = {};
/** 目前劇情的手繪背景設定；room_art 關掉或這個劇情還沒有手繪背景時是 null */
function roomView() { return tune.room_art === 2 ? ROOM_VIEW[SID] || null : null; }
/** 程式美術強化版的房間（room_art = 1）；這個劇情還沒做強化版時是 null */
const ROOM_PLUS = {};
function roomPlus() { return tune.room_art === 1 ? ROOM_PLUS[SID] || null : null; }
/** 圖片快取：第一次呼叫開始載入，載好之前回傳 null */
const ART_IMG = {};
function artImg(src) {
  let im = ART_IMG[src];
  if (!im) { im = ART_IMG[src] = new Image(); im.src = src; }
  return im.complete && im.naturalWidth ? im : null;
}
/** 角色函式裡的影子要不要畫（drawStyled 會自己畫一個冷灰藍的影子） */
let NO_SHADOW = false;
const STYLE_CV = [document.createElement('canvas'), document.createElement('canvas'), document.createElement('canvas')];
/**
 * 在手繪背景上畫一個程式角色：描邊（線稿色）、降飽和、疊房間光色、冷灰藍影子。
 * cx,fy 是腳底中心；w,h 是角色大約的寬高（邏輯 px）；fn 在原本的座標系裡畫角色。
 */
function drawStyled(cx, fy, w, h, fn, tint = '255,200,150', opt = {}) {
  const sat = opt.sat != null ? opt.sat : tune.char_saturate, tintA = opt.tintA != null ? opt.tintA : tune.char_tint, o = opt.outline != null ? opt.outline : tune.char_outline;
  const m = ctx.getTransform(), k = Math.max(1, Math.hypot(m.a, m.b));
  const pad = 10, x0 = cx - w / 2 - pad, y0 = fy - h - pad, cw = w + pad * 2, ch = h + pad * 2 + 12;
  const pw = Math.ceil(cw * k), ph = Math.ceil(ch * k);
  const [a, b] = STYLE_CV;
  for (const c of STYLE_CV) { if (c.width !== pw) c.width = pw; if (c.height !== ph) c.height = ph; }
  const A = a.getContext('2d'), B = b.getContext('2d');
  A.setTransform(1, 0, 0, 1, 0, 0); A.globalCompositeOperation = 'source-over'; A.clearRect(0, 0, pw, ph);
  const old = ctx; ctx = A; NO_SHADOW = true;
  A.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
  try { fn(); } finally { ctx = old; NO_SHADOW = false; }
  A.setTransform(1, 0, 0, 1, 0, 0);
  // 原本的形狀先存到 B（之後當描邊和遮罩）
  B.setTransform(1, 0, 0, 1, 0, 0); B.globalCompositeOperation = 'source-over'; B.clearRect(0, 0, pw, ph); B.drawImage(a, 0, 0);
  // 降飽和
  if (sat < 1) { A.globalCompositeOperation = 'saturation'; A.fillStyle = `rgba(128,128,128,${1 - sat})`; A.fillRect(0, 0, pw, ph); }
  A.globalCompositeOperation = 'destination-in'; A.drawImage(b, 0, 0);
  // 疊房間光色
  A.globalCompositeOperation = 'source-atop'; A.fillStyle = `rgba(${tint},${tintA})`; A.fillRect(0, 0, pw, ph);
  if (opt.light) { // 程式美術強化：暗面＋輪廓光
    const L = opt.light, X = v => (v - x0) * k;
    // 暗面：背對吊燈的那一側，硬邊的卡通陰影
    const away = cx < L.lamp ? -1 : 1, hw = w * 0.3, g = A.createLinearGradient(X(cx + away * hw), 0, X(cx - away * hw), 0);
    g.addColorStop(0, `rgba(55,48,85,${L.shade})`); g.addColorStop(0.22, `rgba(55,48,85,${L.shade})`); g.addColorStop(0.3, 'rgba(55,48,85,0)'); g.addColorStop(1, 'rgba(55,48,85,0)');
    A.fillStyle = g; A.fillRect(0, 0, pw, ph);
    // 輪廓光：朝窗戶那一側的邊，剪影減去往反方向移一點的剪影，只留下細細一道
    if (L.rim > 0) {
      const C = STYLE_CV[2].getContext('2d'), side = cx < L.win ? 1 : -1;
      C.setTransform(1, 0, 0, 1, 0, 0); C.globalCompositeOperation = 'source-over'; C.clearRect(0, 0, pw, ph); C.drawImage(b, 0, 0);
      C.globalCompositeOperation = 'source-in'; C.fillStyle = `rgba(185,205,255,${L.rim})`; C.fillRect(0, 0, pw, ph);
      C.globalCompositeOperation = 'destination-out'; C.drawImage(b, -side * 2.4 * k, 0); C.globalCompositeOperation = 'source-over';
      A.drawImage(STYLE_CV[2], 0, 0);
    }
  }
  A.globalCompositeOperation = 'source-over';
  // B 變成線稿色的剪影
  B.globalCompositeOperation = 'source-in'; B.fillStyle = '#4A3C34'; B.fillRect(0, 0, pw, ph); B.globalCompositeOperation = 'source-over';
  // 影子
  ctx.fillStyle = 'rgba(70,80,110,0.22)'; ctx.beginPath(); ctx.ellipse(cx, fy, w * 0.3, w * 0.07, 0, 0, 7); ctx.fill();
  if (o > 0) for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4; ctx.drawImage(b, 0, 0, pw, ph, x0 + Math.cos(an) * o, y0 + Math.sin(an) * o, cw, ch); }
  ctx.drawImage(a, 0, 0, pw, ph, x0, y0, cw, ch);
}
/** 劇情 3（側面剖開的餐桌）的可點物件（邏輯座標的方框）。walk＝阿澄走到哪裡調查；money＝藏錢。
 *  book＝桌上的修課路徑圖標題頁；cabinet 連櫃子上的社團實驗盒一起算；補習班傳單在垃圾桶裡（翻倒時一起拿到） */
HOTSPOT_SETS.story3 = [
  { id: 'door', x: 70, y: 300, w: 100, h: 240, walk: 150 },
  { id: 'window', x: 220, y: 130, w: 160, h: 170, walk: 300 },
  { id: 'wall', x: 420, y: 112, w: 300, h: 180, walk: 560 },
  { id: 'bag', x: 430, y: 420, w: 70, h: 64, walk: 400 },
  { id: 'book', x: 590, y: 396, w: 80, h: 34, walk: 600 },
  { id: 'calendar', x: 770, y: 140, w: 120, h: 150, walk: 830 },
  { id: 'trash', x: 950, y: 480, w: 48, h: 62, walk: 930 },
  { id: 'cabinet', x: 1000, y: 240, w: 135, h: 300, walk: 1060 },
  { id: 'frame', x: 1025, y: 100, w: 76, h: 92, walk: 1065 },
  { id: 'dadchair', x: 885, y: 380, w: 70, h: 160, walk: 860, chair: true },
  { id: 'report', x: 1170, y: 270, w: 52, h: 62, walk: 1120 },
  // 藏錢的地方（story3.js 的 money）：放最後，點擊時優先
  { id: 'money_chair', x: 902, y: 586, w: 36, h: 24, walk: 880, money: true },
  { id: 'money_drawer', x: 1010, y: 460, w: 115, h: 62, walk: 1060, money: true },
];
/** 目前劇情的物件（game.js 的 setStory 切換） */
let HOTSPOTS = HOTSPOT_SETS.story3;
/** 爸爸的椅子目前在哪（可以拖到櫃子前面） */
function chairX(R) { return R.chairDrag != null ? R.chairDrag : R.chairMoved ? 1068 : 920; }

/** 房間：先畫這個劇情自己的東西，再畫共用的阿澄、貓、暗角、外框和光圈 */
function drawRoom(R, t) { ROOM_DRAW[SID](R, t); drawRoomCommon(R, t); }
/** 剖面房間的外殼：夜色、厚牆、壁紙、護牆板、地板。col 可換牆和地板的顏色 */
function roomShell(col = {}) {
  ctx.fillStyle = PAL.night; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#5B4636'; ctx.fillRect(20, 50, 1240, 20); ctx.fillRect(20, 50, 20, 640); ctx.fillRect(1240, 50, 20, 640); ctx.fillRect(20, 670, 1240, 20);
  ctx.fillStyle = col.wall || PAL.cream; ctx.fillRect(40, 70, 1200, 470);
  ctx.fillStyle = col.stripe || 'rgba(200,170,120,0.12)';
  for (let x = 40; x < 1240; x += 36) ctx.fillRect(x, 70, 14, 470); // 壁紙直紋
  ctx.fillStyle = col.wainscot || PAL.creamD; ctx.fillRect(40, 420, 1200, 120);
  ctx.fillStyle = col.rail || '#D9C29C'; ctx.fillRect(40, 416, 1200, 6);
  ctx.fillStyle = col.floor || PAL.wood; ctx.fillRect(40, 540, 1200, 130);
  ctx.strokeStyle = 'rgba(110,82,56,0.35)'; ctx.lineWidth = 2;
  for (let y = 560; y < 670; y += 26) { ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(1240, y); ctx.stroke(); }
  for (let i = 0; i < 30; i++) { const x = 40 + ((i * 173) % 1200), y = 540 + (i % 4) * 26; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 26); ctx.stroke(); }
  ctx.fillStyle = col.edge || '#B38655'; ctx.fillRect(40, 536, 1200, 6);
}
/** 吊燈 */
function roomLamp(x, on = true) {
  ctx.strokeStyle = '#5B4636'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, 70); ctx.lineTo(x, 150); ctx.stroke();
  poly([[x - 40, 180], [x + 40, 180], [x + 22, 150], [x - 22, 150]], '#E8C27A', '#B38655', 2);
  glow(x, 200, 260, 0.22 * (on ? 1 : 0.5));
}
/** 左邊的門（鎖上時出現發光的鎖） */
function roomDoor(R, t) {
  ctx.fillStyle = '#8C6A4A'; ctx.fillRect(64, 294, 112, 246);
  ctx.fillStyle = R.doorReady ? '#B07E50' : '#A07650'; ctx.fillRect(72, 302, 96, 238);
  ctx.strokeStyle = '#7A5A3C'; ctx.lineWidth = 2; ctx.strokeRect(84, 318, 72, 90); ctx.strokeRect(84, 424, 72, 100);
  ctx.fillStyle = '#E8C27A'; ctx.beginPath(); ctx.arc(152, 430, 6, 0, 7); ctx.fill();
  if (R.locked) drawDoorLock(R, t, 120, 380);
}
/** 門上的鎖（鎖上時；想說的整理好了就發光）。lx,ly 是鎖的中心 */
function drawDoorLock(R, t, lx, ly0) {
  const ly = ly0 + (R.lockShake || 0);
  const ready = R.doorReady, pulse = ready ? 0.5 + 0.5 * Math.sin(t * 4) : 0;
  if (ready) glow(lx, ly + 10, 70, 0.4 + 0.3 * pulse);
  ctx.strokeStyle = ready ? '#FFD27A' : '#5F5A66'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(lx, ly - 4, 14, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = ready ? '#FFD27A' : '#6E6878'; rr(lx - 22, ly - 4, 44, 36, 6); ctx.fill();
  ctx.fillStyle = ready ? '#8A5A1E' : '#3E3A46'; ctx.beginPath(); ctx.arc(lx, ly + 10, 5, 0, 7); ctx.fill(); ctx.fillRect(lx - 2, ly + 12, 4, 10);
}
/** 窗戶與窗外的城市（x,y 是窗框左上角） */
function roomWindow(x = 220, y = 130) {
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x, y, 160, 170);
  ctx.fillStyle = '#1F2B52'; ctx.fillRect(x + 10, y + 10, 140, 150);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = '#2C3A6B'; ctx.fillRect(x + 14 + i * 23, y + 80 - (i * 17) % 50, 20, 90); }
  for (let i = 0; i < 14; i++) { ctx.fillStyle = (i % 5 === 0) ? '#FFD27A' : '#44558A'; ctx.fillRect(x + 18 + (i * 37) % 128, y + 90 + (i * 23) % 60, 5, 6); }
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x + 76, y + 10, 8, 150); ctx.fillRect(x + 10, y + 82, 140, 6);
  ctx.fillStyle = '#E9DCC4'; ctx.fillRect(x - 8, y + 168, 176, 12); // 窗台
}
/** 封印點的微光（還沒用傾聽之鏡照過時） */
function sealGlow(R, t, x, y, w, h) {
  if (R.sealOpen) return;
  const p = 0.5 + 0.5 * Math.sin(t * 2.4);
  ctx.strokeStyle = `rgba(150,170,255,${0.35 + 0.35 * p})`; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
  ctx.strokeRect(x, y, w, h); ctx.setLineDash([]);
  if (R.hasMirror) glow(x + w / 2, y + h / 2, 60, 0.18 + 0.15 * p, '160,180,255');
}
/** 地上一枚會閃的硬幣 */
function floorCoin(x, y, t) {
  const tw = 0.5 + 0.5 * Math.sin(t * 3);
  ctx.fillStyle = '#B5862D'; ctx.beginPath(); ctx.ellipse(x, y + 2, 11, 5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#E8B04A'; ctx.beginPath(); ctx.ellipse(x, y, 11, 5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = `rgba(255,255,255,${0.4 + 0.5 * tw})`; ctx.fillRect(x + 4, y - 3, 3, 2);
}

ROOM_DRAW.story3 = function (R, t) {
  if (roomPlus()) { roomPlus().draw(R, t); return; }
  roomShell(); roomLamp(700, R.lampOn); roomDoor(R, t); roomWindow(220, 130);
  ctx.fillStyle = '#C46A5A'; rr(236, 270, 22, 28, 4); ctx.fill(); ctx.fillStyle = '#5E8C4E'; ctx.beginPath(); ctx.arc(247, 264, 10, 0, 7); ctx.fill();

  // 照片牆
  drawPhotoWall(R, t);

  // 月曆（家裡共用，好幾個標記）
  ctx.save(); ctx.translate(830, 214);
  ctx.strokeStyle = '#8C6A4A'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -84); ctx.lineTo(0, -74); ctx.stroke();
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-58, -74, 116, 148);
  ctx.fillStyle = '#E8786E'; ctx.fillRect(-58, -74, 116, 26);
  ctx.fillStyle = '#FFFFFF'; ctx.font = `bold 15px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('10 月', 0, -61);
  for (let i = 0; i < 35; i++) { const cx = -50 + (i % 7) * 16.5, cy = -38 + Math.floor(i / 7) * 21; ctx.fillStyle = '#D9D2C2'; ctx.fillRect(cx - 4, cy - 4, 8, 8); }
  calendarMarks3();
  ctx.restore();

  // 櫃子（三格抽屜；最下層藏著舊紅包）
  ctx.fillStyle = '#D9C29C'; ctx.fillRect(1000, 300, 135, 240);
  ctx.strokeStyle = '#A88A62'; ctx.lineWidth = 2; ctx.strokeRect(1000, 300, 135, 240);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = '#D9C29C'; ctx.fillRect(1010, 316 + i * 72, 115, 62);
    ctx.strokeStyle = '#A88A62'; ctx.strokeRect(1010, 316 + i * 72, 115, 62);
    ctx.fillStyle = '#8C6A4A'; ctx.fillRect(1058, 342 + i * 72, 20, 6);
  }
  ctx.fillStyle = '#B38655'; ctx.fillRect(994, 294, 147, 8);
  // 櫃子上：小盆栽、社團實驗盒、燒杯（調好後是湖水藍綠）
  ctx.fillStyle = '#C46A5A'; rr(1018, 272, 24, 22, 4); ctx.fill(); ctx.fillStyle = '#5E8C4E'; ctx.beginPath(); ctx.arc(1030, 264, 11, 0, 7); ctx.fill();
  labKit3(R, false);
  // 高處的合照（要墊腳才拿得到）
  ctx.strokeStyle = '#8C6A4A'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(1063, 96); ctx.lineTo(1063, 104); ctx.stroke();
  ctx.fillStyle = '#8C6A4A'; ctx.beginPath(); ctx.arc(1063, 96, 3, 0, 7); ctx.fill();
  if (!R.hasPhoto) {
    ctx.save(); ctx.translate(1063, 146);
    ctx.fillStyle = '#8C6A4A'; rr(-36, -42, 72, 84, 4); ctx.fill();
    ctx.fillStyle = '#BCD9EE'; ctx.fillRect(-29, -35, 58, 70);
    ctx.fillStyle = '#F7EFD9'; ctx.fillRect(-24, -30, 48, 10); ctx.fillStyle = '#1D9E75'; ctx.font = `bold 8px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('CSF 2026', 0, -25);
    drawGroupPhotoMini(0, 8, 0.6);
    ctx.restore();
  }

  // 冰箱與成績單（封印點）
  ctx.fillStyle = '#E8EEF2'; rr(1148, 196, 88, 344, 8); ctx.fill();
  ctx.strokeStyle = '#B9C4CC'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(1148, 340); ctx.lineTo(1236, 340); ctx.stroke();
  ctx.fillStyle = '#9AA6AE'; ctx.fillRect(1156, 230, 5, 60); ctx.fillRect(1156, 360, 5, 80);
  ctx.save(); ctx.translate(1196, 300); ctx.rotate(0.04);
  ctx.fillStyle = PAL.milk; ctx.fillRect(-25, -30, 50, 62);
  ctx.fillStyle = '#C9C2B0'; for (let i = 0; i < 6; i++) ctx.fillRect(-19, -20 + i * 9, 30, 3);
  ctx.fillStyle = '#E8564A'; ctx.beginPath(); ctx.arc(0, -30, 5, 0, 7); ctx.fill();
  if (R.sealOpen) { ctx.fillStyle = '#6E6878'; ctx.font = `italic 10px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('不錯', 15, 27); }
  ctx.restore();
  sealGlow(R, t, 1166, 264, 60, 72);

  // 垃圾桶（翻倒前看不到裡面的東西）
  ctx.save(); ctx.translate(993, 540); ctx.rotate(-(R.trashTip || 0) * 1.25);
  poly([[-35, -50], [5, -50], [0, 0], [-30, 0]], '#7A8590');
  ctx.fillStyle = '#5E6872'; ctx.fillRect(-38, -56, 46, 8);
  ctx.restore();
  if ((R.trashTip || 0) > 0.9) { poly([[930, 532], [948, 526], [952, 536]], PAL.paper); poly([[912, 536], [924, 531], [928, 539]], '#E9D6B4'); }

  // 餐桌
  ctx.fillStyle = PAL.woodD; ctx.fillRect(520, 430, 360, 16);
  ctx.fillStyle = '#F7EFD9'; poly([[530, 430], [870, 430], [878, 448], [522, 448]], '#EFE3C8'); // 桌巾
  ctx.fillStyle = PAL.woodDD; ctx.fillRect(536, 446, 12, 94); ctx.fillRect(852, 446, 12, 94);
  // 湯碗
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(800, 424, 22, 7, 0, 0, Math.PI); ctx.fill();
  ctx.fillRect(778, 414, 44, 10);
  if (R.steam) for (let i = 0; i < 3; i++) { ctx.strokeStyle = `rgba(255,255,255,${0.5 - i * 0.12})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(792 + i * 8, 408); ctx.quadraticCurveTo(786 + i * 8 + Math.sin(t * 2 + i) * 5, 394, 794 + i * 8, 380); ctx.stroke(); }
  // 修課路徑圖（撕剩的標題頁；排好後是五色的整張）
  roadmap3(R, false);

  // 椅子：阿澄這邊（書包在上面）、爸爸的座位
  drawChair(465, 1); drawChair(chairX(R), -1);
  // 書包
  ctx.save(); ctx.translate(465, 452);
  ctx.fillStyle = R.bagOpen ? '#4D6FA8' : '#3E5C93'; rr(-30, -32, 60, 54, 10); ctx.fill();
  ctx.fillStyle = '#2F4677'; rr(-24, -10, 48, 26, 6); ctx.fill();
  ctx.strokeStyle = '#2F4677'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -32, 12, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = PAL.paper; ctx.fillRect(-14, -40, 22, 12); // 露出一角的選組單
  ctx.restore();

  // 爸爸的椅子搬走後，原本擋住的地方露出一枚硬幣
  if (R.chairMoved && !R.moneyGot.s3_chair) floorCoin(920, 596, t);
  if (R.dadAlpha > 0) drawDad(930, 604, 1, -1, R.dadFace, true, R.dadAlpha);
};
/** 所有房間共用：阿澄、貓、暗角、滑過的外框、點擊光圈 */
/** 畫面位置：在兩次固定步長之間補插（ALPHA），高更新率螢幕上走路才不會一頓一頓 */
function lerpX(o) { return o.px != null && typeof ALPHA === 'number' ? o.px + (o.x - o.px) * ALPHA : o.x; }
/**
 * 角色的動作外層：轉身時左右翻過去（face 從 -1 到 1）、走路時身體上下起伏、站著時輕輕呼吸、停下來時微微一沉。
 * 減少動態效果時只留下走路本身。fn(s) 在 (0,0) 畫腳底在原點的角色。
 */
function actorPose(o, x, fy, t, s, fn, breathe = 0.012) {
  const rm = RM(), sx = (rm || o.body == null ? o.dir : o.body) >= 0 ? 1 : -1; // 身體方向（轉身時比頭晚一點）
  const bob = o.moving && !rm ? -Math.abs(Math.sin(o.walk)) * 2.4 * s : 0;
  const settle = rm ? 0 : (o.settle || 0);
  const sy = (o.moving || rm ? 1 : 1 + breathe * Math.sin(t * 2.4 + x * 0.01)) * (1 - 0.035 * settle);
  ctx.save(); ctx.translate(x, fy + bob); ctx.scale(sx * (1 + 0.02 * settle), sy); fn(); ctx.restore();
}
/** 阿澄這一格的動作：頭的方向相對身體、眨眼（由時間決定，不動到遊戲亂數）、手臂、頭髮衣角 */
function heroPose(h, t) {
  const body = h.body == null ? h.dir : h.body, head = h.head == null ? h.dir : h.head;
  const per = tune.blink_every, n = Math.floor(t / per), bt = t - n * per - raHash(n + 0.5) * (per - 0.3);
  const A = state.room && state.room.heroAct;
  return { look: head * body * (h.moving ? 1 : 0.55), blink: bt > 0 && bt < 0.13 ? 1 : 0, arm: tune.arm_swing, lag: (h.lag || 0) * body, act: A ? A.kind : null, actK: heroActAmt(A) };
}
/** 強化版房間的光：吊燈位置決定暗面、窗戶位置決定輪廓光 */
function plusLight(PL) { return { lamp: PL.lamp.x, win: PL.win.x + 80, shade: tune.char_shade, rim: tune.char_rim }; }
/** 貓每個小動作的長度（秒） */
function catActDur(a) { return a === 'rub' ? tune.cat_rub_dur : { groom: 2.2, yawn: 1.4, thump: 1.2 }[a] || 1; }
function drawRoomCommon(R, t) {
  const V = roomView(), PL = roomPlus(), hx = lerpX(R.hero), cx = lerpX(R.cat), h = R.hero, c = R.cat;
  const hero = (s, fy) => () => { HERO_POSE = heroPose(h, t); try { actorPose(h, hx, fy, t, s, () => drawHero(0, 0, s, 1, h.moving ? h.walk : 0, R.heroFace)); } finally { HERO_POSE = null; } };
  const cat = (s, fy) => () => { CAT_POSE = c.act ? { act: c.act, k: Math.min(1, c.actT / catActDur(c.act)) } : null; try { actorPose(c, cx, fy, t, s, () => drawCat(0, 0, s, 1, t, !c.moving && c.act !== 'rub', c.walk), 0.02); } finally { CAT_POSE = null; } };
  if (V) { // 手繪背景：角色放大，套上描邊與調色
    const s = tune[V.scale], fy = tune[V.foot], cs = 0.9 * s;
    drawStyled(cx, fy + 6, 100 * cs, 80 * cs, cat(cs, fy + 6), V.tint);
    const hy = fy - (R.heroLift || 0) * s;
    drawStyled(hx, hy, 110 * s, 175 * s, hero(s, hy), V.tint);
  } else if (PL) { // 程式美術強化：同樣的大小，加上和家具一致的描邊
    const o = { sat: 1, tintA: 0.05, outline: tune.plus_char_outline, light: plusLight(PL) }, hy = ROOM.floorY + 6 - (R.heroLift || 0);
    drawStyled(cx, ROOM.floorY + 10, 100, 80, cat(0.9, ROOM.floorY + 10), '255,200,150', o);
    drawStyled(hx, hy, 110, 175, hero(1, hy), '255,200,150', o);
  } else {
    hero(1, ROOM.floorY + 6 - (R.heroLift || 0))();
    cat(0.9, ROOM.floorY + 10)();
  }
  if (PL && PL.fg) PL.fg(R, t, hx); // 前景遮擋物（畫在角色前面）

  // 房間鎖住時的暗角
  const vg = ctx.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 800);
  vg.addColorStop(0, 'rgba(20,20,40,0)'); vg.addColorStop(1, `rgba(20,20,40,${R.locked ? 0.35 : 0.15})`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (ROOM_OVERLAY[SID]) ROOM_OVERLAY[SID](R, t); // 例如劇情 1 關燈後的黑暗
  // 選取中的物件外框
  // 滑過的物件：外框淡入，從外面收進來一點（hoverA 在 updateRoom 裡追上目標）
  const hid = R.hover || R.hoverShown, ha = R.hover && RM() ? 1 : (R.hoverA || 0);
  if (hid && ha > 0.01) {
    const h = HOTSPOTS.find(o => o.id === hid);
    if (h && !(h.frag)) { if (h.chair) { const cx = chairX(R); h.x = cx - 35; h.walk = cx - 60; } const p = 4 + (1 - ha) * 6; ctx.strokeStyle = `rgba(255,210,122,${0.9 * ha})`; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.strokeRect(h.x - p, h.y - p, h.w + p * 2, h.h + p * 2); ctx.setLineDash([]); }
  }
  // 物件彈跳的光圈（往外擴散時先快後慢）
  if (R.ping) { const p = R.ping, e = 1 - Math.pow(1 - p.k, 3); ctx.strokeStyle = `rgba(255,210,122,${1 - p.k})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, 20 + e * 50, 0, 7); ctx.stroke(); }
}

function drawChair(x, dir) {
  ctx.save(); ctx.translate(x, 0); ctx.scale(dir, 1);
  ctx.fillStyle = PAL.woodD; ctx.fillRect(-34, 476, 68, 10);
  ctx.fillStyle = PAL.woodDD; ctx.fillRect(-30, 486, 7, 54); ctx.fillRect(23, 486, 7, 54);
  ctx.fillRect(-34, 380, 8, 100); ctx.fillStyle = PAL.woodD; ctx.fillRect(-34, 392, 8, 14); ctx.fillRect(-34, 420, 8, 6);
  ctx.restore();
}

/** 照片牆：五張照片，排好前會歪斜錯位 */
function drawPhotoWall(R, t) {
  ctx.fillStyle = '#B38655'; ctx.fillRect(420, 112, 300, 4);
  for (let i = 0; i < 5; i++) {
    const order = R.wallSolved ? i : R.wallMess[i];
    const x = 440 + i * 56, y = 150 + (R.wallSolved ? 0 : ((i * 37) % 3 - 1) * 14), rot = R.wallSolved ? 0 : ((i * 53) % 5 - 2) * 0.09;
    ctx.save(); ctx.translate(x + 22, y + 30); ctx.rotate(rot);
    ctx.strokeStyle = '#8C6A4A'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, -46); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-24, -30, 48, 60);
    const src = STORY3.puzzles.timeline[order].img, im = src && photoImg(src);
    if (im && im.complete && im.naturalWidth) { const r = Math.max(42 / im.naturalWidth, 46 / im.naturalHeight), iw = im.naturalWidth * r, ih = im.naturalHeight * r; ctx.save(); ctx.beginPath(); ctx.rect(-21, -27, 42, 46); ctx.clip(); ctx.drawImage(im, -iw / 2, -4 - ih / 2, iw, ih); ctx.restore(); }
    else drawTimelinePhoto(0, -4, 0.42, order);
    ctx.restore();
  }
  if (R.wallSolved) { ctx.strokeStyle = 'rgba(255,210,122,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(440, 220); ctx.lineTo(704, 220); ctx.stroke(); }
}

/** 真實照片的快取（story3.js 的 timeline 填了 img 時才會用到） */
const PHOTO_IMGS = {};
function photoImg(src) { if (!PHOTO_IMGS[src]) { const im = new Image(); im.src = src; PHOTO_IMGS[src] = im; } return PHOTO_IMGS[src]; }
/**
 * 五個實驗室瞬間的小插圖：k=0..4 從小三到高一科展（個子一張比一張高）；s 縮放，畫在 -48..48 × -50..50。
 * 0 小三：小學制服、塑膠杯的紫高麗菜汁＋半顆檸檬　1 小六：畢旅帽、護目鏡、彩色火焰演示台
 * 2 國二：運動服、排水集氣瓶＋實驗單　3 高一：制服外的實驗衣、微量滴定管、社團攤位　4 高一：最高、數據海報＋獎狀
 */
function drawTimelinePhoto(x, y, s, k) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const bgs = ['#F6E7C9', '#26335A', '#DCEBF2', '#E5D6F2', '#F8E4B0'];
  ctx.fillStyle = bgs[k]; ctx.fillRect(-48, -50, 96, 100);
  if (k === 0) { ctx.fillStyle = '#E8D2A6'; ctx.fillRect(-48, 30, 96, 20); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(14, -40, 26, 20); ctx.fillStyle = '#BFD8EC'; ctx.fillRect(16, -38, 22, 16); } // 廚房的流理台與小窗
  if (k === 3) { ctx.fillStyle = '#9B59B6'; ctx.fillRect(-48, -50, 96, 14); ctx.fillStyle = '#FFFFFF'; ctx.font = `bold 11px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('化學社', 0, -43); } // 招生攤位的布條
  const hgt = [42, 52, 62, 70, 78][k], top = 46 - hgt * 0.55, hx = -21;
  const uni = ['#FFFFFF', '#5B7FB8', '#3E8C5E', '#2F4677', '#2F4677'][k];
  // 身體（小學是白上衣紅領巾、國中是綠運動服、高中是深藍制服；高一社團外面再套白色實驗衣）
  ctx.fillStyle = uni; rr(hx - 11, top, 22, hgt * 0.55, 6); ctx.fill();
  if (k === 0) { ctx.strokeStyle = '#C9C2B0'; ctx.lineWidth = 1.5; rr(hx - 11, top, 22, hgt * 0.55, 6); ctx.stroke(); poly([[hx - 5, top + 2], [hx + 5, top + 2], [hx, top + 9]], '#E8564A'); }
  if (k === 2) { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(hx - 11, top + 8, 22, 3); }
  if (k === 3) { ctx.fillStyle = '#FFFFFF'; rr(hx - 13, top, 9, hgt * 0.55, 3); ctx.fill(); rr(hx + 4, top, 9, hgt * 0.55, 3); ctx.fill(); }
  ctx.fillStyle = PAL.skin; ctx.beginPath(); ctx.arc(hx, top - 12, 12, 0, 7); ctx.fill();
  ctx.fillStyle = PAL.hair; ctx.beginPath(); ctx.arc(hx, top - 16, 12, Math.PI, 0); ctx.fill();
  if (k === 1) { // 畢旅帽＋護目鏡
    ctx.fillStyle = '#F2C230'; ctx.beginPath(); ctx.arc(hx, top - 18, 12, Math.PI, 0); ctx.fill(); ctx.fillRect(hx - 2, top - 20, 18, 4);
    ctx.fillStyle = 'rgba(140,200,240,0.85)'; rr(hx - 10, top - 15, 20, 7, 3); ctx.fill(); ctx.strokeStyle = '#2F4677'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  if (k === 0) { // 塑膠杯（紫高麗菜汁滴到檸檬水變粉紅）＋半顆檸檬
    poly([[4, 6], [26, 6], [23, 34], [7, 34]], 'rgba(255,255,255,0.75)', '#9AA6AE', 1.5); poly([[6, 16], [24, 16], [23, 34], [7, 34]], '#D94A6A');
    ctx.fillStyle = '#F2D84A'; ctx.beginPath(); ctx.arc(36, 34, 9, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#FFF6B0'; ctx.beginPath(); ctx.arc(36, 34, 6, Math.PI, 0); ctx.fill();
  }
  if (k === 1) { // 演示台上的彩色火焰
    ctx.fillStyle = '#8FA3C0'; ctx.fillRect(4, 26, 40, 20); ctx.fillStyle = '#5A6280'; ctx.fillRect(20, 14, 8, 12);
    [['#E8564A', 0, 26], ['#3BB273', 6, 20], ['#9B4DCA', 12, 14]].forEach(([c, dx, h]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(14 + dx, 14); ctx.quadraticCurveTo(10 + dx, 14 - h * 0.5, 17 + dx, 14 - h); ctx.quadraticCurveTo(24 + dx, 14 - h * 0.5, 20 + dx, 14); ctx.closePath(); ctx.fill(); });
  }
  if (k === 2) { // 排水集氣：水槽裡倒放的集氣瓶，冒著泡泡；旁邊一張實驗單
    ctx.fillStyle = 'rgba(120,180,220,0.6)'; ctx.fillRect(2, 22, 42, 22); ctx.strokeStyle = '#5A6280'; ctx.lineWidth = 2; ctx.strokeRect(2, 22, 42, 22);
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; rr(14, -6, 18, 40, 4); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(120,180,220,0.6)'; ctx.fillRect(15, 12, 16, 21);
    ctx.fillStyle = '#FFFFFF'; [[22, 8, 2.5], [25, 2, 2], [20, -1, 1.6]].forEach(([bx, by, r]) => { ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill(); });
    ctx.save(); ctx.translate(-40, 30); ctx.rotate(-0.12); ctx.fillStyle = '#FFFBF2'; ctx.fillRect(0, 0, 16, 18); ctx.fillStyle = '#C9C2B0'; ctx.fillRect(2, 4, 12, 2); ctx.fillRect(2, 9, 10, 2); ctx.restore();
  }
  if (k === 3) { // 鐵架上的微量滴定管與錐形瓶，攤位的桌子
    ctx.fillStyle = '#F7EFD9'; ctx.fillRect(-2, 30, 50, 16); ctx.fillStyle = '#5A6280'; ctx.fillRect(34, -30, 3, 60); ctx.fillRect(24, -20, 14, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(22, -28, 5, 40); ctx.strokeStyle = '#5A6280'; ctx.lineWidth = 1; ctx.strokeRect(22, -28, 5, 40); ctx.fillStyle = '#9B4DCA'; ctx.fillRect(23, -8, 3, 19);
    poly([[18, 16], [30, 16], [30, 20], [38, 30], [10, 30], [18, 20]], '#1FA69A', '#5A6280', 1.5);
  }
  if (k === 4) { // 數據海報（變色範圍的長條圖）＋獎狀
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(2, -40, 42, 46); ctx.strokeStyle = '#8C6A4A'; ctx.lineWidth = 1.5; ctx.strokeRect(2, -40, 42, 46);
    ['#D94A6A', '#9B4DCA', '#5B5FC7', '#1FA69A', '#A8C256'].forEach((c, i) => { const h = [10, 16, 22, 30, 18][i]; ctx.fillStyle = c; ctx.fillRect(7 + i * 7, 2 - h, 5, h); });
    ctx.fillStyle = '#FFFBF2'; ctx.fillRect(4, 14, 30, 22); ctx.strokeStyle = '#C9A43B'; ctx.lineWidth = 2.5; ctx.strokeRect(6, 16, 26, 18); star5(19, 25, 5, '#F2C230');
  }
  ctx.restore();
}
/** 劇情 3 月曆縮圖的標記圈（讀 story3.js 的 calendar，和打開的月曆一致）。畫在已經移到月曆中心的座標裡 */
function calendarMarks3() {
  const C = STORY3.puzzles.calendar, cell = d => { const i = C.firstWeekday + d - 1; return [-50 + (i % 7) * 16.5, -38 + Math.floor(i / 7) * 21]; };
  if (C.today) { const [cx, cy] = cell(C.today); ctx.fillStyle = 'rgba(242,194,48,0.45)'; ctx.fillRect(cx - 7, cy - 7, 14, 14); }
  C.marks.forEach(m => { const [cx, cy] = cell(m.day); ctx.strokeStyle = m.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, 7); ctx.stroke(); });
}
/** 劇情 3 櫃子上的社團實驗盒與燒杯。ink＝描邊（強化版美術才有） */
function labKit3(R, ink) {
  const o = (w) => { if (ink) { ctx.strokeStyle = '#3A3340'; ctx.lineWidth = w; ctx.stroke(); } };
  // 實驗盒：白底藍蓋，貼著燒瓶圖案和「化學社」
  ctx.beginPath(); ctx.roundRect(1048, 262, 40, 32, 3); ctx.fillStyle = '#F4F1EA'; ctx.fill(); o(1.3);
  ctx.beginPath(); ctx.roundRect(1046, 256, 44, 9, 2); ctx.fillStyle = '#4F7CB8'; ctx.fill(); o(1.2);
  ctx.fillStyle = '#4F7CB8'; ctx.font = `bold 8px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('化學社', 1068, 286);
  ctx.beginPath(); ctx.moveTo(1065, 268); ctx.lineTo(1071, 268); ctx.lineTo(1071, 272); ctx.lineTo(1075, 280); ctx.lineTo(1061, 280); ctx.lineTo(1065, 272); ctx.closePath(); ctx.fillStyle = '#9B4DCA'; ctx.fill();
  // 燒杯：一開始是紫高麗菜汁（桃紅，偏酸），調好後是湖水藍綠
  const c = R.titrationDone ? STORY3.puzzles.titration.card.color : STORY3.puzzles.titration.bands[0].color;
  ctx.beginPath(); ctx.moveTo(1097, 278); ctx.lineTo(1098, 292); ctx.lineTo(1118, 292); ctx.lineTo(1119, 278); ctx.closePath(); ctx.fillStyle = c; ctx.fill();
  ctx.beginPath(); ctx.moveTo(1095, 266); ctx.lineTo(1097, 293); ctx.lineTo(1119, 293); ctx.lineTo(1121, 266); ctx.fillStyle = 'rgba(235,245,250,0.3)'; ctx.fill(); ctx.strokeStyle = ink ? '#3A3340' : '#7A8590'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(1100, 270, 2, 18);
}
/** 劇情 3 桌上的修課路徑圖：排好前是只剩標題、留著膠帶痕的空白頁；排好後是五色的整張路徑圖 */
function roadmap3(R, ink) {
  ctx.save(); ctx.translate(630, 420); ctx.rotate(-0.05);
  ctx.beginPath(); ctx.roundRect(-36, -12, 72, 18, 2); ctx.fillStyle = '#FFFDF6'; ctx.fill(); if (ink) { ctx.strokeStyle = '#3A3340'; ctx.lineWidth = 1.2; ctx.stroke(); } else { ctx.strokeStyle = '#C9BFA8'; ctx.lineWidth = 1; ctx.stroke(); }
  if (R.bookSolved) {
    ['#4F7CB8', '#4F7CB8', '#1D9E75', '#1D9E75', '#B5862D'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(-33 + i * 13.4, -9, 11, 4); ctx.fillStyle = 'rgba(90,98,128,0.35)'; ctx.fillRect(-33 + i * 13.4, -3, 11, 2); });
    ctx.strokeStyle = '#E8564A'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, -2, 22, 5, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#FFE27A'; ctx.fillRect(4, 0, 14, 5);
  } else {
    ctx.fillStyle = '#4F7CB8'; ctx.fillRect(-28, -9, 34, 4); // 標題
    ctx.fillStyle = 'rgba(240,220,140,0.75)'; ctx.fillRect(-36, -13, 9, 5); ctx.fillRect(27, -13, 9, 5); ctx.fillRect(-36, 2, 9, 5); ctx.fillRect(27, 2, 9, 5); // 殘留的膠帶
  }
  ctx.restore();
}
/** 社團合照縮圖 */
function drawGroupPhotoMini(x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const cols = ['#E86A5A', '#2F4677', '#5DCAA5', '#F2C230', '#9B59B6'];
  for (let i = 0; i < 5; i++) {
    const px = -36 + i * 18;
    ctx.fillStyle = '#FFFFFF'; rr(px - 7, 4, 14, 22, 4); ctx.fill();
    ctx.fillStyle = PAL.skin; ctx.beginPath(); ctx.arc(px, -4, 7, 0, 7); ctx.fill();
    ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.arc(px, -7, 7, Math.PI, 0); ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------
// 對質：鏡頭拉近、心門、背景隨心門變亮變暗
function drawHeartDoor(x, y, open, max, t, pulse = 0) {
  if (CONF_BASE) { const b = CONF_BASE; CONF_BASE = null; ctx.save(); ctx.setTransform(b); try { drawHeartDoor(x, y, open, max, t, pulse); } finally { ctx.restore(); CONF_BASE = b; } return; }
  const w = 96, h = 150, seg = h / max;
  ctx.save(); ctx.translate(x, y);
  // 門框
  ctx.fillStyle = '#3B2B25'; rr(-w / 2 - 10, -h - 10, w + 20, h + 14, 8); ctx.fill();
  // 門後的光（打開的格子透出來）
  ctx.fillStyle = '#FFF1C8'; ctx.fillRect(-w / 2, -h, w, h);
  glow(0, -h / 2, 120, 0.25 + 0.5 * (open / max));
  // 門板：每一格依開合狀態變窄
  for (let i = 0; i < max; i++) {
    const top = -h + (max - 1 - i) * seg, isOpen = i < open;
    const k = isOpen ? 0.42 : 1;
    const pts = [[-w / 2, top + 1], [-w / 2 + w * k, top + 1 + (isOpen ? 4 : 0)], [-w / 2 + w * k, top + seg - 1 - (isOpen ? 4 : 0)], [-w / 2, top + seg - 1]];
    poly(pts, isOpen ? '#B07E50' : '#4A3A6A', isOpen ? '#8C6A4A' : '#2E2448', 2);
    if (!isOpen) { ctx.fillStyle = '#5A4A7E'; ctx.fillRect(-w / 2 + 10, top + 6, w - 20, seg - 12); }
  }
  // 門把＋心形
  ctx.fillStyle = '#E8C27A'; ctx.beginPath(); ctx.arc(w / 2 - 14, -h / 2, 5, 0, 7); ctx.fill();
  const hs = 1 + pulse * 0.25;
  ctx.save(); ctx.translate(0, -h - 26); ctx.scale(hs, hs);
  ctx.fillStyle = open > 0 ? '#E8786E' : '#6E6878';
  ctx.beginPath(); ctx.moveTo(0, 8); ctx.bezierCurveTo(-16, -4, -9, -16, 0, -8); ctx.bezierCurveTo(9, -16, 16, -4, 0, 8); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#FFFBF2'; ctx.font = `bold 15px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`心門 ${open}/${max}`, 0, 22);
  ctx.restore();
}

/** 對質鏡頭外層的座標（心門要畫在鏡頭外，不跟著放大） */
let CONF_BASE = null;
/**
 * 對質的鏡頭：心門關得越多，鏡頭越慢慢推近、往家人那邊靠；打開時再退回來一點。
 * 沒有晃動，只是很慢的推拉。減少動態效果時直接切到目標（不推）。
 */
function confCam(C, t) {
  const p = (C.max - C.open) / C.max, tz = 1 + tune.conf_push * (0.4 + 0.6 * p), tx = W / 2 + (p - 0.3) * 140, ty = 400;
  if (!C.cam) C.cam = { z: 1, x: W / 2, y: ty, t };
  const k = RM() ? 1 : 1 - Math.exp(-tune.conf_cam_speed * Math.max(0, Math.min(0.1, t - C.cam.t)));
  C.cam.z += (tz - C.cam.z) * k; C.cam.x += (tx - C.cam.x) * k; C.cam.y = ty; C.cam.t = t;
  return C.cam;
}
function drawConfront(C, R, t) {
  const cam = confCam(C, t);
  ctx.save(); CONF_BASE = ctx.getTransform();
  ctx.translate(cam.x, cam.y); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
  try { drawConfrontScene(C, R, t); } finally { ctx.restore(); CONF_BASE = null; }
}
function drawConfrontScene(C, R, t) {
  if (ST.confrontStyle === 'table') { drawDinner(C, t); return; }
  if (ST.confrontStyle === 'cut') { drawLiving(C, t); return; }
  const z = C.zoom;
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2 - C.panX, -H / 2 + 40);
  // 用房間當背景
  const keep = { dadAlpha: R.dadAlpha, hero: R.hero, cat: R.cat };
  R.dadAlpha = 0; R.hero = { x: -999, dir: 1 }; R.cat = { x: -999, dir: 1 };
  drawRoom(R, t);
  Object.assign(R, keep);
  ctx.restore();
  // 背景隨心門明暗
  const closed = C.max - C.open;
  ctx.fillStyle = `rgba(12,14,36,${0.25 + closed * tune.mood_dim_per_close})`; ctx.fillRect(0, 0, W, H);
  glow(820, 360, 420, 0.06 * C.open);
  // 人物（放大）。劇情 2 的爸爸在筆電視訊裡
  drawHero(360, 560, 1.55, 1, 0, C.heroFace);
  if (ST.confrontStyle === 'video') drawVideoDad(840, 372, C.dadFace, t);
  else drawDad(840, 560, 1.6, -1, C.dadFace, false);
  drawCat(262, 560, 1, 1, t, true);
  drawHeartDoor(1060, 300, C.open, C.max, t, C.pulse);
}

/** 對質時放大的筆電：螢幕裡是視訊中的爸爸 */
function drawVideoDad(cx, cy, face, t) {
  const w = 360, h = 230;
  ctx.fillStyle = '#3A3F4E'; rr(cx - w / 2 - 14, cy - h / 2 - 14, w + 28, h + 28, 14); ctx.fill();
  ctx.fillStyle = '#2B3A5E'; ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
  ctx.save(); ctx.beginPath(); ctx.rect(cx - w / 2, cy - h / 2, w, h); ctx.clip();
  ctx.fillStyle = '#E9DCC4'; ctx.fillRect(cx - w / 2, cy - h / 2, w, h); // 爸爸那邊的客廳
  ctx.fillStyle = '#C9B48E'; ctx.fillRect(cx - w / 2, cy + 40, w, 80);
  ctx.fillStyle = '#8C6A4A'; ctx.fillRect(cx + 90, cy - 90, 60, 80); ctx.fillStyle = '#BCD9EE'; ctx.fillRect(cx + 96, cy - 84, 48, 60);
  drawDad(cx, cy + 300, 1.9, -1, face, false);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(cx - w / 2, cy - h / 2, w, 30);
  ctx.fillStyle = '#E8564A'; ctx.beginPath(); ctx.arc(cx - w / 2 + 18, cy - h / 2 + 15, 5, 0, 7); ctx.fill();
  ctx.fillStyle = '#FFFBF2'; ctx.font = `14px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('視訊通話中', cx - w / 2 + 30, cy - h / 2 + 15);
  ctx.fillStyle = '#4A5062'; poly([[cx - w / 2 - 40, cy + h / 2 + 14], [cx + w / 2 + 40, cy + h / 2 + 14], [cx + w / 2 + 60, cy + h / 2 + 34], [cx - w / 2 - 60, cy + h / 2 + 34]], '#4A5062');
}

// ---------------------------------------------------------------------------------------------
// 標題畫面背景：小城縮影
function drawTitleBack(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#121A36'); g.addColorStop(1, '#22305C');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { const tw = 0.5 + 0.5 * Math.sin(t * 1.3 + i); ctx.fillStyle = `rgba(246,231,184,${0.2 + 0.5 * tw})`; ctx.fillRect((i * 197) % W, (i * 113) % 360, 2, 2); }
  ctx.fillStyle = '#F6E7B8'; ctx.beginPath(); ctx.arc(1080, 110, 34, 0, 7); ctx.fill();
  ctx.fillStyle = '#121A36'; ctx.beginPath(); ctx.arc(1096, 99, 31, 0, 7); ctx.fill();
  // 城市剪影與窗
  for (let i = 0; i < 11; i++) {
    const bx = 30 + i * 118, bh = 170 + ((i * 53) % 150), by = 720 - bh;
    ctx.fillStyle = i % 2 ? '#2C3A6B' : '#34457A'; ctx.fillRect(bx, by, 100, bh);
    for (let r = 0; r < Math.floor(bh / 40) - 1; r++) for (let c = 0; c < 3; c++) {
      const lit = ((i * 7 + r * 3 + c) % 9) === 0, special = (i === 5 && r === 1 && c === 1);
      ctx.fillStyle = special ? `rgba(255,210,122,${0.5 + 0.5 * Math.sin(t * 3)})` : lit ? '#E8B860' : '#44558A';
      ctx.fillRect(bx + 14 + c * 28, by + 20 + r * 40, 16, 20);
      if (special) glow(bx + 50, by + 70, 50, 0.3 + 0.2 * Math.sin(t * 3));
    }
  }
  ctx.fillStyle = 'rgba(10,14,40,0.45)'; ctx.fillRect(0, 0, W, H);
}
