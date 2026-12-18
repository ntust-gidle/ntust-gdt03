// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「探索 → 變強 → 對質」一整圈玩起來是不是真的在「玩」，而不是在看故事？
// Date: 2026-12-15
// 卡丁車場：主街左段（劇情 2、3 中間）的路口往河邊走。到出租亭付零用錢租一台車，在場地裡自由開；
// 轉彎時按住甩尾集氣，火花變色再放開就加速。時間到或按 Esc 下車（離出租亭太遠時，阿姨開接駁車載回來）。
// 賽道照麗寶卡丁車賽道的地圖描成 15 個彎；開車時鏡頭往前看一點，左下角有賽道小地圖。
// 也可以選計時賽：從起點線原地起步跑幾圈，取最快一圈；四輪全出界一次那圈加秒，抄捷徑那圈不算（規則在 city.js CITY.kart.tt）。
// 場地配置與文字在 city.js 的 CITY.kart，價格、時間、手感在 config.js 的 kart_*。
// 物理用小城的格子座標算（和走路同一套），畫的時候才投影成等角；全部在固定步長裡跑，不用計時器。
// game.js、draw.js 只在幾個地方呼叫這裡（都用 typeof 檢查），拿掉這個檔案小城照常運作。
'use strict';

const KC = () => CITYD.kart;
/** 卡丁車場的顏色在白天的樣子（draw.js 的 dc() 讀這張表；鍵＝夜晚的顏色） */
Object.assign(DAY_COL, {
  '#394159': '#A6A4A6', '#2F364C': '#8C8A8E', // 柏油場地、賽道路面
  '#7E3440': '#D65A4C', '#7C8299': '#F1EDE4', // 紅白路緣
  '#5D6585': '#F5F1E6', '#1C1F2C': '#2C2C33', // 地上的白漆、輪胎
});

// ---------------------------------------------------------------------------------------------
// 場地：能走的範圍、地磚、鏡頭、圍欄

/** 卡丁車場開放了沒（破了 kart_unlock_lit 個劇情以上；0 = 一開始就開） */
function kartOpen() { return Object.keys(prog.lit).length >= tune.kart_unlock_lit; }
/** townAreas() 呼叫：加上卡丁車場的路口小路和場地兩塊（up＝往主街方向的上一塊，door＝兩塊的交界點） */
function kartAreas(out) {
  const C = KC(), P = C.pad, w = C.walk, m = (C.branch[0] + C.branch[1]) / 2, open = kartOpen();
  out.push({ id: 'kbranch', up: 'street', door: [m, 4.1], x0: C.branch[0], x1: C.branch[1], y0: 4.0, y1: open ? P.y0 + w + 0.4 : C.gateGy - 0.4 });
  if (open) out.push({ id: 'kart', up: 'kbranch', door: [m, P.y0 + w + 0.2], x0: P.x0 + w, x1: P.x1 - w, y0: P.y0 + w, y1: P.y1 - w });
}
/** 地上的格子是不是往卡丁車場的小路（畫成步道）；場地本身由 drawKartGround 整片畫 */
function kartTile(gx, gy) {
  const C = KC(), bx = Math.floor(C.branch[0] + 0.1);
  return gy >= 6 && gy < C.pad.y0 && gx >= bx && gx < bx + 2 ? 'path' : null;
}
/** 玩家在不在卡丁車場一帶（左上角的地名用） */
function kartWhere(p) { const C = KC(); return p.gy > C.gateGy + 0.5 && p.gx < C.pad.x1 + 0.5; }
/** 鏡頭往左最多可以到哪：在卡丁車場一帶時放寬，場地左半邊才看得到；其他地方照原本的 def */
function kartCamMin(p, def) {
  const C = KC(), P = C.pad;
  return p.gy > 4.4 && p.gx < P.x1 + 0.5 ? Math.min(def, (P.x0 - P.y1) * ISO.hw - 80) : def;
}
/** townCamera 呼叫：開車時鏡頭往前移多少（螢幕 px）＝照現在的速度開 kart_cam_lead 秒的距離，前面的彎才早一點看得到 */
function kartCamLead() {
  const K = state.town && state.town.kart; if (!K) return [0, 0];
  const lx = K.vx * tune.kart_cam_lead, ly = K.vy * tune.kart_cam_lead;
  return [(lx - ly) * ISO.hw, (lx + ly) * ISO.hh];
}
/** 撞到還沒開放的施工圍欄：告示牌說明（同一處不會一直跳） */
function kartGate(p) {
  if (kartOpen()) return;
  const C = KC(), T = state.town, br = townAreas().find(a => a.id === 'kbranch');
  if (br && inArea(br, p.gx, p.gy) && p.gy >= br.y1 - 0.05) {
    if (T.gateCd <= 0) { toast(C.gateLocked.replace('{n}', tune.kart_unlock_lit), 3.4); SFX.wrong(); }
    T.gateCd = 3;
  }
}
/** 走到出租亭前面了嗎 */
function kartNearBooth(p) { const s = KC().boothSpot; return kartOpen() && Math.hypot(p.gx - s[0], p.gy - s[1]) < tune.door_reach; }
/** 小城的點擊：點到出租亭或停著的車，就走過去租車。有接手就回傳 true */
function kartClick(x, y) {
  if (!kartOpen()) return false;
  const C = KC(), T = state.town, B = C.booth, [bx, by] = iso(B.gx + B.w / 2, B.gy0 + B.d);
  const onBooth = Math.abs(x - bx) < 50 && y > by - B.h - 50 && y < by + 16;
  const onKart = C.lineup.some(L => { const [kx, ky] = iso(L.gx, L.gy); return Math.abs(x - kx) < 30 && Math.abs(y - ky + 8) < 22; });
  if (!onBooth && !onKart) return false;
  SFX.click();
  const s = C.boothSpot;
  if (Math.hypot(T.p.gx - s[0], T.p.gy - s[1]) < 0.3) { T.target = null; T.path = []; openKartBooth(); return true; }
  walkTo(s[0], s[1]); T.pendingDoor = null; T.pendingNpc = null; T.pendingBooth = true;
  return true;
}

// ---------------------------------------------------------------------------------------------
// 租車、上車、下車

/** 出租亭：選自由開或計時賽，再選一台車、付錢 */
function openKartBooth() {
  const C = KC(), X = C.tt;
  let mode = 'free';
  const price = () => mode === 'tt' ? tune.kart_tt_price : tune.kart_price;
  const desc = () => mode === 'tt'
    ? X.rules.replace('{n}', tune.kart_tt_laps).replace('{p}', tune.kart_tt_penalty) + '<br>' + (prog.kartBest != null ? X.best.replace('{t}', kartFmt(prog.kartBest)) : X.noBest)
    : C.greet.replace('{t}', tune.kart_ride_time);
  const m = openModal(`<div style="width:700px"><h2>${C.title}</h2>
    <div class="row">${[['free', X.modeFree.replace('{t}', tune.kart_ride_time)], ['tt', X.modeTT.replace('{n}', tune.kart_tt_laps)]].map(([k, s]) => `<button class="btn kmode${k === mode ? ' on' : ''}" data-m="${k}">${s}</button>`).join('')}</div>
    <p id="kDesc">${desc()}</p>
    <p class="sub">${C.howto}</p>
    <p style="margin-top:12px"><b>${C.pick}</b></p>
    <div class="row">${C.karts.map((k, i) => `<button class="btn warm kpick" data-k="${i}"><i style="background:${k.col}"></i>${k.name}（<span class="kp">${price()}</span> 元）</button>`).join('')}<button class="btn ghost" id="kLeave">${C.leave}</button></div>
    <p class="sub" id="kMsg">${C.wallet.replace('{n}', prog.money)}</p></div>`);
  const sync = () => {
    m.querySelector('#kDesc').innerHTML = desc();
    m.querySelectorAll('.kp').forEach(e => { e.textContent = price(); });
    m.querySelectorAll('.kmode').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
  };
  m.querySelectorAll('.kmode').forEach(b => b.onclick = () => { SFX.click(); mode = b.dataset.m; sync(); });
  m.querySelectorAll('.kpick').forEach(b => b.onclick = () => {
    const p = price();
    if (prog.money < p) { m.querySelector('#kMsg').textContent = C.notEnough.replace('{n}', p - prog.money); SFX.wrong(); shakeEl(b); return; }
    if (p > 0) addMoney(-p);
    closeModal(m); startKart(+b.dataset.k, mode);
  });
  m.querySelector('#kLeave').onclick = () => closeModal(m);
}
/**
 * 上車。mode 'free'：從停車格 i 出發，車頭朝場地。
 * mode 'tt'（計時賽）：光圈收起來，阿姨把車推到起點線上、車頭朝出發方向，打開後亮起跑燈倒數
 */
function startKart(i, mode = 'free') {
  if (mode === 'tt') { fadeThen(() => { kartBegin(i, 'tt'); state.camInit = false; }, 0.5, { from: irisTown(), to: irisTown }); return; }
  kartBegin(i, 'free');
}
function kartBegin(i, mode) {
  const C = KC(), T = state.town, L = C.lineup[i], tt = mode === 'tt', st = kartNearest(C.start[0], C.start[1]);
  const [x, y, a] = tt ? [st.x, st.y, st.a] : [L.gx, L.gy, Math.PI];
  T.kartParked = null; // 上一台停在場上的車，阿姨已經牽回去了
  T.kart = { i, col: C.karts[i].col, x, y, a, vx: 0, vy: 0, vf: 0, vr: 0, steer: 0, drift: 0, charge: 0, lvl: 0,
    boost: 0, boostV: 0, hop: 0, time: tt ? tune.kart_tt_time_limit : tune.kart_ride_time, ending: false, exitAsk: false, ptr: null, ptrId: null,
    sq: 0, bumpCd: 0, sayCd: 0, dir: -1, wheels: null, grass: false, tt: tt ? kartTTNew(st) : null };
  kartResetCones();
  T.kartFx = [];
  T.target = null; T.path = []; T.pendingDoor = null; T.pendingNpc = null; T.pendingBooth = false; T.nearBooth = false;
  T.p.gx = T.cat.gx = x; T.p.gy = T.cat.gy = y; T.p.moving = T.cat.moving = false;
  kartEngine(true); noise(0.4, 0.2, 260, 0, 900); // 發動
  catSay(C.cat.go);
  events.push({ type: 'kart', what: 'start', kart: i, mode });
}
/** 下車：車子停在原地，阿澄站到駕駛座左手邊，貓從後座跳下來。why：exit 自己下車、time 時間到、finish 計時賽跑完、quiet 不提示 */
function kartExit(why) {
  const T = state.town, K = T.kart, C = KC(); if (!K) return;
  const s = C.boothSpot;
  if (why !== 'quiet' && Math.hypot(K.x - s[0], K.y - s[1]) > tune.kart_return_dist) { kartShuttle(why); return; } // 場地很大：太遠就不用走回來
  T.kartParked = { x: K.x, y: K.y, a: K.a, i: K.i, col: K.col, steer: 0 };
  [T.p.gx, T.p.gy] = clampWalk(K.x + Math.sin(K.a) * 0.8, K.y - Math.cos(K.a) * 0.8);
  [T.cat.gx, T.cat.gy] = clampWalk(K.x - Math.cos(K.a) * 0.9, K.y - Math.sin(K.a) * 0.9);
  T.p.dir = K.dir; T.p.moving = T.cat.moving = false;
  T.kart = null; T.kartFx = []; KART_UI.drift = false;
  kartEngine(false);
  const res = kartTTFinish(K, why);
  if (why !== 'quiet') { SFX.close(); toast(why === 'finish' ? C.tt.doneLine : why === 'time' ? C.timeUp : C.exitLine, 3.2); catSay(res && res.record ? C.tt.catRecord : C.cat.end); }
  events.push({ type: 'kart', what: 'exit', why });
}
/** 離出租亭很遠才下車：車子先停住，光圈收起來；打開時阿澄和貓站在出租亭前面，車子停回停車格 */
function kartShuttle(why) {
  const T = state.town, K = T.kart, C = KC();
  Object.assign(K, { vx: 0, vy: 0, vf: 0, vr: 0, drift: 0, charge: 0, boost: 0, ending: true, ptr: null });
  T.kartFx = []; KART_UI.drift = false;
  kartEngine(false); SFX.close();
  fadeThen(() => {
    const s = C.boothSpot;
    T.kart = null; T.kartParked = null; // 阿姨把車牽回停車格了
    T.p.gx = s[0]; T.p.gy = s[1]; [T.cat.gx, T.cat.gy] = clampWalk(s[0] - 0.7, s[1] + 0.4);
    T.p.dir = T.cat.dir = -1; T.p.moving = T.cat.moving = false; T.target = null; T.path = [];
    state.camInit = false; // 鏡頭直接跳到出租亭
    const res = kartTTFinish(K, why);
    toast(why === 'finish' ? C.tt.shuttleDone : why === 'time' ? C.shuttleTime : C.shuttleExit, 3.6); catSay(res && res.record ? C.tt.catRecord : C.cat.end);
    events.push({ type: 'kart', what: 'exit', why, shuttle: true });
  }, 0.5, { from: irisTown(), to: irisTown });
}
/** 三角錐的初始狀態（makeTown 也用這個） */
function kartConeSet() { return KC().cones.map(([x, y]) => ({ x, y, vx: 0, vy: 0, rot: 0, spin: 0, down: false })); }
/** 三角錐擺回原位 */
function kartResetCones() { state.town.kartCones = kartConeSet(); }

// ---------------------------------------------------------------------------------------------
// 開車（updateTown 在開車時改呼叫這裡；每一步一次）

const KART_UI = { drift: false }; // 畫面上「甩尾」鍵按著沒
let KFX = 7; // 特效（火花、煙）專用的亂數：和遊戲的 rng() 分開，畫面效果不會改到抽籤、拉霸的結果
function kfxRand() { KFX = (Math.imul(KFX, 1103515245) + 12345) & 0x7fffffff; return KFX / 0x7fffffff; }
function kartLevel(c) { return c >= tune.kart_drift_lv2 ? 2 : c >= tune.kart_drift_lv1 ? 1 : 0; }
/**
 * 賽道中心線（格子座標的一圈點）：city.js track.pts 的每個轉角，照它的半徑修成和前後兩段都相切的圓弧。
 * 場地資料不會變，算一次就記住
 */
let KART_LINE = null;
function kartLine() {
  if (KART_LINE) return KART_LINE;
  const pts = KC().track.pts, n = pts.length, out = [];
  const add = (x, y) => { const q = out[out.length - 1]; if (!q || Math.hypot(q[0] - x, q[1] - y) > 1e-6) out.push([x, y]); }; // 兩段圓弧剛好接在一起時不重複放點
  for (let i = 0; i < n; i++) {
    const [px, py, r] = pts[i], A = pts[(i + n - 1) % n], B = pts[(i + 1) % n];
    let ux = A[0] - px, uy = A[1] - py, vx = B[0] - px, vy = B[1] - py;
    const lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy); ux /= lu; uy /= lu; vx /= lv; vy /= lv;
    const th = Math.acos(Math.max(-1, Math.min(1, ux * vx + uy * vy))); // 轉角兩邊的夾角
    if (!r || th > Math.PI - 1e-3) { add(px, py); continue; }          // 沒有圓角，或根本是直的
    const t = r / Math.tan(th / 2), bx = ux + vx, by = uy + vy, bl = Math.hypot(bx, by), h = r / Math.sin(th / 2);
    const cx = px + bx / bl * h, cy = py + by / bl * h;                 // 圓弧的圓心在角平分線上
    const a0 = Math.atan2(py + uy * t - cy, px + ux * t - cx), a1 = Math.atan2(py + vy * t - cy, px + vx * t - cx);
    let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const m = Math.max(2, Math.ceil(Math.abs(da) * r * 3));
    for (let k = 0; k <= m; k++) { const a = a0 + da * k / m; add(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
  }
  if (out.length > 1 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 1e-6) out.pop();
  return (KART_LINE = out);
}
/** 中心線上每一點離第 0 點有多遠（沿著線量，格）；最後一個是一圈的長度 */
let KART_AT = null;
function kartArc() {
  if (KART_AT) return KART_AT;
  const L = kartLine(), n = L.length, at = [0];
  for (let i = 1; i <= n; i++) { const a = L[i - 1], b = L[i % n]; at.push(at[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  return (KART_AT = at);
}
/** 一圈多長（格） */
function kartLapLen() { return kartArc()[kartLine().length]; }
/** 點 (x, y) 離中心線最近的地方：d 距離、x/y 那一點、a 那一段的方向（開的方向）、s 那一點在一圈的哪裡（從第 0 點沿著線量） */
function kartNearest(x, y) {
  const L = kartLine(), at = kartArc(), n = L.length; let best = { d: Infinity, x: 0, y: 0, a: 0, s: 0 };
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const [ax, ay] = L[j], [bx, by] = L[i], dx = bx - ax, dy = by - ay, ll = dx * dx + dy * dy;
    const f = ll ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / ll)) : 0, qx = ax + dx * f, qy = ay + dy * f, d = Math.hypot(x - qx, y - qy);
    if (d < best.d) best = { d, x: qx, y: qy, a: Math.atan2(dy, dx), s: at[j] + f * Math.sqrt(ll) };
  }
  return best;
}
/** 四個輪子在車身上的位置 [往前, 往右]（格）：前輪兩個、後輪兩個。計時賽判斷出界和 drawKart 畫輪子都用這個 */
const KART_WHEELS = [[0.36, 0.38], [0.36, -0.38], [-0.36, 0.4], [-0.36, -0.4]];
/** 點在不在中心線圍起來的那一圈裡面（射線法） */
function kartInside(x, y) {
  const L = kartLine(); let inside = false;
  for (let i = 0, j = L.length - 1; i < L.length; j = i++) {
    const [ax, ay] = L[j], [bx, by] = L[i];
    if ((ay > y) !== (by > y) && x < ax + (y - ay) / (by - ay) * (bx - ax)) inside = !inside;
  }
  return inside;
}
/** 地面是什麼：lane 賽道路面、grass 賽道圍起來的草地、pad 外面的柏油空地 */
function kartSurface(x, y) {
  return kartNearest(x, y).d <= KC().track.half ? 'lane' : kartInside(x, y) ? 'grass' : 'pad';
}
/** 這一步的操作：方向鍵／WASD 開車、空白鍵或 Shift 甩尾；按住畫面時朝手指的方向開 */
function kartInput(K) {
  const k = c => down.has(c);
  let gas = k('ArrowUp') || k('KeyW'), brake = k('ArrowDown') || k('KeyS');
  let steer = (k('ArrowRight') || k('KeyD') ? 1 : 0) - (k('ArrowLeft') || k('KeyA') ? 1 : 0);
  const drift = k('Space') || k('ShiftLeft') || k('ShiftRight') || KART_UI.drift;
  if (K.ptr && !gas && !brake && !steer) {
    const [tx, ty] = screenToGrid(K.ptr[0], K.ptr[1]), dx = tx - K.x, dy = ty - K.y;
    if (Math.hypot(dx, dy) > 0.5) { const d = Math.atan2(dy, dx) - K.a; steer = Math.max(-1, Math.min(1, Math.atan2(Math.sin(d), Math.cos(d)) * 2)); gas = true; }
  }
  if (K.tt && K.tt.cd > 0) { gas = false; brake = false; steer = 0; } // 計時賽的起跑燈還沒變綠：車子不動
  if (K.ending) { gas = false; brake = true; steer = 0; }
  return { gas, brake, steer, drift };
}
/**
 * 一步的駕駛物理（格子座標；a 是車頭方向，往右轉＝a 變大，畫面上是順時針）。
 * inp = { gas, brake, steer（-1…1）, drift（按住甩尾） }。回傳這一步發生的事：bump 撞擊速度、driftStart、boost 段數
 */
function kartPhysics(K, inp, dt) {
  const ev = { bump: 0 };
  const fx = Math.cos(K.a), fy = Math.sin(K.a), rx = -fy, ry = fx;
  let vf = K.vx * fx + K.vy * fy, vr = K.vx * rx + K.vy * ry; // 往前、往右的速度
  K.grass = kartSurface(K.x, K.y) === 'grass';
  K.boost = Math.max(0, K.boost - dt);
  const vmax = tune.kart_max_speed * (K.grass ? tune.kart_grass_speed : 1) + (K.boost > 0 ? K.boostV : 0);
  // 油門、煞車（停下來再按就倒車）、放開時滑行
  if (inp.gas) { if (vf < vmax) vf = Math.min(vmax, vf + tune.kart_accel * dt * (vf < 0 ? 2 : 1)); }
  else if (inp.brake) vf = vf > 0.2 ? Math.max(0, vf - tune.kart_brake * dt) : Math.max(-tune.kart_reverse_speed, vf - tune.kart_accel * 0.6 * dt);
  else vf -= Math.sign(vf) * Math.min(Math.abs(vf), tune.kart_coast * dt);
  if (vf > vmax) vf = Math.max(vmax, vf - (tune.kart_coast + (vf - vmax) * 2.5) * dt); // 加速結束、開上草地：慢慢回到上限
  // 甩尾：夠快、正在轉彎、按住甩尾鍵就甩起來；放開時照集氣的段數加速，太慢或撞到就中斷（不加速）
  const minV = tune.kart_drift_min_speed;
  if (!K.drift && inp.drift && vf > minV && Math.abs(inp.steer) > 0.3 && !K.ending) { K.drift = Math.sign(inp.steer); K.charge = 0; K.hop = 1; ev.driftStart = true; }
  else if (K.drift && (!inp.drift || vf < minV * 0.6 || K.ending)) {
    const lv = !inp.drift && !K.ending ? kartLevel(K.charge) : 0;
    if (lv) { K.boostV = lv === 2 ? tune.kart_boost2 : tune.kart_boost1; K.boost = tune.kart_boost_time; vf += K.boostV * 0.5; ev.boost = lv; }
    K.drift = 0; K.charge = 0;
  }
  if (K.drift) K.charge += dt * (1 + 0.5 * Math.max(0, inp.steer * K.drift)); // 往甩的那邊打方向盤，集氣快一點
  // 側滑：抓地力把往側邊的速度吃掉，一部分轉回往前（甩尾時抓地力小，車尾就滑出去）
  const cut = vr * Math.min(1, (K.drift ? tune.kart_drift_grip : tune.kart_grip) * dt);
  vr -= cut;
  if (vf > 0) vf = Math.min(Math.max(vf, vmax), vf + Math.abs(cut) * tune.kart_slide_keep);
  K.vx = vf * fx + vr * rx; K.vy = vf * fy + vr * ry; K.vf = vf; K.vr = vr;
  // 轉向：車要動才轉得動，倒車時方向相反；甩尾時一直往甩的那邊轉，方向盤只調鬆緊
  const sk = Math.min(1, Math.abs(vf) / tune.kart_steer_full) * (vf < 0 ? -1 : 1);
  const turn = K.drift ? tune.kart_drift_turn * Math.max(-1.15, Math.min(1.15, K.drift * 0.6 + inp.steer * 0.55)) : tune.kart_turn * inp.steer;
  K.a += turn * sk * dt;
  K.steer += (inp.steer - K.steer) * Math.min(1, dt * 12);
  K.hop = Math.max(0, K.hop - dt * 5);
  // 移動與碰撞
  K.x += K.vx * dt; K.y += K.vy * dt;
  kartCollide(K, ev);
  if (ev.bump > 3 && K.drift) { K.drift = 0; K.charge = 0; }
  return ev;
}
/** 撞到輪胎牆、輪胎堆、停著的車：推回去並彈開 */
function kartCollide(K, ev) {
  const C = KC(), P = C.pad, r = C.radius, m = C.wall + r;
  const hit = (nx, ny) => {
    const vn = K.vx * nx + K.vy * ny; if (vn >= 0) return;
    K.vx -= (1 + tune.kart_bounce) * vn * nx; K.vy -= (1 + tune.kart_bounce) * vn * ny; K.vx *= 0.92; K.vy *= 0.92;
    ev.bump = Math.max(ev.bump, -vn);
  };
  if (K.x < P.x0 + m) { K.x = P.x0 + m; hit(1, 0); }
  if (K.x > P.x1 - m) { K.x = P.x1 - m; hit(-1, 0); }
  if (K.y < P.y0 + m) { K.y = P.y0 + m; hit(0, 1); }
  if (K.y > P.y1 - m) { K.y = P.y1 - m; hit(0, -1); }
  for (const s of kartSolids(K)) {
    const dx = K.x - s.x, dy = K.y - s.y, d = Math.hypot(dx, dy), mm = r + s.r;
    if (d >= mm || d < 1e-6) continue;
    const nx = dx / d, ny = dy / d; K.x = s.x + nx * mm; K.y = s.y + ny * mm; hit(nx, ny);
  }
}
/** 不會動的東西：輪胎堆、停車格裡另外兩台車 */
function kartSolids(K) {
  const C = KC(), out = C.tires.map(([x, y]) => ({ x, y, r: C.tireR }));
  C.lineup.forEach((L, i) => { if (i !== K.i) out.push({ x: L.gx, y: L.gy, r: C.radius + 0.05 }); });
  return out;
}
/** 三角錐：被車撞到會倒、滑出去，慢慢停下 */
function kartCones(K, dt, ev) {
  const C = KC(), P = C.pad, cr = C.coneR, m = C.wall + cr;
  for (const c of state.town.kartCones) {
    const dx = c.x - K.x, dy = c.y - K.y, d = Math.hypot(dx, dy), mm = C.radius + cr;
    if (d < mm && d > 1e-6) {
      const nx = dx / d, ny = dy / d, sp = Math.hypot(K.vx, K.vy);
      c.x = K.x + nx * mm; c.y = K.y + ny * mm;
      c.vx = K.vx * 0.9 + nx * (1 + sp * 0.4); c.vy = K.vy * 0.9 + ny * (1 + sp * 0.4);
      c.spin = (rng() - 0.5) * 14;
      if (!c.down && sp > 1) { c.down = true; ev.cone = true; }
      K.vx *= 0.97; K.vy *= 0.97;
    }
    c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.spin * dt;
    const f = Math.min(1, 3.2 * dt); c.vx -= c.vx * f; c.vy -= c.vy * f; c.spin -= c.spin * f;
    if (c.x < P.x0 + m) { c.x = P.x0 + m; c.vx = Math.abs(c.vx) * 0.4; }
    if (c.x > P.x1 - m) { c.x = P.x1 - m; c.vx = -Math.abs(c.vx) * 0.4; }
    if (c.y < P.y0 + m) { c.y = P.y0 + m; c.vy = Math.abs(c.vy) * 0.4; }
    if (c.y > P.y1 - m) { c.y = P.y1 - m; c.vy = -Math.abs(c.vy) * 0.4; }
  }
}
/** 開車時的一步：視窗、對話打開時整個停住（計時也停） */
function updateKart(dt) {
  const T = state.town, K = T.kart, C = KC();
  if (state.finale) { kartExit('quiet'); return; } // 全破演出要用鏡頭：先讓阿澄下車
  if (state.modalOpen || state.dialog || state.busy) { kartEngineTune(0, false, false); return; }
  if (pressed('Escape') || K.exitAsk) { kartExit('exit'); return; }
  if (K.tt) kartTTCount(K, dt); // 計時賽：起跑燈倒數
  const inp = kartInput(K), lvBefore = K.drift ? kartLevel(K.charge) : 0;
  const ev = kartPhysics(K, inp, dt);
  kartCones(K, dt, ev);
  if (K.tt && K.tt.cd <= 0) kartTTStep(K, dt); // 計時賽：計圈、出界、抄捷徑
  if (!K.tt || K.tt.cd <= 0) K.time -= dt;
  if (K.time <= 0 && !K.ending) K.ending = true; // 時間到（計時賽是跑完了或開太久）：自動煞車，停下來就下車
  if (K.ending && Math.hypot(K.vx, K.vy) < 0.4) { kartExit(K.tt && K.tt.done ? 'finish' : 'time'); return; }
  // 阿澄和貓跟著車（鏡頭、地名都看 T.p）
  T.p.gx = T.cat.gx = K.x; T.p.gy = T.cat.gy = K.y; T.p.moving = T.cat.moving = false;
  const sx = Math.cos(K.a) - Math.sin(K.a); if (Math.abs(sx) > 0.15) K.dir = sx > 0 ? 1 : -1;
  T.p.dir = T.cat.dir = K.dir;
  // 聲音
  kartEngineTune(K.vf, inp.gas, true);
  K.bumpCd -= dt; K.sayCd -= dt;
  if (ev.bump > 1.5 && K.bumpCd <= 0) {
    K.bumpCd = 0.25; SFX.thump(Math.min(1, ev.bump / 6)); noise(0.12, Math.min(0.35, 0.08 * ev.bump), 420);
    state.shake = Math.max(state.shake, Math.min(0.35, ev.bump * 0.05));
    if (ev.bump > 5 && K.sayCd <= 0) { K.sayCd = 8; catSay(C.cat.bump); }
  }
  if (ev.cone) SFX.snap();
  if (ev.driftStart) { noise(0.22, 0.12, 1800, 0, 900); sfxTone(330, 0.07, 'triangle', 0.07); }
  const lv = K.drift ? kartLevel(K.charge) : 0;
  if (lv > lvBefore) sfxTone(lv === 2 ? 1319 : 988, 0.12, 'triangle', 0.08);
  if (K.drift) { K.sq -= dt; if (K.sq <= 0) { K.sq = 0.11; noise(0.13, 0.045, 2300 + lv * 500); } }
  if (ev.boost) {
    sfxTone(220, 0.35, 'sawtooth', 0.06); sfxTone(440, 0.3, 'sawtooth', 0.04, 0.05); noise(0.45, 0.14, 600, 0, 2600);
    if (ev.boost === 2 && K.sayCd <= 0) { K.sayCd = 9; catSay(C.cat.boost[Math.floor(rng() * C.cat.boost.length)]); }
  }
  kartTrail(K, inp, lv, dt);
}
/** 胎痕、火花、煙、草屑（減少動態效果時只留胎痕） */
function kartTrail(K, inp, lv, dt) {
  const T = state.town, fx = Math.cos(K.a), fy = Math.sin(K.a), rx = -fy, ry = fx;
  const rear = [-1, 1].map(v => [K.x - fx * 0.36 + rx * 0.38 * v, K.y - fy * 0.36 + ry * 0.38 * v]);
  const marking = K.drift || Math.abs(K.vr) > 1.6 || (inp.brake && K.vf > 3);
  if (marking && K.wheels) { rear.forEach((w, k) => T.kartSkid.push([K.wheels[k][0], K.wheels[k][1], w[0], w[1]])); if (T.kartSkid.length > 360) T.kartSkid.splice(0, T.kartSkid.length - 360); }
  K.wheels = rear;
  for (const p of T.kartFx) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= p.g * dt; if (p.z < 0) { p.z = 0; p.vz *= -0.3; } }
  T.kartFx = T.kartFx.filter(p => p.life > 0);
  if (RM() || T.kartFx.length > 160) return;
  const add = (w, o) => T.kartFx.push(Object.assign({ x: w[0], y: w[1], z: 2, vx: 0, vy: 0, vz: 0, g: 0, life: 0.5, max: 0.5 }, o));
  if (K.drift) rear.forEach(w => {
    const out = -K.drift; // 火花往彎的外側、往後噴
    if (lv) add(w, { kind: 'spark', col: lv === 2 ? '255,170,70' : '130,205,255', vx: -fx * 2 + rx * out * 2 + (kfxRand() - 0.5) * 2, vy: -fy * 2 + ry * out * 2 + (kfxRand() - 0.5) * 2, vz: 40 + kfxRand() * 50, g: 260, life: 0.3, max: 0.3 });
    else if (kfxRand() < 0.5) add(w, { kind: 'smoke', vx: -fx * 0.6 + (kfxRand() - 0.5) * 0.6, vy: -fy * 0.6 + (kfxRand() - 0.5) * 0.6, vz: 10, life: 0.7, max: 0.7 });
  });
  if (K.boost > 0 && kfxRand() < 0.6) add([K.x - fx * 0.62, K.y - fy * 0.62], { kind: 'smoke', vx: -fx * 1.5, vy: -fy * 1.5, vz: 14, z: 6, life: 0.5, max: 0.5 });
  if (K.grass && K.vf > 2 && kfxRand() < 0.4) add(rear[kfxRand() < 0.5 ? 0 : 1], { kind: 'grass', vx: -fx * 1.4 + (kfxRand() - 0.5), vy: -fy * 1.4 + (kfxRand() - 0.5), vz: 50, g: 220, life: 0.4, max: 0.4 });
}

// ---------------------------------------------------------------------------------------------
// 計時賽（規則寫在 city.js CITY.kart.tt 的註解；圈數、罰秒在 config.js 的 kart_tt_*）

/** 計時賽的狀態。st＝起點線（中心線上最靠近 C.start 的那一點：x, y, a 開的方向, s 在一圈的哪裡），車子中心放在線上出發 */
function kartTTNew(st) {
  const L = kartLapLen(), N = Math.max(4, Math.round(L / KC().tt.gateGap));
  return { cd: tune.kart_tt_countdown, lit: 0, t: 0, lap: 0, lapT0: 0, st, N, next: 1, sA: st.s, dA: 0, lapDist: 0, px: st.x, py: st.y, side: 0,
    pen: 0, out: false, laps: [], done: false, flash: null };
}
/** a 除以 L 的餘數（0…L） */
function kartMod(a, L) { return ((a % L) + L) % L; }
/** 秒數寫成 52.34 */
function kartFmt(t) { return t.toFixed(2); }
/** 起跑燈：紅燈每秒多亮一顆（嗶一聲），亮滿以後變綠燈出發。畫面上的提示也在這裡倒數 */
function kartTTCount(K, dt) {
  const Q = K.tt, n = tune.kart_tt_countdown;
  if (Q.flash && (Q.flash.t -= dt) <= 0) Q.flash = null;
  if (Q.cd <= 0) return;
  const lit = n - Math.ceil(Q.cd) + 1;
  if (lit > Q.lit) { Q.lit = lit; sfxTone(659, 0.16, 'square', 0.05); }
  Q.cd -= dt;
  if (Q.cd <= 0) { Q.flash = { kind: 'go', t: 1 }; sfxTone(1318, 0.35, 'square', 0.06); events.push({ type: 'kart', what: 'tt-go' }); }
}
/**
 * 計時賽的一步（車子動完以後）：
 * 出界——四個輪子都超出路緣外緣（離中心線超過 half + curb）就算一次，開回賽道以前不重複算；
 * 檢查點——沿著賽道每 gateGap 格一個（看不見），要照順序經過。車子中心離路面邊緣 band 以內時，最近的中心線位置 s 從上次記下的地方（sA）
 *   往前了 f 格：f 不超過這段實際開的路（dA）加 kart_tt_cut_margin，就算一路開過來，中間的檢查點都算經過；
 *   往前跳太多（抄捷徑）就不算，記下的地方停在原處。開出去又開回原本那段（例如衝出彎道、開到隔壁那段路再回來）照樣算；
 * 過線——車子從起點線後面開過起點線（線的寬度＝路面加 band）就是跑完一圈，時間照這一步裡過線的位置內插；
 *   檢查點沒全部經過的那一圈不算成績。剛起步就倒車又開回來那種過線不算（這圈開不到半圈、也沒經過一半的檢查點）
 */
function kartTTStep(K, dt) {
  const C = KC(), R = C.track, X = C.tt, Q = K.tt, L = kartLapLen(), st = Q.st;
  if (Q.done) return;
  Q.t += dt;
  const fx = Math.cos(K.a), fy = Math.sin(K.a), lim = R.half + X.curb;
  const out = KART_WHEELS.every(([u, v]) => kartNearest(K.x + fx * u - fy * v, K.y + fy * u + fx * v).d > lim);
  if (out && !Q.out) { Q.pen++; Q.flash = { kind: 'pen', t: 1.6 }; sfxTone(196, 0.3, 'square', 0.05); events.push({ type: 'kart', what: 'tt-out', lap: Q.lap + 1, pen: Q.pen }); }
  Q.out = out;
  const px = Q.px, py = Q.py, moved = Math.hypot(K.x - px, K.y - py); Q.px = K.x; Q.py = K.y; Q.dA += moved; Q.lapDist += moved;
  const n = kartNearest(K.x, K.y);
  if (n.d <= R.half + X.band) {
    let f = kartMod(n.s - Q.sA, L); if (f > L / 2) f -= L;
    const m = Q.dA + tune.kart_tt_cut_margin;
    if (f > 0 && f <= m) {
      const rA = kartMod(Q.sA - st.s, L);
      while (Q.next < Q.N) { const dg = kartMod(Q.next * L / Q.N - rA, L); if (dg > 0 && dg <= f) Q.next++; else break; }
      Q.sA = n.s; Q.dA = 0;
    } else if (f <= 0 && f >= -m) { Q.sA = n.s; Q.dA = 0; } // 停著或倒車：一路退回來的
  }
  const tx = Math.cos(st.a), ty = Math.sin(st.a), prev = Q.side, side = (K.x - st.x) * tx + (K.y - st.y) * ty; Q.side = side;
  if (prev < 0 && side >= 0) {
    const k = prev / (prev - side), cx = px + (K.x - px) * k, cy = py + (K.y - py) * k, lat = Math.abs((cy - st.y) * tx - (cx - st.x) * ty);
    if (lat <= R.half + X.band && (Q.next > Q.N / 2 || Q.lapDist > L / 2)) kartTTLap(K, Q.t - dt * (1 - k), n);
  }
}
/** 跑完一圈（tc＝過線的時間、n＝過線時最近的中心線位置）：記下這圈的時間、出界次數、罰秒、有沒有漏掉檢查點；跑滿 kart_tt_laps 圈就結束（自動煞車、停下來下車） */
function kartTTLap(K, tc, n) {
  const Q = K.tt, add = Q.pen * tune.kart_tt_penalty, time = tc - Q.lapT0, cut = Q.next < Q.N;
  const rec = { n: Q.lap + 1, time, pen: Q.pen, add, total: time + add, cut };
  Q.laps.push(rec); Q.lap++; Q.lapT0 = tc; Q.pen = 0; Q.next = 1; Q.lapDist = 0; Q.sA = n.s; Q.dA = 0;
  const best = kartTTBest(Q.laps) === rec && Q.laps.length > 1;
  Q.flash = { kind: cut ? 'cut' : 'lap', rec, best, t: 2.6 };
  sfxTone(cut ? 330 : 988, 0.18, 'triangle', 0.07); if (!cut) sfxTone(1318, 0.22, 'triangle', 0.06, 0.12);
  if (cut) events.push({ type: 'kart', what: 'tt-cut', lap: rec.n });
  events.push({ type: 'kart', what: 'tt-lap', n: rec.n, time: rec.time, pen: rec.pen, total: rec.total, cut });
  if (Q.lap >= tune.kart_tt_laps) { Q.done = true; K.ending = true; Q.flash = { kind: 'done', rec, best, t: 3 }; }
}
/** 最快的一圈（抄捷徑的不算）；一圈都沒有就是 null */
function kartTTBest(laps) { return laps.filter(r => !r.cut).reduce((b, r) => (!b || r.total < b.total ? r : b), null); }
/** 下車時（跑完、時間到、自己下車）：算成績、更新最佳紀錄、打開成績單（quiet 時只記紀錄）。不是計時賽就回傳 null */
function kartTTFinish(K, why) {
  const Q = K.tt; if (!Q) return null;
  K.tt = null;
  const best = kartTTBest(Q.laps), prev = prog.kartBest, record = !!best && (prev == null || best.total < prev);
  if (record) { prog.kartBest = best.total; saveProg(); }
  events.push({ type: 'kart', what: 'tt-result', laps: Q.laps.length, best: best ? best.total : null, record });
  if (why !== 'quiet') kartTTResult(Q.laps, best, record, prev);
  return { best, record };
}
/** 成績單：每一圈的時間、出界罰秒、取哪一圈、最佳紀錄 */
function kartTTResult(laps, best, record, prev) {
  const X = KC().tt, p = tune.kart_tt_penalty;
  const rows = laps.map(r => `<tr class="${r === best ? 'best' : ''}${r.cut ? ' cut' : ''}"><td>${X.resLap.replace('{n}', r.n)}</td>` +
    (r.cut ? `<td colspan="3">${X.resCut}</td>` : `<td>${kartFmt(r.time)} 秒</td><td>${r.pen ? X.resPen.replace('{k}', r.pen).replace('{p}', r.add) : X.resClean}</td><td><b>${kartFmt(r.total)} 秒</b></td>`) + '</tr>').join('');
  const main = best ? `<p class="kt-best">${X.resBest.replace('{t}', kartFmt(best.total)).replace('{n}', best.n)}${record ? `<span class="kt-new">${X.resRecord}</span>` : ''}</p>`
    : `<p>${laps.length ? X.resAllCut : X.resNone}</p>`;
  const sub = prev == null ? '' : record ? X.resPrev.replace('{t}', kartFmt(prev)) : X.best.replace('{t}', kartFmt(prev));
  const m = openModal(`<div style="width:660px"><h2>${X.resTitle}</h2>${rows ? `<table class="kt-res">${rows}</table>` : ''}${main}
    ${sub ? `<p class="sub">${sub}</p>` : ''}<p class="sub">${X.resRule.replace('{p}', p)}</p>
    <div class="row"><button class="btn warm" id="ktOk">${X.resOk}</button></div></div>`);
  m.querySelector('#ktOk').onclick = () => { SFX.click(); closeModal(m); };
  if (record) { sfxTone(988, 0.15, 'triangle', 0.07); sfxTone(1318, 0.3, 'triangle', 0.07, 0.15); }
  return m;
}

// ---------------------------------------------------------------------------------------------
// 引擎聲（Web Audio 即時合成，跟著音效音量；暫停、開視窗、切到別的分頁時安靜）

let KART_SND = null;
function kartEngine(on) {
  if (on && !KART_SND && audio) {
    const ac = audio.ac, o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o2.type = 'triangle'; f.type = 'lowpass'; f.frequency.value = 500; f.Q.value = 3; g.gain.value = 0.0001;
    o.frequency.value = 46; o2.frequency.value = 92;
    o.connect(f); o2.connect(f); f.connect(g); g.connect(audio.sfx || audio.out); o.start(); o2.start();
    KART_SND = { o, o2, f, g };
  }
  if (!on && KART_SND) {
    const S = KART_SND, t = audio.ac.currentTime; KART_SND = null;
    S.g.gain.setTargetAtTime(0.0001, t, 0.05); S.o.stop(t + 0.3); S.o2.stop(t + 0.3);
  }
}
/** v 往前的速度、gas 有沒有踩油門、live 現在該不該出聲 */
function kartEngineTune(v, gas, live) {
  const S = KART_SND; if (!S) return;
  const t = audio.ac.currentTime, k = Math.min(1.6, Math.abs(v) / tune.kart_max_speed);
  const vol = live && prog.settings.sound ? (0.05 + (gas ? 0.05 : 0)) * tune.kart_engine_volume : 0.0001;
  S.g.gain.setTargetAtTime(vol, t, 0.06);
  S.o.frequency.setTargetAtTime(46 + k * 80, t, 0.08); S.o2.frequency.setTargetAtTime(92 + k * 160, t, 0.08);
  S.f.frequency.setTargetAtTime(380 + k * 900, t, 0.1);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) kartEngineTune(0, false, false); });

// ---------------------------------------------------------------------------------------------
// 操作：按住畫面朝那邊開；畫面上的「甩尾」「下車」鍵

canvas.addEventListener('pointerdown', e => {
  const K = scene === 'play' && state.mode === 'town' && state.town.kart;
  if (!K || state.modalOpen) return;
  K.ptr = toLogical(e.clientX, e.clientY); K.ptrId = e.pointerId;
});
addEventListener('pointermove', e => { const K = state && state.town && state.town.kart; if (K && K.ptr && e.pointerId === K.ptrId) K.ptr = toLogical(e.clientX, e.clientY); });
function kartPointerUp(e) { const K = state && state.town && state.town.kart; if (K && e.pointerId === K.ptrId) K.ptr = null; }
addEventListener('pointerup', kartPointerUp); addEventListener('pointercancel', kartPointerUp);

/** 開車時畫面下方的面板：剩下的秒數（計時賽是第幾圈、這圈的時間、罰秒、最快一圈）、甩尾集氣、甩尾鍵、下車鍵 */
(function buildKartHud() {
  const el = $('#kartHud'), H = KC().hud; if (!el) return;
  el.innerHTML = `<div class="kh-row kh-ttrow hide" id="khTTRow"><span class="kh-time"><span id="khTTLab"></span><b id="khTTNum"></b><span id="khTTUnit"></span></span><span class="kh-tt hide" id="khTT"></span></div>
    <div class="kh-row"><span class="kh-time" id="khTimeBox">${H.time}<b id="khTime">0</b>${H.sec}</span>
    <span class="kh-lab">${H.charge}</span><span class="kh-meter"><i id="khCharge"></i></span>
    <button class="kh-btn" id="khDrift">${H.drift}</button><button class="kh-btn ghost" id="khExit">${H.exit}</button></div>
    <div class="kh-help">${H.help}</div>`;
  const d = $('#khDrift'), off = () => { KART_UI.drift = false; d.classList.remove('on'); };
  d.addEventListener('pointerdown', e => { e.stopPropagation(); KART_UI.drift = true; d.classList.add('on'); try { d.setPointerCapture(e.pointerId); } catch (err) { /* 沒抓到也能用 */ } });
  d.addEventListener('pointerup', off); d.addEventListener('pointercancel', off); d.addEventListener('lostpointercapture', off);
  $('#khExit').addEventListener('click', () => { const K = state.town.kart; if (K) K.exitAsk = true; }); // 下一步才下車，邏輯照樣在固定步長裡跑
})();
/** syncUI 呼叫：面板要不要顯示 */
function kartHudSync(on) { const el = $('#kartHud'); if (el) el.classList.toggle('hide', !on); if (!on) KART_UI.drift = false; }
const KHUD = { key: '', w: -1, c: '' };
/** 每一格畫面呼叫一次（syncUI）：更新面板的數字；暫停或打開視窗時讓引擎安靜 */
function kartFrame() {
  const K = state && state.town && state.town.kart;
  if (!K) { if (KART_SND) kartEngine(false); KHUD.key = ''; return; }
  if (!(scene === 'play' && state.mode === 'town' && !state.modalOpen && !state.dialog && !state.busy)) kartEngineTune(0, false, false);
  const Q = K.tt, X = KC().tt;
  let key;
  if (Q) { // 計時賽：上面一排是第幾圈、這圈的時間、罰秒、最快一圈（剩下的秒數不顯示）
    const best = kartTTBest(Q.laps);
    const lab = Q.cd > 0 ? X.hudReady : Q.done ? X.hudDone : X.hudLap.replace('{i}', Q.lap + 1).replace('{n}', tune.kart_tt_laps);
    const num = Q.cd > 0 ? String(Math.ceil(Q.cd)) : Q.done ? (best ? kartFmt(best.total) : '—') : (Q.t - Q.lapT0).toFixed(1);
    const unit = Q.cd > 0 || (Q.done && !best) ? '' : KC().hud.sec;
    const tt = [Q.pen && !Q.done ? `<em>${X.hudPen.replace('{s}', Q.pen * tune.kart_tt_penalty)}</em>` : '', best && !Q.done ? X.hudBest.replace('{t}', kartFmt(best.total)) : ''].filter(Boolean).join('　');
    key = ['tt', lab, num, unit, tt].join('|');
    if (key !== KHUD.key) {
      $('#khTTLab').textContent = lab; $('#khTTNum').textContent = num; $('#khTTUnit').textContent = unit;
      const e = $('#khTT'); e.innerHTML = tt; e.classList.toggle('hide', !tt);
    }
  } else {
    const s = Math.max(0, Math.ceil(K.time)); key = 'free|' + s;
    if (key !== KHUD.key) { $('#khTime').textContent = s; $('#khTimeBox').classList.toggle('low', s <= 10); }
  }
  if (key !== KHUD.key) { KHUD.key = key; $('#khTTRow').classList.toggle('hide', !Q); $('#khTimeBox').classList.toggle('hide', !!Q); }
  const lv = K.drift ? kartLevel(K.charge) : 0, w = K.drift ? Math.round(Math.min(1, K.charge / tune.kart_drift_lv2) * 100) : K.boost > 0 ? 100 : 0;
  const c = K.boost > 0 && !K.drift ? 'boost' : lv ? 'l' + lv : '';
  if (w !== KHUD.w || c !== KHUD.c) { KHUD.w = w; KHUD.c = c; const i = $('#khCharge'); i.style.width = w + '%'; i.className = c; }
}
/** 左上角的地名 */
function kartWhereHTML(driving) {
  const C = KC(), K = state.town && state.town.kart;
  return `${C.name} <span class="tag">${driving ? (K && K.tt ? C.tt.whereTT : C.whereDriving) : C.whereTag.replace('{p}', tune.kart_price)}</span>`;
}

// ---------------------------------------------------------------------------------------------
// 畫面

/** 顏色變亮或變暗（k > 1 變亮） */
function kShade(hex, k) {
  const c = [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.substr(i, 2), 16) * k))));
  return `rgb(${c.join(',')})`;
}
/**
 * 等角的長方體（車殼、輪子、座椅）：中心 (cx, cy)、方向 a、長 l、寬 w、高度 z0…z1（px）。
 * 四個側面由遠到近畫，最後畫頂面；朝畫面右邊的面用 s1、朝左邊的用 s2
 */
function kBox(cx, cy, a, l, w, z0, z1, top, s1, s2) {
  const f = [Math.cos(a), Math.sin(a)], r = [-f[1], f[0]];
  const c = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => [cx + f[0] * u * l / 2 + r[0] * v * w / 2, cy + f[1] * u * l / 2 + r[1] * v * w / 2]);
  const faces = [0, 1, 2, 3].map(i => {
    const p = c[i], q = c[(i + 1) % 4], nx = (p[0] + q[0]) / 2 - cx, ny = (p[1] + q[1]) / 2 - cy;
    return { p, q, d: p[0] + p[1] + q[0] + q[1], col: nx >= ny ? s1 : s2 };
  }).sort((A, B) => A.d - B.d);
  for (const F of faces) poly([iso(F.p[0], F.p[1], z0), iso(F.q[0], F.q[1], z0), iso(F.q[0], F.q[1], z1), iso(F.p[0], F.p[1], z1)], F.col);
  poly(c.map(p => iso(p[0], p[1], z1)), top);
}
/** 在格子座標裡畫：把等角投影設成畫布的變換，投影出來自然貼著地面。座標、線寬、虛線長度都乘上 KG（1 格＝KG 單位，約 1 px） */
const KG = 40;
function kartInGrid(fn) { ctx.save(); ctx.transform(ISO.hw / KG, ISO.hh / KG, -ISO.hw / KG, ISO.hh / KG, -camX, -camY); fn(); ctx.restore(); }
/**
 * 賽道中心線的 Path2D（座標乘上 KG）：fill 是整圈（草地），strokes 把一圈切成每段 40 點、和下一段重疊 2 點的幾段，
 * 每段記著它從一圈的哪裡開始（off），虛線才接得起來。一整圈當一條線描邊時，WebKit 會在接近終點的地方漏畫一個接縫，路面裂出一條細縫。
 * 場地不會變，做一次就記住
 */
let KART_PATH = null;
function kartPath() {
  if (KART_PATH) return KART_PATH;
  const L = kartLine(), n = L.length, P = (q, path, first) => first ? path.moveTo(q[0] * KG, q[1] * KG) : path.lineTo(q[0] * KG, q[1] * KG);
  const fill = new Path2D(); L.forEach((q, i) => P(q, fill, !i)); fill.closePath();
  const at = [0]; for (let i = 1; i <= n + 2; i++) { const a = L[(i - 1) % n], b = L[i % n]; at.push(at[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const strokes = [];
  for (let s0 = 0; s0 < n; s0 += 40) { const path = new Path2D(); for (let i = s0; i <= s0 + 42; i++) P(L[i % n], path, i === s0); strokes.push({ path, off: at[s0] * KG }); }
  return (KART_PATH = { fill, strokes });
}
/** 地上的字（跟著地面斜，像漆在柏油上） */
function kartPaintText(s, gx, gy, size, col) {
  const [x, y] = iso(gx, gy);
  ctx.save(); ctx.translate(x, y); ctx.transform(ISO.hw / 40, ISO.hh / 40, -ISO.hw / 40, ISO.hh / 40, 0, 0);
  ctx.fillStyle = col; ctx.font = `bold ${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 0, 0);
  ctx.restore();
}
/** 場地的地面（drawTown 在夜色遮罩之前呼叫）：柏油、賽道、草地、路緣、起點線、練習圈、停車格、胎痕 */
function drawKartGround(T, t) {
  const C = KC(), P = C.pad, R = C.track;
  const corners = [[P.x0, P.y0], [P.x1, P.y0], [P.x1, P.y1], [P.x0, P.y1]].map(([x, y]) => iso(x, y));
  if (corners.every(c => c[0] < -40) || corners.every(c => c[0] > W + 40) || corners.every(c => c[1] < -40) || corners.every(c => c[1] > H + 40)) return;
  poly(corners, dc('#394159'), 'rgba(20,28,60,0.45)', 1.5);
  // 賽道：中間的草地 → 紅白路緣（比路面寬一點，兩邊各露出一條）→ 路面 → 中線虛線 → 起點線
  const TP = kartPath(), half = R.half * KG, st = kartNearest(C.start[0], C.start[1]), g = KG;
  const each = (base) => TP.strokes.forEach(S => { ctx.lineDashOffset = base + S.off; ctx.stroke(S.path); });
  kartInGrid(() => {
    ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
    ctx.fillStyle = dc('#2A3F4E'); ctx.fill(TP.fill);
    ctx.lineWidth = half * 2 + 0.3 * g; ctx.setLineDash([0.45 * g, 0.45 * g]);
    ctx.strokeStyle = dc('#7E3440'); each(0);
    ctx.strokeStyle = dc('#7C8299'); each(0.45 * g);
    ctx.setLineDash([]); ctx.lineWidth = half * 2; ctx.strokeStyle = dc('#2F364C'); each(0);
    ctx.setLineDash([0.28 * g, 0.34 * g]); ctx.lineWidth = 0.05 * g; ctx.strokeStyle = dc('#5D6585'); each(0); ctx.setLineDash([]); ctx.lineDashOffset = 0;
    ctx.translate(st.x * g, st.y * g); ctx.rotate(st.a);
    const rows = 6, hgt = half * 2 / rows;
    for (let j = 0; j < rows; j++) for (let k = 0; k < 2; k++) { ctx.fillStyle = (j + k) % 2 ? dc('#1C1F2C') : dc('#7C8299'); ctx.fillRect((k - 1) * 0.16 * g, -half + j * hgt, 0.16 * g, hgt); }
  });
  // 草地上的小草叢（和小城草地同一個樣子）
  ctx.fillStyle = dc('#21323F');
  for (const [gx, gy] of kartTufts()) {
    const [tx, ty] = iso(gx, gy); if (tx < -30 || tx > W + 30 || ty < -20 || ty > H + 20) continue;
    ctx.beginPath(); ctx.arc(tx - 5, ty, 5, Math.PI, 0); ctx.arc(tx + 3, ty - 1, 6, Math.PI, 0); ctx.arc(tx + 10, ty, 4, Math.PI, 0); ctx.fill();
  }
  // 漆在地上的字：彎道編號、主直線下面的出發方向和 PIT
  const ink = dc('#5D6585');
  C.corners.forEach(([n, gx, gy]) => kartPaintText(String(n), gx, gy, 34, ink));
  kartPaintText(C.startPaint.text, C.startPaint.gx, C.startPaint.gy, 26, ink);
  kartPaintText(C.pitPaint.text, C.pitPaint.gx, C.pitPaint.gy, 90, ink);
  // 甩尾練習圈
  const D = C.driftRing; ctx.setLineDash([12, 9]); ctx.strokeStyle = dc('#5D6585'); ctx.lineWidth = 3; ctx.beginPath();
  for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, [x, y] = iso(D.gx + Math.cos(a) * D.r, D.gy + Math.sin(a) * D.r); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.stroke(); ctx.setLineDash([]);
  kartPaintText(C.paint.text, C.paint.gx, C.paint.gy, 22, dc('#5D6585'));
  // 停車格
  ctx.strokeStyle = dc('#5D6585'); ctx.lineWidth = 2; ctx.beginPath();
  C.lineup.forEach((L, i) => [L.gy - 0.5, ...(i === C.lineup.length - 1 ? [L.gy + 0.5] : [])].forEach(y => { const a = iso(L.gx - 0.6, y), b = iso(P.x1 - C.wall, y); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }));
  ctx.stroke();
  // 胎痕：越舊越淡（最多留 360 段）
  const S = T.kartSkid, n = S.length;
  if (n) {
    ctx.lineCap = 'round'; ctx.lineWidth = 4;
    for (let g = 0; g < 6; g++) {
      ctx.strokeStyle = `rgba(14,16,26,${0.1 + 0.05 * g})`; ctx.beginPath();
      for (let i = Math.floor(n * g / 6); i < Math.floor(n * (g + 1) / 6); i++) { const s = S[i], a = iso(s[0], s[1]), b = iso(s[2], s[3]); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
      ctx.stroke();
    }
  }
}
/** 賽道圍起來的草地上，偶爾一小叢草（格子的挑法和小城的草地一樣；離路面太近的不要）。場地不會變，算一次就記住 */
let KART_TUFTS = null;
function kartTufts() {
  if (KART_TUFTS) return KART_TUFTS;
  const C = KC(), P = C.pad, out = [];
  for (let gy = Math.ceil(P.y0); gy < P.y1 - 1; gy++) for (let gx = Math.ceil(P.x0); gx < P.x1 - 1; gx++) {
    if ((gx * 7 + gy * 13) % 9 !== 0) continue;
    const x = gx + 0.5, y = gy + 0.5;
    if (kartInside(x, y) && kartNearest(x, y).d > C.track.half + 0.8) out.push([x, y]);
  }
  return (KART_TUFTS = out);
}
/** 一疊輪胎（n 個高；stripe 0 白、1 紅） */
function drawTireStack(gx, gy, n, stripe) {
  const [x, y] = iso(gx, gy);
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, y + 1, 16, 6, 0, 0, 7); ctx.fill();
  for (let k = 0; k < n; k++) {
    const yy = y - k * 8;
    ctx.fillStyle = dc('#1C1F2C'); ctx.beginPath(); ctx.ellipse(x, yy - 1, 13, 5.5, 0, 0, Math.PI); ctx.fill(); ctx.fillRect(x - 13, yy - 8, 26, 7);
    if (k === n - 1) { ctx.fillStyle = stripe ? '#C8473B' : '#E8E2D6'; ctx.fillRect(x - 13, yy - 6, 26, 3); }
    ctx.fillStyle = '#2E3140'; ctx.beginPath(); ctx.ellipse(x, yy - 8, 13, 5.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#12131A'; ctx.beginPath(); ctx.ellipse(x, yy - 8, 5.5, 2.4, 0, 0, 7); ctx.fill();
  }
}
/** 三角錐：站著或倒在地上 */
function drawCone(c) {
  const [x, y] = iso(c.x, c.y);
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, y, 9, 4, 0, 0, 7); ctx.fill();
  if (!c.down) {
    poly([[x - 9, y], [x, y - 4], [x + 9, y], [x, y + 4]], '#D96A2C');
    poly([[x - 6, y - 2], [x + 6, y - 2], [x + 1.5, y - 22], [x - 1.5, y - 22]], '#F08A3C');
    poly([[x - 4.6, y - 9], [x + 4.6, y - 9], [x + 3.6, y - 13], [x - 3.6, y - 13]], '#FFF4E2');
    return;
  }
  ctx.save(); ctx.translate(x, y - 5); ctx.rotate(c.rot);
  poly([[-10, -6], [-10, 6], [11, 1.5], [11, -1.5]], '#F08A3C');
  poly([[-3, -4.5], [-3, 4.5], [1, 3.4], [1, -3.4]], '#FFF4E2');
  ctx.fillStyle = '#D96A2C'; ctx.fillRect(-12, -7, 3, 14);
  ctx.restore();
}
/** 出租亭：小小一間，櫃台窗口面向場地，裡面坐著顧場的阿姨；屋頂上的牌子和格子旗 */
function drawKartBooth(t) {
  const C = KC(), B = C.booth, { gx, gy0, w, d, h } = B, gy1 = gy0 + d, gx1 = gx + w;
  const P = (u, z, out = 0) => iso(gx + u, gy1 + out, z), Q = (v, z) => iso(gx1, gy0 + v, z);
  poly([iso(gx - 0.1, gy0 - 0.1), iso(gx1 + 0.2, gy0 - 0.1), iso(gx1 + 0.2, gy1 + 0.3), iso(gx - 0.1, gy1 + 0.3)], 'rgba(0,0,0,0.2)');
  poly([P(0, 0), P(w, 0), P(w, h), P(0, h)], dc('#3A4A80'));
  poly([Q(0, 0), Q(d, 0), Q(d, h), Q(0, h)], dc('#4A5C96'));
  poly([iso(gx, gy0, h), iso(gx1, gy0, h), iso(gx1, gy1, h), iso(gx, gy1, h)], dc(PAL.roof));
  const win = [P(0.2, 18), P(w - 0.2, 18), P(w - 0.2, 46), P(0.2, 46)];
  poly(win, '#F7DFB0');
  clipPoly(win, () => { const [ax, ay] = P(w / 2, 0); glow(ax, ay - 30, 50, 0.3 * (1 - DAY_K * 0.7), '255,190,110'); drawFolk(ax, ay + 6, C.staff.look, t, -1, 0); });
  poly(win, null, dc('#22305A'), 2.5);
  poly([P(0.1, 18), P(w - 0.1, 18), P(w - 0.1, 18, 0.25), P(0.1, 18, 0.25)], '#C99B6B', '#8C6A4A', 1); // 櫃台
  const n = Math.round(w * 3); // 條紋遮陽棚
  for (let i = 0; i < n; i++) { const u0 = 0.05 + (w - 0.1) * i / n, u1 = 0.05 + (w - 0.1) * (i + 1) / n; poly([P(u0, 54), P(u1, 54), P(u1, 47, 0.28), P(u0, 47, 0.28)], i % 2 ? '#FFF3E2' : '#E2574C'); }
  // 屋頂上的牌子（立著、正對鏡頭）
  const [sx, sy] = iso(gx + w / 2, gy0 + d / 2, h);
  ctx.strokeStyle = dc('#1A2244'); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx - 30, sy); ctx.lineTo(sx - 30, sy - 22); ctx.moveTo(sx + 30, sy); ctx.lineTo(sx + 30, sy - 22); ctx.stroke();
  ctx.fillStyle = '#F3E6CF'; rr(sx - 50, sy - 46, 100, 26, 6); ctx.fill(); ctx.strokeStyle = '#B5862D'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = PAL.ink; ctx.font = `bold 15px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(C.boothSign, sx, sy - 33);
  // 格子旗（減少動態效果時不飄）
  const [fx, fy] = iso(gx1, gy1, h), wave = RM() ? 0 : Math.sin(t * 5) * 2;
  ctx.strokeStyle = dc('#1A2244'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 40); ctx.stroke();
  for (let j = 0; j < 3; j++) for (let k = 0; k < 4; k++) { ctx.fillStyle = (j + k) % 2 ? '#1C1F2C' : '#FFFFFF'; ctx.fillRect(fx + 1 + k * 5, fy - 40 + j * 5 + wave * (k / 4), 5, 5); }
}
/** 一台卡丁車（K：x, y, a 車頭方向, col；開車中的還有 steer、hop、boost、drift）。driver：畫阿澄和後座的貓 */
function drawKart(K, t, driver) {
  const fx = Math.cos(K.a), fy = Math.sin(K.a), rx = -fy, ry = fx, zh = K.hop ? Math.sin(K.hop * Math.PI) * 7 : 0;
  const at = (u, v) => [K.x + fx * u + rx * v, K.y + fy * u + ry * v]; // 車身座標（u 往前、v 往右，格）→ 小城格子
  const box = (u, v, l, w, za, zb, top, s1, s2, a = K.a) => { const p = at(u, v); kBox(p[0], p[1], a, l, w, za + zh, zb + zh, top, s1, s2); };
  { const [x, y] = iso(K.x, K.y); if (x < -80 || x > W + 80 || y < -60 || y > H + 100) return; }
  poly([[0.66, 0.48], [0.66, -0.48], [-0.64, -0.48], [-0.64, 0.48]].map(([u, v]) => { const p = at(u, v); return iso(p[0], p[1], 0); }), 'rgba(0,0,0,0.28)');
  // 甩尾集氣：後輪下面的光（減少動態效果時沒有火花，就靠這個看段數）
  const lv = K.drift ? kartLevel(K.charge) : 0;
  if (lv) [-1, 1].forEach(v => { const p = at(-0.36, v * 0.4), [x, y] = iso(p[0], p[1], 2); glow(x, y, 18, 0.7, lv === 2 ? '255,170,70' : '130,205,255'); });
  const wheels = KART_WHEELS.map(([u, v], k) => { const p = at(u, v); return { u, v, front: k < 2, d: p[0] + p[1] }; });
  const mid = K.x + K.y, wheel = W2 => box(W2.u, W2.v, 0.3, W2.front ? 0.16 : 0.2, 0, 8, '#2B2D3C', '#16171F', '#1E2030', K.a + (W2.front ? (K.steer || 0) * 0.4 : 0));
  wheels.filter(W2 => W2.d < mid).forEach(wheel);
  box(0, 0, 1.08, 0.62, 3, 6, '#3A3D4C', '#24262F', '#2D3039');                                     // 底盤
  box(0.02, 0, 0.82, 0.5, 6, 11, K.col, kShade(K.col, 0.72), kShade(K.col, 0.55));                  // 車殼
  box(0.5, 0, 0.22, 0.6, 3, 8, kShade(K.col, 1.12), kShade(K.col, 0.8), kShade(K.col, 0.62));        // 車頭
  box(-0.56, 0, 0.1, 0.72, 3, 7, '#2D3039', '#1A1C24', '#22242C');                                   // 後保險桿
  wheels.filter(W2 => W2.d >= mid).forEach(wheel);
  // 車上的東西照遠近畫：引擎（後座的貓坐在上面）、座椅與阿澄、方向盤
  const parts = [
    { u: -0.4, f: () => { box(-0.4, 0, 0.18, 0.3, 11, 16, '#9AA0B0', '#6E7484', '#5A6070'); if (driver) kartCat(K, at(-0.42, 0), zh, t); } },
    { u: -0.16, f: () => { box(-0.2, 0, 0.1, 0.36, 11, 22, '#2D3039', '#1E2028', '#24262F'); if (driver) kartDriver(K, at(-0.08, 0), zh); } },
    { u: 0.24, f: () => { const p = at(0.24, 0), [x, y] = iso(p[0], p[1], 11 + zh), [x2, y2] = iso(p[0], p[1], 19 + zh); ctx.strokeStyle = '#1E2028'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x2, y2, 6, 3, 0, 0, 7); ctx.stroke(); } },
  ];
  parts.forEach(p => { const q = at(p.u, 0); p.d = q[0] + q[1]; });
  parts.sort((A, B) => A.d - B.d).forEach(p => p.f());
  if (K.boost > 0) { // 加速：排氣管噴火
    const a = at(-0.62, 0), b = at(-0.62 - 0.5 - (RM() ? 0 : Math.sin(t * 40) * 0.12), 0), c = at(-0.62, 0.12), e = at(-0.62, -0.12);
    const A = iso(a[0], a[1], 12 + zh), Bp = iso(b[0], b[1], 12 + zh), Cp = iso(c[0], c[1], 12 + zh), E = iso(e[0], e[1], 12 + zh);
    glow(A[0], A[1], 26, 0.6, '255,170,70');
    poly([Cp, Bp, E], 'rgba(255,170,70,0.9)'); poly([iso(...at(-0.62, 0.06), 12 + zh), iso(...at(-0.62 - 0.3, 0), 12 + zh), iso(...at(-0.62, -0.06), 12 + zh)], 'rgba(255,240,180,0.95)');
  }
  if (driver && LAMP_ON > 0.2) { const p = at(1.5, 0), [x, y] = iso(p[0], p[1], 0); glow(x, y, 48, 0.32 * LAMP_ON, '255,236,190'); } // 夜裡的車頭燈
}
/** 坐在車上的阿澄：只畫腰以上，戴著車子顏色的安全帽 */
function kartDriver(K, p, zh) {
  const [x, y] = iso(p[0], p[1], 10 + zh), s = 0.5, fy = y + 44 * s;
  ctx.save(); ctx.beginPath(); ctx.rect(x - 40, y - 110, 80, 107); ctx.clip();
  NO_SHADOW = true; drawHero(x, fy, s, K.dir, 0, 'calm'); NO_SHADOW = false;
  ctx.restore();
  const hy = fy - 122 * s; // 頭的中心（眼睛的高度）；安全帽蓋到眉毛上面
  ctx.fillStyle = K.col; ctx.beginPath(); ctx.arc(x, hy - 2, 15, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(x - 14, hy - 9, 28, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(x - K.dir * 6, hy - 12, 4, 2.2, -0.5 * K.dir, 0, 7); ctx.fill();
}
/** 後座的貓 */
function kartCat(K, p, zh, t) {
  const [x, y] = iso(p[0], p[1], 16 + zh);
  NO_SHADOW = true; drawCat(x, y, 0.42, K.dir, t, true); NO_SHADOW = false;
}
/** drawTown 呼叫：把卡丁車場要依深度排序的東西放進 items */
function kartItems(items, t) {
  const C = KC(), T = state.town, open = kartOpen();
  const vis = (gx, gy) => { const [x, y] = iso(gx, gy); return x > -80 && x < W + 80 && y > -100 && y < H + 120; };
  items.push({ d: C.sign.gx + C.sign.gy, f: () => drawSignpost(C.sign.gx, C.sign.gy, C.signText) });
  if (!open) items.push({ d: (C.branch[0] + C.branch[1]) / 2 + C.gateGy, f: () => drawBarrier(C.branch[0] - 0.1, C.branch[1] + 0.1, C.gateGy, C.gateSign) });
  for (const w of KART_WALL) if (vis(w[0], w[1])) items.push({ d: w[0] + w[1], f: () => drawTireStack(w[0], w[1], 2, w[2]) });
  C.tires.forEach(([x, y], i) => { if (vis(x, y)) items.push({ d: x + y, f: () => drawTireStack(x, y, 3, i % 2) }); });
  T.kartCones.forEach(c => { if (vis(c.x, c.y)) items.push({ d: c.x + c.y, f: () => drawCone(c) }); });
  const B = C.booth; if (vis(B.gx, B.gy0 + B.d)) items.push({ d: B.gx + B.w / 2 + B.gy0 + B.d / 2 + 0.3, f: () => drawKartBooth(t) });
  const taken = [T.kart ? T.kart.i : -1, T.kartParked ? T.kartParked.i : -1];
  C.lineup.forEach((L, i) => { if (!taken.includes(i)) items.push({ d: L.gx + L.gy, f: () => drawKart({ x: L.gx, y: L.gy, a: Math.PI, col: C.karts[i].col }, t, false) }); });
  if (T.kartParked) { const K = T.kartParked; items.push({ d: K.x + K.y, f: () => drawKart(K, t, false) }); }
  if (T.kart) { const K = T.kart; items.push({ d: K.x + K.y, f: () => drawKart(K, t, true) }); }
}
/** 輪胎牆：沿場地四邊每半格一疊，上緣留出小路的缺口和出租亭（[gx, gy, 條紋]） */
const KART_WALL = (() => {
  const C = KC(), P = C.pad, e = C.wall / 2, out = [];
  let k = 0;
  for (let x = P.x0 + 0.25; x < P.x1 - 0.1; x += 0.5) { if (x < C.gap[0] || x > C.gap[1]) out.push([x, P.y0 + e, k++ % 2]); }
  for (let y = P.y0 + 0.25; y < P.y1 - 0.1; y += 0.5) out.push([P.x1 - e, y, k++ % 2]);
  for (let x = P.x0 + 0.25; x < P.x1 - 0.1; x += 0.5) out.push([x, P.y1 - e, k++ % 2]);
  for (let y = P.y0 + 0.25; y < P.y1 - 0.1; y += 0.5) out.push([P.x0 + e, y, k++ % 2]);
  return out;
})();
/** drawTown 排序畫完之後呼叫：火花、煙、草屑 */
function drawKartFx() {
  const T = state.town; if (!T || !T.kartFx.length) return;
  for (const p of T.kartFx) {
    const [x, y] = iso(p.x, p.y, p.z), k = Math.max(0, p.life / p.max);
    if (p.kind === 'spark') { ctx.fillStyle = `rgba(${p.col},${k})`; ctx.beginPath(); ctx.arc(x, y, 1.5 + 1.5 * k, 0, 7); ctx.fill(); glow(x, y, 8, 0.5 * k, p.col); }
    else if (p.kind === 'grass') { ctx.fillStyle = `rgba(120,170,90,${k})`; ctx.fillRect(x - 1.5, y - 1.5, 3, 3); }
    else { ctx.fillStyle = `rgba(220,222,230,${0.35 * k})`; ctx.beginPath(); ctx.arc(x, y, 4 + (1 - k) * 10, 0, 7); ctx.fill(); }
  }
}
/** drawTown 呼叫：站在出租亭前面時的提示 */
function drawKartPrompt(T) {
  if (!T.nearBooth || T.kart || state.dialog) return;
  const B = KC().booth, [x, y] = iso(B.gx + B.w / 2, B.gy0 + B.d, B.h + 70);
  bubbleTag(x, y, KC().talk);
}
/**
 * 小地圖的形狀（螢幕 px）：照畫面的等角方向畫（格子 (x, y) → (x − y, (x + y) / 2)），車子往哪邊開，地圖上的點就往哪邊動。
 * 放在左下角；場地不會變，算一次就記住
 */
let KART_MAP = null;
function kartMapGeom() {
  if (KART_MAP) return KART_MAP;
  const C = KC(), P = C.pad, pr = (x, y) => [x - y, (x + y) / 2];
  const cs = [[P.x0, P.y0], [P.x1, P.y0], [P.x1, P.y1], [P.x0, P.y1]].map(([x, y]) => pr(x, y));
  const u0 = Math.min(...cs.map(c => c[0])), u1 = Math.max(...cs.map(c => c[0])), v0 = Math.min(...cs.map(c => c[1])), v1 = Math.max(...cs.map(c => c[1]));
  const mw = 250, k = mw / (u1 - u0), mh = (v1 - v0) * k, pad = 12, top = 30;
  const box = { x: 14, w: mw + pad * 2, h: mh + top + pad }; box.y = H - 14 - box.h;
  const to = (x, y) => { const [u, v] = pr(x, y); return [box.x + pad + (u - u0) * k, box.y + top + (v - v0) * k]; };
  const track = new Path2D(); kartLine().forEach((p, i) => { const [x, y] = to(p[0], p[1]); i ? track.lineTo(x, y) : track.moveTo(x, y); }); track.closePath();
  return (KART_MAP = { box, to, track, pad: cs.map(c => [box.x + pad + (c[0] - u0) * k, box.y + top + (c[1] - v0) * k]) });
}
/** drawTown 呼叫：開車時左下角的賽道小地圖（場地、賽道、起點、出租亭、自己的車） */
function drawKartMap(T, t) {
  const K = T.kart; if (!K || state.finale) return;
  const C = KC(), M = kartMapGeom(), b = M.box;
  ctx.save();
  ctx.fillStyle = 'rgba(27,37,71,0.86)'; rr(b.x, b.y, b.w, b.h, 14); ctx.fill(); ctx.strokeStyle = '#4C5E98'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#FFE7AE'; ctx.font = `bold 15px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(C.map, b.x + 14, b.y + 17);
  poly(M.pad, 'rgba(255,255,255,0.07)', 'rgba(255,255,255,0.28)', 1);
  ctx.lineJoin = 'round'; ctx.strokeStyle = '#A8AFC8'; ctx.lineWidth = 5; ctx.stroke(M.track);
  const st = kartNearest(C.start[0], C.start[1]), n = [-Math.sin(st.a), Math.cos(st.a)], h = C.track.half;
  const s0 = M.to(st.x + n[0] * h, st.y + n[1] * h), s1 = M.to(st.x - n[0] * h, st.y - n[1] * h);
  ctx.strokeStyle = '#FFFBF2'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(s0[0], s0[1]); ctx.lineTo(s1[0], s1[1]); ctx.stroke(); // 起點線
  const B = C.booth, [bx, by] = M.to(B.gx + B.w / 2, B.gy0 + B.d / 2);
  ctx.fillStyle = '#FFD27A'; ctx.fillRect(bx - 4, by - 4, 8, 8); // 出租亭
  const [kx, ky] = M.to(K.x, K.y), [hx, hy] = M.to(K.x + Math.cos(K.a) * 3, K.y + Math.sin(K.a) * 3);
  ctx.strokeStyle = '#FFFBF2'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(hx, hy); ctx.stroke(); // 車頭方向
  const pulse = RM() ? 0 : Math.sin(t * 6) * 1.2;
  ctx.fillStyle = K.col; ctx.beginPath(); ctx.arc(kx, ky, 5.5 + pulse, 0, 7); ctx.fill(); ctx.strokeStyle = '#FFFBF2'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  drawKartTT(K);
}
/** 計時賽的提示（畫面上方正中）：起跑燈（紅燈一顆一顆亮、全亮後變綠燈）、出界、每一圈的時間、抄捷徑、完成 */
function drawKartTT(K) {
  const Q = K.tt; if (!Q) return;
  const X = KC().tt, n = tune.kart_tt_countdown, cx = W / 2, top = 88;
  const panel = (w, h, edge) => { ctx.fillStyle = 'rgba(27,37,71,0.92)'; rr(cx - w / 2, top, w, h, 16); ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = 2.5; ctx.stroke(); };
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (Q.cd > 0 || (Q.flash && Q.flash.kind === 'go')) {
    const go = Q.cd <= 0, lit = go ? n : n - Math.ceil(Q.cd) + 1;
    panel(n * 58 + 40, 106, go ? '#5BE27A' : '#4C5E98');
    for (let i = 0; i < n; i++) {
      const x = cx - (n - 1) * 29 + i * 58, y = top + 38, on = i < lit;
      if (on) glow(x, y, 36, 0.55, go ? '91,226,122' : '255,90,74');
      ctx.fillStyle = on ? (go ? '#5BE27A' : '#FF5A4A') : '#3A3F55'; ctx.beginPath(); ctx.arc(x, y, 20, 0, 7); ctx.fill();
      ctx.strokeStyle = '#151A30'; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.fillStyle = go ? '#5BE27A' : '#FFE7AE'; ctx.font = `bold 21px ${FONT}`; ctx.fillText(go ? X.go : X.hudReady, cx, top + 84);
  } else if (Q.flash) {
    const F = Q.flash, r = F.rec, warn = F.kind === 'pen' || F.kind === 'cut';
    let s = F.kind === 'pen' ? X.penFlash.replace('{p}', tune.kart_tt_penalty) : F.kind === 'cut' ? X.cutFlash.replace('{n}', r.n)
      : (r.pen ? X.lapFlashPen : X.lapFlash).replace('{n}', r.n).replace('{t}', kartFmt(r.total)).replace('{p}', r.add);
    if (F.kind === 'done') s = X.doneFlash + '　' + s;
    if (F.best && !warn) s += '　' + X.lapBest;
    ctx.font = `bold 24px ${FONT}`;
    panel(ctx.measureText(s).width + 64, 58, warn ? '#C8473B' : F.best || F.kind === 'done' ? '#FFD27A' : '#4C5E98');
    ctx.fillStyle = warn ? '#FF9C8A' : '#FFFBF2'; ctx.fillText(s, cx, top + 30);
  }
  ctx.restore();
}
/** 角色一覽（?scene=figures）裡的卡丁車：畫在螢幕 (sx, sy) */
function drawKartFigure(sx, sy, t) {
  const keep = [camX, camY]; camX = -sx; camY = -sy;
  drawKart({ x: 0, y: 0, a: Math.PI * 0.6, col: KC().karts[0].col, steer: 0.4, dir: -1 }, t, true);
  [camX, camY] = keep;
}
