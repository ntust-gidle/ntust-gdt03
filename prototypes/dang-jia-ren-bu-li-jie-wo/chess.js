// PROTOTYPE - NOT FOR PRODUCTION
// Question: 公園下棋的阿公能不能真的陪你下一盤，讓他那句「應該多讓幾盤」變成玩得到的事？
// Date: 2026-12-18
// 河堤公園棋桌：和下棋的阿公下暗棋（翻翻棋）。半張棋盤 4×8，32 顆棋全部蓋著洗好。
// 和阿公聊完天會問要不要下一盤；開局前選讓子（不讓／讓一匹馬／讓一台車），可以悔棋，輸贏阿公都會說話。
// 戰績存在 prog.chessRec；下過、贏過以後，和阿公聊天會多出新的話（關於他兒子）。
// 文字在 city.js 的 chess，數值（阿公的棋力、和棋步數、動畫）在 config.js 的 chess_*。
// 規則（台灣常見玩法）：帥 > 仕 > 相 > 俥 > 傌 > 炮 > 兵，大吃小、同級互吃；兵能吃帥、帥不能吃兵；
//   炮隔一顆棋（蓋著的也算）才能吃，距離不限、什麼都能吃；炮平常和其他棋一樣只走一格。
//   你先翻，第一顆翻到的顏色就是你的。吃光對方、或對方沒棋可走就贏；連續 chess_quiet_limit 步沒翻棋沒吃子算和棋。
// 洗棋與阿公的隨性都用 rng()（再混進下過幾盤，所以每盤不一樣，重開遊戲也不會重複第一盤）。
// 阿公不偷看：他只知道「還蓋著的有哪些棋」（從翻開的、吃掉的、讓掉的推得出來），不知道哪一顆在哪裡。

const CHB = {
  COLS: 8, ROWS: 4, CELL: 92, X0: 272, Y0: 208,           // 棋盤格子與左上角（畫布 1280×720）
  TABLE: [244, 176, 792, 430],                             // 石桌桌面 x, y, w, h
  CAP: { you: 130, him: 1150 }, CAP_Y: 250, CAP_GAP: 46,   // 兩邊吃掉的棋：中心 x、第一排 y、間距
  GIVE: [1150, 500],                                       // 阿公讓的棋放這裡
  TYPES: ['K', 'A', 'E', 'R', 'H', 'C', 'P'],
  RANK: { K: 7, A: 6, E: 5, R: 4, H: 3, C: 2, P: 1 },
  COUNT: { K: 1, A: 2, E: 2, R: 2, H: 2, C: 2, P: 5 },
  INK: { r: '#C0392E', b: '#2B2626' },
  DIRS: [[-1, 0], [1, 0], [0, -1], [0, 1]],
};
const CH_FONT = `"Kaiti TC", "BiauKai", "DFKai-SB", "STKaiti", ${FONT}`;

// ---------------------------------------------------------------------------------------------
// 規則（純函式，測試直接呼叫）
const chOther = s => s === 'r' ? 'b' : 'r';
/** 格子編號 i（0–31）→ [列, 行] */
function chRC(i) { return [Math.floor(i / CHB.COLS), i % CHB.COLS]; }
/** [列, 行] → 格子編號；出界回傳 -1 */
function chAt(r, c) { return r >= 0 && r < CHB.ROWS && c >= 0 && c < CHB.COLS ? r * CHB.COLS + c : -1; }
function chShuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/**
 * 新的一盤：32 顆棋全部蓋著，用 r（亂數函式）洗好。
 * G.you 是你的顏色（第一顆翻開以前是 null），G.turn 輪到誰（'you' / 'him'），G.cap.you 是你吃掉的棋
 */
function chNew(r, handicap = 'none') {
  const b = [];
  for (const s of ['r', 'b']) for (const t of CHB.TYPES) for (let k = 0; k < CHB.COUNT[t]; k++) b.push({ t, s, up: false });
  chShuffle(b, r);
  return { b, you: null, turn: 'you', quiet: 0, plies: 0, cap: { you: [], him: [] }, given: null, handicap, over: null, last: null };
}
/** 'you' / 'him' 是哪一色（第一顆翻開以前是 null） */
function chColor(G, who) { return G.you == null ? null : who === 'you' ? G.you : chOther(G.you); }
/** a 能不能走一格吃掉 v（炮不行：炮只能隔一顆吃） */
function chCanEat(a, v) {
  if (!a || !v || !v.up || a.s === v.s || a.t === 'C') return false;
  if (a.t === 'K' && v.t === 'P') return false;
  if (a.t === 'P' && v.t === 'K') return true;
  return CHB.RANK[a.t] >= CHB.RANK[v.t];
}
/** 炮在 i：往四個方向找，隔一顆棋後的第一顆如果是翻開的敵方棋，就能吃 */
function chCannonTargets(b, i) {
  const out = [], a = b[i], [r0, c0] = chRC(i);
  for (const [dr, dk] of CHB.DIRS) {
    let screen = false;
    for (let r = r0 + dr, c = c0 + dk; chAt(r, c) >= 0; r += dr, c += dk) {
      const j = chAt(r, c), v = b[j];
      if (!v) continue;
      if (!screen) { screen = true; continue; }
      if (v.up && v.s !== a.s) out.push(j);
      break;
    }
  }
  return out;
}
/** 格子 i 那顆翻開的棋能走的步：{ k: 'move', from, to, eat } */
function chPieceMoves(b, i) {
  const p = b[i], out = [];
  if (!p || !p.up) return out;
  const [r, c] = chRC(i);
  for (const [dr, dk] of CHB.DIRS) {
    const j = chAt(r + dr, c + dk); if (j < 0) continue;
    if (!b[j]) out.push({ k: 'move', from: i, to: j, eat: false });
    else if (chCanEat(p, b[j])) out.push({ k: 'move', from: i, to: j, eat: true });
  }
  if (p.t === 'C') chCannonTargets(b, i).forEach(j => out.push({ k: 'move', from: i, to: j, eat: true }));
  return out;
}
/** col 這一色所有走棋、吃子 */
function chMoves(b, col) {
  const out = [];
  if (!col) return out;
  for (let i = 0; i < b.length; i++) if (b[i] && b[i].up && b[i].s === col) out.push(...chPieceMoves(b, i));
  return out;
}
/** col 這一色現在能做的事：翻任何一顆蓋著的棋 { k: 'flip', i }，或走自己的棋 */
function chActions(G, col) {
  const out = [];
  G.b.forEach((p, i) => { if (p && !p.up) out.push({ k: 'flip', i }); });
  return out.concat(chMoves(G.b, col));
}
/** 選了格子 i 的棋以後能去的地方 */
function chTargets(G, i) { return chPieceMoves(G.b, i); }
/** 做一步（直接改 G）。回傳 { flipped, eaten, colorSet } */
function chApply(G, a) {
  const b = G.b, info = {};
  if (a.k === 'flip') {
    b[a.i].up = true; info.flipped = b[a.i]; G.quiet = 0;
    if (G.you == null) { G.you = G.turn === 'you' ? b[a.i].s : chOther(b[a.i].s); info.colorSet = true; }
  } else {
    const v = b[a.to];
    if (v) { G.cap[G.turn].push(v); info.eaten = v; G.quiet = 0; } else G.quiet++;
    b[a.to] = b[a.from]; b[a.from] = null;
  }
  G.last = { k: a.k, i: a.i, from: a.from, to: a.to, who: G.turn };
  G.plies++;
  G.turn = G.turn === 'you' ? 'him' : 'you';
  G.over = chJudge(G);
  return info;
}
/** 判輸贏：吃光對方、或輪到的人沒步可走 → 輸；連續 chess_quiet_limit 步沒翻棋沒吃子 → 和（win: null） */
function chJudge(G) {
  if (G.you == null) return null;
  const left = s => G.b.some(p => p && p.s === s);
  for (const who of ['you', 'him']) if (!left(chColor(G, who))) return { win: who === 'you' ? 'him' : 'you', why: 'all' };
  if (!chActions(G, chColor(G, G.turn)).length) return { win: G.turn === 'you' ? 'him' : 'you', why: 'stuck' };
  if (G.quiet >= tune.chess_quiet_limit) return { win: null, why: 'quiet' };
  return null;
}
/** 讓子：顏色決定以後，拿掉阿公一顆 type（先拿蓋著的）。回傳拿掉的格子（沒有就 -1） */
function chGive(G, type, r) {
  const col = chColor(G, 'him');
  let c = []; G.b.forEach((p, i) => { if (p && p.s === col && p.t === type) c.push(i); });
  const down = c.filter(i => !G.b[i].up); if (down.length) c = down;
  if (!c.length) return -1;
  const i = c[Math.floor(r() * c.length)];
  G.given = Object.assign({}, G.b[i], { up: true }); G.b[i] = null;
  return i;
}
/** 悔棋：回到 snap，再把還蓋著的棋重新洗過（不然翻開看過再悔，就等於偷看） */
function chUndo(snap, r) {
  const G = JSON.parse(JSON.stringify(snap)), idx = [];
  G.b.forEach((p, i) => { if (p && !p.up) idx.push(i); });
  const pcs = chShuffle(idx.map(i => G.b[i]), r);
  idx.forEach((i, k) => { G.b[i] = pcs[k]; });
  return G;
}

// ---------------------------------------------------------------------------------------------
// 阿公怎麼下：每個能做的事都打分數，挑最高的（再加一點隨性）。
// 讓子時多加 level × chess_give_noise 的隨性（讓子的「讓」：拿掉一顆棋，下得也放鬆）。
// 分數 = 吃到的棋 + 下完以後的局面：扣掉你下一步能淨吃他多少（× chess_ai_care）、加上他下一步能淨吃你多少（× chess_ai_threat）。
// 翻棋時不知道會翻到什麼，就用「還蓋著的棋」每一種的機率算平均。
function chVal(t) { return tune['chess_val_' + t]; }
/** 有沒有 col 以外的棋能吃到格子 j 的棋（走一格或炮隔一顆） */
function chAttacked(b, j) {
  const v = b[j], [r0, c0] = chRC(j);
  for (const [dr, dk] of CHB.DIRS) {
    const n = chAt(r0 + dr, c0 + dk);
    if (n >= 0 && b[n] && b[n].up && chCanEat(b[n], v)) return true;
    let screen = false;
    for (let r = r0 + dr, c = c0 + dk; chAt(r, c) >= 0; r += dr, c += dk) {
      const p = b[chAt(r, c)]; if (!p) continue;
      if (!screen) { screen = true; continue; }
      if (p.up && p.t === 'C' && p.s !== v.s) return true;
      break;
    }
  }
  return false;
}
/** col 下一步最多能淨賺幾分：吃掉的分數，扣掉對方馬上吃回來的（只看翻開的棋；不吃就是 0） */
function chBestGain(b, col) {
  let best = 0;
  for (const a of chMoves(b, col)) {
    if (!a.eat) continue;
    const att = b[a.from], b2 = b.slice(); b2[a.to] = att; b2[a.from] = null;
    const g = chVal(b[a.to].t) - (chAttacked(b2, a.to) ? chVal(att.t) : 0);
    if (g > best) best = g;
  }
  return best;
}
/** 他（S）下完、局面是 b 時的分數 */
function chPosScore(b, S) { return -tune.chess_ai_care * chBestGain(b, chOther(S)) + tune.chess_ai_threat * chBestGain(b, S); }
/** 格子 i 的棋 p 離最近一顆「它吃得到的翻開敵棋」幾格 */
function chPreyDist(b, i, p) {
  const [r0, c0] = chRC(i); let d = 12;
  b.forEach((v, j) => { if (chCanEat(p, v)) { const [r, c] = chRC(j); d = Math.min(d, Math.abs(r - r0) + Math.abs(c - c0)); } });
  return d;
}
/** 還蓋著的棋有哪幾種、各幾顆（等於從翻開的、吃掉的、讓掉的推回來，不看位置） */
function chHidden(G) {
  const m = {};
  G.b.forEach(p => { if (p && !p.up) { const k = p.s + p.t; m[k] = (m[k] || 0) + 1; } });
  return Object.keys(m).map(k => ({ s: k[0], t: k[1], n: m[k] }));
}
/** 阿公這一步要做什麼（r 是亂數函式；extra 是讓子多加的隨性；沒步可走回傳 null） */
function chAI(G, r, extra = 0) {
  const S = chColor(G, 'him'), b = G.b, hid = chHidden(G), tot = hid.reduce((a, h) => a + h.n, 0);
  let best = null, bs = -Infinity;
  for (const a of chActions(G, S)) {
    let sc = 0;
    if (a.k === 'flip') {
      sc = tune.chess_flip_bonus;
      for (const h of hid) { const b2 = b.slice(); b2[a.i] = { t: h.t, s: h.s, up: true }; sc += h.n / tot * chPosScore(b2, S); }
    } else {
      const p = b[a.from], b2 = b.slice(); b2[a.to] = p; b2[a.from] = null;
      if (a.eat) sc += chVal(b[a.to].t);
      sc += chPosScore(b2, S);
      if (!a.eat && p.t !== 'C') sc += tune.chess_ai_chase * (chPreyDist(b, a.from, p) - chPreyDist(b2, a.to, p));
    }
    sc += (r() - 0.5) * (tune.chess_ai_noise + extra);
    if (sc > bs) { bs = sc; best = a; }
  }
  return best;
}

// ---------------------------------------------------------------------------------------------
// 戰績與阿公的新台詞
function chRec() {
  const d = { win: 0, lose: 0, draw: 0, noGive: 0, h: 'none', heard: [] };
  if (!prog.chessRec) prog.chessRec = d;
  for (const k in d) if (prog.chessRec[k] == null) prog.chessRec[k] = d[k];
  return prog.chessRec;
}
function chGames(R = chRec()) { return R.win + R.lose + R.draw; }
function chRecText(R = chRec()) { const C = CITYD.chess; return chGames(R) ? C.record.replace('{w}', R.win).replace('{l}', R.lose).replace('{d}', R.draw) : C.noRecord; }
/**
 * 和阿公聊天時多出來的話：下過一盤（played）、贏過（won）、贏過又下滿 3 盤（won2）、不讓子也贏過（noGive）。
 * 回傳 { fresh: 剛解鎖還沒聽過的那組（聽了就記下來）, lines: 全部解鎖的（之後輪流出現） }
 */
function chessTalk() {
  const R = chRec(), T = CITYD.chess.talk, games = chGames(R), ids = [];
  if (games >= 1) ids.push('played');
  if (R.win >= 1) ids.push('won');
  if (R.win >= 1 && games >= 3) ids.push('won2');
  if (R.noGive >= 1) ids.push('noGive');
  const fresh = ids.find(id => !R.heard.includes(id));
  if (fresh) R.heard.push(fresh);
  return { fresh: fresh ? T[fresh] : null, lines: ids.map(id => T[id]) };
}

// ---------------------------------------------------------------------------------------------
// 邀請視窗：和阿公聊完以後出現
function openChessInvite() {
  if (state.modalOpen) return null;
  const C = CITYD.chess, R = chRec();
  let h = C.handicaps.some(x => x.id === R.h) ? R.h : 'none';
  const desc = () => C.handicaps.find(x => x.id === h).desc;
  const m = openModal(`<div style="width:760px"><h2>${C.title}</h2>
    <p>${C.invite}</p>
    <ul class="ch-rules">${C.rules.map(s => `<li>${s.replace('{n}', tune.chess_quiet_limit)}</li>`).join('')}</ul>
    <p style="margin-top:10px"><b>${C.handicapAsk}</b></p>
    <div class="row">${C.handicaps.map(x => `<button class="btn kmode${x.id === h ? ' on' : ''}" data-h="${x.id}">${x.name}</button>`).join('')}</div>
    <p class="sub" id="chHDesc">${desc()}</p>
    <div class="row"><button class="btn warm" id="chGo">${C.start}</button><button class="btn ghost" id="chNo">${C.later}</button><span class="sub" style="margin-left:auto">${chRecText(R)}</span></div></div>`);
  const sync = () => { m.querySelectorAll('.kmode').forEach(e => e.classList.toggle('on', e.dataset.h === h)); m.querySelector('#chHDesc').innerHTML = desc(); };
  m.querySelectorAll('.kmode').forEach(b => b.onclick = () => { SFX.click(); h = b.dataset.h; sync(); });
  m.querySelector('#chGo').onclick = () => { SFX.click(); closeModal(m); openChess(h); };
  m.querySelector('#chNo').onclick = () => { SFX.click(); closeModal(m); };
  return m;
}

// ---------------------------------------------------------------------------------------------
// 棋桌畫面（全螢幕，和拉霸機一樣自己跑一個畫布）
const CH_SFX = {
  flip() { noise(0.05, 0.35, 2200); sfxTone(420, 0.05, 'triangle', 0.08, 0.02); },
  move() { noise(0.04, 0.45, 1500); sfxTone(300, 0.07, 'triangle', 0.12); },
  eat() { noise(0.06, 0.6, 1200); sfxTone(260, 0.09, 'triangle', 0.16); sfxTone(520, 0.08, 'sine', 0.08, 0.06); },
  win() { SFX.chime(); },
  lose() { sfxTone(392, 0.25, 'triangle', 0.1); sfxTone(330, 0.35, 'triangle', 0.1, 0.18); },
  draw() { sfxTone(440, 0.3, 'sine', 0.1); sfxTone(523, 0.3, 'sine', 0.08, 0.2); },
};
let chLive = null; // 正在下的那盤（測試也從這裡操作）

/** 打開棋桌、用讓子 h0 開一盤。回傳畫面狀態 S */
function openChess(h0) {
  const C = CITYD.chess, R = chRec();
  const m = openModal(`<canvas id="chCan" width="1280" height="720"></canvas>
    <button class="btn ghost slot-exit" id="chExit">${C.leave}</button>
    <div class="ch-bar" id="chBar"><button class="btn" id="chUndo">${C.undo}</button><button class="btn ghost" id="chResign">${C.resign}</button></div>
    <div class="ch-end hide" id="chEnd"><span class="ch-again">${C.again}：</span>${C.handicaps.map(x => `<button class="btn chh" data-h="${x.id}">${x.name}</button>`).join('')}</div>`, { noClose: true, cls: 'slot-full' });
  const can = m.querySelector('#chCan'), cx = can.getContext('2d');
  const bUndo = m.querySelector('#chUndo'), bResign = m.querySelector('#chResign'), bar = m.querySelector('#chBar'), end = m.querySelector('#chEnd');
  const S = { G: null, h: h0, r: null, snaps: [], sel: -1, cur: 11, kb: false, hover: -1, anim: null, give: null, aiT: 0, talk: null, note: null, t: 0, undos: 0, endT: 0, mood: 'smile' };
  const pick = a => a[Math.floor(S.r() * a.length)];
  const talk = (text, mood) => { S.talk = { text, t: 0 }; if (mood) S.mood = mood; };
  const note = text => { S.note = { text, t: 0 }; };
  const handicap = () => C.handicaps.find(x => x.id === S.h) || C.handicaps[0];

  function sync() {
    const G = S.G, over = !!G.over;
    bar.classList.toggle('hide', over); end.classList.toggle('hide', !over);
    bUndo.disabled = over || !S.snaps.length;
    bResign.disabled = over || G.you == null;
    m.querySelectorAll('.chh').forEach(b => b.classList.toggle('warm', b.dataset.h === S.h));
  }
  function newGame(h) {
    S.h = h; R.h = h; saveProg();
    S.r = dayRng(String((Math.floor(rng() * 2147483647) ^ (chGames(R) * 7919 + 17)) | 0));
    S.G = chNew(S.r, h);
    Object.assign(S, { snaps: [], sel: -1, anim: null, give: null, aiT: 0, undos: 0, endT: 0, note: null, mood: 'smile', cur: 11 });
    talk(pick(C.say.start)); sync();
  }
  /** 你或阿公做一步：動畫、音效、阿公說話；你的每一步先存起來給悔棋用 */
  function act(a) {
    const G = S.G, mover = G.turn;
    if (mover === 'you') S.snaps.push(JSON.parse(JSON.stringify(G)));
    const info = chApply(G, a);
    S.anim = a.k === 'flip' ? { k: 'flip', i: a.i, t: 0 } : { k: 'move', from: a.from, to: a.to, victim: info.eaten || null, t: 0 };
    a.k === 'flip' ? CH_SFX.flip() : info.eaten ? CH_SFX.eat() : CH_SFX.move();
    S.sel = -1;
    if (info.colorSet) {
      let line = C.say.color.replace('{side}', C.sideName[G.you]).replace('{his}', C.sideName[chColor(G, 'him')]);
      const H = handicap();
      if (H.piece) { const i = chGive(G, H.piece, S.r); if (i >= 0) { S.give = { i, p: G.given, t: 0 }; line += C.say.give.replace('{piece}', H.give); } }
      talk(line, 'smile');
    } else if (info.eaten && (CHB.RANK[info.eaten.t] >= 5 || info.eaten.t === 'C')) talk(pick(mover === 'you' ? C.say.hisBig : C.say.mineBig), mover === 'you' ? 'oops' : 'proud');
    if (G.over) finish();
    else if (G.turn === 'him') { S.aiT = tune.chess_ai_delay + (S.give && S.give.t < 1 ? 0.6 : 0); S.mood = 'think'; }
    else if (S.mood === 'think') S.mood = 'smile';
    sync();
  }
  /** 一盤結束：記戰績、阿公說話 */
  function finish() {
    const G = S.G, o = G.over, H = handicap(), first = chGames(R) === 0;
    let line, mood = 'smile';
    if (o.win === 'you') {
      R.win++; if (S.h === 'none') R.noGive++;
      line = H.piece && G.given ? C.say.winGiven.replace('{piece}', H.give) : R.win === 1 ? C.say.winFirst : S.undos ? C.say.winUndo.replace('{n}', S.undos) : pick(C.say.win);
      mood = 'happy'; CH_SFX.win();
    } else if (o.win === 'him') { R.lose++; line = o.why === 'resign' ? C.say.resign : pick(C.say.lose); CH_SFX.lose(); }
    else { R.draw++; line = C.say.draw; CH_SFX.draw(); }
    saveProg(); talk(line, mood); S.endT = 0; S.sel = -1; S.aiT = 0;
    if (first) whenFree(() => catSay(C.catFirst));
    sync();
  }
  function click(i) {
    const G = S.G;
    if (i < 0 || G.over || G.turn !== 'you' || S.anim) return;
    S.cur = i;
    const p = G.b[i];
    if (S.sel >= 0) { const a = chTargets(G, S.sel).find(x => x.to === i); if (a) { act(a); return; } }
    if (p && !p.up) { act({ k: 'flip', i }); return; }
    if (p && p.s === G.you) {
      if (S.sel === i) { S.sel = -1; return; }
      S.sel = i; SFX.click();
      if (!chTargets(G, i).length) note(C.stuck);
      return;
    }
    if (p && S.sel < 0) note(C.notYours);
    S.sel = -1;
  }
  /** 悔棋：回到你上一步之前（阿公還沒想完也可以），蓋著的棋重新洗過 */
  function undo() {
    if (S.G.over || !S.snaps.length) return;
    S.G = chUndo(S.snaps.pop(), S.r);
    Object.assign(S, { anim: null, sel: -1, aiT: 0, give: S.G.given ? { i: -1, p: S.G.given, t: 1 } : null });
    talk(S.undos ? pick(C.say.undo) : C.say.undoFirst, 'smile'); S.undos++;
    if (S.G.b.some(p => p && !p.up)) note(C.shuffled);
    CH_SFX.flip(); sync();
  }
  function resign() {
    if (S.G.over || S.G.you == null) return;
    askConfirm(C.resign, C.resignAsk, C.resignYes, () => { if (S.G.over) return; S.G.over = { win: 'him', why: 'resign' }; S.anim = null; finish(); });
  }
  /** 離開：下到一半要先問（離開的這盤不算） */
  function leave() {
    const go = () => { SFX.click(); closeModal(m); };
    if (S.G.you != null && !S.G.over) askConfirm(C.leave, C.leaveAsk, C.leaveYes, go); else go();
  }
  function tick(dt) {
    S.t += dt; S.endT += dt;
    if (S.anim) { S.anim.t += dt / D(tune.chess_move_time); if (S.anim.t >= 1) S.anim = null; }
    if (S.give && S.give.t < 1) S.give.t = Math.min(1, S.give.t + dt / D(1.1));
    if (S.talk) S.talk.t += dt;
    if (S.note) { S.note.t += dt; if (S.note.t > 2.8) S.note = null; }
    const G = S.G;
    if (!G.over && G.turn === 'him' && !S.anim) { S.aiT -= dt; if (S.aiT <= 0) { const a = chAI(G, S.r, (handicap().level || 0) * tune.chess_give_noise); if (a) act(a); } }
  }

  // ---- 操作 ----
  const toLocal = e => { const r = can.getBoundingClientRect(); return [(e.clientX - r.left) * 1280 / r.width, (e.clientY - r.top) * 720 / r.height]; };
  const cellAt = (x, y) => chAt(Math.floor((y - CHB.Y0) / CHB.CELL), Math.floor((x - CHB.X0) / CHB.CELL));
  can.addEventListener('pointerdown', e => { const [x, y] = toLocal(e); S.kb = false; click(cellAt(x, y)); });
  can.addEventListener('pointermove', e => { const [x, y] = toLocal(e); S.hover = cellAt(x, y); can.style.cursor = chClickable(S, S.hover) ? 'pointer' : 'default'; });
  can.addEventListener('pointerleave', () => { S.hover = -1; });
  const onTop = () => { const all = $('#modal').children; return all[all.length - 1] === m; };
  const ARROW = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
  const key = e => {
    if (!onTop()) return;
    const k = e.code; let used = true;
    if (ARROW[k]) { const [r, c] = chRC(S.cur), d = ARROW[k]; S.cur = chAt(Math.max(0, Math.min(CHB.ROWS - 1, r + d[0])), Math.max(0, Math.min(CHB.COLS - 1, c + d[1]))); S.kb = true; }
    else if (k === 'Enter' || k === 'Space') { if (S.G.over) newGame(S.h); else { S.kb = true; click(S.cur); } }
    else if (k === 'KeyZ' || k === 'Backspace') undo();
    else if (k === 'Escape') leave();
    else used = false;
    if (used) { e.preventDefault(); e.stopPropagation(); }
  };
  addEventListener('keydown', key, true);
  m.querySelector('#chExit').onclick = leave;
  bUndo.onclick = () => { SFX.click(); undo(); };
  bResign.onclick = () => { SFX.click(); resign(); };
  m.querySelectorAll('.chh').forEach(b => b.onclick = () => { SFX.click(); newGame(b.dataset.h); });

  // ---- 每一格 ----
  let raf = 0, last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    tick(dt);
    withCtx(cx, () => drawChessScreen(S));
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  const prevClose = m._close;
  m._close = () => { cancelAnimationFrame(raf); removeEventListener('keydown', key, true); chLive = null; prevClose && prevClose(); };
  Object.assign(S, { tick, click, undo, resign, leave, newGame, act, modal: m });
  chLive = S;
  newGame(h0);
  return S;
}
/** 滑鼠移到格子 i 上時，要不要顯示「可以點」 */
function chClickable(S, i) {
  const G = S.G; if (i < 0 || G.over || G.turn !== 'you' || S.anim) return false;
  const p = G.b[i];
  return !!(p && (!p.up || p.s === G.you)) || (S.sel >= 0 && chTargets(G, S.sel).some(a => a.to === i));
}

// ---------------------------------------------------------------------------------------------
// 畫面（ctx 已換成棋桌的畫布）
function chCellXY(i) { const [r, c] = chRC(i); return [CHB.X0 + (c + 0.5) * CHB.CELL, CHB.Y0 + (r + 0.5) * CHB.CELL]; }
const CH_TREES = [[60, -30, 150], [300, -20, 120], [520, -70, 110], [790, -60, 120], [1010, -20, 140], [1240, 10, 130]];
const CH_DAPPLE = [[150, 140, 40], [420, 120, 28], [880, 150, 34], [1120, 170, 44], [90, 560, 50], [1190, 600, 46], [200, 690, 36], [1080, 690, 30]];
let CH_SPECK = null;
/** 一顆棋。o.sc 大小倍數、o.sx 翻面時橫向壓扁（0–1）、o.down 畫背面、o.lift 抬起幾 px、o.ring 外圈顏色、o.alpha 透明度 */
function chDrawPiece(x, y, p, o = {}) {
  const sc = o.sc || 1, R = 38 * sc, sx = Math.max(0.02, o.sx == null ? 1 : o.sx), lift = o.lift || 0, up = o.down ? false : p.up;
  ctx.save(); ctx.globalAlpha *= o.alpha == null ? 1 : o.alpha;
  ctx.fillStyle = 'rgba(40,28,18,0.32)'; ctx.beginPath(); ctx.ellipse(x + 2 * sc, y + 5 * sc + lift * 0.3, R * Math.max(0.2, sx), R * 0.92, 0, 0, 7); ctx.fill();
  ctx.translate(x, y - lift); ctx.scale(sx, 1);
  ctx.fillStyle = up ? '#C9A77A' : '#7E5A38'; ctx.beginPath(); ctx.arc(0, 3 * sc, R, 0, 7); ctx.fill(); // 側邊厚度
  if (up) {
    const ink = CHB.INK[p.s];
    ctx.fillStyle = '#F7EBD3'; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
    ctx.strokeStyle = '#B48E5E'; ctx.lineWidth = 2 * sc; ctx.stroke();
    ctx.strokeStyle = ink; ctx.lineWidth = 2 * sc; ctx.beginPath(); ctx.arc(0, 0, R - 6 * sc, 0, 7); ctx.stroke();
    ctx.fillStyle = ink; ctx.font = `bold ${Math.round(40 * sc)}px ${CH_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(CITYD.chess.names[p.s][p.t], 0, 2 * sc);
  } else {
    ctx.fillStyle = '#B8884F'; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8A6238'; ctx.lineWidth = 2 * sc; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,236,200,0.35)'; ctx.lineWidth = 3 * sc; ctx.beginPath(); ctx.arc(0, 0, R - 9 * sc, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(110,72,36,0.28)'; ctx.lineWidth = 1.4 * sc;
    for (const k of [0.45, 0.68]) { ctx.beginPath(); ctx.arc(-R * 0.25, -R * 0.15, R * k, -0.5, 1); ctx.stroke(); } // 木紋
    ctx.fillStyle = 'rgba(120,80,40,0.35)'; ctx.beginPath(); ctx.arc(0, 0, R * 0.22, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2 * sc; ctx.beginPath(); ctx.arc(0, 0, R - 2.5 * sc, 3.5, 4.6); ctx.stroke(); // 左上的反光
  if (o.ring) { ctx.strokeStyle = o.ring; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, R + 4, 0, 7); ctx.stroke(); }
  ctx.restore();
}
/** 對話框的字依寬度換行（標點不放在行首） */
function chWrap(text, maxW) {
  const out = []; let line = '';
  for (const ch of text) {
    if (line && ctx.measureText(line + ch).width > maxW && !'，。！？、…」）'.includes(ch)) { out.push(line); line = ch; } else line += ch;
  }
  if (line) out.push(line);
  return out.length ? out : [''];
}
/** 坐在對面的阿公（正面半身；mood：smile 平常、think 在想、happy 你贏了、proud 吃到大棋、oops 被吃大棋） */
function chDrawGrandpa(S) {
  const L = (CITYD.park.npcs.find(n => n.id === 'grandpa') || {}).look || { skin: '#EBC39F', hair: '#E4E0D8', top: '#6F8F6A' };
  const x = 640, y = 92 + (RM() ? 0 : Math.sin(S.t * 1.6) * 1.5), mood = S.mood, think = mood === 'think';
  ctx.fillStyle = 'rgba(20,35,28,0.25)'; ctx.beginPath(); ctx.ellipse(x, y + 96, 120, 40, 0, 0, 7); ctx.fill();
  ctx.fillStyle = L.top; rr(x - 88, y + 34, 176, 130, 44); ctx.fill(); // 上衣
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; poly([[x - 26, y + 36], [x, y + 64], [x + 26, y + 36]], 'rgba(255,255,255,0.14)'); // 領子
  ctx.fillStyle = L.skin; ctx.fillRect(x - 12, y + 26, 24, 16); poly([[x - 14, y + 36], [x, y + 52], [x + 14, y + 36]], L.skin);
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; [72, 88].forEach(dy => { ctx.beginPath(); ctx.arc(x, y + dy, 2.6, 0, 7); ctx.fill(); });
  ctx.fillStyle = L.skin; [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(x + s * 39, y + 4, 8, 11, 0, 0, 7); ctx.fill(); }); // 耳朵
  ctx.beginPath(); ctx.arc(x, y, 40, 0, 7); ctx.fill(); // 頭
  ctx.fillStyle = 'rgba(160,100,70,0.12)'; ctx.beginPath(); ctx.arc(x + 8, y + 6, 36, -0.6, 1.9); ctx.fill();
  ctx.fillStyle = L.hair; [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(x + s * 34, y - 6, 9, 17, s * 0.25, 0, 7); ctx.fill(); }); // 兩側白髮
  ctx.strokeStyle = 'rgba(150,100,70,0.4)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  [-26, -20].forEach(dy => { ctx.beginPath(); ctx.moveTo(x - 14, y + dy); ctx.quadraticCurveTo(x, y + dy - 3, x + 14, y + dy); ctx.stroke(); }); // 額頭皺紋
  ctx.strokeStyle = '#BDB6AA'; ctx.lineWidth = 4; const by = y - 12 + (mood === 'oops' ? -3 : 0);
  [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(x + s * 8, by + (think ? s * -1.5 : 0)); ctx.lineTo(x + s * 22, by + 1); ctx.stroke(); }); // 眉毛
  const ey = y + 2 + (think ? 3 : 0), blink = !RM() && (S.t % 4.3) < 0.12;
  ctx.fillStyle = '#2E2A2A'; ctx.strokeStyle = '#2E2A2A'; ctx.lineWidth = 2.4;
  [-1, 1].forEach(s => {
    if (blink || mood === 'happy') { ctx.beginPath(); ctx.arc(x + s * 15, ey + 1, 4, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    else { ctx.beginPath(); ctx.arc(x + s * 15, ey, 3, 0, 7); ctx.fill(); }
  });
  ctx.strokeStyle = '#3A3550'; ctx.lineWidth = 2.4; // 眼鏡
  ctx.beginPath(); ctx.arc(x - 15, y + 2, 11, 0, 7); ctx.moveTo(x + 26, y + 2); ctx.arc(x + 15, y + 2, 11, 0, 7); ctx.moveTo(x - 4, y + 1); ctx.lineTo(x + 4, y + 1); ctx.stroke();
  ctx.strokeStyle = '#8A4E3C'; ctx.lineWidth = 2.6; ctx.beginPath(); // 嘴
  if (mood === 'happy' || mood === 'proud') { ctx.fillStyle = '#8A4E3C'; ctx.arc(x, y + 18, 10, 0.15 * Math.PI, 0.85 * Math.PI); ctx.closePath(); ctx.fill(); }
  else if (mood === 'oops') { ctx.arc(x, y + 22, 4, 0, 7); ctx.stroke(); }
  else if (think) { ctx.moveTo(x - 6, y + 22); ctx.lineTo(x + 5, y + 21); ctx.stroke(); }
  else { ctx.arc(x, y + 14, 9, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke(); }
  if (think) { // 一手摸下巴
    ctx.fillStyle = L.top; ctx.beginPath(); ctx.ellipse(x + 46, y + 70, 16, 26, -0.5, 0, 7); ctx.fill();
    ctx.fillStyle = L.skin; ctx.beginPath(); ctx.ellipse(x + 22, y + 40, 12, 9, -0.3, 0, 7); ctx.fill();
    if (S.G && S.G.turn === 'him' && !S.G.over) { ctx.fillStyle = '#FFF4DC'; for (let k = 0; k < 3; k++) { const on = RM() ? 1 : ((S.t * 2.5 - k) % 3 + 3) % 3 < 1.6; ctx.globalAlpha = on ? 0.95 : 0.3; ctx.beginPath(); ctx.arc(x + 58 + k * 13, y - 40 - k * 6, 4 + k, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
  }
}
/** 阿公放在桌緣的手（畫在桌子上面） */
function chDrawHands(S) {
  const L = (CITYD.park.npcs.find(n => n.id === 'grandpa') || {}).look || { skin: '#EBC39F', top: '#6F8F6A' };
  for (const s of [-1, 1]) {
    if (s > 0 && S.mood === 'think') continue;
    ctx.fillStyle = L.top; ctx.beginPath(); ctx.ellipse(640 + s * 74, 176, 22, 9, 0, 0, 7); ctx.fill();
    ctx.fillStyle = L.skin; ctx.beginPath(); ctx.ellipse(640 + s * 68, 186, 17, 10, s * 0.15, 0, 7); ctx.fill();
  }
}
function drawChessScreen(S) {
  const C = CITYD.chess, G = S.G, B = CHB, A = S.anim;
  // 公園的樹蔭
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8DB08A'); g.addColorStop(0.35, '#6B8E6C'); g.addColorStop(1, '#3E5B47');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(40,70,50,0.35)'; CH_TREES.forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); });
  ctx.fillStyle = 'rgba(255,244,200,0.10)'; CH_DAPPLE.forEach(([x, y, r]) => { ctx.beginPath(); ctx.ellipse(x + (RM() ? 0 : Math.sin(S.t * 0.6 + x) * 3), y, r, r * 0.6, 0, 0, 7); ctx.fill(); });
  chDrawGrandpa(S);
  // 石桌
  const [tx, ty, tw, th] = B.TABLE;
  ctx.fillStyle = 'rgba(20,30,25,0.35)'; rr(tx + 8, ty + 16, tw, th, 28); ctx.fill();
  ctx.fillStyle = '#626F98'; rr(tx, ty + 9, tw, th, 28); ctx.fill();
  ctx.fillStyle = '#8590B6'; rr(tx, ty, tw, th, 28); ctx.fill();
  if (!CH_SPECK) { const r = dayRng('4242'); CH_SPECK = Array.from({ length: 70 }, () => [tx + 14 + r() * (tw - 28), ty + 10 + r() * (th - 20), 1 + r() * 2.2]); }
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; CH_SPECK.forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); });
  chDrawHands(S);
  // 棋盤紙
  const bw = B.COLS * B.CELL, bh = B.ROWS * B.CELL;
  ctx.fillStyle = 'rgba(40,30,20,0.25)'; rr(B.X0 - 10, B.Y0 - 6, bw + 24, bh + 24, 8); ctx.fill();
  ctx.fillStyle = '#E9D3A6'; rr(B.X0 - 14, B.Y0 - 14, bw + 28, bh + 28, 8); ctx.fill();
  ctx.strokeStyle = '#8C6A4A'; ctx.lineWidth = 3; ctx.strokeRect(B.X0, B.Y0, bw, bh);
  ctx.lineWidth = 1.6; ctx.beginPath();
  for (let c = 1; c < B.COLS; c++) { ctx.moveTo(B.X0 + c * B.CELL, B.Y0); ctx.lineTo(B.X0 + c * B.CELL, B.Y0 + bh); }
  for (let r = 1; r < B.ROWS; r++) { ctx.moveTo(B.X0, B.Y0 + r * B.CELL); ctx.lineTo(B.X0 + bw, B.Y0 + r * B.CELL); }
  ctx.stroke();
  const cellFill = (i, col) => { const [r, c] = chRC(i); ctx.fillStyle = col; ctx.fillRect(B.X0 + c * B.CELL + 2, B.Y0 + r * B.CELL + 2, B.CELL - 4, B.CELL - 4); };
  // 上一步（阿公剛下的那步特別看得到）
  if (G.last) { const col = G.last.who === 'him' ? 'rgba(255,196,90,0.5)' : 'rgba(255,240,200,0.35)'; if (G.last.k === 'flip') cellFill(G.last.i, col); else { cellFill(G.last.from, col); cellFill(G.last.to, col); } }
  if (S.hover >= 0 && chClickable(S, S.hover)) cellFill(S.hover, 'rgba(255,255,255,0.28)');
  const targets = S.sel >= 0 && !G.over ? chTargets(G, S.sel) : [];
  targets.filter(a => !a.eat).forEach(a => { const [x, y] = chCellXY(a.to); ctx.fillStyle = 'rgba(70,120,70,0.55)'; ctx.beginPath(); ctx.arc(x, y, 10, 0, 7); ctx.fill(); });
  // 棋子
  for (let i = 0; i < G.b.length; i++) {
    const p = G.b[i]; if (!p) continue;
    if (A && A.k === 'move' && A.to === i) continue;
    const [x, y] = chCellXY(i);
    if (A && A.k === 'flip' && A.i === i) { chDrawPiece(x, y, p, { sx: Math.abs(Math.cos(A.t * Math.PI)), down: A.t < 0.5, lift: Math.sin(A.t * Math.PI) * 10 }); continue; }
    chDrawPiece(x, y, p, { lift: S.sel === i ? 6 : 0, ring: S.sel === i ? '#FFD27A' : null });
  }
  if (A && A.k === 'move' && G.b[A.to]) {
    const [x0, y0] = chCellXY(A.from), [x1, y1] = chCellXY(A.to), u = 1 - (1 - A.t) ** 3;
    if (A.victim) chDrawPiece(x1, y1, A.victim, { alpha: 1 - A.t });
    chDrawPiece(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, G.b[A.to], { lift: Math.sin(A.t * Math.PI) * 12 });
  }
  targets.filter(a => a.eat).forEach(a => { const [x, y] = chCellXY(a.to); ctx.strokeStyle = '#E2574C'; ctx.lineWidth = 4; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.arc(x, y, 44, 0, 7); ctx.stroke(); ctx.setLineDash([]); });
  if (S.kb && !G.over) { const [r, c] = chRC(S.cur); ctx.strokeStyle = '#2F4677'; ctx.lineWidth = 3; ctx.setLineDash([10, 6]); ctx.strokeRect(B.X0 + c * B.CELL + 4, B.Y0 + r * B.CELL + 4, B.CELL - 8, B.CELL - 8); ctx.setLineDash([]); }
  // 讓掉的棋：先在原位亮一下，再滑到右下角
  if (S.give) {
    const k = S.give.i < 0 ? 1 : Math.max(0, (S.give.t - 0.35) / 0.65), u = 1 - (1 - k) ** 2;
    const [x0, y0] = S.give.i < 0 ? B.GIVE : chCellXY(S.give.i);
    ctx.fillStyle = 'rgba(255,244,220,0.85)'; ctx.font = `15px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (k >= 1) ctx.fillText(C.given, B.GIVE[0], B.GIVE[1] - 40);
    chDrawPiece(x0 + (B.GIVE[0] - x0) * u, y0 + (B.GIVE[1] - y0) * u, S.give.p, { sc: 1 - 0.4 * u, alpha: 1 - 0.3 * u, lift: (1 - u) * 8 });
  }
  chDrawSide(S);
  chDrawStatus(S);
  chDrawBubble(S);
  chDrawOver(S);
}
/** 左右兩邊：吃掉的棋；左上：戰績與讓子 */
function chDrawSide(S) {
  const C = CITYD.chess, G = S.G, B = CHB;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const who of ['you', 'him']) {
    const x = B.CAP[who];
    ctx.fillStyle = 'rgba(20,35,28,0.32)'; rr(x - 104, 200, 208, 226, 16); ctx.fill();
    ctx.fillStyle = '#FFF4DC'; ctx.font = `bold 17px ${FONT}`; ctx.fillText(who === 'you' ? C.capMine : C.capHis, x, 222);
    G.cap[who].forEach((p, k) => chDrawPiece(x + (k % 4 - 1.5) * B.CAP_GAP, B.CAP_Y + Math.floor(k / 4) * B.CAP_GAP, p, { sc: 0.52 }));
  }
  const H = C.handicaps.find(x => x.id === S.h) || C.handicaps[0];
  ctx.textAlign = 'left'; ctx.font = `16px ${FONT}`; ctx.fillStyle = '#FFF4DC';
  ctx.fillText(chRecText(), 24, 84);
  ctx.fillText(H.piece ? C.giveLabel.replace('{piece}', H.give) : C.noGive, 24, 108);
}
/** 桌子下面：輪到誰、提示 */
function chDrawStatus(S) {
  const C = CITYD.chess, G = S.G; if (G.over) return;
  const s = G.you == null ? C.turnFirst : G.turn === 'you' ? C.turnYou.replace('{side}', C.sideName[G.you]) : C.turnHim;
  const left = tune.chess_quiet_limit - G.quiet;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `bold 22px ${FONT}`; ctx.fillStyle = G.turn === 'you' ? '#FFE7AE' : '#E6EEE2'; ctx.fillText(s, 640, 636);
  if (G.you != null && G.turn === 'you') { const w = ctx.measureText(s).width; ctx.fillStyle = CHB.INK[G.you]; ctx.beginPath(); ctx.arc(640 - w / 2 - 18, 636, 8, 0, 7); ctx.fill(); ctx.strokeStyle = '#F7EBD3'; ctx.lineWidth = 2; ctx.stroke(); }
  ctx.font = `15px ${FONT}`; ctx.fillStyle = 'rgba(255,244,220,0.88)';
  ctx.fillText(S.note ? S.note.text : G.you != null && left <= 10 ? C.quiet.replace('{n}', left) : C.help, 640, 670);
}
/** 阿公的對話框（在他右邊，字一個一個出來） */
function chDrawBubble(S) {
  const tk = S.talk; if (!tk || !tk.text) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, tk.t / 0.18);
  ctx.font = `20px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const lines = chWrap(tk.text, 420), w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 36, h = lines.length * 30 + 20, x = 712, y = 30, my = y + Math.min(h - 18, 62);
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; rr(x + 3, y + 4, w, h, 16); ctx.fill();
  ctx.fillStyle = '#FFFBF2'; rr(x, y, w, h, 16); ctx.fill(); ctx.strokeStyle = '#3B2B25'; ctx.lineWidth = 2.5; ctx.stroke();
  poly([[x + 2, my - 10], [x - 20, my + 6], [x + 2, my + 4]], '#FFFBF2');
  ctx.beginPath(); ctx.moveTo(x, my - 10); ctx.lineTo(x - 20, my + 6); ctx.lineTo(x, my + 4); ctx.stroke();
  let n = RM() ? Infinity : Math.floor(tk.t * tune.text_speed * 1.4);
  ctx.fillStyle = '#3B2B25';
  lines.forEach((l, k) => { if (n <= 0) return; ctx.fillText(l.slice(0, n), x + 18, y + 25 + k * 30); n -= l.length; });
  ctx.restore();
}
/** 一盤結束：桌面變暗、大字結果、怎麼結束的、戰績 */
function chDrawOver(S) {
  const C = CITYD.chess, o = S.G.over; if (!o) return;
  const k = Math.min(1, S.endT / 0.35), e = 1 - (1 - k) ** 3, [tx, ty, tw, th] = CHB.TABLE;
  ctx.fillStyle = `rgba(18,22,40,${0.55 * e})`; rr(tx, ty, tw, th, 28); ctx.fill();
  const title = o.win === 'you' ? C.resWin : o.win === 'him' ? C.resLose : C.resDraw;
  const why = o.why === 'quiet' ? C.whyQuiet.replace('{n}', tune.chess_quiet_limit) : o.why === 'resign' ? C.whyResign : (o.why === 'all' ? C.whyAll : C.whyStuck)[o.win];
  ctx.save(); ctx.globalAlpha = e; ctx.translate(640, 372); const s = RM() ? 1 : 0.85 + 0.15 * e; ctx.scale(s, s);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `bold 66px ${FONT}`; ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.strokeStyle = '#2A1E1A'; ctx.strokeText(title, 0, -24);
  ctx.fillStyle = o.win === 'you' ? '#FFD27A' : '#FFF4DC'; ctx.fillText(title, 0, -24);
  ctx.font = `21px ${FONT}`; ctx.fillStyle = '#FFF4DC'; ctx.fillText(`${why}　·　${chRecText()}`, 0, 40);
  ctx.restore();
}
