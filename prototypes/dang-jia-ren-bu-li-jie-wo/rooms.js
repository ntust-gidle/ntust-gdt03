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
