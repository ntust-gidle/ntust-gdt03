// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「探索 → 變強 → 對質」一整圈玩起來是不是真的在「玩」，而不是在看故事？
// Date: 2026-12-07
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },        // master volume
  music_volume: { value: 0.2, min: 0, max: 1, step: 0.05 }, // background music (CC0 tracks), relative to master
  music_fade: { value: 1.5, min: 0.2, max: 4, step: 0.1 },    // seconds to crossfade between scene tracks
  music_duck: { value: 0, min: 0, max: 1, step: 0.05 },      // town music level while a feature window is open (0 = fade out)

  // ---- 小城 ----
  town_walk_speed: { value: 4.2, min: 1, max: 10, step: 0.1 },   // tiles per second
  walk_fast_mult: { value: 1.8, min: 1, max: 3, step: 0.1 },     // 按住 Shift 快走：走路速度變成幾倍（小城和劇情房間都是；貓也跟著跑）
  cat_follow_gap: { value: 0.9, min: 0.3, max: 3, step: 0.1 },   // tiles the cat keeps behind
  door_reach: { value: 1.3, min: 0.5, max: 3, step: 0.1 },       // tiles from a door to show its prompt
  window_glow_time: { value: 3.2, min: 0.5, max: 8, step: 0.1 }, // seconds the window light spreads down the street
  glow_band_alpha: { value: 0.42, min: 0, max: 1, step: 0.01 },   // town: strength of the light band a lit window spreads along the street once the spread animation ends
  park_unlock_lit: { value: 1, min: 0, max: 5, step: 1 },      // riverside park opens after this many stories are cleared (0 = open from the start)
  park_item_reveal: { value: 2.6, min: 0.5, max: 8, step: 0.1 }, // grid distance at which a hidden park item starts to twinkle
  park_item_reach: { value: 0.8, min: 0.2, max: 2, step: 0.05 },  // grid distance at which the player picks a park item up
  park_cam_y: { value: 340, min: 200, max: 560, step: 10 },      // in the park the camera keeps the player this many px from the top, so the river shows below
  npc_reach: { value: 1.3, min: 0.4, max: 3, step: 0.1 },         // grid distance at which a park neighbour can be talked to
  npc_jog_stop: { value: 1.8, min: 0, max: 5, step: 0.1 },        // the jogger pauses when the player is this close, so he can be caught
  day_shift_time: { value: 3.5, min: 0.5, max: 10, step: 0.1 },  // seconds the town sky takes to move one stage brighter after a story is cleared
  day_preview: { value: -1, min: -1, max: 5, step: 0.25 },       // test only: -1 = follow cleared stories; 0–5 forces that sky stage (0 deep night … 5 morning)
  day_color_from: { value: 2.6, min: 0, max: 4.9, step: 0.1 },   // sky stage where buildings, street and trees start changing from night blue to daytime colours
  day_ground_glow_fade: { value: 0.9, min: 0, max: 1, step: 0.05 }, // how much the shop and window light on the ground fades by full day (1 = gone)
  lamp_off_from: { value: 3.3, min: 0, max: 5, step: 0.1 },      // sky stage where street lamps start to fade
  lamp_off_to: { value: 4.2, min: 0, max: 5, step: 0.1 },        // sky stage where street lamps are fully off

  // ---- 卡丁車場（主街左段、劇情 2 和劇情 3 中間的路口往河邊走；kart.js）----
  kart_price: { value: 20, min: 0, max: 200, step: 5 },           // 租一次車的錢（元）；錢不會擋住劇情
  kart_ride_time: { value: 90, min: 20, max: 300, step: 5 },      // 租一次可以開幾秒
  kart_unlock_lit: { value: 0, min: 0, max: 5, step: 1 },         // 破了幾個劇情後開放（0 = 一開始就開放）
  kart_max_speed: { value: 8.5, min: 3, max: 16, step: 0.1 },     // 最高速度（格／秒；走路是 town_walk_speed）
  kart_accel: { value: 7, min: 1, max: 20, step: 0.1 },           // 踩油門時每秒加快多少（格／秒²）
  kart_brake: { value: 16, min: 2, max: 40, step: 0.5 },          // 踩煞車時每秒慢下來多少
  kart_reverse_speed: { value: 3, min: 0.5, max: 8, step: 0.1 },  // 倒車最快多快（格／秒）
  kart_coast: { value: 2.2, min: 0, max: 10, step: 0.1 },         // 放開油門時每秒慢下來多少
  kart_turn: { value: 2.7, min: 0.5, max: 6, step: 0.05 },        // 一般轉彎的快慢（弧度／秒）：全速時過不了賽道的彎，要減速或甩尾
  kart_steer_full: { value: 2.5, min: 0.5, max: 8, step: 0.1 },   // 車速到這裡（格／秒）方向盤才完全轉得動；停著不能原地轉
  kart_grip: { value: 16, min: 4, max: 30, step: 0.5 },           // 抓地力：側滑的速度每秒被吃掉多少（越大越不滑；16 時一般轉彎約側滑 7°）
  kart_slide_keep: { value: 0.5, min: 0, max: 1, step: 0.05 },    // 被吃掉的側滑有幾成轉回往前的速度（過彎比較不掉速）
  kart_grass_speed: { value: 0.55, min: 0.2, max: 1, step: 0.05 }, // 開上賽道中間的草地：最高速度變成幾倍
  kart_bounce: { value: 0.45, min: 0, max: 1, step: 0.05 },       // 撞到輪胎牆時彈回來的力道（0 = 貼住、1 = 原速彈回）
  kart_drift_min_speed: { value: 4, min: 1, max: 10, step: 0.1 }, // 甩尾：車速超過這裡才甩得起來（格／秒）
  kart_drift_turn: { value: 3.6, min: 1, max: 8, step: 0.05 },    // 甩尾時轉彎的快慢（弧度／秒）
  kart_drift_grip: { value: 7, min: 4.5, max: 14, step: 0.1 },    // 甩尾時的抓地力（越小車尾越滑；要比甩尾的轉彎快慢 × 1.15 大，不然車子會打轉。7 時側滑約 27°）
  kart_drift_lv1: { value: 0.7, min: 0.2, max: 3, step: 0.05 },   // 甩尾幾秒集滿第 1 段（藍色火花）
  kart_drift_lv2: { value: 1.6, min: 0.4, max: 5, step: 0.05 },   // 甩尾幾秒集滿第 2 段（橘色火花）
  kart_boost1: { value: 3, min: 0, max: 10, step: 0.1 },          // 第 1 段放開：最高速度多加多少（格／秒）
  kart_boost2: { value: 5, min: 0, max: 14, step: 0.1 },          // 第 2 段放開：最高速度多加多少
  kart_boost_time: { value: 0.9, min: 0.2, max: 3, step: 0.05 },  // 加速維持幾秒
  kart_engine_volume: { value: 0.6, min: 0, max: 1, step: 0.05 }, // 引擎聲大小（另外跟著設定裡的音效音量）
  kart_cam_lead: { value: 0.3, min: 0, max: 1, step: 0.05 },     // 開車時鏡頭往前看多遠：照車速往前移這麼多秒的距離（0 = 鏡頭一直對著車子），前面的彎才看得到
  kart_return_dist: { value: 14, min: 0, max: 120, step: 1 },    // 在離出租亭超過這麼多格的地方下車，阿姨開接駁車把人和車載回出租亭（場地很大，不用走回來）
  // 計時賽：從起點線原地起步，跑 kart_tt_laps 圈，取最快的一圈（含那圈的罰秒）當成績
  kart_tt_price: { value: 20, min: 0, max: 200, step: 5 },        // 計時賽租一次的錢（元）
  kart_tt_laps: { value: 3, min: 1, max: 10, step: 1 },           // 跑幾圈
  kart_tt_penalty: { value: 5, min: 0, max: 30, step: 1 },        // 出界一次（四個輪子都超出紅白路緣外緣，FIA 的賽道界線規則），那一圈加幾秒
  kart_tt_countdown: { value: 3, min: 1, max: 5, step: 1 },       // 起跑燈：紅燈每秒亮一顆，亮滿這麼多顆後變綠燈出發
  kart_tt_cut_margin: { value: 6, min: 2, max: 30, step: 0.5 },   // 抄捷徑：離開賽道再接回來時，跳過的賽道比實際開的路多出這麼多格，中間的檢查點就不算經過（那一圈不算成績）
  kart_tt_time_limit: { value: 360, min: 60, max: 900, step: 10 }, // 計時賽最多開幾秒（時間到就結束，已經跑完的圈照樣算）

  // ---- 公園棋桌：和下棋的阿公下暗棋（chess.js）----
  chess_quiet_limit: { value: 50, min: 10, max: 120, step: 2 },   // 連續幾步（兩人合計）沒人翻棋也沒人吃子，就算和棋
  chess_ai_delay: { value: 0.8, min: 0.2, max: 2.5, step: 0.1 },  // 阿公每一步想幾秒才下
  chess_ai_noise: { value: 4, min: 0, max: 30, step: 0.5 },       // 阿公的隨性：越大越常下不是最好的那步（0 = 每步都下他覺得最好的）
  chess_give_noise: { value: 6, min: 0, max: 15, step: 0.5 },     // 讓子時阿公也下得放鬆：讓一匹馬多加 1 份、讓一台車多加 2 份隨性（模擬：拿掉一顆棋本身幾乎不影響勝負，隨性才會）
  chess_ai_care: { value: 0.8, min: 0, max: 1.5, step: 0.05 },    // 阿公多怕被吃：下完以後會被你吃掉的分數，扣掉幾倍
  chess_ai_threat: { value: 0.3, min: 0, max: 1, step: 0.05 },    // 阿公多想去吃你：下完以後下一步能吃到的分數，加上幾倍
  chess_ai_chase: { value: 2, min: 0, max: 5, step: 0.1 },        // 沒棋可吃時，阿公多想靠近吃得到的棋（每近一格加幾分；太小會常常和棋）
  chess_flip_bonus: { value: 1, min: -5, max: 5, step: 0.5 },     // 阿公翻棋的額外分數（越大越愛翻棋，越小越愛走棋）
  chess_val_K: { value: 40, min: 1, max: 100, step: 1 },          // 阿公心裡每種棋值幾分（只影響阿公怎麼下）：帥／將
  chess_val_A: { value: 24, min: 1, max: 100, step: 1 },          // 仕／士
  chess_val_E: { value: 12, min: 1, max: 100, step: 1 },          // 相／象
  chess_val_R: { value: 7, min: 1, max: 100, step: 1 },           // 俥／車
  chess_val_H: { value: 5, min: 1, max: 100, step: 1 },           // 傌／馬
  chess_val_C: { value: 10, min: 1, max: 100, step: 1 },          // 炮／包（隔一顆就能吃任何棋，所以值得比車馬多）
  chess_val_P: { value: 3, min: 1, max: 100, step: 1 },           // 兵／卒（能吃帥）
  chess_move_time: { value: 0.2, min: 0.05, max: 0.6, step: 0.01 }, // 棋子移動、翻面的動畫秒數

  // ---- 房間 ----
  room_walk_speed: { value: 520, min: 100, max: 1200, step: 10 }, // px per second
  text_speed: { value: 38, min: 5, max: 200, step: 1 },           // characters per second in the dialogue box
  // 劇情 3 的滴定實驗：一個數值 0–100，色階段落在 story3.js 的 puzzles.titration.bands
  titr_start: { value: 20, min: 0, max: 100, step: 1 },           // 開始和倒掉重配後的數值（桃紅，偏酸）
  titr_soda: { value: 7, min: 1, max: 30, step: 1 },              // 滴一次小蘇打水加多少（突躍區以外）
  titr_soda_jump: { value: 13, min: 1, max: 40, step: 1 },        // 突躍區裡滴一次小蘇打水加多少（接近當量點顏色跳很快）
  titr_jump_from: { value: 45, min: 0, max: 100, step: 1 },       // 突躍區從這個數值開始（含）
  titr_jump_to: { value: 67, min: 0, max: 100, step: 1 },         // 突躍區到這個數值為止（含）；預設從 20 連滴 6 次剛好停在 74
  titr_vinegar: { value: 5, min: 1, max: 30, step: 1 },           // 滴一次白醋減多少（微調拉回）
  titr_drop_time: { value: 0.35, min: 0.1, max: 1, step: 0.05 },  // 液滴落下的秒數（減少動態效果時不播）
  route_draw_time: { value: 1.6, min: 0.3, max: 4, step: 0.1 },   // seconds to draw the house-hunting route on the story 2 map
  scale_tilt_max: { value: 16, min: 4, max: 30, step: 1 },        // degrees the story 2 budget scale tilts when far off balance
  scale_tilt_min: { value: 3, min: 0, max: 10, step: 0.5 },       // smallest visible tilt while the story 2 scale is off by any amount

  // ---- 對質 ----
  door_start: { value: 2, min: 0, max: 5, step: 1 },         // heart-door segments open at the start
  door_max: { value: 5, min: 3, max: 8, step: 1 },           // segments in the heart door
  door_retry: { value: 2, min: 1, max: 5, step: 1 },         // segments open after "回去再談"
  request_needs: { value: 3, min: 1, max: 5, step: 1 },      // segments needed before "提出具體請求" appears
  skill_uses: { value: 1, min: 0, max: 3, step: 1 },         // 傾聽之鏡 uses per confrontation
  confront_zoom: { value: 1.18, min: 1, max: 1.5, step: 0.01 }, // camera push-in during the confrontation
  mood_dim_per_close: { value: 0.12, min: 0, max: 0.3, step: 0.01 }, // background darkening per closed segment

  // ---- 金錢（和解謎分開；不和對質的選擇掛勾）----
  coin_value: { value: 10, min: 1, max: 50, step: 1 },        // 元 per coin found on the street
  coins_per_day: { value: 3, min: 0, max: 8, step: 1 },       // street coins per calendar day (same spots all day)
  coin_reach: { value: 0.55, min: 0.2, max: 1.5, step: 0.05 }, // tiles from a coin to pick it up

  // ---- 寵物美容館 ----
  wash_price: { value: 20, min: 0, max: 200, step: 5 },       // 元 for one bath + dry
  price_bow: { value: 30, min: 0, max: 300, step: 5 },        // 紅領結
  price_scarf: { value: 40, min: 0, max: 300, step: 5 },      // 格紋圍巾
  price_hat: { value: 50, min: 0, max: 300, step: 5 },        // 小黃帽
  price_flower: { value: 60, min: 0, max: 300, step: 5 },     // 小花圈
  scrub_bubbles: { value: 34, min: 8, max: 80, step: 1 },     // bubbles needed to finish scrubbing
  rinse_radius: { value: 58, min: 20, max: 120, step: 2 },    // px the shower washes away around the pointer
  dry_rate: { value: 0.0016, min: 0.0004, max: 0.006, step: 0.0001 }, // wetness removed per px of dryer movement over the cat
  light_radius: { value: 125, min: 60, max: 260, step: 5 },   // 劇情 1：手機手電筒照亮的半徑（px）
  dark_alpha: { value: 0.9, min: 0.5, max: 0.98, step: 0.02 }, // 劇情 1：關燈後房間有多暗
  press_reveal: { value: 0.8, min: 0.3, max: 1, step: 0.05 },  // 劇情 1：壓痕要多清楚才算讀到這一行
  money_max: { value: 9999, min: 100, max: 99999, step: 1 },    // 錢包最多裝多少元，滿了就不再加
  slot_bet: { value: 10, min: 1, max: 100, step: 1 },          // 電玩店拉霸機：拉一次的錢（元）
  slot_prize_seven: { value: 777, min: 0, max: 5000, step: 1 },  // 三格一樣的獎金（元）：777 大獎
  slot_prize_rt_min: { value: 20, min: 0, max: 5000, step: 1 },  // 三個彩色 T：獎金在 min～max 之間隨機（元）
  slot_prize_rt_max: { value: 499, min: 0, max: 5000, step: 1 },
  slot_prize_heart: { value: 300, min: 0, max: 5000, step: 1 },
  slot_prize_cat: { value: 200, min: 0, max: 5000, step: 1 },
  slot_prize_n: { value: 150, min: 0, max: 5000, step: 1 },
  slot_prize_t: { value: 100, min: 0, max: 5000, step: 1 },
  slot_prize_u: { value: 50, min: 0, max: 5000, step: 1 },
  slot_prize_s: { value: 30, min: 0, max: 5000, step: 1 },
  slot_w_seven: { value: 0.5, min: 0, max: 1000, step: 0.1 },   // 每 1000 次大約中幾次（回收率 = Σ 次數×獎金 ÷ 1000 ÷ 下注，預設 90%）
  slot_w_rt: { value: 1, min: 0, max: 1000, step: 0.1 },
  slot_w_heart: { value: 1.4, min: 0, max: 1000, step: 0.1 },
  slot_w_cat: { value: 2, min: 0, max: 1000, step: 0.1 },
  slot_w_n: { value: 4, min: 0, max: 1000, step: 0.1 },
  slot_w_t: { value: 10, min: 0, max: 1000, step: 0.1 },
  slot_w_u: { value: 32, min: 0, max: 1000, step: 0.1 },
  slot_w_s: { value: 144.4, min: 0, max: 1000, step: 0.1 },
  slot_spin_speed: { value: 16, min: 4, max: 40, step: 1 },     // 轉輪轉速（每秒幾格）
  slot_auto_stop: { value: 4, min: 1, max: 15, step: 0.5 },     // 沒按停止鈕的話，幾秒後自己一輪一輪停
  fortune_price: { value: 10, min: 0, max: 100, step: 5 },   // 小廟：抽一支籤的香油錢（元）
  fortune_w_daikichi: { value: 14, min: 0, max: 50, step: 1 },  // 抽籤機率權重：大吉（七個權重加起來就是 100%）
  fortune_w_chukichi: { value: 18, min: 0, max: 50, step: 1 },  // 中吉
  fortune_w_shokichi: { value: 18, min: 0, max: 50, step: 1 },  // 小吉
  fortune_w_kichi: { value: 20, min: 0, max: 50, step: 1 },     // 吉
  fortune_w_suekichi: { value: 14, min: 0, max: 50, step: 1 },  // 末吉
  fortune_w_kyo: { value: 12, min: 0, max: 50, step: 1 },       // 凶
  fortune_w_daikyo: { value: 4, min: 0, max: 50, step: 1 },     // 大凶（很難抽到）
  lucky_coin_per_star: { value: 5, min: 1, max: 20, step: 1 },  // 幸運地點那枚錢 = 財運星數 × 這個數
  cat_luck_hearts: { value: 4, min: 1, max: 5, step: 1 },       // 貓咪運幾顆星以上，小城裡的貓會冒愛心
  shake_needed: { value: 1400, min: 200, max: 5000, step: 100 }, // 小廟：搖多少 px 才跳出一支籤（再搖一次時減半）
  jiao_p_holy: { value: 0.5, min: 0, max: 1, step: 0.05 },    // 小廟：擲筊是聖筊（一平一凸）的機率，照真的筊杯約 50%
  jiao_p_laugh: { value: 0.25, min: 0, max: 1, step: 0.05 },  // 笑筊（兩平）的機率；剩下的是陰筊（兩凸）。沒有保底
  knot_turns: { value: 2, min: 1, max: 5, step: 0.5 },        // 小廟：綁籤要繞幾圈
  voice_seconds: { value: 14, min: 4, max: 40, step: 1 },     // 劇情 4：姊姊的語音訊息從頭播到尾要幾秒
  trace_radius: { value: 26, min: 10, max: 60, step: 2 },    // 劇情 5：描畫時，離線多近算描到（px）
  trace_need: { value: 0.8, min: 0.4, max: 1, step: 0.05 },   // 劇情 5：一個圖案描到幾成就上色
  yarn_nodes: { value: 7, min: 5, max: 10, step: 1 },         // 劇情 5：打結毛線的線結數（越多越難）
  cut_slack: { value: 1, min: 0, max: 3, step: 1 },           // 劇情 5：剪紙條時，離正確的位置差幾個字也算剪對
  cam_frame: { value: 96, min: 50, max: 160, step: 2 },       // 劇情 2：對質時鏡頭框的寬（全景圖上的 px）

  // ---- 房間美術（樣板：劇情 5 的房間）----
  room_art: { value: 1, min: 0, max: 2, step: 1 },              // 0 = 原本程式畫的房間；1 = 程式美術強化（光影、材質、描邊）；2 = AI 生成的手繪背景
  plus_char_outline: { value: 1.5, min: 0, max: 4, step: 0.5 }, // 程式美術強化：角色描邊粗細（px）
  dust_count: { value: 12, min: 0, max: 40, step: 1 },          // 程式美術強化：燈光裡飄的灰塵數（減少動態效果時不畫）
  walk_accel: { value: 12, min: 2, max: 40, step: 1 },          // 房間走路：速度追上目標的快慢（每秒；越大起步越乾脆）
  walk_decel: { value: 2600, min: 500, max: 8000, step: 100 },  // 房間走路：快到目的地時的減速度（px/s²）
  turn_delay: { value: 0.08, min: 0, max: 0.3, step: 0.01 },    // 轉身：頭先轉，身體晚幾秒才跟上
  arm_swing: { value: 1, min: 0, max: 2, step: 0.1 },           // 走路時手臂擺動的幅度（倍數）
  hair_lag: { value: 5, min: 0, max: 12, step: 0.5 },           // 頭髮、衣角往後拖的最大距離（px）
  blink_every: { value: 3.7, min: 1.5, max: 8, step: 0.1 },     // 大約每幾秒眨一次眼
  char_shade: { value: 0.22, min: 0, max: 0.5, step: 0.01 },    // 程式美術強化：角色背光那一側的暗面深淺
  char_rim: { value: 0.7, min: 0, max: 1, step: 0.05 },         // 程式美術強化：朝窗那一側的月光輪廓光
  cat_idle_every: { value: 5, min: 2, max: 15, step: 0.5 },     // 貓坐著時，大約每幾秒做一個小動作（理毛、打哈欠、尾巴拍地）
  cat_rub_after: { value: 8, min: 3, max: 30, step: 1 },        // 阿澄站著不動幾秒後，貓會走過去蹭他
  cat_rub_dur: { value: 2.6, min: 1, max: 6, step: 0.1 },       // 貓蹭腳的時間（秒）
  act_time: { value: 0.38, min: 0, max: 0.8, step: 0.02 },      // 走到物件前，伸手／蹲下／抬頭看的時間，做完才打開視窗（0 = 不做）
  fg_fade: { value: 0, min: 0, max: 0.9, step: 0.05 },          // 程式美術強化：阿澄走到前景物件後面時，前景變淡多少（0 = 不變淡，人和貓會被擋住）
  card_hold: { value: 1, min: 0.3, max: 2.5, step: 0.1 },       // 線索卡在畫面中間停留幾秒，再飛進收集冊
  iris_time: { value: 0.5, min: 0.2, max: 1.2, step: 0.05 },    // 進出房間：光圈收合（和打開）各幾秒
  conf_push: { value: 0.08, min: 0, max: 0.25, step: 0.01 },    // 對質：鏡頭最多再推近多少（心門關得越多推得越近）
  conf_cam_speed: { value: 0.6, min: 0.1, max: 3, step: 0.1 },  // 對質：鏡頭追上目標的快慢（越小越慢）
  s5_char_scale: { value: 1.9, min: 1, max: 2.5, step: 0.05 },  // 劇情 5 手繪背景上，角色放大幾倍
  s5_foot_y: { value: 640, min: 560, max: 700, step: 2 },       // 劇情 5 手繪背景上，角色腳底的高度（px）
  char_outline: { value: 2, min: 0, max: 5, step: 0.5 },        // 手繪背景上，角色描邊粗細（px），顏色比照背景線稿
  char_saturate: { value: 0.8, min: 0.4, max: 1, step: 0.05 },  // 手繪背景上，角色的飽和度（1 = 原色）
  char_tint: { value: 0.12, min: 0, max: 0.4, step: 0.01 },     // 手繪背景上，角色疊上房間光色的濃度
};
