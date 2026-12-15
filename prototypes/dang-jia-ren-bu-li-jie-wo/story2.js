// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「探索 → 變強 → 對質」一整圈玩起來是不是真的在「玩」，而不是在看故事？
// Date: 2026-12-08
//
// 劇情 2「我找了很久」的全部文字與規則資料。結構和 story3.js 一樣（欄位說明見那裡）。
// 房租、補助都是虛構的數字。爸爸在筆電視訊裡，連對質也是。家人的心境一律標示「可能」。
window.STORY2 = {
  id: 'story2',
  no: 2,
  title: '我找了很久',
  family: '爸爸',
  hero: '阿澄',
  place: '視訊',
  warning: '這個劇情談到租屋、金錢與家人的否定。',
  heroLook: 'casual',     // 在自己的套房，穿便服
  confrontStyle: 'video', // 對質時爸爸在筆電螢幕裡
  clueOrder: ['unsaid', 'journey2', 'compare', 'dorm', 'flyer2'],
  mainClues: ['journey2', 'compare', 'dorm'],
  misleadId: 'flyer2',
  items: { cutter: '美工刀' },
  frag: { count: 0, where: {} }, // 這個房間沒有散落的碎片
  roomStart: { say: '喵……<small>（貓跳上書桌，盯著牆上的城市地圖和一疊沒釘好的便條）點物品，阿澄會走過去調查。</small>', ping: [580, 200] },

  intro: [
    { id: 'i1', who: '', text: '搬進新套房的第一個晚上。紙箱還沒拆完，筆電響了。' },
    { id: 'i2', who: '爸爸', text: '讓我看看房間。……嗯，不錯啊。一個月多少？', face: 'neutral' },
    { id: 'i3', who: '阿澄', text: '一萬兩千八。' },
    { id: 'i4', who: '爸爸', text: '這麼貴？我們以前住幾千塊就很好了。', face: 'stern', conflict: true },
    { id: 'i5', who: '爸爸', text: '……我是怕你……算了，網路不太好，先這樣。', face: 'stern', clue: 'unsaid' },
    { id: 'i6', who: '', text: '視訊畫面暗了下來。', lock: true },
    { id: 'i7', who: '', text: '門「喀」一聲鎖上了。要打開這扇門，得先把房間裡的事想清楚。' },
  ],

  emotions: [
    { id: 'angry', name: '生氣', line: '我找了這麼久，一句話就被打回來。' },
    { id: 'wronged', name: '委屈', line: '我比了十四間，不是隨便選的。' },
    { id: 'sad', name: '難過', line: '我以為爸會說一句「辛苦了」。' },
    { id: 'disappoint', name: '失望', line: '又是拿以前來比。' },
    { id: 'helpless', name: '無奈', line: '算了，說了他也不知道現在的房租。' },
    { id: 'doubt', name: '自我懷疑', line: '是不是我真的太會花錢了？' },
    { id: 'irritated', name: '煩躁', line: '好煩，紙箱都還沒拆完。' },
    { id: 'numb', name: '麻木', line: '沒感覺了。反正已經簽約了。' },
  ],
  mixedLine: '兩種感覺擠在一起，是很正常的事。',

  clues: {
    unsaid:   { name: '爸爸沒說完的話', kind: '沒說出口的話', text: '「我是怕你……算了。」視訊斷掉前，爸爸好像還想說什麼。' },
    journey2: { name: '一路找房', kind: '回憶', text: '五個禮拜、十四間房子。沒有窗的、漏水的、六個人共用浴室的，每一間都認真看過。' },
    compare:  { name: '租屋比較表', kind: '回憶', text: '十四間一格一格比過。扣掉租金補貼，這間每月實付 8,800 元，是條件最好的。' },
    dorm:     { name: '爸爸的宿舍照片', kind: '沒說出口的話', text: '爸爸大一的宿舍：六個人一間，月租 1,500。他可能是用自己當年的日子在比。' },
    flyer2:   { name: '仲介傳單', kind: '？', text: '「市區套房兩萬起」。拿給爸爸看，就能證明這間根本不算貴？', mislead: true },
  },
  icons: {
    journey2: '<svg viewBox="0 0 64 64"><rect x="6" y="14" width="24" height="24" fill="#FFF1C8" transform="rotate(-8 18 26)"/><rect x="22" y="10" width="24" height="24" fill="#DFF0E4"/><rect x="36" y="24" width="24" height="24" fill="#E3ECFA" transform="rotate(8 48 36)"/><path d="M14 52 q18 -14 36 -2" stroke="#B5862D" stroke-width="3" fill="none" stroke-dasharray="4 4"/><circle cx="50" cy="50" r="4" fill="#E8786E"/></svg>',
    compare: '<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="3" fill="#FFFBF2" stroke="#5A6280" stroke-width="3"/><path d="M8 20 h48 M8 32 h48 M8 44 h48 M24 8 v48 M40 8 v48" stroke="#C9C2B0" stroke-width="2"/><rect x="24" y="32" width="16" height="12" fill="#FFE27A"/><path d="M27 38 l4 4 7-8" stroke="#1D9E75" stroke-width="3" fill="none"/></svg>',
    dorm: '<svg viewBox="0 0 64 64"><rect x="8" y="12" width="48" height="40" fill="#F4EAD6" stroke="#B5862D" stroke-width="2" transform="rotate(-4 32 32)"/><rect x="14" y="18" width="36" height="24" fill="#B8A88C" transform="rotate(-4 32 32)"/><g fill="#6E5A44"><circle cx="20" cy="28" r="3"/><circle cx="27" cy="27" r="3"/><circle cx="34" cy="27" r="3"/><circle cx="41" cy="26" r="3"/></g></svg>',
    flyer2: '<svg viewBox="0 0 64 64"><rect x="10" y="8" width="44" height="50" rx="2" fill="#E3F0FF" stroke="#4F7CB8" stroke-width="2"/><path d="M20 26 l12 -10 12 10 v14 h-24z" fill="#4F7CB8"/><text x="32" y="52" font-size="11" font-weight="bold" text-anchor="middle" fill="#C0392B">2萬起</text></svg>',
  },

  puzzles: {
    // 地圖釘路線：把看房便條釘到城市地圖上對的地點，五個禮拜的路線就會連起來。
    // 座標是地圖 SVG（560×400）裡的位置；spot 是正確地點，沒有便條對應的地點是空著的干擾點
    map: { title: '把看房便條釘回地圖上', sub: '每張便條都寫了那間房子在哪裡。對照地圖上的地標，把便條拖到對的圖釘位置（或點便條、再點圖釘）。',
      done: '五個禮拜、十四間房子，一條路線繞了大半個城市。每一間都認真看過。', clue: 'journey2', at: [580, 200],
      viewTitle: '一路找房', viewSub: '五個禮拜，看了十四間。',
      wrong: '便條上寫的是「{where}」。地圖上哪裡符合？',
      spots: [
        { id: 's_gate', x: 290, y: 178 }, { id: 's_market', x: 92, y: 140 }, { id: 's_river', x: 118, y: 336 },
        { id: 's_mrt', x: 472, y: 226 }, { id: 's_park', x: 330, y: 338 },
        { id: 's_x1', x: 470, y: 92 }, { id: 's_x2', x: 196, y: 228 },
      ],
      notes: [
        { id: 'n1', week: '第一週', date: '9/2', where: '出學校後門，第一條巷子裡', note: '7,000｜沒有窗戶，很悶（看了 2 間）', spot: 's_gate', color: '#FFF1C8' },
        { id: 'n2', week: '第二週', date: '9/9', where: '菜市場樓上', note: '6,500｜雅房，浴室 6 人共用（看了 4 間）', spot: 's_market', color: '#DFF0E4' },
        { id: 'n3', week: '第三週', date: '9/16', where: '河堤邊老公寓的頂樓', note: '8,000｜頂樓加蓋，會漏水（看了 3 間）', spot: 's_river', color: '#E3ECFA' },
        { id: 'n4', week: '第四週', date: '9/23', where: '捷運站出口，大馬路旁', note: '15,000｜太吵，不能申請補助（看了 3 間）', spot: 's_mrt', color: '#F8E1E1' },
        { id: 'n5', week: '第五週', date: '9/30', where: '公園對面，走路到學校 10 分鐘', note: '12,800｜有窗，可申請補助（這一間）', spot: 's_park', color: '#FCE9C9' },
      ] },
    // 預算天秤：左邊是月租，右邊放補助和鈔票，平衡時就知道每個月實際要付多少
    scale: { title: '筆電裡的「實付金額」天秤', sub: '左邊是每個月的房租。把補助和鈔票放到右邊，讓天秤平衡——右邊的鈔票，就是每個月實際要付的錢。',
      rent: 12800, subsidy: 4000, deposit: 25600, bills: [1000, 500, 100],
      bundle: { n: 5, v: 1000, name: '一疊千元鈔', note: '5 張・5,000 元' }, // G4：一次放 5 張千元鈔，少按幾下（台灣沒有 5,000 元鈔，所以做成一疊）
      rentUnknown: '月租 ？', rentHint: '左邊的月租是多少？書桌上的租約寫著。',
      subsidyName: '租金補貼', depositName: '押金（兩個月）',
      depositWhy: '押金是押著的，退租時會退回來，不是每個月要付的錢。',
      noSubsidy: '平衡了……可是補助每個月也會撥進來，應該一起放上去吧？',
      noLetter: '平衡了……可是這樣等於全部自己付。門口好像有一封信還沒看。',
      done: '每個月實際要付：{n} 元。' },
    folderLine: '天秤平衡了，資料夾跟著打開：「租屋比較表」。十四間，一格一格比過。扣掉補貼，這間每月實付 8,800。',
    docs: {
      lease: { title: '租賃契約（節錄）', note: '（虛構的資料）',
        html: '<p>租賃標的：○○路 12 號 5 樓之 3（套房）</p><p><b>每月租金：新臺幣 12,800 元整</b></p><p>押金：兩個月　租期：一年</p><p>承租人：阿澄</p>' },
      letter: { title: '租金補貼核定通知', note: '（虛構的資料）',
        html: '<p>申請人：阿澄</p><p>經審查符合資格，<b>核定每月補貼 4,000 元</b>。</p><p>將於每月 10 日撥入帳戶。</p>' },
    },
    // 隱藏物件：媽媽放進紙箱的相簿，最後一頁夾著爸爸的宿舍照片
    album: { title: '媽媽放進紙箱的舊相簿', sub: '翻翻看。有一張照片好像沒有貼好。',
      pages: [
        [{ bg: '#F4E1C8', label: '阿澄滿月' }, { bg: '#D6E2F4', label: '第一次去海邊' }],
        [{ bg: '#DFF0E4', label: '小學畢業' }, { bg: '#F8E4B0', label: '全家福' }],
        [{ bg: '#E5D6F2', label: '爸媽年輕的時候' }],
      ],
      slipFront: '（一張夾在最後的舊照片，點一下翻面）',
      slipBack: '「大一宿舍，六個人一間，月租 1,500。」<br>——爸爸的字' },
  },

  look: {
    door: '門鎖著。先把房間裡的事想清楚。',
    doorReady: '線索都齊了。門上的鎖在發光，好像可以開始整理了。',
    laptop: '筆電。',
    drawer: '抽屜裡有一把美工刀，拿走了。',
    drawerEmpty: '抽屜裡只剩膠帶。',
    box: '媽媽寄來的紙箱，膠帶封得好緊，徒手撕不開。',
    boxOpen: '割開膠帶了。最上面是一本舊相簿。',
    boxDone: '紙箱裡剩下一些衣服。',
    bothDocs: '租約上的月租，和補助核定的金額……筆電裡的天秤，也許可以把它們放上去比一比。',
    window: '窗外的城市。這是阿澄自己找到的房間。',
    bed: '新買的床墊，還有塑膠味。',
    sealed: '照片背面好像有一行被擦掉的字，現在看不出來。（學會「傾聽之鏡」後再來）',
  },

  seal: { id: 'dorm_back', hot: 'dorm', skill: 'mirror', name: '照片背面被擦掉的字', name0: '照片背面', where: '紙箱上的宿舍照片', glowHint: '紙箱上那張宿舍照片在發光。',
    text: '照片背面，除了房租，還有一行被擦掉的鉛筆字：「那時候也很想有自己的房間」。也許爸爸懂的，比他說出口的多。', hidden: '那時候也很想有自己的房間', at: [90, 200], bg: '#F4EAD6',
    doc: '<div style="padding:30px 34px;font-size:20px;line-height:2;color:#5A4A3A;font-family:\'Kaiti TC\',\'BiauKai\',serif">大一宿舍<br>六個人一間，月租 1,500。</div>' },

  board: {
    q1: {
      ask: '① 阿澄真正需要什麼？',
      answers: ['住得舒服', '努力被看見', '被信任能自己決定'],
      wrongWhy: {'住得舒服': '比較表比的是租金和條件，不是哪一間最舒服。這兩張說的是「我找得很認真」。', '被信任能自己決定': '證據說的是找了多久、比了多少，還沒說到誰來決定。阿澄最想要的，是這份努力先被看見。'}, // 選錯結論時的說明
      solution: '努力被看見',
      evidence: ['journey2', 'compare'],
      hintWrongAnswer: '這兩張證據說的是「我找了很久、比了很多」——阿澄最想要的，是這份努力被看見。',
    },
    q2: {
      ask: '② 爸爸其實可能在擔心什麼？',
      answers: ['覺得孩子亂花錢', '不想孩子搬出去', '用當年的經驗在擔心家裡負擔'],
      wrongWhy: {'覺得孩子亂花錢': '爸爸沒提到你買了什麼。他拿來比的，是自己當年的房租。', '不想孩子搬出去': '爸爸沒有反對搬出去，他在意的是房租，還有家裡撐不撐得住。'}, // 選錯結論時的說明
      solution: '用當年的經驗在擔心家裡負擔',
      evidence: ['dorm', 'unsaid'],
      hintWrongAnswer: '宿舍照片背面寫著當年的房租——他可能是拿自己當年的日子在比，也擔心家裡負擔。',
    },
    mislead: '等等。傳單只能證明別的房子更貴，可是爸爸比的不是行情，是他自己當年的日子。這張說明不了他在擔心什麼。',
    notEnough: '這張線索好像撐不起這個推論。再看看收集冊？',
    hand: ['dorm', 'journey2', 'bed', 'unsaid', 'flyer2', 'compare'], // 推理板上的卡片順序（誤導卡和干擾卡一定會出現）
    decoys: { // 干擾卡：只出現在推理板，內容是真的，但撐不起結論
      bed: {'name': '新床的發票', 'kind': '線索', 'text': '搬家前買的單人床和床墊，一共 6,500 元。', 'why': '床是搬家一定要買的，爸爸也還沒看過這張發票。它說明不了爸爸在擔心什麼。'},
    },
    reveal: '爸爸那句「這麼貴？我們以前住幾千塊就很好了」，其實可能是在說：',
    revealQuote: '「我不知道現在的房子這麼貴。我怕家裡撐不住，也怕你一個人太辛苦。」',
    keyNeed: { id: 'k_need', name: '努力被看見', kind: '需求卡', text: '我希望你看見，我找了很久。' },
    keyWorry: { id: 'k_worry', name: '用當年的經驗在擔心', kind: '擔心卡（可能）', text: '他可能是拿自己當年的日子在比，也擔心家裡的負擔。' },
  },

  // 對質時鏡頭拍得到的東西（房間座標）。clue 是給爸爸看等於出哪張線索卡；沒有 clue 的拍了只會讓爸爸更不懂
  camera: [
    { id: 'notes', name: '釘滿看房便條的城市地圖', x: 580, y: 200, clue: 'journey2' },
    { id: 'laptop', name: '筆電裡的租屋比較表', x: 856, y: 390, clue: 'compare' },
    { id: 'dorm', name: '爸爸的宿舍照片', x: 1105, y: 432, clue: 'dorm' },
    { id: 'flyer2', name: '仲介傳單', x: 476, y: 580, clue: 'flyer2' },
    { id: 'bed', name: '新買的床', x: 320, y: 500 },
    { id: 'window', name: '窗外的夜景', x: 300, y: 215 },
    { id: 'door', name: '房門', x: 120, y: 420 },
    { id: 'letter', name: '補助的信封', x: 214, y: 568 },
  ],

  confront: {
    goLabel: '重新撥視訊，再談一次',
    camTip: '拖動下面的鏡頭框，選好要給爸爸看的東西，再按「給爸爸看」。',
    camEmpty: '鏡頭裡什麼都沒拍到。把框移到房間裡的東西上。',
    lines: [
      {
        id: 'c1', text: '這麼貴？我們以前住幾千塊就很好了。', keys: ['這麼貴', '以前'],
        answer: ['dorm'],
        hero: '爸，你以前的宿舍是六個人一間吧？現在已經找不到那種了。',
        soft: '……你看到那張照片了？那時候真的很擠。',
        wrong: '我們那時候哪有得挑？有得住就好了。',
        more: '我大學的時候，六個人擠一間。',
        under: '我不知道現在的房子變這麼貴。',
      },
      {
        id: 'c2', text: '你一定是沒有好好找。', keys: ['沒有好好找'],
        answer: ['journey2'],
        hero: '我找了五個禮拜，看了十四間。沒有窗的、漏水的，我都去看過。',
        soft: '……十四間？你都沒跟我說。',
        wrong: '網路上隨便查都有便宜的啊。',
        more: '我同事的小孩住雅房，一個月才六千。',
        under: '我以為你只看了一兩間就決定了。',
      },
      {
        id: 'c3', text: '一個月一萬多，家裡怎麼負擔？', keys: ['負擔', '一萬多'],
        answer: ['compare'],
        hero: '扣掉補助，實際是八千八。我比過了，這間是最划算的。',
        soft: '……有補助？那……好像還可以。',
        wrong: '補助又不是每個人都申請得到。',
        more: '你媽最近也在說，家裡開銷變大了。',
        under: '我在擔心家裡的錢，但不好意思直接說。',
      },
      {
        id: 'ck', text: '你是不是覺得我們給不起？', keys: ['給不起'], key: true,
        answer: ['k_need', 'k_worry'],
        hero: '我知道你是拿自己當年在比，也在擔心家裡。我只是希望你看見，我找了很久。',
        soft: '……我是怕給不起。不過，你真的很認真。',
        wrong: '你不知道我們賺錢多辛苦。',
        more: '我只是……不想讓你覺得家裡很窮。',
        under: '我怕被你看到我的擔心。',
      },
    ],
    mislead: '你拿這個給我看幹嘛？我又不是在跟你比價。',
    misleadUnder: '（視訊畫面裡，爸爸別過頭去）',
    misleadSelf: '（……也對。爸爸在意的，好像不是行情。）',
    listenOnce: '（爸爸已經說完了。）',
    pauseCat: '心門關上了。沒關係，我們先到旁邊坐一下。',
    retryLine: '（再談一次。爸爸把鏡頭轉正了一點。）',
    finals: [
      { id: 'f1', label: '提出具體請求', say: '爸，下次你上來，我帶你看看這間房子好嗎？', need: 3, ending: 'crack' },
      { id: 'f2', label: '說出自己想要的', say: '我找了很久，我想住在這裡。', need: 0, ending: 'lamps' },
      { id: 'f3', label: '今天先到這裡', say: '網路不太好，我們改天再聊。', need: 0, ending: 'blank' },
    ],
  },

  dadView: {
    title: '視訊掛斷後，爸爸那邊',
    sub: '點點看桌上的東西。以下都只是「可能」的樣子，不是事實。',
    done: '翻完了。這些都只是可能——真正的答案，要等爸爸自己說。',
    items: [
      { id: 'd1', name: '手機', text: '也許……他打開地圖，查了你學校附近的房租，一間一間往下滑。' },
      { id: 'd2', name: '計算機', text: '也許……他拿出計算機，把家裡每個月的開銷又算了一遍。',
        icon: '<svg viewBox="0 0 64 64"><rect x="14" y="6" width="36" height="52" rx="5" fill="#5A6280"/><rect x="19" y="11" width="26" height="12" rx="2" fill="#C8E6C9"/><g fill="#EEF2F8"><rect x="19" y="28" width="7" height="6" rx="1"/><rect x="29" y="28" width="7" height="6" rx="1"/><rect x="39" y="28" width="6" height="6" rx="1"/><rect x="19" y="38" width="7" height="6" rx="1"/><rect x="29" y="38" width="7" height="6" rx="1"/><rect x="39" y="38" width="6" height="16" rx="1" fill="#E8786E"/><rect x="19" y="48" width="17" height="6" rx="1"/></g></svg>' },
      { id: 'd3', name: '舊照片', text: '也許……他想起自己第一次離家，也是一個人待在陌生的城市。' },
    ],
  },

  money: [
    { id: 's2_box', where: 'box', amount: 100, text: '紙箱側邊貼著一個紅包袋，媽媽寫著：「搬家快樂」。' },
    { id: 's2_bed', hot: 'money_bed', amount: 20, text: '床底下滾出兩枚十元硬幣，是搬家時掉的。' },
  ],

  allowanceAmount: 100,
  endings: {
    crack: { name: '一道縫', text: '爸爸沉默了一下：「那……下個月我上去，你帶我看看。」', dad: '「先說好，我要看浴室有沒有窗戶。」', allowance: '掛電話前，手機叮了一聲：爸爸轉了 {n} 元，「買點家具」。' },
    lamps: { name: '各自的燈', text: '爸爸點點頭，說了句「早點睡」就掛了。過了一會兒，傳來一張照片：是他年輕時的宿舍。', dad: '「……那時候也很小。」', allowance: '照片下面，跟著一筆 {n} 元的轉帳。' },
    blank: { name: '留白', text: '阿澄闔上筆電。隔天早上，媽媽傳來訊息：「你爸昨天查房租查到半夜。」', dad: '（爸爸什麼也沒說。）', allowance: '媽媽的訊息後面，附了一筆 {n} 元的轉帳：「你爸叫我轉的。」' },
  },

  review: {
    voices: [
      '我不知道現在的房子這麼貴，嚇了一跳。（這是一種可能）',
      '我不是嫌你亂花錢，是怕家裡撐不住，又不想讓你擔心。（這是一種可能）',
    ],
    questions: ['阿澄當時有什麼感受？', '他最希望爸爸看見什麼？', '如果重來，你會怎麼回應？'],
    letterPrompt: '寫一句話給劇中的爸爸（可以略過，只存在這台電腦）',
  },

  hints: {
    notes:    ['牆上的看房便條還沒釘到地圖上。', '每張便條都寫了地點：後門、菜市場、河堤……對照地圖上的地標。', '後門巷子、菜市場樓上、河堤頂樓、捷運站旁、公園對面。'],
    docs:     ['筆電裡有一座天秤，要算出每個月實際付多少。', '左邊的月租寫在哪？右邊能放的補助又寫在哪？', '書桌上的租約，和門口地上的信封。'],
    lock:     ['左邊是月租，右邊先放上補助，再補鈔票直到平衡。', '押金不是每個月要付的，不要放上去。', '12,800 − 4,000 ＝ 8,800：一疊千元鈔加三張千元、一張五百、三張一百。'],
    cutter:   ['媽媽寄來的紙箱，膠帶封得好緊。', '要找個東西割開膠帶。', '書桌的抽屜裡有美工刀。'],
    box:      ['紙箱打開了，裡面有一本相簿。', '翻翻相簿，有一張照片沒有貼好。', '翻到最後一頁，點那張夾著的照片。'],
    door:     ['線索都齊了，去門那裡吧。', '點房間左邊的門，打開推理板。', '點門就可以開始推理。'],
    board:    ['每個答案要放兩張證據。', '問題 ① 看阿澄找房的努力；問題 ② 看爸爸當年的經驗。', '① 努力被看見：一路找房＋租屋比較表。② 用當年的經驗在擔心：爸爸的宿舍照片＋沒說完的話。'],
    confront: ['看爸爸這句話裡的關鍵詞，想想房間裡什麼東西能讓他看見。', '不確定時，可以先「先聽完」，讓他多說一句。', '{answer}'],
  },
};
