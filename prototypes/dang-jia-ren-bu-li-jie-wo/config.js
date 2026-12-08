// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「探索 → 變強 → 對質」一整圈玩起來是不是真的在「玩」，而不是在看故事？
// Date: 2026-12-07
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },        // master volume
  music_volume: { value: 0.35, min: 0, max: 1, step: 0.05 }, // background drone, relative to master

  // ---- 小城 ----
  town_walk_speed: { value: 4.2, min: 1, max: 10, step: 0.1 },   // tiles per second
  cat_follow_gap: { value: 0.9, min: 0.3, max: 3, step: 0.1 },   // tiles the cat keeps behind
  door_reach: { value: 1.3, min: 0.5, max: 3, step: 0.1 },       // tiles from a door to show its prompt
  window_glow_time: { value: 3.2, min: 0.5, max: 8, step: 0.1 }, // seconds the window light spreads down the street
  night_lift_per_window: { value: 0.12, min: 0, max: 0.3, step: 0.01 }, // how much the night fades per lit window

  // ---- 房間 ----
  room_walk_speed: { value: 520, min: 100, max: 1200, step: 10 }, // px per second
  text_speed: { value: 38, min: 5, max: 200, step: 1 },           // characters per second in the dialogue box
  snap_distance: { value: 46, min: 10, max: 120, step: 2 },        // px within which a puzzle piece snaps
  lock_digits: { value: 4, min: 3, max: 6, step: 1 },              // digits on the bag lock

  // ---- 對質 ----
  door_start: { value: 2, min: 0, max: 5, step: 1 },         // heart-door segments open at the start
  door_max: { value: 5, min: 3, max: 8, step: 1 },           // segments in the heart door
  door_retry: { value: 2, min: 1, max: 5, step: 1 },         // segments open after "回去再談"
  request_needs: { value: 3, min: 1, max: 5, step: 1 },      // segments needed before "提出具體請求" appears
  skill_uses: { value: 1, min: 0, max: 3, step: 1 },         // 傾聽之鏡 uses per confrontation
  confront_zoom: { value: 1.18, min: 1, max: 1.5, step: 0.01 }, // camera push-in during the confrontation
  mood_dim_per_close: { value: 0.12, min: 0, max: 0.3, step: 0.01 }, // background darkening per closed segment
};
