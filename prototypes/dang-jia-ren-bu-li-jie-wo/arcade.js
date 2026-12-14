// PROTOTYPE - NOT FOR PRODUCTION
// Question: 商店街的電玩店小遊戲（拉霸機）能不能讓逛街多一個花零用錢的去處？
// Date: 2026-12-09
// 全螢幕拉霸機：左邊拉桿、三個轉輪（只算中間那排）、右邊獎金表、下面三顆停止鈕。
// 文字在 city.js arcade，數值（下注、獎金、機率、轉速）在 config.js slot_*。
// 結果在拉下拉桿時就用 rng() 決定好；停止鈕只決定「什麼時候停」，不影響中不中，所以回收率固定。

const SL = {
  CELL: 140, REEL_Y: 102, REEL_H: 420, REEL_W: 236, REELS: [148, 410, 672],
  MID: 312,                       // 中間那排的中心 y
  BTN_Y: 652, BTN_RX: 46, BTN_RY: 17,
  LEVER_X: 58, LEVER_TOP: 168, LEVER_PULL: 250, // 拉桿球的位置與能拉下的距離
  PAY_X: 966, PAY_Y: 80, PAY_W: 306, PAY_H: 54, PAY_GAP: 4, // 8 列要在主角頭頂（y≈545）之上結束，彩色 T 在最後一列才不會被擋到
};
/** 三條轉輪的圖案順序：每條都有全部 7 種，T 和小獎出現得多（只影響畫面，中不中由 config 機率決定） */
const SL_BASE = ['seven', 's', 't', 'u', 's', 'n', 'heart', 't', 's', 'cat', 'u', 'rt', 't', 's', 't', 'n', 'u'];
const SL_STRIPS = [SL_BASE, SL_BASE.slice(5).concat(SL_BASE.slice(0, 5)).reverse(), SL_BASE.slice(11).concat(SL_BASE.slice(0, 11))];

/** 獎金（元）；彩色 T 是隨機獎，這裡回傳平均值（算回收率用） */
function slotPrize(id) { return id === 'rt' ? (tune.slot_prize_rt_min + tune.slot_prize_rt_max) / 2 : tune['slot_prize_' + id]; }
/** 這次實際拿到的獎金：彩色 T 在 min～max 之間隨機取整數 */
function slotPayout(id) {
  if (id !== 'rt') return slotPrize(id);
  const lo = Math.min(tune.slot_prize_rt_min, tune.slot_prize_rt_max), hi = Math.max(tune.slot_prize_rt_min, tune.slot_prize_rt_max);
  return lo + Math.floor(rng() * (hi - lo + 1));
}
/** 獎金表上的字 */
function slotPrizeLabel(id) { return id === 'rt' ? `${tune.slot_prize_rt_min}~${tune.slot_prize_rt_max}` : String(slotPrize(id)); }
/** 依 config 的機率決定這次的結果：中獎回傳圖案 id，沒中回傳 null */
function slotRoll() {
  const r = rng() * 1000;
  let acc = 0;
  for (const s of CITYD.arcade.symbols) { acc += tune['slot_w_' + s.id]; if (r < acc) return s.id; }
  return null;
}
/** 把結果變成三格圖案；沒中時三格一定不全一樣 */
function slotFaces(win) {
  const ids = CITYD.arcade.symbols.map(s => s.id), pick = () => ids[Math.floor(rng() * ids.length)];
  if (win) return [win, win, win];
  let f; do { f = [pick(), pick(), pick()]; } while (f[0] === f[1] && f[1] === f[2]);
  return f;
}
/** 理論回收率（給調數值時對照） */
function slotRTP() {
  return CITYD.arcade.symbols.reduce((a, s) => a + tune['slot_w_' + s.id] * slotPrize(s.id), 0) / 1000 / tune.slot_bet;
}
function slotToday() { const k = new Date().toDateString(); if (!prog.slot || prog.slot.key !== k) prog.slot = { key: k, spins: 0 }; return prog.slot; }

// ---- 圖案：繪本手繪風（畫在 200×130 的小畫布上，轉輪直接貼） ----
const SL_INK = '#4A3428';
/** 在目前的圖形上斜線打陰影（只畫在已經有顏色的地方） */
function slHatch(col, y0, y1) {
  ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.strokeStyle = col; ctx.lineWidth = 2.2;
  for (let i = -140; i < 340; i += 8) { ctx.beginPath(); ctx.moveTo(i, y1); ctx.lineTo(i + (y1 - y0) * 0.7, y0); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,248,232,0.45)'; ctx.fillRect(0, 0, 200, 34); // 上緣一點反光
  ctx.restore();
}
/** 在已畫好的圖形下面墊一層紙上的影子 */
function slShadow(fn) { ctx.save(); ctx.globalCompositeOperation = 'destination-over'; ctx.translate(6, 6); ctx.fillStyle = 'rgba(120,80,40,0.2)'; ctx.strokeStyle = 'rgba(120,80,40,0.2)'; fn(); ctx.restore(); }
/** 手寫感的雙線描邊 */
function slInk(fn) { ctx.save(); ctx.strokeStyle = SL_INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = 4; fn(0, 0); ctx.lineWidth = 1.4; fn(1.6, -1.2); ctx.restore(); }
/** 一個繪本風的大字（N、T、U、S、7） */
function slLetter(ch, c, col, shade) {
  ctx.font = '900 104px "Arial Rounded MT Bold", "Arial Black", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const y = 72; ctx.lineJoin = 'round';
  ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.strokeText(ch, c, y); ctx.fillText(ch, c, y); // 同色粗描邊把字撐胖
  slHatch(shade, 76, 130);
  ctx.save(); ctx.globalCompositeOperation = 'destination-over'; ctx.lineJoin = 'round'; // 外框墊在字後面：兩條錯開的線像手描
  ctx.strokeStyle = SL_INK; ctx.lineWidth = 12; ctx.strokeText(ch, c, y);
  ctx.strokeStyle = 'rgba(74,52,40,0.55)'; ctx.lineWidth = 12; ctx.strokeText(ch, c + 2, y - 1.5);
  ctx.restore();
  slShadow(() => { ctx.lineWidth = 12; ctx.lineJoin = 'round'; ctx.strokeText(ch, c, y); });
}
const SL_SYM = {
  seven(c) { slLetter('7', c, '#E07A5F', 'rgba(150,60,40,0.45)'); },
  n(c) { slLetter('N', c, '#7DA7D1', 'rgba(50,80,130,0.4)'); },
  t(c) { slLetter('T', c, '#8DBB7E', 'rgba(50,100,50,0.4)'); },
  rt(c) { // 彩色 T：彩虹斜條紋加小星星
    const g = ctx.createLinearGradient(0, 24, 0, 120), band = ['#E8705A', '#F2B950', '#9CCB7A', '#6FA3DC', '#B48AD8'];
    band.forEach((col, i) => { g.addColorStop(i / band.length, col); g.addColorStop((i + 1) / band.length - 0.001, col); }); // 一條一條分明的彩虹帶
    slLetter('T', c, g, 'rgba(90,60,60,0.3)');
    ctx.fillStyle = '#FFF4C8'; ctx.strokeStyle = SL_INK; ctx.lineWidth = 2;
    [[c - 66, 24, 11], [c + 64, 96, 9], [c + 58, 20, 6]].forEach(([x, y, r]) => {
      ctx.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 - Math.PI / 2, rr2 = k % 2 ? r * 0.42 : r; ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    });
  },
  u(c) { slLetter('U', c, '#EBC066', 'rgba(150,100,30,0.4)'); },
  s(c) { slLetter('S', c, '#B497D1', 'rgba(90,60,130,0.4)'); },
  heart(c) {
    const path = (dx = 0, dy = 0) => { ctx.beginPath(); ctx.moveTo(c + dx, 116 + dy); ctx.bezierCurveTo(c - 30 + dx, 92 + dy, c - 70 + dx, 70 + dy, c - 66 + dx, 42 + dy); ctx.bezierCurveTo(c - 62 + dx, 14 + dy, c - 22 + dx, 8 + dy, c + dx, 36 + dy); ctx.bezierCurveTo(c + 22 + dx, 8 + dy, c + 62 + dx, 14 + dy, c + 66 + dx, 42 + dy); ctx.bezierCurveTo(c + 70 + dx, 70 + dy, c + 30 + dx, 92 + dy, c + dx, 116 + dy); ctx.closePath(); };
    ctx.fillStyle = '#E58C9A'; path(); ctx.fill();
    slHatch('rgba(160,50,70,0.4)', 70, 120);
    ctx.fillStyle = 'rgba(255,248,236,0.85)'; ctx.beginPath(); ctx.ellipse(c - 36, 38, 11, 7, -0.6, 0, 7); ctx.fill();
    slShadow(() => { path(); ctx.fill(); });
    slInk((dx, dy) => { path(dx, dy); ctx.stroke(); });
  },
  cat(c) { // 繪本風的橘貓臉
    const face = (dx = 0, dy = 0) => {
      ctx.beginPath(); ctx.moveTo(c - 52 + dx, 58 + dy); ctx.lineTo(c - 44 + dx, 12 + dy); ctx.lineTo(c - 16 + dx, 34 + dy);
      ctx.quadraticCurveTo(c + dx, 28 + dy, c + 16 + dx, 34 + dy); ctx.lineTo(c + 44 + dx, 12 + dy); ctx.lineTo(c + 52 + dx, 58 + dy);
      ctx.quadraticCurveTo(c + 62 + dx, 112 + dy, c + dx, 118 + dy); ctx.quadraticCurveTo(c - 62 + dx, 112 + dy, c - 52 + dx, 58 + dy); ctx.closePath();
    };
    ctx.fillStyle = '#EDAA6C'; face(); ctx.fill();
    ctx.save(); ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = '#FFF2E0'; ctx.beginPath(); ctx.ellipse(c, 98, 30, 20, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#F6C3B0'; [-1, 1].forEach(k => { ctx.beginPath(); ctx.moveTo(c + k * 44, 50); ctx.lineTo(c + k * 41, 22); ctx.lineTo(c + k * 24, 38); ctx.fill(); });
    ctx.strokeStyle = '#C9824A'; ctx.lineWidth = 4; ctx.lineCap = 'round'; [-12, 0, 12].forEach(dx => { ctx.beginPath(); ctx.moveTo(c + dx, 36); ctx.lineTo(c + dx, 48); ctx.stroke(); });
    ctx.restore();
    slHatch('rgba(160,90,40,0.3)', 92, 122);
    slShadow(() => { face(); ctx.fill(); });
    slInk((dx, dy) => { face(dx, dy); ctx.stroke(); });
    ctx.fillStyle = 'rgba(232,120,130,0.45)'; [-1, 1].forEach(k => { ctx.beginPath(); ctx.ellipse(c + k * 32, 88, 9, 5, 0, 0, 7); ctx.fill(); });
    ctx.fillStyle = SL_INK; [-1, 1].forEach(k => { ctx.beginPath(); ctx.ellipse(c + k * 20, 70, 5, 7.5, 0, 0, 7); ctx.fill(); });
    ctx.fillStyle = '#FFF8EC'; [-1, 1].forEach(k => { ctx.beginPath(); ctx.arc(c + k * 20 + 1.5, 67, 2, 0, 7); ctx.fill(); });
    ctx.fillStyle = '#D9707E'; ctx.beginPath(); ctx.moveTo(c - 5, 84); ctx.lineTo(c + 5, 84); ctx.lineTo(c, 90); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = SL_INK; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(c, 90); ctx.quadraticCurveTo(c - 5, 98, c - 12, 94); ctx.moveTo(c, 90); ctx.quadraticCurveTo(c + 5, 98, c + 12, 94); ctx.stroke();
    ctx.lineWidth = 1.6; [[-34, 92, -70, 86], [-34, 98, -70, 102], [34, 92, 70, 86], [34, 98, 70, 102]].forEach(([a, b, e, f]) => { ctx.beginPath(); ctx.moveTo(c + a, b); ctx.lineTo(c + e, f); ctx.stroke(); });
  },
};
let SL_SPR = null;
function slotSprites() {
  if (SL_SPR) return SL_SPR;
  SL_SPR = {};
  Object.keys(SL_SYM).forEach(id => {
    const c = document.createElement('canvas'); c.width = 200; c.height = 130;
    withCtx(c.getContext('2d'), () => SL_SYM[id](100));
    SL_SPR[id] = c;
  });
  return SL_SPR;
}
/** 轉輪的紙張底（雜點固定，畫一次就好） */
let SL_PAPER = null;
function slotPaper() {
  if (SL_PAPER) return SL_PAPER;
  const c = document.createElement('canvas'); c.width = SL.REEL_W; c.height = SL.REEL_H;
  withCtx(c.getContext('2d'), () => {
    ctx.fillStyle = '#F6EBD8'; ctx.fillRect(0, 0, c.width, c.height);
    let r = 7; const R = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
    for (let i = 0; i < 700; i++) { ctx.fillStyle = `rgba(120,90,50,${0.05 + R() * 0.08})`; ctx.fillRect(R() * c.width, R() * c.height, 1.5 + R() * 1.5, 1.5 + R() * 1.5); }
  });
  return (SL_PAPER = c);
}

/** 拉霸機的合成音效（不需要額外音檔） */
const SLOT_SFX = {
  lever() { noise(0.09, 0.45, 700); sfxTone(98, 0.14, 'triangle', 0.24, 0.03); sfxTone(196, 0.05, 'square', 0.05, 0.11); },
  tick(i) { sfxTone(1400 - i * 160, 0.012, 'square', 0.016); },
  stop(i) { noise(0.05, 0.55, 520); sfxTone(150 - i * 14, 0.1, 'triangle', 0.32); },
  lose() { sfxTone(392, 0.12, 'sine', 0.07); sfxTone(311, 0.2, 'sine', 0.07, 0.12); },
  coins(n, delay) { for (let k = 0; k < n; k++) setTimeout(() => { sfxFile('coin', 0.22, 0.95 + (k % 5) * 0.07) || sfxTone(1760 + (k % 3) * 120, 0.07, 'sine', 0.06); }, delay + k * 65); },
  win(p) { [523, 659, 784, 1046].forEach((f, i) => sfxTone(f, 0.2, 'square', 0.05, i * 0.07)); SLOT_SFX.coins(Math.min(14, Math.round(p / 15)), 320); },
  jackpot() {
    const mel = [[523, 0.12], [659, 0.12], [784, 0.12], [1046, 0.28], [784, 0.12], [1046, 0.5]];
    let at = 0; mel.forEach(([f, d]) => { sfxTone(f, d + 0.05, 'square', 0.06, at); sfxTone(f / 2, d + 0.05, 'triangle', 0.08, at); at += d; });
    [1318, 1568, 2093].forEach((f, i) => sfxTone(f, 0.6, 'sine', 0.05, at + i * 0.05));
    SLOT_SFX.coins(32, 500);
  },
};
/** 特效用的亂數（只管畫面，不動遊戲用的 rng） */
let SL_FXR = 99;
function slFx() { SL_FXR = (SL_FXR * 16807) % 2147483647; return SL_FXR / 2147483647; }

// ---- 機台 ----
function openArcade() {
  const C = CITYD.arcade, spr = slotSprites();
  const m = openModal(`<canvas id="slCan" width="1280" height="720"></canvas><button class="btn ghost slot-exit" id="slExit">${C.leave}</button>`, { noClose: true, cls: 'slot-full' });
  const can = m.querySelector('#slCan'), cx = can.getContext('2d'), exitBtn = m.querySelector('#slExit');
  if (!prog.slotHits) prog.slotHits = {};
  const S = {
    mode: 'idle', pos: [0, 0, 0].map((_, i) => i * 3), stop: [null, null, null], done: [true, true, true], bounce: [0, 0, 0],
    faces: null, win: null, t: 0, spinT: 0, lever: 0, leverAnim: null, drag: null, btnDown: -1,
    msg: C.hintIdle, msgT: 0, flash: null, flashT: 0, cell: [0, 0, 0], coins: [], pop: null, jack: 0, white: 0,
  };
  const n = SL_STRIPS[0].length, mod = (a, b) => ((a % b) + b) % b;
  const say = s => { S.msg = s; S.msgT = 0; };

  function pull() {
    if (S.mode !== 'idle') return;
    if (prog.money < tune.slot_bet) { SFX.wrong(); say(C.notEnough.replace('{n}', tune.slot_bet - prog.money)); return; }
    addMoney(-tune.slot_bet); slotToday().spins++; saveProg();
    S.win = slotRoll(); S.faces = slotFaces(S.win); S.flash = null;
    S.mode = 'spin'; S.spinT = 0; S.stop = [null, null, null]; S.done = [false, false, false];
    if (!RM()) S.leverAnim = 0;
    SLOT_SFX.lever(); say(C.hintSpin); exitBtn.disabled = true; S.coins = []; S.pop = null; S.jack = 0;
    if (RM()) [0, 1, 2].forEach(i => { S.pos[i] = slotTarget(i, S.pos[i]); S.done[i] = true; });
  }
  /** 第 i 輪從 from 往後找到結果圖案的位置（至少再轉 1.5 格） */
  function slotTarget(i, from) {
    let T = Math.ceil(from + 1.5);
    while (SL_STRIPS[i][mod(T, n)] !== S.faces[i]) T++;
    return T;
  }
  function stopReel(i) {
    if (S.mode !== 'spin' || S.stop[i] || S.done[i] || S.spinT < 0.35) return;
    const from = S.pos[i], to = slotTarget(i, from);
    S.stop[i] = { from, to, t: 0, dur: 2 * (to - from) / tune.slot_spin_speed }; // 減速時初速跟轉速接得上
    S.btnDown = i; setTimeout(() => { if (S.btnDown === i) S.btnDown = -1; }, 140);
  }
  function stopNext() { const i = [0, 1, 2].find(k => !S.stop[k] && !S.done[k]); if (i != null) stopReel(i); }
  function resolve() {
    S.mode = 'idle'; exitBtn.disabled = false;
    if (S.win) {
      const p = slotPayout(S.win), s = C.symbols.find(s => s.id === S.win);
      prog.slotHits[S.win] = (prog.slotHits[S.win] || 0) + 1;
      const got = addMoney(p); S.flash = S.win; S.flashT = 0;
      say(got < p ? C.full.replace('{n}', p).replace('{got}', got) : (S.win === 'seven' ? C.jackpot : S.win === 'rt' ? C.mystery : C.win).replace('{name}', s.name).replace('{n}', p));
      const big = S.win === 'seven';
      big ? SLOT_SFX.jackpot() : SLOT_SFX.win(p);
      S.pop = { n: p, t: 0 };
      if (!RM()) { // 金幣從出幣口噴出來；777 再加白光和大字
        const cnt = big ? 90 : Math.min(40, 6 + Math.round(p / 8));
        for (let k = 0; k < cnt; k++) S.coins.push({ x: 530 + (slFx() - 0.5) * 120, y: 560, vx: (slFx() - 0.5) * 900, vy: -420 - slFx() * (big ? 700 : 450), ph: slFx() * 6, sp: 6 + slFx() * 10, d: k * (big ? 0.025 : 0.035) });
        if (big) { S.white = 1; S.jack = 0.001; }
      } else if (big) S.jack = 0.001;
    } else { say(C.lose[Math.floor(rng() * C.lose.length)]); SLOT_SFX.lose(); }
    saveProg();
  }

  // ---- 操作 ----
  const toLocal = e => { const r = can.getBoundingClientRect(); return [(e.clientX - r.left) * 1280 / r.width, (e.clientY - r.top) * 720 / r.height]; };
  const knobY = () => SL.LEVER_TOP + SL.LEVER_PULL * S.lever;
  const onLever = (x, y) => Math.hypot(x - SL.LEVER_X, y - knobY()) < 44 || (Math.abs(x - SL.LEVER_X) < 22 && y > knobY() && y < 470);
  const onBtn = (x, y) => SL.REELS.findIndex(rx => ((x - rx - SL.REEL_W / 2) / (SL.BTN_RX + 8)) ** 2 + ((y - SL.BTN_Y) / (SL.BTN_RY + 10)) ** 2 <= 1);
  can.addEventListener('pointerdown', e => {
    const [x, y] = toLocal(e);
    if (onLever(x, y) && S.mode === 'idle' && S.leverAnim == null) { S.drag = { y0: y, moved: 0 }; can.setPointerCapture(e.pointerId); return; }
    const b = onBtn(x, y); if (b >= 0) stopReel(b);
  });
  can.addEventListener('pointermove', e => {
    const [x, y] = toLocal(e);
    if (S.drag) { S.drag.moved = Math.max(S.drag.moved, Math.abs(y - S.drag.y0)); S.lever = Math.max(0, Math.min(1, (y - S.drag.y0) / SL.LEVER_PULL)); }
    can.style.cursor = S.drag ? 'grabbing' : onLever(x, y) && S.mode === 'idle' ? 'grab' : onBtn(x, y) >= 0 && S.mode === 'spin' ? 'pointer' : 'default';
  });
  const endDrag = () => {
    if (!S.drag) return;
    const tap = S.drag.moved < 8, far = S.lever > 0.55; S.drag = null;
    if (tap || far) { if (tap) S.lever = 0; pull(); if (far) { S.leverAnim = 0.5; } }
    else S.leverAnim = 0.5 + (1 - S.lever) * 0.5; // 拉不夠就彈回去
  };
  can.addEventListener('pointerup', endDrag); can.addEventListener('pointercancel', endDrag);
  const key = e => {
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); S.mode === 'idle' ? pull() : stopNext(); }
    else if (/^Digit[123]$/.test(e.code)) stopReel(+e.code.slice(5) - 1);
    else if (e.code === 'Escape' && S.mode === 'idle') { e.stopPropagation(); closeModal(m); }
  };
  addEventListener('keydown', key, true);
  exitBtn.onclick = () => { if (S.mode === 'idle') { SFX.click(); closeModal(m); } };

  // ---- 每一格 ----
  let raf = 0, last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; S.t += dt; S.msgT += dt; S.flashT += dt;
    if (S.leverAnim != null) { // 0→0.5 拉下、0.5→1 彈回
      S.leverAnim += dt / 0.36; const a = S.leverAnim;
      S.lever = a < 0.5 ? Math.sin(a / 0.5 * Math.PI / 2) : Math.max(0, 1 - (a - 0.5) / 0.5) ** 2;
      if (a >= 1) { S.leverAnim = null; S.lever = 0; }
    }
    if (S.mode === 'spin') {
      S.spinT += dt;
      for (let i = 0; i < 3; i++) {
        if (S.done[i]) continue;
        const st = S.stop[i];
        if (!st) S.pos[i] += tune.slot_spin_speed * dt;
        else {
          st.t += dt; const u = Math.min(1, st.t / st.dur);
          S.pos[i] = st.from + (st.to - st.from) * (1 - (1 - u) ** 2);
          if (u >= 1) { S.pos[i] = st.to; S.done[i] = true; S.bounce[i] = 1; SLOT_SFX.stop(i); }
        }
      }
      const auto = tune.slot_auto_stop; // 沒按的話自己依序停
      [0, 1, 2].forEach(i => { if (S.spinT > auto + i * 0.45) stopReel(i); });
      for (let i = 0; i < 3; i++) { const c = Math.floor(S.pos[i]); if (!S.done[i] && c !== S.cell[i]) { S.cell[i] = c; SLOT_SFX.tick(i); } } // 每轉過一格響一下
      if (S.done.every(Boolean) && S.bounce.every(b => b < 0.05)) resolve();
    }
    S.bounce = S.bounce.map(b => Math.max(0, b - dt * 5));
    S.coins = S.coins.filter(c => { if (c.d > 0) { c.d -= dt; return true; } c.vy += 1500 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.ph += c.sp * dt; return c.y < 760; });
    if (S.pop) { S.pop.t += dt; if (S.pop.t > 2.2) S.pop = null; }
    if (S.jack) { S.jack += dt; if (S.jack > 3.2) S.jack = 0; }
    S.white = Math.max(0, S.white - dt * 2.2);
    withCtx(cx, () => drawSlot(S, spr));
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  const prevClose = m._close;
  m._close = () => { cancelAnimationFrame(raf); removeEventListener('keydown', key, true); prevClose && prevClose(); };
}

/** 畫整台機台（ctx 已換成機台的畫布） */
function drawSlot(S, spr) {
  const C = CITYD.arcade, n = SL_STRIPS[0].length, mod = (a, b) => ((a % b) + b) % b, t = S.t;
  // 機身
  let g = ctx.createLinearGradient(0, 0, 0, 690); g.addColorStop(0, '#F05866'); g.addColorStop(0.45, '#D8303E'); g.addColorStop(1, '#B21C2A');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(0, 18, 1280, 26);
  ctx.fillStyle = '#9C1422'; ctx.fillRect(0, 624, 1280, 58);   // 放按鈕的台面
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(0, 624, 1280, 4);
  g = ctx.createLinearGradient(0, 682, 0, 720); g.addColorStop(0, '#3A3A44'); g.addColorStop(1, '#22222A');
  ctx.fillStyle = g; ctx.fillRect(0, 682, 1280, 38);
  // 店名
  ctx.fillStyle = '#FFE9A8'; ctx.font = `bold 26px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(C.title, 530, 42);
  // 金框
  ctx.fillStyle = '#E2B45A'; rr(108, 72, 844, 484, 16); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,0.35)'; rr(116, 78, 828, 14, 7); ctx.fill();
  ctx.strokeStyle = SL_INK; ctx.lineWidth = 4; rr(108, 72, 844, 484, 16); ctx.stroke();
  // 框上的燈泡
  const spinning = S.mode === 'spin', winning = S.flash && S.flashT < 3;
  for (let i = 0; i < 22; i++) {
    const x = 128 + i * 38.5, on = spinning ? (Math.floor(t * 8) + i) % 3 === 0 : winning ? Math.floor(t * 6 + i) % 2 === 0 : i % 4 === Math.floor(t * 1.5) % 4;
    ctx.fillStyle = on ? '#FFF7C8' : '#C9932A'; ctx.beginPath(); ctx.arc(x, 86, 5, 0, 7); ctx.fill();
    if (on && !RM()) { ctx.fillStyle = 'rgba(255,240,170,0.35)'; ctx.beginPath(); ctx.arc(x, 86, 10, 0, 7); ctx.fill(); }
  }
  // 三個轉輪
  SL.REELS.forEach((rx, i) => {
    const y0 = SL.REEL_Y, x0 = rx, w = SL.REEL_W, h = SL.REEL_H;
    ctx.save(); rr(x0, y0, w, h, 10); ctx.clip();
    ctx.drawImage(slotPaper(), x0, y0);
    const p = S.pos[i] - S.bounce[i] * S.bounce[i] * 0.12, base = Math.floor(p), f = p - base;
    for (let k = -2; k <= 2; k++) {
      const id = SL_STRIPS[i][mod(base + k, n)], y = SL.MID - (k - f) * SL.CELL;
      const blur = spinning && !S.done[i] && !S.stop[i];
      ctx.globalAlpha = blur ? 0.85 : 1;
      const hot = S.flash && S.flashT < 3 && k === 0 && S.mode === 'idle';
      if (hot) { // 中獎那格：背後發光、放大彈跳
        const pu = RM() ? 1.06 : 1 + 0.12 * Math.abs(Math.sin(S.flashT * 7)) * Math.max(0, 1 - S.flashT / 3);
        const gg = ctx.createRadialGradient(x0 + w / 2, y, 10, x0 + w / 2, y, 110); gg.addColorStop(0, 'rgba(255,230,120,0.85)'); gg.addColorStop(1, 'rgba(255,230,120,0)');
        ctx.fillStyle = gg; ctx.fillRect(x0, y - 70, w, 140);
        ctx.drawImage(spr[id], x0 + w / 2 - 100 * pu, y - 65 * pu, 200 * pu, 130 * pu);
      } else ctx.drawImage(spr[id], x0 + w / 2 - 100, y - 65, 200, 130);
      if (blur && !RM()) { ctx.globalAlpha = 0.25; ctx.drawImage(spr[id], x0 + w / 2 - 100, y - 65 - 22, 200, 130); }
      ctx.globalAlpha = 1;
    }
    // 上下陰影，像圓筒
    g = ctx.createLinearGradient(0, y0, 0, y0 + h);
    g.addColorStop(0, 'rgba(90,60,30,0.32)'); g.addColorStop(0.2, 'rgba(90,60,30,0)'); g.addColorStop(0.8, 'rgba(90,60,30,0)'); g.addColorStop(1, 'rgba(90,60,30,0.32)');
    ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
    ctx.restore();
    ctx.strokeStyle = SL_INK; ctx.lineWidth = 3; rr(x0, y0, w, h, 10); ctx.stroke();
  });
  // 中間那排的線
  const lineCol = winning && Math.floor(t * 6) % 2 === 0 ? '#FFF27A' : 'rgba(220,30,40,0.75)';
  ctx.strokeStyle = lineCol; ctx.lineWidth = winning ? 6 : 3; ctx.beginPath(); ctx.moveTo(140, SL.MID); ctx.lineTo(916, SL.MID); ctx.stroke();
  ctx.fillStyle = lineCol; [[126, 1], [930, -1]].forEach(([x, d]) => { ctx.beginPath(); ctx.moveTo(x - d * 12, SL.MID - 12); ctx.lineTo(x + d * 4, SL.MID); ctx.lineTo(x - d * 12, SL.MID + 12); ctx.fill(); });
  // 訊息列
  ctx.fillStyle = '#2A0A10'; rr(130, 566, 800, 50, 12); ctx.fill();
  ctx.font = `bold 18px ${FONT}`; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFD27A'; ctx.textAlign = 'left'; ctx.fillText(C.wallet.replace('{n}', prog.money), 150, 591);
  ctx.fillStyle = '#C9A8A8'; ctx.textAlign = 'right'; ctx.fillText(C.bet.replace('{n}', tune.slot_bet), 910, 591);
  ctx.fillStyle = '#FFF4E2'; ctx.textAlign = 'center';
  let fs = S.flash ? 21 : 18; ctx.font = `bold ${fs}px ${FONT}`;
  while (fs > 12 && ctx.measureText(S.msg).width > 540) { fs--; ctx.font = `bold ${fs}px ${FONT}`; } // 字太多就縮小，不擠出框
  ctx.globalAlpha = Math.min(1, S.msgT * 5); ctx.fillText(S.msg, 530, 591); ctx.globalAlpha = 1;
  // 停止鈕
  SL.REELS.forEach((rx, i) => {
    const x = rx + SL.REEL_W / 2, live = spinning && !S.done[i] && !S.stop[i], down = S.btnDown === i || (spinning && (S.stop[i] || S.done[i]));
    const dy = down ? 4 : 0;
    ctx.fillStyle = '#5A0A12'; ctx.beginPath(); ctx.ellipse(x, SL.BTN_Y + 8, SL.BTN_RX, SL.BTN_RY, 0, 0, 7); ctx.fill();
    ctx.fillStyle = live ? (Math.floor(t * 4) % 2 ? '#FF5A5A' : '#F23A3A') : '#B8343C';
    ctx.beginPath(); ctx.ellipse(x, SL.BTN_Y + dy, SL.BTN_RX, SL.BTN_RY, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(x - 10, SL.BTN_Y - 5 + dy, 22, 5, 0, 0, 7); ctx.fill();
  });
  // 拉桿
  const ky = SL.LEVER_TOP + SL.LEVER_PULL * S.lever, broke = prog.money < tune.slot_bet && S.mode === 'idle';
  g = ctx.createLinearGradient(20, 0, 98, 0); g.addColorStop(0, '#8C929C'); g.addColorStop(0.5, '#F0F2F5'); g.addColorStop(1, '#8C929C');
  ctx.fillStyle = g; rr(18, 440, 80, 200, 14); ctx.fill(); ctx.strokeStyle = '#5A606A'; ctx.lineWidth = 2; ctx.stroke();
  g = ctx.createLinearGradient(SL.LEVER_X - 10, 0, SL.LEVER_X + 10, 0); g.addColorStop(0, '#9AA0A8'); g.addColorStop(0.5, '#FFFFFF'); g.addColorStop(1, '#8C929C');
  ctx.fillStyle = g; ctx.fillRect(SL.LEVER_X - 10, Math.min(ky, 470), 20, 470 - Math.min(ky, 470) + 10);
  if (S.mode === 'idle' && !broke && S.leverAnim == null && !S.drag && !RM()) { // 提示可以拉
    ctx.fillStyle = `rgba(255,240,170,${0.3 + 0.2 * Math.sin(t * 4)})`; ctx.beginPath(); ctx.arc(SL.LEVER_X, ky, 56, 0, 7); ctx.fill();
  }
  g = ctx.createLinearGradient(0, ky - 36, 0, ky + 36); g.addColorStop(0, broke ? '#B8B0B0' : '#FF5A5A'); g.addColorStop(1, broke ? '#7A7070' : '#A80E16');
  ctx.fillStyle = g; rr(SL.LEVER_X - 34, ky - 40, 68, 80, 14); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; rr(SL.LEVER_X - 24, ky - 32, 18, 50, 8); ctx.fill();
  // 獎金表
  C.symbols.forEach((s, i) => {
    const y = SL.PAY_Y + i * (SL.PAY_H + SL.PAY_GAP), hit = S.flash === s.id && S.flashT < 3 && Math.floor(t * 6) % 2 === 0;
    ctx.fillStyle = hit ? '#FFE08A' : '#F6EBD8'; rr(SL.PAY_X, y, SL.PAY_W, SL.PAY_H, 8); ctx.fill();
    ctx.strokeStyle = SL_INK; ctx.lineWidth = 2.5; rr(SL.PAY_X, y, SL.PAY_W, SL.PAY_H, 8); ctx.stroke();
    for (let k = 0; k < 3; k++) ctx.drawImage(spr[s.id], SL.PAY_X + 8 + k * 46, y + (SL.PAY_H - 40) / 2, 62, 40);
    const cnt = (prog.slotHits && prog.slotHits[s.id]) || 0;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'right';
    ctx.font = 'bold 18px Arial, sans-serif'; ctx.fillStyle = '#8A6A4A'; ctx.fillText(`×${cnt}`, SL.PAY_X + SL.PAY_W - 10, y + SL.PAY_H / 2 + 2);
    ctx.font = `900 ${s.range ? 21 : 30}px "Arial Rounded MT Bold", "Arial Black", Arial, sans-serif`; ctx.fillStyle = SL_INK;
    ctx.fillText(slotPrizeLabel(s.id), SL.PAY_X + SL.PAY_W - 50, y + SL.PAY_H / 2 + 1);
  });
  ctx.fillStyle = '#FFE9C8'; ctx.font = `bold 16px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('三格一樣才有獎（元）', SL.PAY_X + SL.PAY_W / 2, 62);
  // 主角背影和貓
  drawSlotPlayer(1060, 714);
  ctx.save(); drawCat(1150, 712, 1.25, -1, t, true); ctx.restore();
  drawSlotFx(S);
}
/** 中獎特效：777 的光芒與大字、噴出的金幣、往上飄的獎金、白光 */
function drawSlotFx(S) {
  if (S.jack) {
    const a = Math.min(1, S.jack * 4) * Math.min(1, (3.2 - S.jack) * 2);
    ctx.save(); ctx.globalAlpha = a * 0.55; ctx.translate(530, 300);
    if (!RM()) ctx.rotate(S.jack * 0.6);
    for (let i = 0; i < 16; i++) { ctx.rotate(Math.PI / 8); ctx.fillStyle = i % 2 ? 'rgba(255,240,150,0.9)' : 'rgba(255,190,60,0.7)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-60, -700); ctx.lineTo(60, -700); ctx.fill(); }
    ctx.restore();
    const sc = RM() ? 1 : Math.min(1, S.jack * 3) * (1 + 0.06 * Math.sin(S.jack * 10));
    ctx.save(); ctx.globalAlpha = a; ctx.translate(530, 300); ctx.scale(sc, sc);
    ctx.font = '900 112px "Arial Black", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = 18; ctx.strokeStyle = '#4A0A08'; ctx.strokeText('JACKPOT', 0, 0);
    const g = ctx.createLinearGradient(0, -50, 0, 50); g.addColorStop(0, '#FFF6B0'); g.addColorStop(0.5, '#FFC21E'); g.addColorStop(1, '#E07A0A');
    ctx.fillStyle = g; ctx.fillText('JACKPOT', 0, 0);
    ctx.restore();
  }
  S.coins.forEach(c => {
    if (c.d > 0) return;
    const w = Math.abs(Math.cos(c.ph)) * 15 + 2;
    ctx.fillStyle = '#B57C0A'; ctx.beginPath(); ctx.ellipse(c.x + 2, c.y + 2, w, 15, 0, 0, 7); ctx.fill();
    ctx.fillStyle = Math.cos(c.ph) > 0 ? '#FFD84A' : '#F2B81E'; ctx.beginPath(); ctx.ellipse(c.x, c.y, w, 15, 0, 0, 7); ctx.fill();
    if (w > 8) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(c.x - w * 0.3, c.y - 5, w * 0.25, 4, 0, 0, 7); ctx.fill(); }
  });
  if (S.pop) {
    const u = S.pop.t, a = Math.min(1, u * 6) * Math.min(1, (2.2 - u) * 2);
    const y = SL.MID - 90 - (RM() ? 0 : Math.min(1, u) * 60), sc = RM() ? 1 : 0.6 + Math.min(1, u * 5) * 0.4 + (u < 0.2 ? 0.25 * Math.sin(u / 0.2 * Math.PI) : 0);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(530, y); ctx.scale(sc, sc);
    ctx.font = '900 64px "Arial Black", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = 12; ctx.strokeStyle = '#4A2A00'; ctx.strokeText(`+${S.pop.n}`, 0, 0);
    ctx.fillStyle = '#FFE066'; ctx.fillText(`+${S.pop.n}`, 0, 0);
    ctx.restore();
  }
  if (S.white > 0) { ctx.fillStyle = `rgba(255,252,235,${S.white * 0.85})`; ctx.fillRect(0, 0, 1280, 720); }
}
/** 主角站在機台前的背影 */
function drawSlotPlayer(x, y) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 34, 7, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = PAL.navy; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-7, -54); ctx.lineTo(-8, -6); ctx.moveTo(7, -54); ctx.lineTo(8, -6); ctx.stroke();
  ctx.fillStyle = PAL.shirt; rr(-24, -112, 48, 64, 14); ctx.fill();
  ctx.strokeStyle = PAL.shirt; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(-21, -100); ctx.lineTo(-30, -60); ctx.moveTo(21, -100); ctx.lineTo(30, -60); ctx.stroke();
  ctx.fillStyle = '#F2C9A0'; ctx.beginPath(); ctx.arc(-30, -57, 6, 0, 7); ctx.arc(30, -57, 6, 0, 7); ctx.fill();
  ctx.fillStyle = '#F2C9A0'; ctx.fillRect(-6, -122, 12, 12);
  ctx.fillStyle = '#2A2230'; ctx.beginPath(); ctx.arc(0, -140, 24, 0, 7); ctx.fill();
  ctx.fillStyle = '#F2C9A0'; ctx.beginPath(); ctx.ellipse(-24, -136, 4, 7, 0, 0, 7); ctx.ellipse(24, -136, 4, 7, 0, 0, 7); ctx.fill();
  ctx.restore();
}

/** 電玩店櫥窗：一台閃燈的小拉霸機 */
SHOP_WINDOW.arcade = function (cx, cy, t) {
  ctx.fillStyle = '#D8303E'; rr(cx - 26, cy - 30, 52, 62, 8); ctx.fill();
  ctx.fillStyle = '#E8B020'; rr(cx - 21, cy - 20, 42, 22, 3); ctx.fill();
  ctx.fillStyle = '#FFF8EC'; rr(cx - 18, cy - 17, 36, 16, 2); ctx.fill();
  ctx.fillStyle = '#E8564A'; ctx.font = `900 12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('7 7 7', cx, cy - 9);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = Math.floor(t * 4 + i) % 2 ? '#FFD27A' : '#F2A0A0'; ctx.beginPath(); ctx.arc(cx - 20 + i * 8, cy - 25, 2.4, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#C9C2B0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx + 26, cy - 4); ctx.lineTo(cx + 34, cy - 4); ctx.lineTo(cx + 34, cy - 20); ctx.stroke();
  ctx.fillStyle = '#E8564A'; ctx.beginPath(); ctx.arc(cx + 34, cy - 22, 4, 0, 7); ctx.fill();
  ctx.fillStyle = '#9C1422'; [-12, 0, 12].forEach(dx => { ctx.beginPath(); ctx.ellipse(cx + dx, cy + 12, 4, 2, 0, 0, 7); ctx.fill(); });
};
