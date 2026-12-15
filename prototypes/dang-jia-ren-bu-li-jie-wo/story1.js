// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「探索 → 變強 → 對質」一整圈玩起來是不是真的在「玩」，而不是在看故事？
// Date: 2026-12-08
//
// 劇情 1「先問我痛不痛」的全部文字與規則資料。結構和 story3.js 一樣（欄位說明見那裡）。
// 受傷只寫「手受傷、包著紗布」，不描寫傷口。家人的心境一律標示「可能」。
window.STORY1 = {
  id: 'story1',
  no: 1,
  title: '先問我痛不痛',
  family: '爸爸',
  hero: '阿澄',
  place: '房門口',
  warning: '這個劇情談到校園霸凌與受傷（不描寫傷口）。',
  heroLook: 'bandage', // 右手包著紗布
  clueOrder: ['unsaid', 'nurse', 'gauze', 'dadmsg', 'text'],
  mainClues: ['nurse', 'gauze', 'dadmsg'],
  misleadId: 'text',
  items: { clip: '迴紋針' },
  // 隱藏物件：換下來的紗布藏在三個地方，關燈後要用手電筒照到才看得見（用 frag 機制，找到時的台詞在 lines）
  frag: { count: 3, name: '紗布',
    where: { pillow: '枕頭底下', drawer: '書桌抽屜的縫', jacket: '外套口袋（先把外套從掛勾拿下來）' },
    lines: {
      pillow: '枕頭底下塞著換下來的紗布。那天晚上，其實痛到睡不著。',
      drawer: '抽屜縫裡卡著一團紗布，還有藥膏的味道。',
      jacket: '外套口袋裡也有。是在保健室換下來，怕被看到才塞進去的。',
    } },
  roomStart: { say: '喵……房間好暗。<small>（貓跳上床，蹭了蹭還亮著的手機）點物品，阿澄會走過去調查。</small>', ping: [427, 448] },

  intro: [
    { id: 'i1', who: '', text: '晚上十點。阿澄的右手包著紗布，一直藏在袖子裡。' },
    { id: 'i2', who: '爸爸', text: '聯絡簿怎麼沒拿給我簽？……你的手怎麼了？', face: 'neutral' },
    { id: 'i3', who: '阿澄', text: '……同學鬧著玩，不小心弄到的。' },
    { id: 'i4', who: '爸爸', text: '你就不會離他遠一點嗎？', face: 'stern', conflict: true },
    { id: 'i5', who: '爸爸', text: '……我是想說……算了，早點睡。', face: 'stern', clue: 'unsaid' },
    { id: 'i6', who: '', text: '爸爸把房門帶上，順手關了燈。阿澄沒有說話。', lock: true, dark: true },
    { id: 'i7', who: '', text: '門「喀」一聲鎖上了。要打開這扇門，得先把房間裡的事想清楚。' },
  ],

  emotions: [
    { id: 'angry', name: '生氣', line: '明明受傷的是我，為什麼先被罵？' },
    { id: 'wronged', name: '委屈', line: '我有躲，只是來不及。' },
    { id: 'sad', name: '難過', line: '我以為爸會先問我痛不痛。' },
    { id: 'disappoint', name: '失望', line: '又是這樣，先怪我。' },
    { id: 'helpless', name: '無奈', line: '說了也沒用，他只會叫我躲遠一點。' },
    { id: 'doubt', name: '自我懷疑', line: '是不是我真的太好欺負了？' },
    { id: 'irritated', name: '煩躁', line: '手好痛，腦袋也好亂。' },
    { id: 'numb', name: '麻木', line: '沒感覺了。反正明天還是要去學校。' },
  ],
  mixedLine: '兩種感覺擠在一起，是很正常的事。',

  clues: {
    unsaid: { name: '爸爸沒說完的話', kind: '沒說出口的話', text: '「我是想說……算了。」爸爸好像想問什麼，最後沒有問。' },
    nurse:  { name: '保健室單子', kind: '回憶', text: '「右手已處理，建議家長多關心。」護理師在下面寫：「很勇敢，都沒有哭。」' },
    gauze:  { name: '其實很痛', kind: '沒說出口的話', text: '換下來的紗布藏在三個地方。一直說沒事，其實痛到睡不著。' },
    dadmsg: { name: '沒寄出的聯絡簿留言', kind: '沒說出口的話', text: '爸爸在聯絡簿上寫給老師：「我很擔心，但不知道該怎麼問。」寫完又撕掉了。' },
    text:   { name: '爸爸的訊息', kind: '？', text: '「要學會保護自己，不要什麼都忍。」看起來像是在怪我自己沒躲開？', mislead: true },
  },
  icons: {
    nurse: '<svg viewBox="0 0 64 64"><rect x="12" y="8" width="40" height="50" rx="3" fill="#FFFBF2" stroke="#8C6A4A" stroke-width="3"/><rect x="26" y="14" width="12" height="12" fill="#E8564A"/><rect x="30" y="10" width="4" height="20" fill="#E8564A"/><rect x="22" y="18" width="20" height="4" fill="#E8564A"/><path d="M18 36 h28 M18 44 h22" stroke="#C9C2B0" stroke-width="3"/><path d="M36 50 l4 4 8-9" stroke="#1D9E75" stroke-width="3" fill="none"/></svg>',
    gauze: '<svg viewBox="0 0 64 64"><rect x="10" y="20" width="44" height="26" rx="6" fill="#FFFFFF" stroke="#9AA6AE" stroke-width="3"/><path d="M20 20 v26 M32 20 v26 M44 20 v26" stroke="#D5D9E2" stroke-width="2"/><path d="M50 14 q6 4 2 10" stroke="#E8786E" stroke-width="3" fill="none"/><circle cx="14" cy="14" r="3" fill="#7FA3CF"/></svg>',
    dadmsg: '<svg viewBox="0 0 64 64"><path d="M8 10 h36 l-4 10 6 8 -5 10 5 8 -4 10 h-34z" fill="#FFFBF2" stroke="#8C6A4A" stroke-width="3"/><path d="M14 22 h22 M14 30 h20 M14 38 h22 M14 46 h16" stroke="#5B7FB8" stroke-width="2.5"/><rect x="44" y="30" width="6" height="26" rx="2" fill="#3B3B3B" transform="rotate(20 47 43)"/></svg>',
    text: '<svg viewBox="0 0 64 64"><rect x="18" y="4" width="28" height="56" rx="6" fill="#2C3A6B"/><rect x="21" y="10" width="22" height="40" rx="2" fill="#E8EEF6"/><rect x="24" y="14" width="16" height="8" rx="3" fill="#BFD4FF"/><rect x="24" y="26" width="14" height="8" rx="3" fill="#BFD4FF"/><text x="32" y="46" font-size="10" text-anchor="middle" fill="#8C6A4A">？</text></svg>',
  },

  puzzles: {
    lock: null, // 這個房間沒有密碼鎖
    // 筆壓痕跡：撕掉的那頁寫過的字，壓在下一頁上。用手機的光從旁邊斜斜照，一行一行讀出來（取代拼圖）
    press: { title: '聯絡簿的下一頁', head: '聯絡簿　10 月 15 日',
      sub: '紙上什麼都沒寫，卻有一道道凹痕。按住手機拖動光，試試從不同角度照。',
      tip: '把光移到紙的旁邊，斜斜照過去看看。', tipFront: '從正面照，凹痕反而看不見。',
      lines: ['老師您好：', '孩子的手受傷了，說是同學鬧著玩。', '我很擔心，但不知道該怎麼問，', '才不會讓孩子更難過。', '能不能請您幫忙多留意？'],
      done: '讀出來了。是爸爸寫在家長欄、又撕掉的一段話……', clue: 'dadmsg', from: [700, 420] },
    // 誤導線索：爸爸的訊息，往下滑才看得到最後一句
    phone: { title: '爸爸傳來的訊息', sub: '下午三點多傳的，阿澄一直沒有回。', from: '爸爸',
      msgs: ['今天學校還好嗎？', '老師打電話來，說你去了保健室。', '要學會保護自己，不要什麼都忍。'],
      last: '有事一定要跟我說。我都在。', time: '15:42',
      sawLast: '最下面還有一句……原來他是想要我說出來。' },
  },

  look: {
    door: '門鎖著。先把房間裡的事想清楚。',
    doorReady: '線索都齊了。門上的鎖在發光，好像可以開始整理了。',
    bag: '書包拉鍊卡住了。',
    bagOpen: '拉開了。保健室的單子還折在裡面，一直沒拿出來。',
    torchOn: '打開手機的手電筒。光照到的地方，看得比較清楚。',
    pencup: '筆筒裡有一根迴紋針，用左手夾出來了。',
    pencupEmpty: '筆筒裡只剩筆。',
    trash: '垃圾桶裡有一團揉爛的紙，是聯絡簿的那一頁，被水沾濕了，只看得清「老師您好」。<small>寫字的時候很用力的話……下一頁會不會留下痕跡？</small>',
    trashAgain: '揉爛的那一頁已經看不清楚了。也許聯絡簿的下一頁留著痕跡。',
    bookDark: '太暗了，看不清楚。',
    book: '聯絡簿被撕掉了一頁。',
    jacket: '用左手把外套從掛勾上拿下來。口袋鼓鼓的。',
    jacketDown: '外套攤在地上。',
    window: '窗外的城市，大部分的窗都還暗著。',
    bed: '床。今天沒辦法用右手撐著坐起來。',
    piggy: '小豬撲滿，已經空了。',
    poster: '課表。明天第一節是體育。',
    sealed: '急救箱的蓋子內側好像貼著什麼，現在看不出來。（學會「傾聽之鏡」後再來）',
  },

  seal: { id: 'aidbox', hot: 'aidbox', skill: 'mirror', name: '急救箱裡的便條', name0: '急救箱的蓋子', where: '書架上的急救箱', glowHint: '書架上的急救箱在發光。',
    text: '急救箱蓋子內側，貼著一張很淡的便條：「紗布不夠了就跟我說」。日期是上個月。也許爸爸早就注意到了。', hidden: '紗布不夠了就跟我說', at: [150, 196],
    doc: '<div style="padding:22px 30px;font-size:18px;line-height:1.9;color:#5A6280"><b style="color:#C0392B">＋ 急救箱</b><br>紗布　3 捲<br>OK 繃　1 盒<br>藥膏　1 條</div>' },

  board: {
    q1: {
      ask: '① 阿澄真正需要什麼？',
      answers: ['學會保護自己', '先被關心傷勢', '有人幫忙出頭'],
      wrongWhy: {'學會保護自己': '這是爸爸訊息裡的話，不是阿澄自己想要的。兩張證據說的都是「其實很痛」。', '有人幫忙出頭': '兩張證據都沒提到要誰去處理對方，說的都是傷口其實很痛、卻一直說沒事。'}, // 選錯結論時的說明
      solution: '先被關心傷勢',
      evidence: ['nurse', 'gauze'],
      hintWrongAnswer: '保健室單子和藏起來的紗布都在說「其實很痛」——阿澄最想要的，是先有人問痛不痛。',
    },
    q2: {
      ask: '② 爸爸其實可能在擔心什麼？',
      answers: ['怕事情鬧大', '怕孩子再受傷，又不知道怎麼保護', '覺得孩子太軟弱'],
      wrongWhy: {'怕事情鬧大': '沒寄出的留言寫的是「我很擔心，但不知道該怎麼問」，不是怕事情鬧大。', '覺得孩子太軟弱': '如果覺得你軟弱，就不會寫下「我很擔心」。他撕掉留言，是不知道怎麼開口。'}, // 選錯結論時的說明
      solution: '怕孩子再受傷，又不知道怎麼保護',
      evidence: ['dadmsg', 'unsaid'],
      hintWrongAnswer: '他寫給老師「不知道該怎麼問」，寫完又撕掉——他可能是怕你再受傷，卻不知道怎麼保護你。',
    },
    mislead: '等等。訊息往下滑，最後一句是「有事一定要跟我說」。爸爸不是要我自己忍，是希望我說出來。只看前半句會看錯。',
    notEnough: '這張線索好像撐不起這個推論。再看看收集冊？',
    hand: ['nurse', 'calls', 'unsaid', 'text', 'gauze', 'dadmsg'], // 推理板上的卡片順序（誤導卡和干擾卡一定會出現）
    decoys: { // 干擾卡：只出現在推理板，內容是真的，但撐不起結論
      calls: {'name': '學校的來電紀錄', 'kind': '線索', 'text': '那天下午，學校打了兩通電話給爸爸，每通都不到一分鐘。', 'why': '來電紀錄只看得出爸爸接了電話，看不出他在擔心什麼。'},
    },
    reveal: '爸爸那句「你就不會離他遠一點嗎？」，其實可能是在說：',
    revealQuote: '「我好怕你再受傷，可是我不知道怎麼保護你。」',
    keyNeed: { id: 'k_need', name: '先被關心傷勢', kind: '需求卡', text: '我希望你先問我痛不痛。' },
    keyWorry: { id: 'k_worry', name: '怕我再受傷', kind: '擔心卡（可能）', text: '他可能是怕我再受傷，又不知道怎麼保護我。' },
  },

  confront: {
    goLabel: '打開房門，再談一次',
    lines: [
      {
        id: 'c1', text: '你就不會離他遠一點嗎？', keys: ['離他遠一點'],
        answer: ['nurse'],
        hero: '我有躲，可是來不及。保健室阿姨說我很勇敢，都沒有哭。',
        soft: '……保健室？老師只說你受了點傷。',
        wrong: '我是說，你自己也要小心啊。',
        more: '每次都說沒事，結果又弄成這樣。',
        under: '我很怕下次更嚴重，而我不在你旁邊。',
      },
      {
        id: 'c2', text: '這點小傷，過幾天就好了。', keys: ['小傷', '過幾天'],
        answer: ['gauze'],
        hero: '其實很痛。換下來的紗布我都藏起來，怕你看到。',
        soft: '……藏起來？痛成這樣，怎麼不說？',
        wrong: '大家小時候都受過傷，忍一忍就過了。',
        more: '我小時候也被欺負過，還不是自己撐過來。',
        under: '我以為說得輕一點，你就不會那麼害怕。',
      },
      {
        id: 'c3', text: '跟老師講有什麼用？講了只會更麻煩。', keys: ['老師', '麻煩'],
        answer: ['dadmsg'],
        hero: '爸，你是不是也想過要寫給老師？',
        soft: '……被你看到了。我寫了，又不知道怎麼寫才好。',
        wrong: '你不懂，大人的事沒那麼簡單。',
        more: '我怕老師一問，那個同學更針對你。',
        under: '我想幫你，又怕幫倒忙，讓事情更糟。',
      },
      {
        id: 'ck', text: '那你到底要我怎麼做？', keys: ['怎麼做'], key: true,
        answer: ['k_need', 'k_worry'],
        hero: '我知道你是怕我再受傷。我只是希望，你先問我痛不痛。',
        soft: '……好。那，現在還痛嗎？',
        wrong: '你什麼都不說，我怎麼知道？',
        more: '我只是……不知道該先問哪一句。',
        under: '我想關心你，但一開口就變成罵人。',
      },
    ],
    mislead: '我是叫你保護自己，不是說你做錯。',
    misleadUnder: '（爸爸的聲音低了下去）',
    misleadSelf: '（……那則訊息後面還有一句「有事一定要跟我說」。是我只看了一半。）',
    listenOnce: '（爸爸已經說完了。）',
    pauseCat: '心門關上了。沒關係，我們先到旁邊坐一下。',
    retryLine: '（再談一次。爸爸在門口站了很久。）',
    finals: [
      { id: 'f1', label: '提出具體請求', say: '爸，明天可以陪我一起去找老師嗎？', need: 3, ending: 'crack' },
      { id: 'f2', label: '說出自己想要的', say: '我希望你先問我痛不痛。', need: 0, ending: 'lamps' },
      { id: 'f3', label: '今天先到這裡', say: '我想先睡了，我們明天再說。', need: 0, ending: 'blank' },
    ],
  },

  dadView: {
    title: '那天晚上，爸爸的房間',
    sub: '點點看桌上的東西。以下都只是「可能」的樣子，不是事實。',
    done: '翻完了。這些都只是可能——真正的答案，要等爸爸自己說。',
    items: [
      { id: 'd1', name: '手機', text: '也許……他打開和老師的對話框，打了很長一段，最後只傳了「謝謝老師」。' },
      { id: 'd2', name: '藥局袋子', text: '也許……他下班繞去藥局，買了一大包紗布和藥膏，放在你看得到的地方。',
        icon: '<svg viewBox="0 0 64 64"><path d="M14 18 h36 l-3 40 h-30z" fill="#FFFFFF" stroke="#8C9AA6" stroke-width="3"/><path d="M24 18 a8 8 0 0 1 16 0" stroke="#8C9AA6" stroke-width="3" fill="none"/><rect x="28" y="30" width="8" height="20" fill="#1D9E75"/><rect x="22" y="36" width="20" height="8" fill="#1D9E75"/></svg>' },
      { id: 'd3', name: '舊照片', text: '也許……他想起自己國中被欺負的那一年，沒有人問過他痛不痛。' },
    ],
  },

  money: [
    { id: 's1_piggy', where: 'piggy', amount: 50, text: '搖一搖小豬撲滿，掉出幾枚硬幣。是之前存的。' },
    { id: 's1_bed', hot: 'money_bed', amount: 20, text: '床底下有兩枚十元硬幣，不知道滾進去多久了。' },
  ],

  allowanceAmount: 100,
  endings: {
    crack: { name: '一道縫', text: '爸爸在床邊坐下來，看著阿澄的手：「明天我請假，陪你去學校。」', dad: '「……現在還痛嗎？」', allowance: '爸爸離開前，把 {n} 元放在書桌上：「明天買點喜歡的東西吃。」' },
    lamps: { name: '各自的燈', text: '爸爸點點頭，沒多說什麼。過了一會兒，門外傳來藥局袋子窸窸窣窣的聲音。', dad: '「……藥膏放門口了。」', allowance: '藥局袋子裡，夾著 {n} 元。' },
    blank: { name: '留白', text: '阿澄關了燈。隔天早上，書桌上放著一包新的紗布，和一張便條：「痛要說。」', dad: '（爸爸什麼也沒說。）', allowance: '便條下面，壓著 {n} 元。' },
  },

  review: {
    voices: [
      '我其實很怕，怕你在我看不到的地方受傷。（這是一種可能）',
      '我不是在怪你，是在怪自己沒保護好你。（這是一種可能）',
    ],
    questions: ['阿澄當時有什麼感受？', '他最希望爸爸先做什麼？', '如果重來，你會怎麼回應？'],
    letterPrompt: '寫一句話給劇中的爸爸（可以略過，只存在這台電腦）',
  },

  hints: {
    torch:    ['房間好暗，什麼都看不清楚。', '床上好像有東西在亮。', '點床上的手機，打開手電筒。'],
    clip:     ['書包拉鍊卡住了，右手不能用力。', '一隻手拉不開，要找個東西勾住拉鍊頭。', '書桌上的筆筒裡有迴紋針。'],
    bag:      ['拿到迴紋針了。', '點背包裡的迴紋針，再點書包。', '用迴紋針勾住拉鍊頭，就拉得開。'],
    trash:    ['聯絡簿好像少了一頁。', '撕下來的紙，會丟到哪裡？', '翻翻書桌旁邊的垃圾桶。'],
    press:    ['撕掉的那一頁看不清楚，但寫字時壓下去的痕跡還在。', '點書桌上的聯絡簿，看看下一頁。', '把手機的光拖到紙的左邊或右邊，對著每一行斜斜照。'],
    gauze:    ['阿澄好像把什麼東西藏起來了。', '拿手機的光照照看：枕頭、抽屜、口袋……', '還沒找到的紗布在：{where}。'],
    door:     ['線索都齊了，去門那裡吧。', '點房間左邊的門，打開推理板。', '點門就可以開始推理。'],
    board:    ['每個答案要放兩張證據。', '問題 ① 看阿澄藏起來的東西；問題 ② 看爸爸沒說出口的話。', '① 先被關心傷勢：保健室單子＋其實很痛。② 怕孩子再受傷：沒寄出的留言＋沒說完的話。'],
    confront: ['看爸爸這句話裡的關鍵詞，找說得上話的卡。', '不確定時，可以先「先聽完」，讓他多說一句。', '{answer}'],
  },
};
