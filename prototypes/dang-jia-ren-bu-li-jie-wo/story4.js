// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「探索 → 變強 → 對質」一整圈玩起來是不是真的在「玩」，而不是在看故事？
// Date: 2026-12-08
//
// 劇情 4「先聽我說完」的全部文字與規則資料。結構和 story3.js 一樣（欄位說明見那裡）。
// 阿澄平日住阿公阿嬤家，週末才回家；這次的家人是媽媽（爸爸在旁邊打圓場）。家人的心境一律標示「可能」。
// 房間：排班表（把打工時段排進課表）、姊姊被打斷的語音訊息（拖進度條聽完）、翻紙箱找職缺單。
// 對質（confrontStyle: 'table'）：在餐桌上，媽媽每句只說前半句，要先「繼續聽」才看得到關鍵詞，再把卡沿著桌面推過去。
window.STORY4 = {
  id: 'story4',
  no: 4,
  title: '先聽我說完',
  family: '媽媽',
  familyLook: 'mom',
  letterTo: '媽，',
  hero: '阿澄',
  place: '餐桌',
  warning: '這個劇情談到家人的情緒性言語。',
  heroLook: 'casual', // 週末回家，穿便服
  confrontStyle: 'table',
  clueOrder: ['unsaid', 'flyer', 'plan', 'sister', 'group'],
  mainClues: ['flyer', 'plan', 'sister'],
  misleadId: 'group',
  items: {},
  frag: { count: 0, name: '', where: {}, lines: {} }, // 這個房間沒有散落的碎片
  roomStart: { say: '喵……這裡好多紙箱。<small>（貓鑽進紙箱堆裡，只露出尾巴）點物品，阿澄會走過去調查。</small>', ping: [330, 430] },

  intro: [
    { id: 'i1', who: '', text: '週六晚上。阿澄平常住阿嬤家，週末才回來。媽媽到房門口叫吃飯。' },
    { id: 'i2', who: '阿澄', text: '媽，我想去打工。阿嬤家附近的飲料店，一週三天，我都想好了——' },
    { id: 'i3', who: '媽媽', text: '書都讀不好還想打工？', face: 'stern', conflict: true },
    { id: 'i4', who: '爸爸', text: '（從客廳）好啦好啦，先吃飯再說嘛。' },
    { id: 'i5', who: '媽媽', text: '我是說……算了。你自己想想。', face: 'stern', clue: 'unsaid' },
    { id: 'i6', who: '', text: '媽媽把房門帶上。阿澄的話，又只說了一半。', lock: true },
    { id: 'i7', who: '', text: '這個房間平常沒人住，堆滿了紙箱。要走出這扇門，得先把自己想說的整理清楚。' },
  ],

  emotions: [
    { id: 'angry', name: '生氣', line: '我話都還沒說完。' },
    { id: 'wronged', name: '委屈', line: '我是真的想過了，不是隨便說說。' },
    { id: 'sad', name: '難過', line: '好不容易回家一次，又是這樣。' },
    { id: 'disappoint', name: '失望', line: '不講沒事，一講就有事。' },
    { id: 'helpless', name: '無奈', line: '算了，反正說了也一樣。' },
    { id: 'doubt', name: '自我懷疑', line: '是不是我成績不好，就什麼都不能做？' },
    { id: 'irritated', name: '煩躁', line: '每次都這樣，先否定再說。' },
    { id: 'numb', name: '麻木', line: '沒差了，回阿嬤家就好。' },
  ],
  mixedLine: '兩種感覺擠在一起，是很正常的事。',

  clues: {
    unsaid: { name: '媽媽沒說完的話', kind: '沒說出口的話', text: '「我是說……算了。」媽媽好像還有話，最後只說了「你自己想想」。' },
    flyer:  { name: '打工職缺單', kind: '證據', text: '連鎖飲料店的職缺單：「學生可排班，一班 4 小時，有勞保。」上面有阿澄畫的圈。' },
    plan:   { name: '排好時段的課表', kind: '證據', text: '一週三個班，都排在沒課的時間；小考前一天晚上，留給讀書。' },
    sister: { name: '姊姊的訊息', kind: '回憶', text: '「媽高中的時候在市場打工，手都是裂的。她不是不讓你去，是怕你跟她一樣累。」' },
    group:  { name: '同學群組', kind: '？', text: '「班上一半的人都在打工了。」拿這個給媽媽看，說不定她就會答應？', mislead: true },
  },
  icons: {
    flyer: '<svg viewBox="0 0 64 64"><rect x="12" y="6" width="40" height="52" rx="3" fill="#FFFBF2" stroke="#8C6A4A" stroke-width="3"/><rect x="12" y="6" width="40" height="14" fill="#6FB7A8"/><circle cx="32" cy="34" r="8" fill="#F2C230"/><rect x="29" y="22" width="6" height="8" fill="#8C6A4A"/><path d="M18 48 h28 M18 53 h18" stroke="#C9C2B0" stroke-width="3"/><ellipse cx="32" cy="34" rx="14" ry="10" fill="none" stroke="#E8564A" stroke-width="2.5"/></svg>',
    plan: '<svg viewBox="0 0 64 64"><rect x="6" y="10" width="52" height="44" rx="3" fill="#FFFFFF" stroke="#5B7FB8" stroke-width="3"/><path d="M6 22 h52 M23 10 v44 M40 10 v44 M6 38 h52" stroke="#C9D3E0" stroke-width="2"/><rect x="25" y="40" width="13" height="12" fill="#F2C230"/><rect x="42" y="24" width="14" height="12" fill="#F2C230"/><rect x="8" y="40" width="13" height="12" fill="#9DBBE0"/></svg>',
    sister: '<svg viewBox="0 0 64 64"><rect x="18" y="4" width="28" height="56" rx="6" fill="#2C3A6B"/><rect x="21" y="10" width="22" height="40" rx="2" fill="#E8EEF6"/><rect x="23" y="26" width="18" height="10" rx="5" fill="#9FE1CB"/><path d="M26 31 h2 M30 28 v6 M33 29 v4 M36 27 v8 M39 30 v2" stroke="#2C3A6B" stroke-width="1.6"/></svg>',
    group: '<svg viewBox="0 0 64 64"><rect x="8" y="10" width="48" height="36" rx="4" fill="#3A3F4E"/><rect x="11" y="13" width="42" height="30" fill="#E8EEF6"/><rect x="14" y="17" width="20" height="6" rx="3" fill="#BFD4FF"/><rect x="22" y="26" width="28" height="6" rx="3" fill="#C8F0C0"/><rect x="14" y="35" width="16" height="5" rx="2.5" fill="#BFD4FF"/><text x="47" y="22" font-size="10" fill="#8C6A4A">？</text><rect x="24" y="46" width="16" height="6" fill="#3A3F4E"/></svg>',
  },

  puzzles: {
    lock: null, // 這個房間沒有密碼鎖
    // 翻紙箱：把蓋在上面的東西撥開，職缺單壓在最底下
    boxes: { title: '紙箱裡', sub: '箱子裡塞滿了東西。按住拖開，看看底下壓著什麼。',
      things: [
        { name: '媽媽的舊外套', color: '#B9746A', w: 210, h: 120 },
        { name: '姊姊的舊課本', color: '#7FA3CF', w: 150, h: 104 },
        { name: '阿嬤寄來的醬菜罐', color: '#C9A57A', w: 90, h: 90, round: true },
        { name: '小時候的布偶', color: '#F2A6B4', w: 100, h: 96, round: true },
        { name: '一疊舊報紙', color: '#D8D2C4', w: 190, h: 90 },
      ],
      flyer: '飲料店　徵兼職', flyerSub: '學生可排班・一班 4 小時・有勞保',
      done: '找到了。上禮拜在阿嬤家附近拿的，畫了圈，帶回來想給媽媽看。' },
    // 排班表：把打工和讀書的時段放進一週課表
    schedule: { title: '一週課表', sub: '把打工和讀書排進空著的格子。拖過去放下，點一下可以拿回來。',
      days: ['一', '二', '三', '四', '五', '六', '日'], periods: ['上午', '下午', '晚上'],
      // busy[天][時段]：寫了字的格子不能排
      busy: [
        ['上課', '上課', ''], ['上課・小考', '上課', '補習'], ['上課', '上課', ''], ['上課・小考', '上課', '補習'],
        ['上課', '', ''], ['', '家裡', '家裡'], ['', '家裡', '回阿嬤家'],
      ],
      pieces: [
        { id: 'p1', kind: 'work', size: 1, name: '打工短班' },
        { id: 'p2', kind: 'work', size: 1, name: '打工短班' },
        { id: 'p3', kind: 'work', size: 2, name: '打工長班' },
        { id: 's1', kind: 'study', size: 1, name: '讀書' },
        { id: 's2', kind: 'study', size: 1, name: '讀書' },
      ],
      rules: ['寫了字的格子已經有事了。', '小考的前一天晚上，要留給讀書。', '一天最多排一個班，才不會太累。', '長班是同一天連著的兩格。'],
      noFlyer: '課表上還空著。不過打工有哪些時段，要看職缺單才知道。',
      ruleStudy: '二、四早上有小考。前一天晚上要留給讀書。',
      ruleDay: '這一天排了兩個班，會太累。一天最多一個班。',
      notAll: '還有沒排進去的時段。',
      done: '排好了。一週三個班，上課和讀書的時間都沒有被擠掉。' },
    // 姊姊的語音訊息：播到一半被來電打斷，跳過了中間那段
    voice: { title: '姊姊的語音訊息', sub: '下午傳的，一直沒點開。', from: '姊姊', len: '0:42',
      segs: [
        '欸，聽說你想去打工？媽是不是又先兇你了。',
        '你知道嗎，媽高中的時候在市場幫人顧攤，冬天手都是裂的。她不是不讓你去，她是怕你跟她一樣累。',
        '總之，你先把你想好的拿給她看。她會聽的，只是要多一點時間。',
      ],
      interrupt: '阿嬤來電', interruptLine: '（阿嬤打電話來問吃飽了沒……語音被跳過了一段）',
      gap: '中間好像有一段沒聽到。拖動進度條回到灰色那段，再按播放。',
      play: '播放', pause: '暫停',
      done: '聽完了。原來媽媽以前也打過工。' },
  },

  look: {
    door: '門關著。先把自己想說的整理清楚。',
    doorReady: '想說的都整理好了。門把在發光，好像可以去餐桌了。',
    boxes: '紙箱疊得比人還高，有一箱的蓋子是開的。',
    boxesDone: '紙箱裡剩下媽媽的舊東西。',
    schedule: '書桌上攤著一週課表。',
    window: '窗外是熟悉的巷子。平常這時候，人在阿嬤家。',
    bed: '床上堆著媽媽收下來的衣服。只空出一個人可以坐的地方。',
    rack: '曬衣架上晾著媽媽的衣服。這個房間，平常是媽媽在用。',
    photo: '阿嬤和姊姊的合照。阿嬤笑得眼睛都瞇起來了。',
    jar: '一罐零錢。阿嬤說存著，回家坐車用。',
    sealed: '資料夾裡夾著一張舊成績單，上面好像寫過什麼，現在看不出來。（學會「傾聽之鏡」後再來）',
  },

  seal: { id: 'report', hot: 'folder', skill: 'mirror', name: '被畫紅線的成績單', name0: '舊成績單', where: '書架上的資料夾', glowHint: '書架上的資料夾在發光。',
    text: '國二的成績單，數學那格被紅筆畫了線。旁邊有一行很淡的小字：「這科要加油，媽媽陪你」。也許紅線不只是在罵人。', hidden: '這科要加油，媽媽陪你', at: [210, 168],
    doc: '<div style="padding:22px 30px;font-size:18px;line-height:2;color:#5A6280"><b style="color:#26304F">國二上學期　成績單</b><br>國文　82<br>英文　77<br><span style="color:#26304F">數學　<u style="text-decoration-color:#E8564A;text-decoration-thickness:3px">58</u></span><br>自然　71</div>' },

  board: {
    q1: {
      ask: '① 阿澄真正需要什麼？',
      answers: ['多一點零用錢', '先被完整聽完', '馬上被答應'],
      wrongWhy: {'多一點零用錢': '課表和職缺單說的是怎麼兼顧打工和讀書，不是想買什麼。', '馬上被答應': '阿澄把課表排好，是想好好說明一次，不是要媽媽馬上點頭。'}, // 選錯結論時的說明
      solution: '先被完整聽完',
      evidence: ['plan', 'flyer'],
      hintWrongAnswer: '阿澄把課表排好了、職缺單也圈好了，就是想好好說一次——最需要的，是先被聽完。',
    },
    q2: {
      ask: '② 媽媽其實可能在擔心什麼？',
      answers: ['怕課業跟不上，也怕孩子像她以前一樣辛苦', '只是想管孩子', '怕被親戚說閒話'],
      wrongWhy: {'只是想管孩子': '姊姊說媽媽「不是不讓你去，是怕你跟她一樣累」。這不是想管你。', '怕被親戚說閒話': '兩張證據都沒提到別人怎麼看，姊姊說的是媽媽以前打工有多辛苦。'}, // 選錯結論時的說明
      solution: '怕課業跟不上，也怕孩子像她以前一樣辛苦',
      evidence: ['sister', 'unsaid'],
      hintWrongAnswer: '姊姊說媽媽以前打工打到手都裂了，媽媽自己也還有話沒說完——她可能是怕你跟她一樣累。',
    },
    mislead: '等等。拿「大家都在打工」去說服媽媽，好像只是在跟別人比。這不是我真正想說的。',
    notEnough: '這張線索好像撐不起這個推論。再看看收集冊？',
    hand: ['sister', 'plan', 'group', 'shoes', 'unsaid', 'flyer'], // 推理板上的卡片順序（誤導卡和干擾卡一定會出現）
    decoys: { // 干擾卡：只出現在推理板，內容是真的，但撐不起結論
      shoes: {'name': '球鞋的截圖', 'kind': '線索', 'text': '手機相簿裡存了一張球鞋特價的截圖。', 'why': '截圖是半年前存的，和這次打工的計畫沒有關係。'},
    },
    reveal: '媽媽那句「書都讀不好還想打工？」，其實可能是在說：',
    revealQuote: '「我好怕你跟我以前一樣，累到沒時間讀書。」',
    keyNeed: { id: 'k_need', name: '先被聽完', kind: '需求卡', text: '我希望你先聽我說完。' },
    keyWorry: { id: 'k_worry', name: '怕我太累，也想我', kind: '擔心卡（可能）', text: '她可能是怕我像她以前一樣累，也怕我更少回家。' },
  },

  confront: {
    goLabel: '走到餐桌，再談一次',
    tableTip: '媽媽的話還沒說完。先按「繼續聽」，再把卡推到她面前。',
    needListen: '媽媽的話好像還沒說完。先按「繼續聽」吧。',
    pushTip: '按住桌上的卡，沿著桌面推到媽媽那邊。',
    listenBtn: '繼續聽',
    lines: [
      {
        id: 'c1', text: '書都讀不好還想打工？', keys: ['讀不好', '成績'],
        more: '成績掉下來怎麼辦？到時候後悔就來不及了。',
        answer: ['plan'],
        hero: '我把課表排過了。打工只排在沒課的時間，小考前一天晚上都留給讀書。',
        soft: '……你連讀書的時間都排進去了？',
        wrong: '你每次都說會顧好，結果呢？',
        under: '我怕你顧此失彼，最後兩頭空。',
      },
      {
        id: 'c2', text: '外面的人很複雜，你會被欺負。', keys: ['被欺負', '不會拒絕'],
        more: '你個性那麼軟，人家叫你做什麼，你都不會拒絕。',
        answer: ['flyer'],
        hero: '這是正式的連鎖店，有排班表、有勞保，學生的時段也寫得很清楚。',
        soft: '……有勞保？那還算正派。',
        wrong: '你太天真了，社會沒那麼簡單。',
        under: '我只是怕你在我看不到的地方吃虧。',
      },
      {
        id: 'c3', text: '你根本不知道賺錢有多辛苦。', keys: ['辛苦', '市場'],
        more: '我以前在市場顧攤，冬天手都裂開，還要趕回家寫功課。',
        answer: ['sister'],
        hero: '姊姊跟我說了你以前打工的事。我知道你是怕我跟你一樣累。',
        soft: '……她連這個都跟你說了喔。',
        wrong: '說了你也不會懂啦。',
        under: '我不想你吃我吃過的苦。',
      },
      {
        id: 'ck', text: '你什麼都不跟我說，一開口就是要做這個？', keys: ['什麼都不跟我說'], key: true,
        more: '你在阿嬤家過得怎樣，我都不知道。',
        answer: ['k_need', 'k_worry'],
        hero: '媽，我想先把話說完，也想多跟你說說話。我把時間都排好了，週末還是會回來。',
        soft: '……好，那你說。我聽。',
        wrong: '算了，你們都長大了，不用問我。',
        under: '我好像只剩在罵你的時候，才跟你說得上話。',
      },
    ],
    dadAside: ['爸爸：「好啦，先吃飯，菜要涼了。」', '爸爸：「妳也讓孩子講完嘛。」', '爸爸：「來，喝湯喝湯。」'],
    mislead: '別人做什麼你就要做什麼？我又不是在跟別人比。',
    misleadUnder: '（媽媽把筷子放下了）',
    misleadSelf: '（……也對。拿別人來比，只會讓媽媽更不想聽。）',
    listenOnce: '（媽媽已經說完了。）',
    pauseCat: '心門關上了。沒關係，我們先到旁邊坐一下。',
    retryLine: '（再談一次。媽媽幫你多盛了一碗湯。）',
    finals: [
      { id: 'f1', label: '提出具體請求', say: '媽，我先試一個月，成績有掉就停，好不好？', need: 3, ending: 'crack' },
      { id: 'f2', label: '說出自己想要的', say: '我希望你先聽我說完。', need: 0, ending: 'lamps' },
      { id: 'f3', label: '今天先到這裡', say: '我先回阿嬤家了，下次再說。', need: 0, ending: 'blank' },
    ],
  },

  dadView: {
    title: '那天晚上，媽媽的廚房',
    sub: '點點看流理台上的東西。以下都只是「可能」的樣子，不是事實。',
    done: '翻完了。這些都只是可能——真正的答案，要等媽媽自己說。',
    items: [
      { id: 'd1', name: '手機', text: '也許……她打開和姊姊的對話框，打了一句：「阿澄說要打工，我是不是講太兇了？」' },
      { id: 'd2', name: '舊圍裙', text: '也許……抽屜裡還收著她高中在市場打工時的圍裙，口袋裡有一個發黃的薪水袋。',
        icon: '<svg viewBox="0 0 64 64"><path d="M22 8 h20 l2 12 q8 4 8 14 l-4 24 h-32 l-4 -24 q0 -10 8 -14z" fill="#E8B04A" stroke="#8C6A4A" stroke-width="3"/><rect x="24" y="34" width="16" height="12" fill="#FFF3E2" stroke="#8C6A4A" stroke-width="2"/><path d="M22 8 q-6 -4 -10 2 M42 8 q6 -4 10 2" stroke="#8C6A4A" stroke-width="3" fill="none"/></svg>' },
      { id: 'd3', name: '洗好的便當盒', text: '也許……她洗碗時想，要是阿澄開始打工，週末回家的時間就更少了。',
        icon: '<svg viewBox="0 0 64 64"><rect x="10" y="20" width="44" height="30" rx="6" fill="#9DBBE0" stroke="#4A6FA0" stroke-width="3"/><rect x="10" y="16" width="44" height="10" rx="4" fill="#BFD4FF" stroke="#4A6FA0" stroke-width="3"/><path d="M18 40 q6 -4 12 0 M34 40 q6 -4 12 0" stroke="#FFFFFF" stroke-width="2.5" fill="none"/></svg>' },
    ],
  },

  money: [
    { id: 's4_jar', where: 'jar', amount: 30, text: '阿嬤給的零錢罐，倒出了幾枚。阿嬤說：「回家坐車用。」' },
    { id: 's4_bed', hot: 'money_bed', amount: 20, text: '床底下滾出兩枚十元硬幣。' },
  ],

  allowanceAmount: 100,
  endings: {
    crack: { name: '一道縫', text: '媽媽沉默了一下，伸出手：「……你排的那張課表，拿給我看一下。」', dad: '「小考前一天晚上，不准排班喔。」', allowance: '媽媽把 {n} 元塞進你的外套口袋：「去買個新的便當盒。」' },
    lamps: { name: '各自的燈', text: '媽媽沒再說什麼。洗完碗之後，房門口多了一杯熱牛奶。', dad: '（門外傳來媽媽的腳步聲，停了一下，又走開了。）', allowance: '杯子底下壓著 {n} 元。' },
    blank: { name: '留白', text: '阿澄提早回了阿嬤家。晚上收到姊姊的訊息：「媽問你到了沒。」', dad: '（媽媽什麼也沒說。）', allowance: '隔天，阿嬤說媽媽托她轉交 {n} 元。' },
  },

  review: {
    voices: [
      '我不是不讓你去，是怕你跟我以前一樣累。（這是一種可能）',
      '你在阿嬤家那麼久，我好像不太會跟你說話了。（這是一種可能）',
    ],
    questions: ['阿澄當時有什麼感受？', '他最希望媽媽先做什麼？', '如果重來，你會怎麼回應？'],
    letterPrompt: '寫一句話給劇中的媽媽（可以略過，只存在這台電腦）',
  },

  hints: {
    box:      ['房間堆滿了紙箱。', '職缺單好像被收進紙箱裡了。', '點左邊開著的紙箱，把上面的東西拖開。'],
    plan:     ['拿到職缺單了，上面寫著打工的時段。', '點書桌上的課表，把打工和讀書排進去。', '長班放週五下午到晚上，短班放六、日上午，讀書放一、三晚上。'],
    voice:    ['姊姊好像傳了訊息。', '點床上的手機，聽姊姊的語音。', '語音被跳過的那段是灰色的。拖動進度條回去，再按播放。'],
    door:     ['想說的都整理好了，去門那裡吧。', '點房間左邊的門，打開推理板。', '點門就可以開始推理。'],
    board:    ['每個答案要放兩張證據。', '問題 ① 看阿澄準備好的東西；問題 ② 看媽媽沒說出口的事。', '① 先被完整聽完：排好時段的課表＋打工職缺單。② 怕課業跟不上、怕辛苦：姊姊的訊息＋媽媽沒說完的話。'],
    confront: ['媽媽的話只說了一半。先按「繼續聽」。', '聽完之後，看關鍵詞，找說得上話的卡推過去。', '{answer}'],
  },
};
