// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「探索 → 變強 → 對質」一整圈玩起來是不是真的在「玩」，而不是在看故事？
// Date: 2026-12-07
//
// 劇情 3「我想試試看這條路」的全部文字與規則資料。
// 每句台詞都有 id：之後加 AI 時，AI 的輸出只要對應到這裡的卡片 id 或回應類別
// （right / wrong / mislead / listen），遊戲邏輯不必改。家人的心境一律標示「可能」。
window.STORY3 = {
  id: 'story3',
  no: 3,
  title: '我想試試看這條路',
  family: '爸爸',
  hero: '阿澄',
  place: '餐桌',
  warning: '這個劇情談到升學選擇與家人的否定。',
  heroLook: null,
  // 收集冊的順序；mainClues 三張齊了門就會發光；misleadId 是誤導線索
  clueOrder: ['unsaid', 'notes', 'redpen', 'journey', 'flyer'],
  mainClues: ['notes', 'redpen', 'journey'],
  misleadId: 'flyer',
  items: { photo: '社團合照', frags: '手冊碎片' },
  frag: { count: 5, name: '手冊碎片', allFound: '齊了！點桌上的手冊拼回去。',
    where: { sill: '窗台', chair: '書包那張椅子底下', table: '餐桌底下', trash: '垃圾桶裡（要翻倒）', cabinet: '鎖住的櫃子裡' } },
  roomStart: { say: '喵……<small>（貓抬頭看著櫃子上方那張合照）點物品，阿澄會走過去調查。</small>', ping: [1063, 146] },

  // ---- 開場 ----
  intro: [
    { id: 'i1', who: '', text: '選組單要交的前一晚。餐桌上的湯還冒著熱氣。' },
    { id: 'i2', who: '阿澄', text: '爸，我想選自然組。以後……想念化學系。' },
    { id: 'i3', who: '爸爸', text: '你數學從小就不好，念化學以後會很辛苦。', face: 'stern', conflict: true },
    { id: 'i4', who: '爸爸', text: '……我是看過一些……算了，你自己再想想。', face: 'stern', clue: 'unsaid' },
    { id: 'i5', who: '', text: '爸爸起身離開餐桌。阿澄沒有說話。', lock: true },
    { id: 'i6', who: '', text: '門「喀」一聲鎖上了。要打開這扇門，得先把房間裡的事想清楚。' },
  ],

  // ---- 情緒卡（主角）：沒有正確答案，只影響內心獨白 ----
  emotions: [
    { id: 'angry', name: '生氣', line: '明明還沒問我為什麼，就先說不行。' },
    { id: 'wronged', name: '委屈', line: '我是認真想過的，為什麼像是在胡鬧？' },
    { id: 'sad', name: '難過', line: '我以為爸會想聽我說。' },
    { id: 'disappoint', name: '失望', line: '又是這樣。一講就被擋下來。' },
    { id: 'helpless', name: '無奈', line: '算了，好像說什麼都沒用。' },
    { id: 'doubt', name: '自我懷疑', line: '我數學真的不好……也許他說得對？' },
    { id: 'irritated', name: '煩躁', line: '好煩，腦袋裡全是那句話。' },
    { id: 'numb', name: '麻木', line: '沒感覺了。反正最後都一樣。' },
  ],
  mixedLine: '兩種感覺擠在一起，是很正常的事。',

  // ---- 線索卡 ----
  clues: {
    unsaid:  { name: '爸爸沒說完的話', kind: '沒說出口的話', text: '「我是看過一些……算了。」爸爸好像查過什麼，卻沒說下去。' },
    notes:   { name: '實驗筆記', kind: '回憶', text: '第一次做實驗成功那天，社團老師在筆記上寫：「你很適合。」' },
    redpen:  { name: '爸爸的紅筆圈', kind: '沒說出口的話', text: '手冊上「數學要求」被紅筆圈起來，旁邊的便利貼寫著：「問問看同事的小孩」。' },
    journey: { name: '一路的興趣', kind: '回憶', text: '從小學的紫高麗菜汁，到高二的科展獎狀。不是一時衝動。' },
    flyer:   { name: '補習班傳單', kind: '？', text: '「數學總複習班，保證提升 30 分」。看起來像是只在乎成績？', mislead: true },
  },

  // ---- 房間機關 ----
  puzzles: {
    lock: { code: '1027', title: '櫃子的密碼鎖', sub: '我把最重要的筆記鎖在這裡，密碼是一個對我很重要的日子。', fail: '鎖沒有動。再找找密碼的線索吧。' }, // 合照布條的 CSF ＝ 月曆上 10/27 的標記
    photoBanner: 'CSF 2026',   // 合照裡的科展布條（Chemistry Science Fair）
    photoBack: '化學實驗社　大家一起加油！',
    // 家裡共用的 2026 年 10 月月曆：好幾個縮寫，只有一個和合照對得上
    calendar: { year: 2026, month: 10, firstWeekday: 4, days: 31, marks: [
      { day: 6, text: '段考', color: '#C0392B' },
      { day: 8, text: 'PTA', color: '#2F4677' },
      { day: 15, text: 'CS', color: '#8E44AD' },
      { day: 27, text: 'CSF', color: '#1D9E75', small: true },
      { day: 31, text: '繳費', color: '#B5862D' },
    ] },
    cabinetLine: '對，就是那天。我第一次覺得，我好像真的可以。',
    jigsaw: { title: '拼回科系介紹手冊', done: '拼好了。「數學要求」被紅筆圈起來，旁邊還貼著便利貼……', clue: 'redpen', from: [630, 420],
      page: `<svg viewBox="0 0 300 380" width="300" height="380"><rect width="300" height="380" fill="#FFFBF2"/><rect width="300" height="64" fill="#4F7CB8"/><text x="150" y="40" font-size="24" font-weight="bold" fill="#fff" text-anchor="middle">化學系　系所介紹</text>
  <g fill="#C9C2B0"><rect x="24" y="86" width="250" height="8"/><rect x="24" y="104" width="220" height="8"/><rect x="24" y="122" width="236" height="8"/></g>
  <text x="26" y="170" font-size="17" fill="#26304F" font-weight="bold">數學要求</text><text x="26" y="194" font-size="14" fill="#5A6280">微積分、線性代數、物理化學</text>
  <ellipse cx="110" cy="182" rx="98" ry="28" stroke="#E8564A" stroke-width="4" fill="none"/>
  <g fill="#C9C2B0"><rect x="24" y="228" width="250" height="8"/><rect x="24" y="246" width="200" height="8"/></g>
  <text x="26" y="290" font-size="15" fill="#26304F">畢業出路：研究、化工、材料、教職</text>
  <g transform="rotate(6 220 330)"><rect x="160" y="296" width="122" height="70" fill="#FFE27A"/><text x="221" y="326" font-size="14" fill="#5A4410" text-anchor="middle">問問看</text><text x="221" y="348" font-size="14" fill="#5A4410" text-anchor="middle">同事的小孩</text></g></svg>` },
    // 時間排序：正確順序就是陣列順序；畫面上會打亂
    sort: { title: '把照片照時間排好', sub: '從最早到最近。看看制服和身高。', from: '最早', to: '最近', done: '從小學一路到高中。是真的喜歡，不是一時衝動。', clue: 'journey', at: [570, 200],
      viewTitle: '一路的興趣', viewSub: '從小學到高中，和化學有關的五個瞬間。', items: null },
    timeline: [
      { id: 't1', label: '紫高麗菜汁變色', hint: '小學制服，個子最矮', age: 1 },
      { id: 't2', label: '參觀科學館', hint: '小學畢業旅行的帽子', age: 2 },
      { id: 't3', label: '第一次理化實驗', hint: '國中運動服', age: 3 },
      { id: 't4', label: '加入化學實驗社', hint: '高中制服，社團招生攤位', age: 4 },
      { id: 't5', label: '科展獎狀', hint: '高中制服，個子最高', age: 5 },
    ],
  },

  // ---- 物件說明 ----
  look: {
    door: '門鎖著。先把房間裡的事想清楚。',
    doorReady: '線索都齊了。門上的鎖在發光，好像可以開始整理了。',
    bag: '書包裡的選組單，「自然組」那一格，還沒有勾。',
    cabinet: '櫃子的抽屜上掛著一個 4 位數的密碼鎖。我把最重要的筆記鎖在這裡。',
    cabinetOpen: '抽屜已經打開了。',
    frame: '化學實驗社的合照，掛在櫃子上方，太高了，搆不到。',
    frameChair: '踩上椅子，把合照拿下來了。',
    frameOpen: '牆上只剩一根釘子。',
    calendar: '家裡的月曆。每個人都在上面寫了東西。',
    chairDrag: '爸爸的椅子。好像可以拖到別的地方。',
    book: '被撕破的科系介紹手冊，缺了好幾塊。',
    bookNeed: '還缺碎片。房間裡應該找得到。',
    wall: '牆上的照片被弄亂了，像是被誰拿下來又亂貼回去。',
    flyer: '桌上的補習班傳單。',
    trash: '垃圾桶。',
    window: '窗外的城市，大部分的窗都還暗著。',
    fridge: '冰箱上用磁鐵貼著成績單。',
    sealed: '成績單上好像還有什麼，但現在看不出來。（學會「傾聽之鏡」後再來）',
    chair: '爸爸剛才坐的位子。',
  },

  // ---- 封印點（需要傾聽之鏡）：hot 是房間物件，doc 是照的文件，hidden 照到才浮現，at 是它在文件上的位置 ----
  seal: { id: 'report', hot: 'report', skill: 'mirror', name: '成績單上的小字', name0: '成績單', where: '冰箱上的成績單', glowHint: '冰箱上的成績單在發光。',
    text: '化學成績旁，有一行很淡的鉛筆字：「不錯」。也許爸爸一直都有在看。', hidden: '← 不錯', at: [118, 124],
    doc: '<div style="padding:24px 30px;font-size:18px;line-height:2;color:#5A6280">國文　78<br>英文　82<br>數學　61<br><span style="color:#26304F">化學　93</span></div>' },

  // ---- 推理板 ----
  board: {
    q1: {
      ask: '① 阿澄真正需要什麼？',
      answers: ['保有決定權', '先被理解', '被支持'],
      wrongWhy: {'保有決定權': '兩張證據都沒有說「我要自己決定」，說的是這份興趣是真的。', '被支持': '支持是之後的事。這兩張證據在說「我是真的有興趣」，阿澄想先被問一句為什麼。'}, // 選錯結論時的說明
      solution: '先被理解',
      evidence: ['notes', 'journey'],
      hintWrongAnswer: '這兩張證據說的是「我是真的有興趣」——阿澄最想要的，是有人先問問理由。',
    },
    q2: {
      ask: '② 爸爸其實可能在擔心什麼？',
      answers: ['經濟壓力', '怕孩子辛苦', '在意別人眼光'],
      wrongWhy: {'經濟壓力': '爸爸紅筆圈起來的是「數學要求」，不是學費。', '在意別人眼光': '紅筆圈旁邊寫的是「問問看同事的小孩」——他是去打聽念起來辛不辛苦，不是在意別人怎麼看。'}, // 選錯結論時的說明
      solution: '怕孩子辛苦',
      evidence: ['redpen', 'unsaid'],
      hintWrongAnswer: '紅筆圈在「數學要求」上，他還想去問同事的小孩——他在意的，可能是念起來辛不辛苦。',
    },
    mislead: '等等。傳單是媽媽拿回來的，可是紅筆圈旁邊寫的是「問問看同事的小孩」。爸爸查的是念起來辛不辛苦，不是分數。這兩張互相矛盾。',
    notEnough: '這張線索好像撐不起這個推論。再看看收集冊？',
    hand: ['redpen', 'notes', 'tuition', 'flyer', 'unsaid', 'journey'], // 推理板上的卡片順序（誤導卡和干擾卡一定會出現）
    decoys: { // 干擾卡：只出現在推理板，內容是真的，但撐不起結論
      tuition: {'name': '學費試算表', 'kind': '線索', 'text': '阿澄自己用試算表算的四年學費和生活費。', 'why': '試算表是阿澄自己做的，爸爸沒看過。爸爸紅筆圈的是數學要求，不是學費。'},
    },
    reveal: '爸爸那句「你數學從小就不好」，其實可能是在說：',
    revealQuote: '「我怕你選了之後很辛苦，而我幫不上忙。」',
    keyNeed: { id: 'k_need', name: '先被理解', kind: '需求卡', text: '我希望你先問我為什麼想念。' },
    keyWorry: { id: 'k_worry', name: '怕孩子辛苦', kind: '擔心卡（可能）', text: '他可能是怕我辛苦，而他幫不上忙。' },
  },

  // ---- 對質關 ----
  confront: {
    doorStart: 2, doorMax: 5, doorRetry: 2, // 實際數值以 config.js 為準
    goLabel: '回到餐桌，再談一次',
    lines: [
      {
        id: 'c1', text: '你數學從小就不好。', keys: ['數學', '從小'],
        answer: ['notes'],
        hero: '我數學是不好，但這是我做過的實驗，老師說我很適合。',
        soft: '……實驗？我都不知道你做過這個。',
        wrong: '我不是在說這個。你數學就是不好啊。',
        more: '高一那次段考，你不是哭了一整晚？',
        under: '我記得你那次考不好，很難過。我不想再看到。',
      },
      {
        id: 'c2', text: '念化學以後會很辛苦。', keys: ['辛苦', '以後'],
        answer: ['journey'],
        hero: '我想了很久，從小學就喜歡，不是一時衝動。',
        soft: '從小學……那個紫色的湯，原來你還記得。',
        wrong: '你現在覺得好玩，以後讀不下去怎麼辦？',
        more: '同事的小孩念理工，說每天都熬夜。',
        under: '我聽說很多人念得很累，我怕你也是。',
      },
      {
        id: 'c3', text: '我們是為你好，你不知道外面多難。', keys: ['為你好', '外面'],
        answer: ['redpen'],
        hero: '爸，你是不是也查過資料？',
        soft: '……被你看到了。我是去問了一下。',
        wrong: '我說了，你們這代不知道外面多辛苦。',
        more: '我這幾天……問了一些人。',
        under: '我查過，看到很多人念得很辛苦。我不知道怎麼幫你。',
      },
      {
        id: 'ck', text: '你真的想清楚了嗎？', keys: ['想清楚'], key: true,
        answer: ['k_need', 'k_worry'],
        hero: '我知道你是怕我辛苦。我希望你先問我為什麼想念。',
        soft: '……好。那你說說看，為什麼？',
        wrong: '你連自己要什麼都說不清楚。',
        more: '我只是……不知道該怎麼問你。',
        under: '我想知道，但我怕一問又吵起來。',
      },
    ],
    mislead: '那是你媽拿回來的。我又沒說要你去補。',
    misleadUnder: '（爸爸的眉頭皺得更緊了）',
    misleadSelf: '（……也對。傳單是媽媽拿的，這好像是我自己想太多了。）',
    listenOnce: '（爸爸已經說完了。）',
    pauseCat: '心門關上了。沒關係，我們先到旁邊坐一下。',
    retryLine: '（再談一次。爸爸的語氣好像緩和了一點。）',
    finals: [
      { id: 'f1', label: '提出具體請求', say: '爸，可以跟我一起查資料再決定嗎？', need: 3, ending: 'crack' },
      { id: 'f2', label: '說出自己想要的', say: '我是真的有興趣，我想試試看。', need: 0, ending: 'lamps' },
      { id: 'f3', label: '今天先到這裡', say: '我想先靜一靜，我們改天再說。', need: 0, ending: 'blank' },
    ],
  },

  // ---- 爸爸「可能」的視角：對質後、結局前，玩家親手翻開 ----
  dadView: {
    title: '那天晚上，爸爸的書桌',
    sub: '點點看桌上的東西。以下都只是「可能」的樣子，不是事實。',
    done: '翻完了。這些都只是可能——真正的答案，要等爸爸自己說。',
    items: [
      { id: 'd1', name: '手機', text: '也許……那天晚上，他在搜尋列打了「化學系 出路」，刪掉，又改打「化學系 念得累嗎」。' },
      { id: 'd2', name: '老花眼鏡', text: '也許……他戴著老花眼鏡，把手冊上的數學要求看了三遍，最後拿紅筆圈起來。' },
      { id: 'd3', name: '舊照片', text: '也許……他想起你小時候把廚房弄得一片紫，那天他笑得比誰都大聲。' },
    ],
  },

  // ---- 房間裡藏的錢：和解謎分開，每處只拿得到一次（重玩不會再出現）----
  // where: 'bag' 是點書包時觸發；hot 是房間裡的隱藏點（draw.js 的 HOTSPOTS）。之後每個劇情各自安排位置。
  money: [
    { id: 's3_bag', where: 'bag', amount: 30, text: '書包夾層掉出幾枚零錢。是上週買飲料找的錢。' },
    { id: 's3_chair', hot: 'money_chair', amount: 10, text: '爸爸的椅子原本擋住的地方，有一枚十元硬幣。' },
    { id: 's3_drawer', hot: 'money_drawer', amount: 100, text: '櫃子最下層的抽屜深處，夾著一個舊紅包。是小學時忘了拆的壓歲錢。' },
  ],

  // ---- 三種結局：沒有好壞（第一次看完任何一種結局，都會拿到同樣的零用錢）----
  allowanceAmount: 100,
  endings: {
    crack: { name: '一道縫', text: '爸爸沉默了很久，拿出手機：「那……週末一起看看那間學校的課表？」他沒有說好，但願意先一起查。', dad: '「先說好，我還是會擔心。」', allowance: '爸爸收起手機前，塞給阿澄 {n} 元：「週末出門，順便買點東西。」' },
    lamps: { name: '各自的燈', text: '爸爸沒有回答，只是點點頭，把那本手冊收回自己的公事包。兩個人各自回房，燈都還亮著。', dad: '「……早點睡。」', allowance: '爸爸回房前，把 {n} 元放在餐桌上：「……拿去買點東西。」' },
    blank: { name: '留白', text: '阿澄回到房間，寫了一封沒有寄出的信。隔天早上，書桌上多了一杯溫豆漿。', dad: '（爸爸什麼也沒說。）', allowance: '溫豆漿旁邊，壓著 {n} 元。' },
  },

  // ---- 回顧 ----
  review: {
    voices: [
      '我其實查了好多資料，越查越怕。（這是一種可能）',
      '我不是不相信你，是不知道怎麼幫你。（這是一種可能）',
    ],
    questions: ['阿澄當時有什麼感受？', '他最希望爸爸理解什麼？', '如果重來，你會怎麼回應？'],
    letterPrompt: '寫一句話給劇中的爸爸（可以略過，只存在這台電腦）',
  },

  // ---- 貓的三層提示：依目前目標 ----
  hints: {
    chair:    ['合照掛得好高，阿澄搆不到。', '房間裡有什麼東西可以墊腳？', '把爸爸的椅子拖到櫃子前面，再點合照。'],
    photo:    ['拿到合照了，仔細看看照片裡有什麼？', '點背包裡的合照，看看科展的布條。', '布條上寫著「CSF 2026」。這個縮寫好像在哪裡看過。'],
    calendar: ['合照布條上的縮寫，家裡哪裡也寫過？', '牆上的月曆有好幾個標記，點開來看看。', '月曆上和布條一樣寫著「CSF」的，是 10/27。'],
    lock:     ['櫃子的密碼，可能跟某個重要的日子有關。', '合照布條的縮寫，月曆上也有一模一樣的。', '「CSF」在 10/27，所以密碼是 1027。'],
    frags:    ['手冊的碎片散落在房間各處。', '有的碎片要翻一翻才看得到，例如垃圾桶裡。', '還沒找到的碎片在：{where}。'],
    book:     ['碎片齊了，點桌上的手冊拼回去吧。', '把碎片拖到手冊上對應的形狀。', '每塊碎片的形狀只對得上一個位置，靠近就會吸住。'],
    wall:     ['牆上的照片順序亂了。', '照片裡的制服和身高，能看出是幾歲的時候。', '從矮到高：紫高麗菜汁 → 科學館 → 理化實驗 → 實驗社 → 科展。'],
    door:     ['線索都齊了，去門那裡吧。', '點房間左邊的門，打開推理板。', '點門就可以開始推理。'],
    board:    ['每個答案要放兩張證據。', '問題 ① 看阿澄自己的回憶；問題 ② 看爸爸沒說出口的話。', '① 先被理解：實驗筆記＋一路的興趣。② 怕孩子辛苦：紅筆圈＋沒說完的話。'],
    confront: ['看爸爸這句話裡的關鍵詞，找說得上話的卡。', '不確定時，可以先「先聽完」，讓他多說一句。', '{answer}'],
  },
};
window.STORY3.puzzles.sort.items = window.STORY3.puzzles.timeline;
