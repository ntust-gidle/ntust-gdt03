// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「探索 → 變強 → 對質」一整圈玩起來是不是真的在「玩」，而不是在看故事？
// Date: 2026-12-07
// 遊戲邏輯與介面：小城 → 開場 → 情緒卡 → 房間（5 種機關）→ 推理板 → 回合制對質 → 結局 → 回顧
// → 窗戶亮燈 → 學會傾聽之鏡 → 回房間開封印。沒有失敗；心門關到 0 只會進暫停空間。
'use strict';

const S3 = window.STORY3;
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
function defProg() { return { lit: {}, endings: [], hidden: [], skills: [], letters: [], noHint: false, roomDone: false, settings: { fs: 1, sound: true, reduce: null } }; }
let prog = defProg();
function loadProg() {
  try { if (params.get('fresh') === '1') return defProg(); const raw = localStorage.getItem(SAVE_KEY); if (raw) return Object.assign(defProg(), JSON.parse(raw)); } catch (e) { /* 私密視窗等情況 */ }
  return defProg();
}
function saveProg() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(prog)); } catch (e) { /* 沒存到也能玩 */ } }
prog = loadProg();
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
  lock: '<svg viewBox="0 0 32 32"><path d="M10 14 v-4 a6 6 0 0 1 12 0 v4" stroke="#7A7466" stroke-width="3" fill="none"/><rect x="7" y="14" width="18" height="14" rx="3" fill="#7A7466"/></svg>',
  cutter: '<svg viewBox="0 0 40 40"><rect x="8" y="16" width="22" height="9" rx="2" fill="#F2C230" transform="rotate(-30 20 20)"/><path d="M27 9 l8 -5 l-3 8z" fill="#CFD5DC"/></svg>',
  photo: '<svg viewBox="0 0 40 40"><rect x="4" y="8" width="32" height="24" rx="2" fill="#fff" stroke="#8C6A4A" stroke-width="2"/><rect x="7" y="11" width="26" height="15" fill="#BCD9EE"/><circle cx="13" cy="18" r="3" fill="#F2C9A5"/><circle cx="20" cy="17" r="3" fill="#F2C9A5"/><circle cx="27" cy="18" r="3" fill="#F2C9A5"/></svg>',
  frags: '<svg viewBox="0 0 40 40"><path d="M6 10 l14 -3 l3 12 l-15 4z" fill="#EEF2F8" stroke="#7FA3CF" stroke-width="2"/><path d="M20 22 l14 -2 l-1 13 l-12 1z" fill="#EEF2F8" stroke="#7FA3CF" stroke-width="2"/></svg>',
  cat: '<svg viewBox="0 0 80 80"><path d="M14 66 q-10-6-6-20" stroke="#E8A35C" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="38" cy="56" rx="20" ry="18" fill="#E8A35C"/><ellipse cx="44" cy="60" rx="8" ry="12" fill="#FFF3E2"/><circle cx="42" cy="30" r="16" fill="#E8A35C"/><path d="M28 24 l2-16 l9 9z M56 24 l-2-16 l-9 9z" fill="#E8A35C"/><path d="M31 21 l1-8 l5 5z M53 21 l-1-8 l-5 5z" fill="#F2B8A0"/><path d="M33 31 q3-4 6 0 M45 31 q3-4 6 0" stroke="#3A2A1E" stroke-width="2.4" fill="none"/><path d="M40 36 l4 0 l-2 2.5z" fill="#C0605A"/></svg>',
  pause: '<svg viewBox="0 0 32 32"><rect x="8" y="7" width="5" height="18" rx="2" fill="#5A6280"/><rect x="19" y="7" width="5" height="18" rx="2" fill="#5A6280"/></svg>',
  hand: '<svg viewBox="0 0 32 32"><rect x="6" y="7" width="13" height="18" rx="2" fill="#F7EFD9" stroke="#B5862D" stroke-width="2" transform="rotate(-10 12 16)"/><rect x="13" y="7" width="13" height="18" rx="2" fill="#FFF1C8" stroke="#B5862D" stroke-width="2" transform="rotate(8 20 16)"/></svg>',
};
const CLUE_ICON = {
  unsaid: '<svg viewBox="0 0 64 64"><path d="M8 14 h44 a4 4 0 0 1 4 4 v20 a4 4 0 0 1-4 4 h-26 l-10 9 v-9 h-8 a4 4 0 0 1-4-4 v-20 a4 4 0 0 1 4-4z" fill="#fff" stroke="#3B2B25" stroke-width="3"/><circle cx="20" cy="28" r="3" fill="#3B2B25"/><circle cx="30" cy="28" r="3" fill="#3B2B25"/><circle cx="40" cy="28" r="3" fill="#9A9384"/></svg>',
  notes: '<svg viewBox="0 0 64 64"><rect x="6" y="10" width="30" height="40" rx="3" fill="#FFFBF2" stroke="#8C6A4A" stroke-width="3"/><path d="M11 20 h20 M11 28 h20 M11 36 h14" stroke="#C9C2B0" stroke-width="3"/><path d="M44 12 h10 M46 12 v14 l10 22 h-22 l10 -22 v-14" fill="#E8EEF2" stroke="#5A6280" stroke-width="3"/><path d="M39 40 h20 l3 8 h-26z" fill="#5DCAA5"/></svg>',
  redpen: '<svg viewBox="0 0 64 64"><rect x="8" y="8" width="38" height="48" rx="3" fill="#4F7CB8"/><rect x="12" y="12" width="30" height="40" fill="#FFFBF2"/><path d="M16 22 h22 M16 30 h22 M16 38 h22" stroke="#C9C2B0" stroke-width="3"/><ellipse cx="26" cy="30" rx="13" ry="6" stroke="#E8564A" stroke-width="3" fill="none"/><rect x="38" y="34" width="20" height="18" fill="#FFE27A" transform="rotate(8 48 43)"/></svg>',
  journey: '<svg viewBox="0 0 64 64"><rect x="6" y="18" width="30" height="34" fill="#fff" stroke="#8C6A4A" stroke-width="2" transform="rotate(-10 21 35)"/><rect x="18" y="12" width="30" height="34" fill="#fff" stroke="#8C6A4A" stroke-width="2"/><rect x="21" y="15" width="24" height="20" fill="#F8E4B0"/><path d="M33 19 l2 5 5 0-4 3 2 5-5-3-5 3 2-5-4-3 5 0z" fill="#F2C230"/><rect x="28" y="22" width="30" height="34" fill="#fff" stroke="#8C6A4A" stroke-width="2" transform="rotate(10 43 39)"/></svg>',
  flyer: '<svg viewBox="0 0 64 64"><rect x="10" y="8" width="44" height="50" rx="2" fill="#F6E27A" stroke="#B5862D" stroke-width="2"/><text x="32" y="38" font-size="20" font-weight="bold" text-anchor="middle" fill="#C0392B">+30</text><path d="M16 46 h32" stroke="#B5862D" stroke-width="3"/></svg>',
  k_need: '<svg viewBox="0 0 64 64"><path d="M32 54 C10 38 12 18 22 18 c5 0 10 6 10 6 s5-6 10-6 c10 0 12 20-10 36z" fill="#E8786E"/><path d="M26 30 a6 6 0 1 1 10 4 c-2 2-3 3-3 6" stroke="#FFFBF2" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
  k_worry: '<svg viewBox="0 0 64 64"><path d="M10 32 a22 18 0 0 1 44 0z" fill="#5B7FB8"/><path d="M32 14 v-4 M32 32 v16 a4 4 0 0 1-8 0" stroke="#3B2B25" stroke-width="3" fill="none"/><path d="M14 52 l3-6 M26 56 l3-6 M42 54 l3-6" stroke="#85B7EB" stroke-width="3"/></svg>',
};
const EMO_COLOR = { angry: '#E8786E', wronged: '#9B8BD6', sad: '#7FA3CF', disappoint: '#A8A29A', helpless: '#C9B9A2', doubt: '#B5C7A0', irritated: '#F0A35C', numb: '#C7CCD6' };
/** 情緒卡的臉：只用眉毛和嘴巴 */
function emoFace(id) {
  const c = EMO_COLOR[id];
  const brow = { angry: 'M18 22 l10 4 M46 22 l-10 4', wronged: 'M18 24 l10 -3 M46 24 l-10 -3', sad: 'M18 25 l10 -4 M46 25 l-10 -4', disappoint: 'M18 23 h10 M36 23 h10', helpless: 'M18 22 q5 -3 10 0 M36 22 q5 -3 10 0', doubt: 'M18 22 l10 2 M36 20 l10 -2', irritated: 'M18 21 l10 5 M46 21 l-10 5', numb: 'M18 24 h10 M36 24 h10' }[id];
  const mouth = { angry: 'M24 46 q8 -6 16 0', wronged: 'M24 46 q4 -3 8 0 q4 3 8 0', sad: 'M24 47 q8 -7 16 0', disappoint: 'M24 45 h16', helpless: 'M24 44 q8 4 16 -2', doubt: 'M24 45 q6 2 8 0 q4 -2 8 1', irritated: 'M23 45 l4 -2 l4 2 l4 -2 l4 2 l4 -2', numb: 'M26 45 h12' }[id];
  const extra = id === 'sad' ? '<path d="M22 34 q-2 5 0 7" stroke="#5B8BD6" stroke-width="3" fill="none"/>' : id === 'irritated' ? '<path d="M50 12 l4 -4 M54 16 l5 -2" stroke="#C0504A" stroke-width="3"/>' : '';
  return `<svg viewBox="0 0 64 64"><circle cx="32" cy="34" r="24" fill="${c}"/><circle cx="23" cy="31" r="3" fill="#2A1E1A"/><circle cx="41" cy="31" r="3" fill="#2A1E1A"/><path d="${brow}" stroke="#2A1E1A" stroke-width="3" fill="none" stroke-linecap="round"/><path d="${mouth}" stroke="#2A1E1A" stroke-width="3" fill="none" stroke-linecap="round"/>${extra}</svg>`;
}
function clueData(id) { return S3.clues[id] || (id === 'k_need' ? S3.board.keyNeed : id === 'k_worry' ? S3.board.keyWorry : null); }
function cardHTML(id, opts = {}) {
  const c = clueData(id), key = id.startsWith('k_');
  if (opts.unknown) return `<div class="card unknown ${opts.small ? 'small' : ''}"><svg viewBox="0 0 64 64"><rect x="12" y="10" width="40" height="44" rx="6" fill="#D3CDBE"/><path d="M26 26 a6 6 0 1 1 8 6 v4" stroke="#9A9384" stroke-width="4" fill="none"/><circle cx="34" cy="44" r="2.5" fill="#9A9384"/></svg><b>？？？</b><i>還沒找到</i></div>`;
  return `<div class="card ${key ? 'key' : ''} ${opts.small ? 'small' : ''}" data-card="${id}"><span class="kind">${c.kind}</span>${CLUE_ICON[id]}<b>${c.name}</b>${opts.small ? '' : `<i>${c.text}</i>`}</div>`;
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
  s.connect(f).connect(g).connect(audio.out); s.start(t); s.stop(t + dur + 0.02);
}
function sfxTone(...a) { if (prog.settings.sound) tone(...a); }
const SFX = {
  click() { sfxTone(660, 0.06, 'sine', 0.1); },
  bounce() { sfxTone(520, 0.08, 'triangle', 0.16); sfxTone(780, 0.09, 'triangle', 0.12, 0.06); },
  unlock() { noise(0.06, 0.5, 2500); sfxTone(1400, 0.05, 'square', 0.08, 0.02); sfxTone(220, 0.14, 'triangle', 0.2, 0.05); },
  wrong() { sfxTone(180, 0.12, 'sine', 0.22); sfxTone(140, 0.16, 'sine', 0.22, 0.13); },
  card() { noise(0.25, 0.25, 800, 0, 4000); sfxTone(880, 0.12, 'sine', 0.1, 0.15); sfxTone(1175, 0.18, 'sine', 0.08, 0.22); },
  snap() { sfxTone(1046, 0.08, 'triangle', 0.16); noise(0.03, 0.3, 3000); },
  chime() { [523, 659, 784, 1046].forEach((f, i) => sfxTone(f, 0.6, 'sine', 0.13, i * 0.09)); },
  open() { [392, 494, 587, 784].forEach((f, i) => sfxTone(f, 0.8, 'triangle', 0.11, i * 0.06)); },
  close() { sfxTone(196, 0.3, 'sawtooth', 0.05); sfxTone(147, 0.5, 'sine', 0.2, 0.06); },
  learn() { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => sfxTone(f, 0.7, 'triangle', 0.12, i * 0.1)); },
  lock() { noise(0.05, 0.6, 1600); sfxTone(110, 0.3, 'square', 0.12, 0.02); noise(0.08, 0.4, 900, 0.12); },
  step(i) { sfxTone(i % 2 ? 210 : 190, 0.04, 'sine', 0.05); },
  page() { noise(0.18, 0.2, 1500, 0, 600); },
  thump(v) { sfxTone(72, 0.18, 'sine', 0.18 * v); },
};
const MUS = { nodes: null, mode: 'town', level: 0, beat: 0 };
const CHORDS = { town: [196, 246.9, 293.7, 370], room: [174.6, 220, 261.6, 329.6], board: [174.6, 220, 261.6, 349.2], confront: [146.8, 220, 261.6, 349.2], soft: [196, 246.9, 293.7, 392], end: [261.6, 329.6, 392, 523.3], quiet: [130.8, 196, 261.6, 329.6] };
function onAudioStart() { musicStart(); }
function onMuteChange() { if (MUS.nodes && audio) MUS.nodes.g.gain.setTargetAtTime(musicGain(), audio.ac.currentTime, 0.3); }
function musicGain() { return (muted || !prog.settings.sound) ? 0 : tune.music_volume * 0.09 * (1 + MUS.level * 0.35); }
function musicStart() {
  if (!audio || MUS.nodes) return;
  const ac = audio.ac, g = ac.createGain(), f = ac.createBiquadFilter();
  g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 700; f.Q.value = 0.7;
  f.connect(g).connect(audio.out);
  const oscs = CHORDS.town.map((fr, i) => { const o = ac.createOscillator(), og = ac.createGain(); o.type = i % 2 ? 'sine' : 'triangle'; o.frequency.value = fr; o.detune.value = (i - 1.5) * 4; og.gain.value = 0.25; o.connect(og).connect(f); o.start(); return o; });
  MUS.nodes = { g, f, oscs };
  setMusic(MUS.mode, MUS.level);
}
function setMusic(mode, level = 0) {
  MUS.mode = mode; MUS.level = level;
  if (!MUS.nodes || !audio) return;
  const t = audio.ac.currentTime, ch = CHORDS[mode] || CHORDS.town;
  MUS.nodes.oscs.forEach((o, i) => o.frequency.setTargetAtTime(ch[i] * (mode === 'confront' ? 1 + level * 0.015 : 1), t, 0.6));
  MUS.nodes.f.frequency.setTargetAtTime(mode === 'confront' ? 700 + level * 450 : mode === 'board' ? 1100 : 750, t, 0.8);
  MUS.nodes.g.gain.setTargetAtTime(musicGain(), t, 0.6);
}
function musicStep() { // 推理時加節奏、對質時心跳漸強（依步數，不依真實時間）
  if (!audio) return;
  MUS.beat++;
  if (MUS.mode === 'board' && MUS.beat % 30 === 0) sfxTone(MUS.beat % 120 === 0 ? 392 : 294, 0.08, 'sine', 0.04);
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
      B('story1', 0.5, 190, '劇情 1', false, [1, 0, 0, 0, 1, 0, 0], true, '#2C3A6B'),
      B('story2', 5, 230, '劇情 2', false, [0, 0, 1, 0, 0, 0, 1, 0], false, '#33406F'),
      B('story3', 9.5, 260, '劇情 3', true, [0, 1, 0, 0, 0, 1, 0, 0, 0], true, '#2E3D70'),
      B('story4', 14, 210, '劇情 4', false, [0, 0, 0, 1, 0, 0], false, '#2C3A6B'),
      B('story5', 18.5, 240, '劇情 5', false, [1, 0, 0, 0, 0, 0, 1], true, '#33406F'),
    ],
    props: [
      { kind: 'lamp', gx: 3.2, gy: 4.6 }, { kind: 'lamp', gx: 8.2, gy: 4.6 }, { kind: 'lamp', gx: 13.2, gy: 4.6 }, { kind: 'lamp', gx: 18.2, gy: 4.6 },
      { kind: 'tree', gx: 5.6, gy: 5.3 }, { kind: 'tree', gx: 10.8, gy: 5.4 }, { kind: 'tree', gx: 15.8, gy: 5.3 }, { kind: 'tree', gx: 21, gy: 5.3 }, { kind: 'tree', gx: 0.6, gy: 5.2 },
      { kind: 'bench', gx: 6.2, gy: 4.2 }, { kind: 'bench', gx: 16.4, gy: 4.2 },
    ],
    p: { gx: 4, gy: 2.4, dir: 1, moving: false, walk: 0 },
    cat: { gx: 3.2, gy: 2.8, dir: 1, moving: false, walk: 0 },
    target: null, pendingDoor: null, nearDoor: null,
    litAmt: {}, spread: {}, lift: 0, stars: [false, false, false], stepCount: 0,
  };
}
function makeRoom(solved = false) {
  const mess = [3, 0, 4, 1, 2];
  const R = {
    hero: { x: 380, tx: 380, dir: 1, moving: false, walk: 0 }, cat: { x: 250, dir: 1, moving: false, walk: 0 },
    dadAlpha: solved ? 0 : 1, dadFace: 'neutral', heroFace: 'calm', locked: solved, doorReady: solved, steam: true, lampOn: true,
    hasPhoto: solved, photoSeen: solved, calendarSeen: solved, cabinetOpen: solved, chairMoved: solved, chairDrag: null, trashTip: solved ? 1 : 0, heroLift: 0, lockShake2: 0, found: {}, frags: 0, bookSolved: solved, wallSolved: solved,
    wallMess: mess, clues: {}, reportOpen: prog.hidden.includes('report'), hasMirror: prog.skills.includes('mirror'),
    hover: null, ping: null, fragHint: false, boardDone: solved, inv: [], pending: null, lockShake: 0,
  };
  if (solved) { ['sill', 'chair', 'table', 'trash', 'cabinet'].forEach(k => R.found[k] = true); ['unsaid', 'notes', 'redpen', 'journey', 'flyer'].forEach(k => R.clues[k] = true); R.inv = [{ id: 'photo' }]; }
  return R;
}
function newState() {
  return { t: 0, score: 0, gained: '', mode: 'town', town: makeTown(), room: makeRoom(), conf: null, dialog: null, modalOpen: 0, selItem: null, selSkill: null,
    usedHint: false, hintTier: {}, emotions: [], shake: 0, titleClick: false, replay: false, firstLight: false };
}
function enterPlay() {
  applySettings();
  state.mode = 'town';
  refreshTown();
  catSay('喵。那扇在閃的窗，好像在等你。<small>點地面就能走過去，也可以用方向鍵。</small>', 6);
  setMusic('town');
  buildTools(); buildSkills();
}
function refreshTown() {
  const T = state.town;
  T.buildings.forEach(b => { if (prog.lit[b.id] && T.spread[b.id] == null) { T.litAmt[b.id] = 1; T.spread[b.id] = 1; } });
  T.stars = [prog.hidden.includes('report'), prog.noHint, new Set(prog.endings).size >= 3];
}

// ---------------------------------------------------------------------------------------------
// 主迴圈（由 index.html 的固定步長呼叫）
function gameUpdate(dt) {
  musicStep();
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 3);
  if (state.dialog) updateDialog(dt);
  if (state.toastT > 0) { state.toastT -= dt; if (state.toastT <= 0) $('#toast').classList.add('hide'); }
  if (state.catT > 0) { state.catT -= dt; if (state.catT <= 0) $('#catsay').classList.add('hide'); }
  if (state.mode === 'town') updateTown(dt);
  else if (['room', 'intro', 'emotion'].includes(state.mode)) updateRoom(dt);
  if (state.mode === 'room' && !state.modalOpen && !state.dialog) roomKeys();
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
  const p = state.town.p, sx = (p.gx - p.gy) * ISO.hw, sy = (p.gx + p.gy) * ISO.hh;
  const tx = Math.min(Math.max(sx - W / 2, -300), 1140 - W), ty = Math.min(Math.max(sy - 430, -360), -60);
  camX += (tx - camX) * 0.12; camY += (ty - camY) * 0.12;
  if (!state.camInit) { camX = tx; camY = ty; state.camInit = true; }
}
function doorPoint(b) { return [b.gx + b.w / 2, -0.55]; }
function updateTown(dt) {
  const T = state.town, p = T.p;
  // 亮燈動畫
  for (const b of T.buildings) if (T.spread[b.id] != null && T.spread[b.id] < 1) {
    T.spread[b.id] = Math.min(1, T.spread[b.id] + dt / tune.window_glow_time);
    T.litAmt[b.id] = Math.min(1, T.spread[b.id] * 2);
    if (T.spread[b.id] >= 1) onLightDone();
  }
  let lit = 0; for (const b of T.buildings) lit += T.litAmt[b.id] || 0;
  T.lift = lit * tune.night_lift_per_window;
  if (state.modalOpen || state.dialog || state.busy) { p.moving = false; T.cat.moving = false; return; }
  // 方向鍵：照螢幕方向走
  let sx = 0, sy = 0;
  if (down.has('ArrowRight') || down.has('KeyD')) sx += 1; if (down.has('ArrowLeft') || down.has('KeyA')) sx -= 1;
  if (down.has('ArrowDown') || down.has('KeyS')) sy += 1; if (down.has('ArrowUp') || down.has('KeyW')) sy -= 1;
  let vx = 0, vy = 0;
  if (sx || sy) { T.target = null; T.pendingDoor = null; vx = (sx / ISO.hw + sy / ISO.hh * 0.5) / 2 * ISO.hw; vy = (sy / ISO.hh * 0.5 - sx / ISO.hw) / 2 * ISO.hw; }
  else if (T.target) { vx = T.target[0] - p.gx; vy = T.target[1] - p.gy; }
  const len = Math.hypot(vx, vy);
  if (len > 0.05) {
    const sp = tune.town_walk_speed * dt, k = Math.min(sp, T.target && !(sx || sy) ? len : sp) / len;
    p.gx += vx * k; p.gy += vy * k; p.moving = true; p.walk += dt * 11;
    const screenDx = (vx - vy); if (Math.abs(screenDx) > 0.01) p.dir = screenDx > 0 ? 1 : -1;
    T.stepCount++; if (T.stepCount % 16 === 0) SFX.step(T.stepCount / 16);
  } else {
    p.moving = false;
    if (T.target) { T.target = null; if (T.pendingDoor) { const b = T.pendingDoor; T.pendingDoor = null; tryDoor(b); } }
  }
  p.gx = Math.min(Math.max(p.gx, -1.2), 23.6); p.gy = Math.min(Math.max(p.gy, -0.75), 4.2);
  // 貓跟在後面
  const c = T.cat, dx = p.gx - c.gx, dy = p.gy - c.gy, d = Math.hypot(dx, dy);
  if (d > tune.cat_follow_gap) { const sp = tune.town_walk_speed * 0.95 * dt; c.gx += dx / d * Math.min(sp, d - tune.cat_follow_gap); c.gy += dy / d * Math.min(sp, d - tune.cat_follow_gap); c.moving = true; c.walk += dt * 12; c.dir = (dx - dy) > 0 ? 1 : -1; }
  else c.moving = false;
  // 靠近門
  T.nearDoor = null;
  for (const b of T.buildings) { const [dgx, dgy] = doorPoint(b); if (Math.hypot(p.gx - dgx, p.gy - dgy) < tune.door_reach) T.nearDoor = b; }
  if (T.nearDoor && (pressed('Enter') || pressed('Space'))) tryDoor(T.nearDoor);
}
function townClick(x, y) {
  const T = state.town;
  // 點到門附近：走過去再進門
  for (const b of T.buildings) {
    const [dgx, dgy] = doorPoint(b), [dx, dy] = iso(dgx, dgy + 0.5);
    if (Math.abs(x - dx) < 40 && y > dy - 110 && y < dy + 20) {
      T.target = [dgx, dgy]; T.pendingDoor = b; SFX.click();
      if (Math.hypot(T.p.gx - dgx, T.p.gy - dgy) < 0.2) { T.target = null; T.pendingDoor = null; tryDoor(b); }
      return;
    }
  }
  const [gx, gy] = screenToGrid(x, y);
  T.target = [Math.min(Math.max(gx, -1.2), 23.6), Math.min(Math.max(gy, -0.75), 4.2)]; T.pendingDoor = null;
}
function tryDoor(b) {
  if (!b.story) { toast(`${b.label}的窗之後開放。`); SFX.wrong(); return; }
  SFX.open(); enterStory();
}

// ---------------------------------------------------------------------------------------------
// 進入劇情
function fadeThen(fn, dur = 0.5) {
  state.busy = true;
  const f = $('#fade');
  gs.to(f, { opacity: 1, duration: D(dur), onComplete: () => { fn(); gs.to(f, { opacity: 0, duration: D(dur), onComplete: () => { state.busy = false; } }); } });
}
function enterStory() {
  fadeThen(() => {
    hideCat();
    if (prog.roomDone) {
      state.replay = true; state.room = makeRoom(true); state.mode = 'room'; state.usedHint = true;
      setMusic('room'); buildInv();
      setTimeout(() => catSay(state.room.hasMirror && !state.room.reportOpen ? '學會了「傾聽之鏡」，房間裡好像有什麼不一樣了。<small>冰箱上的成績單在發光。點技能欄的鏡子，再點它。</small>' : '房間還是老樣子。點門可以再談一次，看看不一樣的結局。', 8), 600);
    } else {
      state.replay = false; state.room = makeRoom(false); state.mode = 'intro'; state.usedHint = false; state.hintTier = {};
      setMusic('quiet');
      setTimeout(() => say(S3.intro, afterIntro), 500);
    }
  });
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
    <div style="display:grid;grid-template-columns:repeat(4,118px);justify-content:center;margin:16px auto;gap:14px;width:600px">${S3.emotions.map(e => `<button class="emo" data-e="${e.id}">${emoFace(e.id)}<span>${e.name}</span></button>`).join('')}</div>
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
    const lines = picks.map(id => { const e = S3.emotions.find(x => x.id === id); return { who: '阿澄（心裡）', text: `（${e.name}）${e.line}` }; });
    if (picks.length === 2) lines.push({ who: '阿澄（心裡）', text: S3.mixedLine });
    lines.push({ who: '', text: '先看看這個房間吧。也許藏著那句話沒說完的部分。' });
    say(lines, startRoom);
  });
}
function startRoom() {
  state.mode = 'room'; setMusic('room'); buildInv();
  const R = state.room; R.heroFace = 'calm';
  catSay('喵……<small>（貓抬頭看著櫃子上方那張合照）點物品，阿澄會走過去調查。</small>', 7);
  pingAt(1063, 146);
}

// ---------------------------------------------------------------------------------------------
// 房間
function updateRoom(dt) {
  const R = state.room, h = R.hero;
  if (R.ping) { R.ping.k += dt * 1.6; if (R.ping.k >= 1) R.ping = null; }
  const dx = h.tx - h.x;
  if (Math.abs(dx) > 2) {
    const sp = tune.room_walk_speed * dt; h.x += Math.sign(dx) * Math.min(sp, Math.abs(dx)); h.dir = Math.sign(dx); h.moving = true; h.walk += dt * 12;
    if (Math.floor(h.walk / Math.PI) !== Math.floor((h.walk - dt * 12) / Math.PI)) SFX.step(Math.floor(h.walk));
  } else if (h.moving) { h.moving = false; if (R.pending) { const p = R.pending; R.pending = null; interact(p.id, p.item); } }
  // 貓
  const c = R.cat, goal = h.x - 90 * h.dir, cd = goal - c.x;
  if (Math.abs(cd) > 30) { c.x += Math.sign(cd) * Math.min(tune.room_walk_speed * 0.9 * dt, Math.abs(cd)); c.moving = true; c.walk += dt * 12; c.dir = Math.sign(cd); }
  else { c.moving = false; c.dir = h.x > c.x ? 1 : -1; }
}
function roomKeys() {
  const h = state.room.hero;
  if (down.has('ArrowRight') || down.has('KeyD')) { h.tx = Math.min(1180, h.x + 30); state.room.pending = null; }
  if (down.has('ArrowLeft') || down.has('KeyA')) { h.tx = Math.max(120, h.x - 30); state.room.pending = null; }
  if (pressed('Enter') || pressed('Space')) { // 調查最近的物件
    let best = null, bd = 1e9;
    for (const s of HOTSPOTS) { if (!hotVisible(s)) continue; const d = Math.abs(s.walk - h.x); if (d < bd) { bd = d; best = s; } }
    if (best && bd < 140) goTo(best.id);
  }
}
function hotVisible(s) {
  const R = state.room;
  if (s.frag) return !R.found[s.id.slice(5)];
  if (s.id === 'flyer') return !R.clues.flyer;
  if (s.id === 'dadchair') return !R.chairMoved;
  return true;
}
function syncChairHot() { const s = HOTSPOTS.find(o => o.id === 'dadchair'), cx = chairX(state.room); s.x = cx - 35; s.walk = cx - 60; }
function hotAt(x, y) {
  syncChairHot();
  for (let i = HOTSPOTS.length - 1; i >= 0; i--) { const s = HOTSPOTS[i]; if (!hotVisible(s)) continue; const pad = s.frag ? 10 : 0; if (x >= s.x - pad && x <= s.x + s.w + pad && y >= s.y - pad && y <= s.y + s.h + pad) return s; }
  return null;
}
function goTo(id, item) {
  syncChairHot();
  const s = HOTSPOTS.find(o => o.id === id), R = state.room;
  R.hero.tx = s.walk; R.pending = { id, item };
  if (Math.abs(R.hero.x - s.walk) <= 2) { R.pending = null; interact(id, item); }
}
function roomClick(x, y) {
  const R = state.room, s = hotAt(x, y);
  if (s) { SFX.click(); goTo(s.id, state.selItem); return; }
  if (y > 520 && y < 680) { R.hero.tx = Math.min(Math.max(x, 120), 1180); R.pending = null; }
}
function pingAt(x, y) { state.room.ping = { x, y, k: 0 }; }
function interact(id, item) {
  const R = state.room, L = S3.look;
  const h = HOTSPOTS.find(o => o.id === id); pingAt(h.x + h.w / 2, h.y + h.h / 2); SFX.bounce();
  if (state.selSkill && id !== 'report') { catSay('鏡子照了照……這裡好像沒有藏著什麼。', 3); clearSkill(); return; }
  if (item) { combine(item, id); return; }
  if (id.startsWith('frag_')) { findFrag(id.slice(5), h); return; }
  switch (id) {
    case 'door':
      if (R.boardDone) { askConfirm('再談一次？', '回到餐桌，和爸爸再談一次。', '再談一次', startConfront); }
      else if (R.doorReady) { catSay(L.doorReady, 3); setTimeout(openBoard, 400); }
      else { catSay(L.door + `<small>線索 ${mainClueCount()}/3</small>`, 3); SFX.wrong(); }
      break;
    case 'bag': catSay(L.bag, 3); break;
    case 'cabinet': R.cabinetOpen ? catSay(L.cabinetOpen, 2) : openLock(); break;
    case 'calendar': openCalendar(); break;
    case 'frame':
      if (R.hasPhoto) catSay(L.frameOpen, 2);
      else if (R.chairMoved) takePhoto();
      else { catSay(L.frame, 3); SFX.wrong(); }
      break;
    case 'book':
      if (R.bookSolved) showClue('redpen');
      else if (R.frags < S3.puzzles.fragments) catSay(L.book + `<small>${L.bookNeed}（${R.frags}/${S3.puzzles.fragments}）</small>`, 4);
      else openPuzzle();
      break;
    case 'wall': R.wallSolved ? openWallView() : openSort(); break;
    case 'flyer': giveClue('flyer', 768, 418); break;
    case 'trash':
      if (!R.found.trash) { SFX.thump(1); gs.to(R, { trashTip: 1, duration: D(0.5), ease: 'bounce.out', onComplete: () => findFrag('trash', h) }); }
      else catSay(L.trash, 2);
      break;
    case 'window': catSay(L.window, 3); break;
    case 'dadchair': catSay(R.chairMoved ? '椅子已經搬到櫃子前面了。' : L.chairDrag + '<small>按住椅子拖曳。</small>', 3); break;
    case 'report':
      if (R.reportOpen) showMemory('report');
      else if (state.selSkill === 'mirror') { clearSkill(); openSeal(); }
      else if (R.hasMirror) catSay('也許可以用技能欄的「傾聽之鏡」照照看。', 4);
      else catSay(L.sealed, 4);
      break;
  }
}
function combine(item, id) {
  const R = state.room; clearSel();
  if (item === 'photo') { if (id === 'cabinet') { openLock(); return; } if (id === 'calendar') { openCalendar(); return; } openPhoto(); return; }
  if (item === 'frags' && id === 'book') { R.frags >= S3.puzzles.fragments ? openPuzzle() : catSay(`碎片還不夠（${R.frags}/${S3.puzzles.fragments}）。`, 3); return; }
  catSay('好像對不上。換個地方試試？', 2);
}
function findFrag(key, h) {
  const R = state.room; if (R.found[key]) return;
  R.found[key] = true; R.frags++; SFX.snap();
  addItem('frags', h);
  catSay(`找到手冊碎片（${R.frags}/${S3.puzzles.fragments}）。` + (R.frags >= S3.puzzles.fragments ? '<small>齊了！點桌上的手冊拼回去。</small>' : ''), 3);
  if (R.frags >= S3.puzzles.fragments) R.fragHint = false;
}
/** 站上椅子拿下高處的合照 */
function takePhoto() {
  const R = state.room; state.busy = true;
  gs.to(R, { heroLift: 62, duration: D(0.35), ease: 'power2.out', onComplete: () => {
    R.hasPhoto = true; SFX.snap(); addItem('photo', HOTSPOTS.find(o => o.id === 'frame'));
    catSay(S3.look.frameChair + '<small>點背包裡的合照，仔細看看。</small>', 5);
    gs.to(R, { heroLift: 0, duration: D(0.35), delay: D(0.3), ease: 'power2.in', onComplete: () => { state.busy = false; } });
  } });
}
/** 家裡的月曆：好幾個標記，只有一個和合照對得上 */
function openCalendar() {
  const C = S3.puzzles.calendar, R = state.room; R.calendarSeen = true;
  const cells = [];
  ['日', '一', '二', '三', '四', '五', '六'].forEach(d => cells.push(`<div style="font-weight:bold;color:#8A5A1E;text-align:center">${d}</div>`));
  for (let i = 0; i < C.firstWeekday; i++) cells.push('<div></div>');
  for (let d = 1; d <= C.days; d++) {
    const mk = C.marks.find(m => m.day === d);
    cells.push(`<div style="height:62px;border:1px solid #E2D3B5;border-radius:6px;padding:3px 5px;position:relative;background:#fff"><span style="font-size:15px">${d}</span>${mk ? `<div style="position:absolute;inset:0;border:2.5px solid ${mk.color};border-radius:50%;margin:4px 8px;opacity:.75"></div><div style="font-size:${mk.small ? 13 : 15}px;color:${mk.color};font-weight:bold;text-align:center;font-family:'Kaiti TC','BiauKai',serif">${mk.text}</div>` : ''}</div>`);
  }
  openModal(`<h2>2026 年 10 月</h2><p class="sub">${S3.look.calendar}</p><div style="display:grid;grid-template-columns:repeat(7,78px);gap:5px;margin-top:8px">${cells.join('')}</div>`, { style: 'width:620px' });
  if (R.photoSeen && !R.cabinetOpen) setTimeout(() => catSay('好多縮寫……哪一個跟合照有關？', 3), 500);
}
function mainClueCount() { const c = state.room.clues; return ['notes', 'redpen', 'journey'].filter(k => c[k]).length; }

// ---------------------------------------------------------------------------------------------
// 背包
const ITEM_NAME = { photo: '社團合照', frags: '手冊碎片' };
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
  inv.innerHTML = `<span class="lab">背包</span>` + (R.inv.length ? R.inv.map(i => `<div class="item" data-item="${i.id}">${ICON[i.id]}<span>${ITEM_NAME[i.id]}</span>${i.id === 'frags' ? `<span class="cnt">${R.frags}/${S3.puzzles.fragments}</span>` : ''}</div>`).join('') : '<span class="lab" style="opacity:.6">（空的）</span>');
  inv.querySelectorAll('.item').forEach(el => makeDraggable(el, {
    onClick() {
      const id = el.dataset.item;
      if (id === 'photo') { openPhoto(); return; }
      if (state.selItem === id) { clearSel(); return; }
      clearSel(); state.selItem = id; el.classList.add('sel'); SFX.click();
      catSay(`拿著${ITEM_NAME[id]}。點房間裡的東西試試看。`, 3);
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
  back.innerHTML = `<div class="modal ${opts.cls || ''}" style="${opts.style || ''}">${opts.noClose ? '' : '<button class="x" aria-label="關閉">×</button>'}${html}</div>`;
  back._close = opts.onClose; back._noClose = !!opts.noClose;
  $('#modal').append(back); state.modalOpen++;
  const m = back.firstElementChild;
  if (!opts.noClose) back.querySelector('.x').addEventListener('click', () => { SFX.click(); closeModal(back); });
  gs.fromTo(m, { scale: RM() ? 1 : 0.85, opacity: 0 }, { scale: 1, opacity: 1, duration: D(0.35), ease: 'back.out(1.6)' });
  back.addEventListener('pointerdown', e => e.stopPropagation());
  return back;
}
function closeModal(back) {
  if (!back || !back.parentNode) return;
  state.modalOpen = Math.max(0, state.modalOpen - 1);
  const cb = back._close; back.remove(); cb && cb();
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
function catSay(msg, t = 4) {
  const box = $('#catsay'); box.innerHTML = msg; box.classList.remove('hide'); state.catT = t + msg.length * 0.02;
  gs.fromTo(box, { scale: RM() ? 1 : 0.9 }, { scale: 1, duration: D(0.25), transformOrigin: '100% 100%' });
}
function hideCat() { $('#catsay').classList.add('hide'); state.catT = 0; }

// ---------------------------------------------------------------------------------------------
// 線索卡：翻面後飛進收集冊
function giveClue(id, x, y) {
  const R = state.room; if (R.clues[id]) { showClue(id); return; }
  R.clues[id] = true; state.score = Object.keys(R.clues).length; events.push({ type: 'clue', id });
  buildTools();
  whenFree(() => flyClue(id, x, y));
  if (['notes', 'redpen', 'journey'].every(k => R.clues[k]) && !R.doorReady) {
    R.doorReady = true;
    setTimeout(() => whenFree(() => { catSay('三張線索都到手了！門上的鎖在發光。<small>點左邊的門，打開推理板。</small>', 6); SFX.chime(); }), 2400);
  }
}
function flyClue(id, x, y) {
  SFX.card();
  const wrap = document.createElement('div'); wrap.style.cssText = `position:absolute;left:${W / 2 - 110}px;top:${H / 2 - 150}px;width:220px;perspective:800px;pointer-events:none;z-index:40`;
  wrap.innerHTML = `<div style="transform-style:preserve-3d">${cardHTML(id)}</div>`;
  const card = wrap.querySelector('.card'); card.style.width = '220px'; card.style.minHeight = '280px';
  card.querySelector('svg').style.width = '110px'; card.querySelector('svg').style.height = '110px';
  $('#fx').append(wrap);
  const target = toolPos('book');
  const tl = gs.timeline();
  if (RM()) { tl.to(wrap, { opacity: 1, duration: 0.01 }).to(wrap, { opacity: 0, duration: 0.15, delay: 1.4, onComplete: () => wrap.remove() }); }
  else {
    gs.set(wrap, { x: x - W / 2, y: y - H / 2, scale: 0.2, rotationY: 180, opacity: 0 });
    tl.to(wrap, { x: 0, y: 0, scale: 1, rotationY: 0, opacity: 1, duration: 0.7, ease: 'back.out(1.4)' })
      .to(wrap, { x: target[0] - W / 2, y: target[1] - H / 2, scale: 0.12, opacity: 0.4, rotation: 20, duration: 0.6, delay: 1.3, ease: 'power2.in', onComplete: () => { wrap.remove(); bumpTool('book'); } });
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
function bumpTool(id) { const t = document.querySelector(`[data-tool="${id}"]`); if (t && !RM()) gs.fromTo(t, { scale: 1.25 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' }); }

// ---------------------------------------------------------------------------------------------
// 機關 1：密碼鎖（書包）
function openLock() {
  const n = tune.lock_digits, code = S3.puzzles.lockCode.padStart(n, '0').slice(-n), digits = new Array(n).fill(0);
  const html = `<h2>櫃子的密碼鎖</h2><p class="sub">${n} 位數。我把最重要的筆記鎖在這裡，密碼是一個對我很重要的日子。也可以直接用鍵盤打數字。</p>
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
      setTimeout(() => { closeModal(m); openCabinet(); }, 500);
    } else {
      SFX.wrong(); m.querySelector('#lockErr').textContent = '鎖沒有動。再找找密碼的線索吧。';
      if (!RM()) gs.fromTo(m.querySelector('.lockrow'), { x: -10 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.3)' });
    }
  };
  m.querySelector('#lockTry').onclick = tryIt;
}

function openCabinet() {
  const R = state.room; R.cabinetOpen = true; SFX.open();
  say([{ who: '阿澄（心裡）', text: S3.puzzles.cabinetLine }], () => {
    giveClue('notes', 1068, 400);
    setTimeout(() => findFrag('cabinet', HOTSPOTS.find(o => o.id === 'cabinet')), 2400);
  });
}

// ---------------------------------------------------------------------------------------------
// 翻看合照
function withCtx(c2, fn) { const keep = ctx; ctx = c2; try { fn(); } finally { ctx = keep; } }
function openPhoto() {
  const m = openModal(`<h2>化學實驗社的合照</h2><p class="sub">點照片翻面。</p><div class="flip"><div class="in"><div class="f"><canvas width="400" height="280" style="width:100%;height:100%"></canvas></div><div class="b"><div style="font-size:28px">${S3.puzzles.photoBack}</div><div style="font-size:18px;margin-top:14px;color:#8C6A4A">（沒有寫日期）</div></div></div></div>`);
  const cv = m.querySelector('canvas'), c2 = cv.getContext('2d');
  withCtx(c2, () => { c2.fillStyle = '#BCD9EE'; c2.fillRect(0, 0, 400, 280); c2.fillStyle = '#9FC3E0'; c2.fillRect(0, 180, 400, 100); c2.fillStyle = '#F7EFD9'; c2.fillRect(70, 26, 260, 46); c2.strokeStyle = '#1D9E75'; c2.lineWidth = 3; c2.strokeRect(70, 26, 260, 46); c2.fillStyle = '#1D9E75'; c2.font = `bold 28px ${FONT}`; c2.textAlign = 'center'; c2.fillText(S3.puzzles.photoBanner, 200, 60); drawGroupPhotoMini(200, 170, 4); });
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
const PAGE_SVG = `<svg viewBox="0 0 300 380" width="300" height="380"><rect width="300" height="380" fill="#FFFBF2"/><rect width="300" height="64" fill="#4F7CB8"/><text x="150" y="40" font-size="24" font-weight="bold" fill="#fff" text-anchor="middle">化學系　系所介紹</text>
  <g fill="#C9C2B0"><rect x="24" y="86" width="250" height="8"/><rect x="24" y="104" width="220" height="8"/><rect x="24" y="122" width="236" height="8"/></g>
  <text x="26" y="170" font-size="17" fill="#26304F" font-weight="bold">數學要求</text><text x="26" y="194" font-size="14" fill="#5A6280">微積分、線性代數、物理化學</text>
  <ellipse cx="110" cy="182" rx="98" ry="28" stroke="#E8564A" stroke-width="4" fill="none"/>
  <g fill="#C9C2B0"><rect x="24" y="228" width="250" height="8"/><rect x="24" y="246" width="200" height="8"/></g>
  <text x="26" y="290" font-size="15" fill="#26304F">畢業出路：研究、化工、材料、教職</text>
  <g transform="rotate(6 220 330)"><rect x="160" y="296" width="122" height="70" fill="#FFE27A"/><text x="221" y="326" font-size="14" fill="#5A4410" text-anchor="middle">問問看</text><text x="221" y="348" font-size="14" fill="#5A4410" text-anchor="middle">同事的小孩</text></g></svg>`;
function openPuzzle() {
  const slot = [600, 10];
  const m = openModal(`<h2>拼回科系介紹手冊</h2><p class="sub">把左邊的碎片拖到右邊的框裡，靠近對的位置就會吸住。</p><div class="pz" style="width:920px"><div class="page" style="left:600px"></div></div><div class="err" id="pzMsg"></div>`);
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
    d.innerHTML = `<div class="pc" style="clip-path:polygon(${pts.map(p => `${p[0]}px ${p[1]}px`).join(',')})">${PAGE_SVG}</div>`;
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
    m.querySelector('#pzMsg').innerHTML = '<span style="color:#26304F">拼好了。「數學要求」被紅筆圈起來，旁邊還貼著便利貼……</span>';
    setTimeout(() => { closeModal(m); const R = state.room; R.bookSolved = true; removeItem('frags'); giveClue('redpen', 630, 420); }, 1600);
  }
}

// ---------------------------------------------------------------------------------------------
// 機關 4：時間排序（照片牆）
function openSort() {
  const items = S3.puzzles.timeline.slice(), order = items.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  if (order.every((v, i) => v === i)) order.reverse();
  const slots = new Array(items.length).fill(null);
  const m = openModal(`<h2>把照片照時間排好</h2><p class="sub">從最早到最近。看看制服和身高。拖曳照片到下面的格子（或點照片再點格子）。</p>
    <div class="sortrow" id="pool"></div><div style="text-align:center;color:#B5862D;font-size:15px">最早 ───────────────────────────────▶ 最近</div>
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
      SFX.chime(); m.querySelector('#sortMsg').innerHTML = '<span style="color:#26304F">從小學一路到高中。是真的喜歡，不是一時衝動。</span>';
      setTimeout(() => { closeModal(m); state.room.wallSolved = true; giveClue('journey', 570, 200); }, 1400);
    } else {
      SFX.wrong(); m.querySelector('#sortMsg').textContent = `有 ${right} 張放對了（亮起來的那幾格）。其他的再想想。`;
      m.querySelectorAll('.tslot').forEach((t, i) => { if (slots[i] !== i) { const p = t.querySelector('.photo'); if (p) { pool.append(p); slots[i] = null; } } });
    }
  };
}

/** 照片牆的一張照片：story3.js 的 timeline 有 img 就用真實照片，沒有就用畫的 */
function fillPhoto(box, k, w, h) {
  const it = S3.puzzles.timeline[k];
  if (it.img) { box.innerHTML = `<img src="${it.img}" alt="${it.label}" style="width:${w}px;height:${h}px;object-fit:cover;display:block;pointer-events:none">`; return; }
  box.innerHTML = `<canvas width="${w}" height="${h}" style="width:${w}px;height:${h}px;display:block;pointer-events:none"></canvas>`;
  withCtx(box.firstChild.getContext('2d'), () => drawTimelinePhoto(w / 2, h / 2, Math.min(w / 113, h / 102), k));
}
/** 排好的照片牆：可以重看五張照片，再看線索卡 */
function openWallView() {
  const items = S3.puzzles.timeline;
  const m = openModal(`<h2>一路的興趣</h2><p class="sub">從小學到高中，和化學有關的五個瞬間。</p>
    <div class="row" style="gap:14px;margin:14px 0 6px;flex-wrap:nowrap">${items.map((it, k) => `<div class="photo" style="width:160px;height:auto;cursor:default"><div class="pic" data-k="${k}"></div><span><b>${it.label}</b></span><span style="color:#5A6280">${it.hint}</span></div>`).join('')}</div>
    <div style="text-align:center;color:#B5862D;font-size:15px">最早 ─────────────────────────────────▶ 最近</div>
    <p style="margin-top:12px">${clueData('journey').text}</p><div class="row" style="justify-content:flex-end"><button class="btn ghost" id="wvCard">看線索卡</button></div>`, { style: 'width:940px' });
  m.querySelectorAll('.pic').forEach(b => fillPhoto(b, +b.dataset.k, 146, 132));
  m.querySelector('#wvCard').onclick = () => { closeModal(m); showClue('journey'); };
}

// ---------------------------------------------------------------------------------------------
// 推理板
function openBoard() {
  setMusic('board'); state.mode = 'room';
  const R = state.room, B = S3.board;
  const hand = ['unsaid', 'notes', 'redpen', 'journey', 'flyer'].filter(k => R.clues[k]);
  const pick = { q1: null, q2: null }, slots = { q1: [null, null], q2: [null, null] }, ok = { q1: false, q2: false };
  const qHTML = (q, key, left) => `<div class="q" style="left:${left}px" id="${key}"><h3>${q.ask}${key === 'q2' ? '<span class="maybe">可能</span>' : ''}</h3><div class="chips">${q.answers.map(a => `<button class="chip" data-q="${key}" data-a="${a}">${a}</button>`).join('')}</div><div class="slots">${[0, 1].map(i => `<div class="slot" data-q="${key}" data-s="${i}" data-drop="1">放證據</div>`).join('')}</div></div>`;
  const html = `<div class="board"><h2>推理板</h2><p class="sub" style="color:#E9D6B4;margin:0">每個問題選一個答案，再放上 2 張線索卡當證據。</p>
    <div class="cork">${qHTML(B.q1, 'q1', 20)}${qHTML(B.q2, 'q2', 562)}<svg id="lines" viewBox="0 0 1104 340"></svg></div>
    <div class="hand" id="bhand"></div>
    <div class="bmsg hide" id="bmsg">${ICON.cat}<span></span></div>
    <div class="verdict"><span style="flex:1"></span><button class="btn warm" id="bgo">推理看看</button><button class="btn ghost" id="bhint">問問貓</button></div></div>`;
  const m = openModal(html, { cls: '', style: 'padding:0;background:none;border:0;box-shadow:none', onClose: () => setMusic('room') });
  let selCard = null;
  const handEl = m.querySelector('#bhand');
  function renderHand() {
    const used = [...slots.q1, ...slots.q2];
    handEl.innerHTML = hand.filter(k => !used.includes(k)).map(k => cardHTML(k, { small: true })).join('');
    handEl.querySelectorAll('.card').forEach(c => makeDraggable(c, {
      onClick() { handEl.querySelectorAll('.card').forEach(x => x.classList.remove('sel')); selCard = selCard === c.dataset.card ? null : c.dataset.card; if (selCard) c.classList.add('sel'); SFX.click(); },
      onDrop(x, y, ev) { const s = [...m.querySelectorAll('.slot')].find(t => overEl(t, ev)); if (s) putCard(c.dataset.card, s.dataset.q, +s.dataset.s); },
    }));
  }
  function renderSlots() {
    m.querySelectorAll('.slot').forEach(s => {
      const k = slots[s.dataset.q][+s.dataset.s];
      s.innerHTML = k ? cardHTML(k, { small: true }) : '放證據';
      s.classList.toggle('ok', ok[s.dataset.q]); s.classList.remove('bad');
    });
  }
  function putCard(k, q, i) { if (ok[q]) return; const other = slots[q][1 - i]; if (other === k) slots[q][1 - i] = null; slots[q][i] = k; selCard = null; SFX.snap(); renderSlots(); renderHand(); }
  m.querySelectorAll('.slot').forEach(s => s.addEventListener('click', () => {
    const q = s.dataset.q, i = +s.dataset.s;
    if (ok[q]) return;
    if (selCard) putCard(selCard, q, i); else if (slots[q][i]) { slots[q][i] = null; SFX.click(); renderSlots(); renderHand(); }
  }));
  m.querySelectorAll('.chip').forEach(c => c.addEventListener('click', () => {
    const q = c.dataset.q; if (ok[q]) return;
    pick[q] = c.dataset.a; m.querySelectorAll(`.chip[data-q="${q}"]`).forEach(x => x.classList.toggle('sel', x === c)); SFX.click();
  }));
  function msg(t) { const b = m.querySelector('#bmsg'); b.classList.remove('hide'); b.querySelector('span').innerHTML = t; gs.fromTo(b, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: D(0.25) }); }
  m.querySelector('#bhint').onclick = () => msg(hintFor('board'));
  m.querySelector('#bgo').onclick = () => {
    let anyFail = false;
    for (const q of ['q1', 'q2']) {
      if (ok[q]) continue;
      const Q = B[q], ev = slots[q];
      const slotEls = [...m.querySelectorAll(`.slot[data-q="${q}"]`)];
      if (!pick[q] || ev.some(e => !e)) { msg('每個問題都要選一個答案，再放兩張證據喔。'); anyFail = true; break; }
      const fi = ev.indexOf('flyer');
      if (fi >= 0) { msg(B.mislead); SFX.wrong(); slotEls[fi].classList.add('bad'); shakeEl(slotEls[fi]); setTimeout(() => { slots[q][fi] = null; renderSlots(); renderHand(); }, 900); anyFail = true; break; }
      const evOk = Q.evidence.every(e => ev.includes(e));
      if (!evOk) { const bad = ev.findIndex(e => !Q.evidence.includes(e)); msg(B.notEnough); SFX.wrong(); if (bad >= 0) { slotEls[bad].classList.add('bad'); shakeEl(slotEls[bad]); } anyFail = true; break; }
      if (pick[q] !== Q.solution) { msg(Q.hintWrongAnswer); SFX.wrong(); shakeEl(m.querySelector('#' + q + ' .chips')); anyFail = true; break; }
      ok[q] = true; SFX.snap(); renderSlots();
    }
    if (!anyFail && ok.q1 && ok.q2) success();
    else if (!anyFail) msg('這一題的推論成立了！');
  };
  function success() {
    m.querySelector('#bgo').disabled = true;
    const svg = m.querySelector('#lines'), cork = m.querySelector('.cork').getBoundingClientRect();
    const pt = el => { const r = el.getBoundingClientRect(); return [((r.left + r.width / 2) - cork.left) / VIEW.s, ((r.top + r.height / 2) - cork.top) / VIEW.s]; };
    const paths = [];
    m.querySelector('#bmsg').classList.add('hide');
    for (const q of ['q1', 'q2']) {
      const chip = m.querySelector(`.chip.sel[data-q="${q}"]`), a = pt(chip);
      m.querySelectorAll(`.slot[data-q="${q}"]`).forEach(s => paths.push([pt(s), a]));
      paths.push([a, [552, 330]]);
    }
    svg.innerHTML = paths.map(([a, b]) => `<path d="M${a[0]} ${a[1]} Q ${(a[0] + b[0]) / 2} ${Math.min(a[1], b[1]) - 30} ${b[0]} ${b[1]}" stroke="#FFD27A" stroke-width="5" fill="none" stroke-linecap="round" style="filter:drop-shadow(0 0 6px #FFD27A)"/>`).join('') + '<circle cx="552" cy="330" r="12" fill="#FFD27A"/>';
    svg.querySelectorAll('path').forEach((p, i) => {
      const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
      gs.to(p, { strokeDashoffset: 0, duration: D(0.45), delay: RM() ? 0 : i * 0.3, ease: 'power1.inOut', onComplete: () => sfxTone(523 * Math.pow(1.122, i), 0.25, 'sine', 0.12) });
    });
    setTimeout(() => { SFX.chime(); closeModal(m); R.boardDone = true; openReveal(); }, RM() ? 600 : paths.length * 300 + 1000);
  }
  renderHand(); renderSlots();
}
function shakeEl(el) { if (!RM() && el) gs.fromTo(el, { x: -8 }, { x: 0, duration: 0.45, ease: 'elastic.out(1,0.3)' }); }
function openReveal() {
  const B = S3.board;
  const m = openModal(`<div style="text-align:center;max-width:820px"><p class="sub">推理成立</p><h2 style="font-size:24px">${B.reveal}</h2>
    <p style="font-size:34px;color:#8A5A1E;margin:18px 0" id="rq"></p><span class="maybe">這是一種可能</span>
    <p class="sub" style="margin-top:18px">推理的兩個結論，變成了對質時的關鍵卡：</p><div class="row" style="justify-content:center;gap:24px">${cardHTML('k_need')}${cardHTML('k_worry')}</div>
    <button class="btn warm" id="rgo" style="margin-top:18px">回到餐桌，再談一次</button></div>`, { noClose: true });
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
    hand: ['unsaid', 'notes', 'redpen', 'journey', 'flyer', 'k_need', 'k_worry'].filter(k => R.clues[k] || k.startsWith('k_')),
    dadFace: 'stern', heroFace: 'calm', zoom: 1, panX: 0, pulse: 0, keyPut: [], busy: false, retry,
  };
  const C = state.conf;
  setMusic('confront', 0);
  if (RM()) { C.zoom = tune.confront_zoom; C.panX = 40; } else gs.to(C, { zoom: tune.confront_zoom, panX: 40, duration: 1.2, ease: 'power2.inOut' });
  buildConfrontUI();
  if (retry) setTimeout(() => toastConf(S3.confront.retryLine), 300);
  setTimeout(() => showDadLine(), retry ? 1400 : 900);
}
function curLine() { return S3.confront.lines[state.conf.i]; }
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
  $('#cHint').onclick = () => { const L = curLine(); const tier = bumpHint('confront'); const txt = tier === 3 ? `試試「${L.answer.map(a => clueData(a).name).join('」＋「')}」。` : S3.hints.confront[tier - 1]; toastConf(txt); };
  $('#cPause').onclick = () => openPauseSpace(false);
  renderHand(); renderSkill();
}
function renderSkill() { const C = state.conf, b = $('#cSkill'); if (!b) return; b.classList.toggle('off', C.skillLeft <= 0); $('#cSkillN').textContent = state.room.hasMirror ? `×${C.skillLeft}` : '・未學會'; }
function renderHand() {
  const C = state.conf, h = $('#chand'); if (!h) return;
  h.innerHTML = C.hand.map(k => cardHTML(k, { small: true })).join('');
  h.querySelectorAll('.card').forEach(c => makeDraggable(c, {
    onClick() { if (C.busy) return; h.querySelectorAll('.card').forEach(x => x.classList.remove('sel')); if (C.sel === c.dataset.card) { C.sel = null; return; } C.sel = c.dataset.card; c.classList.add('sel'); SFX.click(); toastConf('點爸爸的話，把卡遞出去。'); },
    onDrop(x, y, ev) { if (overEl($('#bubble'), ev)) playCard(c.dataset.card); },
  }));
  $('#bubble').onclick = () => { if (C.sel) { const k = C.sel; C.sel = null; playCard(k); } };
}
function toastConf(t) { // 對質的提示固定在手牌上方正中，不和爸爸、阿澄的泡泡重疊
  const el = $('#ctip'); if (!el) return; el.innerHTML = t; el.classList.remove('hide'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.add('hide'), 3200);
  gs.fromTo(el, { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: D(0.25) });
}
function showDadLine(textOverride) {
  const C = state.conf, L = curLine();
  C.listened = false; C.keyPut = [];
  $('#bunder').classList.add('hide'); $('#bmore').textContent = '';
  typeInto($('#btext'), textOverride || L.text);
  $('#bkw').innerHTML = L.keys.map(k => `<span class="kw">${k}</span>`).join('');
  $('#bslots').innerHTML = L.key ? `<div class="kslots"><div class="kslot" id="ks0">需求卡</div><div class="kslot" id="ks1">擔心卡</div></div><div class="tip">關鍵句：要同時放上推理出的兩張關鍵卡</div>` : '';
  setMusic('confront', C.i + (L.key ? 1 : 0));
  if (!RM()) gs.fromTo('#bubble', { scale: 0.9, opacity: 0.4 }, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(2)' });
}
function typeInto(el, s) {
  el.textContent = '';
  if (RM()) { el.textContent = s; return; }
  let i = 0; clearInterval(el._iv);
  el._iv = setInterval(() => { i++; el.textContent = s.slice(0, i); if (i % 2) sfxTone(300 + (i % 5) * 20, 0.03, 'triangle', 0.04); if (i >= s.length) clearInterval(el._iv); }, 1000 / tune.text_speed);
}
function heroSays(s, dur = 2600) {
  const el = $('#herosay'); el.classList.remove('hide'); typeInto(el, s);
  if (!RM()) gs.fromTo(el, { x: -20, opacity: 0 }, { x: 0, opacity: 1, duration: 0.3 });
  setTimeout(() => el.classList.add('hide'), dur);
}
function setDoor(delta) {
  const C = state.conf; C.open = Math.max(0, Math.min(C.max, C.open + delta));
  C.pulse = 1; gs.to(C, { pulse: 0, duration: D(0.8), ease: 'power2.out' });
  if (delta > 0) SFX.open(); else SFX.close();
}
function playCard(k) {
  const C = state.conf, L = curLine(); if (C.busy) return;
  const S = S3.confront;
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
  else if (k === 'flyer') {
    C.busy = true; C.dadFace = 'defensive'; setDoor(-1); state.shake = 0.3;
    heroSays('（遞出補習班傳單）');
    setTimeout(() => { typeInto($('#btext'), S.mislead); $('#bmore').textContent = S.misleadUnder; afterWrong(); }, 900);
    setTimeout(() => heroSays(S.misleadSelf, 3000), 2600); // 阿澄自己發現想太多，不判對錯
  }
  else wrongCard(k, L);
}
function wrongCard(k, L) {
  const C = state.conf; C.busy = true; C.dadFace = 'defensive'; setDoor(-1); SFX.wrong();
  if (!RM()) gs.fromTo('#bubble', { x: -10 }, { x: 0, duration: 0.5, ease: 'elastic.out(1,0.3)' });
  heroSays(`（遞出「${clueData(k).name}」）`, 1500);
  setTimeout(() => { typeInto($('#btext'), L.wrong); afterWrong(); }, 900);
}
function afterWrong() {
  const C = state.conf;
  setTimeout(() => {
    C.busy = false;
    if (C.open <= 0) { openPauseSpace(true); return; }
    toastConf('爸爸換了個說法。這句話底下，他想說的可能是什麼？');
  }, 1400);
}
function rightCard(L) {
  const C = state.conf; C.busy = true; setDoor(+1); C.heroFace = 'calm';
  events.push({ type: 'door', open: C.open });
  heroSays(L.hero, 3200);
  setTimeout(() => { C.dadFace = 'soft'; typeInto($('#btext'), L.soft); $('#bkw').innerHTML = ''; $('#bslots').innerHTML = ''; }, 2600);
  setTimeout(() => {
    C.busy = false; C.dadFace = 'neutral';
    if (L.key) { finalReveal(); return; }
    C.i++; showDadLine();
  }, 5200);
}
function confAction(a) {
  const C = state.conf, L = curLine(); if (C.busy) return;
  if (a === 'listen') {
    if (C.listened) { toastConf(S3.confront.listenOnce); return; }
    C.listened = true; SFX.page(); typeInto($('#bmore'), '……' + L.more);
    heroSays('（先不出牌，讓爸爸把話說完）', 1800);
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
  const fin = S3.confront.finals;
  const html = `<h2>最後，你想怎麼說？</h2><p class="sub">三種說法都沒有好壞。心門現在打開了 ${C.open}/${C.max} 格。</p>
    <div style="display:flex;flex-direction:column;gap:10px;margin-top:12px;width:620px">${fin.map(f => {
      const locked = f.need && C.open < tune.request_needs;
      return `<button class="btn ${locked ? 'lockd' : 'ghost'}" data-f="${f.id}" style="text-align:left;padding:14px 18px" ${locked ? 'data-locked="1"' : ''}>${locked ? ICON.lock.replace('viewBox="0 0 32 32"', 'viewBox="0 0 32 32" width="20" height="20" style="vertical-align:-3px"') : ''} <b>${f.label}</b>：「${f.say}」${locked ? `<br><span class="tip">心門開到 ${tune.request_needs} 格才會出現。這次先不行也沒關係。</span>` : ''}</button>`;
    }).join('')}</div>`;
  const m = openModal(html, { noClose: true });
  m.querySelectorAll('[data-f]').forEach(b => b.onclick = () => {
    if (b.dataset.locked) { SFX.wrong(); shakeEl(b); return; }
    const f = fin.find(x => x.id === b.dataset.f); closeModal(m);
    heroSays(f.say, 2400);
    setTimeout(() => openDadView(f.ending), 2400);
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
  const V = S3.dadView, seen = new Set();
  $('#conf').classList.add('hide'); $('#herosay') && $('#herosay').classList.add('hide');
  const html = `<div style="width:760px"><h2>${V.title}</h2><p class="sub">${V.sub}</p>
    <div class="desk">${V.items.map(it => `<button class="dcard" data-d="${it.id}"><div class="dfront">${DESK_ICON[it.id]}<b>${it.name}</b></div><div class="dback"><p>${it.text}</p><span class="maybe">可能</span></div></button>`).join('')}</div>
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
    <h2>暫停空間</h2><p>${forced ? S3.confront.pauseCat : '先到旁邊坐一下。想停多久都可以。'}</p><p class="sub">深呼吸。剛剛那些感覺，都是正常的。</p>
    <div class="row"><button class="btn warm" id="pBack">${C ? '回去再談' : '回去再試'}</button><button class="btn ghost" id="pStop">今天先到這裡</button></div></div></div>`, { noClose: forced, onClose: () => {} });
  m.querySelector('#pBack').onclick = () => { closeModal(m); if (C && forced) startConfront(true); };
  m.querySelector('#pStop').onclick = () => { closeModal(m); endStory('blank'); };
}

// ---------------------------------------------------------------------------------------------
// 結局、回顧、亮燈、學會能力
function endStory(key) {
  const E = S3.endings[key];
  $('#conf').classList.add('hide'); $('#herosay') && $('#herosay').classList.add('hide');
  state.mode = 'room'; setMusic('end');
  const first = !prog.lit.story3;
  if (!prog.endings.includes(key)) prog.endings.push(key);
  if (!state.usedHint && !state.replay) prog.noHint = true;
  prog.lit.story3 = true; if (state.room.boardDone) prog.roomDone = true; saveProg();
  state.firstLight = first;
  const art = `<div class="ending-art"><canvas width="760" height="170" style="width:100%;height:100%"></canvas></div>`;
  const m = openModal(`<div style="width:780px">${art}<p class="sub" style="margin-top:12px">結局</p><h2>${E.name}</h2><p>${E.text}</p><p style="color:#5A6280">${E.dad}</p><p class="sub">三種結局沒有好壞，都留下了修復的可能。（已看過 ${prog.endings.length}/3 種）</p><button class="btn warm" id="eNext">回顧</button></div>`, { noClose: true });
  const c2 = m.querySelector('canvas').getContext('2d');
  withCtx(c2, () => {
    c2.fillStyle = key === 'blank' ? '#2C3A6B' : '#1B2547'; c2.fillRect(0, 0, 760, 170);
    if (key === 'crack') { c2.fillStyle = '#FFE7AE'; c2.fillRect(360, 20, 40, 150); glow(380, 90, 160, 0.4); drawHero(300, 160, 0.7, 1, 0, 'calm'); drawDad(460, 160, 0.7, -1, 'soft'); }
    if (key === 'lamps') { [[200, '#FFD27A'], [560, '#FFD27A']].forEach(([x, cc]) => { c2.fillStyle = '#34457A'; c2.fillRect(x - 70, 30, 140, 140); c2.fillStyle = cc; c2.fillRect(x - 30, 60, 60, 50); glow(x, 85, 90, 0.35); }); drawHero(200, 165, 0.45, 1, 0, 'calm'); drawDad(560, 165, 0.45, -1, 'neutral'); }
    if (key === 'blank') { c2.fillStyle = '#F7EFD9'; c2.save(); c2.translate(380, 90); c2.rotate(-0.06); c2.fillRect(-120, -60, 240, 120); c2.fillStyle = '#C9C2B0'; for (let i = 0; i < 5; i++) c2.fillRect(-100, -40 + i * 18, 200 - i * 20, 4); c2.restore(); c2.fillStyle = '#FFFFFF'; c2.fillRect(600, 110, 30, 40); c2.fillStyle = '#F2E6CC'; c2.fillRect(603, 116, 24, 30); glow(615, 100, 50, 0.3); }
  });
  m.querySelector('#eNext').onclick = () => { closeModal(m); openReview(key); };
}
function openReview(key) {
  const R = S3.review;
  const mono = state.emotions.length ? state.emotions.map(id => { const e = S3.emotions.find(x => x.id === id); return `<p>「${e.line}」<span class="sub">（${e.name}）</span></p>`; }).join('') : '<p class="sub">（這次沒有選情緒卡）</p>';
  const pages = [
    `<h2>回顧 1／4：阿澄的內心獨白</h2>${mono}`,
    `<h2>回顧 2／4：爸爸「可能」的心聲</h2>${R.voices.map(v => `<p>${v.replace('（這是一種可能）', '')}<span class="maybe">這是一種可能</span></p>`).join('')}<p class="sub">理解不等於同意，也不等於原諒。</p>`,
    `<h2>回顧 3／4：反思三問</h2><p class="sub">可以略過。寫下的字不會傳到任何地方。</p>${R.questions.map((q, i) => `<p style="margin-bottom:2px"><b>${i + 1}. ${q}</b></p><textarea id="rq${i}" placeholder="想到什麼就寫什麼"></textarea>`).join('')}`,
    `<h2>回顧 4／4：沒寄出的信</h2><p class="sub">${R.letterPrompt}</p><textarea id="letter" style="height:120px" placeholder="爸，"></textarea>`,
  ];
  let i = 0;
  const m = openModal(`<div style="width:720px" id="rv"></div><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn ghost" id="rvSkip">略過</button><button class="btn warm" id="rvNext">下一頁</button></div>`, { noClose: true });
  const show = () => { m.querySelector('#rv').innerHTML = pages[i]; m.querySelector('#rvNext').textContent = i === pages.length - 1 ? '回到小城' : '下一頁'; m.querySelector('#rvSkip').style.visibility = i >= 2 ? 'visible' : 'hidden'; SFX.page(); };
  const next = () => {
    if (i === 3) { const t = m.querySelector('#letter').value.trim(); if (t) { prog.letters.push({ to: '爸爸（劇情 3）', text: t }); saveProg(); } }
    i++; if (i >= pages.length) { closeModal(m); returnToTown(); return; } show();
  };
  m.querySelector('#rvNext').onclick = next; m.querySelector('#rvSkip').onclick = () => { if (i === 3) { closeModal(m); returnToTown(); } else { i++; show(); } };
  show();
}
function returnToTown() {
  fadeThen(() => {
    state.mode = 'town'; state.conf = null; $('#conf').classList.add('hide'); setMusic('town');
    const T = state.town, b = T.buildings.find(x => x.id === 'story3');
    T.p.gx = b.gx + b.w / 2; T.p.gy = 1.4; T.cat.gx = T.p.gx - 0.8; T.cat.gy = 1.8; state.camInit = false;
    refreshTown();
    if (state.firstLight) { T.spread.story3 = 0; T.litAmt.story3 = 0; setTimeout(() => SFX.chime(), 300); }
    else catSay('窗還亮著。可以再進去看看其他結局。', 4);
    buildTools(); buildSkills();
  }, 0.7);
}
function onLightDone() {
  if (!state.firstLight) return;
  state.firstLight = false; refreshTown();
  if (!prog.skills.includes('mirror')) setTimeout(openLearn, 400);
}
function openLearn() {
  prog.skills.push('mirror'); saveProg(); state.room.hasMirror = true; buildSkills(); SFX.learn();
  const m = openModal(`<div class="learn"><p class="sub">第一扇窗亮了</p><h2 style="font-size:32px">習得新技能：傾聽之鏡</h2><div id="lm">${ICON.mirror}</div>
    <p><b>在房間裡</b>：照向物品，看見上面隱藏的字。</p><p><b>在對質時</b>：每場可用 ${tune.skill_uses} 次，看見家人某一句話底下的意思。</p>
    <p class="sub">回到劇情 3 的房間，冰箱上的成績單好像藏著什麼。</p><button class="btn warm" id="lok">好</button></div>`, { noClose: true });
  if (!RM()) gs.fromTo(m.querySelector('#lm'), { scale: 0, rotation: -180 }, { scale: 1, rotation: 0, duration: 1, ease: 'back.out(1.8)' });
  m.querySelector('#lok').onclick = () => { closeModal(m); catSay('回房間試試傾聽之鏡吧。<small>走到劇情 3 的門口按 Enter。</small>', 6); };
}

// ---------------------------------------------------------------------------------------------
// 封印點：傾聽之鏡照成績單
function openSeal() {
  const S = S3.sealed.report;
  const m = openModal(`<h2>傾聽之鏡</h2><p class="sub">拖動鏡子，照一照成績單。</p><div id="sealBox" style="position:relative;width:520px;height:300px;margin:10px auto;background:#FFFBF2;border:2px solid #E2D3B5;border-radius:8px;overflow:hidden;touch-action:none">
    <div style="padding:24px 30px;font-size:18px;line-height:2;color:#5A6280">國文　78<br>英文　82<br>數學　61<br><span style="color:#26304F">化學　93</span></div>
    <div id="hiddenTxt" style="position:absolute;left:118px;top:124px;font-size:24px;color:#3E4FA0;font-style:italic;opacity:0;z-index:3;pointer-events:none;text-shadow:0 0 8px #fff">← 不錯</div>
    <div id="mir" style="position:absolute;left:20px;top:180px;width:120px;height:120px;cursor:grab">${ICON.mirror.replace('viewBox="0 0 48 48"', 'viewBox="0 0 48 48" width="120" height="120"')}</div></div><p id="sealMsg"></p>`);
  const mir = m.querySelector('#mir'), box = m.querySelector('#sealBox'), ht = m.querySelector('#hiddenTxt'); let found = false;
  mir.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    const mv = ev => {
      const r = box.getBoundingClientRect(), x = (ev.clientX - r.left) / VIEW.s - 50, y = (ev.clientY - r.top) / VIEW.s - 50;
      mir.style.left = x + 'px'; mir.style.top = y + 'px';
      const d = Math.hypot(x + 50 - 150, y + 50 - 140), a = Math.max(0, 1 - d / 110); ht.style.opacity = a;
      if (a > 0.75 && !found) { found = true; done(); }
    };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  });
  function done() {
    ht.style.opacity = 1; SFX.chime();
    state.room.reportOpen = true; if (!prog.hidden.includes('report')) { prog.hidden.push('report'); saveProg(); }
    m.querySelector('#sealMsg').innerHTML = `${S.text}<span class="maybe">可能</span><br><span class="sub">收進回憶冊。</span>`;
    refreshTown(); buildTools();
  }
}
function showMemory(id) { const S = S3.sealed[id]; openModal(`<h2>${S.name}</h2><p>${S.text}<span class="maybe">可能</span></p>`); }

// ---------------------------------------------------------------------------------------------
// 提示（三層，不扣分）
function objective() {
  const R = state.room;
  if (!R.hasPhoto) return 'chair';
  if (!R.photoSeen) return 'photo';
  if (!R.cabinetOpen && !R.calendarSeen) return 'calendar';
  if (!R.cabinetOpen) return 'lock';
  if (R.frags < S3.puzzles.fragments) return 'frags';
  if (!R.bookSolved) return 'book';
  if (!R.wallSolved) return 'wall';
  return 'door';
}
function bumpHint(obj) { state.usedHint = true; const t = Math.min(3, (state.hintTier[obj] || 0) + 1); state.hintTier[obj] = t; return t; }
function hintFor(obj) {
  const tier = bumpHint(obj); let s = S3.hints[obj][tier - 1];
  if (obj === 'frags') {
    const names = { sill: '窗台', chair: '書包那張椅子底下', table: '餐桌底下', trash: '垃圾桶裡（要翻倒）', cabinet: '鎖住的櫃子裡' };
    s = s.replace('{where}', Object.keys(names).filter(k => !state.room.found[k]).map(k => names[k]).join('、'));
    if (tier === 3) state.room.fragHint = true;
  }
  return `${s}<small>提示 ${tier}/3・不扣分</small>`;
}
$('#cat').innerHTML = ICON.cat;
$('#catsay').addEventListener('pointerdown', e => { e.stopPropagation(); hideCat(); });
$('#cat').addEventListener('pointerdown', e => {
  e.stopPropagation(); SFX.bounce();
  if (!RM()) gs.fromTo('#cat', { y: -8 }, { y: 0, duration: 0.4, ease: 'bounce.out' });
  if (state.mode === 'room' && !state.replay) catSay(hintFor(objective()), 6);
  else if (state.mode === 'room') catSay(state.room.hasMirror && !state.room.reportOpen ? '點技能欄的鏡子，再點冰箱上的成績單。' : '點門可以再談一次。', 4);
  else if (state.mode === 'town') catSay(prog.lit.story3 ? (state.room.reportOpen || prog.hidden.includes('report') ? '其他的窗之後才會開放。你已經做得很好了。' : '回劇情 3 的房間，用傾聽之鏡照照冰箱上的成績單。') : '走到那扇在閃的窗下面，按 Enter 進去。', 5);
  else catSay('喵。', 2);
});

// ---------------------------------------------------------------------------------------------
// 上方工具列與技能欄
function buildTools() {
  const n = Object.keys(state.room.clues).length;
  const inRoom = state.mode !== 'town';
  $('#tools').innerHTML = `<button class="tool" data-tool="book">${ICON.book}收集冊<span class="n">${n}</span></button>
    <button class="tool" data-tool="mail">${ICON.mail}信箱</button><button class="tool" data-tool="help">${ICON.help}求助</button>
    ${inRoom ? `<button class="tool" data-tool="pause">${ICON.bench}暫停</button>` : ''}<button class="tool" data-tool="gear">${ICON.gear}設定</button>`;
  $('#tools').querySelectorAll('.tool').forEach(b => b.addEventListener('pointerdown', e => { e.stopPropagation(); SFX.click(); toolAction(b.dataset.tool); }));
}
function toolAction(id) {
  if (id === 'book') {
    const R = state.room, ids = ['unsaid', 'notes', 'redpen', 'journey', 'flyer'];
    const m = openModal(`<h2>收集冊</h2><p class="sub">點卡片看內容。</p><div class="row" style="gap:12px;margin:10px 0">${ids.map(k => R.clues[k] ? cardHTML(k, { small: true }) : cardHTML(k, { small: true, unknown: true })).join('')}</div>
      <h2 style="font-size:20px;margin-top:14px">回憶冊</h2>${prog.hidden.includes('report') ? `<p>・${S3.sealed.report.name}：${S3.sealed.report.text}<span class="maybe">可能</span></p>` : '<p class="sub">還沒有隱藏回憶。學會能力後，回房間找找發光的封印點。（0/1）</p>'}`, { style: 'width:760px' });
    m.querySelectorAll('.card[data-card]').forEach(c => c.addEventListener('click', () => showClue(c.dataset.card)));
  }
  if (id === 'mail') openModal(`<h2>信箱</h2><p class="sub">沒寄出的信，只存在這台電腦。</p>${prog.letters.length ? prog.letters.map(l => `<p style="background:#F7EFD9;border-radius:10px;padding:8px 12px">給${l.to}：${escapeHTML(l.text)}</p>`).join('') : '<p>還沒有信。</p>'}`, { style: 'width:620px' });
  if (id === 'help') openModal(`<h2>需要找人聊聊嗎？</h2><p>這個遊戲不是心理治療。如果你現在很不舒服，可以打給：</p><p style="font-size:22px"><b>1925</b> 安心專線（24 小時）<br><b>1980</b> 張老師專線<br><b>1995</b> 生命線</p><p class="sub">也可以按「暫停」，或今天先到這裡。</p>`);
  if (id === 'pause') { if (state.mode === 'confront') openPauseSpace(false); else openPauseSpace(false); }
  if (id === 'gear') openSettings();
}
function escapeHTML(s) { return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function openSettings() {
  const st = prog.settings;
  const m = openModal(`<h2>設定</h2>
    <p><b>文字大小</b></p><div class="row">${[[1, '標準'], [1.15, '大'], [1.3, '特大']].map(([v, l]) => `<button class="btn ${st.fs === v ? 'warm' : 'ghost'}" data-fs="${v}">${l}</button>`).join('')}</div>
    <p><b>音效與音樂</b></p><div class="row"><button class="btn ${st.sound ? 'warm' : 'ghost'}" id="sOn">開</button><button class="btn ${!st.sound ? 'warm' : 'ghost'}" id="sOff">關</button></div>
    <p><b>減少動態效果</b> <span class="sub">（預設跟著系統設定）</span></p><div class="row"><button class="btn ${RM() ? 'warm' : 'ghost'}" id="rOn">開</button><button class="btn ${!RM() ? 'warm' : 'ghost'}" id="rOff">關</button></div>
    <p style="margin-top:18px"><button class="btn ghost" id="sReset">清除進度，從頭開始</button></p>`, { style: 'width:560px' });
  m.querySelectorAll('[data-fs]').forEach(b => b.onclick = () => { st.fs = +b.dataset.fs; saveProg(); applySettings(); closeModal(m); openSettings(); });
  m.querySelector('#sOn').onclick = () => { st.sound = true; saveProg(); onMuteChange(); closeModal(m); openSettings(); };
  m.querySelector('#sOff').onclick = () => { st.sound = false; saveProg(); onMuteChange(); closeModal(m); openSettings(); };
  m.querySelector('#rOn').onclick = () => { st.reduce = true; saveProg(); closeModal(m); openSettings(); };
  m.querySelector('#rOff').onclick = () => { st.reduce = false; saveProg(); closeModal(m); openSettings(); };
  m.querySelector('#sReset').onclick = () => { closeModal(m); askConfirm('清除進度？', '亮起的窗、技能、信箱和結局紀錄都會清掉，沒辦法復原。', '清除', () => { prog = defProg(); saveProg(); reset(); scene = 'play'; enterPlay(); }); };
}
function applySettings() { document.documentElement.style.setProperty('--fs', prog.settings.fs); }
function buildSkills() {
  const has = prog.skills.includes('mirror');
  $('#skills').innerHTML = `<span class="lab">技能欄</span>
    <button class="skill ${has ? '' : 'locked'} ${state.selSkill === 'mirror' ? 'sel' : ''}" id="skMirror" aria-label="傾聽之鏡">${has ? ICON.mirror : ICON.lock}</button>
    <button class="skill locked" aria-label="回憶之光（點亮 2 扇窗）">${ICON.lock}</button>
    <button class="skill locked" aria-label="換位視角（點亮 3 扇窗）">${ICON.lock}</button>`;
  $('#skills').querySelectorAll('.skill').forEach((b, i) => b.addEventListener('pointerdown', e => {
    e.stopPropagation(); SFX.click();
    if (i === 0 && has) {
      if (state.mode !== 'room') { toast('傾聽之鏡：照向物品，看見上面隱藏的字。對質時每場可用 1 次。'); return; }
      state.selSkill = state.selSkill === 'mirror' ? null : 'mirror'; buildSkills();
      if (state.selSkill) catSay('鏡子準備好了。點想照的東西。', 3);
    } else toast(['傾聽之鏡：點亮 1 扇窗後學會', '回憶之光：點亮 2 扇窗後學會', '換位視角：點亮 3 扇窗後學會'][i]);
  }));
}
function clearSkill() { if (state.selSkill) { state.selSkill = null; buildSkills(); } }

// ---------------------------------------------------------------------------------------------
// 每一幀：依模式顯示介面
let lastUIKey = '';
function syncUI() {
  const play = scene === 'play' || scene === 'pause';
  const m = state.mode;
  const key = [play, m, state.dialog ? 1 : 0, prog.lit.story3 ? 1 : 0].join('|');
  if (key !== lastUIKey) {
    lastUIKey = key;
    $('#hud').classList.toggle('hide', !play);
    $('#skills').classList.toggle('hide', !play || !(m === 'town' || m === 'room'));
    $('#inv').classList.toggle('hide', !play || m !== 'room');
    $('#catbox').classList.toggle('hide', !play || !(m === 'town' || m === 'room'));
    if (!play) { $('#dialog').classList.add('hide'); $('#conf').classList.add('hide'); }
    const lit = Object.keys(prog.lit).length;
    $('#where').innerHTML = m === 'town' ? `夜晚的小城 <span class="tag">亮著的窗 ${lit}/5</span>` : `劇情 3　${S3.title}${m === 'confront' || m === 'final' ? ' <span class="tag">再談一次</span>' : ''}`;
    if (play) buildTools();
  }
  if (state.dialog) renderDialog(false);
}

// ---------------------------------------------------------------------------------------------
// 畫布上的點擊與滑過
canvas.addEventListener('pointerdown', e => {
  const [x, y] = toLogical(e.clientX, e.clientY);
  if (scene === 'title') { state.titleClick = true; return; }
  if (scene !== 'play' || state.modalOpen || state.busy) return;
  if (state.dialog) { advanceDialog(); return; }
  if (state.mode === 'town') townClick(x, y);
  else if (state.mode === 'room') {
    const s = hotAt(x, y);
    if (s && s.id === 'dadchair' && !state.room.chairMoved) { startChairDrag(e, x); return; }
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
  const [x, y] = toLogical(e.clientX, e.clientY), s = hotAt(x, y);
  state.room.hover = s ? s.id : null; canvas.style.cursor = s ? 'pointer' : 'default';
});
