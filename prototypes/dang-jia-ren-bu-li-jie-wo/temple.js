// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「探索 → 變強 → 對質」一整圈玩起來是不是真的在「玩」，而不是在看故事？
// Date: 2026-12-08
// 商店街盡頭的小廟：搖籤筒 → 擲筊（要聖筊才算）→ 看籤詩 →（下籤可以）綁在籤架上。
// 每次抽都是真的隨機（不看日期、不看遊戲種子，重設遊戲後也不會重複），每次要花香油錢。文字在 city.js 的 temple / fortunes，數值在 config.js。
// 進度：prog.fortune = { n, tied, seed }（最近一支籤；seed 決定運勢欄）、prog.slips（抽到過的籤號）、prog.tied（籤架上綁了幾支）

const TEMPLE = { tube: [450, 330], knot: null };

/**
 * 小廟專用的亂數：用瀏覽器的 crypto（沒有就退回 Math.random），刻意不用 rng()。
 * rng() 每次開遊戲都從 CONFIG.seed 開始，重設遊戲後抽籤和擲筊會一模一樣；抽籤要的是每次都不一樣。
 */
function templeRand() {
  if (window.crypto && crypto.getRandomValues) { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; }
  return Math.random();
}
/** 搖出一支籤：先依 config 的權重抽吉凶等級，再從那個等級的籤裡平均抽一支 */
function drawFortuneN() {
  const G = CITYD.temple.grades.filter(g => CITYD.fortunes.some(f => f.grade === g.name));
  const total = G.reduce((a, g) => a + tune[g.w], 0);
  let x = templeRand() * total, g = G[G.length - 1];
  for (const gg of G) { if (x < tune[gg.w]) { g = gg; break; } x -= tune[gg.w]; }
  const pool = CITYD.fortunes.filter(f => f.grade === g.name);
  return pool[Math.floor(templeRand() * pool.length)].n;
}
/** 擲筊：聖筊 jiao_p_holy、笑筊 jiao_p_laugh、其餘陰筊；沒有保底 */
function tossJiao() {
  const r = templeRand();
  return r < tune.jiao_p_holy ? 'holy' : r < tune.jiao_p_holy + tune.jiao_p_laugh ? 'laugh' : 'no';
}
/** 舊存檔的 prog.fortune 只有 key（日期），沒有 seed：用日期補上 */
function fortuneSeed(t) { return t.seed != null ? t.seed : Number(t.key) || 1; }
function fortuneBy(n) { return CITYD.fortunes.find(f => f.n === n); }
function gradeOf(f) { return CITYD.temple.grades.find(g => g.name === f.grade) || CITYD.temple.grades[3]; }
/** 凶、大凶的籤可以綁在籤架上 */
function isBad(f) { return !!gradeOf(f).bad; }
function zhNum(n) { const d = '一二三四五六七八九'; return n <= 9 ? d[n - 1] : n === 10 ? '十' : n < 20 ? '十' + d[n - 11] : String(n); }
/** 小城裡可以當幸運地點的位置（每棟劇情樓樓下、每間店門口、長椅旁） */
function luckySpots() {
  const T = state.town, out = [];
  T.buildings.forEach(b => out.push({ name: `${b.label} 那棟樓下`, gx: b.gx + 1.5, gy: 1.0 }));
  CITYD.shops.forEach(sh => out.push({ name: `${sh.name}門口`, gx: sh.gx + 1.2, gy: 1.1 }));
  T.props.filter(p => p.kind === 'bench' && p.gy < 5).forEach(p => out.push({ name: '長椅旁', gx: p.gx + 0.6, gy: p.gy - 0.8 }));
  return out;
}
/**
 * 最近一支籤的運勢欄（家庭、戀愛、財運、貓咪；1–5 顆星）、幸運物、幸運地點。
 * 星數 = 等級的基準星數 ±1，用抽籤時存下的 seed 算，所以每次抽都不一樣，但同一支籤重看不會變。
 */
function todayLuck() {
  const t = prog.fortune; if (!t || !fortuneBy(t.n)) return null;
  const seed = fortuneSeed(t);
  if (todayLuck.cache && todayLuck.cache.seed === seed && todayLuck.cache.n === t.n) return todayLuck.cache;
  const C = CITYD.temple, f = fortuneBy(t.n), g = gradeOf(f), r = dayRng(String(seed)); r();
  const rows = C.luck.map(L => {
    const off = [-1, 0, 0, 1][Math.floor(r() * 4)], stars = Math.min(5, Math.max(1, g.stars + off));
    const pool = L.lines ? L.lines[stars] : null;
    return { id: L.id, name: L.name, stars, text: pool ? pool[Math.floor(r() * pool.length)] : f.home };
  });
  const spots = luckySpots(), place = spots[Math.floor(r() * spots.length)];
  const money = rows.find(x => x.id === 'money'), cat = rows.find(x => x.id === 'cat');
  todayLuck.cache = { seed, n: t.n, rows, item: C.luckyItems[Math.floor(r() * C.luckyItems.length)], place,
    coin: money.stars * tune.lucky_coin_per_star, catHappy: cat.stars >= tune.cat_luck_hearts };
  return todayLuck.cache;
}
/** 抽過籤了沒（不分哪一天） */
function drewToday() { return !!(prog.fortune && fortuneBy(prog.fortune.n)); }

/** 走進小廟：抽籤／再看今天的籤／看籤架 */
function openTemple() {
  const C = CITYD.temple, done = drewToday(), f = done && fortuneBy(prog.fortune.n);
  const slips = (prog.slips || []).length, total = CITYD.fortunes.length;
  const m = openModal(`<div style="width:660px;display:flex;gap:20px;align-items:center"><div style="width:120px;flex:none">${templeIcon()}</div><div>
    <h2>${C.title}</h2><p>${done ? C.today.replace('{n}', f.n).replace('{grade}', f.grade) : C.greet}</p>
    <div class="row"><button class="btn warm" id="tDraw">${C.drawLabel}（香油錢 ${tune.fortune_price} 元）</button>${done ? `<button class="btn ghost" id="tAgain">${C.again}</button>` : ''}
    <button class="btn ghost" id="tRack">${C.rackLabel}</button><button class="btn ghost" id="tLeave">${C.leave}</button></div>
    <p class="sub" id="tMsg">錢包：${prog.money} 元　·　${C.count.replace('{n}', slips).replace('{total}', total)}</p></div></div>`);
  const draw = m.querySelector('#tDraw');
  if (draw) draw.onclick = () => {
    if (prog.money < tune.fortune_price) { m.querySelector('#tMsg').textContent = C.notEnough.replace('{n}', tune.fortune_price - prog.money); SFX.wrong(); shakeEl(draw); return; }
    addMoney(-tune.fortune_price); closeModal(m); startTemple('shake');
  };
  const again = m.querySelector('#tAgain');
  if (again) again.onclick = () => { closeModal(m); startTemple('poem'); };
  m.querySelector('#tRack').onclick = () => { closeModal(m); startTemple('rack'); };
  m.querySelector('#tLeave').onclick = () => closeModal(m);
}
function templeIcon() {
  return `<svg viewBox="0 0 120 120"><path d="M10 52 Q60 22 110 52 L100 56 Q60 36 20 56Z" fill="#3F7A5A"/><path d="M6 50 Q2 40 10 38 M114 50 Q118 40 110 38" stroke="#3F7A5A" stroke-width="5" fill="none" stroke-linecap="round"/>
  <rect x="24" y="56" width="72" height="50" fill="#B8443A"/><rect x="48" y="70" width="24" height="36" fill="#5A2A22"/><rect x="40" y="58" width="40" height="10" rx="2" fill="#F3E6CF"/>
  <circle cx="34" cy="72" r="7" fill="#E24B4A"/><circle cx="86" cy="72" r="7" fill="#E24B4A"/><rect x="18" y="104" width="84" height="6" fill="#8A6A4A"/></svg>`;
}

/**
 * 抽籤的畫面。from：'shake' 從頭抽、'poem' 再看剛才的籤、'rack' 只看籤架。
 * 每次搖出的籤都是隨機的；擲到聖筊，這支才算數，否則再搖一次（換一支新的籤）。沒有保底。
 */
function startTemple(from) {
  const C = CITYD.temple;
  let today = from === 'shake' ? null : prog.fortune; // 搖籤時還沒確定；擲到聖筊才定下來
  const S = { step: from, tilt: 0, vt: 0, power: 0, need: tune.shake_needed, sticks: [], pop: null, pickN: 0, tries: 0, jiao: null, px: null, py: null, down: false,
    lastSfx: 0, slip: null, knotA: 0, knotLast: null, tiedNow: false, fx: [], reduce: RM() };
  for (let i = 0; i < 18; i++) S.sticks.push({ o: (i - 8.5) * 5.5, h: 70 + (i * 37 % 23), j: 0 });
  const steps = from === 'rack' ? [C.tieStep] : C.steps.concat(today && isBad(fortuneBy(today.n)) ? [C.tieStep] : []);
  const m = openModal(`<div style="width:900px">
    <div class="sbar">${steps.map((n, i) => `<span class="spill" data-i="${i}">${i + 1}　${n}</span>`).join('')}<span class="stip" id="tTip"></span></div>
    <div id="tStage" style="position:relative"><canvas id="tCan" width="900" height="460" style="width:900px;height:460px;display:block;border-radius:14px;touch-action:none"></canvas>
      <div id="tPoem" class="fpanel hide"></div></div>
    <div class="sprog" id="tProg"><div></div></div>
    <div class="row" style="justify-content:space-between;align-items:center"><span class="scat" id="tCat"></span><span id="tBtns"><button class="btn ghost" id="tExit">${C.exit}</button></span></div></div>`, { noClose: true });
  const can = m.querySelector('#tCan'), cctx = can.getContext('2d');
  const catLine = s => { const el = m.querySelector('#tCat'); el.textContent = s; if (!RM()) gs.fromTo(el, { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: 0.25 }); };
  const setProg = k => { m.querySelector('#tProg div').style.width = `${Math.round(Math.min(1, k) * 100)}%`; };
  const tip = s => { m.querySelector('#tTip').textContent = s; };
  const stepIdx = { shake: 0, picked: 0, jiao: 1, poem: 2, tie: 3, rack: 0 };
  function show(step) {
    S.step = step;
    m.querySelectorAll('.spill').forEach(p => { const i = +p.dataset.i, k = stepIdx[step]; p.classList.toggle('on', i === k); p.classList.toggle('done', i < k); });
    tip(step === 'picked' ? C.tips.picked.replace('{n}', S.pickN) : step === 'rack' ? '' : (C.tips[step] || ''));
    m.querySelector('#tProg').classList.toggle('hide', !(step === 'shake' || step === 'tie'));
    m.querySelector('#tPoem').classList.toggle('hide', step !== 'poem');
    can.style.visibility = step === 'poem' ? 'hidden' : 'visible';
    can.style.cursor = step === 'shake' ? 'grab' : step === 'tie' ? 'grab' : 'pointer';
    setProg(0); setBtns();
    if (step === 'poem') showPoem();
    if (step === 'rack') { tip(prog.tied ? C.rackSome.replace('{n}', prog.tied) : C.rackEmpty); }
    if (step === 'tie') { S.slip = { x: 200, y: 360, on: false }; S.knotA = 0; }
  }
  function setBtns() {
    const box = m.querySelector('#tBtns'), f = today && fortuneBy(today.n);
    let h = '';
    if (S.step === 'jiao' && S.jiao && S.jiao.res && S.jiao.res !== 'holy') h += `<button class="btn warm" id="tShake">${C.shakeAgain}</button>`;
    if (S.step === 'poem') {
      if (isBad(f) && !prog.fortune.tied) h += `<button class="btn warm" id="tTie">${C.tie}</button>`;
      h += `<button class="btn ${isBad(f) && !prog.fortune.tied ? 'ghost' : 'warm'}" id="tKeep">${C.keep}</button>`;
    } else h += `<button class="btn ghost" id="tExit">${C.exit}</button>`;
    box.innerHTML = h;
    const on = (id, fn) => { const b = box.querySelector(id); if (b) b.onclick = () => { SFX.click(); fn(); }; };
    on('#tShake', () => { S.power = 0; S.need = tune.shake_needed / 2; S.pop = null; S.jiao = null; show('shake'); catLine(C.cat.shake); });
    on('#tTie', () => show('tie'));
    on('#tKeep', () => { closeModal(m); toast(C.kept); afterFortune(); });
    on('#tExit', () => { closeModal(m); afterFortune(); });
  }
  function showPoem() {
    const f = fortuneBy(today.n), box = m.querySelector('#tPoem');
    const L = todayLuck(), star = k => `<span class="fstar">${'★'.repeat(k)}<i>${'★'.repeat(5 - k)}</i></span>`;
    box.innerHTML = `<div class="fslip ${isBad(f) ? 'low' : ''} ${f.grade === '大吉' ? 'top' : ''}"><div class="fhead">第${zhNum(f.n)}籤</div>
      <div class="fgrade">${f.grade}</div><div class="fpoem">${f.poem.map(l => `<span>${l}</span>`).join('')}</div></div>
      <div class="fexp"><p><b>${C.plainLabel}</b>${f.plain}</p>
      ${f.grade === '大凶' ? `<p class="fdk">${C.daikyo}</p>` : ''}
      ${L ? `<div class="fluck"><b>${C.luckTitle}</b>${L.rows.map(x => `<div class="frow"><em>${x.name}</em>${star(x.stars)}<span>${x.text}</span></div>`).join('')}
        <div class="frow lucky"><em>${C.luckyItemLabel}</em><span>${L.item}</span></div>
        <div class="frow lucky"><em>${C.luckyPlaceLabel}</em><span>${L.place.name}<small>${C.luckyCoinHint}</small></span></div></div>` : ''}
      ${isBad(f) ? `<p class="sub">${prog.fortune.tied ? C.tieDone : C.tieAsk}</p>` : ''}</div>`;
    if (!RM()) gs.fromTo(box.querySelector('.fslip'), { y: 40, opacity: 0, rotation: -4 }, { y: 0, opacity: 1, rotation: 0, duration: 0.6, ease: 'back.out(1.6)' });
    catLine(C.cat.poem);
  }
  /** 擲到聖筊，這支籤確定了：記進度（seed 給運勢欄用），凶的籤在步驟列補上「綁籤」 */
  function confirmFortune() {
    today = prog.fortune = { n: S.pickN, tied: false, seed: Math.floor(templeRand() * 2147483647) + 1 };
    prog.slips = prog.slips || []; if (!prog.slips.includes(today.n)) prog.slips.push(today.n);
    if (isBad(fortuneBy(today.n)) && !m.querySelector('.spill[data-i="3"]')) m.querySelector('#tTip').insertAdjacentHTML('beforebegin', `<span class="spill" data-i="3">4　${C.tieStep}</span>`);
    saveProg(); state.town.coins = todayCoins(); // 幸運地點的錢現在出現
  }
  /** 離開籤紙後：貓咪運好的話，貓過來撒嬌 */
  function afterFortune() { const L = todayLuck(); if (L && L.catHappy && state.mode === 'town') setTimeout(() => catSay(C.catLuckGood, 4), 400); }
  // ---- 搖籤筒 ----
  function shake(dx) {
    S.vt += dx * 0.004; S.power += Math.abs(dx);
    const now = performance.now();
    if (Math.abs(dx) > 6 && now - S.lastSfx > 70) { sfxTone(300 + rng() * 500, 0.03, 'square', 0.03); noise(0.03, 0.15, 2500); S.lastSfx = now; }
    setProg(S.power / S.need);
    if (S.power >= S.need && !S.pop) popStick();
  }
  function popStick() {
    // 每次搖出來的都是新的一支（照吉凶權重）；要擲到聖筊才算數
    S.pickN = drawFortuneN();
    S.pop = { k: 0 }; SFX.snap(); catLine(C.cat.pop);
    gs.to(S.pop, { k: 1, duration: D(0.9), ease: 'power2.out', onComplete: () => show('picked') });
  }
  // ---- 擲筊 ----
  function toss() {
    if (S.jiao && !S.jiao.res) return;
    S.tries++;
    let res;
    res = tossJiao();
    S.jiao = { k: 0, res: null, final: res };
    noise(0.08, 0.2, 1200);
    gs.to(S.jiao, { k: 1, duration: D(1.1), ease: 'none', onComplete: () => {
      S.jiao.res = res; sfxTone(220, 0.08, 'triangle', 0.18); noise(0.05, 0.3, 900, 0.06);
      const J = C.jiao[res]; tip(`${J.name}：${J.text}`);
      if (res === 'holy') { SFX.chime(); catLine(C.cat.holy); confirmFortune(); setTimeout(() => m.isConnected && show('poem'), RM() ? 600 : 1500); }
      else { SFX.wrong(); setBtns(); }
    } });
  }
  // ---- 綁籤 ----
  const RACK = { y1: 150, y2: 270, x0: 470, x1: 840 };
  function rackSpot() { const i = prog.tied || 0; return [RACK.x0 + 30 + ((i * 47) % 320), i % 2 ? RACK.y2 : RACK.y1]; }
  function tieMove(x, y, dist) {
    if (!S.slip.on) { S.slip.x = x; S.slip.y = y; return; }
    const [kx, ky] = S.slip.knot, a = Math.atan2(y - ky, x - kx);
    if (Math.hypot(x - kx, y - ky) < 14 || Math.hypot(x - kx, y - ky) > 140) { S.knotLast = null; return; }
    if (S.knotLast != null) { let d = a - S.knotLast; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; S.knotA += Math.abs(d); }
    S.knotLast = a;
    const k = S.knotA / (tune.knot_turns * 2 * Math.PI); setProg(k);
    const now = performance.now(); if (now - S.lastSfx > 120) { noise(0.05, 0.08, 1800); S.lastSfx = now; }
    if (k >= 1 && !S.tiedNow) {
      S.tiedNow = true; prog.fortune.tied = true; prog.tied = (prog.tied || 0) + 1; saveProg();
      SFX.learn(); catLine(C.cat.tie); tip(C.tieDone);
      for (let i = 0; i < 8; i++) S.fx.push({ x: kx + (rng() - 0.5) * 120, y: ky + (rng() - 0.5) * 80, k: -i * 0.06 });
      setTimeout(() => { if (!m.isConnected) return; const b = m.querySelector('#tBtns'); b.innerHTML = `<button class="btn warm" id="tFin">${C.exit}</button>`; b.querySelector('#tFin').onclick = () => { closeModal(m); toast(C.tieDone); afterFortune(); }; }, 600);
    }
  }
  function tieDrop() {
    if (!S.slip || S.slip.on) return;
    const [sx, sy] = rackSpot();
    if (Math.hypot(S.slip.x - sx, S.slip.y - sy) < 70) { S.slip.on = true; S.slip.knot = [sx, sy]; S.slip.x = sx; S.slip.y = sy + 30; SFX.snap(); tip(C.tips.knot); can.style.cursor = 'crosshair'; }
    else { gs.to(S.slip, { x: 200, y: 360, duration: D(0.3) }); }
  }
  // ---- 輸入 ----
  const pos = e => { const r = can.getBoundingClientRect(); return [(e.clientX - r.left) * 900 / r.width, (e.clientY - r.top) * 460 / r.height]; };
  can.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); can.setPointerCapture(e.pointerId);
    const [x, y] = pos(e); S.down = true; S.px = x; S.py = y; S.downY = y;
    if (S.step === 'picked') { show('jiao'); return; }
    if (S.step === 'tie' && !S.slip.on && Math.hypot(x - S.slip.x, y - S.slip.y) > 60) S.down = false;
  });
  can.addEventListener('pointermove', e => {
    const [x, y] = pos(e), dx = S.px == null ? 0 : x - S.px, dist = S.px == null ? 0 : Math.hypot(x - S.px, y - S.py);
    S.px = x; S.py = y;
    if (!S.down) return;
    if (S.step === 'shake' && !S.pop) shake(dx);
    else if (S.step === 'tie' && !S.tiedNow) tieMove(x, y, dist);
  });
  const up = () => {
    if (S.down && S.step === 'jiao') toss();
    if (S.down && S.step === 'tie') tieDrop();
    S.down = false; S.knotLast = null;
  };
  can.addEventListener('pointerup', up); can.addEventListener('pointercancel', () => { S.down = false; });
  const key = e => {
    if (!m.isConnected) { removeEventListener('keydown', key); return; }
    if (S.step === 'shake' && !S.pop && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { e.preventDefault(); shake(e.code === 'ArrowLeft' ? -60 : 60); }
    else if (S.step === 'picked' && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); show('jiao'); }
    else if (S.step === 'jiao' && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); toss(); }
  };
  addEventListener('keydown', key);
  // ---- 畫面 ----
  const t0 = performance.now();
  let last = t0;
  (function loop(now) {
    if (!m.isConnected) { removeEventListener('keydown', key); return; }
    const t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now;
    S.vt += -S.tilt * 18 * dt; S.vt *= Math.pow(0.02, dt); S.tilt += S.vt * dt * 10; S.tilt = Math.max(-0.5, Math.min(0.5, S.tilt));
    for (const s of S.sticks) s.j = S.reduce ? 0 : Math.sin(t * 40 + s.o) * Math.min(1, Math.abs(S.vt) * 3) * 6;
    S.fx = S.fx.filter(f => (f.k += 0.02) < 1);
    withCtx(cctx, () => drawTempleRoom(S, t, today));
    requestAnimationFrame(loop);
  })(t0);
  show(from);
  if (from === 'shake') catLine(C.cat.shake);
}

/** 廟裡：供桌、蠟燭、籤筒／筊杯／籤架 */
function drawTempleRoom(S, t, today) {
  const W2 = 900, H2 = 460;
  const g = ctx.createLinearGradient(0, 0, 0, H2); g.addColorStop(0, '#5A2620'); g.addColorStop(1, '#3A1814');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W2, H2);
  // 牆上的格窗和匾額
  ctx.fillStyle = '#7A3A2E'; for (let i = 0; i < 2; i++) { const x = 60 + i * 680; ctx.fillRect(x, 50, 100, 130); ctx.strokeStyle = '#B5862D'; ctx.lineWidth = 3; ctx.strokeRect(x, 50, 100, 130); ctx.beginPath(); for (let k = 1; k < 4; k++) { ctx.moveTo(x + k * 25, 50); ctx.lineTo(x + k * 25, 180); ctx.moveTo(x, 50 + k * 32); ctx.lineTo(x + 100, 50 + k * 32); } ctx.lineWidth = 1.5; ctx.stroke(); }
  ctx.fillStyle = '#2A1410'; rr(330, 24, 240, 50, 6); ctx.fill(); ctx.strokeStyle = '#E8B860'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#E8B860'; ctx.font = `bold 26px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('有　求　必　聽', 450, 50);
  // 燈籠
  [[250, 110], [650, 110]].forEach(([x, y], i) => { const sw = S.reduce ? 0 : Math.sin(t * 1.4 + i) * 3; glow(x + sw, y, 80, 0.35, '255,120,80'); ctx.fillStyle = '#D9443A'; ctx.beginPath(); ctx.ellipse(x + sw, y, 26, 32, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#B5862D'; ctx.fillRect(x - 12 + sw, y - 36, 24, 6); ctx.fillRect(x - 12 + sw, y + 30, 24, 6); ctx.fillStyle = '#FAD27A'; ctx.font = `bold 18px ${FONT}`; ctx.fillText('福', x + sw, y + 1); });
  // 地板
  ctx.fillStyle = '#6A4632'; ctx.fillRect(0, 380, W2, 80);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1; for (let x = 0; x < W2; x += 90) { ctx.beginPath(); ctx.moveTo(x, 380); ctx.lineTo(x - 30, 460); ctx.stroke(); }
  if (S.step === 'tie' || S.step === 'rack') { drawRack(S, t); return; }
  // 供桌
  ctx.fillStyle = '#8A3A2A'; ctx.fillRect(170, 250, 560, 22); ctx.fillStyle = '#6E2C20'; ctx.fillRect(190, 272, 520, 108);
  ctx.fillStyle = '#E8B860'; ctx.fillRect(190, 300, 520, 4);
  // 蠟燭與香爐
  [[230, 250], [670, 250]].forEach(([x, y], i) => { ctx.fillStyle = '#E24B4A'; ctx.fillRect(x - 7, y - 50, 14, 50); const fl = S.reduce ? 0 : Math.sin(t * 9 + i * 2) * 2; glow(x, y - 60, 40, 0.5); ctx.fillStyle = '#FFD27A'; ctx.beginPath(); ctx.ellipse(x + fl * 0.3, y - 60, 5, 10 + fl, 0, 0, 7); ctx.fill(); });
  ctx.fillStyle = '#B5862D'; ctx.beginPath(); ctx.ellipse(330, 246, 34, 10, 0, 0, 7); ctx.fill(); ctx.fillRect(298, 222, 64, 24);
  for (let i = 0; i < 3; i++) { const x = 318 + i * 12; ctx.strokeStyle = '#7A3A2E'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, 222); ctx.lineTo(x, 180); ctx.stroke(); ctx.fillStyle = '#FF8A5A'; ctx.beginPath(); ctx.arc(x, 180, 2.5, 0, 7); ctx.fill();
    if (!S.reduce) { ctx.strokeStyle = 'rgba(230,220,210,0.25)'; ctx.lineWidth = 2; ctx.beginPath(); for (let k = 0; k < 8; k++) { const yy = 178 - k * 10, xx = x + Math.sin(t * 1.2 + k * 0.7 + i) * (3 + k); k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); } }
  if (S.step === 'shake' || S.step === 'picked') drawTube(S, t);
  if (S.step === 'picked' || (S.step === 'shake' && S.pop)) drawPopStick(S, t);
  if (S.step === 'jiao') drawJiao(S, t);
  // 貓坐在角落
  drawCat(800, 410, 1.6, -1, t, true);
}
function drawTube(S, t) {
  const [x, y] = TEMPLE.tube;
  ctx.save(); ctx.translate(x, y + 40); ctx.rotate(S.tilt); ctx.translate(0, -40);
  for (const s of S.sticks) { ctx.fillStyle = '#E9C98A'; ctx.fillRect(s.o - 2, -60 - s.h + 60 + s.j - 40, 4, s.h); ctx.fillStyle = '#C94A3A'; ctx.fillRect(s.o - 2, -40 - s.h + 60 + s.j - 40, 4, 8); }
  ctx.fillStyle = '#9A5A34'; rr(-52, -50, 104, 120, 8); ctx.fill();
  ctx.fillStyle = '#7A4428'; ctx.fillRect(-52, -30, 104, 8); ctx.fillRect(-52, 44, 104, 8);
  ctx.fillStyle = '#F3E6CF'; rr(-20, -14, 40, 52, 4); ctx.fill();
  ctx.fillStyle = PAL.ink; ctx.font = `bold 18px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('籤', 0, 2); ctx.fillText('筒', 0, 24);
  ctx.restore();
  if (S.step === 'shake' && !S.pop && S.power < 1) { const a = S.reduce ? 0 : Math.sin(t * 4) * 18; ctx.fillStyle = 'rgba(255,240,210,0.85)'; ctx.font = `bold 30px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('←　→', x + a, y + 110); }
}
function drawPopStick(S, t) {
  const [x, y] = TEMPLE.tube, k = S.pop ? S.pop.k : 1;
  const sx = x + k * 150, sy = y - 120 * Math.sin(k * Math.PI) + k * 90 - 40, rot = k * 1.4;
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(rot - Math.PI / 2 * (1 - k));
  glow(0, 0, 50, 0.4 * k);
  ctx.fillStyle = '#E9C98A'; ctx.fillRect(-60, -6, 120, 12); ctx.fillStyle = '#C94A3A'; ctx.fillRect(48, -6, 12, 12);
  ctx.restore();
  if (S.step === 'picked') {
    ctx.fillStyle = 'rgba(255,251,242,0.95)'; rr(sx - 60, sy - 70, 120, 40, 20); ctx.fill();
    ctx.fillStyle = PAL.ink; ctx.font = `bold 20px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`第 ${S.pickN} 籤`, sx, sy - 50);
    if (!S.reduce) { ctx.strokeStyle = `rgba(255,210,122,${0.5 + 0.5 * Math.sin(t * 5)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sx, sy, 70, 0, 7); ctx.stroke(); }
  }
}
/** 兩個筊杯：flat=平面朝上（淺色），round=凸面朝上（紅） */
function drawJiao(S, t) {
  const J = S.jiao, k = J ? J.k : 0;
  const faces = J && J.res ? { holy: ['flat', 'round'], laugh: ['flat', 'flat'], no: ['round', 'round'] }[J.res] : null;
  [[-1, 380], [1, 520]].forEach(([side, bx], i) => {
    const h = Math.sin(k * Math.PI) * 220, x = 450 + (bx - 450) * (0.4 + 0.6 * k), y = 400 - h - (J ? 0 : 0);
    const spin = J && !J.res ? k * 14 + i : 0;
    ctx.save(); ctx.translate(x, J ? y : 400); ctx.rotate(J && !J.res ? spin * 0.3 : side * 0.2);
    const sy = J && !J.res ? Math.cos(spin) : 1, face = faces ? faces[i] : (Math.cos(spin) > 0 ? 'flat' : 'round');
    ctx.scale(1, Math.max(0.15, Math.abs(sy)));
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; if (!J || J.res) { ctx.beginPath(); ctx.ellipse(0, 18, 46, 8, 0, 0, 7); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-46, 0); ctx.quadraticCurveTo(0, -38 * side * 0 - 38, 46, 0); ctx.quadraticCurveTo(0, 14, -46, 0); ctx.closePath();
    ctx.fillStyle = face === 'flat' ? '#E8A87C' : '#C9302A'; ctx.fill(); ctx.strokeStyle = '#7A1E18'; ctx.lineWidth = 3; ctx.stroke();
    if (face === 'round') { ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-24, -14); ctx.quadraticCurveTo(0, -26, 22, -16); ctx.stroke(); }
    ctx.restore();
  });
  if (!J) { const a = S.reduce ? 0 : Math.abs(Math.sin(t * 3)) * 14; ctx.fillStyle = 'rgba(255,240,210,0.85)'; ctx.font = `bold 28px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('↑', 450, 330 - a); }
  if (J && J.res) {
    const name = CITYD.temple.jiao[J.res].name;
    ctx.fillStyle = J.res === 'holy' ? 'rgba(255,220,140,0.95)' : 'rgba(255,251,242,0.9)'; rr(390, 300, 120, 44, 22); ctx.fill();
    ctx.fillStyle = PAL.ink; ctx.font = `bold 22px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(name, 450, 323);
    if (J.res === 'holy') glow(450, 400, 120, 0.4);
  }
}
/** 籤架：兩條繩子，上面綁著以前的籤；綁籤時還有手上這一支 */
function drawRack(S, t) {
  const y1 = 150, y2 = 270, x0 = 470, x1 = 840;
  ctx.fillStyle = '#8A5A34'; ctx.fillRect(x0 - 14, 90, 14, 300); ctx.fillRect(x1, 90, 14, 300); ctx.fillRect(x0 - 24, 84, x1 - x0 + 58, 14);
  ctx.strokeStyle = '#E9D6B4'; ctx.lineWidth = 3;
  [y1, y2].forEach(y => { ctx.beginPath(); ctx.moveTo(x0, y); ctx.quadraticCurveTo((x0 + x1) / 2, y + 12, x1, y); ctx.stroke(); });
  const n = (prog.tied || 0) - (S.tiedNow ? 1 : 0);
  for (let i = 0; i < n; i++) { const x = x0 + 30 + ((i * 47) % 320), y = i % 2 ? y2 : y1, sw = S.reduce ? 0 : Math.sin(t * 1.5 + i) * 0.06; drawTiedSlip(x, y, sw); }
  // 左邊：說明牌
  ctx.fillStyle = '#F3E6CF'; rr(70, 110, 260, 150, 8); ctx.fill(); ctx.strokeStyle = '#B5862D'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = PAL.ink; ctx.font = `bold 22px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(CITYD.temple.rackTitle, 200, 140);
  ctx.font = `16px ${FONT}`; ctx.fillText(`綁了 ${prog.tied || 0} 支`, 200, 176); ctx.fillText('壞運留在這裡', 200, 206); ctx.fillText('好好的回家', 200, 232);
  if (S.step === 'tie' && S.slip) {
    const sl = S.slip;
    if (!sl.on) { const [sx, sy] = [x0 + 30 + (((prog.tied || 0) * 47) % 320), (prog.tied || 0) % 2 ? y2 : y1]; ctx.strokeStyle = `rgba(255,210,122,${0.4 + 0.4 * Math.sin(t * 5)})`; ctx.lineWidth = 3; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(sx, sy, 30, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    if (sl.on) {
      const [kx, ky] = sl.knot, k = Math.min(1, S.knotA / (tune.knot_turns * 2 * Math.PI));
      drawTiedSlip(kx, ky, 0, k);
      if (!S.tiedNow) { ctx.strokeStyle = 'rgba(255,210,122,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(kx, ky, 60, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.stroke(); ctx.strokeStyle = 'rgba(255,210,122,0.2)'; ctx.beginPath(); ctx.arc(kx, ky, 60, 0, 7); ctx.stroke(); }
    } else {
      ctx.save(); ctx.translate(sl.x, sl.y); ctx.rotate(-0.2);
      ctx.fillStyle = '#FFF8EA'; ctx.fillRect(-14, -50, 28, 100); ctx.strokeStyle = '#C94A3A'; ctx.lineWidth = 2; ctx.strokeRect(-14, -50, 28, 100);
      ctx.fillStyle = '#C94A3A'; ctx.font = `bold 14px ${FONT}`; ctx.textAlign = 'center'; ctx.font = `bold 12px ${FONT}`; ctx.fillText(prog.fortune ? fortuneBy(prog.fortune.n).grade : "凶", 0, -30); ctx.restore();
    }
  }
  for (const f of S.fx) if (f.k > 0) { ctx.globalAlpha = 1 - f.k; star5(f.x, f.y - f.k * 40, 8, PAL.lamp, '#B5862D'); ctx.globalAlpha = 1; }
  drawCat(120, 410, 1.6, 1, t, true);
}
/** 一支折起來綁在繩上的籤；knot 0→1 表示繩結綁了多少 */
function drawTiedSlip(x, y, sw, knot = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(sw);
  ctx.fillStyle = '#FFF8EA'; ctx.fillRect(-8, 6, 16, 52); ctx.strokeStyle = 'rgba(180,150,110,0.8)'; ctx.lineWidth = 1; ctx.strokeRect(-8, 6, 16, 52);
  ctx.strokeStyle = '#C94A3A'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-4, 20); ctx.lineTo(4, 20); ctx.moveTo(-4, 30); ctx.lineTo(4, 30); ctx.stroke();
  ctx.fillStyle = '#FFF8EA'; ctx.beginPath(); ctx.ellipse(0, 2, 6 + 6 * knot, 6, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#B59A70'; ctx.stroke();
  ctx.restore();
}

/** 小城裡的小廟（等角）：紅牆、綠色燕尾屋頂、燈籠；門在正面中間 */
function drawTemple(s, t) {
  const { gx, gy0, w, d } = s, h = 120, gy1 = gy0 + d, gx1 = gx + w;
  const P = (u, z, out = 0) => iso(gx + u, gy1 + out, z), Q = (v, z) => iso(gx1, gy0 + v, z);
  // 台基
  poly([P(-0.2, 0, 0.3), P(w + 0.2, 0, 0.3), P(w + 0.2, 10, 0.3), P(-0.2, 10, 0.3)], '#8A7A6A');
  poly([P(0, 0), P(w, 0), P(w, h), P(0, h)], '#B8443A');
  poly([Q(0, 0), Q(d, 0), Q(d, h), Q(0, h)], '#9A3830');
  // 柱子
  [0.15, w - 0.35].forEach(u => poly([P(u, 0, 0.15), P(u + 0.2, 0, 0.15), P(u + 0.2, h - 8, 0.15), P(u, h - 8, 0.15)], '#D9443A', '#7A1E18', 1.5));
  // 門與門神色塊
  const du0 = w / 2 - 0.55, du1 = w / 2 + 0.55;
  poly([P(du0, 0), P(du1, 0), P(du1, 70), P(du0, 70)], '#5A2A22');
  poly([P(du0 + 0.06, 0), P(w / 2 - 0.02, 0), P(w / 2 - 0.02, 64), P(du0 + 0.06, 64)], '#C9302A');
  poly([P(w / 2 + 0.02, 0), P(du1 - 0.06, 0), P(du1 - 0.06, 64), P(w / 2 + 0.02, 64)], '#C9302A');
  for (const u of [w / 2 - 0.28, w / 2 + 0.28]) { const [x, y] = P(u, 34); ctx.fillStyle = '#E8B860'; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); }
  // 側窗（八角窗）
  [[0.5], [w - 1.0]].forEach(([u]) => { const [x, y] = P(u + 0.25, 50); ctx.fillStyle = '#F7DFB0'; ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.fill(); glow(x, y, 30, 0.3); ctx.strokeStyle = '#5A2A22'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.lineTo(x + 14, y); ctx.moveTo(x, y - 14); ctx.lineTo(x, y + 14); ctx.stroke(); });
  // 匾額
  poly([P(w / 2 - 0.8, 80), P(w / 2 + 0.8, 80), P(w / 2 + 0.8, 100), P(w / 2 - 0.8, 100)], '#2A1410', '#E8B860', 2);
  const [tx, ty] = P(w / 2, 90);
  ctx.save(); ctx.translate(tx, ty); ctx.transform(1, -0.5, 0, 1, 0, 0); ctx.fillStyle = '#E8B860'; ctx.font = `bold 13px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s.name, 0, 1); ctx.restore();
  // 屋頂：綠瓦＋往上翹的燕尾
  const R0 = h + 4, R1 = h + 46, o = 0.35;
  poly([iso(gx - o, gy1 + o, R0), iso(gx1 + o, gy1 + o, R0), iso(gx1 - 0.2, gy0 + d / 2, R1), iso(gx + 0.2, gy0 + d / 2, R1)], '#3F7A5A', '#24503A', 2);
  poly([iso(gx1 + o, gy1 + o, R0), iso(gx1 + o, gy0 - o, R0), iso(gx1 - 0.2, gy0 + d / 2, R1)], '#346A4C', '#24503A', 2);
  const [ax, ay] = iso(gx + 0.2, gy0 + d / 2, R1), [bx, by] = iso(gx1 - 0.2, gy0 + d / 2, R1);
  ctx.strokeStyle = '#C9302A'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(ax - 14, ay - 4, ax - 22, ay - 22); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + 14, by - 4, bx + 22, by - 22); ctx.stroke();
  const [lx, ly] = iso(gx - o, gy1 + o, R0), [rx, ry] = iso(gx1 + o, gy1 + o, R0);
  ctx.beginPath(); ctx.moveTo(lx, ly); ctx.quadraticCurveTo(lx - 8, ly - 2, lx - 12, ly - 14); ctx.moveTo(rx, ry); ctx.quadraticCurveTo(rx + 8, ry - 2, rx + 12, ry - 14); ctx.stroke(); ctx.lineCap = 'butt';
  // 燈籠
  [0.45, w - 0.45].forEach((u, i) => { const [x, y] = P(u, h - 14, 0.3), sw = RM() ? 0 : Math.sin(t * 1.6 + i) * 2; glow(x + sw, y + 10, 46, 0.4, '255,120,80'); ctx.strokeStyle = '#2A1410'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + sw, y + 2); ctx.stroke(); ctx.fillStyle = '#E24B4A'; ctx.beginPath(); ctx.ellipse(x + sw, y + 14, 10, 13, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#B5862D'; ctx.fillRect(x - 5 + sw, y + 1, 10, 3); ctx.fillRect(x - 5 + sw, y + 25, 10, 3); });
  const [gx2, gy2] = P(w / 2, 20); glow(gx2, gy2, 110, 0.22, '255,150,90');
}
/** 小廟門口的籤架（小城裡）：綁的籤越多，上面白白的越多 */
function drawTownRack(gx, gy, t) {
  const [x, y] = iso(gx, gy);
  ctx.strokeStyle = '#5A3A24'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 30, y); ctx.lineTo(x - 30, y - 56); ctx.moveTo(x + 30, y); ctx.lineTo(x + 30, y - 56); ctx.moveTo(x - 36, y - 56); ctx.lineTo(x + 36, y - 56); ctx.stroke();
  ctx.strokeStyle = '#E9D6B4'; ctx.lineWidth = 1.5; [44, 30].forEach(h => { ctx.beginPath(); ctx.moveTo(x - 30, y - h); ctx.quadraticCurveTo(x, y - h + 4, x + 30, y - h); ctx.stroke(); });
  const n = Math.min(prog.tied || 0, 16);
  for (let i = 0; i < n; i++) { const xx = x - 24 + ((i * 7) % 48), yy = y - (i % 2 ? 30 : 44) + 2, sw = RM() ? 0 : Math.sin(t * 2 + i) * 1.2; ctx.fillStyle = '#FFF8EA'; ctx.fillRect(xx - 2 + sw, yy, 4, 10); }
}
