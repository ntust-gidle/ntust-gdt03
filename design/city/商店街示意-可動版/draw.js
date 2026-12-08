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
function glow(x, y, r, a, col = '255,210,122') {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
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
function drawHero(x, y, s = 1, dir = 1, walk = 0, face = 'calm') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s);
  const sw = Math.sin(walk) * 8;
  // 影子
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(0, 0, 26, 6, 0, 0, Math.PI * 2); ctx.fill();
  // 腿（深藍長褲）
  ctx.strokeStyle = PAL.navy; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-5, -46); ctx.lineTo(-5 + sw, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -46); ctx.lineTo(6 - sw, -6); ctx.stroke();
  // 鞋
  ctx.fillStyle = '#F5F5F0';
  rr(-12 + sw, -8, 16, 8, 3); ctx.fill(); rr(-1 - sw, -8, 16, 8, 3); ctx.fill();
  // 身體（白襯衫＋領帶色條）
  ctx.fillStyle = PAL.shirt; rr(-16, -96, 32, 54, 10); ctx.fill();
  ctx.strokeStyle = '#D8DCE6'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = PAL.navy; ctx.fillRect(-3, -92, 6, 22);
  // 手臂
  ctx.strokeStyle = PAL.shirt; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(-14, -88); ctx.lineTo(-18 - sw * 0.6, -54); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -88); ctx.lineTo(18 + sw * 0.6, -54); ctx.stroke();
  ctx.fillStyle = PAL.skin;
  ctx.beginPath(); ctx.arc(-18 - sw * 0.6, -51, 5, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(18 + sw * 0.6, -51, 5, 0, 7); ctx.fill();
  // 頭
  ctx.fillStyle = PAL.skin; ctx.beginPath(); ctx.arc(0, -122, 26, 0, Math.PI * 2); ctx.fill();
  // 短髮（瀏海）
  ctx.fillStyle = PAL.hair; ctx.beginPath();
  ctx.moveTo(-27, -120); ctx.quadraticCurveTo(-28, -152, 0, -151); ctx.quadraticCurveTo(28, -152, 27, -122);
  ctx.quadraticCurveTo(14, -136, 2, -132); ctx.quadraticCurveTo(-10, -138, -27, -120); ctx.fill();
  // 臉
  drawFace(0, -118, face, '#2A1E1A');
  ctx.restore();
}

/** 爸爸。face: stern 嚴肅 / defensive 防衛 / soft 軟化 / neutral；seated 坐著 */
function drawDad(x, y, s = 1, dir = -1, face = 'stern', seated = false, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(s * dir, s);
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(0, 0, 32, 7, 0, 0, Math.PI * 2); ctx.fill();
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
function drawFace(x, y, face, col, dad = false) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  const ey = dad ? -5 : -4;
  ctx.beginPath(); ctx.arc(-12, ey, 2.6, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(12, ey, 2.6, 0, 7); ctx.fill();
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
function drawCat(x, y, s = 1, dir = 1, t = 0, sit = true, walk = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s);
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(0, 0, 24, 5, 0, 0, Math.PI * 2); ctx.fill();
  // 尾巴
  ctx.strokeStyle = PAL.cat; ctx.lineWidth = 7; ctx.lineCap = 'round';
  const wag = Math.sin(t * 2.2) * 8;
  ctx.beginPath(); ctx.moveTo(-14, -8); ctx.quadraticCurveTo(-34, -12 + wag, -30, -36 + wag); ctx.stroke();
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
  // 頭
  const hx = sit ? 4 : 20, hy = sit ? -42 : -26;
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
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------
// 等角小城
const ISO = { hw: 40, hh: 20 };
let camX = 0, camY = 0;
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
  poly([P(0, 0), P(w, 0), P(w, h), P(0, h)], b.colL || PAL.bldL);
  poly([Q(0, 0), Q(d, 0), Q(d, h), Q(0, h)], b.colR || PAL.bldR);
  poly([iso(gx, gy0, h), iso(gx1, gy0, h), iso(gx1, gy1, h), iso(gx, gy1, h)], PAL.roof);
  // 屋頂矮牆與水塔
  ctx.strokeStyle = '#5A6CA8'; ctx.lineWidth = 2;
  poly([iso(gx, gy0, h + 6), iso(gx1, gy0, h + 6), iso(gx1, gy1, h + 6), iso(gx, gy1, h + 6)], null, '#5A6CA8', 2);
  if (b.tank) {
    const [tx, ty] = iso(gx + w * 0.35, gy0 + d * 0.4, h);
    ctx.fillStyle = '#5F6E9E'; ctx.fillRect(tx - 10, ty - 26, 20, 22); ctx.fillStyle = '#6E7DB0'; ctx.beginPath(); ctx.ellipse(tx, ty - 26, 10, 4, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#4A5786'; ctx.beginPath(); ctx.moveTo(tx - 8, ty - 4); ctx.lineTo(tx - 8, ty + 4); ctx.moveTo(tx + 8, ty - 4); ctx.lineTo(tx + 8, ty + 4); ctx.stroke();
  }
  // 一般窗戶（有些亮著）
  const rows = Math.floor((h - 70) / 36);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < 3; c++) {
      if (r === b.storyRow && c === 1) continue;
      const u0 = 0.35 + c * 0.9, z0 = 70 + r * 36, lit = b.lit[(r * 3 + c) % b.lit.length];
      poly([P(u0, z0), P(u0 + 0.5, z0), P(u0 + 0.5, z0 + 22), P(u0, z0 + 22)], lit ? '#E8B860' : PAL.winDark);
    }
    for (let c = 0; c < 3; c++) {
      const v0 = 0.35 + c * 0.9, z0 = 70 + r * 36, lit = b.lit[(r * 3 + c + 1) % b.lit.length];
      poly([Q(v0, z0), Q(v0 + 0.5, z0), Q(v0 + 0.5, z0 + 22), Q(v0, z0 + 22)], lit ? '#D9A856' : '#3D4D80');
    }
  }
  // 故事之窗（大窗）：暗、閃爍或點亮
  const u0 = w / 2 - 0.62, u1 = w / 2 + 0.62, z0 = 70 + b.storyRow * 36 - 10, z1 = z0 + 42;
  const winPts = [P(u0, z0), P(u1, z0), P(u1, z1), P(u0, z1)];
  let col = '#3B4A7A';
  if (litAmt > 0) col = `rgb(${Math.round(59 + (255 - 59) * litAmt)},${Math.round(74 + (214 - 74) * litAmt)},${Math.round(122 + (130 - 122) * litAmt)})`;
  poly(winPts, col, '#22305A', 2.5);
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
    ctx.strokeStyle = '#22305A'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(m1[0], m1[1]); ctx.lineTo(m2[0], m2[1]); ctx.moveTo(h1[0], h1[1]); ctx.lineTo(h2[0], h2[1]); ctx.stroke();
  }
  // 窗台花箱
  poly([P(u0 - 0.05, z0 - 4), P(u1 + 0.05, z0 - 4), P(u1 + 0.05, z0), P(u0 - 0.05, z0)], '#22305A');
  // 門與門燈
  const du0 = w / 2 - 0.32, du1 = w / 2 + 0.32;
  poly([P(du0, 0), P(du1, 0), P(du1, 48), P(du0, 48)], '#22305A');
  poly([P(du0 + 0.05, 0), P(du1 - 0.05, 0), P(du1 - 0.05, 44), P(du0 + 0.05, 44)], b.story ? '#7A5536' : '#3A3550');
  const [lx, ly] = P(du1 + 0.12, 56);
  ctx.fillStyle = PAL.lamp; ctx.beginPath(); ctx.arc(lx, ly, 3, 0, 7); ctx.fill(); glow(lx, ly, 22, 0.35);
  // 招牌（劇情編號）
  const [sx, sy] = P(w / 2, 62);
  ctx.fillStyle = '#F3E6CF'; ctx.font = `bold 13px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(b.label, sx, sy);
}

/** 一盞等角路燈 */
function drawLamp(gx, gy, t) {
  const [x, y] = iso(gx, gy);
  ctx.strokeStyle = '#1A2244'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 86); ctx.quadraticCurveTo(x, y - 96, x + 10, y - 96); ctx.stroke();
  ctx.fillStyle = '#1A2244'; poly([[x + 4, y - 98], [x + 18, y - 98], [x + 14, y - 90], [x + 8, y - 90]], '#1A2244');
  ctx.fillStyle = PAL.lamp; ctx.beginPath(); ctx.arc(x + 11, y - 88, 3.5, 0, 7); ctx.fill();
  glow(x + 11, y - 88, 34, 0.4);
  ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = PAL.lamp;
  ctx.beginPath(); ctx.ellipse(x + 8, y, 40, 16, 0, 0, 7); ctx.fill(); ctx.restore();
}
/** 一棵等角的樹 */
function drawTree(gx, gy, t) {
  const [x, y] = iso(gx, gy), sway = Math.sin(t * 0.8 + gx) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x, y, 22, 9, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#3A2E3A'; ctx.fillRect(x - 4, y - 34, 8, 34);
  ctx.fillStyle = '#25456A'; ctx.beginPath(); ctx.arc(x + sway, y - 50, 24, 0, 7); ctx.fill();
  ctx.fillStyle = '#2E5580'; ctx.beginPath(); ctx.arc(x - 9 + sway, y - 58, 15, 0, 7); ctx.arc(x + 11 + sway, y - 46, 14, 0, 7); ctx.fill();
  ctx.fillStyle = '#3B6A96'; ctx.beginPath(); ctx.arc(x - 5 + sway, y - 64, 7, 0, 7); ctx.fill();
}
/** 長椅 */
function drawBench(gx, gy) {
  const a = iso(gx, gy, 14), b = iso(gx + 1.2, gy, 14), c = iso(gx + 1.2, gy + 0.35, 14), d = iso(gx, gy + 0.35, 14);
  poly([a, b, c, d], '#6E5238');
  poly([iso(gx, gy, 14), iso(gx + 1.2, gy, 14), iso(gx + 1.2, gy, 30), iso(gx, gy, 30)], '#7C5E42');
  ctx.strokeStyle = '#2A2440'; ctx.lineWidth = 3;
  [[gx + 0.1, gy + 0.3], [gx + 1.1, gy + 0.3]].forEach(([u, v]) => { const p = iso(u, v, 0), q = iso(u, v, 14); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); });
}

/** 整個小城。T 為小城狀態 */
function drawTown(T, t) {
  // 天空：夜色，依點亮的窗變淡
  const lift = T.lift;
  const top = mixCol([18, 26, 54], [70, 92, 150], lift), bot = mixCol([34, 46, 92], [120, 132, 176], lift);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgb(${top})`); g.addColorStop(1, `rgb(${bot})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // 星星與月亮（螢幕座標，不隨鏡頭）
  for (let i = 0; i < 70; i++) {
    const sx = (i * 197) % W, sy = (i * 113) % 300, tw = 0.5 + 0.5 * Math.sin(t * 1.3 + i);
    ctx.fillStyle = `rgba(246,231,184,${(0.25 + 0.5 * tw) * (1 - lift)})`; ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.fillStyle = '#F6E7B8'; ctx.beginPath(); ctx.arc(1120, 90, 30, 0, 7); ctx.fill();
  ctx.fillStyle = `rgb(${top})`; ctx.beginPath(); ctx.arc(1134, 80, 27, 0, 7); ctx.fill();
  // 遠方剪影
  ctx.fillStyle = `rgba(20,28,60,${0.8 - lift * 0.4})`;
  for (let i = 0; i < 14; i++) { const bx = i * 100 - ((camX * 0.2) % 100), bh = 60 + ((i * 37) % 70); ctx.fillRect(bx, 330 - bh, 70, bh + 200); }
  // 地面：人行道＋石板街
  for (let gy = -1; gy < 6; gy++) for (let gx = -2; gx < 25; gx++) {
    const c = gy < 0 ? '#46527F' : ((gx + gy) % 2 ? PAL.stone : PAL.stone2);
    poly([iso(gx, gy), iso(gx + 1, gy), iso(gx + 1, gy + 1), iso(gx, gy + 1)], c, 'rgba(20,28,60,0.35)', 1);
  }
  // 人行道邊緣
  poly([iso(-2, 0), iso(25, 0), iso(25, 0.12), iso(-2, 0.12)], '#5A6694');
  // 窗光沿街擴散（招牌效果）
  for (const b of T.buildings) {
    const L = T.litAmt[b.id] || 0;
    if (L <= 0) continue;
    const spread = T.spread[b.id] == null ? 1 : T.spread[b.id];
    const [dx, dy] = iso(b.gx + b.w / 2, b.gy0 + b.d + 0.4);
    glow(dx, dy, 120 * L, 0.32 * L);
    for (let k = 1; k <= 6; k++) {
      const f = Math.min(1, Math.max(0, spread * 7 - k));
      if (f <= 0) continue;
      for (const side of [-1, 1]) {
        const [px, py] = iso(b.gx + b.w / 2 + side * k * 1.6, b.gy0 + b.d + 1.6 + k * 0.25);
        glow(px, py, 110 * f, 0.26 * f);
      }
    }
  }
  // 大樓
  for (const b of T.buildings) drawBuilding(b, T.litAmt[b.id] || 0, b.story && !T.litAmt[b.id] ? 0.5 + 0.5 * Math.sin(t * 3.2) : 0);
  // 故事之窗旁的三顆星
  for (const b of T.buildings) if (b.story) {
    const [sx, sy] = iso(b.gx + b.w + 0.2, b.gy0 + b.d, 70 + b.storyRow * 36 + 30);
    for (let i = 0; i < 3; i++) star5(sx + 8 + i * 18, sy - 8, 7, T.stars[i] ? PAL.lamp : 'rgba(255,255,255,0.08)', T.stars[i] ? '#B5862D' : 'rgba(255,255,255,0.5)');
  }
  // 還沒亮的故事之窗：門上方跳動的光標
  for (const b of T.buildings) if (b.story && !T.litAmt[b.id]) {
    const [mx, my] = iso(b.gx + b.w / 2, b.gy0 + b.d, 92 + Math.sin(t * 4) * 6);
    glow(mx, my, 26, 0.5);
    poly([[mx - 10, my - 12], [mx + 10, my - 12], [mx, my + 4]], PAL.lamp, '#B5862D', 2);
  }
  // 夜色遮罩
  ctx.fillStyle = `rgba(10,14,40,${Math.max(0, 0.32 - lift * 0.5)})`; ctx.fillRect(0, 0, W, H);
  // 前景：依深度排序
  const items = [];
  T.props.forEach(p => items.push({ d: p.gx + p.gy, f: () => p.kind === 'lamp' ? drawLamp(p.gx, p.gy, t) : p.kind === 'tree' ? drawTree(p.gx, p.gy, t) : drawBench(p.gx, p.gy) }));
  items.push({ d: T.cat.gx + T.cat.gy, f: () => { const [x, y] = iso(T.cat.gx, T.cat.gy); drawCat(x, y, 0.62, T.cat.dir, t, !T.cat.moving, T.cat.walk); } });
  items.push({ d: T.p.gx + T.p.gy, f: () => { const [x, y] = iso(T.p.gx, T.p.gy); drawHero(x, y, 0.5, T.p.dir, T.p.moving ? T.p.walk : 0); } });
  items.sort((a, b) => a.d - b.d).forEach(i => i.f());
  // 點擊目標
  if (T.target) {
    const [x, y] = iso(T.target[0], T.target[1]);
    ctx.strokeStyle = 'rgba(255,210,122,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y, 16 + Math.sin(t * 6) * 3, 7, 0, 0, 7); ctx.stroke();
  }
  // 門前提示
  if (T.nearDoor) {
    const b = T.nearDoor, [x, y] = iso(b.gx + b.w / 2, b.gy0 + b.d, 120);
    const msg = b.story ? (T.litAmt[b.id] ? '再進去一次（Enter）' : '進去（Enter）') : '之後開放';
    ctx.font = `bold 18px ${FONT}`; const tw = ctx.measureText(msg).width + 28;
    ctx.fillStyle = 'rgba(255,251,242,0.95)'; rr(x - tw / 2, y - 18, tw, 36, 18); ctx.fill();
    poly([[x - 7, y + 17], [x + 7, y + 17], [x, y + 26]], 'rgba(255,251,242,0.95)');
    ctx.fillStyle = PAL.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(msg, x, y);
  }
}
function mixCol(a, b, f) { return a.map((v, i) => Math.round(v + (b[i] - v) * f)).join(','); }

// ---------------------------------------------------------------------------------------------
// 房間：側面剖開的餐桌（劇情 3）
const ROOM = { floorY: 600, wallTop: 70, wallBot: 540 };
/** 房間的可點物件（邏輯座標的方框） */
const HOTSPOTS = [
  { id: 'door', x: 70, y: 300, w: 100, h: 240, walk: 150 },
  { id: 'window', x: 220, y: 130, w: 160, h: 170, walk: 300 },
  { id: 'frag_sill', x: 330, y: 296, w: 34, h: 22, walk: 340, frag: true },
  { id: 'wall', x: 420, y: 112, w: 300, h: 180, walk: 560 },
  { id: 'bag', x: 430, y: 420, w: 70, h: 64, walk: 400 },
  { id: 'frag_chair', x: 440, y: 590, w: 34, h: 22, walk: 400, frag: true },
  { id: 'book', x: 590, y: 396, w: 80, h: 34, walk: 600 },
  { id: 'flyer', x: 735, y: 400, w: 70, h: 30, walk: 760 },
  { id: 'frag_table', x: 680, y: 594, w: 34, h: 22, walk: 700, frag: true },
  { id: 'calendar', x: 770, y: 140, w: 120, h: 150, walk: 830 },
  { id: 'trash', x: 950, y: 480, w: 48, h: 62, walk: 930 },
  { id: 'cabinet', x: 1000, y: 300, w: 135, h: 240, walk: 1060 },
  { id: 'frame', x: 1025, y: 100, w: 76, h: 92, walk: 1065 },
  { id: 'dadchair', x: 885, y: 380, w: 70, h: 160, walk: 860, chair: true },
  { id: 'report', x: 1170, y: 270, w: 52, h: 62, walk: 1120 },
];
/** 爸爸的椅子目前在哪（可以拖到櫃子前面） */
function chairX(R) { return R.chairDrag != null ? R.chairDrag : R.chairMoved ? 1068 : 920; }

function drawRoom(R, t) {
  // 房子外的夜色與剖面的厚牆
  ctx.fillStyle = PAL.night; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#5B4636'; ctx.fillRect(20, 50, 1240, 20); ctx.fillRect(20, 50, 20, 640); ctx.fillRect(1240, 50, 20, 640); ctx.fillRect(20, 670, 1240, 20);
  // 牆、護牆板、地板
  ctx.fillStyle = PAL.cream; ctx.fillRect(40, 70, 1200, 470);
  ctx.fillStyle = 'rgba(200,170,120,0.12)';
  for (let x = 40; x < 1240; x += 36) ctx.fillRect(x, 70, 14, 470); // 壁紙直紋
  ctx.fillStyle = PAL.creamD; ctx.fillRect(40, 420, 1200, 120);
  ctx.fillStyle = '#D9C29C'; ctx.fillRect(40, 416, 1200, 6);
  ctx.fillStyle = PAL.wood; ctx.fillRect(40, 540, 1200, 130);
  ctx.strokeStyle = 'rgba(110,82,56,0.35)'; ctx.lineWidth = 2;
  for (let y = 560; y < 670; y += 26) { ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(1240, y); ctx.stroke(); }
  for (let i = 0; i < 30; i++) { const x = 40 + ((i * 173) % 1200), y = 540 + (i % 4) * 26; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 26); ctx.stroke(); }
  ctx.fillStyle = '#B38655'; ctx.fillRect(40, 536, 1200, 6);
  // 吊燈
  ctx.strokeStyle = '#5B4636'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(700, 70); ctx.lineTo(700, 150); ctx.stroke();
  poly([[660, 180], [740, 180], [722, 150], [678, 150]], '#E8C27A', '#B38655', 2);
  glow(700, 200, 260, 0.22 * (R.lampOn ? 1 : 0.5));

  // 門
  ctx.fillStyle = '#8C6A4A'; ctx.fillRect(64, 294, 112, 246);
  ctx.fillStyle = R.doorReady ? '#B07E50' : '#A07650'; ctx.fillRect(72, 302, 96, 238);
  ctx.strokeStyle = '#7A5A3C'; ctx.lineWidth = 2; ctx.strokeRect(84, 318, 72, 90); ctx.strokeRect(84, 424, 72, 100);
  ctx.fillStyle = '#E8C27A'; ctx.beginPath(); ctx.arc(152, 430, 6, 0, 7); ctx.fill();
  // 鎖（鎖上時才出現）
  if (R.locked) {
    const lx = 120, ly = 380 + (R.lockShake || 0);
    const ready = R.doorReady, pulse = ready ? 0.5 + 0.5 * Math.sin(t * 4) : 0;
    if (ready) glow(lx, ly + 10, 70, 0.4 + 0.3 * pulse);
    ctx.strokeStyle = ready ? '#FFD27A' : '#5F5A66'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(lx, ly - 4, 14, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = ready ? '#FFD27A' : '#6E6878'; rr(lx - 22, ly - 4, 44, 36, 6); ctx.fill();
    ctx.fillStyle = ready ? '#8A5A1E' : '#3E3A46'; ctx.beginPath(); ctx.arc(lx, ly + 10, 5, 0, 7); ctx.fill(); ctx.fillRect(lx - 2, ly + 12, 4, 10);
  }
  // 窗戶與窗外的城市
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(220, 130, 160, 170);
  ctx.fillStyle = '#1F2B52'; ctx.fillRect(230, 140, 140, 150);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = '#2C3A6B'; ctx.fillRect(234 + i * 23, 210 - (i * 17) % 50, 20, 100); }
  for (let i = 0; i < 14; i++) { ctx.fillStyle = (i % 5 === 0) ? '#FFD27A' : '#44558A'; ctx.fillRect(238 + (i * 37) % 128, 220 + (i * 23) % 60, 5, 6); }
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(296, 140, 8, 150); ctx.fillRect(230, 212, 140, 6);
  ctx.fillStyle = '#E9DCC4'; ctx.fillRect(212, 298, 176, 12); // 窗台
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
  [[6, '#C0392B'], [8, '#2F4677'], [15, '#8E44AD'], [27, '#1D9E75'], [31, '#B5862D']].forEach(([d, c]) => { const i = d + 3, cx = -50 + (i % 7) * 16.5, cy = -38 + Math.floor(i / 7) * 21; ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, 7); ctx.stroke(); });
  ctx.restore();

  // 櫃子（4 位數密碼鎖在中間抽屜）
  ctx.fillStyle = '#D9C29C'; ctx.fillRect(1000, 300, 135, 240);
  ctx.strokeStyle = '#A88A62'; ctx.lineWidth = 2; ctx.strokeRect(1000, 300, 135, 240);
  for (let i = 0; i < 3; i++) {
    const open = i === 1 && R.cabinetOpen, dx = open ? 10 : 0, dy = open ? 8 : 0;
    if (open) { ctx.fillStyle = '#8C6A4A'; ctx.fillRect(1010, 316 + i * 72, 115, 62); }
    ctx.fillStyle = '#D9C29C'; ctx.fillRect(1010 - dx, 316 + i * 72 + dy, 115 + dx * 2, 62);
    ctx.strokeStyle = '#A88A62'; ctx.strokeRect(1010 - dx, 316 + i * 72 + dy, 115 + dx * 2, 62);
    ctx.fillStyle = '#8C6A4A'; ctx.fillRect(1058, 342 + i * 72 + dy, 20, 6);
  }
  if (!R.cabinetOpen) { // 掛鎖
    const lx = 1068, ly = 372 + (R.lockShake2 || 0);
    ctx.strokeStyle = '#B5862D'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(lx, ly, 6, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#E8C27A'; rr(lx - 9, ly, 18, 15, 3); ctx.fill();
    ctx.fillStyle = '#6E5238'; ctx.fillRect(lx - 1, ly + 5, 2, 6);
  }
  ctx.fillStyle = '#B38655'; ctx.fillRect(994, 294, 147, 8);
  // 櫃子上：筆筒與小盆栽
  ctx.fillStyle = '#5B7FB8'; rr(1092, 266, 30, 30, 4); ctx.fill();
  ctx.strokeStyle = '#E8564A'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(1098, 268); ctx.lineTo(1094, 246); ctx.stroke();
  ctx.strokeStyle = '#3B3B3B'; ctx.beginPath(); ctx.moveTo(1112, 268); ctx.lineTo(1116, 248); ctx.stroke();
  ctx.fillStyle = '#C46A5A'; rr(1018, 272, 24, 22, 4); ctx.fill(); ctx.fillStyle = '#5E8C4E'; ctx.beginPath(); ctx.arc(1030, 264, 11, 0, 7); ctx.fill();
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
  if (R.reportOpen) { ctx.fillStyle = '#6E6878'; ctx.font = `italic 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('不錯', 14, 12); }
  ctx.restore();
  if (!R.reportOpen) { // 封印的微光
    const p = 0.5 + 0.5 * Math.sin(t * 2.4);
    ctx.strokeStyle = `rgba(150,170,255,${0.35 + 0.35 * p})`; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
    ctx.strokeRect(1166, 264, 60, 72); ctx.setLineDash([]);
    if (R.hasMirror) glow(1196, 300, 60, 0.18 + 0.15 * p, '160,180,255');
  }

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
  // 科系手冊（撕破的）
  ctx.save(); ctx.translate(630, 420); ctx.rotate(-0.06);
  ctx.fillStyle = R.bookSolved ? '#4F7CB8' : '#7FA3CF'; rr(-38, -10, 76, 18, 3); ctx.fill();
  if (!R.bookSolved) { ctx.fillStyle = PAL.cream; poly([[10, -10], [24, -10], [16, 2], [28, 8], [12, 8]], PAL.cream); }
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-30, -6, 30, 3);
  ctx.restore();
  // 補習班傳單
  if (!R.clues.flyer) { ctx.save(); ctx.translate(768, 418); ctx.rotate(0.12); ctx.fillStyle = '#F6E27A'; ctx.fillRect(-30, -10, 54, 20); ctx.fillStyle = '#C0392B'; ctx.font = `bold 12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('+30', -4, 1); ctx.restore(); }

  // 椅子：阿澄這邊（書包在上面）、爸爸的座位
  drawChair(465, 1); drawChair(chairX(R), -1);
  // 書包
  ctx.save(); ctx.translate(465, 452);
  ctx.fillStyle = R.bagOpen ? '#4D6FA8' : '#3E5C93'; rr(-30, -32, 60, 54, 10); ctx.fill();
  ctx.fillStyle = '#2F4677'; rr(-24, -10, 48, 26, 6); ctx.fill();
  ctx.strokeStyle = '#2F4677'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -32, 12, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = PAL.paper; ctx.fillRect(-14, -40, 22, 12); // 露出一角的選組單
  ctx.restore();

  // 隱藏的手冊碎片
  for (const h of HOTSPOTS) if (h.frag && !R.found[h.id.slice(5)]) {
    const cx = h.x + h.w / 2, cy = h.y + h.h / 2;
    if (R.fragHint) glow(cx, cy, 30, 0.35 + 0.25 * Math.sin(t * 5));
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.3 + h.x * 0.01);
    poly([[-10, -6], [9, -8], [11, 5], [-6, 8]], '#EEF2F8', 'rgba(110,130,170,0.6)', 1);
    ctx.fillStyle = '#7FA3CF'; ctx.fillRect(-6, -3, 9, 2);
    ctx.restore();
  }

  // 角色
  if (R.dadAlpha > 0) drawDad(930, 604, 1, -1, R.dadFace, true, R.dadAlpha);
  drawHero(R.hero.x, ROOM.floorY + 6 - (R.heroLift || 0), 1, R.hero.dir, R.hero.moving ? R.hero.walk : 0, R.heroFace);
  drawCat(R.cat.x, ROOM.floorY + 10, 0.9, R.cat.dir, t, !R.cat.moving, R.cat.walk);

  // 房間鎖住時的暗角
  const vg = ctx.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 800);
  vg.addColorStop(0, 'rgba(20,20,40,0)'); vg.addColorStop(1, `rgba(20,20,40,${R.locked ? 0.35 : 0.15})`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  // 選取中的物件外框
  if (R.hover) {
    const h = HOTSPOTS.find(o => o.id === R.hover);
    if (h && !(h.frag)) { if (h.chair) { const cx = chairX(R); h.x = cx - 35; h.walk = cx - 60; } ctx.strokeStyle = 'rgba(255,210,122,0.9)'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.strokeRect(h.x - 4, h.y - 4, h.w + 8, h.h + 8); ctx.setLineDash([]); }
  }
  // 物件彈跳的光圈
  if (R.ping) { const p = R.ping; ctx.strokeStyle = `rgba(255,210,122,${1 - p.k})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, 20 + p.k * 50, 0, 7); ctx.stroke(); }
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
    const src = window.STORY3 && STORY3.puzzles.timeline[order].img, im = src && photoImg(src);
    if (im && im.complete && im.naturalWidth) { const r = Math.max(42 / im.naturalWidth, 46 / im.naturalHeight), iw = im.naturalWidth * r, ih = im.naturalHeight * r; ctx.save(); ctx.beginPath(); ctx.rect(-21, -27, 42, 46); ctx.clip(); ctx.drawImage(im, -iw / 2, -4 - ih / 2, iw, ih); ctx.restore(); }
    else drawTimelinePhoto(0, -4, 0.42, order);
    ctx.restore();
  }
  if (R.wallSolved) { ctx.strokeStyle = 'rgba(255,210,122,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(440, 220); ctx.lineTo(704, 220); ctx.stroke(); }
}

/** 真實照片的快取（story3.js 的 timeline 填了 img 時才會用到） */
const PHOTO_IMGS = {};
function photoImg(src) { if (!PHOTO_IMGS[src]) { const im = new Image(); im.src = src; PHOTO_IMGS[src] = im; } return PHOTO_IMGS[src]; }
/** 時間軸照片的小插圖：k=0..4 對應從小到大；s 縮放 */
function drawTimelinePhoto(x, y, s, k) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const bgs = ['#CFE6D8', '#D6E2F4', '#F4E1C8', '#E5D6F2', '#F8E4B0'];
  ctx.fillStyle = bgs[k]; ctx.fillRect(-48, -50, 96, 100);
  const hgt = [44, 52, 62, 70, 76][k], uni = ['#E86A5A', '#F2C230', '#4E8C6A', '#2F4677', '#2F4677'][k];
  // 小孩
  ctx.fillStyle = uni; rr(-30, 46 - hgt * 0.55, 22, hgt * 0.55, 6); ctx.fill();
  ctx.fillStyle = PAL.skin; ctx.beginPath(); ctx.arc(-19, 46 - hgt * 0.55 - 12, 12, 0, 7); ctx.fill();
  ctx.fillStyle = PAL.hair; ctx.beginPath(); ctx.arc(-19, 46 - hgt * 0.55 - 16, 12, Math.PI, 0); ctx.fill();
  if (k === 1) { ctx.fillStyle = '#F2C230'; ctx.beginPath(); ctx.ellipse(-19, 46 - hgt * 0.55 - 24, 15, 5, 0, 0, 7); ctx.fill(); }
  // 道具
  if (k === 0) { ctx.fillStyle = '#9B59B6'; rr(8, 10, 22, 30, 4); ctx.fill(); ctx.fillStyle = '#E58BD0'; ctx.fillRect(8, 10, 22, 10); }
  if (k === 1) { ctx.fillStyle = '#8FA3C0'; ctx.beginPath(); ctx.arc(22, 20, 22, Math.PI, 0); ctx.fill(); ctx.fillRect(0, 20, 44, 26); }
  if (k === 2) { ctx.fillStyle = '#E8EEF2'; poly([[12, -10], [24, -10], [24, 6], [36, 38], [0, 38], [12, 6]], '#E8EEF2', '#7A8590', 2); ctx.fillStyle = '#5DCAA5'; poly([[6, 26], [30, 26], [36, 38], [0, 38]], '#5DCAA5'); }
  if (k === 3) { ctx.fillStyle = '#C0392B'; ctx.fillRect(4, -30, 4, 76); poly([[8, -30], [40, -22], [8, -12]], '#E8564A'); ctx.fillStyle = '#F7EFD9'; ctx.fillRect(0, 22, 44, 24); }
  if (k === 4) { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(2, -20, 42, 32); ctx.strokeStyle = '#C9A43B'; ctx.lineWidth = 3; ctx.strokeRect(5, -17, 36, 26); star5(23, -4, 7, '#F2C230'); }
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

function drawConfront(C, R, t) {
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
  // 人物（放大）
  drawHero(360, 560, 1.55, 1, 0, C.heroFace);
  drawDad(840, 560, 1.6, -1, C.dadFace, false);
  drawCat(262, 560, 1, 1, t, true);
  drawHeartDoor(1060, 300, C.open, C.max, t, C.pulse);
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
