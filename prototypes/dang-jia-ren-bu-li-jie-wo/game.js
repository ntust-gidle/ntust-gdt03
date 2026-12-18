// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「探索 → 變強 → 對質」一整圈玩起來是不是真的在「玩」，而不是在看故事？
// Date: 2026-12-07
// 遊戲邏輯與介面：小城 → 開場 → 情緒卡 → 房間（5 種機關）→ 推理板 → 回合制對質 → 結局 → 回顧
// → 窗戶亮燈 → 學會傾聽之鏡 → 回房間開封印。沒有失敗；心門關到 0 只會進暫停空間。
'use strict';

/** 所有劇情的資料（storyN.js）。ST＝目前所在的劇情，SID＝它的 id；進門時由 setStory() 切換 */
const STORIES = { story1: window.STORY1, story2: window.STORY2, story3: window.STORY3, story4: window.STORY4, story5: window.STORY5 };
let ST = STORIES.story3, SID = 'story3';
/** 目前劇情的房間邏輯（rooms.js 的 ROOM_LOGIC） */
function LG() { return ROOM_LOGIC[SID]; }
function setStory(id) { SID = id; ST = STORIES[id]; HOTSPOTS = (tune.room_art === 2 && HOTSPOT_SETS_ART[id]) || HOTSPOT_SETS[id]; HERO_LOOK = ST.heroLook || null; }
const $ = s => document.querySelector(s);
const gs = window.gsap || { // GSAP 不在時的退路：直接跳到結果
  to(t, v) { [].concat(t).forEach(o => applyVars(o, v)); v.onComplete && v.onComplete(); return { kill() {} }; },
  fromTo(t, a, b) { return this.to(t, b); }, set(t, v) { return this.to(t, v); },
  timeline() { const tl = { to: (t, v) => { gs.to(t, v); return tl; }, add: () => tl, call: f => { f(); return tl; } }; return tl; },
};
function applyVars(o, v) { for (const k in v) if (!['duration', 'ease', 'delay', 'onComplete', 'onUpdate', 'repeat', 'yoyo', 'stagger'].includes(k)) { if (o.style && !(k in o)) o.style[k] = v[k]; else o[k] = v[k]; } }

// ---------------------------------------------------------------------------------------------
// 進度（只存在這台電腦的 localStorage；讀寫失敗也照常玩）
const SAVE_KEY = 'djr_proto_v1';
function defProg() {
  return { lit: {}, endings: [], hidden: [], skills: [], letters: [], noHint: false, roomDone: false, settings: { fs: 1, sound: true, reduce: null, music: 50, sfx: 50 }, // music / sfx：0–100，50 是預設音量
    money: 0, got: [], owned: [], catAcc: null, coinDay: null, fortune: null, slips: [], tied: 0, // 小廟：今天的籤、抽過的籤號、綁了幾支
    // 金錢：錢包、拿過的藏錢點、買過的配件、貓戴的配件、今天撿過的零錢
    endingsBy: {}, doneBy: {}, noHintBy: {}, // 每個劇情各自的結局紀錄、房間是否解完、是否沒用提示
    parkItems: [], npcTalk: {}, parkSeen: false, // 河堤公園：撿到的小東西、和每位路人聊過幾次、看過開放提示了沒
    kartBest: null, // 卡丁車計時賽的最佳成績（秒，含罰秒；還沒有就是 null）
    chessRec: { win: 0, lose: 0, draw: 0, noGive: 0, h: 'none', heard: [] } }; // 和阿公下暗棋：勝負和、不讓子贏了幾盤、上次選的讓子、聽過哪幾組新台詞
}
let prog = defProg();
/** 舊存檔只有劇情 3：endings / roomDone / noHint 搬進 story3 */
function migrate(p) {
  if (p.endings.length && !p.endingsBy.story3) p.endingsBy.story3 = p.endings.slice();
  if (p.roomDone && p.doneBy.story3 == null) p.doneBy.story3 = true;
  if (p.noHint && p.noHintBy.story3 == null) p.noHintBy.story3 = true;
  if (p.got.includes('s3_allow') && !p.got.includes('story3_allow')) p.got.push('story3_allow'); // 零用錢 id 改成 劇情id_allow
  p.endings = []; p.roomDone = false; p.noHint = false;
  return p;
}
function loadProg() {
  try { if (params.get('fresh') === '1') return defProg(); const raw = localStorage.getItem(SAVE_KEY); if (raw) return migrate(Object.assign(defProg(), JSON.parse(raw))); } catch (e) { /* 私密視窗等情況 */ }
  return defProg();
}
function endingsOf(id) { return prog.endingsBy[id] || (prog.endingsBy[id] = []); }
function saveProg() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(prog)); } catch (e) { /* 沒存到也能玩 */ } }
prog = loadProg();
CAT_ACC = prog.catAcc;
const CITYD = window.CITY;
function RM() { return prog.settings.reduce != null ? prog.settings.reduce : matchMedia('(prefers-reduced-motion: reduce)').matches; }
function D(d) { return RM() ? Math.min(d, 0.15) : d; }

// ---------------------------------------------------------------------------------------------
// 圖示（全部畫出來的 SVG，不用 emoji）
const ICON = {
  book: '<svg viewBox="0 0 32 32"><rect x="5" y="4" width="20" height="24" rx="3" fill="#2F4677"/><rect x="9" y="4" width="16" height="24" rx="2" fill="#4C6AA8"/><rect x="12" y="9" width="10" height="3" fill="#FFE7AE"/><path d="M25 6 v20" stroke="#F7EFD9" stroke-width="2"/></svg>',
  mail: '<svg viewBox="0 0 32 32"><rect x="4" y="8" width="24" height="17" rx="3" fill="#E8786E"/><path d="M4 10 l12 9 l12-9" stroke="#FFFBF2" stroke-width="2.5" fill="none"/></svg>',
  help: '<svg viewBox="0 0 32 32"><path d="M16 27 C4 18 5 8 11 8 c3 0 5 3 5 3 s2-3 5-3 c6 0 7 10-5 19z" fill="#E8786E"/><path d="M10 15 h4 l2-3 2 6 2-3 h3" stroke="#FFFBF2" stroke-width="2" fill="none"/></svg>',
  gear: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="8" fill="#5A6280"/><circle cx="16" cy="16" r="3.5" fill="#FFFBF2"/><g fill="#5A6280"><rect x="14" y="3" width="4" height="6" rx="1"/><rect x="14" y="23" width="4" height="6" rx="1"/><rect x="3" y="14" width="6" height="4" rx="1"/><rect x="23" y="14" width="6" height="4" rx="1"/></g></svg>',
  bench: '<svg viewBox="0 0 32 32"><rect x="4" y="13" width="24" height="5" rx="2" fill="#B07E50"/><rect x="4" y="7" width="24" height="4" rx="2" fill="#C99B6B"/><rect x="7" y="18" width="3" height="8" fill="#6E5238"/><rect x="22" y="18" width="3" height="8" fill="#6E5238"/></svg>',
  ear: '<svg viewBox="0 0 32 32"><path d="M11 13 a7 7 0 1 1 13 4 c-2 3-4 3-4 7 a3 3 0 0 1-6 0" stroke="#3B2B25" stroke-width="2.6" fill="#F2C9A5"/><path d="M15 13 a3 3 0 1 1 5 2" stroke="#3B2B25" stroke-width="2" fill="none"/></svg>',
  mirror: '<svg viewBox="0 0 48 48"><circle cx="21" cy="19" r="13" fill="#BFD3FF" stroke="#E8C27A" stroke-width="4"/><path d="M14 14 a9 9 0 0 1 8 -4" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="28" y="30" width="7" height="16" rx="3" transform="rotate(-40 31 38)" fill="#B07E50"/></svg>',
  candle: '<svg viewBox="0 0 48 48"><rect x="18" y="20" width="12" height="22" rx="2" fill="#F7EFD9"/><path d="M24 6 c5 6 4 11 0 12 c-4-1-5-6 0-12z" fill="#FFD27A"/><rect x="23" y="16" width="2" height="5" fill="#3B2B25"/></svg>',
  swap: '<svg viewBox="0 0 48 48"><circle cx="16" cy="24" r="9" fill="#F2C9A5"/><circle cx="32" cy="24" r="9" fill="#C9B9A2"/><path d="M10 10 h22 l-4-4 M38 38 h-22 l4 4" stroke="#FFE7AE" stroke-width="3" fill="none"/></svg>',
  swap: '<svg viewBox="0 0 48 48"><circle cx="15" cy="20" r="9" fill="#F2C9A0" stroke="#8C6A4A" stroke-width="2"/><circle cx="33" cy="28" r="9" fill="#C7756B" stroke="#8C6A4A" stroke-width="2"/><path d="M10 38 q8 6 18 2 M38 10 q-8 -6 -18 -2" stroke="#E8C27A" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M26 38 l3 2 -2 3 M22 6 l-3 2 2 3" stroke="#E8C27A" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
  lock: '<svg viewBox="0 0 32 32"><path d="M10 14 v-4 a6 6 0 0 1 12 0 v4" stroke="#7A7466" stroke-width="3" fill="none"/><rect x="7" y="14" width="18" height="14" rx="3" fill="#7A7466"/></svg>',
  cutter: '<svg viewBox="0 0 40 40"><rect x="8" y="16" width="22" height="9" rx="2" fill="#F2C230" transform="rotate(-30 20 20)"/><path d="M27 9 l8 -5 l-3 8z" fill="#CFD5DC"/></svg>',
  photo: '<svg viewBox="0 0 40 40"><rect x="4" y="8" width="32" height="24" rx="2" fill="#fff" stroke="#8C6A4A" stroke-width="2"/><rect x="7" y="11" width="26" height="15" fill="#BCD9EE"/><circle cx="13" cy="18" r="3" fill="#F2C9A5"/><circle cx="20" cy="17" r="3" fill="#F2C9A5"/><circle cx="27" cy="18" r="3" fill="#F2C9A5"/></svg>',
  frags: '<svg viewBox="0 0 40 40"><path d="M6 10 l14 -3 l3 12 l-15 4z" fill="#EEF2F8" stroke="#7FA3CF" stroke-width="2"/><path d="M20 22 l14 -2 l-1 13 l-12 1z" fill="#EEF2F8" stroke="#7FA3CF" stroke-width="2"/></svg>',
  cat: '<svg viewBox="0 0 80 80"><path d="M14 66 q-10-6-6-20" stroke="#E8A35C" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="38" cy="56" rx="20" ry="18" fill="#E8A35C"/><ellipse cx="44" cy="60" rx="8" ry="12" fill="#FFF3E2"/><circle cx="42" cy="30" r="16" fill="#E8A35C"/><path d="M28 24 l2-16 l9 9z M56 24 l-2-16 l-9 9z" fill="#E8A35C"/><path d="M31 21 l1-8 l5 5z M53 21 l-1-8 l-5 5z" fill="#F2B8A0"/><path d="M33 31 q3-4 6 0 M45 31 q3-4 6 0" stroke="#3A2A1E" stroke-width="2.4" fill="none"/><path d="M40 36 l4 0 l-2 2.5z" fill="#C0605A"/></svg>',
  pause: '<svg viewBox="0 0 32 32"><rect x="8" y="7" width="5" height="18" rx="2" fill="#5A6280"/><rect x="19" y="7" width="5" height="18" rx="2" fill="#5A6280"/></svg>',
  coin: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="#E8B04A"/><circle cx="15" cy="15" r="8.5" fill="#FAD27A"/><path d="M12 11 h6 M15 11 v9 M11.5 15.5 h7" stroke="#B5862D" stroke-width="2.2" stroke-linecap="round"/></svg>',
  clip: '<svg viewBox="0 0 40 40"><path d="M14 30 V10 a5 5 0 0 1 10 0 V28 a3 3 0 0 1 -6 0 V13" stroke="#8C9AA6" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
  hand: '<svg viewBox="0 0 32 32"><rect x="6" y="7" width="13" height="18" rx="2" fill="#F7EFD9" stroke="#B5862D" stroke-width="2" transform="rotate(-10 12 16)"/><rect x="13" y="7" width="13" height="18" rx="2" fill="#FFF1C8" stroke="#B5862D" stroke-width="2" transform="rotate(8 20 16)"/></svg>',
};
const CLUE_ICON = {
  calls: '<svg viewBox="0 0 64 64"><rect x="18" y="6" width="28" height="52" rx="5" fill="#3E4A6B"/><rect x="21" y="12" width="22" height="38" rx="2" fill="#EEF4FF"/><rect x="24" y="17" width="16" height="4" rx="1" fill="#7FA3CF"/><rect x="24" y="25" width="16" height="4" rx="1" fill="#7FA3CF"/><path d="M26 36 q2 -3 4 0 l-1 2 q2 3 4 4 l2 -1 q3 2 0 4 q-6 0 -9 -9z" fill="#5E7A2E"/></svg>', // 推理板干擾卡
  bed: '<svg viewBox="0 0 64 64"><rect x="14" y="6" width="36" height="52" rx="2" fill="#FFFDF6" stroke="#B5A88A" stroke-width="2"/><rect x="20" y="13" width="24" height="3" fill="#8A7C66"/><rect x="20" y="21" width="18" height="2" fill="#B5A88A"/><rect x="20" y="27" width="20" height="2" fill="#B5A88A"/><rect x="20" y="33" width="14" height="2" fill="#B5A88A"/><rect x="20" y="44" width="24" height="4" fill="#C0504A"/></svg>', // 推理板干擾卡
  tuition: '<svg viewBox="0 0 64 64"><rect x="8" y="10" width="48" height="44" rx="3" fill="#FFFFFF" stroke="#5E7A2E" stroke-width="2"/><path d="M8 22 h48 M8 32 h48 M8 42 h48 M24 10 v44 M40 10 v44" stroke="#9DBA6A" stroke-width="1.5"/><rect x="8" y="10" width="48" height="12" fill="#9DBA6A" opacity=".5"/></svg>', // 推理板干擾卡
  shoes: '<svg viewBox="0 0 64 64"><rect x="10" y="8" width="44" height="48" rx="4" fill="#EEF4FF" stroke="#7FA3CF" stroke-width="2"/><path d="M16 40 q4 -12 14 -10 l6 6 q10 0 12 6 v4 h-32z" fill="#E8786E"/><path d="M16 44 h32" stroke="#FFFFFF" stroke-width="3"/><rect x="36" y="14" width="14" height="8" rx="2" fill="#FFD27A"/></svg>', // 推理板干擾卡
  friendq: '<svg viewBox="0 0 64 64"><path d="M8 14 h44 a4 4 0 0 1 4 4 v20 a4 4 0 0 1-4 4 h-26 l-10 8 v-8 h-8 a4 4 0 0 1-4-4 v-20 a4 4 0 0 1 4-4z" fill="#FFFFFF" stroke="#9B8BD6" stroke-width="2"/><text x="30" y="35" text-anchor="middle" font-size="18" font-weight="bold" fill="#9B8BD6">？</text></svg>', // 推理板干擾卡
  unsaid: '<svg viewBox="0 0 64 64"><path d="M8 14 h44 a4 4 0 0 1 4 4 v20 a4 4 0 0 1-4 4 h-26 l-10 9 v-9 h-8 a4 4 0 0 1-4-4 v-20 a4 4 0 0 1 4-4z" fill="#fff" stroke="#3B2B25" stroke-width="3"/><circle cx="20" cy="28" r="3" fill="#3B2B25"/><circle cx="30" cy="28" r="3" fill="#3B2B25"/><circle cx="40" cy="28" r="3" fill="#9A9384"/></svg>',
  notes: '<svg viewBox="0 0 64 64"><rect x="6" y="10" width="30" height="40" rx="3" fill="#FFFBF2" stroke="#8C6A4A" stroke-width="3"/><path d="M11 20 h20 M11 28 h20 M11 36 h14" stroke="#C9C2B0" stroke-width="3"/><path d="M44 12 h10 M46 12 v14 l10 22 h-22 l10 -22 v-14" fill="#E8EEF2" stroke="#5A6280" stroke-width="3"/><path d="M39 40 h20 l3 8 h-26z" fill="#5DCAA5"/></svg>',
  redpen: '<svg viewBox="0 0 64 64"><rect x="8" y="8" width="38" height="48" rx="3" fill="#4F7CB8"/><rect x="12" y="12" width="30" height="40" fill="#FFFBF2"/><path d="M16 22 h22 M16 30 h22 M16 38 h22" stroke="#C9C2B0" stroke-width="3"/><ellipse cx="26" cy="30" rx="13" ry="6" stroke="#E8564A" stroke-width="3" fill="none"/><rect x="38" y="34" width="20" height="18" fill="#FFE27A" transform="rotate(8 48 43)"/></svg>',
  journey: '<svg viewBox="0 0 64 64"><rect x="6" y="18" width="30" height="34" fill="#fff" stroke="#8C6A4A" stroke-width="2" transform="rotate(-10 21 35)"/><rect x="18" y="12" width="30" height="34" fill="#fff" stroke="#8C6A4A" stroke-width="2"/><rect x="21" y="15" width="24" height="20" fill="#F8E4B0"/><path d="M33 19 l2 5 5 0-4 3 2 5-5-3-5 3 2-5-4-3 5 0z" fill="#F2C230"/><rect x="28" y="22" width="30" height="34" fill="#fff" stroke="#8C6A4A" stroke-width="2" transform="rotate(10 43 39)"/></svg>',
  flyer: '<svg viewBox="0 0 64 64"><rect x="10" y="8" width="44" height="50" rx="2" fill="#F6E27A" stroke="#B5862D" stroke-width="2"/><text x="32" y="38" font-size="20" font-weight="bold" text-anchor="middle" fill="#C0392B">+30</text><path d="M16 46 h32" stroke="#B5862D" stroke-width="3"/></svg>',
  k_need: '<svg viewBox="0 0 64 64"><path d="M32 54 C10 38 12 18 22 18 c5 0 10 6 10 6 s5-6 10-6 c10 0 12 20-10 36z" fill="#E8786E"/><path d="M26 30 a6 6 0 1 1 10 4 c-2 2-3 3-3 6" stroke="#FFFBF2" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
  k_worry: '<svg viewBox="0 0 64 64"><path d="M10 32 a22 18 0 0 1 44 0z" fill="#5B7FB8"/><path d="M32 14 v-4 M32 32 v16 a4 4 0 0 1-8 0" stroke="#3B2B25" stroke-width="3" fill="none"/><path d="M14 52 l3-6 M26 56 l3-6 M42 54 l3-6" stroke="#85B7EB" stroke-width="3"/></svg>',
};
const EMO_COLOR = { angry: '#E8786E', wronged: '#9B8BD6', sad: '#7FA3CF', disappoint: '#A8A29A', helpless: '#C9B9A2', doubt: '#B5C7A0', irritated: '#F0A35C', scared: '#8FB8C8', numb: '#C7CCD6' };
/** 情緒卡的臉：只用眉毛和嘴巴 */
function emoFace(id) {
  const c = EMO_COLOR[id];
  const brow = { scared: 'M18 21 l10 -4 M46 21 l-10 -4', angry: 'M18 22 l10 4 M46 22 l-10 4', wronged: 'M18 24 l10 -3 M46 24 l-10 -3', sad: 'M18 25 l10 -4 M46 25 l-10 -4', disappoint: 'M18 23 h10 M36 23 h10', helpless: 'M18 22 q5 -3 10 0 M36 22 q5 -3 10 0', doubt: 'M18 22 l10 2 M36 20 l10 -2', irritated: 'M18 21 l10 5 M46 21 l-10 5', numb: 'M18 24 h10 M36 24 h10' }[id];
  const mouth = { scared: 'M28 46 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0', angry: 'M24 46 q8 -6 16 0', wronged: 'M24 46 q4 -3 8 0 q4 3 8 0', sad: 'M24 47 q8 -7 16 0', disappoint: 'M24 45 h16', helpless: 'M24 44 q8 4 16 -2', doubt: 'M24 45 q6 2 8 0 q4 -2 8 1', irritated: 'M23 45 l4 -2 l4 2 l4 -2 l4 2 l4 -2', numb: 'M26 45 h12' }[id];
  const extra = id === 'scared' ? '<path d="M50 14 q-4 6 0 8 q4 -2 0 -8z" fill="#7FB2E0"/>' : id === 'sad' ? '<path d="M22 34 q-2 5 0 7" stroke="#5B8BD6" stroke-width="3" fill="none"/>' : id === 'irritated' ? '<path d="M50 12 l4 -4 M54 16 l5 -2" stroke="#C0504A" stroke-width="3"/>' : '';
  return `<svg viewBox="0 0 64 64"><circle cx="32" cy="34" r="24" fill="${c}"/><circle cx="23" cy="31" r="3" fill="#2A1E1A"/><circle cx="41" cy="31" r="3" fill="#2A1E1A"/><path d="${brow}" stroke="#2A1E1A" stroke-width="3" fill="none" stroke-linecap="round"/><path d="${mouth}" stroke="#2A1E1A" stroke-width="3" fill="none" stroke-linecap="round"/>${extra}</svg>`;
}
function clueData(id) { return ST.clues[id] || (ST.board.decoys && ST.board.decoys[id]) || (id === 'k_need' ? ST.board.keyNeed : id === 'k_worry' ? ST.board.keyWorry : null); }
function cardHTML(id, opts = {}) {
  const c = clueData(id), key = id.startsWith('k_');
  if (opts.unknown) return `<div class="card unknown ${opts.small ? 'small' : ''}"><svg viewBox="0 0 64 64"><rect x="12" y="10" width="40" height="44" rx="6" fill="#D3CDBE"/><path d="M26 26 a6 6 0 1 1 8 6 v4" stroke="#9A9384" stroke-width="4" fill="none"/><circle cx="34" cy="44" r="2.5" fill="#9A9384"/></svg><b>？？？</b><i>還沒找到</i></div>`;
  return `<div class="card ${key ? 'key' : ''} ${opts.small ? 'small' : ''}" data-card="${id}"><span class="kind">${c.kind}</span>${(ST.icons && ST.icons[id]) || CLUE_ICON[id]}<b>${c.name}</b>${opts.small ? '' : `<i>${c.text}</i>`}</div>`;
}

// ---------------------------------------------------------------------------------------------
// 音效與背景音（Web Audio 即時合成，不需素材檔）
let noiseBuf = null;
function noiseBuffer() {
  if (noiseBuf || !audio) return noiseBuf;
  const n = audio.ac.sampleRate * 0.5, b = audio.ac.createBuffer(1, n, audio.ac.sampleRate), d = b.getChannelData(0);
  let x = 12345; for (let i = 0; i < n; i++) { x = (x * 1103515245 + 12345) & 0x7fffffff; d[i] = (x / 0x3fffffff) - 1; }
  return (noiseBuf = b);
}
function noise(dur, vol, freq, when = 0, sweepTo = null) {
  if (!audio || muted || !prog.settings.sound) return;
  const ac = audio.ac, t = ac.currentTime + when, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuffer(); f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(audio.sfx || audio.out); s.start(t); s.stop(t + dur + 0.02);
}
function sfxTone(...a) { if (prog.settings.sound) tone(...a); }
/** CC0 音效檔（Kenney，來源見 assets/provenance.yaml）。讀不到（例如 file:// 打開）就用下面的合成音代替 */
const SFX_FILES = ['click', 'bounce', 'unlock', 'wrong', 'card', 'snap', 'chime', 'open', 'close', 'learn', 'lock', 'step0', 'step1', 'page', 'coin'];
const SFX_BUF = {};
function loadSfx() {
  SFX_FILES.forEach(n => fetch(`assets/sfx/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => audio.ac.decodeAudioData(b)).then(buf => { SFX_BUF[n] = buf; }).catch(() => {}));
}
/** 播一個音效檔；沒有這個檔就回傳 false，讓呼叫的人改用合成音 */
function sfxFile(name, vol = 0.5, rate = 1) {
  if (!audio || muted || !prog.settings.sound) return true;
  const buf = SFX_BUF[name]; if (!buf) return false;
  const src = audio.ac.createBufferSource(), g = audio.ac.createGain();
  src.buffer = buf; src.playbackRate.value = rate; g.gain.value = vol;
  src.connect(g).connect(audio.sfx || audio.out); src.start();
  return true;
}
const SFX = {
  click() { sfxFile('click', 0.35) || sfxTone(660, 0.06, 'sine', 0.1); },
  bounce() { sfxFile('bounce', 0.4) || (sfxTone(520, 0.08, 'triangle', 0.16), sfxTone(780, 0.09, 'triangle', 0.12, 0.06)); },
  unlock() { sfxFile('unlock', 0.5) || (noise(0.06, 0.5, 2500), sfxTone(220, 0.14, 'triangle', 0.2, 0.05)); },
  wrong() { sfxFile('wrong', 0.3) || (sfxTone(180, 0.12, 'sine', 0.22), sfxTone(140, 0.16, 'sine', 0.22, 0.13)); },
  card() { sfxFile('card', 0.55) || (noise(0.25, 0.25, 800, 0, 4000), sfxTone(880, 0.12, 'sine', 0.1, 0.15)); },
  snap() { sfxFile('snap', 0.4) || sfxTone(1046, 0.08, 'triangle', 0.16); },
  chime() { sfxFile('chime', 0.45) || [523, 659, 784, 1046].forEach((f, i) => sfxTone(f, 0.6, 'sine', 0.13, i * 0.09)); },
  open() { sfxFile('open', 0.45) || [392, 494, 587, 784].forEach((f, i) => sfxTone(f, 0.8, 'triangle', 0.11, i * 0.06)); },
  close() { sfxFile('close', 0.4) || sfxTone(147, 0.5, 'sine', 0.2, 0.06); },
  learn() { sfxFile('learn', 0.5) || [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => sfxTone(f, 0.7, 'triangle', 0.12, i * 0.1)); },
  lock() { sfxFile('lock', 0.5) || (noise(0.05, 0.6, 1600), noise(0.08, 0.4, 900, 0.12)); },
  step(i) { sfxFile(i % 2 ? 'step1' : 'step0', 0.12, 0.95 + (i % 3) * 0.05) || sfxTone(i % 2 ? 210 : 190, 0.04, 'sine', 0.05); },
  page() { sfxFile('page', 0.4) || noise(0.18, 0.2, 1500, 0, 600); },
  thump(v) { sfxTone(72, 0.18, 'sine', 0.18 * v); }, // 對質的心跳，維持合成
  coin() { sfxFile('coin', 0.45) || sfxTone(1760, 0.22, 'sine', 0.1, 0.07); },
  bubble() { sfxTone(900 + (MUS.beat % 7) * 90, 0.05, 'sine', 0.05); },
  water() { noise(0.12, 0.12, 2400); },
  dryer() { noise(0.1, 0.08, 900); },
};
const MUS = { mode: 'town', level: 0, beat: 0, ready: false, els: {}, cur: null };
/** 每個情緒場景一首 CC0 配樂（來源見 assets/provenance.yaml）。沒列到的場景沿用小城 */
const MUSIC_FILES = { town: 'town',  room: 'room', quiet: 'quiet', board: 'board', confront: 'confront', soft: 'soft', end: 'end' };
// 用 <audio> 邊讀邊播：不必把整首解壓進記憶體，用 file:// 打開也能播。音量在 musicTick 裡逐步淡入淡出。
/** 設定裡的音樂、音效音量（0–100，50 是預設），換算成倍率：50 → 1、100 → 2 */
function volSetting(k) { const v = prog.settings[k]; return (v == null ? 50 : v) / 50; }
function onAudioStart() { audio.sfx = audio.ac.createGain(); audio.sfx.gain.value = volSetting('sfx'); audio.sfx.connect(audio.out); loadSfx(); musicStart(); }
function onMuteChange() { if (audio && audio.sfx) audio.sfx.gain.setTargetAtTime(volSetting('sfx'), audio.ac.currentTime, 0.05); }
/** 配樂目標音量：對質時隨著步數略微變大 */
function musicGain() {
  const g = (muted || !prog.settings.sound) ? 0 : Math.min(1, tune.volume * tune.music_volume * 1.5 * volSetting('music') * (1 + (MUS.mode === 'confront' ? MUS.level * 0.08 : 0)));
  // 在小城打開功能（美容店、小廟、收集冊、信箱……）時淡出；設定視窗例外，才聽得到調音量的效果
  const duck = state && state.mode === 'town' && state.modalOpen > 0 && !document.querySelector('#modal .vol');
  return duck ? g * tune.music_duck : g;
}
function musicStart() { if (MUS.ready) return; MUS.ready = true; setMusic(MUS.mode, MUS.level); }
function musicEl(name) {
  if (!MUS.els[name]) { const a = new Audio(`assets/music/${name}.mp3`); a.loop = true; a.preload = 'auto'; a.volume = 0; MUS.els[name] = a; }
  return MUS.els[name];
}
/** 換場景：新的那首從頭淡入，其他的淡出後暫停（同一首就只改音量） */
function setMusic(mode, level = 0) {
  MUS.mode = mode; MUS.level = level;
  if (!MUS.ready) return;
  const name = MUSIC_FILES[mode] || MUSIC_FILES.town;
  if (MUS.cur === name) return;
  MUS.cur = name;
  const a = musicEl(name); a.currentTime = 0; a.volume = 0;
  const p = a.play(); if (p && p.catch) p.catch(() => {});
}
/** 每一步把每首曲子的音量往目標值推一點（目前這首 → 目標音量，其他 → 0） */
function musicTick(dt) {
  if (!MUS.ready) return;
  const target = musicGain(), rate = dt / Math.max(0.05, tune.music_fade); // 約 music_fade 秒淡完
  for (const name in MUS.els) {
    const a = MUS.els[name], want = name === MUS.cur ? target : 0, step = rate * 0.3; // 0.3 約是最大音量，所以一次淡完大約 music_fade 秒
    const v = a.volume + Math.max(-step, Math.min(step, want - a.volume));
    a.volume = Math.max(0, Math.min(1, v));
    if (name !== MUS.cur && a.volume === 0 && !a.paused) a.pause();
  }
}
function musicStep() { // 推理時加節奏、對質時心跳漸強（依步數，不依真實時間）
  if (!audio) return;
  MUS.beat++;
  if (MUS.mode === 'confront') {
    const every = Math.max(24, 50 - MUS.level * 6);
    if (MUS.beat % every === 0) SFX.thump(0.5 + MUS.level * 0.15);
    if (MUS.beat % every === 9) SFX.thump(0.3 + MUS.level * 0.1);
  }
}

// ---------------------------------------------------------------------------------------------
// 狀態
function makeTown() {
  const B = (id, gx, h, label, story, lit, tank, cl) => ({ id, gx, gy0: -4, w: 3, d: 3, h, label, story, lit, tank, storyRow: 2, colL: cl });
  return {
    buildings: [
      B('story1', 0.5, 190, '劇情 1', true, [1, 0, 0, 0, 1, 0, 0], true, '#2C3A6B'),
      B('story2', 5, 230, '劇情 2', true, [0, 0, 1, 0, 0, 0, 1, 0], false, '#33406F'),
      B('story3', 9.5, 260, '劇情 3', true, [0, 1, 0, 0, 0, 1, 0, 0, 0], true, '#2E3D70'),
      B('story4', 14, 210, '劇情 4', true, [0, 0, 0, 1, 0, 0], false, '#2C3A6B'),
      B('story5', 18.5, 240, '劇情 5', true, [1, 0, 0, 0, 0, 0, 1], true, '#33406F'),
    ],
    props: [
      { kind: 'lamp', gx: 3.2, gy: 4.6 }, { kind: 'lamp', gx: 8.2, gy: 4.6 }, { kind: 'lamp', gx: 13.2, gy: 4.6 }, { kind: 'lamp', gx: 18.2, gy: 4.6 },
      { kind: 'tree', gx: 5.6, gy: 5.3 }, { kind: 'tree', gx: 11.7, gy: 5.4 }, { kind: 'tree', gx: 15.8, gy: 5.3 }, { kind: 'tree', gx: 21, gy: 5.3 }, { kind: 'tree', gx: 0.6, gy: 5.2 }, // 11.7：讓出往卡丁車場的路口
      { kind: 'bench', gx: 6.2, gy: 4.2 }, { kind: 'bench', gx: 16.4, gy: 4.2 },
    ].concat(CITYD.park.props, CITYD.kart.props),
    shops: CITYD.shops.map((s, i) => Object.assign({ shop: true, gy0: -4, w: 3.4, d: 3, h: [160, 150, 170][i % 3], colL: i % 2 ? '#34457A' : '#3A4A80', colR: i % 2 ? '#43558F' : '#4A5C96' }, s)),
    coins: todayCoins(),
    p: { gx: 4, gy: 2.4, dir: 1, moving: false, walk: 0 },
    cat: { gx: 3.2, gy: 2.8, dir: 1, moving: false, walk: 0 },
    target: null, path: [], pendingDoor: null, pendingNpc: null, nearDoor: null, nearNpc: null, gateCd: 0,
    // 卡丁車場（kart.js）：kart 開車中的車、kartParked 下車後停在場上的車、三角錐、火花與煙、胎痕
    kart: null, kartParked: null, kartCones: typeof kartConeSet === 'function' ? kartConeSet() : [], kartFx: [], kartSkid: [], nearBooth: false, pendingBooth: false,
    npcs: CITYD.park.npcs.map(n => Object.assign({ clock: 0, x: n.gx, y: n.gy, moving: false, walk: 0 }, n)),
    litAmt: {}, spread: {}, day: null, stars: {}, stepCount: 0,
  };
}
/** 房間的共用狀態；各劇情自己的欄位由 ROOM_LOGIC[SID].init 補上 */
function makeRoom(solved = false) {
  const R = {
    hero: { x: 380, tx: 380, dir: 1, moving: false, walk: 0 }, cat: { x: 250, dir: 1, moving: false, walk: 0 },
    dadAlpha: solved ? 0 : 1, dadFace: 'neutral', heroFace: 'calm', locked: solved, doorReady: solved, lampOn: true,
    heroLift: 0, found: {}, frags: 0, clues: {}, sealOpen: prog.hidden.includes(ST.seal.id), hasMirror: prog.skills.includes('mirror'),
    hover: null, ping: null, fragHint: false, boardDone: solved, inv: [], pending: null, lockShake: 0,
    moneyGot: Object.fromEntries(ST.money.map(m => [m.id, prog.got.includes(m.id)])), // 藏錢點拿過就不會再出現（重玩也一樣）
  };
  if (solved) ST.clueOrder.forEach(k => R.clues[k] = true);
  if (typeof ROOM_LOGIC !== 'undefined') LG().init(R, solved);
  return R;
}
/** 今天的日期（?day=20261209 可以指定，方便測試） */
function dayKey() {
  const p = params.get('day'); if (p) return p;
  const d = new Date(); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}
/** 以日期為種子的亂數：同一天每次都抽到一樣的位置，隔天才換（和 rng() 同一種 mulberry32） */
function dayRng(key) {
  let s = Number(key) | 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** 今天路上的零錢：從 CITY.coinSpots 抽 coins_per_day 個，撿過的記在 prog.coinDay */
function todayCoins() {
  const key = dayKey();
  if (!prog.coinDay || prog.coinDay.key !== key) { prog.coinDay = { key, got: [] }; saveProg(); }
  const r = dayRng(key), spots = CITYD.coinSpots.map((p, i) => ({ i, p, k: r() })).sort((a, b) => a.k - b.k).slice(0, tune.coins_per_day);
  const out = spots.map(s => ({ id: s.i, gx: s.p[0], gy: s.p[1], got: prog.coinDay.got.includes(s.i) }));
  const L = typeof todayLuck === 'function' && state && state.town ? todayLuck() : null; // 抽過籤：幸運地點多一枚錢（財運星數 × lucky_coin_per_star）
  if (L) { const id = 'L' + L.seed; out.push({ id, gx: L.place.gx, gy: L.place.gy, got: prog.coinDay.got.includes(id), lucky: true, value: L.coin }); } // 每支籤各自一枚，重抽會換新的幸運地點
  return out;
}
function newState() {
  return { t: 0, score: 0, gained: '', mode: 'town', town: makeTown(), room: makeRoom(), conf: null, dialog: null, modalOpen: 0, selItem: null, selSkill: null,
    usedHint: false, hintTier: {}, emotions: [], shake: 0, titleClick: false, replay: false, firstLight: false };
}
function enterPlay() {
  applySettings();
  state.mode = 'town';
  refreshTown();
  catSoft(Object.keys(prog.lit).length ? '喵，歡迎回來。' + townHint() : '喵。那扇在閃的窗，好像在等你。<small>點地面就能走過去，也可以用方向鍵（按住 Shift 走快一點）。</small>');
  setMusic('town');
  buildTools(); buildSkills();
}
function refreshTown() {
  const T = state.town;
  T.buildings.forEach(b => { if (prog.lit[b.id] && T.spread[b.id] == null) { T.litAmt[b.id] = 1; T.spread[b.id] = 1; } });
  for (const id in STORIES) T.stars[id] = [prog.hidden.includes(STORIES[id].seal.id), !!prog.noHintBy[id], new Set(endingsOf(id)).size >= 3];
}

// ---------------------------------------------------------------------------------------------
// 主迴圈（由 index.html 的固定步長呼叫）
function gameUpdate(dt) {
  musicStep();
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 3);
  // G5：只看不操作的視窗（線索卡、照片、說明）也能按 Enter／空白鍵關掉；放在調查之前，免得同一下 Enter 打開又立刻關掉
  if (state.modalOpen && (pressed('Enter') || pressed('Space')) && enterClosable()) { closeTopModal(); hit.delete('Enter'); hit.delete('Space'); } // 用掉這一下，別讓同一下又去調查、又打開
  catSoftCheck();
  if (state.dialog) updateDialog(dt);
  if (state.toastT > 0) { state.toastT -= dt; if (state.toastT <= 0) $('#toast').classList.add('hide'); }
  if (state.catT > 0) { state.catT -= dt; if (state.catT <= 0) $('#catsay').classList.add('hide'); }
  if (state.mode === 'town') updateTown(dt);
  else if (['room', 'intro', 'emotion'].includes(state.mode)) updateRoom(dt);
  if (state.mode === 'room' && !state.modalOpen && !state.dialog) roomKeys();
  if ((state.mode === 'confront' || state.mode === 'final') && !state.modalOpen && (pressed('Space') || pressed('Enter'))) confContinue();
  if (state.modalOpen && pressed('Escape')) closeTopModal();
}
function gameDraw() {
  const t = state.t;
  ctx.save();
  if (state.shake > 0 && !RM()) ctx.translate(Math.sin(t * 90) * state.shake * 8, Math.cos(t * 70) * state.shake * 5);
  if (state.mode === 'town') { townCamera(); drawTown(state.town, t); }
  else if (state.mode === 'confront' || state.mode === 'final') drawConfront(state.conf, state.room, t);
  else drawRoom(state.room, t);
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------
// 小城
function townCamera() {
  if (state.finale) { camX = state.finale.cam[0]; camY = state.finale.cam[1]; return; } // 全破演出：鏡頭照 finPan() 的路線走
  const p = state.town.p, lead = typeof kartCamLead === 'function' ? kartCamLead() : [0, 0]; // 開車時鏡頭往車子前進的方向多看一點
  const sx = (p.gx - p.gy) * ISO.hw + lead[0], sy = (p.gx + p.gy) * ISO.hh + lead[1];
  const minX = typeof kartCamMin === 'function' ? kartCamMin(p, -300) : -300; // 卡丁車場在主街左下方，鏡頭要能再往左
  const tx = Math.min(Math.max(sx - W / 2, minX), CITYD.streetEnd * ISO.hw + 196 - W);
  let ty = Math.min(Math.max(sy - 430, -360), Math.max(-60, sy - 520)); // 商店街往右下延伸，鏡頭跟著往下
  const k = Math.min(1, Math.max(0, (p.gy - 4.2) / 5)); if (k > 0) ty += (sy - tune.park_cam_y - ty) * k; // 走進路口往公園：鏡頭慢慢改成看玩家下方（河、橋）
  camX += (tx - camX) * 0.12; camY += (ty - camY) * 0.12;
  if (!state.camInit) { camX = tx; camY = ty; state.camInit = true; }
}
function doorPoint(b) { return [b.kind === 'temple' ? b.gx + b.w / 2 : b.shop ? b.gx + b.w - 0.6 : b.gx + b.w / 2, -0.55]; }
function townDoors() { return state.town.buildings.concat(state.town.shops); }
/** 走到零錢旁邊就撿起來 */
function pickCoins() {
  const T = state.town, p = T.p;
  for (const c of T.coins) {
    if (c.got || Math.hypot(p.gx - c.gx, p.gy - c.gy) > tune.coin_reach) continue;
    c.got = true; prog.coinDay.got.push(c.id);
    const [x, y] = iso(c.gx, c.gy, 14);
    const v = c.value || tune.coin_value;
    addMoney(v, (c.lucky ? CITYD.temple.luckyCoin : CITYD.coinFound).replace('{n}', v), x, y);
    if (c.lucky) SFX.chime();
  }
}
// ---- 能走的範圍：主街、路口小路、河堤公園、卡丁車場（之後的新區照這個方式加一塊：up 寫往主街方向的上一塊，door 寫兩塊的交界點） ----
/** 河堤公園開放了沒（破了 park_unlock_lit 關以上） */
function parkOpen() { return Object.keys(prog.lit).length >= tune.park_unlock_lit; }
/** 目前能走的區塊（長方形）：主街 → 公園的小路 → 公園；主街 → 卡丁車場的小路 → 卡丁車場 */
/** 按住 Shift 快走：回傳走路速度的倍數（沒按就是 1） */
function walkFast() { return down.has('ShiftLeft') || down.has('ShiftRight') ? tune.walk_fast_mult : 1; }
/** 快走時腳步跟著變快，但不和速度一樣倍數（步伐也變大），看起來才像小跑步 */
function gaitOf(fast) { return 1 + (fast - 1) * 0.6; }
function townAreas() {
  const P = CITYD.park, open = parkOpen(), pm = (P.branch[0] + P.branch[1]) / 2;
  const out = [{ id: 'street', x0: -1.2, x1: CITYD.streetEnd, y0: -0.75, y1: 4.2 },
    { id: 'branch', up: 'street', door: [pm, 4.1], x0: P.branch[0], x1: P.branch[1], y0: 4.0, y1: open ? P.area.y0 + 0.4 : P.gateGy - 0.4 }];
  if (open) out.push(Object.assign({ id: 'park', up: 'branch', door: [pm, P.area.y0 + 0.2] }, P.area));
  if (typeof kartAreas === 'function') kartAreas(out);
  return out;
}
function inArea(a, x, y) { return x >= a.x0 - 1e-6 && x <= a.x1 + 1e-6 && y >= a.y0 - 1e-6 && y <= a.y1 + 1e-6; }
/** 把一個點拉回能走的範圍（離哪一塊最近就貼到哪一塊的邊上） */
function clampWalk(x, y) {
  let best = null, bd = Infinity;
  for (const a of townAreas()) {
    const cx = Math.min(Math.max(x, a.x0), a.x1), cy = Math.min(Math.max(y, a.y0), a.y1), d = Math.hypot(cx - x, cy - y);
    if (d < bd) { bd = d; best = [cx, cy]; }
  }
  return best;
}
function areaIndex(x, y) { const A = townAreas(); for (let i = 0; i < A.length; i++) if (inArea(A[i], x, y)) return i; return 0; }
/** 走到 (x, y)：跨區時先經過路口，不會直直穿過草地（往上走回兩塊共同的區塊，再往下走進目的地那塊） */
function walkTo(x, y) {
  const T = state.town, [tx, ty] = clampWalk(x, y), A = townAreas();
  const chain = a => { const c = []; for (let k = a; k; k = k.up && A.find(b => b.id === k.up)) c.push(k); return c; }; // 這一塊 → 上一塊 → … → 主街
  const from = chain(A[areaIndex(T.p.gx, T.p.gy)]), to = chain(A[areaIndex(tx, ty)]), path = [];
  let i = from.length - 1, j = to.length - 1;
  while (i >= 0 && j >= 0 && from[i] === to[j]) { i--; j--; }
  for (let k = 0; k <= i; k++) path.push(from[k].door);
  for (let k = j; k >= 0; k--) path.push(to[k].door);
  path.push([tx, ty]);
  T.target = path.shift(); T.path = path;
}
/** 路人現在站的位置（慢跑的大哥沿著步道來回跑） */
function npcPos(n) { if (!n.roam) return [n.gx, n.gy]; const k = 0.5 - 0.5 * Math.cos(n.clock * n.roam.speed); return [n.roam.x0 + (n.roam.x1 - n.roam.x0) * k, n.gy]; }
/** 和路人聊天：每次換下一組台詞。下棋的阿公（n.chess）下過棋以後會多出新的話，聊完問要不要下一盤 */
function talkNpc(n) {
  const extra = n.chess && typeof chessTalk === 'function' ? chessTalk() : null;
  let set = extra && extra.fresh;
  if (!set) { const pool = extra ? n.lines.concat(extra.lines) : n.lines, c = prog.npcTalk[n.id] || 0; set = pool[c % pool.length]; prog.npcTalk[n.id] = c + 1; }
  saveProg();
  const [x] = npcPos(n); n.dir = x > state.town.p.gx ? -1 : 1; state.town.p.dir = -n.dir;
  SFX.click(); say(set.map(text => ({ who: n.name, text })), n.chess && typeof openChessInvite === 'function' ? openChessInvite : undefined);
}
/** 走到藏起來的小東西旁邊就撿起來 */
function pickParkItems() {
  const p = state.town.p;
  for (const it of CITYD.park.items) {
    if (prog.parkItems.includes(it.id) || Math.hypot(p.gx - it.gx, p.gy - it.gy) > tune.park_item_reach) continue;
    prog.parkItems.push(it.id); saveProg();
    const [x, y] = iso(it.gx, it.gy, 10);
    SFX.chime(); flyIcon(ICON.book, x, y, '[data-tool="book"]'); setTimeout(() => bumpTool('book', true), RM() ? 0 : 700);
    toast(CITYD.park.itemFound.replace('{name}', it.name));
  }
}
function updateTown(dt) {
  const T = state.town, p = T.p;
  // 亮燈動畫
  for (const b of T.buildings) if (T.spread[b.id] != null && T.spread[b.id] < 1) {
    T.spread[b.id] = Math.min(1, T.spread[b.id] + dt / tune.window_glow_time);
    T.litAmt[b.id] = Math.min(1, T.spread[b.id] * 2);
    if (T.spread[b.id] >= 1) onLightDone();
  }
  // 天色：破了幾關就亮到第幾階段（0 深夜 … 5 早晨），每次往目標慢慢推；剛進小城或減少動態效果時直接到位
  let lit = 0; for (const b of T.buildings) lit += T.litAmt[b.id] || 0;
  const dayGoal = state.finale ? state.finale.day : tune.day_preview >= 0 ? tune.day_preview : lit;
  if (T.day == null || RM() || state.finale) T.day = dayGoal;
  else { const step = dt / (state.finale && dayGoal > T.day ? 9 : tune.day_shift_time); T.day += Math.max(-step, Math.min(step, dayGoal - T.day)); } // 全破演出時天慢慢亮
  // 路人：慢跑的大哥在跑，玩家靠近或聊天時停下來（減少動態效果時站著不動）
  for (const n of T.npcs) if (n.roam) {
    const [x] = npcPos(n), near = Math.hypot(p.gx - x, p.gy - n.gy) < tune.npc_jog_stop;
    n.moving = !RM() && !state.dialog && !near;
    if (n.moving) { const before = x; n.clock += dt; const [after] = npcPos(n); n.dir = after >= before ? 1 : -1; n.walk += dt * 12; }
  }
  if (state.finale) updateFinale(dt);
  if (T.gateCd > 0) T.gateCd -= dt;
  // 第一次開放：等窗光擴散完、沒有對話時，貓咪提醒一次
  if (parkOpen() && !prog.parkSeen && !state.modalOpen && !state.dialog && !state.busy && T.buildings.every(b => T.spread[b.id] == null || T.spread[b.id] >= 1)) {
    prog.parkSeen = true; saveProg(); catSay(CITYD.park.opened, 7);
  }
  if (T.kart && typeof updateKart === 'function') { updateKart(dt); return; } // 開卡丁車：kart.js 接手（視窗、對話打開時它自己會停）
  if (state.modalOpen || state.dialog || state.busy) { p.moving = false; T.cat.moving = false; return; }
  // 方向鍵：照螢幕方向走
  let sx = 0, sy = 0;
  if (down.has('ArrowRight') || down.has('KeyD')) sx += 1; if (down.has('ArrowLeft') || down.has('KeyA')) sx -= 1;
  if (down.has('ArrowDown') || down.has('KeyS')) sy += 1; if (down.has('ArrowUp') || down.has('KeyW')) sy -= 1;
  let vx = 0, vy = 0;
  if (sx || sy) { T.target = null; T.path = []; T.pendingDoor = null; T.pendingNpc = null; T.pendingBooth = false; vx = (sx / ISO.hw + sy / ISO.hh * 0.5) / 2 * ISO.hw; vy = (sy / ISO.hh * 0.5 - sx / ISO.hw) / 2 * ISO.hw; }
  else if (T.target) { vx = T.target[0] - p.gx; vy = T.target[1] - p.gy; }
  const len = Math.hypot(vx, vy), fast = walkFast(), gait = gaitOf(fast);
  if (len > 0.05) {
    const sp = tune.town_walk_speed * fast * dt, k = Math.min(sp, T.target && !(sx || sy) ? len : sp) / len;
    p.gx += vx * k; p.gy += vy * k; p.moving = true; p.walk += dt * 11 * gait;
    const screenDx = (vx - vy); if (Math.abs(screenDx) > 0.01) p.dir = screenDx > 0 ? 1 : -1;
    const before = T.stepCount; T.stepCount += gait; if (Math.floor(T.stepCount / 16) !== Math.floor(before / 16)) SFX.step(Math.floor(T.stepCount / 16));
  } else {
    p.moving = false;
    if (T.target) {
      if (T.path.length) T.target = T.path.shift();
      else {
        T.target = null;
        if (T.pendingDoor) { const b = T.pendingDoor; T.pendingDoor = null; tryDoor(b); }
        if (T.pendingNpc) { const n = T.pendingNpc; T.pendingNpc = null; talkNpc(n); }
        if (T.pendingBooth) { T.pendingBooth = false; openKartBooth(); }
      }
    }
  }
  [p.gx, p.gy] = clampWalk(p.gx, p.gy);
  pickCoins(); pickParkItems();
  // 撞到施工圍欄或封住的橋：告示牌說明（同一處不會一直跳）
  const P = CITYD.park, A = townAreas(), br = A.find(a => a.id === 'branch'), pk = A.find(a => a.id === 'park');
  if (inArea(br, p.gx, p.gy) && p.gy >= br.y1 - 0.05 && !parkOpen()) { if (T.gateCd <= 0) { toast(P.gateLocked, 3.4); SFX.wrong(); } T.gateCd = 3; }
  else if (pk && p.gy >= pk.y1 - 0.05 && p.gx > P.bridge.gx - 0.3 && p.gx < P.bridge.gx + P.bridge.w + 0.3) { if (T.gateCd <= 0) { toast(P.bridgeClosed, 3.4); SFX.wrong(); } T.gateCd = 3; }
  else if (typeof kartGate === 'function') kartGate(p);
  // 貓跟在後面
  const c = T.cat, dx = p.gx - c.gx, dy = p.gy - c.gy, d = Math.hypot(dx, dy);
  if (d > tune.cat_follow_gap) { const sp = tune.town_walk_speed * 0.95 * fast * dt; c.gx += dx / d * Math.min(sp, d - tune.cat_follow_gap); c.gy += dy / d * Math.min(sp, d - tune.cat_follow_gap); c.moving = true; c.walk += dt * 12 * gait; c.dir = (dx - dy) > 0 ? 1 : -1; }
  else c.moving = false;
  // 靠近門
  T.nearDoor = null;
  for (const b of townDoors()) { const [dgx, dgy] = doorPoint(b); if (Math.hypot(p.gx - dgx, p.gy - dgy) < tune.door_reach) T.nearDoor = b; }
  T.nearNpc = null;
  if (!T.nearDoor) for (const n of T.npcs) { const [x, y] = npcPos(n); if (Math.hypot(p.gx - x, p.gy - y) < tune.npc_reach) T.nearNpc = n; }
  T.nearBooth = !T.nearDoor && !T.nearNpc && typeof kartNearBooth === 'function' && kartNearBooth(p); // 卡丁車出租亭
  if (T.nearDoor && (pressed('Enter') || pressed('Space'))) tryDoor(T.nearDoor);
  else if (T.nearNpc && (pressed('Enter') || pressed('Space'))) talkNpc(T.nearNpc);
  else if (T.nearBooth && (pressed('Enter') || pressed('Space'))) openKartBooth();
}
function townClick(x, y) {
  const T = state.town;
  T.pendingBooth = false;
  if (T.kart) return; // 開車時按住畫面＝朝那邊開（kart.js 自己接手指）
  if (typeof kartClick === 'function' && kartClick(x, y)) return; // 點到出租亭或停著的車
  // 點到門附近：走過去再進門
  for (const b of townDoors()) {
    const [dgx, dgy] = doorPoint(b), [dx, dy] = iso(dgx, dgy + 0.5);
    if (Math.abs(x - dx) < 40 && y > dy - 110 && y < dy + 20) {
      walkTo(dgx, dgy); T.pendingDoor = b; T.pendingNpc = null; SFX.click();
      if (Math.hypot(T.p.gx - dgx, T.p.gy - dgy) < 0.2) { T.target = null; T.path = []; T.pendingDoor = null; tryDoor(b); }
      return;
    }
  }
  // 點到路人：走到旁邊再聊
  for (const n of T.npcs) {
    if (!parkOpen()) break;
    const [ngx, ngy] = npcPos(n), [nx, ny] = iso(ngx, ngy);
    if (Math.abs(x - nx) < 24 && y > ny - 72 && y < ny + 8) {
      SFX.click(); T.pendingDoor = null;
      if (Math.hypot(T.p.gx - ngx, T.p.gy - ngy) < tune.npc_reach) { T.target = null; T.path = []; T.pendingNpc = null; talkNpc(n); return; }
      walkTo(ngx - 0.7 * n.dir, ngy + 0.3); T.pendingNpc = n; return;
    }
  }
  const [gx, gy] = screenToGrid(x, y);
  walkTo(gx, gy); T.pendingDoor = null; T.pendingNpc = null;
}
function tryDoor(b) {
  if (b.kind === 'temple') { SFX.open(); openTemple(); return; }
  if (b.shop) { if (b.open) { SFX.open(); (b.id === 'arcade' ? openArcade : openSalon)(); } else { toast(CITYD.closedLine.replace('{name}', b.name)); SFX.wrong(); } return; }
  if (!b.story) { toast(`${b.label}的窗之後開放。`); SFX.wrong(); return; }
  SFX.open(); enterStory(b.id);
}

// ---------------------------------------------------------------------------------------------
// 進入劇情
/**
 * 換場景。iris = { from: [x, y], to: () => [x, y] } 時用光圈：在 from 收合，換好場景後從 to 打開；
 * 減少動態效果時（或沒給 iris）用原本的淡入淡出。
 */
function fadeThen(fn, dur = 0.5, iris = null) {
  state.busy = true;
  const f = $('#fade');
  if (!iris || RM()) { gs.to(f, { opacity: 1, duration: D(dur), onComplete: () => { fn(); gs.to(f, { opacity: 0, duration: D(dur), onComplete: () => { state.busy = false; } }); } }); return; }
  const maxR = Math.hypot(W, H), o = { r: maxR }; let at = iris.from;
  const paint = () => { const m = `radial-gradient(circle at ${at[0]}px ${at[1]}px, transparent ${o.r}px, #000 ${o.r + 26}px)`; f.style.webkitMaskImage = m; f.style.maskImage = m; };
  paint(); f.style.opacity = 1;
  gs.to(o, { r: -30, duration: tune.iris_time, ease: 'power2.in', onUpdate: paint, onComplete: () => {
    fn();
    gs.to(o, { r: maxR, duration: tune.iris_time, delay: 0.15, ease: 'power2.out', onStart: () => { if (iris.to) at = iris.to(); paint(); }, onUpdate: paint,
      onComplete: () => { f.style.opacity = 0; f.style.webkitMaskImage = ''; f.style.maskImage = ''; state.busy = false; } });
  } });
}
/** 光圈的中心：房間裡是阿澄的上半身，小城是小人的位置 */
function irisRoom() { const R = state.room; return R && R.hero && state.mode !== 'confront' && state.mode !== 'final' ? [R.hero.x, ROOM.floorY - 95] : [W / 2, H / 2]; }
function irisTown() { const T = state.town; if (!T) return [W / 2, H / 2]; const [x, y] = iso(T.p.gx, T.p.gy); return [x, y - 30]; }
function enterStory(id = SID) {
  fadeThen(() => {
    hideCat(); setStory(id); clearSel(); clearSkill();
    if (prog.doneBy[SID]) {
      state.replay = true; state.room = makeRoom(true); state.mode = 'room'; state.usedHint = true;
      setMusic('room'); buildInv();
      setTimeout(() => catSay(state.room.hasMirror && !state.room.sealOpen ? `學會了「傾聽之鏡」，房間裡好像有什麼不一樣了。<small>${ST.seal.glowHint}點技能欄的鏡子，再點它。</small>` : '房間還是老樣子。點門可以再談一次，看看不一樣的結局。', 8), 600);
    } else {
      state.replay = false; state.room = makeRoom(false); state.mode = 'intro'; state.usedHint = false; state.hintTier = {};
      setMusic('quiet');
      setTimeout(() => say(ST.intro, afterIntro), 500);
    }
  }, 0.5, { from: irisTown(), to: irisRoom });
}
function afterIntro() { // 等開場的線索卡飛完，才打開情緒卡，避免互相擋住
  state.mode = 'emotion';
  const go = () => { if ($('#fx').children.length || state.modalOpen) setTimeout(go, 150); else openEmotion(); };
  setTimeout(go, 300);
}
function lineHooks(L) {
  const R = state.room;
  if (L.face) R.dadFace = L.face;
  if (L.who === '阿澄') R.heroFace = 'calm';
  if (L.conflict) { state.shake = 0.6; SFX.close(); R.heroFace = 'down'; }
  if (L.clue) setTimeout(() => giveClue(L.clue, 930, 450), 400);
  if (L.dark) R.dark = true; // 劇情 1：爸爸順手關了燈
  if (L.lock) {
    gs.to(R, { dadAlpha: 0, duration: D(1.2) });
    setTimeout(() => { R.locked = true; SFX.lock(); state.shake = 0.4; R.lockShake = 10; gs.to(R, { lockShake: 0, duration: D(0.6), ease: 'elastic.out(1,0.3)' }); }, 1300);
  }
}

// ---------------------------------------------------------------------------------------------
// 對話框（打字機效果依步數前進）
function say(lines, done) { state.dialog = { lines, i: 0, shown: 0, done }; startLine(); }
function startLine() { const d = state.dialog, L = d.lines[d.i]; d.shown = 0; lineHooks(L); renderDialog(true); }
function updateDialog(dt) {
  const d = state.dialog, L = d.lines[d.i];
  if (d.shown < L.text.length) { d.shown = Math.min(L.text.length, d.shown + tune.text_speed * dt); }
  if (!state.modalOpen && (pressed('Enter') || pressed('Space'))) advanceDialog();
}
function advanceDialog() {
  const d = state.dialog; if (!d) return;
  const L = d.lines[d.i];
  if (d.shown < L.text.length) { d.shown = L.text.length; return; }
  SFX.click();
  d.i++;
  if (d.i >= d.lines.length) { state.dialog = null; $('#dialog').classList.add('hide'); d.done && d.done(); return; }
  startLine();
}
let lastDialogKey = '';
function renderDialog(force) {
  const d = state.dialog; if (!d) return;
  const L = d.lines[d.i], shown = Math.floor(d.shown), key = d.i + ':' + shown;
  if (!force && key === lastDialogKey) return; lastDialogKey = key;
  const box = $('#dialog'); box.classList.remove('hide');
  $('#dname').textContent = L.who || '　';
  $('#dname').style.visibility = L.who ? 'visible' : 'hidden';
  const tx = $('#dtext'); tx.textContent = L.text.slice(0, shown); tx.classList.toggle('conflict', !!L.conflict);
  $('#dnext').style.visibility = shown >= L.text.length ? 'visible' : 'hidden';
}
$('#dialog').addEventListener('pointerdown', e => { e.stopPropagation(); advanceDialog(); });

// ---------------------------------------------------------------------------------------------
// 情緒卡（沒有正確答案，只影響內心獨白）
function openEmotion() {
  const picks = [];
  const html = `<h2>阿澄現在的感受是……</h2><p class="sub">選 1～2 張。沒有正確答案，兩種感覺擠在一起也很正常。</p>
    <div style="display:grid;grid-template-columns:repeat(4,118px);justify-content:center;margin:16px auto;gap:14px;width:600px">${ST.emotions.map(e => `<button class="emo" data-e="${e.id}">${emoFace(e.id)}<span>${e.name}</span></button>`).join('')}</div>
    <div class="err" id="emoErr"></div><div class="row" style="justify-content:center"><button class="btn warm" id="emoOk">就是這樣</button></div>`;
  const m = openModal(html, { noClose: true });
  m.querySelectorAll('.emo').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.e, i = picks.indexOf(id);
    if (i >= 0) { picks.splice(i, 1); b.classList.remove('sel'); }
    else { if (picks.length >= 2) { const old = picks.shift(); m.querySelector(`[data-e="${old}"]`).classList.remove('sel'); } picks.push(id); b.classList.add('sel'); SFX.bounce(); }
    m.querySelector('#emoErr').textContent = '';
  }));
  m.querySelector('#emoOk').addEventListener('click', () => {
    if (!picks.length) { m.querySelector('#emoErr').textContent = '先選一張卡吧，選哪一張都可以。'; return; }
    state.emotions = picks.slice(); closeModal(m);
    const lines = picks.map(id => { const e = ST.emotions.find(x => x.id === id); return { who: '阿澄（心裡）', text: `（${e.name}）${e.line}` }; });
    if (picks.length === 2) lines.push({ who: '阿澄（心裡）', text: ST.mixedLine });
    lines.push({ who: '', text: '先看看這個房間吧。也許藏著那句話沒說完的部分。' });
    say(lines, startRoom);
  });
}
function startRoom() {
  state.mode = 'room'; setMusic('room'); buildInv();
  const R = state.room; R.heroFace = 'calm';
  catSay(ST.roomStart.say, 7);
  pingAt(...ST.roomStart.ping);
}

// ---------------------------------------------------------------------------------------------
// 房間
function updateRoom(dt) {
  const R = state.room, h = R.hero;
  if (R.ping) { R.ping.k += dt * 1.6; if (R.ping.k >= 1) R.ping = null; }
  const c = R.cat, rm = RM(), ease = Math.min(1, dt * tune.walk_accel), fast = walkFast(), max = tune.room_walk_speed * fast, gait = gaitOf(fast);
  h.px = h.x; c.px = c.x; // 畫面補插用的上一步位置
  // 阿澄：起步加速、快到時減速（減少動態效果時直接用目標速度）
  const dx = h.tx - h.x;
  if (Math.abs(dx) > 2 || Math.abs(h.v || 0) > 40) {
    const want = Math.sign(dx) * Math.min(max, Math.sqrt(2 * tune.walk_decel * Math.abs(dx)));
    h.v = rm ? want : (h.v || 0) + (want - (h.v || 0)) * ease;
    let nx = h.x + h.v * dt; if ((h.tx - nx) * dx < 0) { nx = h.tx; h.v = 0; } // 不衝過頭
    h.x = nx; if (Math.abs(h.v) > 1) h.dir = Math.sign(h.v); h.moving = true;
    const wk = dt * 12 * gait * Math.min(1, 0.3 + Math.abs(h.v) / max); h.walk += wk;
    if (Math.floor(h.walk / Math.PI) !== Math.floor((h.walk - wk) / Math.PI)) SFX.step(Math.floor(h.walk));
    if (Math.abs(h.tx - h.x) <= 2 && Math.abs(h.v) < 40) { h.x = h.tx; h.v = 0; }
  } else if (h.moving) { h.moving = false; h.v = 0; h.settle = 1; if (R.pending) { const p = R.pending; R.pending = null; reachThen(p.id, p.item); } }
  updateHeroAct(dt);
  // 阿澄站著不動一陣子，貓會走過去蹭他（減少動態效果時不做）
  h.idle = h.moving ? 0 : (h.idle || 0) + dt; if (h.moving) R.catRubbed = false;
  const rub = !rm && !R.catRubbed && h.idle > tune.cat_rub_after;
  // 貓：跟在阿澄後面，速度也是慢慢追上
  const goal = h.x - (rub ? 30 : 90) * h.dir, cd = goal - c.x, th = rub ? 6 : 30;
  const cw = Math.abs(cd) > th ? Math.sign(cd) * Math.min(max * (rub ? 0.4 : 0.9), Math.sqrt(2 * tune.walk_decel * Math.max(0, Math.abs(cd) - th * 0.6))) : 0;
  c.v = rm ? cw : (c.v || 0) + (cw - (c.v || 0)) * ease; c.x += c.v * dt;
  if (Math.abs(c.v) > 20) { c.moving = true; c.walk += dt * 12 * gait * Math.min(1, 0.3 + Math.abs(c.v) / max); c.dir = Math.sign(c.v); c.act = null; c.idle = 0; }
  else {
    if (c.moving) c.settle = 1; c.moving = false; c.dir = h.x > c.x ? 1 : -1; c.idle = (c.idle || 0) + dt;
    // 貓的小動作：蹭腳，或坐著時偶爾理毛、打哈欠、尾巴拍地
    if (rub && Math.abs(cd) <= 12 && c.act !== 'rub') { c.act = 'rub'; c.actT = 0; }
    else if (!c.act && !rm && c.idle - (c.lastAct || 0) > tune.cat_idle_every) { c.nAct = (c.nAct || 0) + 1; c.act = ['groom', 'yawn', 'thump'][Math.floor(raHash(c.nAct * 3.1) * 3)]; c.actT = 0; }
    if (c.act) { c.actT += dt; if (c.actT >= catActDur(c.act)) { if (c.act === 'rub') R.catRubbed = true; c.act = null; c.lastAct = c.idle; } }
  }
  if (rm) c.act = null;
  // 轉身：頭先轉（很快追上），身體晚 turn_delay 秒才換方向；頭髮衣角用彈簧往後拖、停下時彈回一點
  for (const o of [h, c]) {
    if (o.body == null) o.body = o.dir;
    if (o.dir !== o.body) { o.turnT = (o.turnT || 0) + dt; if (rm || o.turnT >= tune.turn_delay) { o.body = o.dir; o.turnT = 0; } } else o.turnT = 0;
    o.head = o.head == null ? o.dir : o.head + (o.dir - o.head) * Math.min(1, dt * 30);
    const tgt = -(o.v || 0) / max * tune.hair_lag;
    o.lagV = (o.lagV || 0) + ((tgt - (o.lag || 0)) * 180 - (o.lagV || 0) * 14) * dt; o.lag = rm ? 0 : (o.lag || 0) + o.lagV * dt;
    o.settle = Math.max(0, (o.settle || 0) - dt * 6);
  }
  if (R.hover) R.hoverShown = R.hover;
  R.hoverA = (R.hoverA || 0) + ((R.hover ? 1 : 0) - (R.hoverA || 0)) * Math.min(1, dt * 14);
}
function roomKeys() {
  const h = state.room.hero;
  // 目標放在前面一點；快走時放遠一點，不然減速曲線會讓速度一直到不了上限
  const fast = walkFast(), v = tune.room_walk_speed * fast, ahead = fast > 1 ? Math.max(60, v * v / (2 * tune.walk_decel) + 10) : 60;
  if (down.has('ArrowRight') || down.has('KeyD')) { h.tx = Math.min(1180, h.x + ahead); state.room.pending = null; }
  if (down.has('ArrowLeft') || down.has('KeyA')) { h.tx = Math.max(120, h.x - ahead); state.room.pending = null; }
  if ((pressed('Enter') || pressed('Space')) && catShowing() && CAT_Q.length) { catNext(); return; } // 貓還有話：先跳下一句
  if (pressed('Enter') || pressed('Space')) { // 調查最近的物件
    if (catShowing()) hideCat();
    let best = null, bd = 1e9;
    for (const s of HOTSPOTS) { if (!hotVisible(s)) continue; const d = Math.abs(s.walk - h.x); if (d < bd) { bd = d; best = s; } }
    if (best && bd < 140) goTo(best.id);
  }
}
function hotVisible(s) {
  const R = state.room, own = LG().visible && LG().visible(s, R);
  if (own != null) return own;
  if (s.frag) return !R.found[s.id.slice(5)];
  if (s.id === ST.misleadId) return !R.clues[ST.misleadId];
  if (s.money) { const m = ST.money.find(x => x.hot === s.id); return !!m && !R.moneyGot[m.id]; }
  if (s.when) return !!R[s.when]; // 某個狀態成立後才出現的物件
  return true;
}
function syncChairHot() { const s = HOTSPOTS.find(o => o.id === 'dadchair'); if (!s) return; const cx = chairX(state.room); s.x = cx - 35; s.walk = cx - 60; }
function hotAt(x, y) {
  syncChairHot();
  for (let i = HOTSPOTS.length - 1; i >= 0; i--) { const s = HOTSPOTS[i]; if (!hotVisible(s)) continue; const pad = s.frag ? 10 : 0; if (x >= s.x - pad && x <= s.x + s.w + pad && y >= s.y - pad && y <= s.y + s.h + pad) return s; }
  return null;
}
function goTo(id, item) {
  syncChairHot();
  const s = HOTSPOTS.find(o => o.id === id), R = state.room;
  R.hero.tx = s.walk; R.pending = { id, item };
  if (Math.abs(R.hero.x - s.walk) <= 2) { R.pending = null; reachThen(id, item); }
}
function roomClick(x, y) {
  const R = state.room, s = hotAt(x, y);
  if (s) { SFX.click(); goTo(s.id, state.selItem); return; }
  if (y > 520 && y < 680) { R.hero.tx = Math.min(Math.max(x, 120), 1180); R.pending = null; }
}
function pingAt(x, y) { state.room.ping = { x, y, k: 0 }; }
/**
 * 走到物件前先做一個動作，做完才調查（打開視窗）：高的抬頭指、中間的伸手、低的蹲下。
 * 減少動態效果或 act_time = 0 時直接調查。
 */
function reachThen(id, item) {
  const R = state.room, h = HOTSPOTS.find(o => o.id === id);
  if (!h || RM() || tune.act_time <= 0) { interact(id, item); return; }
  const cy = h.y + h.h / 2, cx = h.x + h.w / 2;
  if (Math.abs(cx - R.hero.x) > 10) R.hero.dir = Math.sign(cx - R.hero.x);
  R.heroAct = { kind: cy < 300 ? 'up' : cy > 470 ? 'crouch' : 'reach', t: 0, id, item, fired: false };
}
/** 動作進度；到點時調查，之後手收回來。玩家在動作中點別的地方就取消 */
function updateHeroAct(dt) {
  const R = state.room, A = R.heroAct, h = R.hero; if (!A) return;
  if (!A.fired && Math.abs(h.tx - h.x) > 2) { R.heroAct = null; return; }
  A.t += dt;
  if (!A.fired && A.t >= tune.act_time) { A.fired = true; interact(A.id, A.item); }
  if (A.t >= tune.act_time + 0.25) R.heroAct = null;
}
/** 這一格動作的幅度 0..1（伸出去時先快後慢，調查後 0.25 秒收回） */
function heroActAmt(A) {
  if (!A) return 0; const T = tune.act_time;
  return A.t < T ? 1 - Math.pow(1 - Math.min(1, A.t / (T * 0.75)), 3) : Math.max(0, 1 - (A.t - T) / 0.25);
}
/** 調查房間物件：共用的部分（門、封印點、藏錢、碎片）在這裡，其他交給各劇情的 ROOM_LOGIC */
function interact(id, item) {
  const R = state.room, L = ST.look, G = LG();
  const h = HOTSPOTS.find(o => o.id === id); pingAt(h.x + h.w / 2, h.y + h.h / 2); SFX.bounce();
  if (state.selSkill && id !== ST.seal.hot) { catSay('鏡子照了照……這裡好像沒有藏著什麼。', 3); clearSkill(); return; }
  if (item) { combine(item, id); return; }
  if (id.startsWith('frag_')) { findFrag(id.slice(5), h); return; }
  if (h.money) { findMoney(ST.money.find(m => m.hot === id), h); return; }
  const m = ST.money.find(x => x.where === id); // 第一次點這個物件時順便找到錢
  if (m && !R.moneyGot[m.id]) { findMoney(m, h); return; }
  if (id === 'door') {
    if (R.boardDone) askConfirm('再談一次？', `回到${ST.place}，和${ST.family}再談一次。`, '再談一次', startConfront);
    else if (R.doorReady) { catSay(L.doorReady, 3); setTimeout(openBoard, 400); }
    else { catSay(L.door + `<small>線索 ${mainClueCount()}/${ST.mainClues.length}</small>`, 3); SFX.wrong(); }
    return;
  }
  if (id === ST.misleadId) { const had = R.clues[ST.misleadId]; giveClue(ST.misleadId, h.x + h.w / 2, h.y + h.h / 2); if (!had && G.onMislead) G.onMislead(R); return; }
  if (id === ST.seal.hot) {
    if (R.sealOpen) showMemory();
    else if (state.selSkill === 'mirror') { clearSkill(); openSeal(); }
    else if (R.hasMirror) catSay('也許可以用技能欄的「傾聽之鏡」照照看。', 4);
    else catSay(L.sealed, 4);
    return;
  }
  if (G.interact(id, h, R, L) === false && L[id]) catSay(L[id], 3);
}
function combine(item, id) {
  clearSel();
  if (LG().combine(item, id, state.room) === false) catSay('好像對不上。換個地方試試？', 2);
}
/** 找到散落的東西（碎片、紗布……）。各劇情可以用 onFrag 自己決定找到後的事 */
function findFrag(key, h) {
  const R = state.room; if (R.found[key]) return;
  R.found[key] = true; R.frags++; SFX.snap();
  const need = ST.frag.count;
  if (LG().onFrag) { LG().onFrag(key, h, R); if (R.frags >= need) R.fragHint = false; return; }
  addItem('frags', h);
  catSay(`找到${ST.frag.name}（${R.frags}/${need}）。` + (R.frags >= need ? `<small>${ST.frag.allFound}</small>` : ''), 3);
  if (R.frags >= need) R.fragHint = false;
}
/** 站上椅子拿下高處的合照 */
function takePhoto() {
  const R = state.room; state.busy = true;
  gs.to(R, { heroLift: 62, duration: D(0.35), ease: 'power2.out', onComplete: () => {
    R.hasPhoto = true; SFX.snap(); addItem('photo', HOTSPOTS.find(o => o.id === 'frame'));
    catSay(ST.look.frameChair + '<small>點背包裡的合照，仔細看看。</small>', 5);
    gs.to(R, { heroLift: 0, duration: D(0.35), delay: D(0.3), ease: 'power2.in', onComplete: () => { state.busy = false; } });
  } });
}
/** 家裡的月曆：好幾個標記，只有一個和合照對得上 */
function openCalendar() {
  const C = ST.puzzles.calendar, R = state.room; R.calendarSeen = true;
  const cells = [];
  ['日', '一', '二', '三', '四', '五', '六'].forEach(d => cells.push(`<div style="font-weight:bold;color:#8A5A1E;text-align:center">${d}</div>`));
  for (let i = 0; i < C.firstWeekday; i++) cells.push('<div></div>');
  for (let d = 1; d <= C.days; d++) {
    const mk = C.marks.find(m => m.day === d);
    cells.push(`<div style="height:62px;border:1px solid #E2D3B5;border-radius:6px;padding:3px 5px;position:relative;background:#fff"><span style="font-size:15px">${d}</span>${mk ? `<div style="position:absolute;inset:0;border:2.5px solid ${mk.color};border-radius:50%;margin:4px 8px;opacity:.75"></div><div style="font-size:${mk.small ? 13 : 15}px;color:${mk.color};font-weight:bold;text-align:center;font-family:'Kaiti TC','BiauKai',serif">${mk.text}</div>` : ''}</div>`);
  }
  openModal(`<h2>2026 年 10 月</h2><p class="sub">${ST.look.calendar}</p><div style="display:grid;grid-template-columns:repeat(7,78px);gap:5px;margin-top:8px">${cells.join('')}</div>`, { style: 'width:620px' });
  if (R.photoSeen && !R.cabinetOpen) setTimeout(() => catSay('好多縮寫……哪一個跟合照有關？', 3), 500);
}
/** 找到房間裡藏的錢（和解謎分開，只拿得到一次） */
function findMoney(m, h) {
  const R = state.room; if (!m || R.moneyGot[m.id]) return;
  R.moneyGot[m.id] = true; prog.got.push(m.id);
  catSay(m.text + `<small>＋${m.amount} 元</small>`, 4);
  addMoney(m.amount, null, h.x + h.w / 2, h.y + h.h / 2);
}
function mainClueCount() { const c = state.room.clues; return ST.mainClues.filter(k => c[k]).length; }

// ---------------------------------------------------------------------------------------------
// 背包
function itemName(id) { return ST.items[id]; }
function addItem(id, from) {
  const R = state.room;
  if (!R.inv.find(i => i.id === id)) R.inv.push({ id });
  buildInv();
  if (from) flyIcon(ICON[id], from.x + from.w / 2, from.y + from.h / 2, '#inv');
}
function removeItem(id) { const R = state.room; R.inv = R.inv.filter(i => i.id !== id); buildInv(); }
function clearSel() { state.selItem = null; document.querySelectorAll('.item.sel').forEach(e => e.classList.remove('sel')); }
function buildInv() {
  const inv = $('#inv'), R = state.room;
  inv.innerHTML = `<span class="lab">背包</span>` + (R.inv.length ? R.inv.map(i => `<div class="item" data-item="${i.id}">${ICON[i.id]}<span>${itemName(i.id)}</span>${i.id === 'frags' && !LG().onFrag ? `<span class="cnt">${R.frags}/${ST.frag.count}</span>` : ''}</div>`).join('') : '<span class="lab" style="opacity:.6">（空的）</span>');
  inv.querySelectorAll('.item').forEach(el => makeDraggable(el, {
    onClick() {
      const id = el.dataset.item;
      if (LG().itemClick && LG().itemClick(id) !== false) return;
      if (state.selItem === id) { clearSel(); return; }
      clearSel(); state.selItem = id; el.classList.add('sel'); SFX.click();
      catSay(`拿著${itemName(id)}。點房間裡的東西試試看。`, 3);
    },
    onDrop(x, y) { const s = hotAt(x, y); if (s) goTo(s.id, el.dataset.item); },
  }));
}

// ---------------------------------------------------------------------------------------------
// 拖曳（滑鼠與觸控都可以）
function makeDraggable(el, { onClick, onDrop, ghost = true }) {
  el.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    const [sx, sy] = toLogical(e.clientX, e.clientY); let g = null, moved = false;
    const move = ev => {
      const [x, y] = toLogical(ev.clientX, ev.clientY);
      if (!moved && Math.hypot(x - sx, y - sy) > 8) {
        moved = true;
        if (ghost) { g = el.cloneNode(true); g.classList.add('ghost-drag'); $('#fx').append(g); }
      }
      if (g) { g.style.left = (x - el.offsetWidth / 2) + 'px'; g.style.top = (y - el.offsetHeight / 2) + 'px'; }
      if (moved) document.querySelectorAll('[data-drop]').forEach(d => d.classList.toggle('drop', overEl(d, ev)));
    };
    const up = ev => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up);
      if (g) g.remove();
      document.querySelectorAll('[data-drop]').forEach(d => d.classList.remove('drop'));
      const [x, y] = toLogical(ev.clientX, ev.clientY);
      if (!moved) { onClick && onClick(); return; }
      onDrop && onDrop(x, y, ev);
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  });
}
function overEl(el, ev) { const r = el.getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom; }

// ---------------------------------------------------------------------------------------------
// 視窗
function openModal(html, opts = {}) {
  const back = document.createElement('div'); back.className = 'modal-back';
  back.innerHTML = `<div class="modal ${opts.cls || ''}" style="${opts.style || ''}">${opts.noClose ? '' : '<button class="x" aria-label="關閉" title="關閉（Esc）">×</button>'}${html}</div>`;
  back._close = opts.onClose; back._noClose = !!opts.noClose;
  $('#modal').append(back); state.modalOpen++;
  const m = back.firstElementChild;
  if (!opts.noClose) back.querySelector('.x').addEventListener('click', () => { SFX.click(); closeModal(back); });
  gs.fromTo(m, { scale: RM() ? 1 : 0.96, y: RM() ? 0 : 10, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: D(0.28), ease: 'power3.out' }); // 克制：小幅放大、不回彈
  back.addEventListener('pointerdown', e => e.stopPropagation());
  return back;
}
function closeModal(back) {
  if (!back || !back.parentNode) return;
  state.modalOpen = Math.max(0, state.modalOpen - 1);
  const cb = back._close; back.remove(); cb && cb();
}
/** 最上層視窗只有 ✕、沒有其他按鈕或輸入框、也沒有要拖的東西時，Enter 才能關（設定、確認視窗、謎題不會被誤關） */
function enterClosable() {
  const all = $('#modal').children, top = all[all.length - 1];
  if (!top || top._noClose) return false;
  const a = document.activeElement; if (a && a.matches && a.matches('input, textarea, select')) return false;
  return !top.querySelector('button:not(.x), input, textarea, select, canvas, .piece, .slot, [data-drag]');
}
function closeTopModal() { const all = $('#modal').children; const top = all[all.length - 1]; if (top && !top._noClose) closeModal(top); }
function askConfirm(title, body, yes, fn) {
  const m = openModal(`<h2>${title}</h2><p>${body}</p><div class="row"><button class="btn warm" id="cy">${yes}</button><button class="btn ghost" id="cn">先不要</button></div>`);
  m.querySelector('#cy').onclick = () => { closeModal(m); fn(); };
  m.querySelector('#cn').onclick = () => closeModal(m);
}
/** 等所有視窗關掉才執行（提示、飛卡不壓在視窗上） */
function whenFree(fn) { if (state.modalOpen) setTimeout(() => whenFree(fn), 150); else fn(); }
function toast(msg, t = 2.6) { if (state.modalOpen) { whenFree(() => toast(msg, t)); return; } const el = $('#toast'); el.innerHTML = msg; el.classList.remove('hide'); state.toastT = t; gs.fromTo(el, { y: -10, opacity: 0 }, { y: 0, opacity: 1, duration: D(0.3) }); }
/**
 * 貓的對話框：不會自己消失，要點一下才會跳下一句或關掉。
 * 正在顯示時又有新的話，就排在後面（第二個參數是舊的顯示秒數，現在不用了）。
 */
const CAT_Q = [];
function catSay(msg) {
  const box = $('#catsay');
  if (catShowing() && box.dataset.msg !== msg) { if (!CAT_Q.includes(msg)) CAT_Q.push(msg); catMore(); return; }
  showCatMsg(msg);
}
/** G7：小城的招呼是「軟提示」——玩家開始用方向鍵走、打開任何視窗、或離開小城，就自己收起來（其他教學提示照舊要點才關） */
function catSoft(msg) { catSay(msg); state.catSoft = msg; }
function catSoftCheck() {
  if (!state.catSoft || !catShowing() || $('#catsay').dataset.msg !== state.catSoft) return;
  const walking = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].some(k => down.has(k));
  if (walking || state.modalOpen || state.mode !== 'town') { state.catSoft = null; if (CAT_Q.length) showCatMsg(CAT_Q.shift()); else hideCat(); }
}
function catShowing() { return !$('#catsay').classList.contains('hide'); }
function showCatMsg(msg) {
  const box = $('#catsay'); box.dataset.msg = msg; box.innerHTML = msg + '<span class="cmore"></span>'; catMore();
  box.classList.remove('hide'); state.catT = 0;
  gs.fromTo(box, { scale: RM() ? 1 : 0.94, opacity: 0 }, { scale: 1, opacity: 1, duration: D(0.22), ease: 'power2.out', transformOrigin: '100% 100%' });
}
/** 對話框底下的提示：還有幾句、點一下做什麼 */
function catMore() { const el = $('#catsay .cmore'); if (el) el.textContent = CAT_Q.length ? `還有 ${CAT_Q.length} 句・點一下繼續 ▾` : '點一下關閉 ▾'; }
/** 跳下一句；沒有了就關掉 */
function catNext() { if (CAT_Q.length) { SFX.click(); showCatMsg(CAT_Q.shift()); } else hideCat(); }
function hideCat() { CAT_Q.length = 0; $('#catsay').classList.add('hide'); state.catT = 0; }

// ---------------------------------------------------------------------------------------------
// 線索卡：翻面後飛進收集冊
function giveClue(id, x, y) {
  const R = state.room; if (R.clues[id]) { showClue(id); return; }
  R.clues[id] = true; state.score = Object.keys(R.clues).length; events.push({ type: 'clue', id });
  buildTools();
  whenFree(() => flyClue(id, x, y));
  if (ST.mainClues.every(k => R.clues[k]) && !R.doorReady) {
    R.doorReady = true;
    setTimeout(() => whenFree(() => { catSay('重要的線索都到手了！門上的鎖在發光。<small>點左邊的門，打開推理板。</small>', 6); SFX.chime(); }), 2400);
  }
}
function flyClue(id, x, y) {
  SFX.card();
  // 收集冊的數字先停在舊的，卡片落進去才加一
  const nEl = document.querySelector('[data-tool="book"] .n'), nNew = nEl ? +nEl.textContent : 0; if (nEl) nEl.textContent = Math.max(0, nNew - 1);
  const land = () => { if (nEl && nEl.isConnected) nEl.textContent = nNew; bumpTool('book', true); };
  const wrap = document.createElement('div'); wrap.style.cssText = `position:absolute;left:${W / 2 - 110}px;top:${H / 2 - 150}px;width:220px;perspective:800px;pointer-events:none;z-index:40`;
  wrap.innerHTML = `<div style="transform-style:preserve-3d">${cardHTML(id)}</div>`;
  const card = wrap.querySelector('.card'); card.style.width = '220px'; card.style.minHeight = '280px';
  card.querySelector('svg').style.width = '110px'; card.querySelector('svg').style.height = '110px';
  $('#fx').append(wrap);
  const target = toolPos('book');
  const tl = gs.timeline();
  if (RM()) { tl.to(wrap, { opacity: 1, duration: 0.01 }).to(wrap, { opacity: 0, duration: 0.15, delay: 1.4, onComplete: () => { wrap.remove(); land(); } }); }
  else {
    // 從物件的位置翻過來、放大到中間（不回彈），停一下，再沿著弧線飛進收集冊
    gs.set(wrap, { x: x - W / 2, y: y - H / 2, scale: 0.2, rotationY: 180, opacity: 0 });
    const tx = target[0] - W / 2, ty = target[1] - H / 2;
    tl.to(wrap, { x: 0, y: 0, scale: 1, rotationY: 0, opacity: 1, duration: 0.6, ease: 'power3.out' })
      .to(wrap, { x: tx, duration: 0.65, delay: tune.card_hold, ease: 'power1.in' }, '>')
      .to(wrap, { y: ty, duration: 0.65, ease: 'power3.in' }, '<') // x、y 用不同的緩動 → 走弧線
      .to(wrap, { scale: 0.1, rotation: 8, duration: 0.65, ease: 'power2.in' }, '<')
      .to(wrap, { opacity: 0, duration: 0.12, onComplete: () => { wrap.remove(); land(); } }, '>-0.12');
  }
  toast(`得到線索卡：<b>${clueData(id).name}</b>`);
}
function showClue(id) { const m = openModal(`<div style="display:flex;gap:20px;align-items:center">${cardHTML(id)}<div style="max-width:380px"><h2>${clueData(id).name}</h2><p>${clueData(id).text}</p>${clueData(id).mislead ? '<p class="sub">這張線索好像跟其他線索說的不太一樣……</p>' : ''}</div></div>`); }
function flyIcon(svg, x, y, toSel) {
  if (RM()) return;
  const el = document.createElement('div'); el.innerHTML = svg; el.style.cssText = `position:absolute;left:${x - 24}px;top:${y - 24}px;width:48px;height:48px;z-index:30`;
  el.firstElementChild.style.cssText = 'width:48px;height:48px';
  $('#fx').append(el);
  const r = $(toSel).getBoundingClientRect(), [tx, ty] = toLogical(r.left + r.width / 2, r.top + r.height / 2);
  gs.to(el, { x: tx - x, y: ty - y, scale: 0.6, duration: 0.7, ease: 'power2.inOut', onComplete: () => el.remove() });
}
function toolPos(id) { const t = document.querySelector(`[data-tool="${id}"]`); if (!t) return [1100, 28]; const r = t.getBoundingClientRect(); return toLogical(r.left + r.width / 2, r.top + r.height / 2); }
/** 工具列按鈕收到東西：輕輕一縮放；plus = 旁邊冒一個「+1」往上淡出（減少動態效果時只變色一下） */
function bumpTool(id, plus) {
  const t = document.querySelector(`[data-tool="${id}"]`); if (!t) return;
  if (!RM()) gs.fromTo(t, { scale: 1.12 }, { scale: 1, duration: 0.35, ease: 'power2.out' });
  else gs.fromTo(t, { backgroundColor: '#FFE7AE' }, { backgroundColor: '', duration: 0.6, clearProps: 'backgroundColor' });
  if (plus) {
    const r = t.getBoundingClientRect(), [px, py] = toLogical(r.left + r.width / 2, r.top + r.height), el = document.createElement('div');
    el.textContent = '+1'; el.style.cssText = `position:absolute;left:${px - 14}px;top:${py + 2}px;width:28px;text-align:center;font-weight:bold;color:#F2C36B;pointer-events:none;z-index:41;text-shadow:0 1px 2px rgba(0,0,0,0.5)`;
    $('#fx').append(el);
    gs.fromTo(el, { y: 0, opacity: 1 }, { y: RM() ? 0 : 14, opacity: 0, duration: 0.9, delay: 0.25, ease: 'power1.out', onComplete: () => el.remove() });
  }
}

// ---------------------------------------------------------------------------------------------
// 機關：密碼鎖（文字與密碼在 storyN.js 的 puzzles.lock；打開後交給 ROOM_LOGIC.onUnlock）
function openLock() {
  const K = ST.puzzles.lock, n = tune.lock_digits, code = K.code.padStart(n, '0').slice(-n), digits = new Array(n).fill(0);
  const html = `<h2>${K.title}</h2><p class="sub">${n} 位數。${K.sub}也可以直接用鍵盤打數字。</p>
    <div class="lockrow">${digits.map((_, i) => `<div class="dial"><button class="arrow" data-u="${i}" aria-label="加一"></button><div class="d" id="d${i}">0</div><button class="arrow dn" data-d="${i}" aria-label="減一"></button></div>`).join('')}</div>
    <div class="err" id="lockErr" style="text-align:center"></div><div class="row" style="justify-content:center"><button class="btn warm" id="lockTry">打開看看</button></div>`;
  const m = openModal(html); let cursor = 0;
  const draw = () => digits.forEach((v, i) => m.querySelector('#d' + i).textContent = v);
  m.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { const i = +b.dataset.u; digits[i] = (digits[i] + 1) % 10; draw(); SFX.click(); });
  m.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const i = +b.dataset.d; digits[i] = (digits[i] + 9) % 10; draw(); SFX.click(); });
  const key = e => { if (/^\d$/.test(e.key)) { digits[cursor] = +e.key; cursor = (cursor + 1) % n; draw(); SFX.click(); } if (e.key === 'Enter') tryIt(); };
  addEventListener('keydown', key); m._close = () => removeEventListener('keydown', key);
  const tryIt = () => {
    if (digits.join('') === code) {
      SFX.unlock(); state.shake = 0.3; removeEventListener('keydown', key);
      m.querySelector('.lockrow').style.filter = 'drop-shadow(0 0 12px #FFD27A)';
      setTimeout(() => { closeModal(m); LG().onUnlock(); }, 500);
    } else {
      SFX.wrong(); m.querySelector('#lockErr').textContent = K.fail;
      if (!RM()) gs.fromTo(m.querySelector('.lockrow'), { x: -10 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.3)' });
    }
  };
  m.querySelector('#lockTry').onclick = tryIt;
}

function openCabinet() {
  const R = state.room; R.cabinetOpen = true; SFX.open();
  say([{ who: '阿澄（心裡）', text: ST.puzzles.cabinetLine }], () => {
    giveClue('notes', 1068, 400);
    setTimeout(() => findFrag('cabinet', HOTSPOTS.find(o => o.id === 'cabinet')), 2400);
  });
}

// ---------------------------------------------------------------------------------------------
// 翻看合照
function withCtx(c2, fn) { const keep = ctx; ctx = c2; try { fn(); } finally { ctx = keep; } }
function openPhoto() {
  const m = openModal(`<h2>化學實驗社的合照</h2><p class="sub">點照片翻面。</p><div class="flip"><div class="in"><div class="f"><canvas width="400" height="280" style="width:100%;height:100%"></canvas></div><div class="b"><div style="font-size:28px">${ST.puzzles.photoBack}</div><div style="font-size:18px;margin-top:14px;color:#8C6A4A">（沒有寫日期）</div></div></div></div>`);
  const cv = m.querySelector('canvas'), c2 = cv.getContext('2d');
  withCtx(c2, () => { c2.fillStyle = '#BCD9EE'; c2.fillRect(0, 0, 400, 280); c2.fillStyle = '#9FC3E0'; c2.fillRect(0, 180, 400, 100); c2.fillStyle = '#F7EFD9'; c2.fillRect(70, 26, 260, 46); c2.strokeStyle = '#1D9E75'; c2.lineWidth = 3; c2.strokeRect(70, 26, 260, 46); c2.fillStyle = '#1D9E75'; c2.font = `bold 28px ${FONT}`; c2.textAlign = 'center'; c2.fillText(ST.puzzles.photoBanner, 200, 60); drawGroupPhotoMini(200, 170, 4); });
  let flipped = false;
  if (!state.room.photoSeen) { state.room.photoSeen = true; setTimeout(() => catSay('布條上寫著「CSF 2026」……這個縮寫，好像在家裡哪裡看過？', 5), 500); }
  m.querySelector('.flip').onclick = () => {
    flipped = !flipped; SFX.page();
    gs.to(m.querySelector('.in'), { rotationY: flipped ? 180 : 0, duration: D(0.6), ease: 'power2.inOut' });
    
  };
}

// ---------------------------------------------------------------------------------------------
// 機關 2：隱藏物件已在房間裡；機關 3：拼圖（科系手冊）
const PIECES = [
  [[0, 0], [170, 0], [150, 120], [0, 140]],
  [[170, 0], [300, 0], [300, 150], [150, 120]],
  [[0, 140], [150, 120], [160, 250], [0, 260]],
  [[150, 120], [300, 150], [300, 270], [160, 250]],
  [[0, 260], [160, 250], [300, 270], [300, 380], [0, 380]],
];
function openPuzzle() {
  const P = ST.puzzles.jigsaw, slot = [600, 10];
  const m = openModal(`<h2>${P.title}</h2><p class="sub">把左邊的碎片拖到右邊的框裡，靠近對的位置就會吸住。</p><div class="pz" style="width:920px"><div class="page" style="left:600px"></div></div><div class="err" id="pzMsg"></div>`);
  const pz = m.querySelector('.pz'); let placed = 0;
  const taken = [];
  PIECES.forEach((pts, i) => {
    const minx = Math.min(...pts.map(p => p[0])), maxx = Math.max(...pts.map(p => p[0])), miny = Math.min(...pts.map(p => p[1])), maxy = Math.max(...pts.map(p => p[1]));
    const bw = maxx - minx, bh = maxy - miny;
    let best = null, bestO = 1e9; // 散開擺放：試幾個位置，挑重疊最少的
    for (let k = 0; k < 40; k++) {
      const x = 4 + rng() * (560 - bw), y = 4 + rng() * (400 - bh);
      const o = taken.reduce((s, r) => s + Math.max(0, Math.min(x + bw, r[0] + r[2]) - Math.max(x, r[0])) * Math.max(0, Math.min(y + bh, r[1] + r[3]) - Math.max(y, r[1])), 0);
      if (o < bestO) { bestO = o; best = [x, y]; }
    }
    taken.push([best[0], best[1], bw, bh]);
    const px = best[0] - minx, py = best[1] - miny;
    const d = document.createElement('div'); d.className = 'piece'; d.style.left = px + 'px'; d.style.top = py + 'px';
    d.innerHTML = `<div class="pc" style="clip-path:polygon(${pts.map(p => `${p[0]}px ${p[1]}px`).join(',')})">${P.page}</div>`;
    pz.append(d);
    let pos = [px, py], done = false;
    d.querySelector('.pc').addEventListener('pointerdown', e => {
      if (done) return; e.preventDefault(); e.stopPropagation();
      const [sx, sy] = toLogical(e.clientX, e.clientY), start = pos.slice(); pz.append(d); SFX.click();
      const mv = ev => { const [x, y] = toLogical(ev.clientX, ev.clientY); pos = [start[0] + x - sx, start[1] + y - sy]; d.style.left = pos[0] + 'px'; d.style.top = pos[1] + 'px'; };
      const up = () => {
        removeEventListener('pointermove', mv); removeEventListener('pointerup', up);
        if (Math.hypot(pos[0] - slot[0], pos[1] - slot[1]) < tune.snap_distance) {
          done = true; pos = slot.slice(); SFX.snap(); placed++;
          gs.to(d, { left: slot[0], top: slot[1], duration: D(0.18), ease: 'power2.out' });
          d.querySelector('.pc').style.filter = 'none'; d.querySelector('.pc').style.cursor = 'default';
          if (placed === PIECES.length) finish();
        }
      };
      addEventListener('pointermove', mv); addEventListener('pointerup', up);
    });
  });
  function finish() {
    SFX.chime();
    const pg = m.querySelector('.page'); pg.style.border = '3px solid #FFD27A'; pg.style.boxShadow = '0 0 30px 10px rgba(255,210,122,.6)';
    m.querySelector('#pzMsg').innerHTML = `<span style="color:#26304F">${P.done}</span>`;
    setTimeout(() => { closeModal(m); const R = state.room; R.bookSolved = true; removeItem('frags'); giveClue(P.clue, ...P.from); }, 1600);
  }
}

// ---------------------------------------------------------------------------------------------
// 機關 4：時間排序（照片牆）
function openSort() {
  const P = ST.puzzles.sort, items = P.items.slice(), order = items.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  if (order.every((v, i) => v === i)) order.reverse();
  const slots = new Array(items.length).fill(null);
  const m = openModal(`<h2>${P.title}</h2><p class="sub">${P.sub}拖曳到下面的格子（或點一下再點格子）。</p>
    <div class="sortrow" id="pool"></div><div style="text-align:center;color:#B5862D;font-size:15px">${P.from} ───────────────────────────────▶ ${P.to}</div>
    <div class="sortrow" id="tl">${slots.map((_, i) => `<div class="tslot" data-slot="${i}" data-drop="1"><span class="lab">${i + 1}</span></div>`).join('')}</div>
    <div class="err" id="sortMsg" style="text-align:center;margin-top:20px"></div><div class="row" style="justify-content:center"><button class="btn warm" id="sortOk">排好了</button></div>`, { style: 'width:900px' });
  const pool = m.querySelector('#pool'); let sel = null;
  function photoEl(k) {
    const it = items[k], d = document.createElement('div'); d.className = 'photo'; d.dataset.k = k;
    d.innerHTML = `<div class="pic"></div><span><b>${it.label}</b></span><span style="color:#5A6280">${it.hint}</span>`;
    fillPhoto(d.querySelector('.pic'), k, 124, 112);
    makeDraggable(d, {
      onClick() { document.querySelectorAll('.photo.sel').forEach(x => x.classList.remove('sel')); sel = (sel === d ? null : d); if (sel) d.classList.add('sel'); SFX.click(); },
      onDrop(x, y, ev) { const s = [...m.querySelectorAll('.tslot')].find(t => overEl(t, ev)); if (s) place(d, +s.dataset.slot); },
    });
    return d;
  }
  function place(d, si) {
    const k = +d.dataset.k, from = slots.indexOf(k);
    if (from >= 0) slots[from] = null;
    const prev = slots[si];
    if (prev != null) { if (from >= 0) slots[from] = prev; else pool.append(m.querySelector(`.photo[data-k="${prev}"]`)); }
    slots[si] = k; sel = null; d.classList.remove('sel'); SFX.snap();
    render();
  }
  function render() {
    m.querySelectorAll('.tslot').forEach((t, i) => { t.querySelectorAll('.photo').forEach(p => p.remove()); t.classList.remove('ok'); if (slots[i] != null) t.prepend(m.querySelector(`.photo[data-k="${slots[i]}"]`) || photoEl(slots[i])); });
    m.querySelector('#sortMsg').textContent = '';
  }
  order.forEach(k => pool.append(photoEl(k)));
  m.querySelectorAll('.tslot').forEach(t => t.addEventListener('click', () => { if (sel) place(sel, +t.dataset.slot); }));
  m.querySelector('#sortOk').onclick = () => {
    if (slots.some(s => s == null)) { m.querySelector('#sortMsg').textContent = '還有格子是空的。'; return; }
    let right = 0;
    m.querySelectorAll('.tslot').forEach((t, i) => { if (slots[i] === i) { t.classList.add('ok'); right++; } });
    if (right === items.length) {
      SFX.chime(); m.querySelector('#sortMsg').innerHTML = `<span style="color:#26304F">${P.done}</span>`;
      setTimeout(() => { closeModal(m); state.room.wallSolved = true; giveClue(P.clue, ...P.at); }, 1400);
    } else {
      SFX.wrong(); m.querySelector('#sortMsg').textContent = `有 ${right} 個放對了（亮起來的那幾格）。其他的再想想。`;
      m.querySelectorAll('.tslot').forEach((t, i) => { if (slots[i] !== i) { const p = t.querySelector('.photo'); if (p) { pool.append(p); slots[i] = null; } } });
    }
  };
}

/** 排序的一格：有 img 就用真實照片；note 風格畫成便條；其他用畫的照片 */
function fillPhoto(box, k, w, h) {
  const P = ST.puzzles.sort, it = P.items[k];
  if (P.style === 'note') { box.innerHTML = `<div class="note" style="width:${w}px;height:${h}px;background:${it.color || '#FFF1C8'}"><b>${it.date}</b><span>${it.note}</span></div>`; return; }
  if (it.img) { box.innerHTML = `<img src="${it.img}" alt="${it.label}" style="width:${w}px;height:${h}px;object-fit:cover;display:block;pointer-events:none">`; return; }
  box.innerHTML = `<canvas width="${w}" height="${h}" style="width:${w}px;height:${h}px;display:block;pointer-events:none"></canvas>`;
  withCtx(box.firstChild.getContext('2d'), () => drawTimelinePhoto(w / 2, h / 2, Math.min(w / 113, h / 102), k));
}
/** 排好的照片牆：可以重看五張照片，再看線索卡 */
function openWallView() {
  const P = ST.puzzles.sort, items = P.items;
  const m = openModal(`<h2>${P.viewTitle}</h2><p class="sub">${P.viewSub}</p>
    <div class="row" style="gap:14px;margin:14px 0 6px;flex-wrap:nowrap">${items.map((it, k) => `<div class="photo" style="width:160px;height:auto;cursor:default"><div class="pic" data-k="${k}"></div><span><b>${it.label}</b></span><span style="color:#5A6280">${it.hint}</span></div>`).join('')}</div>
    <div style="text-align:center;color:#B5862D;font-size:15px">${P.from} ─────────────────────────────────▶ ${P.to}</div>
    <p style="margin-top:12px">${clueData(P.clue).text}</p><div class="row" style="justify-content:flex-end"><button class="btn ghost" id="wvCard">看線索卡</button></div>`, { style: 'width:940px' });
  m.querySelectorAll('.pic').forEach(b => fillPhoto(b, +b.dataset.k, 146, 132));
  m.querySelector('#wvCard').onclick = () => { closeModal(m); showClue(P.clue); };
}

// ---------------------------------------------------------------------------------------------
// 推理板
/**
 * 推理板：每題先放兩張證據，結論選項才出現；每題各自確認、各自說明哪裡不對。
 * 手牌固定照 ST.board.hand 排，誤導卡和干擾卡一定會出現；推理板不顯示卡片種類，避免看標籤就知道答案。
 * 放好的卡和選好的結論存在 state.room.bd，關掉推理板再打開還在。
 */
function openBoard() {
  setMusic('board'); state.mode = 'room';
  const R = state.room, B = ST.board, fam = ST.family, decoys = B.decoys || {};
  const QN = { q1: '①', q2: '②' }, SIDE = { q1: 'me', q2: 'family' };
  const hand = (B.hand || ST.clueOrder).filter(k => R.clues[k] || decoys[k] || k === ST.misleadId);
  const bd = R.bd || (R.bd = { slots: { q1: [null, null], q2: [null, null] }, pick: { q1: null, q2: null }, ok: { q1: false, q2: false } });
  const name = k => clueData(k).name;
  const side = k => B.q1.evidence.includes(k) ? 'me' : B.q2.evidence.includes(k) ? 'family' : (B.side && B.side[k]) || null;
  const qHTML = key => `<section class="bd-q" id="${key}"><h3>${B[key].ask}${key === 'q2' ? '<span class="maybe">可能</span>' : ''}</h3>
      <div class="bd-row"><div class="bd-slots">${[0, 1].map(i => `<div class="slot" data-q="${key}" data-s="${i}" data-drop="1"></div>`).join('')}</div><button class="btn warm bd-ok" data-q="${key}">確認這題</button></div>
      <div class="bd-opts"></div><div class="bd-msg"></div></section>`;
  const html = `<div class="board bd"><div class="bd-head"><div><h2>推理板</h2><p>每一題先放兩張證據，再選結論。點卡片可以看內容。</p></div><div class="bd-cat hide" id="bcat">${ICON.cat}<span></span></div><button class="btn ghost" id="bhint">問問貓</button></div>
    <div class="bd-qs">${qHTML('q1')}${qHTML('q2')}</div>
    <div class="bd-detail" id="bdetail"></div>
    <div class="bd-hand" id="bhand"></div>
    <svg id="lines" viewBox="0 0 1140 640"></svg></div>`;
  const m = openModal(html, { cls: '', style: 'padding:0;background:none;border:0;box-shadow:none', onClose: () => setMusic('room') });
  const $m = s => m.querySelector(s), handEl = $m('#bhand');
  let sel = null; // 目前選著、正在看內容的卡

  const used = () => [...bd.slots.q1, ...bd.slots.q2];
  function msg(q, t, kind = '') { const el = $m(`#${q} .bd-msg`); el.className = 'bd-msg ' + kind; el.innerHTML = t; }
  function select(k) { sel = sel === k ? null : k; if (sel) SFX.click(); renderHand(); renderDetail(); }
  function put(k, q, i) {
    if (bd.ok[q]) return;
    for (const x of ['q1', 'q2']) bd.slots[x] = bd.slots[x].map(v => v === k ? null : v);
    if (i == null) i = bd.slots[q][0] ? 1 : 0; // 先放空格；兩格都滿就換掉第二張
    bd.slots[q][i] = k; sel = null; msg(q, ''); SFX.snap(); renderAll();
  }
  function renderHand() {
    handEl.innerHTML = hand.filter(k => !used().includes(k)).map(k => cardHTML(k, { small: true })).join('');
    handEl.querySelectorAll('.card').forEach(c => {
      c.classList.toggle('sel', c.dataset.card === sel);
      makeDraggable(c, {
        onClick() { select(c.dataset.card); },
        onDrop(x, y, ev) { const s = [...m.querySelectorAll('.slot')].find(t => overEl(t, ev)); if (s) put(c.dataset.card, s.dataset.q, +s.dataset.s); },
      });
    });
  }
  function renderDetail() {
    const d = $m('#bdetail');
    if (!sel) { d.innerHTML = '<span class="tip">點一張卡，看看上面寫了什麼。</span>'; return; }
    d.innerHTML = `<b>${name(sel)}</b><p>${clueData(sel).text}</p>${['q1', 'q2'].map(q => `<button class="btn ghost" data-to="${q}" ${bd.ok[q] ? 'disabled' : ''}>放到 ${QN[q]}</button>`).join('')}`;
    d.querySelectorAll('[data-to]').forEach(b => b.onclick = () => put(sel, b.dataset.to));
  }
  function renderQ(q) {
    const Q = B[q], el = $m('#' + q), full = bd.slots[q].every(Boolean), ok = bd.ok[q];
    el.classList.toggle('ok', ok);
    el.querySelectorAll('.slot').forEach(s => {
      const k = bd.slots[q][+s.dataset.s];
      s.innerHTML = k ? cardHTML(k, { small: true }) : '證據';
      s.classList.toggle('ok', ok); s.classList.remove('bad');
    });
    el.querySelector('.bd-opts').innerHTML = full
      ? Q.answers.map(a => `<button class="bd-opt ${bd.pick[q] === a ? 'sel' : ''}" data-a="${a}" ${ok ? 'disabled' : ''}>${a}</button>`).join('')
      : '<p class="bd-wait">放好兩張證據，結論就會出現。</p>';
    el.querySelectorAll('.bd-opt').forEach(b => b.onclick = () => { if (bd.ok[q]) return; bd.pick[q] = b.dataset.a; SFX.click(); msg(q, ''); renderQ(q); });
    const go = el.querySelector('.bd-ok'); go.disabled = ok || !full || !bd.pick[q]; go.textContent = ok ? '✓ 推論成立' : '確認這題';
    if (ok) msg(q, '這一題的推論成立了。', 'good');
  }
  function renderAll() { renderQ('q1'); renderQ('q2'); renderHand(); renderDetail(); }

  // 放了不對的卡：標紅、說明原因，過一下退回手牌
  function reject(q, idx, text) {
    SFX.wrong(); msg(q, text, 'bad');
    const slotEls = [...m.querySelectorAll(`.slot[data-q="${q}"]`)];
    idx.forEach(i => { slotEls[i].classList.add('bad'); shakeEl(slotEls[i]); });
    setTimeout(() => { if (!m.parentNode) return; idx.forEach(i => { bd.slots[q][i] = null; }); bd.pick[q] = null; renderAll(); msg(q, text, 'bad'); }, 900);
  }
  function check(q) {
    const Q = B[q], ev = bd.slots[q];
    if (bd.ok[q] || !ev.every(Boolean) || !bd.pick[q]) return;
    const bad = f => ev.map((k, i) => f(k) ? i : -1).filter(i => i >= 0);
    let b;
    if ((b = bad(k => k === ST.misleadId)).length) return reject(q, b, B.mislead);
    if ((b = bad(k => decoys[k])).length) return reject(q, b, decoys[ev[b[0]]].why);
    if ((b = bad(k => side(k) && side(k) !== SIDE[q])).length) {
      const k = ev[b[0]];
      return reject(q, b, q === 'q1' ? `「${name(k)}」說的是${fam}那邊的事。這一題問的是阿澄自己需要什麼。` : `「${name(k)}」說的是阿澄自己。這一題要找的是${fam}那邊的線索。`);
    }
    if ((b = bad(k => !Q.evidence.includes(k))).length) return reject(q, b, `「${name(ev[b[0]])}」和這題有關，但還撐不起這個結論。`);
    if (bd.pick[q] !== Q.solution) {
      SFX.wrong(); msg(q, (Q.wrongWhy && Q.wrongWhy[bd.pick[q]]) || Q.hintWrongAnswer, 'bad'); shakeEl($m(`#${q} .bd-opts`));
      bd.pick[q] = null; setTimeout(() => m.parentNode && renderQ(q), 0); return;
    }
    bd.ok[q] = true; SFX.snap(); renderAll();
    if (bd.ok.q1 && bd.ok.q2) success();
  }
  m.querySelectorAll('.bd-ok').forEach(b => b.onclick = () => check(b.dataset.q));
  m.querySelectorAll('.slot').forEach(s => s.addEventListener('click', () => {
    const q = s.dataset.q, i = +s.dataset.s; if (bd.ok[q]) return;
    if (sel) { put(sel, q, i); return; }
    const k = bd.slots[q][i]; if (!k) return;
    bd.slots[q][i] = null; bd.pick[q] = null; msg(q, ''); SFX.click(); sel = k; renderAll(); // 拿回手牌，順便顯示內容
  }));

  // 貓的提示：先引導看卡在說誰，再指出一張證據，最後才給完整答案
  $m('#bhint').onclick = () => {
    const t = bumpHint('board'), first = q => name(B[q].evidence[0]);
    const s = t === 1 ? `先點卡片看內容：這張說的是阿澄自己，還是${fam}那邊？` : t === 2 ? `① 可以從「${first('q1')}」開始；② 可以從「${first('q2')}」開始。` : ST.hints.board[2];
    const c = $m('#bcat'); c.classList.remove('hide'); c.querySelector('span').innerHTML = `${s}<small>提示 ${t}/3・不扣分</small>`;
    gs.fromTo(c, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: D(0.25) });
  };

  function success() {
    const svg = $m('#lines'), br = $m('.bd').getBoundingClientRect();
    const pt = el => { const r = el.getBoundingClientRect(); return [((r.left + r.width / 2) - br.left) / VIEW.s, ((r.top + r.height / 2) - br.top) / VIEW.s]; };
    const goal = pt($m('#bdetail')), paths = [];
    $m('#bdetail').innerHTML = '<span class="tip">兩個推論都成立了。</span>';
    for (const q of ['q1', 'q2']) {
      const a = pt($m(`#${q} .bd-opt.sel`));
      m.querySelectorAll(`.slot[data-q="${q}"]`).forEach(s => paths.push([pt(s), a]));
      paths.push([a, goal]);
    }
    svg.innerHTML = paths.map(([a, b]) => `<path d="M${a[0]} ${a[1]} Q ${(a[0] + b[0]) / 2} ${Math.min(a[1], b[1]) - 30} ${b[0]} ${b[1]}" stroke="#FFD27A" stroke-width="5" fill="none" stroke-linecap="round" style="filter:drop-shadow(0 0 6px #FFD27A)"/>`).join('') + `<circle cx="${goal[0]}" cy="${goal[1]}" r="12" fill="#FFD27A"/>`;
    svg.querySelectorAll('path').forEach((p, i) => {
      const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
      gs.to(p, { strokeDashoffset: 0, duration: D(0.45), delay: RM() ? 0 : i * 0.3, ease: 'power1.inOut', onComplete: () => sfxTone(523 * Math.pow(1.122, i), 0.25, 'sine', 0.12) });
    });
    setTimeout(() => { SFX.chime(); closeModal(m); R.boardDone = true; openReveal(); }, RM() ? 600 : paths.length * 300 + 1000);
  }
  renderAll();
  if (bd.ok.q1 && bd.ok.q2) success();
}
function shakeEl(el) { if (!RM() && el) gs.fromTo(el, { x: -8 }, { x: 0, duration: 0.45, ease: 'elastic.out(1,0.3)' }); }
function openReveal() {
  const B = ST.board;
  const m = openModal(`<div style="text-align:center;max-width:820px"><p class="sub">推理成立</p><h2 style="font-size:24px">${B.reveal}</h2>
    <p style="font-size:34px;color:#8A5A1E;margin:18px 0" id="rq"></p><span class="maybe">這是一種可能</span>
    <p class="sub" style="margin-top:18px">推理的兩個結論，變成了對質時的關鍵卡：</p><div class="row" style="justify-content:center;gap:24px">${cardHTML('k_need')}${cardHTML('k_worry')}</div>
    <button class="btn warm" id="rgo" style="margin-top:18px">${ST.confront.goLabel}</button></div>`, { noClose: true });
  const q = m.querySelector('#rq'), full = B.revealQuote; let i = 0;
  if (RM()) q.textContent = full; else { const iv = setInterval(() => { i++; q.textContent = full.slice(0, i); if (i >= full.length) clearInterval(iv); }, 70); }
  if (!RM()) gs.from(m.querySelectorAll('.card'), { y: 40, opacity: 0, rotation: -8, stagger: 0.2, delay: 1.6, duration: 0.6, ease: 'back.out(1.6)' });
  m.querySelector('#rgo').onclick = () => { closeModal(m); startConfront(); };
}

// ---------------------------------------------------------------------------------------------
// 回合制對質
function startConfront(retry = false) {
  const R = state.room;
  hideCat(); $('#inv').classList.add('hide'); clearSkill();
  state.mode = 'confront';
  state.conf = {
    open: retry ? tune.door_retry : tune.door_start, max: tune.door_max, i: 0, listened: false, skillLeft: R.hasMirror ? tune.skill_uses : 0,
    hand: ST.clueOrder.filter(k => R.clues[k]).concat(['k_need', 'k_worry']),
    dadFace: 'stern', heroFace: 'calm', zoom: 1, panX: 0, pulse: 0, keyPut: [], busy: false, retry,
  };
  const C = state.conf; C.openVis = C.open; state.swapSent = null;
  setMusic('confront', 0);
  if (RM()) { C.zoom = tune.confront_zoom; C.panX = 40; } else gs.to(C, { zoom: tune.confront_zoom, panX: 40, duration: 1.2, ease: 'power2.inOut' });
  if (ST.confrontStyle === 'video') makePano(R);
  buildConfrontUI();
  if (retry) setTimeout(() => toastConf(ST.confront.retryLine), 300);
  else if (ST.confrontStyle === 'video') setTimeout(() => toastConf(ST.confront.camTip), 2400);
  setTimeout(() => showDadLine(), retry ? 1400 : 900);
}
function curLine() { return ST.confront.lines[state.conf.i]; }
function buildConfrontUI() {
  const C = state.conf, box = $('#conf');
  box.classList.remove('hide');
  box.innerHTML = `<div id="bubble" data-drop="1"><div id="btext"></div><div id="bkw"></div><div id="bslots"></div><div id="bmore"></div><div id="bunder" class="hide"></div></div>
    <div id="herosay" class="hide"></div><div id="ctip" class="hide"></div>
    <div id="cmd"><div class="menu">
      <button id="cListen">${ICON.ear}先聽完</button>
      <button id="cSkill">${ICON.mirror.replace('viewBox="0 0 48 48"', 'viewBox="0 0 48 48" width="24" height="24"')}傾聽之鏡 <span id="cSkillN"></span></button>
      <button id="cHint">${ICON.cat.replace('viewBox="0 0 80 80"', 'viewBox="0 0 80 80" width="24" height="24"')}問問貓</button>
      <button id="cPause">${ICON.bench}暫停一下</button>
    </div><div id="chand"></div></div>`;
  $('#cListen').onclick = () => confAction('listen');
  $('#cSkill').onclick = () => confAction('skill');
  $('#cHint').onclick = () => { const L = curLine(); const tier = bumpHint('confront'); const txt = tier === 3 ? (isCam() ? `把鏡頭轉向「${camName(L.answer[0])}」。` : `試試「${L.answer.map(a => clueData(a).name).join('」＋「')}」。`) : ST.hints.confront[tier - 1]; toastConf(txt); };
  $('#cPause').onclick = () => openPauseSpace(false);
  renderHand(); renderSkill();
}
function renderSkill() { const C = state.conf, b = $('#cSkill'); if (!b) return; b.classList.toggle('off', C.skillLeft <= 0); $('#cSkillN').textContent = state.room.hasMirror ? `×${C.skillLeft}` : '・未學會'; }
function renderHand() {
  const C = state.conf, h = $('#chand'); if (!h) return;
  if (isCam()) { renderCam(); return; }
  const cards = ST.confrontStyle === 'video' ? C.hand.filter(k => k.startsWith('k_')) : C.hand; // 視訊：一般句子用鏡頭，關鍵句才出關鍵卡
  h.innerHTML = cards.map(k => cardHTML(k, { small: true })).join('');
  h.querySelectorAll('.card').forEach(c => makeDraggable(c, {
    onClick() { if (C.wait) { confNudge(); return; } if (C.busy) return; if (isTable()) { putOnTable(c.dataset.card); return; } h.querySelectorAll('.card').forEach(x => x.classList.remove('sel')); if (C.sel === c.dataset.card) { C.sel = null; return; } C.sel = c.dataset.card; c.classList.add('sel'); SFX.click(); toastConf(`點${ST.family}的話，把卡遞出去。`); },
    onDrop(x, y, ev) { if (C.wait) { confNudge(); return; } if (isTable()) { putOnTable(c.dataset.card); return; } if (overEl($('#bubble'), ev)) playCard(c.dataset.card); },
  }));
  $('#bubble').onclick = () => { if (C.sel) { const k = C.sel; C.sel = null; playCard(k); } };
}
function toastConf(t, stay = false) { // 對質的提示固定在手牌上方正中，不和爸爸、阿澄的泡泡重疊；stay = 不自動消失（家人的旁白）
  const el = $('#ctip'); if (!el) return; el.innerHTML = t; el.classList.remove('hide'); clearTimeout(el._t); if (!stay) el._t = setTimeout(() => el.classList.add('hide'), 3200);
  gs.fromTo(el, { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: D(0.25) });
}
function showDadLine(textOverride) {
  const C = state.conf, L = curLine();
  C.listened = false; C.keyPut = [];
  $('#bunder').classList.add('hide'); $('#bmore').textContent = '';
  if (isCut() && !textOverride) renderStrip(L); else typeInto($('#btext'), textOverride || L.text);
  $('#bkw').innerHTML = isTable() || isCut() ? '' : L.keys.map(k => `<span class="kw">${k}</span>`).join('');
  if (isTable()) { C.push = null; $('#bmore').innerHTML = `<button class="btn warm blisten" id="bListen">${ST.confront.listenBtn} ▸</button>`; $('#bListen').onclick = e => { e.stopPropagation(); confAction('listen'); }; }
  $('#bslots').innerHTML = L.key ? `<div class="kslots"><div class="kslot" id="ks0">需求卡</div><div class="kslot" id="ks1">擔心卡</div></div><div class="tip">關鍵句：要同時放上推理出的兩張關鍵卡</div>` : '';
  setMusic('confront', C.i + (L.key ? 1 : 0));
  if (ST.confrontStyle === 'video') renderHand();
  if (!RM()) gs.fromTo('#bubble', { scale: 0.9, opacity: 0.4 }, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(2)' });
}
function typeInto(el, s) {
  el.textContent = ''; el._full = s; clearInterval(el._iv); el._iv = null;
  if (RM()) { el.textContent = s; return; }
  let i = 0;
  el._iv = setInterval(() => { i++; el.textContent = s.slice(0, i); if (i % 2) sfxTone(300 + (i % 5) * 20, 0.03, 'triangle', 0.04); if (i >= s.length) { clearInterval(el._iv); el._iv = null; } }, 1000 / tune.text_speed);
}
/** 阿澄說話：對話框會留著，等玩家點一下才進下一步（第二個參數是舊的顯示秒數，現在不用了） */
function heroSays(s) {
  const el = $('#herosay'); el.classList.remove('hide'); typeInto(el, s);
  if (!RM()) gs.fromTo(el, { x: -20, opacity: 0 }, { x: 0, opacity: 1, duration: 0.3 });
}
/**
 * 對質的「點一下繼續」：一段話說完，等玩家點畫面、按空白鍵或 Enter，才做下一步 fn。
 * 等待中不能出牌（C.busy）。
 */
function confWait(fn) { const C = state.conf; if (!C) return; C.busy = true; C.wait = fn; $('#cnext').classList.remove('hide'); const tip = $('#ctip'); if (tip) { clearTimeout(tip._t); tip.classList.add('hide'); } } // 新的一段對話：收起上一輪的提示
/** 在「點畫面繼續」時碰了手牌：當作點了畫面往下走，並讓提示晃一下，免得玩家以為卡片沒反應（T10） */
function confNudge() {
  confContinue();
  if (!RM()) gs.fromTo('#cnext', { scale: 1.25 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' });
  const C = state.conf; if (C && !C.wait && !C.busy) toastConf('聽完了，現在可以出卡了。');
}
/** 往下一步：字還在打就先整句顯示；否則收起阿澄的對話框，做下一步。有在等才回傳 true */
function confContinue() {
  const C = state.conf; if (!C || !C.wait) return false;
  const typing = ['#herosay', '#btext', '#bmore'].map(s => $(s)).find(el => el && el._iv);
  if (typing) { clearInterval(typing._iv); typing._iv = null; typing.textContent = typing._full; return true; }
  const fn = C.wait; C.wait = null; $('#cnext').classList.add('hide'); $('#herosay').classList.add('hide'); SFX.click(); fn();
  return true;
}
function setDoor(delta) {
  const C = state.conf; C.open = Math.max(0, Math.min(C.max, C.open + delta));
  C.pulse = 1; gs.to(C, { pulse: 0, duration: D(0.8), ease: 'power2.out' });
  gs.to(C, { openVis: C.open, duration: D(0.9), ease: 'power2.inOut' }); // 劇情 5：媽媽在沙發上慢慢坐近／坐遠
  if (delta > 0) SFX.open(); else SFX.close();
}
function playCard(k) {
  const C = state.conf, L = curLine(); if (C.busy) return;
  const S = ST.confront;
  if (isCut() && !C.cut) { toastConf(S.needCut); SFX.wrong(); shakeEl($('#strip')); return; }
  if (L.key) { // 關鍵句：兩張關鍵卡
    if (!L.answer.includes(k)) return wrongCard(k, L);
    if (!C.keyPut.includes(k)) C.keyPut.push(k);
    C.hand = C.hand.filter(x => x !== k); renderHand();
    const ks = $('#ks' + (k === 'k_need' ? 0 : 1)); ks.classList.add('ok'); ks.textContent = clueData(k).name; SFX.snap();
    if (C.keyPut.length === 2) rightCard(L);
    else toastConf('還差一張關鍵卡。');
    return;
  }
  if (L.answer.includes(k)) { C.hand = C.hand.filter(x => x !== k); renderHand(); rightCard(L); }
  else if (k === ST.misleadId) {
    C.busy = true; C.dadFace = 'defensive'; setDoor(-1); state.shake = 0.3;
    heroSays(showSay(camName(k)));
    confWait(() => {
      typeInto($('#btext'), S.mislead); $('#bmore').textContent = S.misleadUnder;
      confWait(() => { heroSays(S.misleadSelf); confWait(afterWrong); }); // 阿澄自己發現想太多，不判對錯
    });
  }
  else wrongCard(k, L);
}
function wrongCard(k, L, label) {
  const C = state.conf; C.busy = true; C.dadFace = 'defensive'; setDoor(-1); SFX.wrong();
  if (!RM()) gs.fromTo('#bubble', { x: -10 }, { x: 0, duration: 0.5, ease: 'elastic.out(1,0.3)' });
  heroSays(showSay(label || camName(k)));
  confWait(() => { typeInto($('#btext'), L.wrong); confWait(afterWrong); });
}
// ---- 劇情 2：轉動鏡頭給爸爸看（取代一般句子的出牌）----
/** 這一句是不是用鏡頭回應（視訊對質、而且不是關鍵句） */
function isCam() { return ST.confrontStyle === 'video' && state.conf && !curLine().key; }
// ---- 劇情 4：在餐桌上，先聽完，再把卡沿著桌面推過去 ----
/** 這一場是不是餐桌對質 */
function isTable() { return ST.confrontStyle === 'table' && !!state.conf; }
// ---- 劇情 5：每句話是一張紙條，從「傷人的話」和「擔心」中間剪開，再出卡 ----
/** 這一場是不是剪紙條對質 */
function isCut() { return ST.confrontStyle === 'cut' && !!state.conf; }
/** 把這句話排成一張紙條：滑過去會出現剪刀線，在分開的地方點一下就剪開 */
function renderStrip(L) {
  const C = state.conf, bt = $('#btext'); clearInterval(bt._iv); C.cut = false;
  bt.innerHTML = `<div class="strip" id="strip"><span class="swho">${L.who}</span>${[...L.text].map((ch, i) => `<span class="sch" data-i="${i}">${ch}</span>`).join('')}<div class="scut hide" id="scut"></div></div>`;
  const strip = $('#strip'), spans = [...strip.querySelectorAll('.sch')], cutEl = $('#scut');
  const boundary = e => { // 找滑鼠最近的字，判斷在它左邊還是右邊
    let best = 0, bd = 1e9;
    spans.forEach((sp, i) => { const r = sp.getBoundingClientRect(), d = Math.hypot(e.clientX - (r.left + r.width / 2), (e.clientY - (r.top + r.height / 2)) * 2); if (d < bd) { bd = d; best = i; } });
    const r = spans[best].getBoundingClientRect(); return e.clientX < r.left + r.width / 2 ? best : best + 1;
  };
  strip.onpointermove = e => {
    if (C.cut) return;
    const b = boundary(e), sr = strip.getBoundingClientRect(), ref = spans[Math.min(b, spans.length - 1)].getBoundingClientRect();
    const x = b >= spans.length ? ref.right : ref.left;
    cutEl.classList.remove('hide'); cutEl.style.left = (x - sr.left) / VIEW.s + 'px'; cutEl.style.top = (ref.top - sr.top) / VIEW.s - 4 + 'px'; cutEl.style.height = ref.height / VIEW.s + 8 + 'px';
  };
  strip.onpointerleave = () => cutEl.classList.add('hide');
  strip.onclick = e => {
    e.stopPropagation(); if (C.cut || C.busy) return;
    const b = boundary(e);
    if (Math.abs(b - L.seam) <= tune.cut_slack) cutStrip(L, spans);
    else { SFX.wrong(); shakeEl(strip); toastConf(ST.confront.cutMiss); }
  };
  setTimeout(() => state.conf === C && !C.cut && curLine() === L && toastConf(ST.confront.cutTip), 600);
}
/** 剪開：傷人的那半掉下去，阿澄說出受傷；擔心的那半留下來（可能） */
function cutStrip(L, spans) {
  const C = state.conf, S = ST.confront; C.cut = true; $('#scut').classList.add('hide');
  noise(0.12, 0.25, 2600); SFX.snap(); state.shake = 0.1;
  const hurt = L.text.slice(0, L.seam), worry = L.text.slice(L.seam), fall = spans.slice(0, L.seam);
  const finish = () => {
    if (!state.conf || curLine() !== L) return;
    $('#btext').innerHTML = `<span class="swho">${L.who}</span>${worry}<span class="maybe">可能</span>`;
    $('#bkw').innerHTML = L.keys.map(k => `<span class="kw">${k}</span>`).join('');
    if (!RM()) gs.from('#bkw .kw', { scale: 0.5, opacity: 0, stagger: 0.12, duration: 0.35, ease: 'back.out(2)' });
    toastConf(S.cardTip);
  };
  heroSays(S.hurtSay.replace('{hurt}', hurt.replace(/[，,]$/, '')));
  if (!RM()) fall.forEach((sp, i) => { gs.to(sp, { y: 90 + (i % 3) * 14, rotation: (i % 2 ? 1 : -1) * (20 + i * 3), opacity: 0, duration: 0.8, delay: i * 0.015, ease: 'power2.in' }); });
  confWait(() => { C.busy = false; finish(); }); // 點一下才露出留下來的那半句
}
/** 把一張卡放到阿澄這邊的桌面上（要先聽完媽媽的話） */
function putOnTable(k) {
  const C = state.conf; if (C.busy) return;
  if (!C.listened) { toastConf(ST.confront.needListen); SFX.wrong(); if (!RM()) gs.fromTo('#bListen', { scale: 1.2 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' }); return; }
  C.push = { k, x: DINNER.hand[0], y: DINNER.hand[1], drag: false, rot: -0.05 }; SFX.card();
  toastConf(ST.confront.pushTip);
}
/** 按住桌上的卡推：碰到碗盤會被擋住、沿著邊滑開；推到媽媽那邊就是遞出去 */
function tablePointer(e, x, y) {
  const C = state.conf, p = C.push; if (!p || C.busy || Math.hypot(x - p.x, y - p.y) > 60) return;
  p.drag = true; let last = 0;
  const mv = ev => {
    const [nx, ny] = toLogical(ev.clientX, ev.clientY);
    p.x = Math.min(Math.max(nx, DINNER.x0 + 50), DINNER.x1 - 50); p.y = Math.min(Math.max(ny, DINNER.top + 18), DINNER.bot - 18);
    for (const [dx, dy, r] of DINNER.dishes) { // 碗盤：把卡推出去，沿著邊滑
      const vx = p.x - dx, vy = (p.y - dy) / 0.45, d = Math.hypot(vx, vy), min = r + 30;
      if (d < min) { const k = min / (d || 1); p.x = dx + vx * k; p.y = dy + vy * k * 0.45; const now = performance.now(); if (now - last > 220) { sfxTone(1900 + r * 20, 0.06, 'sine', 0.06); last = now; } }
    }
    p.rot = (p.x - DINNER.hand[0]) * 0.0004;
    if (p.x >= DINNER.goal) { const k = p.k; C.push = null; up(); playCard(k); }
  };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); if (C.push) C.push.drag = false; };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
}
/** 出牌時阿澄的動作 */
function showSay(name) { return ST.confrontStyle === 'video' ? `（把鏡頭轉向「${name}」）` : ST.confrontStyle === 'table' ? `（把「${name}」推到${ST.family}面前）` : `（遞出「${name}」）`; }
/** 線索在鏡頭裡叫什麼（沒有就用線索卡名稱） */
function camName(k) { const o = (ST.camera || []).find(c => c.clue === k); return o ? o.name : clueData(k).name; }
const CAM = { k: 0.278, x0: 40, y0: 80 }; // 全景圖：房間 x 40–1240、y 80–620 縮小
/** 把整個房間畫成一張全景圖（不畫人物，傳單畫在地上） */
function makePano(R) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const R2 = Object.assign({}, R, { dadAlpha: 0, clues: Object.assign({}, R.clues, { [ST.misleadId]: false }) });
  withCtx(cv.getContext('2d'), () => ROOM_DRAW[SID](R2, state.t));
  state.conf.pano = cv; state.conf.camFrame = { x: 160, y: 75 };
}
/** 鏡頭框目前拍到的東西（框裡離中心最近的一個） */
function camTarget() {
  const C = state.conf, fw = tune.cam_frame, fh = fw * 0.75;
  let best = null, bd = 1e9;
  for (const o of ST.camera) {
    const sx = (o.x - CAM.x0) * CAM.k, sy = (o.y - CAM.y0) * CAM.k;
    if (Math.abs(sx - C.camFrame.x) > fw / 2 || Math.abs(sy - C.camFrame.y) > fh / 2) continue;
    const d = Math.hypot(sx - C.camFrame.x, sy - C.camFrame.y); if (d < bd) { bd = d; best = o; }
  }
  return best;
}
function renderCam() {
  const C = state.conf, h = $('#chand'), SW = Math.round(1200 * CAM.k), SH = Math.round(540 * CAM.k);
  h.innerHTML = `<div class="cam"><div class="camstrip" id="camStrip" style="width:${SW}px;height:${SH}px"><canvas id="camPano" width="${SW}" height="${SH}"></canvas><div id="camFrame"></div></div>
    <div class="campv"><canvas id="camPv" width="192" height="144"></canvas><span id="camLab"></span></div><button class="btn warm" id="camGo">給爸爸看</button></div>`;
  $('#camPano').getContext('2d').drawImage(C.pano, CAM.x0, CAM.y0, 1200, 540, 0, 0, SW, SH);
  const strip = $('#camStrip'), fw = tune.cam_frame, fh = fw * 0.75;
  const draw = () => {
    C.camFrame.x = Math.min(Math.max(C.camFrame.x, fw / 2), SW - fw / 2); C.camFrame.y = Math.min(Math.max(C.camFrame.y, fh / 2), SH - fh / 2);
    const f = $('#camFrame'); if (!f) return;
    f.style.cssText = `left:${C.camFrame.x - fw / 2}px;top:${C.camFrame.y - fh / 2}px;width:${fw}px;height:${fh}px`;
    const pv = $('#camPv').getContext('2d'), rx = CAM.x0 + (C.camFrame.x - fw / 2) / CAM.k, ry = CAM.y0 + (C.camFrame.y - fh / 2) / CAM.k;
    pv.drawImage(C.pano, rx, ry, fw / CAM.k, fh / CAM.k, 0, 0, 192, 144);
    const o = camTarget(); $('#camLab').textContent = o ? `鏡頭裡：${o.name}` : '鏡頭裡：（沒拍到什麼）';
  };
  const at = e => { const r = strip.getBoundingClientRect(); C.camFrame.x = (e.clientX - r.left) / VIEW.s; C.camFrame.y = (e.clientY - r.top) / VIEW.s; draw(); };
  strip.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); at(e); SFX.click();
    const mv = ev => at(ev), up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  });
  $('#camGo').onclick = () => {
    if (C.busy) return;
    const o = camTarget(), L = curLine();
    if (!o) { toastConf(ST.confront.camEmpty); return; }
    if (o.clue) playCard(o.clue); else wrongCard(null, L, o.name);
  };
  draw();
}
function afterWrong() {
  const C = state.conf; if (!C) return;
  if (C.open <= 0) { C.busy = false; openPauseSpace(true); return; }
  const A = ST.confront.dadAside, reword = () => { C.busy = false; toastConf(A && ST.confront.reword ? ST.family + ST.confront.reword : `${ST.family}換了個說法。這句話底下，${A ? '她' : '他'}想說的可能是什麼？`, true); };
  if (A) { C.asideN = ((C.asideN || 0) + 1) % A.length; confWait(reword); toastConf(A[C.asideN], true); } // 家人的旁白也要點了才過
  else reword();
}
function rightCard(L) {
  const C = state.conf; C.busy = true; setDoor(+1); C.heroFace = 'calm';
  events.push({ type: 'door', open: C.open });
  heroSays(L.hero);
  confWait(() => {
    C.dadFace = 'soft'; typeInto($('#btext'), L.soft); $('#bkw').innerHTML = ''; $('#bslots').innerHTML = '';
    confWait(() => {
      C.busy = false; C.dadFace = 'neutral';
      if (L.key) { finalReveal(); return; }
      C.i++; showDadLine();
    });
  });
}
function confAction(a) {
  const C = state.conf, L = curLine(); if (C.busy) return;
  if (a === 'listen') {
    if (C.listened) { toastConf(ST.confront.listenOnce); return; }
    C.listened = true; SFX.page(); typeInto($('#bmore'), '……' + L.more);
    heroSays(`（先不急著回話，讓${ST.family}把話說完）`);
    if (isTable()) confWait(() => { C.busy = false; if (!state.conf || curLine() !== L) return; $('#bkw').innerHTML = L.keys.map(k => `<span class="kw">${k}</span>`).join(''); if (!RM()) gs.from('#bkw .kw', { scale: 0.5, opacity: 0, stagger: 0.12, duration: 0.35, ease: 'back.out(2)' }); toastConf(ST.confront.pushTip); });
  }
  if (a === 'skill') {
    if (!state.room.hasMirror) { toastConf('還沒學會「傾聽之鏡」。點亮第一扇窗就會學會。'); return; }
    if (C.skillLeft <= 0) { toastConf('這一場的傾聽之鏡已經用過了。'); return; }
    C.skillLeft--; renderSkill(); SFX.learn();
    const u = $('#bunder'); u.classList.remove('hide'); u.innerHTML = `${ICON.mirror.replace('viewBox="0 0 48 48"', 'viewBox="0 0 48 48" width="20" height="20" style="vertical-align:-4px"')} 底下的意思：${L.under} <span class="maybe">可能</span>`;
    if (!RM()) gs.fromTo(u, { opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0px)', duration: 0.8 });
  }
}
function finalReveal() {
  const C = state.conf; state.mode = 'final'; setMusic('soft');
  $('#herosay').classList.add('hide');
  const fin = ST.confront.finals;
  const html = `<h2>最後，你想怎麼說？</h2><p class="sub">三種說法都沒有好壞。心門現在打開了 ${C.open}/${C.max} 格。</p>
    <div style="display:flex;flex-direction:column;gap:10px;margin-top:12px;width:620px">${fin.map(f => {
      const locked = f.need && C.open < tune.request_needs;
      return `<button class="btn ${locked ? 'lockd' : 'ghost'}" data-f="${f.id}" style="text-align:left;padding:14px 18px" ${locked ? 'data-locked="1"' : ''}>${locked ? ICON.lock.replace('viewBox="0 0 32 32"', 'viewBox="0 0 32 32" width="20" height="20" style="vertical-align:-3px"') : ''} <b>${f.label}</b>：「${f.say}」${locked ? `<br><span class="tip">心門開到 ${tune.request_needs} 格才會出現。這次先不行也沒關係。</span>` : ''}</button>`;
    }).join('')}</div>`;
  const m = openModal(html, { noClose: true });
  m.querySelectorAll('[data-f]').forEach(b => b.onclick = () => {
    if (b.dataset.locked) { SFX.wrong(); shakeEl(b); return; }
    const f = fin.find(x => x.id === b.dataset.f); closeModal(m);
    heroSays(f.say);
    confWait(() => ST.swap ? openSwap(f.ending) : openDadView(f.ending));
  });
}

// ---------------------------------------------------------------------------------------------
// 爸爸「可能」的視角：桌上三樣東西，翻開才看見；隨時可以略過
const DESK_ICON = {
  d1: '<svg viewBox="0 0 64 64"><rect x="20" y="6" width="24" height="52" rx="5" fill="#2C3A6B"/><rect x="23" y="12" width="18" height="36" rx="2" fill="#BFD4FF"/><rect x="26" y="18" width="12" height="3" fill="#2C3A6B"/><rect x="26" y="25" width="9" height="2" fill="#5A6280"/><circle cx="32" cy="53" r="2" fill="#BFD4FF"/></svg>',
  d2: '<svg viewBox="0 0 64 64"><circle cx="20" cy="34" r="11" fill="#EEF4FF" stroke="#6B4A2B" stroke-width="3"/><circle cx="44" cy="34" r="11" fill="#EEF4FF" stroke="#6B4A2B" stroke-width="3"/><path d="M31 32 q1 -3 2 0" stroke="#6B4A2B" stroke-width="3" fill="none"/><path d="M9 32 L4 26 M55 32 L60 26" stroke="#6B4A2B" stroke-width="3"/></svg>',
  d3: '<svg viewBox="0 0 64 64"><rect x="8" y="10" width="48" height="44" fill="#F7EFD9" stroke="#B5862D" stroke-width="2" transform="rotate(-5 32 32)"/><rect x="14" y="16" width="36" height="26" fill="#9B6BC8" transform="rotate(-5 32 32)"/><circle cx="30" cy="30" r="6" fill="#F2C9A0" transform="rotate(-5 32 32)"/><rect x="36" y="30" width="8" height="10" fill="#C9A8F0" transform="rotate(-5 32 32)"/></svg>',
};
function openDadView(ending) {
  const V = ST.dadView, seen = new Set();
  $('#conf').classList.add('hide'); $('#herosay') && $('#herosay').classList.add('hide');
  const html = `<div style="width:760px"><h2>${V.title}</h2><p class="sub">${V.sub}</p>
    <div class="desk">${V.items.map(it => `<button class="dcard" data-d="${it.id}"><div class="dfront">${it.icon || DESK_ICON[it.id]}<b>${it.name}</b></div><div class="dback"><p>${it.text}</p><span class="maybe">可能</span></div></button>`).join('')}</div>
    <p class="sub" id="dDone" style="visibility:hidden">${V.done}</p>
    <div class="row"><button class="btn warm hide" id="dNext">繼續</button><button class="btn ghost" id="dSkip">略過</button></div></div>`;
  const m = openModal(html, { noClose: true });
  const go = () => { closeModal(m); endStory(ending); };
  m.querySelector('#dSkip').onclick = go;
  m.querySelector('#dNext').onclick = go;
  if (!RM()) gs.from(m.querySelectorAll('.dcard'), { y: 30, opacity: 0, stagger: 0.15, duration: 0.5, ease: 'back.out(1.6)', delay: 0.2 });
  m.querySelectorAll('.dcard').forEach(c => c.onclick = () => {
    if (seen.has(c.dataset.d)) return;
    seen.add(c.dataset.d); SFX.page();
    if (RM()) c.classList.add('dflip');
    else gs.to(c, { rotateY: 90, duration: 0.22, ease: 'power1.in', onComplete: () => { c.classList.add('dflip'); gs.fromTo(c, { rotateY: -90 }, { rotateY: 0, duration: 0.3, ease: 'back.out(1.4)' }); } });
    if (seen.size === V.items.length) {
      m.querySelector('#dDone').style.visibility = 'visible';
      m.querySelector('#dNext').classList.remove('hide'); m.querySelector('#dSkip').classList.add('hide');
    }
  });
}

// ---------------------------------------------------------------------------------------------
// 暫停空間（心門關到 0，或自己按暫停）：不是失敗
function openPauseSpace(forced) {
  const C = state.conf;
  const m = openModal(`<div style="display:flex;gap:22px;align-items:center;max-width:720px"><div style="width:150px;flex:none">${ICON.cat}</div><div>
    <h2>暫停空間</h2><p>${forced ? ST.confront.pauseCat : '先到旁邊坐一下。想停多久都可以。'}</p><p class="sub">深呼吸。剛剛那些感覺，都是正常的。</p>
    <div class="row"><button class="btn warm" id="pBack">${C ? '回去再談' : '回去再試'}</button><button class="btn ghost" id="pStop">今天先到這裡</button></div></div></div>`, { noClose: forced, onClose: () => {} });
  m.querySelector('#pBack').onclick = () => { closeModal(m); if (C && forced) startConfront(true); };
  m.querySelector('#pStop').onclick = () => { closeModal(m); endStory('blank'); };
}

// ---------------------------------------------------------------------------------------------
// 結局、回顧、亮燈、學會能力
function endStory(key) {
  const E = ST.endings[key];
  $('#conf').classList.add('hide'); $('#herosay') && $('#herosay').classList.add('hide');
  state.mode = 'room'; setMusic('end');
  const first = !prog.lit[SID], ends = endingsOf(SID);
  if (!ends.includes(key)) ends.push(key);
  (prog.lastEnd || (prog.lastEnd = {}))[SID] = key; // 全破演出用：每扇窗顯示最後一次的結局
  if (!state.usedHint && !state.replay) prog.noHintBy[SID] = true;
  prog.lit[SID] = true; if (state.room.boardDone) prog.doneBy[SID] = true; saveProg();
  state.firstLight = first;
  // 零用錢：第一次看完任何一種結局都一樣給（不和選擇掛勾）
  const allowId = `${SID}_allow`, allow = !prog.got.includes(allowId);
  if (allow) prog.got.push(allowId);
  const allowHTML = allow ? `<p class="allow">${ICON.coin.replace('viewBox="0 0 32 32"', 'viewBox="0 0 32 32" width="22" height="22" style="vertical-align:-5px"')} ${E.allowance.replace('{n}', ST.allowanceAmount)}</p>` : '';
  const art = `<div class="ending-art"><canvas width="760" height="170" style="width:100%;height:100%"></canvas></div>`;
  const swapHTML = state.swapSent && E.swap ? `<p style="color:#5A6280">${E.swap.replace('{s}', state.swapSent)}</p>` : '';
  const m = openModal(`<div style="width:780px">${art}<p class="sub" style="margin-top:12px">結局</p><h2>${E.name}</h2><p>${E.text}</p><p style="color:#5A6280">${E.dad}</p>${swapHTML}${allowHTML}<p class="sub">三種結局沒有好壞，都留下了修復的可能。（已看過 ${ends.length}/3 種）</p><button class="btn warm" id="eNext">回顧</button></div>`, { noClose: true });
  const c2 = m.querySelector('canvas').getContext('2d');
  withCtx(c2, () => {
    if (typeof ENDING_ART !== 'undefined' && ENDING_ART[SID]) { ENDING_ART[SID](key, c2); return; } // 劇情自己的結局插圖
    c2.fillStyle = key === 'blank' ? '#2C3A6B' : '#1B2547'; c2.fillRect(0, 0, 760, 170);
    if (key === 'crack') { c2.fillStyle = '#FFE7AE'; c2.fillRect(360, 20, 40, 150); glow(380, 90, 160, 0.4); drawHero(300, 160, 0.7, 1, 0, 'calm'); drawFam(460, 160, 0.7, -1, 'soft'); }
    if (key === 'lamps') { [[200, '#FFD27A'], [560, '#FFD27A']].forEach(([x, cc]) => { c2.fillStyle = '#34457A'; c2.fillRect(x - 70, 30, 140, 140); c2.fillStyle = cc; c2.fillRect(x - 30, 60, 60, 50); glow(x, 85, 90, 0.35); }); drawHero(200, 165, 0.45, 1, 0, 'calm'); drawFam(560, 165, 0.45, -1, 'neutral'); }
    if (key === 'blank') { c2.fillStyle = '#F7EFD9'; c2.save(); c2.translate(380, 90); c2.rotate(-0.06); c2.fillRect(-120, -60, 240, 120); c2.fillStyle = '#C9C2B0'; for (let i = 0; i < 5; i++) c2.fillRect(-100, -40 + i * 18, 200 - i * 20, 4); c2.restore(); c2.fillStyle = '#FFFFFF'; c2.fillRect(600, 110, 30, 40); c2.fillStyle = '#F2E6CC'; c2.fillRect(603, 116, 24, 30); glow(615, 100, 50, 0.3); }
  });
  if (allow) setTimeout(() => { const el = m.querySelector('.allow'); const r = el.getBoundingClientRect(), [x, y] = toLogical(r.left + 20, r.top + r.height / 2); addMoney(ST.allowanceAmount, null, x, y); }, RM() ? 0 : 900);
  m.querySelector('#eNext').onclick = () => { closeModal(m); openReview(key); };
}
function openReview(key) {
  const R = ST.review;
  const mono = state.emotions.length ? state.emotions.map(id => { const e = ST.emotions.find(x => x.id === id); return `<p>「${e.line}」<span class="sub">（${e.name}）</span></p>`; }).join('') : '<p class="sub">（這次沒有選情緒卡）</p>';
  const pages = [
    `<h2>回顧 1／4：阿澄的內心獨白</h2>${mono}`,
    `<h2>回顧 2／4：${ST.family}「可能」的心聲</h2>${R.voices.map(v => `<p>${v.replace('（這是一種可能）', '')}<span class="maybe">這是一種可能</span></p>`).join('')}<p class="sub">理解不等於同意，也不等於原諒。</p>`,
    `<h2>回顧 3／4：反思三問</h2><p class="sub">可以略過。寫下的字不會傳到任何地方。</p>${R.questions.map((q, i) => `<p style="margin-bottom:2px"><b>${i + 1}. ${q}</b></p><textarea id="rq${i}" placeholder="想到什麼就寫什麼"></textarea>`).join('')}`,
    `<h2>回顧 4／4：沒寄出的信</h2><p class="sub">${R.letterPrompt}</p><textarea id="letter" style="height:120px" placeholder="${ST.letterTo || '爸，'}"></textarea>`,
  ];
  let i = 0;
  const m = openModal(`<div style="width:720px" id="rv"></div><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn ghost" id="rvSkip">略過</button><button class="btn warm" id="rvNext">下一頁</button></div>`, { noClose: true });
  const show = () => { m.querySelector('#rv').innerHTML = pages[i]; m.querySelector('#rvNext').textContent = i === pages.length - 1 ? '回到小城' : '下一頁'; m.querySelector('#rvSkip').style.visibility = i >= 2 ? 'visible' : 'hidden'; SFX.page(); };
  const next = () => {
    if (i === 3) { const t = m.querySelector('#letter').value.trim(); if (t) { prog.letters.push({ to: `${ST.family}（劇情 ${ST.no}）`, text: t }); saveProg(); } }
    i++; if (i >= pages.length) { closeModal(m); returnToTown(); return; } show();
  };
  m.querySelector('#rvNext').onclick = next; m.querySelector('#rvSkip').onclick = () => { if (i === 3) { closeModal(m); returnToTown(); } else { i++; show(); } };
  show();
}
function returnToTown() {
  fadeThen(() => {
    state.mode = 'town'; state.conf = null; $('#conf').classList.add('hide'); $('#cnext').classList.add('hide'); setMusic('town');
    const T = state.town, b = T.buildings.find(x => x.id === SID);
    T.p.gx = b.gx + b.w / 2; T.p.gy = 1.4; T.cat.gx = T.p.gx - 0.8; T.cat.gy = 1.8; state.camInit = false;
    refreshTown();
    if (state.firstLight) { T.spread[SID] = 0; T.litAmt[SID] = 0; setTimeout(() => SFX.chime(), 300); }
    else catSoft('窗還亮著。可以再進去看看其他結局。');
    buildTools(); buildSkills();
  }, 0.7, { from: irisRoom(), to: irisTown });
}
function onLightDone() {
  if (!state.firstLight) return;
  state.firstLight = false; refreshTown();
  if (!prog.skills.includes('mirror')) setTimeout(openLearn, 400);
  else if (allLit() && !prog.finaleSeen) setTimeout(playFinale, 900);
}
function openLearn() {
  prog.skills.push('mirror'); saveProg(); state.room.hasMirror = true; buildSkills(); SFX.learn();
  const m = openModal(`<div class="learn"><p class="sub">第一扇窗亮了</p><h2 style="font-size:32px">習得新技能：傾聽之鏡</h2><div id="lm">${ICON.mirror}</div>
    <p><b>在房間裡</b>：照向物品，看見上面隱藏的字。</p><p><b>在對質時</b>：每場可用 ${tune.skill_uses} 次，看見家人某一句話底下的意思。</p>
    <p class="sub">回到劇情 ${ST.no} 的房間，${ST.seal.where}好像藏著什麼。</p><button class="btn warm" id="lok">好</button></div>`, { noClose: true });
  if (!RM()) gs.fromTo(m.querySelector('#lm'), { scale: 0, rotation: -180 }, { scale: 1, rotation: 0, duration: 1, ease: 'back.out(1.8)' });
  m.querySelector('#lok').onclick = () => { closeModal(m); if (allLit() && !prog.finaleSeen) { setTimeout(playFinale, 600); return; } catSay(`回房間試試傾聽之鏡吧。<small>走到劇情 ${ST.no} 的門口按 Enter。</small>`, 6); };
}

// ---------------------------------------------------------------------------------------------
// 寵物美容館：洗澡（搓泡泡 → 沖水 → 吹乾）→ 選配件。洗澡要錢；只換已經有的配件不用錢。
function accPrice(a) { return tune[a.price]; }
function openSalon() {
  const C = CITYD.salon;
  const m = openModal(`<div style="width:660px;display:flex;gap:20px;align-items:center"><div style="width:120px;flex:none">${ICON.cat}</div><div>
    <h2>${C.title}</h2><p>${C.greet}</p>
    <div class="row"><button class="btn warm" id="sWash">${C.washLabel}（${tune.wash_price} 元）</button><button class="btn ghost" id="sAcc">${C.accLabel}</button><button class="btn ghost" id="sLeave">${C.leave}</button></div>
    <p class="sub" id="sMsg">錢包：${prog.money} 元</p></div></div>`);
  m.querySelector('#sWash').onclick = () => {
    if (prog.money < tune.wash_price) { m.querySelector('#sMsg').textContent = C.notEnough.replace('{n}', tune.wash_price - prog.money); SFX.wrong(); shakeEl(m.querySelector('#sWash')); return; }
    addMoney(-tune.wash_price); closeModal(m); startSalon(0);
  };
  m.querySelector('#sAcc').onclick = () => { closeModal(m); startSalon(3); };
  m.querySelector('#sLeave').onclick = () => closeModal(m);
}
/** 點在貓身上（含一點邊） */
function salonCatHit(x, y, pad = 0) {
  const [bx, by, brx, bry] = SALON_CAT.body, [hx, hy, hr] = SALON_CAT.head;
  return ((x - bx) / (brx + pad)) ** 2 + ((y - by) / (bry + pad)) ** 2 <= 1 || Math.hypot(x - hx, y - hy) <= hr + pad;
}
function startSalon(step) {
  const C = CITYD.salon, TOOLS = ['brush', 'shower', 'dryer', null];
  const S = { step, bubbles: [], wet: 0, fluff: 0, fx: [], tool: TOOLS[step], px: null, py: null, down: false, shake: 0, reduce: RM(), acc: 0, total: 0, popped: 0, lastSfx: 0, ending: false };
  const savedAcc = prog.catAcc;
  CAT_ACC = step < 3 ? null : prog.catAcc; // 洗澡時先拿下配件
  const m = openModal(`<div style="width:900px">
    <div class="sbar">${C.steps.map((n, i) => `<span class="spill" data-i="${i}">${i + 1}　${n}</span>`).join('')}<span class="stip" id="sTip"></span></div>
    <canvas id="sCan" width="900" height="460"></canvas>
    <div class="sprog" id="sProg"><div></div></div>
    <div class="saccs hide" id="sAccs"></div>
    <div class="row" style="justify-content:space-between;align-items:center"><span class="scat" id="sCat"></span><span><button class="btn warm hide" id="sDone">${C.done}</button><button class="btn ghost" id="sExit">${C.exit}</button></span></div></div>`, { noClose: true });
  const can = m.querySelector('#sCan'), cctx = can.getContext('2d');
  const catLine = s => { const el = m.querySelector('#sCat'); el.textContent = s; if (!RM()) gs.fromTo(el, { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: 0.25 }); };
  const setProg = k => { m.querySelector('#sProg div').style.width = `${Math.round(Math.min(1, k) * 100)}%`; };
  function showStep() {
    m.querySelectorAll('.spill').forEach(p => { const i = +p.dataset.i; p.classList.toggle('on', i === S.step); p.classList.toggle('done', i < S.step || (step === 3 && i < 3)); });
    m.querySelector('#sTip').textContent = C.tips[S.step];
    S.tool = TOOLS[S.step]; setProg(0);
    m.querySelector('#sProg').classList.toggle('hide', S.step === 3);
    can.style.cursor = S.tool ? 'none' : 'default';
    if (S.step === 3) { CAT_ACC = prog.catAcc; buildAccs(); m.querySelector('#sDone').classList.remove('hide'); }
  }
  function nextStep() {
    S.step++; S.acc = 0; SFX.chime();
    if (S.step === 2) { S.shake = 1; catLine(C.catLines.shake); gs.to(S, { shake: 0, duration: D(0.9) }); }
    else if (S.step === 3) catLine(C.catLines.dry[1]);
    showStep();
  }
  function buildAccs() {
    const box = m.querySelector('#sAccs'); box.classList.remove('hide');
    const btn = (id, name, sub) => `<button class="acc ${prog.catAcc === id ? 'on' : ''}" data-a="${id || ''}"><canvas width="96" height="80"></canvas><b>${name}</b><span>${sub}</span></button>`;
    box.innerHTML = btn(null, C.none, prog.catAcc ? '' : C.wearing) + CITYD.accessories.map(a => btn(a.id, a.name, prog.catAcc === a.id ? C.wearing : prog.owned.includes(a.id) ? C.owned : `${accPrice(a)} 元`)).join('');
    box.querySelectorAll('.acc').forEach(b => {
      const id = b.dataset.a || null, c2 = b.querySelector('canvas').getContext('2d');
      withCtx(c2, () => { const keep = CAT_ACC; CAT_ACC = id; c2.fillStyle = '#FFF3E6'; c2.fillRect(0, 0, 96, 80); drawCat(46, 78, 1.25, 1, 0, true); CAT_ACC = keep; });
      b.onclick = () => {
        SFX.click();
        const a = CITYD.accessories.find(x => x.id === id);
        if (!a || prog.owned.includes(a.id)) { wear(id); return; }
        if (prog.money < accPrice(a)) { catLine(C.notEnough.replace('{n}', accPrice(a) - prog.money)); SFX.wrong(); shakeEl(b); return; }
        askConfirm(C.buyAsk.replace('{name}', a.name).replace('{price}', accPrice(a)), `${a.text}<br><span class="sub">錢包：${prog.money} 元 → ${prog.money - accPrice(a)} 元</span>`, C.buy, () => { prog.owned.push(a.id); addMoney(-accPrice(a)); wear(a.id); });
      };
    });
  }
  function wear(id) {
    prog.catAcc = id; CAT_ACC = id; saveProg(); buildAccs();
    if (id) { S.fx.push({ kind: 'heart', x: SALON_CAT.head[0] + 30, y: SALON_CAT.head[1] - 40, k: 0 }); SFX.bounce(); }
  }
  // 拖曳工具
  const pos = e => { const r = can.getBoundingClientRect(); return [(e.clientX - r.left) * 900 / r.width, (e.clientY - r.top) * 460 / r.height]; };
  can.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); can.setPointerCapture(e.pointerId); S.down = true; [S.px, S.py] = pos(e); });
  can.addEventListener('pointermove', e => {
    const [x, y] = pos(e), dist = S.px == null ? 0 : Math.hypot(x - S.px, y - S.py);
    S.px = x; S.py = y;
    if (S.down && !S.ending) useTool(x, y, dist);
  });
  const up = () => { S.down = false; };
  can.addEventListener('pointerup', up); can.addEventListener('pointercancel', up);
  can.addEventListener('pointerleave', e => { up(); if (e.pointerType === 'mouse') S.px = null; });
  function useTool(x, y, dist) {
    const now = performance.now(), sfxOk = now - S.lastSfx > 90;
    if (S.step === 0 && salonCatHit(x, y)) {
      S.acc += dist;
      while (S.acc > 16 && S.bubbles.length < tune.scrub_bubbles) {
        S.acc -= 16;
        S.bubbles.push({ x: x + (rng() - 0.5) * 40, y: y + (rng() - 0.5) * 30, r: 8 + rng() * 9, pop: 0 });
        if (sfxOk) { SFX.bubble(); S.lastSfx = now; }
        if (S.bubbles.length % 7 === 0) { S.fx.push({ kind: 'heart', x: x + 20, y: y - 20, k: 0 }); catLine(C.catLines.scrub[(S.bubbles.length / 7) % C.catLines.scrub.length | 0]); }
      }
      setProg(S.bubbles.length / tune.scrub_bubbles);
      if (S.bubbles.length >= tune.scrub_bubbles) { S.total = S.bubbles.length; S.popped = 0; nextStep(); catLine(C.catLines.rinse[0]); }
    } else if (S.step === 1) {
      for (const b of S.bubbles) if (!b.pop && Math.hypot(b.x - x, b.y - (y + 30)) < tune.rinse_radius) { b.pop = 0.001; S.popped++; }
      if (sfxOk) { SFX.water(); S.lastSfx = now; }
      S.wet = Math.min(1, S.popped / S.total + 0.2);
      setProg(S.popped / S.total);
      if (S.popped >= S.total) { S.wet = 1; nextStep(); }
    } else if (S.step === 2 && salonCatHit(x, y + 40, 70)) {
      S.wet = Math.max(0, S.wet - dist * tune.dry_rate); S.fluff = 1 - S.wet;
      if (sfxOk) { SFX.dryer(); S.lastSfx = now; }
      if (rng() < 0.04) S.fx.push({ kind: 'note', x: SALON_CAT.head[0] - 60, y: SALON_CAT.head[1] - 30, k: 0 });
      if (rng() < 0.01) catLine(C.catLines.dry[0]);
      setProg(1 - S.wet);
      if (S.wet <= 0) nextStep();
    }
  }
  m.querySelector('#sDone').onclick = () => {
    if (S.ending) return; S.ending = true;
    catLine(C.catLines.done); SFX.learn();
    for (let i = 0; i < 6; i++) S.fx.push({ kind: 'heart', x: SALON_CAT.head[0] - 80 + i * 32, y: SALON_CAT.head[1] - 20 - (i % 2) * 20, k: -i * 0.08 });
    setTimeout(() => { closeModal(m); toast(C.finish); }, RM() ? 300 : 1500);
  };
  m.querySelector('#sExit').onclick = () => { CAT_ACC = prog.catAcc; closeModal(m); if (prog.catAcc === savedAcc && S.step < 3) toast('下次再來洗澡吧。'); };
  // 畫面
  const t0 = performance.now();
  (function loop(now) {
    if (!m.isConnected) { CAT_ACC = prog.catAcc; return; }
    const t = (now - t0) / 1000;
    S.bubbles = S.bubbles.filter(b => { if (b.pop) b.pop += 0.07; return b.pop < 1; });
    S.fx = S.fx.filter(f => (f.k += 0.02) < 1);
    withCtx(cctx, () => { const keep = [camX, camY]; drawSalon(S, t); [camX, camY] = keep; });
    requestAnimationFrame(loop);
  })(t0);
  if (step === 3) S.fluff = 0; else catLine(C.catLines.scrub[0]);
  showStep();
}

// ---------------------------------------------------------------------------------------------
// 封印點：傾聽之鏡照成績單
/** 封印點：拖動鏡子照文件，照到藏起來的字就收進回憶冊。文件內容在 storyN.js 的 seal */
function openSeal() {
  const S = ST.seal, [hx, hy] = S.at;
  const m = openModal(`<h2>傾聽之鏡</h2><p class="sub">拖動鏡子，照一照${S.name0}。</p><div id="sealBox" style="position:relative;width:520px;height:300px;margin:10px auto;background:${S.bg || '#FFFBF2'};border:2px solid #E2D3B5;border-radius:8px;overflow:hidden;touch-action:none">
    ${S.doc}
    <div id="hiddenTxt" style="position:absolute;left:${hx}px;top:${hy}px;font-size:22px;color:#3E4FA0;font-style:italic;opacity:0;z-index:3;pointer-events:none;text-shadow:0 0 8px #fff;white-space:nowrap">${S.hidden}</div>
    <div id="mir" style="position:absolute;left:20px;top:180px;width:120px;height:120px;cursor:grab">${ICON.mirror.replace('viewBox="0 0 48 48"', 'viewBox="0 0 48 48" width="120" height="120"')}</div></div><p id="sealMsg" style="max-width:520px;margin:8px auto 0"></p>`);
  const mir = m.querySelector('#mir'), box = m.querySelector('#sealBox'), ht = m.querySelector('#hiddenTxt'); let found = false;
  const cx = hx + ht.offsetWidth / 2, cy = hy + ht.offsetHeight / 2;
  mir.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    const mv = ev => {
      const r = box.getBoundingClientRect(), x = (ev.clientX - r.left) / VIEW.s - 50, y = (ev.clientY - r.top) / VIEW.s - 50;
      mir.style.left = x + 'px'; mir.style.top = y + 'px';
      const d = Math.hypot(x + 50 - cx, y + 50 - cy), a = Math.max(0, 1 - d / 110); ht.style.opacity = a;
      if (a > 0.75 && !found) { found = true; done(); }
    };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  });
  function done() {
    ht.style.opacity = 1; SFX.chime();
    state.room.sealOpen = true; if (!prog.hidden.includes(S.id)) { prog.hidden.push(S.id); saveProg(); }
    m.querySelector('#sealMsg').innerHTML = `${S.text}<span class="maybe">可能</span><br><span class="sub">收進回憶冊。</span>`;
    refreshTown(); buildTools();
  }
}
function showMemory() { const S = ST.seal; openModal(`<h2>${S.name}</h2><p>${S.text}<span class="maybe">可能</span></p>`); }

// ---------------------------------------------------------------------------------------------
// 提示（三層，不扣分）
function objective() { return LG().objective(state.room); }
function bumpHint(obj) { state.usedHint = true; const t = Math.min(3, (state.hintTier[obj] || 0) + 1); state.hintTier[obj] = t; return t; }
function hintFor(obj) {
  const tier = bumpHint(obj); let s = ST.hints[obj][tier - 1];
  if (s.includes('{where}')) {
    const names = ST.frag.where;
    s = s.replace('{where}', Object.keys(names).filter(k => !state.room.found[k]).map(k => names[k]).join('、'));
    if (tier === 3) state.room.fragHint = true;
  }
  return `${s}<small>提示 ${tier}/3・不扣分</small>`;
}
$('#cat').innerHTML = ICON.cat;
$('#catsay').addEventListener('pointerdown', e => { e.stopPropagation(); catNext(); });
// 對質介面上（對話框、手牌）點一下也算「繼續」；按鈕（先聽完、暫停……）照常
$('#conf').addEventListener('pointerdown', e => { if (e.target.closest('button')) return; if (confContinue()) { e.stopPropagation(); e.preventDefault(); } }, true);
$('#cat').addEventListener('pointerdown', e => {
  e.stopPropagation(); SFX.bounce();
  if (!RM()) gs.fromTo('#cat', { y: -8 }, { y: 0, duration: 0.4, ease: 'bounce.out' });
  if (state.mode === 'room' && !state.replay) catSay(hintFor(objective()), 6);
  else if (state.mode === 'room') catSay(state.room.hasMirror && !state.room.sealOpen ? `點技能欄的鏡子，再點${ST.seal.where}。` : '點門可以再談一次。', 4);
  else if (state.mode === 'town' && state.town.p.gx > 40.7) catSay('前面是小廟，一天可以抽一支籤。<small>籤不好的話，可以綁在籤架上。</small>', 5);
  else if (state.mode === 'town' && state.town.p.gx > CITYD.streetStart) catSay('寵物美容館開著。走到門口按 Enter。<small>洗澡要花錢；只換已經有的配件不用錢。</small>', 5);
  else if (state.mode === 'town') catSay(townHint(), 5);
  else catSay('喵。', 2);
});

/** 小城裡貓的提示：先指還沒亮的窗，再指還沒開的封印點，最後指商店街 */
function townHint() {
  const ids = Object.keys(STORIES), dark = ids.filter(id => !prog.lit[id]);
  const sealed = prog.skills.includes('mirror') ? ids.find(id => prog.lit[id] && !prog.hidden.includes(STORIES[id].seal.id)) : null;
  if (sealed) { const S = STORIES[sealed]; return `回劇情 ${S.no} 的房間，用傾聽之鏡照照${S.seal.where}。${dark.length ? '<small>也可以先去還沒亮的窗。</small>' : ''}`; }
  if (dark.length) return `走到在閃的窗下面，按 Enter 進去。<small>還有 ${dark.length} 扇窗在等你。</small>`;
  if (prog.finaleSeen) return '天亮了，小城醒過來了。<small>可以去商店街、河堤公園逛逛；設定裡可以重看全破演出。</small>';
  return '五扇窗都亮了。你已經做得很好了。<small>往右走，過了阿澄家就是商店街。</small>';
}

// ---------------------------------------------------------------------------------------------
// 上方工具列與技能欄
function buildTools() {
  const n = Object.keys(state.room.clues).length;
  const inRoom = state.mode !== 'town';
  $('#tools').innerHTML = `<button class="tool wallet" id="wallet" data-tool="wallet">${ICON.coin}<b id="wmoney">${prog.money}</b> 元</button><button class="tool" data-tool="book">${ICON.book}收集冊<span class="n">${n}</span></button>
    <button class="tool" data-tool="mail">${ICON.mail}信箱</button><button class="tool" data-tool="help">${ICON.help}求助</button>
    ${inRoom ? `<button class="tool" data-tool="pause">${ICON.bench}暫停</button>` : ''}<button class="tool" data-tool="gear">${ICON.gear}設定</button>`;
  $('#tools').querySelectorAll('.tool').forEach(b => b.addEventListener('pointerdown', e => { e.stopPropagation(); SFX.click(); toolAction(b.dataset.tool); }));
}
function toolAction(id) {
  if (id === 'wallet') {
    const own = CITYD.accessories.filter(a => prog.owned.includes(a.id)).map(a => a.name);
    openModal(`<h2>錢包：${prog.money} 元</h2><p>${CITYD.walletInfo}</p><p class="sub">貓咪的配件：${own.length ? own.join('、') : '還沒有'}</p>`, { style: 'width:560px' });
  }
  if (id === 'book') openBook(state.mode !== 'town' ? SID : null);
  if (id === 'mail') openModal(`<h2>信箱</h2><p class="sub">沒寄出的信，只存在這台電腦。</p>${prog.letters.length ? prog.letters.map(l => `<p style="background:#F7EFD9;border-radius:10px;padding:8px 12px">給${l.to}：${escapeHTML(l.text)}</p>`).join('') : '<p>還沒有信。</p>'}`, { style: 'width:620px' });
  if (id === 'help') openModal(`<h2>需要找人聊聊嗎？</h2><p>這個遊戲不是心理治療。如果你現在很不舒服，可以打給：</p><p style="font-size:22px"><b>1925</b> 安心專線（24 小時）<br><b>1980</b> 張老師專線<br><b>1995</b> 生命線</p><p class="sub">也可以按「暫停」，或今天先到這裡。</p>`);
  if (id === 'pause') { if (state.mode === 'confront') openPauseSpace(false); else openPauseSpace(false); }
  if (id === 'gear') openSettings();
}
/** 暫時切到別的劇情資料（收集冊要畫其他劇情的卡片） */
function withStory(id, fn) { const keep = SID; ST = STORIES[id]; SID = id; try { return fn(); } finally { ST = STORIES[keep]; SID = keep; } }
/** 收集冊：每個劇情一列。正在玩的劇情看房間裡找到哪些；亮過的劇情全部看得到 */
function openBook(cur) {
  const ids = Object.keys(STORIES).filter(id => id === cur || prog.lit[id]);
  const rows = ids.map(id => withStory(id, () => {
    const known = k => id === cur ? state.room.clues[k] : true;
    return `<h3 style="margin:10px 0 4px">劇情 ${ST.no}　${ST.title}</h3><div class="row" style="gap:12px;margin:0 0 6px" data-story="${id}">${ST.clueOrder.map(k => cardHTML(k, { small: true, unknown: !known(k) })).join('')}</div>`;
  })).join('') || '<p class="sub">還沒有線索卡。進到在閃的窗裡找找看。</p>';
  const mem = Object.keys(STORIES).filter(id => prog.hidden.includes(STORIES[id].seal.id)).map(id => { const S = STORIES[id].seal; return `<p>・${S.name}：${S.text}<span class="maybe">可能</span></p>`; }).join('');
  const total = Object.keys(STORIES).length;
  const m = openModal(`<h2>收集冊</h2><p class="sub">點卡片看內容。</p><div style="max-height:min(560px,62vh);overflow:auto">${rows}
    <h2 style="font-size:20px;margin-top:14px">回憶冊</h2>${mem || '<p class="sub">還沒有隱藏回憶。學會能力後，回房間找找發光的封印點。</p>'}<p class="sub">（${prog.hidden.length}/${total}）</p>${parkBookHTML()}</div>`, { style: 'width:860px' });
  m.querySelectorAll('.card[data-card]').forEach(c => c.addEventListener('click', () => withStory(c.parentNode.dataset.story, () => showClue(c.dataset.card))));
}
/** 收集冊裡「河堤公園的小東西」那一段（公園開放後才出現） */
function parkBookHTML() {
  const P = CITYD.park; if (!parkOpen() && !prog.parkItems.length) return '';
  const got = P.items.filter(it => prog.parkItems.includes(it.id));
  const list = P.items.map(it => prog.parkItems.includes(it.id) ? `<p>・<b>${it.name}</b>：${it.text}</p>` : '<p class="sub">・？？？</p>').join('');
  return `<h2 style="font-size:20px;margin-top:14px">${P.bookTitle}</h2>${got.length ? '' : `<p class="sub">${P.bookEmpty}</p>`}${list}<p class="sub">（${got.length}/${P.items.length}）</p>`;
}
/** 錢包加減（n 可以是負的）。x,y 有給時，硬幣從那裡飛進錢包 */
/** 加減零用錢，最少 0、最多 tune.money_max；回傳實際加減了多少 */
function addMoney(n, msg, x, y) {
  const before = prog.money;
  prog.money = Math.max(0, Math.min(Math.max(tune.money_max, before), before + n)); saveProg();
  const got = prog.money - before;
  if (n > 0 && got < n) toast(CITYD.walletFull.replace('{max}', tune.money_max));
  events.push({ type: 'money', n, total: prog.money });
  const w = $('#wmoney'); if (w) w.textContent = prog.money;
  if (n > 0) {
    SFX.coin();
    if (x != null && $('#wallet')) flyIcon(ICON.coin, x, y, '#wallet');
    setTimeout(() => bumpTool('wallet'), RM() ? 0 : 700);
    if (msg) toast(`${ICON.coin.replace('viewBox="0 0 32 32"', 'viewBox="0 0 32 32" width="20" height="20" style="vertical-align:-4px"')} ${msg}`);
  } else bumpTool('wallet');
  return got;
}
function escapeHTML(s) { return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function openSettings() {
  const st = prog.settings;
  const m = openModal(`<h2>設定</h2>
    <p><b>文字大小</b></p><div class="row">${[[1, '標準'], [1.15, '大'], [1.3, '特大']].map(([v, l]) => `<button class="btn ${st.fs === v ? 'warm' : 'ghost'}" data-fs="${v}">${l}</button>`).join('')}</div>
    <p><b>聲音</b></p><div class="row"><button class="btn ${st.sound ? 'warm' : 'ghost'}" id="sOn">開</button><button class="btn ${!st.sound ? 'warm' : 'ghost'}" id="sOff">全部關閉</button></div>
    ${[['music', '音樂'], ['sfx', '音效']].map(([k, l]) => `<label class="vol"><span>${l}</span><input type="range" min="0" max="100" step="5" value="${st[k] == null ? 50 : st[k]}" data-vol="${k}" aria-label="${l}音量" ${st.sound ? '' : 'disabled'}><output>${st[k] == null ? 50 : st[k]}</output></label>`).join('')}
    <p><b>減少動態效果</b> <span class="sub">（預設跟著系統設定）</span></p><div class="row"><button class="btn ${RM() ? 'warm' : 'ghost'}" id="rOn">開</button><button class="btn ${!RM() ? 'warm' : 'ghost'}" id="rOff">關</button></div>
    <p style="margin-top:18px">${prog.finaleSeen ? `<button class="btn ghost" id="sFinale">${CITYD.finale.replay}</button> ` : ''}<button class="btn ghost" id="sReset">清除進度，從頭開始</button></p>`, { style: 'width:560px' });
  const fb = m.querySelector('#sFinale'); if (fb) fb.onclick = () => { closeModal(m); if (state.mode === 'town') playFinale(); else catSay('回到小城再看吧。', 3); };
  m.querySelectorAll('[data-fs]').forEach(b => b.onclick = () => { st.fs = +b.dataset.fs; saveProg(); applySettings(); closeModal(m); openSettings(); });
  m.querySelector('#sOn').onclick = () => { st.sound = true; saveProg(); onMuteChange(); closeModal(m); openSettings(); };
  m.querySelector('#sOff').onclick = () => { st.sound = false; saveProg(); onMuteChange(); closeModal(m); openSettings(); };
  m.querySelectorAll('[data-vol]').forEach(r => {
    r.oninput = () => { st[r.dataset.vol] = +r.value; r.nextElementSibling.textContent = r.value; onMuteChange(); };
    r.onchange = () => { saveProg(); if (r.dataset.vol === 'sfx') SFX.click(); };
  });
  m.querySelector('#rOn').onclick = () => { st.reduce = true; saveProg(); closeModal(m); openSettings(); };
  m.querySelector('#rOff').onclick = () => { st.reduce = false; saveProg(); closeModal(m); openSettings(); };
  m.querySelector('#sReset').onclick = () => { closeModal(m); askConfirm('清除進度？', '亮起的窗、技能、信箱、結局紀錄、錢包和貓咪的配件都會清掉，沒辦法復原。', '清除', () => { prog = defProg(); CAT_ACC = null; saveProg(); reset(); scene = 'play'; enterPlay(); }); };
}
function applySettings() { document.documentElement.style.setProperty('--fs', prog.settings.fs); }
function buildSkills() {
  const has = prog.skills.includes('mirror'), hasSwap = prog.skills.includes('swap');
  $('#skills').innerHTML = `<span class="lab">技能欄</span>
    <button class="skill ${has ? '' : 'locked'} ${state.selSkill === 'mirror' ? 'sel' : ''}" id="skMirror" aria-label="傾聽之鏡">${has ? ICON.mirror : ICON.lock}</button>
    <button class="skill locked" aria-label="回憶之光（點亮 2 扇窗）">${ICON.lock}</button>
    <button class="skill ${hasSwap ? '' : 'locked'}" aria-label="換位視角">${hasSwap ? ICON.swap : ICON.lock}</button>`;
  $('#skills').querySelectorAll('.skill').forEach((b, i) => b.addEventListener('pointerdown', e => {
    e.stopPropagation(); SFX.click();
    if (i === 0 && has) {
      if (state.mode !== 'room') { toast('傾聽之鏡：照向物品，看見上面隱藏的字。對質時每場可用 1 次。'); return; }
      state.selSkill = state.selSkill === 'mirror' ? null : 'mirror'; buildSkills();
      if (state.selSkill) catSay('鏡子準備好了。點想照的東西。', 3);
    } else if (i === 2 && hasSwap) toast('換位視角：用家人的角度，看見他們「可能」的樣子。在劇情 5 的對質之後使用。');
    else toast(['傾聽之鏡：點亮 1 扇窗後學會', '回憶之光：點亮 2 扇窗後學會', '換位視角：在劇情 5 學會'][i]);
  }));
}
function clearSkill() { if (state.selSkill) { state.selSkill = null; buildSkills(); } }

// ---------------------------------------------------------------------------------------------
// 每一幀：依模式顯示介面
let lastUIKey = '';
function syncUI() {
  const play = scene === 'play' || scene === 'pause';
  const m = state.mode;
  const inKart = m === 'town' && typeof kartWhere === 'function' && kartWhere(state.town.p), driving = m === 'town' && !!state.town.kart;
  const inPark = m === 'town' && !inKart && state.town.p.gy > CITYD.park.gateGy + 0.5, onStreet = m === 'town' && !inPark && !inKart && state.town.p.gx > CITYD.streetStart;
  const key = [play, m, state.dialog ? 1 : 0, Object.keys(prog.lit).length, onStreet ? 1 : inPark ? 2 : inKart ? 3 : 0, SID, prog.parkItems.length, driving ? 1 : 0].join('|');
  if (key !== lastUIKey) {
    lastUIKey = key;
    $('#hud').classList.toggle('hide', !play);
    $('#skills').classList.toggle('hide', !play || !(m === 'town' || m === 'room') || driving); // 開車時下方換成卡丁車的面板
    if (typeof kartHudSync === 'function') kartHudSync(play && driving);
    $('#inv').classList.toggle('hide', !play || m !== 'room');
    $('#catbox').classList.toggle('hide', !play || !(m === 'town' || m === 'room'));
    if (!play) { $('#dialog').classList.add('hide'); $('#conf').classList.add('hide'); }
    const lit = Object.keys(prog.lit).length;
    $('#where').innerHTML = m === 'town' ? (inKart ? kartWhereHTML(driving) : inPark ? `${CITYD.park.name} <span class="tag">${CITYD.park.whereTag.replace('{n}', prog.parkItems.length).replace('{max}', CITYD.park.items.length)}</span>` : onStreet ? `商店街 <span class="tag">美容館・電玩店營業中</span>` : `城市大廳 <span class="tag">亮著的窗 ${lit}/5</span>`) : `劇情 ${ST.no}　${ST.title}${m === 'confront' || m === 'final' ? ' <span class="tag">再談一次</span>' : ''}`;
    if (play) buildTools();
  }
  if (state.dialog) renderDialog(false);
  if (typeof kartFrame === 'function') kartFrame(); // 開車面板的秒數與集氣、暫停時讓引擎安靜
}

// ---------------------------------------------------------------------------------------------
// 全破演出：五扇窗都亮了 → 鏡頭一扇一扇看過去 → 天亮、居民出門 → 阿澄家的第 6 扇窗亮起 → 「天亮了」與名單
function allLit() { return Object.keys(STORIES).every(id => prog.lit[id]); }
const FIN_HOME = Object.assign({ id: 'home', gy0: -4, w: 3, d: 3, lit: [0, 1, 0, 0, 0, 1, 0], tank: false, story: true, storyRow: 2, colL: '#2E3D70' }, CITYD.finale.home);
/** 鏡頭要看某棟樓的故事之窗時的 camX／camY */
function finCamAt(b) {
  const wx = (b.gx + b.w / 2 - (b.gy0 + b.d)) * ISO.hw, wy = (b.gx + b.w / 2 + b.gy0 + b.d) * ISO.hh - (70 + b.storyRow * 36 + 11);
  return [wx - W / 2, wy - H * 0.42];
}
function finFill(t, id) {
  const S = STORIES[id], B = S.board, end = (prog.lastEnd && prog.lastEnd[id]) || endingsOf(id).slice(-1)[0];
  return t.replace('{need}', B.q1.solution).replace('{worry}', B.q2.solution).replace('{family}', S.family).replace('{ending}', end && S.endings[end] ? S.endings[end].name : '');
}
function playFinale() {
  if (state.finale || state.mode !== 'town') return;
  const T = state.town, F = CITYD.finale, rm = RM();
  const ids = Object.keys(STORIES), blds = ids.map(id => T.buildings.find(b => b.id === id)); // 從劇情 1 往右，看完五扇窗，最後到劇情 5 右邊的阿澄家
  // 鏡頭路線：劇情 1 的窗 → 阿澄家的窗，一鏡到底。PAN0～PAN1 之間慢起步、等速、慢停下
  const PAN0 = 3, PAN1 = 36, A0 = finCamAt(blds[0]), A = [A0[0] - 2 * ISO.hw, A0[1] - 2 * ISO.hh], B = finCamAt(FIN_HOME); // 從劇情 1 左邊一點出發，開場那句說完才經過第一扇窗
  const fin = state.finale = { t: 0, cam: A.slice(), A, B, PAN0, PAN1, day: 3.4, home: 0, focus: null, folks: [], cues: [] };
  camX = A[0]; camY = A[1];
  state.busy = true; T.target = null; T.path = []; setMusic('end');
  T.p.gx = FIN_HOME.gx + 0.6; T.p.gy = 0.9; T.p.dir = 1; T.cat.gx = T.p.gx - 0.8; T.cat.gy = 1.5; T.cat.dir = 1; // 阿澄和貓咪在自己家門口，最後才看到
  document.body.classList.add('finale');
  $('#ui').insertAdjacentHTML('beforeend', `<div id="fin"><div class="fin-bar top"></div><div class="fin-bar bot"></div>
    <div class="fin-cap" id="finCap"></div><button class="btn ghost fin-skip" id="finSkip">${F.skip}</button>
    <div class="fin-card hide" id="finCard"><h1>${F.title}</h1><p>${F.sub}</p><div class="fin-credits">${F.credits.map(c => `<span>${c}</span>`).join('')}</div><button class="btn warm" id="finDone">${F.done}</button></div></div>`);
  const cap = $('#finCap');
  const at = (sec, fn) => fin.cues.push({ sec, fn }); // 照遊戲時間觸發（和鏡頭同一個時鐘）
  const fadeIn = el => gs.fromTo(el, { opacity: 0, y: rm ? 0 : 6 }, { opacity: 1, y: 0, duration: D(1.2), ease: 'sine.out' });
  let capId = 0; // 每段字幕一個編號：淡出時只收自己那段，不會蓋到下一段
  const caption = h => { gs.killTweensOf(cap); cap.innerHTML = `<b>${h}</b>`; cap.style.opacity = 1; fadeIn(cap.firstChild); return ++capId; };
  const addLine = html => { const el = document.createElement('p'); el.innerHTML = html; cap.append(el); fadeIn(el); };
  const clear = id => { if (id == null || id === capId) gs.to(cap, { opacity: 0, duration: D(0.9), ease: 'sine.in' }); };
  if (!rm) gs.fromTo('#fin .fin-bar', { scaleY: 0 }, { scaleY: 1, duration: 2, ease: 'sine.inOut' });
  // 開場一句
  let cid;
  at(0.6, () => { cid = caption(F.prologue); });
  at(3.8, () => clear(cid));
  // 鏡頭經過每扇窗的時間：沿路線找鏡頭剛好對準那扇窗的時刻
  const passAt = b => { const x = finCamAt(b)[0]; let best = PAN0, bd = Infinity; for (let t = PAN0; t <= PAN1; t += 0.05) { const d = Math.abs(finPan(fin, t)[0] - x); if (d < bd) { bd = d; best = t; } } return best; };
  blds.forEach((b, i) => {
    const S = STORIES[b.id], tp = Math.max(6, passAt(b));
    const letter = prog.letters.filter(l => l.to.includes(`（劇情 ${S.no}）`)).slice(-1)[0];
    const line = letter ? F.letterLine.replace('{to}', S.family).replace('{text}', letter.text) : finFill(F.windowLine, b.id);
    let id;
    at(tp - 2, () => { fin.focus = b.id; fin.pulse = 0; if (rm) fin.cam = finCamAt(b); id = caption(`劇情 ${S.no}　${S.title}`); sfxTone([392, 440, 494, 523, 587][i % 5], 1.4, 'sine', 0.05); });
    at(tp - 0.8, () => addLine(line));
    at(tp + 2.3, () => { clear(id); if (fin.focus === b.id) fin.focus = null; });
    // 居民：鏡頭快到這棟樓時，有人從門口走出來
    at(tp - 3, () => { const looks = CITYD.park.npcs.map(n => n.look); fin.folks.push({ x: b.gx + b.w / 2, y: -0.2, tx: b.gx + b.w / 2 + (i % 2 ? -1.4 : 1.6), ty: 1.4 + (i % 3) * 0.7, look: looks[i % looks.length], dir: i % 2 ? 1 : -1, walk: 0, delay: 0 }); });
  });
  // 停在阿澄家：第 6 扇窗慢慢亮起，阿澄的心聲
  let hid;
  at(PAN1 - 1.5, () => { if (rm) fin.cam = B.slice(); hid = caption(F.homeLine); });
  at(PAN1 + 0.5, () => { sfxTone(523, 2.4, 'sine', 0.07); sfxTone(659, 2.4, 'sine', 0.05); fin.focus = 'home'; fin.pulse = 0; if (rm) fin.home = 1; else gs.to(fin, { home: 1, duration: 3.5, ease: 'sine.inOut' }); });
  at(PAN1 + 3.5, () => addLine(F.heroLine));
  at(PAN1 + 7.5, () => clear(hid));
  // 天亮了＋名單
  at(PAN1 + 8.5, () => {
    const card = $('#finCard'); card.classList.remove('hide');
    gs.fromTo(card, { opacity: 0 }, { opacity: 1, duration: D(2.2), ease: 'sine.inOut' });
    if (!rm) {
      gs.fromTo('#finCard h1', { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 1.8, delay: 0.8, ease: 'sine.out' });
      gs.fromTo('#finCard > p', { opacity: 0 }, { opacity: 1, duration: 1.4, delay: 2.4 });
      gs.fromTo('#finCard .fin-credits span', { opacity: 0 }, { opacity: 1, duration: 1, delay: 3.8, stagger: 0.7 });
      gs.fromTo('#finDone', { opacity: 0 }, { opacity: 1, duration: 0.8, delay: 6 });
    }
  });
  fin.cues.sort((a, b) => a.sec - b.sec);
  $('#finSkip').onclick = () => endFinale();
  $('#finDone').onclick = () => endFinale();
}
/** 鏡頭在時間 t 的位置：前後各 14% 慢慢加速、減速，中間等速（梯形速度），不會像被拉走 */
function finPan(F, t) {
  const u = Math.min(1, Math.max(0, (t - F.PAN0) / (F.PAN1 - F.PAN0))), a = 0.14, v = 1 / (1 - a);
  const k = u < a ? v * u * u / (2 * a) : u > 1 - a ? 1 - v * (1 - u) * (1 - u) / (2 * a) : v * (u - a / 2);
  return [F.A[0] + (F.B[0] - F.A[0]) * k, F.A[1] + (F.B[1] - F.A[1]) * k, k];
}
function updateFinale(dt) {
  const F = state.finale; F.t += dt; F.pulse = (F.pulse || 0) + dt;
  while (F.cues.length && F.t >= F.cues[0].sec) { F.cues.shift().fn(); if (state.finale !== F) return; }
  const [x, y, k] = finPan(F, F.t);
  if (!RM()) F.cam = [x, y];
  F.day = 3.4 + 1.6 * k; // 天色跟著鏡頭：從破曉一路亮到早晨
  for (const f of F.folks) {
    const dx = f.tx - f.x, dy = f.ty - f.y, L = Math.hypot(dx, dy);
    f.moving = !RM() && L > 0.05;
    if (RM()) { f.x = f.tx; f.y = f.ty; continue; }
    if (f.moving) { const v = Math.min(L, dt * 0.9); f.x += dx / L * v; f.y += dy / L * v; f.walk += dt * 10; f.dir = (dx - dy) >= 0 ? 1 : -1; }
  }
}
function endFinale() {
  const F = state.finale; if (!F) return;
  prog.finaleSeen = true; saveProg();
  state.finale = null; state.busy = false; state.camInit = false;
  document.body.classList.remove('finale');
  const el = $('#fin'); if (el) el.remove();
  setMusic('town');
  catSay('喵。小城醒過來了。想再逛逛就走走吧。', 5);
}
/** 小城裡的全破演出圖層：阿澄家、窗光脈動、出門的居民（drawTown 會呼叫） */
function drawFinaleHome(T) {
  const F = state.finale, a = F ? F.home : prog.finaleSeen ? 1 : 0;
  drawBuilding(FIN_HOME, a, 0);
}
function finaleItems(items, t) {
  const F = state.finale; if (!F) return;
  F.folks.forEach(f => { if (f.delay > 0) return; items.push({ d: f.x + f.y, f: () => { const [x, y] = iso(f.x, f.y); drawFolk(x, y, f.look, t, f.dir, f.moving ? f.walk : 0); } }); });
}
function drawFinaleGlow() {
  const F = state.finale; if (!F || !F.focus) return;
  const home = F.focus === 'home', b = home ? FIN_HOME : state.town.buildings.find(x => x.id === F.focus), z = 70 + b.storyRow * 36 + 11;
  const [cx, cy] = iso(b.gx + b.w / 2, b.gy0 + b.d, z), k = RM() ? 0.6 : 0.5 + 0.5 * Math.sin(F.pulse * 3);
  if (home) { const a = F.home; glow(cx, cy, (120 + 40 * k) * a, (0.45 + 0.2 * k) * a, '255,214,130'); glow(cx, cy, 40 * a, 0.7 * a, '255,246,210'); return; }
  glow(cx, cy, 90 + 30 * k, 0.25 + 0.25 * k);
}

// ---------------------------------------------------------------------------------------------
// 畫布上的點擊與滑過
canvas.addEventListener('pointerdown', e => {
  const [x, y] = toLogical(e.clientX, e.clientY);
  if (scene === 'title') { state.titleClick = true; return; }
  if (scene !== 'play' || state.modalOpen || state.busy) return;
  if (state.dialog) { advanceDialog(); return; }
  if ((state.mode === 'confront' || state.mode === 'final') && confContinue()) return; // 對質：點一下繼續
  // 貓還有話沒說完：點畫面先跳下一句；最後一句就關掉，這一下照常走路／調查
  if ((state.mode === 'town' || state.mode === 'room') && catShowing()) { if (CAT_Q.length) { catNext(); return; } hideCat(); }
  if (state.mode === 'town') townClick(x, y);
  else if (state.mode === 'confront' && isTable()) tablePointer(e, x, y);
  else if (state.mode === 'room') {
    state.room.light = { x, y };
    const s = hotAt(x, y);
    if (s && LG().pointerDown && LG().pointerDown(s, e, x, y)) return;
    roomClick(x, y);
  }
});
/** 物品組合（物件版）：按住爸爸的椅子拖到櫃子前面 */
function startChairDrag(e, sx) {
  const R = state.room, base = chairX(R); let moved = false;
  const mv = ev => {
    const [x] = toLogical(ev.clientX, ev.clientY);
    if (!moved && Math.abs(x - sx) > 8) moved = true;
    if (moved) R.chairDrag = Math.min(Math.max(base + x - sx, 560), 1120);
  };
  const up = () => {
    removeEventListener('pointermove', mv); removeEventListener('pointerup', up);
    if (!moved) { R.chairDrag = null; SFX.click(); goTo('dadchair'); return; }
    if (R.chairDrag > 990) { R.chairMoved = true; SFX.snap(); state.shake = 0.15; catSay('椅子搬到櫃子前面了。站上去，應該搆得到合照。', 4); }
    else { SFX.wrong(); catSay('放在這裡好像沒什麼用。', 2); }
    R.chairDrag = null;
  };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
}
canvas.addEventListener('pointermove', e => {
  if (scene !== 'play' || state.mode !== 'room') return;
  const [x, y] = toLogical(e.clientX, e.clientY);
  state.room.light = { x, y }; // 劇情 1：手電筒跟著游標或手指
  const s = hotAt(x, y);
  state.room.hover = s ? s.id : null; canvas.style.cursor = s ? 'pointer' : 'default';
});
