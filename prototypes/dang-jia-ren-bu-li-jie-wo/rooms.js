// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「探索 → 變強 → 對質」一整圈玩起來是不是真的在「玩」，而不是在看故事？
// Date: 2026-12-08
//
// 每個劇情房間自己的規則。共用的流程（門、推理板、對質、封印點、藏錢）在 game.js；
// 這裡只放「這個房間的東西點了會怎樣」。每個劇情提供：
//   init(R, solved)          房間的初始狀態（solved＝已經解完、重玩時）
//   interact(id, h, R, L)    點了物件；沒處理就回傳 false（會改用 look 文字）
//   combine(item, id, R)     拿背包的東西點物件；對不上回傳 false
//   objective(R)             貓的提示要講哪一段（storyN.js 的 hints 的 key）
//   選用：visible(s, R)、itemClick(id)、onFrag(key, h, R)、onUnlock()、pointerDown(s, e, x, y)
'use strict';

const ROOM_LOGIC = {};

// ---------------------------------------------------------------------------------------------
// 劇情 3：餐桌（搬椅子拿合照 → 合照背面的色卡 → 滴定實驗；翻垃圾桶的紙條 → 修課路徑圖；照片牆排序）
// 狀態對照文字稿附錄：hasSeenColorCard（合照翻面過）、titrationDone、hasStrips、bookSolved（roadmapDone）、wallSolved（photoWallDone）
ROOM_LOGIC.story3 = {
  init(R, solved) {
    Object.assign(R, { steam: true, hasPhoto: solved, photoSeen: solved, hasSeenColorCard: solved, calendarSeen: solved,
      titrOpened: solved, titrationDone: solved, titrVal: tune.titr_start, chairMoved: solved, chairDrag: null,
      trashTip: solved ? 1 : 0, hasStrips: solved, stripOrder: null, bookSolved: solved, wallSolved: solved, wallMess: [3, 0, 4, 1, 2] });
    if (solved) R.inv = [{ id: 'photo' }];
  },
  visible(s, R) {
    if (s.id === 'dadchair') return !R.chairMoved;
    if (s.id === 'money_chair') return R.chairMoved && !R.moneyGot.s3_chair;
    return null;
  },
  interact(id, h, R, L) {
    switch (id) {
      case 'cabinet':
        if (R.titrationDone) catSay(L.cabinetOpen, 2);
        else if (!R.titrOpened) say([{ who: '阿澄（心裡）', text: L.cabinet }], openTitration); // 第一次：先說為什麼要做這個實驗
        else openTitration();
        return;
      case 'calendar': openCalendar(); return;
      case 'frame':
        if (R.hasPhoto) catSay(L.frameOpen, 2);
        else if (R.chairMoved) takePhoto();
        else { catSay(L.frame, 3); SFX.wrong(); }
        return;
      case 'book':
        if (R.bookSolved) showClue('redpen');
        else if (R.hasStrips) openStrips();
        else catSay(L.book, 4);
        return;
      case 'wall': R.wallSolved ? openWallView() : openSort(); return;
      case 'trash':
        if (R.hasStrips) catSay(L.trashAgain, 2);
        else if (!R.trashTip) { SFX.thump(1); gs.to(R, { trashTip: 1, duration: D(0.5), ease: 'bounce.out', onComplete: () => tipTrash3(h) }); }
        return;
      case 'dadchair': catSay(R.chairMoved ? L.chairDone : L.chairDrag + `<small>${L.chairDragSub}</small>`, 3); return;
    }
    return false;
  },
  combine(item, id, R) {
    if (item === 'photo') {
      if (id === 'cabinet') { R.titrationDone ? catSay(ST.look.cabinetOpen, 2) : openTitration(); return; }
      if (id === 'calendar') { openCalendar(); return; }
      openPhoto(); return;
    }
    if (item === 'strips' && id === 'book') { R.bookSolved ? showClue('redpen') : R.hasStrips ? openStrips() : catSay(ST.look.stripsNeed, 3); return; }
    return false;
  },
  itemClick(id) { if (id === 'photo') { openPhoto(); return true; } return false; },
  pointerDown(s, e, x) { if (s.id === 'dadchair' && !state.room.chairMoved) { startChairDrag(e, x); return true; } return false; },
  objective(R) {
    if (!R.hasPhoto) return 'chair';
    if (!R.hasSeenColorCard) return 'photo';
    if (!R.titrationDone) return R.titrOpened ? 'titrate' : 'lab';
    if (!R.hasStrips) return 'strips';
    if (!R.bookSolved) return 'book';
    if (!R.wallSolved) return 'wall';
    return 'door';
  },
};
/** 劇情 3：垃圾桶翻倒後，一次撿到 5 條紙條，底下還有補習班傳單（誤導線索，不算進 3/3） */
function tipTrash3(h) {
  const R = state.room, L = ST.look; if (R.hasStrips) return;
  R.hasStrips = true; SFX.snap(); addItem('strips', h);
  catSay(L.trash);
  giveClue(ST.misleadId, h.x + h.w / 2, h.y + h.h / 2);
  catSay(L.stripsGot + `<small>${L.stripsGotSub}</small>`);
}

// ---- 劇情 3 機關 1：重現滴定變色實驗 ----
/** 滴一次（純函式）：a = 'soda' 小蘇打水、'vinegar' 白醋、'reset' 倒掉重配。突躍區裡小蘇打水一次加比較多 */
function titrStep(v, a) {
  if (a === 'reset') return tune.titr_start;
  if (a === 'vinegar') return Math.max(0, v - tune.titr_vinegar);
  const jump = v >= tune.titr_jump_from && v <= tune.titr_jump_to;
  return Math.min(100, v + (jump ? tune.titr_soda_jump : tune.titr_soda));
}
/** 數值落在哪一段色階（bands 照 max 由小到大） */
function titrBand(v, bands = ST.puzzles.titration.bands) { return bands.find(b => v <= b.max) || bands[bands.length - 1]; }

/**
 * 劇情 3：重現變色實驗。左邊是燒杯和色階條（顏色同時有文字和游標，不必靠辨色），右邊是目標色卡。
 * 合照還沒翻面時，色卡是虛線空框，「對照色卡完成」鎖住。調錯不扣分，可以滴白醋拉回或倒掉重配。
 */
function openTitration() {
  const T = ST.puzzles.titration, R = state.room, card = R.hasSeenColorCard, bands = T.bands;
  R.titrOpened = true;
  const tgt = bands.find(b => b.target), tgtFrom = bands[bands.indexOf(tgt) - 1].max;
  let prev = 0;
  const segs = bands.map(b => { const w = b.max - prev; prev = b.max; return `<i style="flex:${w};background:${b.color}"></i>`; }).join('');
  const html = `<h2>${T.title}</h2><p class="sub">${T.sub}</p>
    <div class="ti">
      <div class="ti-l">
        <div class="ti-stage" id="tiStage">${titrStageSVG(titrBand(R.titrVal, bands).color)}</div>
        <div class="ti-name">目前：<b id="tiName"></b></div>
        <div class="ti-scale" aria-hidden="true">
          ${card ? `<div class="ti-tgt" style="left:${tgtFrom}%;width:${tgt.max - tgtFrom}%"><span>目標</span></div>` : ''}
          <div class="ti-bar">${segs}</div><div class="ti-cur" id="tiCur"></div>
          <div class="ti-ends"><span>偏酸</span><span>偏鹼</span></div>
        </div>
      </div>
      <div class="ti-r">${card
        ? `<div class="ti-card"><div class="sw" style="background:${T.card.color}"></div><b>${T.card.name}</b></div>`
        : `<div class="ti-card none"><span>${T.noCard}</span></div>`}</div>
    </div>
    <div class="ti-msg" id="tiMsg" role="status"></div>
    <div class="row ti-btns">
      <button class="btn ghost" data-a="vinegar">${T.btn.vinegar}</button><button class="btn ghost" data-a="soda">${T.btn.soda}</button>
      <button class="btn ghost" data-a="reset">${T.btn.reset}</button><button class="btn warm" id="tiOk"${card ? '' : ' disabled title="還沒有目標色卡"'}>${T.btn.check}</button>
    </div>`;
  const m = openModal(html, { style: 'width:820px' });
  const liq = m.querySelector('#tiLiq'), stage = m.querySelector('#tiStage'), msg = m.querySelector('#tiMsg');
  let busy = false;
  const line = b => b.target && !card ? b.lineNoCard : b.line;
  function paint() {
    const b = titrBand(R.titrVal, bands);
    if (liq) liq.style.fill = b.color;
    m.querySelector('#tiName').textContent = b.name;
    m.querySelector('#tiCur').style.left = R.titrVal + '%';
    msg.textContent = line(b);
  }
  function wobble() { const g = m.querySelector('#tiBeaker'); if (g && !RM()) gs.fromTo(g, { rotation: -2.5 }, { rotation: 0, duration: 0.5, ease: 'elastic.out(1,0.35)', transformOrigin: '50% 100%' }); }
  /** 液滴從滴管落進燒杯，落下後才變色（減少動態效果：不播液滴，直接淡入新顏色） */
  function drop(a) {
    sfxTone(a === 'soda' ? 1180 : 980, 0.06, 'sine', 0.1);
    if (RM()) { paint(); return; }
    const d = document.createElement('div'); d.className = 'ti-drop ' + a; stage.append(d);
    gs.fromTo(d, { y: 0, opacity: 1 }, { y: 104, duration: tune.titr_drop_time, ease: 'power2.in', onComplete: () => { d.remove(); sfxTone(620, 0.08, 'sine', 0.08); paint(); wobble(); } });
  }
  m.querySelectorAll('[data-a]').forEach(btn => btn.onclick = () => {
    if (busy) return; const a = btn.dataset.a;
    R.titrVal = titrStep(R.titrVal, a);
    if (a === 'reset') {
      SFX.water(); setTimeout(() => SFX.water(), 140);
      if (liq && !RM()) gs.fromTo(liq, { opacity: 0.15 }, { opacity: 1, duration: 0.6, ease: 'power1.out' });
      paint();
    } else drop(a);
  });
  m.querySelector('#tiOk').onclick = () => {
    if (busy || !card) return;
    const b = titrBand(R.titrVal, bands);
    if (!b.target) {
      SFX.wrong(); msg.textContent = line(b);
      if (!RM()) gs.fromTo(m.querySelector('.ti-card'), { x: -8 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.3)' });
      return;
    }
    busy = true; R.titrationDone = true; SFX.chime();
    m.querySelectorAll('.ti-btns button').forEach(x => x.disabled = true);
    m.querySelector('.ti').classList.add('ok');
    setTimeout(() => { closeModal(m); say(T.done, () => giveClue(T.clue, ...T.at)); }, 900);
  };
  paint();
}
/** 實驗台：白醋、燒杯（id="tiLiq" 是液體，c 是打開時的顏色）、小蘇打水。300×230 */
function titrStageSVG(c) {
  return `<svg viewBox="0 0 300 230" width="300" height="230" style="display:block;overflow:visible">
    <ellipse cx="150" cy="222" rx="140" ry="7" fill="rgba(60,50,40,0.12)"/>
    <g><rect x="14" y="132" width="42" height="86" rx="8" fill="#F3EBC8" stroke="#8C6A4A" stroke-width="2"/><rect x="24" y="116" width="22" height="18" rx="3" fill="#C9B38A" stroke="#8C6A4A" stroke-width="2"/>
      <rect x="18" y="160" width="34" height="30" rx="3" fill="#fff"/><text x="35" y="180" font-size="13" text-anchor="middle" fill="#8A5A1E" font-weight="bold">白醋</text></g>
    <g><rect x="244" y="132" width="42" height="86" rx="8" fill="#FFFFFF" stroke="#7A8590" stroke-width="2"/><rect x="254" y="116" width="22" height="18" rx="3" fill="#9AA6AE" stroke="#7A8590" stroke-width="2"/>
      <rect x="246" y="156" width="38" height="40" rx="3" fill="#E8EEF2"/><text x="265" y="173" font-size="12" text-anchor="middle" fill="#2F4677" font-weight="bold">小蘇打</text><text x="265" y="189" font-size="12" text-anchor="middle" fill="#2F4677" font-weight="bold">水</text></g>
    <g id="tiBeaker">
      <path d="M86 64 L92 206 Q94 220 108 220 L192 220 Q206 220 208 206 L214 64 Z" fill="rgba(235,245,250,0.5)"/>
      <path id="tiLiq" d="M92 128 L94 206 Q95 216 106 216 L194 216 Q205 216 206 206 L208 128 Z" fill="${c}" style="fill:${c};transition:fill .6s ease"/>
      <path d="M86 64 L92 206 Q94 220 108 220 L192 220 Q206 220 208 206 L214 64" fill="none" stroke="#5A6280" stroke-width="3" stroke-linejoin="round"/>
      <path d="M80 62 Q86 58 92 62 M208 62 Q214 58 220 62" stroke="#5A6280" stroke-width="3" fill="none" stroke-linecap="round"/>
      <g stroke="#5A6280" stroke-width="2" opacity=".55"><path d="M196 100 h10 M198 130 h8 M196 160 h10 M198 190 h8"/></g>
      <path d="M100 76 L102 124" stroke="rgba(255,255,255,0.8)" stroke-width="5" stroke-linecap="round"/>
    </g>
    <g><rect x="140" y="-6" width="20" height="30" rx="6" fill="#E8786E" stroke="#8C4A3E" stroke-width="2"/><path d="M144 24 L156 24 L152 46 L148 46 Z" fill="rgba(235,245,250,0.85)" stroke="#5A6280" stroke-width="2"/></g>
  </svg>`;
}

// ---- 劇情 3 機關 2：重組被撕碎的自然組修課路徑圖 ----
/** 交換兩格（純函式，回傳新陣列） */
function stripSwap(order, a, b) { const o = order.slice(); [o[a], o[b]] = [o[b], o[a]]; return o; }
/** 幾格放對了：第 i 格放的正好是第 i 條 */
function stripsRight(order) { return order.filter((k, i) => k === i).length; }

const STRIP_W = 120, STRIP_GAP = 10;
/**
 * 修課路徑圖整頁（600×400），每條紙條只露出自己那 120 px。
 * 紅筆圈跨第 1～3 條、便利貼被撕成第 2、3 條兩半、底部箭頭貫穿五條：排對時接縫會對齊。
 * class="arw" 是箭頭：所在的紙條放對時變亮。
 */
function stripsPageSVG(S) {
  const ink = '#26304F', W = STRIP_W;
  const chip = (cx, y, t, c, strong) => `<rect x="${cx - 44}" y="${y}" width="88" height="28" rx="6" fill="#fff" stroke="${c}" stroke-width="2"/><text x="${cx}" y="${y + 19}" font-size="14" fill="${ink}" text-anchor="middle"${strong ? ' font-weight="bold"' : ''}>${t}</text>`;
  const filler = (x0, y0, n) => Array.from({ length: n }, (_, j) => `<rect x="${x0 + 16}" y="${y0 + j * 14}" width="${W - 32 - (j % 2) * 18}" height="5" rx="2" fill="#E4DCCB"/>`).join('');
  const cols = S.cols.map((c, i) => {
    const x0 = i * W, cx = x0 + W / 2;
    let g = `<rect x="${x0 + 8}" y="14" width="${W - 16}" height="32" rx="6" fill="${c.color}"/><text x="${cx}" y="35" font-size="14" font-weight="bold" fill="#fff" text-anchor="middle">${c.head}</text>`;
    c.items.forEach((t, j) => g += chip(cx, 62 + j * 42, t, c.color));
    if (c.ring) g += chip(cx, 176, c.ring, c.color, true);
    if (!c.items.length) g += filler(x0, 70, 5);
    if (!c.ring && c.items.length <= 2) g += filler(x0, 162, 4);
    return g;
  }).join('');
  const [nl, nr] = S.note, hand = `font-family="'Kaiti TC','BiauKai',serif" font-size="17" fill="#5A4410"`;
  return `<svg viewBox="0 0 600 400" width="600" height="400" style="display:block">
    <rect width="600" height="400" fill="#FFFDF6"/>
    ${cols}
    <ellipse cx="300" cy="190" rx="172" ry="36" fill="none" stroke="#E8564A" stroke-width="4"/>
    <ellipse cx="301" cy="191" rx="168" ry="33" fill="none" stroke="#E8564A" stroke-width="2.2" transform="rotate(-1.4 300 190)" opacity=".85"/>
    <g transform="rotate(-2 360 286)"><rect x="250" y="246" width="220" height="80" fill="#FFE27A"/><rect x="250" y="246" width="220" height="12" fill="#F5D45E"/>
      <text x="258" y="282" ${hand}>${nl[0]}</text><text x="258" y="310" ${hand}>${nl[1]}</text>
      <text x="366" y="282" ${hand}>${nr[0]}</text><text x="366" y="310" ${hand}>${nr[1]}</text></g>
    <g class="arw" fill="none" stroke-width="4" stroke-linecap="round"><path d="M48 366 H288 M342 366 H576"/></g>
    <g class="arwf"><path d="M288 356 L304 366 L288 376 Z M576 356 L592 366 L576 376 Z"/>
      <text x="12" y="371" font-size="15" font-weight="bold">${S.arrow[0]}</text><text x="308" y="371" font-size="15" font-weight="bold">${S.arrow[1]}</text></g>
  </svg>`;
}
/** 撕過的紙邊：左右兩邊鋸齒，每一條的齒都不一樣（固定的，不用亂數） */
function stripTorn(k) {
  const L = [], Rr = [];
  for (let j = 0; j <= 20; j++) { const y = j * 20; L.push(`${1 + ((k * 31 + j * 17) % 4)}px ${y}px`); Rr.unshift(`${STRIP_W - 1 - ((k * 23 + j * 11) % 4)}px ${y}px`); }
  return `polygon(${L.join(',')},${Rr.join(',')})`;
}
/**
 * 劇情 3：把 5 條紙條排回原樣。點一條選取、再點另一條互換（再點同一條取消）；也可以左右拖曳；
 * 鍵盤 ←／→ 移動、Enter 選取或交換。放對的那條底部箭頭會亮；五條都對了自動完成（沒有送出鈕）。
 * 排到一半關掉，下次打開還是原來的樣子（state.room.stripOrder）。
 */
function openStrips() {
  const S = ST.puzzles.strips, R = state.room, n = S.cols.length;
  let order = (R.stripOrder || S.start).slice(), sel = null, cur = 0, kb = false, done = false; // kb：用過方向鍵才顯示鍵盤游標
  const page = stripsPageSVG(S), slotX = i => 4 + i * (STRIP_W + STRIP_GAP), wrapW = slotX(n) - STRIP_GAP + 4;
  const m = openModal(`<h2>${S.title}</h2><p class="sub">${S.sub}</p>
    <div class="stw" id="stw" style="width:${wrapW}px">${S.cols.map((_, k) => `<div class="rstrip" data-k="${k}" data-drag="1"><div class="stc" style="clip-path:${stripTorn(k)}"><div style="margin-left:${-k * STRIP_W}px">${page}</div></div></div>`).join('')}</div>
    <p class="sub" style="text-align:center;margin-top:6px">${S.keys}</p><div class="err" id="stMsg" style="text-align:center"></div>`,
  { style: `width:${wrapW + 80}px`, onClose: () => removeEventListener('keydown', key, true) });
  const wrap = m.querySelector('#stw'), el = k => wrap.querySelector(`.rstrip[data-k="${k}"]`), msg = m.querySelector('#stMsg');
  function layout(animate) {
    order.forEach((k, i) => {
      const e = el(k), x = done ? (wrapW - n * STRIP_W) / 2 + i * STRIP_W : slotX(i);
      if (animate && !RM()) gs.to(e, { left: x, duration: D(0.25), ease: 'power2.out' }); else e.style.left = x + 'px';
      e.classList.toggle('ok', k === i); e.classList.toggle('sel', sel === i); e.classList.toggle('cur', kb && cur === i && !done);
    });
  }
  function swap(a, b) {
    order = stripSwap(order, a, b); R.stripOrder = order.slice(); SFX.snap(); layout(true);
    if (stripsRight(order) === n) { done = true; setTimeout(finish, 600); }
  }
  function pick(i) {
    if (done) return;
    if (sel == null) { sel = i; SFX.click(); }
    else if (sel === i) { sel = null; SFX.click(); }
    else { const a = sel; sel = null; swap(a, i); return; }
    layout(false);
  }
  S.cols.forEach((_, k) => {
    const e = el(k);
    e.addEventListener('pointerdown', ev => {
      if (done) return; ev.preventDefault(); ev.stopPropagation();
      const [sx] = toLogical(ev.clientX, ev.clientY), from = order.indexOf(k), x0 = slotX(from); let moved = false;
      const mv = e2 => { const [x] = toLogical(e2.clientX, e2.clientY); if (!moved && Math.abs(x - sx) > 6) { moved = true; e.classList.add('drag'); } if (moved) e.style.left = (x0 + x - sx) + 'px'; };
      const up = e2 => {
        removeEventListener('pointermove', mv); removeEventListener('pointerup', up); e.classList.remove('drag');
        if (!moved) { cur = from; pick(from); return; }
        const [x] = toLogical(e2.clientX, e2.clientY), to = Math.max(0, Math.min(n - 1, Math.round((x0 + x - sx - 4) / (STRIP_W + STRIP_GAP))));
        sel = null; cur = to;
        if (to === from) layout(true); else swap(from, to);
      };
      addEventListener('pointermove', mv); addEventListener('pointerup', up);
    });
  });
  function key(e) {
    if (!m.isConnected || done) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { if (kb) cur = Math.max(0, Math.min(n - 1, cur + (e.key === 'ArrowLeft' ? -1 : 1))); kb = true; layout(false); }
    else if (e.key === 'Enter' || e.key === ' ') { kb = true; pick(cur); }
    else return;
    e.preventDefault(); e.stopPropagation();
  }
  addEventListener('keydown', key, true);
  function finish() {
    SFX.chime(); wrap.classList.add('done'); layout(true);
    msg.innerHTML = `<span style="color:#26304F">${S.done}</span>`;
    setTimeout(() => { closeModal(m); R.bookSolved = true; removeItem('strips'); giveClue(S.clue, ...S.from); }, 2000);
  }
  layout(false);
}

// ---------------------------------------------------------------------------------------------
// 劇情 1：阿澄的房間。爸爸關了燈，房間很暗：先拿到床上的手機，打開手電筒，光跟著游標或手指走，
// 藏起來的紗布要照到才看得見。右手受傷只能用一隻手：拉鍊卡住要先找迴紋針勾。
// 聯絡簿那一頁被撕掉了，但下一頁留著筆壓的痕跡，要用光從旁邊斜斜照才讀得出來。
ROOM_LOGIC.story1 = {
  init(R, solved) {
    Object.assign(R, { dark: solved, torch: solved, light: null, bagOpen: solved, clipTaken: solved, trashTip: solved ? 1 : 0, bookSolved: solved, jacketDown: solved, phoneSeen: solved });
    if (solved) ['pillow', 'drawer', 'jacket'].forEach(k => R.found[k] = true);
  },
  visible(s, R) {
    if (s.frag) { // 紗布：關燈後要被手電筒照到才看得見、點得到
      const k = s.id.slice(5);
      if (R.found[k] || (k === 'jacket' && !R.jacketDown)) return false;
      return !R.dark || litAt(R, s.x + s.w / 2, s.y + s.h / 2);
    }
    return null;
  },
  interact(id, h, R, L) {
    switch (id) {
      case 'phone':
        if (!R.torch) { R.torch = true; SFX.learn(); catSay(L.torchOn + '<small>移動滑鼠（或用手指點）就能照亮那裡。</small>', 6); }
        openPhone1();
        return;
      case 'bag':
        if (R.bagOpen) showClue('nurse');
        else { catSay(L.bag + '<small>一隻手拉不開。也許可以找個東西勾住拉鍊頭。</small>', 4); SFX.wrong(); if (!RM()) { R.bagShake = 6; gs.to(R, { bagShake: 0, duration: 0.5, ease: 'elastic.out(1,0.3)' }); } }
        return;
      case 'pencup':
        if (R.clipTaken) { catSay(L.pencupEmpty, 2); return; }
        R.clipTaken = true; SFX.snap(); addItem('clip', h);
        catSay(L.pencup + '<small>點背包裡的迴紋針，再點書包。</small>', 4);
        return;
      case 'trash':
        if (R.trashTip) { catSay(L.trashAgain, 3); return; }
        SFX.thump(1);
        gs.to(R, { trashTip: 1, duration: D(0.5), ease: 'bounce.out', onComplete: () => catSay(L.trash, 6) });
        return;
      case 'book':
        if (R.bookSolved) showClue('dadmsg');
        else if (!R.torch) catSay(L.bookDark, 3);
        else openPress1();
        return;
      case 'jacket':
        if (!R.jacketDown) { R.jacketDown = true; SFX.page(); catSay(L.jacket, 3); }
        else catSay(L.jacketDown, 2);
        return;
    }
    return false;
  },
  combine(item, id, R) {
    if (item === 'clip' && id === 'bag') {
      if (R.bagOpen) { catSay('書包已經打開了。', 2); return; }
      R.bagOpen = true; removeItem('clip'); SFX.unlock(); state.shake = 0.15;
      say([{ who: '阿澄（心裡）', text: ST.look.bagOpen }], () => giveClue('nurse', 900, 470));
      return;
    }
    return false;
  },
  /** 紗布找到一處就說一句；三處都找到才是「其實很痛」這張線索 */
  onFrag(key, h, R) {
    const n = ST.frag.count;
    catSay(ST.frag.lines[key] + `<small>藏起來的紗布（${R.frags}/${n}）</small>`, 4);
    if (R.frags >= n) setTimeout(() => giveClue('gauze', h.x + h.w / 2, h.y), 1200);
  },
  objective(R) {
    if (!R.torch) return 'torch';
    if (!R.bagOpen && !R.clipTaken) return 'clip';
    if (!R.bagOpen) return 'bag';
    if (!R.bookSolved) return R.trashTip ? 'press' : 'trash';
    if (R.frags < ST.frag.count) return 'gauze';
    return 'door';
  },
};
/** 劇情 1：(x, y) 有沒有被照亮（手電筒、或還沒關燈） */
function litAt(R, x, y) {
  if (!R.dark) return true;
  if (!R.torch || !R.light) return false;
  return Math.hypot(R.light.x - x, R.light.y - y) < tune.light_radius * 0.85;
}
/** 劇情 1：爸爸傳來的訊息。往下滑才看得到最後一句 */
function openPhone1() {
  const P = ST.puzzles.phone, R = state.room;
  const m = openModal(`<h2>${P.title}</h2><p class="sub">${P.sub}</p>
    <div class="phone"><div class="pbar">${P.from}</div><div class="pscroll" id="pScroll">${P.msgs.map(t => `<div class="pmsg">${t}</div>`).join('')}<div class="pgap">（往下滑）</div><div class="pmsg last">${P.last}</div><div class="ptime">${P.time}</div></div></div>
    <p class="sub" id="pNote" style="min-height:24px"></p>`, { style: 'width:560px' });
  const sc = m.querySelector('#pScroll'); let saw = false;
  const check = () => { if (!saw && sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 8) { saw = true; R.phoneSeen = true; m.querySelector('#pNote').innerHTML = P.sawLast; SFX.page(); } };
  sc.addEventListener('scroll', check); sc.addEventListener('wheel', e => { e.stopPropagation(); }, { passive: true });
  if (!R.clues[ST.misleadId]) setTimeout(() => giveClue(ST.misleadId, 640, 300), 700);
}
/** 劇情 1：聯絡簿下一頁的筆壓痕跡。拖手機的光，從紙的旁邊斜斜照，一行一行讀出來 */
function openPress1() {
  const P = ST.puzzles.press, R = state.room, CW = 640, CH = 380, page = [130, 30, 380, 320];
  const m = openModal(`<h2>${P.title}</h2><p class="sub">${P.sub}</p><canvas id="prCan" width="${CW}" height="${CH}" style="width:${CW}px;height:${CH}px;display:block;margin:8px auto;border-radius:10px;touch-action:none;cursor:grab"></canvas><p class="sub" id="prMsg" style="text-align:center;min-height:24px"></p>`, { style: 'width:700px' });
  const cv = m.querySelector('#prCan'), c2 = cv.getContext('2d');
  const shown = P.lines.map(() => 0), got = P.lines.map(() => false), lineY = P.lines.map((_, i) => page[1] + 70 + i * 50);
  let L = { x: 320, y: 362 }, drag = false, done = false; // 從紙的正下方開始：正面照看不到壓痕
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / VIEW.s, y: (e.clientY - r.top) / VIEW.s }; };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); drag = true; L = pos(e); cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (drag || e.pointerType === 'mouse') L = pos(e); });
  cv.addEventListener('pointerup', () => { drag = false; });
  function frame() {
    if (!m.parentNode) return;
    const cx = page[0] + page[2] / 2, side = Math.min(1, Math.max(0, (Math.abs(L.x - cx) - page[2] / 2 + 60) / 90)); // 越靠紙的邊、越斜
    withCtx(c2, () => {
      c2.fillStyle = '#1B2034'; c2.fillRect(0, 0, CW, CH);
      c2.fillStyle = '#E9DCC4'; c2.fillRect(page[0], page[1], page[2], page[3]);
      c2.strokeStyle = 'rgba(160,140,110,0.35)'; c2.lineWidth = 1; for (let y = page[1] + 50; y < page[1] + page[3]; y += 50) { c2.beginPath(); c2.moveTo(page[0], y + 8); c2.lineTo(page[0] + page[2], y + 8); c2.stroke(); }
      c2.fillStyle = '#E8786E'; c2.fillRect(page[0], page[1], page[2], 26); c2.fillStyle = '#fff'; c2.font = `bold 15px ${FONT}`; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText(P.head, cx, page[1] + 13);
      // 光
      const g = c2.createRadialGradient(L.x, L.y, 10, L.x, L.y, 200); g.addColorStop(0, 'rgba(255,240,200,0.55)'); g.addColorStop(1, 'rgba(255,240,200,0)');
      c2.fillStyle = g; c2.fillRect(0, 0, CW, CH);
      // 壓痕：光越斜、越靠近那一行，影子越清楚
      c2.textAlign = 'left'; c2.font = `17px ${FONT}`;
      P.lines.forEach((t, i) => {
        const near = Math.max(0, 1 - Math.abs(L.y - lineY[i]) / 60), a = side * near;
        shown[i] = Math.max(shown[i] * 0.985, a);
        if (a > tune.press_reveal && !got[i]) { got[i] = true; SFX.snap(); }
        const v = got[i] ? 1 : shown[i]; if (v < 0.02) return;
        const dir = L.x < cx ? 1 : -1;
        c2.fillStyle = `rgba(60,40,20,${0.55 * v})`; c2.fillText(t, page[0] + 18 + dir * 1.5, lineY[i] + 1.5);
        c2.fillStyle = `rgba(255,250,235,${0.7 * v})`; c2.fillText(t, page[0] + 18 - dir * 1, lineY[i] - 1);
      });
      // 手機
      c2.fillStyle = '#2C3A6B'; c2.beginPath(); c2.roundRect(L.x - 12, L.y - 20, 24, 40, 5); c2.fill(); c2.fillStyle = '#FFF6DE'; c2.beginPath(); c2.arc(L.x, L.y - 12, 4, 0, 7); c2.fill();
    });
    const n = got.filter(Boolean).length;
    if (!done) m.querySelector('#prMsg').innerHTML = n ? `讀出 ${n}/${P.lines.length} 行` : (side < 0.2 && L.x > page[0] && L.x < page[0] + page[2] ? P.tipFront : P.tip);
    if (!done && n === P.lines.length) {
      done = true; SFX.chime(); m.querySelector('#prMsg').innerHTML = `<span style="color:#26304F">${P.done}</span>`;
      setTimeout(() => { closeModal(m); R.bookSolved = true; giveClue(P.clue, ...P.from); }, 2200);
    }
    requestAnimationFrame(frame);
  }
  frame();
}

// ---------------------------------------------------------------------------------------------
// 劇情 2：新套房。爸爸在筆電視訊裡：看房筆記排日期、租約和補助核定信算出資料夾密碼、
// 媽媽的紙箱要用美工刀割開，相簿裡夾著爸爸當年的宿舍照片。
ROOM_LOGIC.story2 = {
  init(R, solved) {
    Object.assign(R, { wallSolved: solved, leaseSeen: solved, letterSeen: solved, folderOpen: solved, cutterTaken: solved, boxOpen: solved, albumDone: solved, steam: false });
  },
  visible(s, R) {
    if (s.id === 'dorm') return R.albumDone;
    return null;
  },
  interact(id, h, R, L) {
    switch (id) {
      case 'notes': R.wallSolved ? openMapView2() : openMap2(); return;
      case 'lease': R.leaseSeen = true; openDoc2('lease'); return;
      case 'letter': R.letterSeen = true; openDoc2('letter'); return;
      case 'laptop':
        if (R.folderOpen) showClue('compare');
        else openScale2();
        return;
      case 'drawer':
        if (R.cutterTaken) { catSay(L.drawerEmpty, 2); return; }
        R.cutterTaken = true; SFX.snap(); addItem('cutter', h); catSay(L.drawer + '<small>選背包裡的美工刀，再點紙箱。</small>', 4);
        return;
      case 'box':
        if (R.albumDone) catSay(L.boxDone, 2);
        else if (R.boxOpen) openAlbum2();
        else { catSay(L.box, 3); SFX.wrong(); }
        return;
      case 'dorm': showClue('dorm'); return;
    }
    return false;
  },
  combine(item, id, R) {
    if (item === 'cutter' && id === 'box') {
      R.boxOpen = true; removeItem('cutter'); SFX.open(); state.shake = 0.1;
      catSay(ST.look.boxOpen, 4); setTimeout(openAlbum2, 900);
      return;
    }
    return false;
  },
  onUnlock() {
    const R = state.room; R.folderOpen = true; SFX.open();
    say([{ who: '阿澄（心裡）', text: ST.puzzles.folderLine }], () => giveClue('compare', 640, 330));
  },
  objective(R) {
    if (!R.wallSolved) return 'notes';
    if (!R.folderOpen && !(R.leaseSeen && R.letterSeen)) return 'docs';
    if (!R.folderOpen) return 'lock';
    if (!R.boxOpen && !R.cutterTaken) return 'cutter';
    if (!R.albumDone) return 'box';
    return 'door';
  },
};
/** 劇情 2：租約、補助核定信（看了才知道密碼要怎麼算） */
function openDoc2(k) {
  const D2 = ST.puzzles.docs[k];
  openModal(`<h2>${D2.title}</h2><div class="paper">${D2.html}</div><p class="sub">${D2.note}</p>`, { style: 'width:600px' });
  const R = state.room;
  if (R.leaseSeen && R.letterSeen && !R.folderOpen) setTimeout(() => whenFree(() => catSay(ST.look.bothDocs, 5)), 400);
}
/** 劇情 2：城市地圖（SVG 560×400）。pins = { spotId: note } 已釘上的；route = 畫出五週路線 */
function map2SVG(pins = {}, route = false) {
  const M = ST.puzzles.map, lbl = (x, y, t, c = '#5A4A3A', sz = 15) => `<text x="${x}" y="${y}" font-size="${sz}" fill="${c}" text-anchor="middle" font-weight="bold">${t}</text>`;
  const spot = s => {
    const n = pins[s.id];
    return n ? `<g><circle cx="${s.x}" cy="${s.y}" r="13" fill="${n.color}" stroke="#8C6A4A" stroke-width="2"/><circle cx="${s.x}" cy="${s.y - 10}" r="5" fill="#E8564A"/><text x="${s.x}" y="${s.y + 5}" font-size="12" text-anchor="middle" fill="#5A4A3A" font-weight="bold">${M.notes.indexOf(n) + 1}</text></g>`
      : `<circle cx="${s.x}" cy="${s.y}" r="14" fill="rgba(255,255,255,0.55)" stroke="#B5862D" stroke-width="2" stroke-dasharray="4 3"/>`;
  };
  const pts = M.notes.map(n => M.spots.find(s => s.id === n.spot)).map(s => `${s.x},${s.y}`).join(' ');
  return `<svg viewBox="0 0 560 400" width="560" height="400" style="display:block">
    <rect width="560" height="400" rx="8" fill="#F6EFDF"/>
    <g stroke="#E4D8BF" stroke-width="8">${[60, 120, 180, 320].map(y => `<line x1="0" y1="${y}" x2="560" y2="${y}"/>`).join('')}${[60, 160, 250, 400, 520].map(x => `<line x1="${x}" y1="0" x2="${x}" y2="400"/>`).join('')}</g>
    <path d="M0 300 Q120 280 170 400 L0 400Z" fill="#BFD8EC"/><path d="M0 290 Q130 268 186 400" stroke="#9EC2DE" stroke-width="6" fill="none"/>${lbl(48, 370, '河堤', '#3E6A8C')}
    <rect x="200" y="30" width="180" height="120" rx="6" fill="#CFE3C4" stroke="#8FB07E" stroke-width="3"/>${lbl(290, 95, '學校', '#3D6B33', 22)}
    <rect x="276" y="146" width="28" height="8" fill="#F6EFDF"/>${lbl(290, 168, '後門', '#3D6B33', 12)}
    <rect x="40" y="152" width="110" height="44" rx="4" fill="#F4D9A8" stroke="#C99A52" stroke-width="2"/>${lbl(95, 180, '菜市場', '#8A5A1E')}
    <rect x="0" y="246" width="560" height="30" fill="#CFC6B6"/><line x1="0" y1="261" x2="560" y2="261" stroke="#FFF" stroke-width="2" stroke-dasharray="14 10"/>${lbl(120, 266, '中 正 大 道', '#6E6878', 13)}
    <rect x="452" y="250" width="40" height="22" rx="4" fill="#4F7CB8"/>${lbl(472, 266, '捷運', '#FFF', 12)}
    <rect x="380" y="296" width="150" height="84" rx="10" fill="#A9D39A" stroke="#7DAF6C" stroke-width="2"/>${lbl(455, 344, '公園', '#2F5E27')}
    <rect x="430" y="60" width="80" height="20" rx="3" fill="#E7E1D4"/>${lbl(470, 75, '便利商店', '#6E6878', 11)}
    ${route ? `<polyline id="route" points="${pts}" fill="none" stroke="#E8786E" stroke-width="4" stroke-dasharray="10 7" stroke-linecap="round"/>` : ''}
    ${M.spots.map(spot).join('')}
  </svg>`;
}
/** 劇情 2：便條卡（地圖旁的一張） */
function map2Note(n) { return `<div class="mnote" data-n="${n.id}" style="background:${n.color}"><b>${n.week}・${n.date}</b><span class="w">${n.where}</span><span>${n.note}</span></div>`; }

/** 劇情 2 機關 1：把看房便條釘回地圖。釘對會吸住，釘錯會彈回去；五張都釘好，路線依週次連起來 */
function openMap2() {
  const M = ST.puzzles.map, R = state.room, pins = {};
  const m = openModal(`<h2>${M.title}</h2><p class="sub">${M.sub}</p>
    <div class="mapwrap"><div class="mapbox" id="mbox"></div><div class="mpool" id="mpool"></div></div>
    <div class="err" id="mMsg" style="text-align:center"></div>`, { style: 'width:960px' });
  const box = m.querySelector('#mbox'), pool = m.querySelector('#mpool'), msg = m.querySelector('#mMsg'); let sel = null;
  const order = M.notes.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const draw = () => {
    box.innerHTML = map2SVG(pins) + M.spots.map(s => pins[s.id] ? '' : `<div class="mspot" data-spot="${s.id}" data-drop="1" style="left:${s.x - 22}px;top:${s.y - 22}px"></div>`).join('');
    box.querySelectorAll('.mspot').forEach(el => el.onclick = () => { if (sel) tryPin(sel, el.dataset.spot); });
  };
  const tryPin = (id, spotId) => {
    const n = M.notes.find(x => x.id === id), el = pool.querySelector(`[data-n="${id}"]`);
    sel = null; pool.querySelectorAll('.mnote').forEach(x => x.classList.remove('sel'));
    if (n.spot !== spotId) {
      SFX.wrong(); msg.textContent = M.wrong.replace('{where}', n.where);
      if (el && !RM()) gs.fromTo(el, { x: -10 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.3)' });
      return;
    }
    SFX.snap(); msg.textContent = ''; pins[spotId] = n; el && el.remove(); draw();
    if (Object.keys(pins).length === M.notes.length) finish();
  };
  order.forEach(i => {
    const n = M.notes[i], wrap = document.createElement('div'); wrap.innerHTML = map2Note(n); const el = wrap.firstChild; pool.append(el);
    makeDraggable(el, {
      onClick() { pool.querySelectorAll('.mnote').forEach(x => x.classList.remove('sel')); sel = sel === n.id ? null : n.id; if (sel) el.classList.add('sel'); SFX.click(); },
      onDrop(x, y, ev) { const s = [...box.querySelectorAll('.mspot')].find(t => overEl(t, ev)); if (s) tryPin(n.id, s.dataset.spot); },
    });
  });
  draw();
  function finish() {
    box.innerHTML = map2SVG(pins, true);
    const line = box.querySelector('#route');
    if (!RM()) { const len = line.getTotalLength(); line.style.strokeDasharray = `${len}`; gs.fromTo(line, { strokeDashoffset: len }, { strokeDashoffset: 0, duration: tune.route_draw_time, ease: 'power1.inOut', onComplete: () => { line.style.strokeDasharray = '10 7'; } }); }
    SFX.chime(); msg.innerHTML = `<span style="color:#26304F">${M.done}</span>`;
    setTimeout(() => { closeModal(m); R.wallSolved = true; giveClue(M.clue, ...M.at); }, tune.route_draw_time * 1000 + 1400);
  }
}
/** 劇情 2：釘好的地圖，可以重看路線和每張便條 */
function openMapView2() {
  const M = ST.puzzles.map, pins = {}; M.notes.forEach(n => pins[n.spot] = n);
  const m = openModal(`<h2>${M.viewTitle}</h2><p class="sub">${M.viewSub}</p>
    <div class="mapwrap"><div class="mapbox">${map2SVG(pins, true)}</div><div class="mpool">${M.notes.map(map2Note).join('')}</div></div>
    <div class="row" style="justify-content:flex-end"><button class="btn ghost" id="mvCard">看線索卡</button></div>`, { style: 'width:960px' });
  m.querySelector('#mvCard').onclick = () => { closeModal(m); showClue(M.clue); };
}

/** 劇情 2 機關 2：預算天秤。左邊月租，右邊放補助＋鈔票；平衡（而且放了補助、沒放押金）就打開資料夾 */
function openScale2() {
  const S = ST.puzzles.scale, R = state.room, right = []; // right：{ kind:'bill'|'subsidy', v }
  const fmt = v => v.toLocaleString('en-US');
  const tray = [
    ...(R.letterSeen ? [{ kind: 'subsidy', v: S.subsidy, name: S.subsidyName }] : []),
    ...(R.leaseSeen ? [{ kind: 'deposit', v: S.deposit, name: S.depositName }] : []),
    ...(S.bundle ? [{ kind: 'bundle', v: S.bundle.v, n: S.bundle.n, name: S.bundle.name, note: S.bundle.note }] : []),
    ...S.bills.map(v => ({ kind: 'bill', v, name: `${fmt(v)} 元` })),
  ];
  const m = openModal(`<h2>${S.title}</h2><p class="sub">${S.sub}</p>
    <div class="scalebox"><svg viewBox="0 0 700 300" width="700" height="300" id="scSvg">
      <rect x="330" y="120" width="40" height="160" rx="6" fill="#8C6A4A"/><rect x="270" y="270" width="160" height="18" rx="6" fill="#6E5A44"/>
      <g id="beam"><rect x="120" y="104" width="460" height="12" rx="6" fill="#B5862D"/><circle cx="350" cy="110" r="12" fill="#F2C36B" stroke="#8C6A4A" stroke-width="3"/></g>
      <g id="panL"></g><g id="panR"></g>
    </svg><div class="scdrop" id="scDrop" data-drop="1"></div></div>
    <div class="row" style="justify-content:space-between;align-items:center;margin-top:4px"><span id="scL" class="sub"></span><span id="scR" class="sub"></span></div>
    <div class="sctray" id="scTray">${tray.map((t, i) => `<button class="scitem ${t.kind}" data-i="${i}">${t.kind === 'bill' ? '' : `<b>${t.name}</b>`}<span>${t.kind === 'bill' ? t.name : t.kind === 'bundle' ? t.note : fmt(t.v) + ' 元'}</span></button>`).join('')}</div>
    <div class="sub" style="text-align:center">點一下或拖到右邊盤子放上去；點下面的項目可以拿掉一張。</div>
    <div class="sctray" id="scIn"></div>
    <div class="err" id="scMsg" style="text-align:center"></div>`, { style: 'width:780px' });
  const beam = m.querySelector('#beam'), panL = m.querySelector('#panL'), panR = m.querySelector('#panR'), msg = m.querySelector('#scMsg');
  const tilt = { a: 0 }; let done = false;
  const panSVG = (cx, cy, items, label) => `<line x1="${cx}" y1="${cy - 60}" x2="${cx - 60}" y2="${cy}" stroke="#8C6A4A" stroke-width="2"/><line x1="${cx}" y1="${cy - 60}" x2="${cx + 60}" y2="${cy}" stroke="#8C6A4A" stroke-width="2"/>
    ${items}<path d="M${cx - 80} ${cy} h160 q-10 22 -80 22 q-70 0 -80 -22z" fill="#D9B77A" stroke="#8C6A4A" stroke-width="2"/>
    <text x="${cx}" y="${cy + 46}" font-size="18" text-anchor="middle" fill="#26304F" font-weight="bold">${label}</text>`;
  const stack = (cx, cy) => {
    let h = '', y = cy - 6; const bills = right.filter(r => r.kind === 'bill').sort((a, b) => b.v - a.v);
    right.filter(r => r.kind === 'subsidy').forEach(() => { h += `<rect x="${cx - 46}" y="${y - 22}" width="92" height="22" rx="3" fill="#FFFFFF" stroke="#4F7CB8" stroke-width="2"/><text x="${cx}" y="${y - 6}" font-size="12" text-anchor="middle" fill="#4F7CB8">補貼 4,000</text>`; y -= 24; });
    bills.forEach((b, i) => { const c = b.v === 1000 ? '#7FB2D8' : b.v === 500 ? '#C9A7D8' : '#E89A8E'; h += `<rect x="${cx - 40 + (i % 2) * 4}" y="${y - 5}" width="80" height="5" rx="1.5" fill="${c}" stroke="rgba(0,0,0,0.2)"/>`; y -= 3; });
    return h;
  };
  const sumR = () => right.reduce((a, r) => a + r.v, 0), cash = () => right.filter(r => r.kind === 'bill').reduce((a, r) => a + r.v, 0);
  const place = () => {
    const a = tilt.a * Math.PI / 180, dy = 220 * Math.sin(a), lx = 350 - 220 * Math.cos(a), rx = 350 + 220 * Math.cos(a);
    beam.setAttribute('transform', `rotate(${tilt.a} 350 110)`);
    panL.innerHTML = panSVG(lx, 110 - dy + 70, R.leaseSeen ? `<rect x="${lx - 50}" y="${110 - dy + 42}" width="100" height="28" rx="3" fill="#FFFBF2" stroke="#C0392B" stroke-width="2"/><text x="${lx}" y="${110 - dy + 61}" font-size="13" text-anchor="middle" fill="#C0392B">租約</text>` : '', R.leaseSeen ? `月租 ${fmt(S.rent)}` : S.rentUnknown);
    panR.innerHTML = panSVG(rx, 110 + dy + 70, stack(rx, 110 + dy + 70), fmt(sumR()));
  };
  const update = () => {
    const L = R.leaseSeen ? S.rent : 0, diff = L - sumR();
    let target = Math.max(-1, Math.min(1, diff / Math.max(L, 1))) * -tune.scale_tilt_max;
    if (diff && Math.abs(target) < tune.scale_tilt_min) target = Math.sign(target) * tune.scale_tilt_min; // 差一點點也要看得出來
    if (RM()) { tilt.a = target; place(); } else gs.to(tilt, { a: target, duration: 0.5, ease: 'power2.out', onUpdate: place, overwrite: true });
    m.querySelector('#scL').textContent = R.leaseSeen ? '' : S.rentHint;
    m.querySelector('#scR').textContent = right.length ? `右邊鈔票共 ${fmt(cash())} 元` : '';
    // 右盤清單：同面額合併成「1,000 元 × 8」，點一下拿掉一張
    const groups = [...new Set(right.map(r => r.kind + ':' + r.v))];
    m.querySelector('#scIn').innerHTML = groups.map(g => { const [k, v] = g.split(':'), n = right.filter(r => r.kind + ':' + r.v === g).length;
      return `<button class="scitem ${k} small" data-g="${g}">${k === 'subsidy' ? S.subsidyName : fmt(+v) + ' 元'}${n > 1 ? ` × ${n}` : ''}　－</button>`; }).join('');
    m.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { if (done) return; const i = right.findIndex(r => r.kind + ':' + r.v === b.dataset.g), r = right.splice(i, 1)[0]; if (r.kind === 'subsidy') m.querySelector('.scitem.subsidy').disabled = false; SFX.click(); msg.textContent = ''; update(); });
    if (L && diff === 0) check();
  };
  const add = t => {
    if (done) return;
    if (t.kind === 'deposit') { SFX.wrong(); msg.textContent = S.depositWhy; return; }
    if (t.kind === 'subsidy') { if (right.some(r => r.kind === 'subsidy')) return; m.querySelector('.scitem.subsidy').disabled = true; }
    if (t.kind === 'bundle') { for (let i = 0; i < t.n; i++) right.push({ kind: 'bill', v: t.v }); } // 一疊拆成 5 張千元鈔放上去，拿掉時一樣一張一張拿
    else right.push({ kind: t.kind, v: t.v }); SFX.coin ? SFX.coin() : SFX.click(); msg.textContent = ''; update();
  };
  const check = () => {
    if (!right.some(r => r.kind === 'subsidy')) { msg.textContent = R.letterSeen ? S.noSubsidy : S.noLetter; return; }
    done = true; SFX.unlock(); state.shake = 0.2;
    msg.innerHTML = `<span style="color:#26304F;font-size:1.25em">${S.done.replace('{n}', fmt(cash()))}</span>`;
    m.querySelector('.scalebox').style.filter = 'drop-shadow(0 0 12px #FFD27A)';
    setTimeout(() => { closeModal(m); LG().onUnlock(); }, 1500);
  };
  m.querySelectorAll('#scTray .scitem').forEach(b => {
    const t = tray[+b.dataset.i];
    makeDraggable(b, { onClick: () => add(t), onDrop: (x, y, ev) => { if (overEl(m.querySelector('#scDrop'), ev)) add(t); } });
  });
  place(); update();
}

/** 劇情 2：媽媽放進紙箱的舊相簿。翻到最後一頁，夾著一張照片，點它翻面 */
function openAlbum2() {
  const A = ST.puzzles.album, R = state.room; let page = 0, flipped = false;
  const m = openModal(`<h2>${A.title}</h2><p class="sub">${A.sub}</p><div class="album" id="aPage"></div>
    <div class="row" style="justify-content:space-between"><button class="btn ghost" id="aPrev">上一頁</button><span class="sub" id="aNo"></span><button class="btn ghost" id="aNext">下一頁</button></div>`, { style: 'width:700px' });
  const show = () => {
    const P = A.pages[page], el = m.querySelector('#aPage');
    el.innerHTML = P.map(c => `<div class="apic" style="background:${c.bg}"><span>${c.label}</span></div>`).join('') + (page === A.pages.length - 1 ? `<button class="aslip" id="aSlip"><div class="af">${A.slipFront}</div><div class="ab">${A.slipBack}</div></button>` : '');
    m.querySelector('#aNo').textContent = `${page + 1} / ${A.pages.length}`;
    m.querySelector('#aPrev').disabled = page === 0; m.querySelector('#aNext').disabled = page === A.pages.length - 1;
    const slip = m.querySelector('#aSlip');
    if (slip) slip.onclick = () => {
      if (flipped) return; flipped = true; SFX.page(); slip.classList.add('flip2');
      if (!R.albumDone) { R.albumDone = true; setTimeout(() => { closeModal(m); giveClue('dorm', 1000, 420); }, 2600); }
    };
  };
  m.querySelector('#aPrev').onclick = () => { page = Math.max(0, page - 1); SFX.page(); show(); };
  m.querySelector('#aNext').onclick = () => { page = Math.min(A.pages.length - 1, page + 1); SFX.page(); show(); };
  show();
}

// ---------------------------------------------------------------------------------------------
// 劇情 4：週末回家的房間（平常沒人住，被當成儲藏室）。
// 翻紙箱找到職缺單 → 把打工和讀書排進一週課表（排班表）；姊姊的語音被來電打斷，要拖進度條回去聽完。
ROOM_LOGIC.story4 = {
  init(R, solved) {
    Object.assign(R, { flyerFound: solved, planDone: solved, voiceDone: solved });
  },
  interact(id, h, R, L) {
    switch (id) {
      case 'boxes': R.flyerFound ? catSay(L.boxesDone, 2) : openBoxes4(); return;
      case 'schedule':
        if (R.planDone) showClue('plan');
        else if (!R.flyerFound) { catSay(ST.puzzles.schedule.noFlyer, 4); SFX.wrong(); }
        else openSchedule4();
        return;
      case 'phone': openVoice4(); return;
    }
    return false;
  },
  combine() { return false; },
  objective(R) {
    if (!R.flyerFound) return 'box';
    if (!R.planDone) return 'plan';
    if (!R.voiceDone) return 'voice';
    return 'door';
  },
};
/** 劇情 4：翻紙箱。按住東西拖開，職缺單壓在最底下；露出來之後點它 */
function openBoxes4() {
  const P = ST.puzzles.boxes, R = state.room, CW = 640, CH = 380, F = { x: 215, y: 135, w: 214, h: 110 };
  const m = openModal(`<h2>${P.title}</h2><p class="sub">${P.sub}</p><canvas id="bxCan" width="${CW}" height="${CH}" style="width:${CW}px;height:${CH}px;display:block;margin:8px auto;border-radius:10px;touch-action:none;cursor:grab"></canvas><p class="sub" id="bxMsg" style="text-align:center;min-height:24px"></p>`, { style: 'width:700px' });
  const cv = m.querySelector('#bxCan'), c2 = cv.getContext('2d');
  const spots = [[200, 120], [330, 150], [300, 210], [250, 170], [340, 110]]; // 一開始都疊在職缺單上
  const things = P.things.map((o, i) => Object.assign({ x: spots[i][0], y: spots[i][1], rot: (i % 2 ? 0.12 : -0.1) * (i + 1) / 2 }, o));
  let drag = null, off = [0, 0], open = false, done = false;
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / VIEW.s, (e.clientY - r.top) / VIEW.s]; };
  const hit = (o, x, y) => x > o.x - o.w / 2 && x < o.x + o.w / 2 && y > o.y - o.h / 2 && y < o.y + o.h / 2;
  const cover = () => things.reduce((a, o) => a + Math.max(0, Math.min(o.x + o.w / 2, F.x + F.w) - Math.max(o.x - o.w / 2, F.x)) * Math.max(0, Math.min(o.y + o.h / 2, F.y + F.h) - Math.max(o.y - o.h / 2, F.y)), 0) / (F.w * F.h);
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); const [x, y] = pos(e);
    for (let i = things.length - 1; i >= 0; i--) if (hit(things[i], x, y)) { drag = things[i]; things.splice(i, 1); things.push(drag); off = [x - drag.x, y - drag.y]; cv.setPointerCapture(e.pointerId); SFX.page(); m.querySelector('#bxMsg').textContent = drag.name; return; }
    if (open && !done && x > F.x && x < F.x + F.w && y > F.y && y < F.y + F.h) {
      done = true; R.flyerFound = true; SFX.chime(); m.querySelector('#bxMsg').innerHTML = `<span style="color:#26304F">${P.done}</span>`;
      setTimeout(() => { closeModal(m); giveClue('flyer', 340, 420); }, 2200);
    }
  });
  cv.addEventListener('pointermove', e => { if (!drag) return; const [x, y] = pos(e); drag.x = Math.min(Math.max(x - off[0], 20), CW - 20); drag.y = Math.min(Math.max(y - off[1], 20), CH - 20); });
  cv.addEventListener('pointerup', () => { drag = null; if (!open && cover() < 0.12) { open = true; SFX.snap(); m.querySelector('#bxMsg').textContent = '底下壓著一張紙……點它看看。'; } });
  (function frame() {
    if (!m.parentNode) return;
    withCtx(c2, () => {
      c2.fillStyle = '#8C6A4A'; c2.fillRect(0, 0, CW, CH); c2.fillStyle = '#B5864F'; c2.fillRect(30, 24, CW - 60, CH - 48); c2.fillStyle = '#A27744'; c2.fillRect(30, 24, CW - 60, 14);
      // 職缺單
      c2.save(); c2.translate(F.x + F.w / 2, F.y + F.h / 2); c2.rotate(0.04);
      if (open && !done) glow(0, 0, 130, 0.35 + 0.15 * Math.sin(performance.now() / 200));
      c2.fillStyle = '#FFFBF2'; c2.fillRect(-F.w / 2, -F.h / 2, F.w, F.h); c2.fillStyle = '#6FB7A8'; c2.fillRect(-F.w / 2, -F.h / 2, F.w, 26);
      c2.fillStyle = '#FFFFFF'; c2.font = `bold 15px ${FONT}`; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText(P.flyer, 0, -F.h / 2 + 13);
      c2.fillStyle = PAL.ink; c2.font = `13px ${FONT}`; c2.fillText(P.flyerSub, 0, 4);
      c2.strokeStyle = '#E8564A'; c2.lineWidth = 2.5; c2.beginPath(); c2.ellipse(0, 4, 100, 16, 0, 0, 7); c2.stroke();
      c2.restore();
      for (const o of things) {
        c2.save(); c2.translate(o.x, o.y); c2.rotate(o.rot);
        c2.fillStyle = 'rgba(0,0,0,0.2)'; if (o.round) { c2.beginPath(); c2.ellipse(4, 6, o.w / 2, o.h / 2, 0, 0, 7); c2.fill(); } else c2.fillRect(-o.w / 2 + 4, -o.h / 2 + 6, o.w, o.h);
        c2.fillStyle = o.color; if (o.round) { c2.beginPath(); c2.ellipse(0, 0, o.w / 2, o.h / 2, 0, 0, 7); c2.fill(); } else { c2.beginPath(); c2.roundRect(-o.w / 2, -o.h / 2, o.w, o.h, 8); c2.fill(); }
        c2.fillStyle = 'rgba(255,255,255,0.85)'; c2.font = `bold 13px ${FONT}`; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText(o.name, 0, 0);
        c2.restore();
      }
    });
    requestAnimationFrame(frame);
  })();
}
/** 劇情 4：排班表。把打工（短班 2、長班 1）和讀書 2 次排進一週課表的空格 */
function openSchedule4() {
  const P = ST.puzzles.schedule, R = state.room, place = {}; // place[pieceId] = [day, period]
  const m = openModal(`<h2>${P.title}</h2><p class="sub">${P.sub}</p>
    <div class="sched"><div class="sgrid" id="sgGrid"></div><div class="sside"><div class="stray" id="sgTray"></div><ul class="srules">${P.rules.map(r => `<li>${r}</li>`).join('')}</ul></div></div>
    <p class="sub" id="sgMsg" style="min-height:24px"></p><div class="row"><button class="btn warm" id="sgOk">排好了</button></div>`, { style: 'width:900px' });
  const grid = m.querySelector('#sgGrid'), tray = m.querySelector('#sgTray'), msg = t => { m.querySelector('#sgMsg').innerHTML = t; };
  const occ = () => { const o = {}; for (const id in place) { const pc = P.pieces.find(p => p.id === id), [d, q] = place[id]; for (let k = 0; k < pc.size; k++) o[d + ',' + (q + k)] = pc; } return o; };
  function render() {
    const o = occ();
    grid.innerHTML = '<div></div>' + P.days.map(d => `<div class="sh">${d}</div>`).join('') + P.periods.map((pn, q) => `<div class="sh">${pn}</div>` + P.days.map((_, d) => {
      const busy = P.busy[d][q], pc = o[d + ',' + q];
      return `<div class="sc ${busy ? 'busy' : ''} ${pc ? 'on ' + pc.kind : ''}" data-d="${d}" data-q="${q}" data-drop="1">${busy || (pc ? pc.name : '')}</div>`;
    }).join('')).join('');
    tray.innerHTML = P.pieces.filter(p => !place[p.id]).map(p => `<div class="spc ${p.kind} s${p.size}" data-p="${p.id}">${p.name}${p.size > 1 ? '<small>（連兩格）</small>' : ''}</div>`).join('') || '<span class="sub">都排進去了。</span>';
    tray.querySelectorAll('.spc').forEach(el => makeDraggable(el, {
      onClick() { SFX.click(); msg('拖到課表上的空格放下。'); },
      onDrop(x, y, ev) {
        const cell = [...grid.querySelectorAll('.sc')].find(c => overEl(c, ev)); if (!cell) return;
        const pc = P.pieces.find(p => p.id === el.dataset.p), d = +cell.dataset.d, q = +cell.dataset.q, o2 = occ();
        for (let k = 0; k < pc.size; k++) {
          if (q + k >= P.periods.length) { msg(P.rules[3]); SFX.wrong(); shakeEl(cell); return; }
          if (P.busy[d][q + k] || o2[d + ',' + (q + k)]) { msg(pc.size > 1 && k ? P.rules[3] : P.rules[0]); SFX.wrong(); shakeEl(cell); return; }
        }
        place[pc.id] = [d, q]; SFX.snap(); msg(''); render();
      },
    }));
    grid.querySelectorAll('.sc.on').forEach(c => c.onclick = () => { const id = Object.keys(place).find(k => { const pc = P.pieces.find(p => p.id === k), [d, q] = place[k]; return d === +c.dataset.d && +c.dataset.q >= q && +c.dataset.q < q + pc.size; }); if (id) { delete place[id]; SFX.click(); render(); } });
  }
  m.querySelector('#sgOk').onclick = () => {
    if (P.pieces.some(p => !place[p.id])) { msg(P.notAll); SFX.wrong(); return; }
    // 讀書：要在有小考那天的前一天晚上
    const studyOk = P.pieces.filter(p => p.kind === 'study').every(p => { const [d, q] = place[p.id]; return q === 2 && d + 1 < 7 && P.busy[d + 1][0].includes('小考'); });
    if (!studyOk) { msg(P.ruleStudy); SFX.wrong(); return; }
    const perDay = {}; for (const p of P.pieces.filter(x => x.kind === 'work')) { const d = place[p.id][0]; perDay[d] = (perDay[d] || 0) + 1; }
    if (Object.values(perDay).some(n => n > 1)) { msg(P.ruleDay); SFX.wrong(); return; }
    R.planDone = true; SFX.chime(); msg(`<span style="color:#26304F">${P.done}</span>`); m.querySelector('#sgOk').disabled = true;
    setTimeout(() => { closeModal(m); giveClue('plan', 650, 420); }, 2000);
  };
  render();
}
/** 劇情 4：姊姊的語音訊息。第一次播到一半被來電打斷、跳過中間那段；拖進度條回去聽完 */
function openVoice4() {
  const P = ST.puzzles.voice, R = state.room, n = P.segs.length, total = tune.voice_seconds;
  const lens = P.segs.map(s => s.length), sum = lens.reduce((a, b) => a + b, 0), edges = [0]; lens.forEach(l => edges.push(edges[edges.length - 1] + l / sum));
  const heard = P.segs.map(() => R.voiceDone ? 1 : 0); // 每段聽了多少（0–1）
  let p = 0, playing = false, interrupted = R.voiceDone, banner = 0, done = R.voiceDone, last = performance.now();
  const m = openModal(`<h2>${P.title}</h2><p class="sub">${P.sub}</p>
    <div class="vbox"><div class="vfrom">${P.from}<span>${P.len}</span></div><div class="vbar"><button class="btn warm" id="vPlay">${P.play}</button><canvas id="vWave" width="460" height="70"></canvas></div>
    <div class="vsub" id="vSub"></div><div class="vban hide" id="vBan">${P.interrupt}</div></div><p class="sub" id="vMsg" style="min-height:24px"></p>`, { style: 'width:640px' });
  const cv = m.querySelector('#vWave'), c2 = cv.getContext('2d'), btn = m.querySelector('#vPlay'), sub = m.querySelector('#vSub'), vmsg = m.querySelector('#vMsg');
  const segAt = x => { for (let i = 0; i < n; i++) if (x < edges[i + 1] || i === n - 1) return i; };
  const setPlay = v => { playing = v; btn.textContent = v ? P.pause : P.play; };
  btn.onclick = () => { SFX.click(); if (p >= 0.999) p = 0; setPlay(!playing); };
  const seek = e => { const r = cv.getBoundingClientRect(); p = Math.min(0.999, Math.max(0, (e.clientX - r.left) / r.width)); };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); cv.setPointerCapture(e.pointerId); setPlay(false); seek(e); cv._d = true; });
  cv.addEventListener('pointermove', e => { if (cv._d) seek(e); });
  cv.addEventListener('pointerup', () => { cv._d = false; });
  (function frame(now) {
    if (!m.parentNode) return;
    const dt = Math.min(0.05, ((now || performance.now()) - last) / 1000); last = now || performance.now();
    if (banner > 0) { banner -= dt; if (banner <= 0) { m.querySelector('#vBan').classList.add('hide'); p = edges[n - 1]; setPlay(true); vmsg.textContent = P.interruptLine; } }
    else if (playing) {
      const i = segAt(p), step = dt / total; p = Math.min(1, p + step);
      heard[i] = Math.min(1, heard[i] + step / (edges[i + 1] - edges[i]));
      if (!interrupted && p >= edges[1]) { interrupted = true; setPlay(false); banner = RM() ? 0.6 : 1.6; m.querySelector('#vBan').classList.remove('hide'); sfxTone(880, 0.15, 'sine', 0.12); sfxTone(660, 0.15, 'sine', 0.12, 0.2); }
      if (p >= 1) { setPlay(false); if (!done) vmsg.textContent = P.gap; }
      if ((now | 0) % 6 === 0) sfxTone(260 + Math.random() * 120, 0.03, 'triangle', 0.02);
    }
    const i = segAt(p), f = (p - edges[i]) / (edges[i + 1] - edges[i]);
    sub.textContent = playing || heard[i] > 0.05 ? P.segs[i].slice(0, Math.max(1, Math.round(P.segs[i].length * (playing ? f : Math.max(f, heard[i]))))) : '';
    if (!done && heard.every(h => h >= 0.92)) {
      done = true; R.voiceDone = true; setPlay(false); SFX.chime(); vmsg.innerHTML = `<span style="color:#26304F">${P.done}</span>`;
      setTimeout(() => { closeModal(m); giveClue('sister', 1050, 440); }, 2200);
    }
    withCtx(c2, () => {
      c2.clearRect(0, 0, 460, 70);
      for (let k = 0; k < 92; k++) {
        const x = k * 5 + 2, at = x / 460, si = segAt(at), h = 8 + Math.abs(Math.sin(k * 1.7) * 18 + Math.sin(k * 0.5) * 10);
        const gap = interrupted && si === 1 && heard[1] < 0.92 && !(segAt(p) === 1 && at <= p);
        c2.fillStyle = gap ? '#C9C2B0' : at <= p ? '#2F4677' : heard[si] >= 0.92 ? '#9DBBE0' : '#BFD4FF';
        c2.fillRect(x, 35 - h / 2, 3, h);
      }
      if (interrupted && heard[1] < 0.92) { c2.strokeStyle = '#E8786E'; c2.setLineDash([4, 4]); c2.lineWidth = 2; c2.strokeRect(edges[1] * 460, 4, (edges[2] - edges[1]) * 460, 62); c2.setLineDash([]); }
      c2.fillStyle = '#E8564A'; c2.beginPath(); c2.arc(p * 460, 35, 8, 0, 7); c2.fill();
    });
    requestAnimationFrame(frame);
  })();
}

// ---------------------------------------------------------------------------------------------
// 劇情 5：老家的房間（描畫 → 轉盤鎖 → 毛線 → 手機相簿 → 家族群組）
ROOM_LOGIC.story5 = {
  init(R, solved) {
    Object.assign(R, { traceDone: solved, wardrobeOpen: solved, yarnDone: solved, msgDone: solved, tiles: solved ? ['過年', '結婚', '我有個朋友', '做喜歡的事'] : [], groupLog: [], msgTries: 0 });
  },
  interact(id, h, R, L) {
    switch (id) {
      case 'couplet': catSay(L.couplet, 3); gainTile5('過年'); return;
      case 'drawing': R.traceDone ? showTrace5() : openTrace5(); return;
      case 'wardrobe':
        if (!R.wardrobeOpen) openWardrobe5();
        else if (!R.yarnDone) openYarn5();
        else catSay(L.wardrobeDone, 3);
        return;
      case 'phone': openPhone5(); return;
    }
    return false;
  },
  onMislead() { gainTile5('結婚'); },
  combine() { return false; },
  objective(R) {
    if (!R.traceDone) return 'trace';
    if (!R.wardrobeOpen) return 'lock';
    if (!R.yarnDone) return 'yarn';
    if (!R.clues.photo) return 'photo';
    if (!R.clues.scarf) return 'scarf';
    if (!R.clues.unsent) return 'msg';
    return 'door';
  },
};
/** 記住一個可以在家族群組用的字塊 */
function gainTile5(t) {
  const R = state.room; if (R.tiles.includes(t)) return;
  R.tiles.push(t); SFX.snap();
  setTimeout(() => toast(ST.puzzles.phone.gotTile.replace('{t}', t), 3.2), 600);
}

/** 劇情 5 ①：描褪色的畫。按住沿著虛線描，描到八成就上色；四個都描完，翻到背面 */
function openTrace5() {
  const P = ST.puzzles.trace, R = state.room, CW = 600, CH = 380, BOX = { x: 40, y: 20, w: 520, h: 340 };
  const m = openModal(`<h2>${P.title}</h2><p class="sub">${P.sub}</p><div id="trWrap" style="position:relative;width:${CW}px;margin:8px auto"><canvas id="trCan" width="${CW}" height="${CH}" style="width:${CW}px;height:${CH}px;display:block;border-radius:10px;touch-action:none;cursor:crosshair"></canvas></div><p class="sub" id="trMsg" style="text-align:center;min-height:24px"></p>`, { style: 'width:680px' });
  const cv = m.querySelector('#trCan'), c2 = cv.getContext('2d'), msg = t => { m.querySelector('#trMsg').innerHTML = t; };
  // 每個圖案取樣成一串點（每 8px 一個），頭的圓圈也算
  const pts = {};
  for (const sh of P.shapes) {
    const list = [];
    const add = (ax, ay, bx, by) => { const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 8)); for (let k = 0; k <= n; k++) list.push({ x: ax + (bx - ax) * k / n, y: ay + (by - ay) * k / n, hit: false }); };
    for (const seg of DRAW5[sh.id]) for (let i = 1; i < seg.length; i++) add(BOX.x + seg[i - 1][0] * BOX.w, BOX.y + seg[i - 1][1] * BOX.h, BOX.x + seg[i][0] * BOX.w, BOX.y + seg[i][1] * BOX.h);
    const hd = DRAW5.heads[sh.id];
    if (hd) { const r = hd[2] * BOX.w, n = Math.round(2 * Math.PI * r / 8); for (let k = 0; k < n; k++) list.push({ x: BOX.x + hd[0] * BOX.w + Math.cos(k / n * 7) * r, y: BOX.y + hd[1] * BOX.h + Math.sin(k / n * 7) * r, hit: false }); }
    pts[sh.id] = list;
  }
  const done = {}, cols = {};
  let drawing = false, finished = false;
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / VIEW.s, (e.clientY - r.top) / VIEW.s]; };
  const touch = (x, y) => {
    for (const sh of P.shapes) {
      if (done[sh.id]) continue;
      const list = pts[sh.id]; let any = false;
      for (const p of list) if (!p.hit && Math.hypot(p.x - x, p.y - y) < tune.trace_radius) { p.hit = true; any = true; }
      if (any && list.filter(p => p.hit).length / list.length >= tune.trace_need) {
        done[sh.id] = true; cols[sh.id] = sh.color; SFX.chime();
        msg(P.shapeDone.replace('{name}', sh.name).replace('{color}', sh.colorName));
        if (P.shapes.every(s => done[s.id])) { finished = true; drawing = false; setTimeout(showBack, RM() ? 300 : 1100); }
      } else if (any && Math.random() < 0.3) sfxTone(500 + Math.random() * 200, 0.03, 'triangle', 0.03);
    }
  };
  cv.addEventListener('pointerdown', e => { if (finished) return; e.preventDefault(); e.stopPropagation(); cv.setPointerCapture(e.pointerId); drawing = true; touch(...pos(e)); });
  cv.addEventListener('pointermove', e => { if (drawing) touch(...pos(e)); });
  cv.addEventListener('pointerup', () => { drawing = false; });
  function showBack() {
    const wrap = m.querySelector('#trWrap');
    const back = document.createElement('div');
    back.style.cssText = `position:absolute;inset:0;background:#EAD9B8;border-radius:10px;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:24px 40px;text-align:center;color:#3B2B25`;
    back.innerHTML = `<p class="sub" style="margin:0 0 10px">${P.back}</p><p style="font-size:20px;margin:6px 0">${P.backNote}</p><p style="font-size:22px;margin:6px 0;font-family:'Kaiti TC','BiauKai',serif;color:#8C3B2E">${P.backMom}</p><button class="btn warm" id="trOk" style="margin-top:16px">收下</button>`;
    wrap.append(back); SFX.page();
    if (!RM()) gs.fromTo(back, { rotateY: 90, opacity: 0 }, { rotateY: 0, opacity: 1, duration: 0.6, ease: 'back.out(1.4)' });
    msg(`<span style="color:#26304F">${P.done}</span>`);
    back.querySelector('#trOk').onclick = () => { R.traceDone = true; closeModal(m); giveClue('drawing', 665, 215); gainTile5('做喜歡的事'); };
  }
  (function frame() {
    if (!m.parentNode) return;
    withCtx(c2, () => {
      c2.fillStyle = '#B38655'; c2.fillRect(0, 0, CW, CH); c2.fillStyle = '#F1EBDD'; c2.fillRect(BOX.x - 14, BOX.y - 8, BOX.w + 28, BOX.h + 16);
      drawHomePic(BOX.x, BOX.y, BOX.w, BOX.h, cols, 4);
      for (const sh of P.shapes) {
        if (done[sh.id]) { const p = pts[sh.id][0]; c2.fillStyle = sh.color; c2.font = `bold 18px ${FONT}`; c2.textAlign = 'center'; c2.fillText(sh.name, p.x, p.y - 14); continue; }
        c2.fillStyle = sh.color; for (const p of pts[sh.id]) if (p.hit) { c2.beginPath(); c2.arc(p.x, p.y, 4, 0, 7); c2.fill(); }
      }
    });
    requestAnimationFrame(frame);
  })();
}

/** 劇情 5 ①之後：再看一次描好的畫（上了色、標著名字），下面列出畫的順序與顏色，衣櫃的鎖要用 */
function showTrace5() {
  const P = ST.puzzles.trace, CW = 520, CH = 300, BOX = { x: 40, y: 18, w: 440, h: 264 };
  const cols = {}; P.shapes.forEach(sh => { cols[sh.id] = sh.color; });
  const chips = P.shapes.map((sh, i) => `<span style="display:inline-flex;align-items:center;gap:6px;margin:0 6px"><b style="color:#7A6656">${i + 1}</b><span style="width:16px;height:16px;border-radius:50%;background:${sh.color};display:inline-block;border:1.5px solid #4A3C34"></span>${sh.name}・${sh.colorName}</span>`).join('<span style="color:#B3A28F">→</span>');
  const m = openModal(`<h2>${clueData('drawing').name}</h2><canvas id="trView" width="${CW}" height="${CH}" style="width:${CW}px;height:${CH}px;display:block;margin:8px auto;border-radius:10px"></canvas>
    <p style="text-align:center;margin:10px 0 4px">${P.backNote}</p><p style="text-align:center;font-size:17px;margin:8px 0">${chips}</p>
    <p class="sub" style="text-align:center;font-family:'Kaiti TC','BiauKai',serif;color:#8C3B2E">${P.backMom}</p>`, { style: 'width:620px' });
  const c2 = m.querySelector('#trView').getContext('2d');
  withCtx(c2, () => {
    c2.fillStyle = '#B38655'; c2.fillRect(0, 0, CW, CH); c2.fillStyle = '#FFFBF2'; c2.fillRect(BOX.x - 14, BOX.y - 8, BOX.w + 28, BOX.h + 16);
    drawHomePic(BOX.x, BOX.y, BOX.w, BOX.h, cols, 3.5);
    for (const sh of P.shapes) {
      // 名字放在圖案的外框上方；上面沒空間就放下方
      const ps = DRAW5[sh.id].flat(), hd = DRAW5.heads[sh.id]; if (hd) ps.push([hd[0], hd[1] - hd[2] * BOX.w / BOX.h]);
      const xs = ps.map(p => p[0]), ys = ps.map(p => p[1]), x = BOX.x + (Math.min(...xs) + Math.max(...xs)) / 2 * BOX.w;
      const top = BOX.y + Math.min(...ys) * BOX.h, y = top - 10 > BOX.y + 14 ? top - 10 : BOX.y + Math.max(...ys) * BOX.h + 22;
      c2.fillStyle = sh.color; c2.font = `bold 17px ${FONT}`; c2.textAlign = 'center'; c2.fillText(sh.name, x, y);
    }
  });
}

/** 劇情 5 ②：衣櫃的四色轉盤鎖。點轉盤換顏色；錯了只會晃一下 */
function openWardrobe5() {
  const P = ST.puzzles.wardrobe, R = state.room, at = [0, 0, 0, 0];
  const m = openModal(`<h2>${P.title}</h2><p class="sub">${P.sub}</p>${R.traceDone ? '' : `<p class="sub">${P.noTrace}</p>`}
    <div class="dials" id="wdDials">${at.map((_, i) => `<button class="dial" data-i="${i}"><span class="dsw"></span><b></b></button>`).join('')}</div>
    <p class="sub" id="wdMsg" style="min-height:24px;text-align:center"></p><div class="row" style="justify-content:center"><button class="btn warm" id="wdOk">${P.open}</button></div>`, { style: 'width:560px' });
  const show = () => m.querySelectorAll('.dial').forEach((d, i) => { const [nm, c] = P.colors[at[i]]; d.querySelector('.dsw').style.background = c; d.querySelector('b').textContent = nm; });
  m.querySelectorAll('.dial').forEach(d => d.onclick = () => { const i = +d.dataset.i; at[i] = (at[i] + 1) % P.colors.length; sfxTone(700 + i * 60, 0.04, 'square', 0.04); show(); if (!RM()) gs.fromTo(d.querySelector('.dsw'), { rotation: -40 }, { rotation: 0, duration: 0.25 }); });
  m.querySelector('#wdOk').onclick = () => {
    if (at.every((k, i) => P.colors[k][0] === P.answer[i])) {
      R.wardrobeOpen = true; SFX.open(); m.querySelector('#wdMsg').innerHTML = `<span style="color:#26304F">${P.done}</span>`; m.querySelector('#wdOk').disabled = true;
      setTimeout(() => { closeModal(m); setTimeout(openYarn5, 300); }, 1600);
    } else { SFX.wrong(); m.querySelector('#wdMsg').textContent = P.wrong; shakeEl(m.querySelector('#wdDials')); }
  };
  show();
}

/** 劇情 5 ③：打結的毛線（平面圖解謎）。拖動線結，讓所有線都不再交叉 */
function openYarn5() {
  const P = ST.puzzles.yarn, R = state.room, CW = 600, CH = 400, n = Math.round(tune.yarn_nodes), cx = CW / 2, cy = CH / 2;
  // 線：一圈 0-1-2-…-0，再從 0 拉到每個點（排成凸多邊形就不會交叉）
  const edges = []; for (let i = 0; i < n; i++) edges.push([i, (i + 1) % n]); for (let k = 2; k < n - 1; k++) edges.push([0, k]);
  const cross = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
  let nodes;
  const crossings = () => { const bad = new Set(); let c = 0; for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) { const [a, b] = edges[i], [p, q] = edges[j]; if (a === p || a === q || b === p || b === q) continue; if (cross(nodes[a], nodes[b], nodes[p], nodes[q])) { c++; bad.add(i); bad.add(j); } } return { c, bad }; };
  for (let tries = 0; tries < 30; tries++) { // 打亂：每個線結放到圓上隨機的位置，直到有交叉
    const order = [...Array(n).keys()].map(i => ({ i, k: rng() })).sort((a, b) => a.k - b.k).map(o => o.i);
    nodes = Array.from({ length: n }, () => ({}));
    order.forEach((id, j) => { const a = j / n * Math.PI * 2 - Math.PI / 2; nodes[id] = { x: cx + Math.cos(a) * 150 + (rng() - 0.5) * 40, y: cy + Math.sin(a) * 130 + (rng() - 0.5) * 30 }; });
    if (crossings().c >= 3) break;
  }
  const m = openModal(`<h2>${P.title}</h2><p class="sub">${P.sub}</p><canvas id="yaCan" width="${CW}" height="${CH}" style="width:${CW}px;height:${CH}px;display:block;margin:8px auto;border-radius:10px;touch-action:none;cursor:grab"></canvas><p class="sub" id="yaMsg" style="text-align:center;min-height:24px"></p><div class="row hide" id="yaRow" style="justify-content:center"><button class="btn warm" id="yaOk">收下圍巾</button></div>`, { style: 'width:680px' });
  const cv = m.querySelector('#yaCan'), c2 = cv.getContext('2d'), msg = t => { m.querySelector('#yaMsg').innerHTML = t; };
  let drag = null, solved = false, fade = 0;
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / VIEW.s, (e.clientY - r.top) / VIEW.s]; };
  const update = () => { const { c } = crossings(); if (c === 0 && !solved) { solved = true; SFX.chime(); msg(`<span style="color:#26304F">${P.done}</span><br>${P.reveal}`); m.querySelector('#yaRow').classList.remove('hide'); if (RM()) fade = 1; else gs.to({ v: 0 }, { v: 1, duration: 1.2, onUpdate() { fade = this.targets()[0].v; } }); } else if (!solved) msg(P.crossings.replace('{n}', c)); };
  cv.addEventListener('pointerdown', e => { if (solved) return; e.preventDefault(); e.stopPropagation(); const [x, y] = pos(e); drag = nodes.find(p => Math.hypot(p.x - x, p.y - y) < 24); if (drag) { cv.setPointerCapture(e.pointerId); SFX.click(); } });
  cv.addEventListener('pointermove', e => { if (!drag) return; const [x, y] = pos(e); drag.x = Math.min(Math.max(x, 20), CW - 20); drag.y = Math.min(Math.max(y, 20), CH - 20); });
  cv.addEventListener('pointerup', () => { if (drag) { drag = null; SFX.snap(); update(); } });
  m.querySelector('#yaOk').onclick = () => { R.yarnDone = true; closeModal(m); catSay(P.after, 6); };
  update();
  (function frame() {
    if (!m.parentNode) return;
    const { bad } = crossings();
    withCtx(c2, () => {
      c2.fillStyle = '#5A4A3A'; c2.fillRect(0, 0, CW, CH); c2.fillStyle = '#6E5A46'; c2.fillRect(14, 14, CW - 28, CH - 28);
      c2.lineCap = 'round';
      edges.forEach(([a, b], i) => {
        const A = nodes[a], B = nodes[b], mx = (A.x + B.x) / 2 + (i % 2 ? 10 : -10), my = (A.y + B.y) / 2 + (i % 3 ? 8 : -8);
        c2.strokeStyle = bad.has(i) ? 'rgba(232,86,74,0.55)' : 'rgba(0,0,0,0)'; c2.lineWidth = 12; c2.beginPath(); c2.moveTo(A.x, A.y); c2.quadraticCurveTo(mx, my, B.x, B.y); c2.stroke();
        c2.strokeStyle = i % 2 ? '#D9A93A' : '#7FB069'; c2.lineWidth = 6; c2.beginPath(); c2.moveTo(A.x, A.y); c2.quadraticCurveTo(mx, my, B.x, B.y); c2.stroke();
      });
      for (const p of nodes) { c2.fillStyle = p === drag ? '#FFE27A' : '#F3E6CF'; c2.beginPath(); c2.arc(p.x, p.y, 14, 0, 7); c2.fill(); c2.strokeStyle = '#8C6A4A'; c2.lineWidth = 3; c2.stroke(); }
      if (fade > 0) { c2.globalAlpha = fade; c2.fillStyle = 'rgba(40,30,24,0.85)'; c2.fillRect(0, 0, CW, CH); drawScarf(CW / 2 - 20, CH / 2 - 40, 300, '#7FB069', -0.04); drawScarf(CW / 2 - 70, CH / 2 + 40, 180, '#D9A93A', 0.05);
        c2.fillStyle = '#FFFBF2'; c2.save(); c2.translate(CW / 2 + 170, CH / 2 + 90); c2.rotate(0.08); c2.fillRect(-80, -26, 160, 52); c2.fillStyle = PAL.ink; c2.font = `16px 'Kaiti TC','BiauKai',serif`; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText('澄澄好像喜歡黃色', 0, 0); c2.restore(); c2.globalAlpha = 1; }
    });
    requestAnimationFrame(frame);
  })();
}

/** 劇情 5 的手機照片（畫在 c2 上，160×120） */
function drawPhoto5(id, c2) {
  withCtx(c2, () => {
    c2.fillStyle = id === 'p_me' ? '#2E3D70' : id === 'p_her' ? '#BCD9EE' : '#F8E4B0'; c2.fillRect(0, 0, 160, 120);
    if (id === 'p_me') { for (let i = 0; i < 8; i++) { c2.fillStyle = i % 2 ? '#FFD27A' : '#E8786E'; c2.beginPath(); c2.arc(14 + i * 19, 16 + (i % 3) * 6, 3, 0, 7); c2.fill(); } drawHero(80, 190, 0.95, 1, 0, 'calm'); drawScarf(80, 92, 64, '#7FB069'); }
    if (id === 'p_her') { c2.fillStyle = '#7FB069'; c2.fillRect(118, 70, 30, 50); c2.fillStyle = '#E8786E'; c2.beginPath(); c2.arc(133, 66, 9, 0, 7); c2.fill(); drawQing(70, 190, 0.95, 1, 'calm'); }
    if (id === 'p_us') { c2.fillStyle = '#C99B6B'; c2.fillRect(20, 92, 120, 28); c2.strokeStyle = '#8C6A4A'; c2.strokeRect(20, 92, 120, 28); drawHero(58, 170, 0.62, 1, 0, 'calm'); drawQing(104, 170, 0.62, -1, 'calm'); c2.fillStyle = '#FFFFFF'; c2.fillRect(72, 84, 16, 10); }
  });
}
/** 劇情 5 ④：手機。相簿（拿到照片、對圍巾）、和男朋友的對話、家族群組（用字塊旁敲側擊） */
function openPhone5(tab = 0) {
  const P = ST.puzzles.phone, R = state.room;
  const m = openModal(`<h2>${P.title}</h2><div class="ptabs">${P.tabs.map((t, i) => `<button class="ptab ${i === tab ? 'on' : ''}" data-t="${i}">${t}</button>`).join('')}</div><div id="phBody" class="phbody"></div><p class="sub" id="phMsg" style="min-height:24px;text-align:center"></p>`, { style: 'width:720px' });
  const body = m.querySelector('#phBody'), msg = t => { m.querySelector('#phMsg').innerHTML = t; };
  m.querySelectorAll('.ptab').forEach(b => b.onclick = () => { m.querySelectorAll('.ptab').forEach(x => x.classList.toggle('on', x === b)); SFX.click(); msg(''); show(+b.dataset.t); });
  function show(t) {
    if (t === 0) { // 相簿
      body.innerHTML = `<div class="album">${P.photos.map(p => `<div class="aph" data-p="${p.id}"><canvas width="160" height="120"></canvas><b>${p.name}</b></div>`).join('')}</div>
        ${R.yarnDone && !R.clues.scarf ? `<p class="sub" style="text-align:center">${P.scarfTip}</p><div class="scarfs">${P.scarfs.map(s => `<div class="scf" data-s="${s.id}" style="background:${s.color}">${s.name}</div>`).join('')}</div>` : ''}`;
      body.querySelectorAll('.aph').forEach(el => {
        drawPhoto5(el.dataset.p, el.querySelector('canvas').getContext('2d'));
        el.onclick = () => {
          const p = P.photos.find(x => x.id === el.dataset.p); msg(p.text); SFX.page();
          if (p.id === 'p_us' && !R.clues.photo) { gainTile5('我有個朋友'); setTimeout(() => { closeModal(m); giveClue('photo', 1058, 446); }, 1200); }
        };
      });
      body.querySelectorAll('.scf').forEach(el => makeDraggable(el, {
        onClick() { SFX.click(); msg(P.scarfTip); },
        onDrop(x, y, ev) {
          const ph = [...body.querySelectorAll('.aph')].find(a => overEl(a, ev)); if (!ph) return;
          const k = `${el.dataset.s}:${ph.dataset.p}`, line = P.match[k] || '';
          msg(line); shakeEl(ph);
          if (k === 'y:p_her') { SFX.chime(); setTimeout(() => { closeModal(m); giveClue('scarf', 340, 480); }, 1600); } else SFX.click();
        },
      }));
    }
    if (t === 1) body.innerHTML = `<div class="chat" style="height:auto;max-height:340px">${P.chat.map(c => `<div class="bub ${c.me ? 'me' : ''}">${c.text}</div>`).join('')}</div>`;
    if (t === 2) renderGroup();
  }
  let draft = [], busy = false;
  function renderGroup() {
    const tiles = P.baseTiles.concat(R.tiles);
    body.innerHTML = `<div class="chat" id="grLog"><div class="gname">${P.groupName}</div>${P.groupOld.concat(R.groupLog).map(c => c.sys ? `<div class="gsys">${c.text}</div>` : `<div class="bub ${c.who === '我' ? 'me' : ''}"><small>${c.who}</small>${c.text}</div>`).join('')}<div class="gsys hide" id="grTyping">${P.typing}</div></div>
      <div class="draft" id="grDraft">${draft.map((d, i) => `<button class="tile on" data-i="${i}">${d}</button>`).join('') || `<span class="sub">${P.groupTip}</span>`}</div>
      <div class="tiles">${tiles.map(tl => `<button class="tile ${R.tiles.includes(tl) ? 'got' : ''}" data-t="${tl}" ${draft.includes(tl) ? 'disabled' : ''}>${tl}</button>`).join('')}<button class="btn warm" id="grSend">${P.send}</button></div>`;
    const log = body.querySelector('#grLog'); log.scrollTop = log.scrollHeight;
    body.querySelectorAll('.tiles .tile').forEach(b => b.onclick = () => { if (busy) return; draft.push(b.dataset.t); SFX.click(); renderGroup(); });
    body.querySelectorAll('#grDraft .tile').forEach(b => b.onclick = () => { if (busy) return; draft.splice(+b.dataset.i, 1); SFX.click(); renderGroup(); });
    body.querySelector('#grSend').onclick = send;
  }
  function send() {
    if (busy) return;
    if (draft.length < 2) { msg(P.tooShort); SFX.wrong(); return; }
    const text = draft.join(''), rep = P.replies.find(r => !r.has || draft.includes(r.has));
    R.groupLog.push({ who: '我', text }); draft = []; busy = true; R.msgTries++; SFX.card(); renderGroup();
    const typing = () => body.querySelector('#grTyping');
    const reply = () => { busy = false; R.groupLog.push({ who: '媽媽', text: rep.text }); renderGroup(); };
    if (rep.soft && !R.clues.unsent) { // 打了又停、停了又打，最後收回一則
      const steps = RM() ? [0, 1] : [1, 0, 1, 0, 1];
      steps.forEach((v, i) => setTimeout(() => { const el = typing(); if (el) el.classList.toggle('hide', !v); }, 500 + i * 700));
      setTimeout(() => { R.groupLog.push({ sys: true, text: P.retracted }); renderGroup(); busy = true; }, 500 + steps.length * 700);
      setTimeout(() => { reply(); msg(P.softDone); R.msgDone = true; setTimeout(() => { closeModal(m); giveClue('unsent', 1058, 446); }, 2200); }, 1400 + steps.length * 700);
    } else {
      setTimeout(() => { const el = typing(); if (el) el.classList.remove('hide'); }, 400);
      setTimeout(() => { reply(); if (R.msgTries >= 2 && !R.clues.unsent) msg(P.afterTries); }, 1500);
    }
  }
  show(tab);
}

/** 劇情 5 對質後：換位視角（第一次使用時學會）。用媽媽的手機打字、刪掉，最後選一句傳出去 */
function openSwap(ending) {
  const S = ST.swap, first = !prog.skills.includes('swap');
  if (first) { prog.skills.push('swap'); saveProg(); buildSkills(); SFX.learn(); }
  $('#conf').classList.add('hide'); $('#herosay') && $('#herosay').classList.add('hide');
  const m = openModal(`<div style="width:760px">${first ? `<div class="learnbar"><b>${S.learnTitle}</b>　${S.learnText}</div>` : ''}<h2>${S.title}</h2><p class="sub">${S.sub}</p>
    <div class="swap"><div class="sphone"><div class="shead">${S.to}</div><div class="slog" id="swLog"></div><div class="sinput"><span id="swTxt"></span><i class="caret"></i></div></div>
    <div class="sside"><p class="sub" style="margin:0 0 6px">${S.deletedLabel}</p><div id="swDel" class="sdel"></div><span class="maybe">可能</span></div></div>
    <p class="sub" id="swMsg" style="min-height:24px;text-align:center"></p>
    <div class="row" id="swRow" style="justify-content:center"><button class="btn warm" id="swType">${S.typeBtn}</button><button class="btn ghost hide" id="swDelBtn">${S.delBtn}</button><button class="btn ghost hide" id="swSend">送出</button></div>
    <div class="row" style="justify-content:flex-end"><button class="btn ghost" id="swSkip">略過</button></div></div>`, { noClose: true });
  const txt = m.querySelector('#swTxt'), msg = t => { m.querySelector('#swMsg').innerHTML = t; };
  let d = 0, typed = false, iv = null;
  const go = () => { clearInterval(iv); closeModal(m); openDadView(ending); };
  m.querySelector('#swSkip').onclick = go;
  if (!RM() && first) gs.from(m.querySelector('.learnbar'), { y: -20, opacity: 0, duration: 0.6, ease: 'back.out(2)' });
  m.querySelector('#swType').onclick = () => {
    if (typed) return; const s = S.drafts[d]; let i = 0; typed = true; m.querySelector('#swType').classList.add('hide');
    const fin = () => { txt.textContent = s; m.querySelector('#swDelBtn').classList.remove('hide'); m.querySelector('#swSend').classList.remove('hide'); };
    if (RM()) { fin(); return; }
    iv = setInterval(() => { i++; txt.textContent = s.slice(0, i); if (i % 2) sfxTone(900, 0.02, 'square', 0.03); if (i >= s.length) { clearInterval(iv); fin(); } }, 120);
  };
  m.querySelector('#swSend').onclick = () => { msg(S.sendHesitate); SFX.wrong(); shakeEl(m.querySelector('#swSend')); };
  m.querySelector('#swDelBtn').onclick = () => {
    const s = S.drafts[d]; let i = s.length;
    m.querySelector('#swDelBtn').classList.add('hide'); m.querySelector('#swSend').classList.add('hide'); msg('');
    const fin = () => {
      txt.textContent = ''; const el = document.createElement('div'); el.innerHTML = `<s>${s}</s>`; m.querySelector('#swDel').append(el);
      d++; typed = false;
      if (d < S.drafts.length) m.querySelector('#swType').classList.remove('hide');
      else pick();
    };
    if (RM()) { fin(); return; }
    iv = setInterval(() => { i--; txt.textContent = s.slice(0, i); sfxTone(600, 0.02, 'triangle', 0.03); if (i <= 0) { clearInterval(iv); fin(); } }, 60);
  };
  function pick() {
    m.querySelector('#swRow').innerHTML = `<p style="width:100%;text-align:center;margin:0 0 6px"><b>${S.pickTitle}</b></p>` + S.picks.map(p => `<button class="btn ghost" data-p="${p}">${p}</button>`).join('');
    m.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
      state.swapSent = b.dataset.p; SFX.card();
      const log = m.querySelector('#swLog'), el = document.createElement('div'); el.className = 'bub me'; el.textContent = b.dataset.p; log.append(el);
      if (!RM()) gs.from(el, { y: 20, opacity: 0, duration: 0.4 });
      m.querySelector('#swRow').innerHTML = `<button class="btn warm" id="swNext">繼續</button>`; msg(S.done);
      m.querySelector('#swNext').onclick = go; m.querySelector('#swSkip').classList.add('hide');
    });
  }
}
