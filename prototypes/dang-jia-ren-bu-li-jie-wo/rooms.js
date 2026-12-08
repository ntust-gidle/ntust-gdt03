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
// 劇情 3：餐桌（合照 → 月曆 → 密碼鎖、手冊碎片 → 拼圖、照片牆排序）
ROOM_LOGIC.story3 = {
  init(R, solved) {
    Object.assign(R, { steam: true, hasPhoto: solved, photoSeen: solved, calendarSeen: solved, cabinetOpen: solved, chairMoved: solved, chairDrag: null,
      trashTip: solved ? 1 : 0, lockShake2: 0, bookSolved: solved, wallSolved: solved, wallMess: [3, 0, 4, 1, 2] });
    if (solved) { ['sill', 'chair', 'table', 'trash', 'cabinet'].forEach(k => R.found[k] = true); R.inv = [{ id: 'photo' }]; }
  },
  visible(s, R) {
    if (s.id === 'dadchair') return !R.chairMoved;
    if (s.id === 'money_chair') return R.chairMoved && !R.moneyGot.s3_chair;
    return null;
  },
  interact(id, h, R, L) {
    switch (id) {
      case 'cabinet': R.cabinetOpen ? catSay(L.cabinetOpen, 2) : openLock(); return;
      case 'calendar': openCalendar(); return;
      case 'frame':
        if (R.hasPhoto) catSay(L.frameOpen, 2);
        else if (R.chairMoved) takePhoto();
        else { catSay(L.frame, 3); SFX.wrong(); }
        return;
      case 'book':
        if (R.bookSolved) showClue('redpen');
        else if (R.frags < ST.frag.count) catSay(L.book + `<small>${L.bookNeed}（${R.frags}/${ST.frag.count}）</small>`, 4);
        else openPuzzle();
        return;
      case 'wall': R.wallSolved ? openWallView() : openSort(); return;
      case 'trash':
        if (!R.found.trash) { SFX.thump(1); gs.to(R, { trashTip: 1, duration: D(0.5), ease: 'bounce.out', onComplete: () => findFrag('trash', h) }); }
        else catSay(L.trash, 2);
        return;
      case 'dadchair': catSay(R.chairMoved ? '椅子已經搬到櫃子前面了。' : L.chairDrag + '<small>按住椅子拖曳。</small>', 3); return;
    }
    return false;
  },
  combine(item, id, R) {
    if (item === 'photo') { if (id === 'cabinet') { openLock(); return; } if (id === 'calendar') { openCalendar(); return; } openPhoto(); return; }
    if (item === 'frags' && id === 'book') { R.frags >= ST.frag.count ? openPuzzle() : catSay(`碎片還不夠（${R.frags}/${ST.frag.count}）。`, 3); return; }
    return false;
  },
  itemClick(id) { if (id === 'photo') { openPhoto(); return true; } return false; },
  onUnlock() { openCabinet(); },
  pointerDown(s, e, x) { if (s.id === 'dadchair' && !state.room.chairMoved) { startChairDrag(e, x); return true; } return false; },
  objective(R) {
    if (!R.hasPhoto) return 'chair';
    if (!R.photoSeen) return 'photo';
    if (!R.cabinetOpen && !R.calendarSeen) return 'calendar';
    if (!R.cabinetOpen) return 'lock';
    if (R.frags < ST.frag.count) return 'frags';
    if (!R.bookSolved) return 'book';
    if (!R.wallSolved) return 'wall';
    return 'door';
  },
};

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
      case 'notes': R.wallSolved ? openWallView() : openSort(); return;
      case 'lease': R.leaseSeen = true; openDoc2('lease'); return;
      case 'letter': R.letterSeen = true; openDoc2('letter'); return;
      case 'laptop':
        if (R.folderOpen) showClue('compare');
        else openLock();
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
