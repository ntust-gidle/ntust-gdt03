// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「探索 → 變強 → 對質」一整圈玩起來是不是真的在「玩」，而不是在看故事？
// Date: 2026-12-08
//
// 劇情 5「可以不懂，但別說傷人的話」的全部文字與規則資料。結構和 story3.js 一樣（欄位說明見那裡）。
// 阿澄這次是 26 歲的上班族。他用「我有個朋友交了男朋友」試探爸媽，其實那個朋友就是他自己（他有交往三年的男朋友，不寫名字）。
// 爸媽不知道，強烈反對；玩家知道，所以每句反對都像在說阿澄本人。最後由玩家決定要不要說出口，兩種都不是錯。家人的心境一律標示「可能」。
// 內容提示：性傾向、試探性的出櫃、家人的否定言語。傷人的話一律改寫得比訪談原句輕；劇本完成後請同志朋友或相關團體審閱（審閱人待定）。
// 房間（一環扣一環）：描褪色的畫 → 顏色順序打開衣櫃轉盤鎖 → 解開打結的毛線 → 手機相簿裡把芥末黃圍巾對上男朋友（媽媽以為是阿澄喜歡黃色） → 用字塊在家族群組旁敲側擊。
// 對質（confrontStyle: 'cut'）：在客廳。每句話是一張紙條，從「傷人的話」和「擔心」之間剪開，再出卡回應；媽媽在沙發上坐近或坐遠。
// 對質後：換位視角（用媽媽的手機打字、刪掉、送出），再看爸媽的房間。
window.STORY5 = {
  id: 'story5',
  no: 5,
  title: '可以不懂，但別說傷人的話',
  family: '爸媽',
  familyLook: 'mom', // 結局插圖與對質主要畫媽媽；爸爸另外畫
  letterTo: '爸、媽，',
  hero: '阿澄',
  place: '客廳',
  warning: '這個劇情談到性傾向、試探性的出櫃，以及家人的否定言語。',
  heroLook: 'office', // 26 歲上班族，白襯衫、短髮
  confrontStyle: 'cut',
  clueOrder: ['paused', 'drawing', 'photo', 'scarf', 'unsent', 'invite'],
  mainClues: ['drawing', 'photo', 'scarf', 'unsent'],
  misleadId: 'invite',
  items: {},
  frag: { count: 0, name: '', where: {}, lines: {} },
  roomStart: { say: '喵……這是你小時候的房間？牆上那張畫，顏色都褪光了。<small>點物品，阿澄會走過去調查。</small>', ping: [680, 230] },

  intro: [
    { id: 'i1', who: '', text: '小年夜。阿澄從台北回到老家。晚飯後，媽媽到房門口探頭，爸爸也跟過來。' },
    { id: 'i2', who: '媽媽', text: '今年過年，有沒有要帶誰回來給我們看看？', face: 'neutral' },
    { id: 'i3', who: '阿澄', text: '沒有啦。……對了，我有個朋友，男生，最近交了男朋友。' },
    { id: 'i4', who: '爸爸', text: '男生跟男生？這樣不對。', face: 'stern' },
    { id: 'i5', who: '媽媽', text: '好好的孩子，怎麼會變這樣……你少跟那樣的朋友走太近。', face: 'stern', conflict: true },
    { id: 'i6', who: '爸爸', text: '……好了，不講這個。', face: 'stern', clue: 'paused' },
    { id: 'i7', who: '', text: '爸媽走回客廳。電視的聲音被轉大了。', lock: true },
    { id: 'i8', who: '阿澄（心裡）', text: '我本來想，如果你們說「那也沒關係」，我就要說了——那個朋友，其實是我。' },
    { id: 'i9', who: '', text: '這是阿澄小時候的房間。要走出這扇門，得先把想說的整理清楚。' },
  ],

  emotions: [
    { id: 'sad', name: '受傷', line: '「這樣不對」——他們說的，其實是我。' },
    { id: 'scared', name: '害怕', line: '如果他們知道是我，會不會就不要我了？' },
    { id: 'wronged', name: '委屈', line: '我只是想先聽聽看，你們會怎麼說。' },
    { id: 'disappoint', name: '失望', line: '我以為，至少會先問問那個朋友過得好不好。' },
    { id: 'angry', name: '生氣', line: '你們連他是怎樣的人都不知道，就說不對。' },
    { id: 'helpless', name: '無奈', line: '果然，還是不該問的。' },
    { id: 'doubt', name: '自我懷疑', line: '是不是我真的會讓他們很為難？' },
    { id: 'numb', name: '麻木', line: '算了，早就猜到會這樣。' },
  ],
  mixedLine: '兩種感覺擠在一起，是很正常的事。',

  clues: {
    paused:  { name: '爸爸的「不講這個」', kind: '沒說出口的話', text: '爸爸說完「這樣不對」，就說「不講這個」，把電視轉大聲。也許他也從來不知道該怎麼面對這件事。' },
    drawing: { name: '小時候的畫', kind: '回憶', text: '小學畫的「我的家」。畫框背面是媽媽的字：「澄澄畫的，媽媽最喜歡。做喜歡的事，要一直畫下去。」' },
    photo:   { name: '我們的照片', kind: '證據', text: '相簿裡設成隱藏的一張：男朋友陪阿澄搬家那天拍的。爸媽口中的「那個朋友」，就是自己。在一起三年，日子過得很踏實。' },
    scarf:   { name: '芥末黃的圍巾', kind: '證據（可能）', text: '衣櫃裡織到一半的芥末黃圍巾，紙條上是媽媽的字：「澄澄好像喜歡黃色。」芥末黃其實是他的顏色——媽媽可能早就注意到了什麼。' },
    unsent:  { name: '收回的訊息', kind: '沒說出口的話', text: '阿澄用媽媽說過的「做喜歡的事」旁敲側擊。媽媽打了很久，收回了一則訊息，最後只傳：「早點睡。」收回的那句，也許是想問什麼。' },
    invite:  { name: '表姊的喜帖', kind: '？', text: '表姊明年要結婚了，全家都很開心。如果拿「別人都可以結婚」來比，爸媽是不是就會改口？', mislead: true },
  },
  icons: {
    paused: '<svg viewBox="0 0 64 64"><rect x="8" y="12" width="48" height="32" rx="4" fill="#3A3F4E"/><rect x="12" y="16" width="40" height="24" fill="#7FA3CF"/><rect x="26" y="20" width="4" height="16" fill="#FFFBF2"/><rect x="34" y="20" width="4" height="16" fill="#FFFBF2"/><rect x="24" y="46" width="16" height="6" fill="#3A3F4E"/></svg>',
    drawing: '<svg viewBox="0 0 64 64"><rect x="6" y="8" width="52" height="46" fill="#FFFBF2" stroke="#B38655" stroke-width="4"/><circle cx="46" cy="20" r="6" fill="#F0A35C"/><path d="M14 44 v-12 l10 -8 10 8 v12z" fill="#7FA3CF"/><circle cx="40" cy="34" r="4" fill="#E8786E"/><path d="M40 38 v8" stroke="#E8786E" stroke-width="3"/><circle cx="49" cy="38" r="3" fill="#7FB069"/><path d="M49 41 v5" stroke="#7FB069" stroke-width="3"/></svg>',
    photo: '<svg viewBox="0 0 64 64"><rect x="8" y="10" width="48" height="44" fill="#FFFFFF" stroke="#8C6A4A" stroke-width="2" transform="rotate(-4 32 32)"/><rect x="12" y="14" width="40" height="30" fill="#F8E4B0" transform="rotate(-4 32 32)"/><circle cx="25" cy="27" r="5" fill="#3A2A24"/><circle cx="39" cy="26" r="5" fill="#6B4A2B"/><rect x="20" y="32" width="10" height="10" fill="#9DBBE0"/><rect x="34" y="31" width="10" height="10" fill="#E8B04A"/></svg>',
    scarf: '<svg viewBox="0 0 64 64"><path d="M8 18 q24 -10 48 0 v8 q-24 -10 -48 0z" fill="#7FB069"/><path d="M12 30 q20 -8 40 0 l-4 26 h-8 l2 -20 q-10 -3 -18 0z" fill="#D9A93A"/><path d="M40 56 l-2 4 M44 56 l0 4 M48 56 l2 4" stroke="#D9A93A" stroke-width="2.5"/><rect x="36" y="6" width="22" height="10" fill="#FFFBF2" stroke="#C9C2B0"/></svg>',
    unsent: '<svg viewBox="0 0 64 64"><rect x="18" y="4" width="28" height="56" rx="6" fill="#2C3A6B"/><rect x="21" y="10" width="22" height="40" rx="2" fill="#E8EEF6"/><rect x="24" y="16" width="16" height="7" rx="3.5" fill="#C8F0C0"/><rect x="24" y="28" width="16" height="7" rx="3.5" fill="none" stroke="#9A9384" stroke-dasharray="2 2"/><circle cx="28" cy="42" r="1.6" fill="#5A6280"/><circle cx="32" cy="42" r="1.6" fill="#5A6280"/><circle cx="36" cy="42" r="1.6" fill="#5A6280"/></svg>',
    invite: '<svg viewBox="0 0 64 64"><rect x="8" y="14" width="48" height="36" rx="3" fill="#D8433A"/><path d="M8 14 l24 18 24 -18" fill="none" stroke="#F2C230" stroke-width="2.5"/><text x="32" y="46" font-size="14" text-anchor="middle" fill="#F2C230">囍</text><text x="50" y="12" font-size="10" fill="#8C6A4A">？</text></svg>',
  },

  puzzles: {
    lock: null,
    // ① 描畫：沿著褪色的線描一次，顏色就回來了
    trace: { title: '褪色的畫', sub: '小學時畫的「我的家」，顏色都褪光了。按住沿著淡淡的線描一次，看看原本是什麼顏色。',
      shapes: [
        { id: 'mom', name: '媽媽', color: '#E8564A', colorName: '紅' },
        { id: 'me', name: '澄澄', color: '#5FA05A', colorName: '綠' },
        { id: 'house', name: '房子', color: '#4F7CB8', colorName: '藍' },
        { id: 'sun', name: '太陽', color: '#F0A35C', colorName: '橘' },
      ],
      shapeDone: '{name}是{color}色的。',
      back: '畫框背面，是媽媽的字：',
      backNote: '「你說最重要的要先畫：媽媽、澄澄、房子、太陽。」',
      backMom: '「澄澄畫的，媽媽最喜歡。做喜歡的事，要一直畫下去。」',
      done: '想起來了。那時候媽媽把這張畫掛在這裡，掛了好多年。' },
    // ② 衣櫃的四色轉盤鎖（小時候自己設的）
    wardrobe: { title: '衣櫃的轉盤鎖', sub: '小時候自己設的四色鎖。點轉盤換顏色，按「打開」試試看。',
      colors: [['紅', '#E8564A'], ['橘', '#F0A35C'], ['黃', '#F2C230'], ['綠', '#5FA05A'], ['藍', '#4F7CB8'], ['紫', '#9B6BC8']],
      answer: ['紅', '綠', '藍', '橘'],
      open: '打開', wrong: '門把動了一下，沒開。（沒關係，再轉轉看）',
      noTrace: '小時候設的顏色……那時候最常用的四個顏色，是什麼順序？',
      done: '喀。衣櫃打開了。最下層塞著一團打結的毛線。' },
    // ③ 打結的毛線：拖動線結，讓線不再互相交叉
    yarn: { title: '打結的毛線', sub: '毛線纏成一團。拖動線結，讓每條線都不再交叉，就解開了。',
      crossings: '還有 {n} 個地方纏在一起。',
      done: '解開了。毛線底下，是兩條圍巾。',
      reveal: '一條是小時候的綠色圍巾，一條芥末黃的還織到一半。夾著媽媽的紙條：「澄澄好像喜歡黃色。」',
      after: '芥末黃……上次回家圍的那條，不是我的。手機相簿裡有。' },
    // ④ 手機：相簿、和男朋友的對話、家族群組
    phone: { title: '阿澄的手機', tabs: ['相簿', '<span style="color:#E0607E;font-size:1.15em" role="img" aria-label="和他的對話">♥</span>', '家族群組'],
      photos: [
        { id: 'p_me', name: '自己', text: '公司尾牙那天拍的。圍著小時候那條綠色舊圍巾。' },
        { id: 'p_her', name: '他', text: '他圍著最愛的芥末黃圍巾，在陽台澆花。' },
        { id: 'p_us', name: '兩個人', text: '搬家那天，坐在紙箱上吃便當。這張一直設成隱藏。' },
      ],
      scarfTip: '把衣櫃裡的圍巾拖到照片上，看看是誰的。',
      scarfs: [{ id: 'g', name: '綠色圍巾', color: '#7FB069' }, { id: 'y', name: '芥末黃圍巾', color: '#D9A93A' }],
      match: { 'g:p_me': '綠色是我小時候的。媽媽一直留著。', 'y:p_her': '芥末黃是他的顏色。媽媽以為是我喜歡，還織了一條……她可能早就注意到了什麼？', 'y:p_me': '我不太穿黃色。上次回家圍的那條，是誰的？', 'g:p_her': '他很少圍綠色。', 'y:p_us': '照片裡，他身上的就是這個顏色。對到他一個人的照片上試試。', 'g:p_us': '我圍著的是綠色圍巾。' },
      chat: [
        { me: false, text: '到家了嗎？' },
        { me: true, text: '到了。剛剛試著跟我爸媽提了一下。' },
        { me: false, text: '用「朋友」的說法？' },
        { me: true, text: '嗯。他們說這樣不對。' },
        { me: false, text: '辛苦了。什麼時候要說、要不要說，都由你決定。我在。' },
        { me: false, text: '還有，我那條芥末黃圍巾，上次被你圍回家了喔。' },
      ],
      groupName: '相親相愛一家人',
      groupOld: [{ who: '表姊', text: '[喜帖照片] 明年三月，大家一定要來喔！' }, { who: '媽媽', text: '恭喜恭喜！' }],
      groupTip: '點字塊組一句話，傳到家族群組旁敲側擊。點句子裡的字可以拿回來。',
      baseTiles: ['媽，', '如果', '他', '想', '可以嗎？', '一起'],
      tileFrom: { couplet: '過年', invite: '結婚', p_us: '我有個朋友', back: '做喜歡的事' },
      gotTile: '記住了一個詞：「{t}」<small>可以在手機的家族群組用。</small>',
      tooShort: '至少用兩個字塊吧。',
      send: '傳送',
      typing: '媽媽正在輸入……',
      retracted: '媽媽收回了一則訊息',
      replies: [
        { has: '做喜歡的事', soft: true, text: '早點睡。' },
        { has: '結婚', text: '說到結婚，你表姊明年就要辦了。' },
        { has: '我有個朋友', text: '你那個朋友的事，你不要管那麼多。' },
        { has: '過年', text: '過年記得幫忙大掃除。' },
        { has: '', text: '怎麼了？' },
      ],
      afterTries: '媽媽好像只對某個詞特別有反應……是她自己說過的話嗎？',
      softDone: '媽媽打了很久。收回的那則，會不會是想問「那個朋友」的事？' },
  },

  look: {
    door: '門關著，春聯是今天下午才貼上去的。先把想說的整理清楚。',
    doorReady: '想說的都整理好了。門把在發光，好像可以去客廳了。',
    couplet: '門邊的春聯：「家和萬事興」。是爸爸的字。',
    drawing: '牆上那張「我的家」，顏色都褪光了。',
    drawingDone: '媽媽、澄澄、房子、太陽。顏色都回來了。',
    wardrobe: '小時候的衣櫃，上了一個四色轉盤鎖。',
    wardrobeDone: '衣櫃裡還掛著高中制服。',
    window: '窗外的巷子貼滿了紅色春聯。有人在放鞭炮。',
    bed: '小時候的床，現在睡起來有點短。',
    piggy: '小豬撲滿。',
    desk: '書桌上有一盒用到很短的蠟筆。',
    sealed: '書架上的舊素描本，最後一頁好像寫過什麼，現在看不出來。（學會「傾聽之鏡」後再來）',
  },

  seal: { id: 'sketch', hot: 'sketchbook', skill: 'mirror', name: '素描本最後一頁', name0: '舊素描本', where: '書架上的素描本', glowHint: '書架上的素描本在發光。',
    text: '小學的素描本最後一頁，有一行很淡的鉛筆字：「澄澄畫的人，媽媽都想認識。」也許媽媽曾經這樣想過，現在只是還不知道怎麼做。', hidden: '澄澄畫的人，媽媽都想認識', at: [150, 190],
    doc: '<div style="padding:22px 30px;font-size:18px;line-height:2;color:#5A6280"><b style="color:#26304F">素描本　最後一頁</b><br>（一個戴黃帽子的小男生、一棵樹、一隻橘貓）<br><span style="color:#C9C2B0">——三年二班　澄</span></div>' },

  board: {
    q1: {
      ask: '① 阿澄真正需要什麼？',
      answers: ['可以不懂，但不要說傷人的話', '馬上得到祝福', '爸媽去跟親戚解釋', '永遠不要讓爸媽知道'],
      solution: '可以不懂，但不要說傷人的話',
      evidence: ['photo', 'drawing'],
      hintWrongAnswer: '阿澄知道爸媽不會一下子就懂。他過得很好，也記得媽媽說過「做喜歡的事」——不管說不說出口，他最需要的，是先不要再聽到那些傷人的話。',
    },
    q2: {
      ask: '② 爸媽說「這樣不對」，可能是在怕什麼？',
      answers: ['怕親戚的眼光，也不知道怎麼面對', '覺得那個朋友是壞人', '只是討厭阿澄的朋友', '怕阿澄以後不回家'],
      solution: '怕親戚的眼光，也不知道怎麼面對',
      evidence: ['paused', 'unsent'],
      hintWrongAnswer: '爸爸說完就把電視轉大聲，媽媽打了很久又收回訊息——他們可能是怕親戚怎麼看，也從來不知道該怎麼面對。',
    },
    mislead: '等等。拿表姊的婚事來比，好像在逼爸媽馬上改口。這不是我現在想說的。',
    notEnough: '這張線索好像撐不起這個推論。再看看收集冊？',
    reveal: '爸爸那句「這樣不對」，其實可能是在說：',
    revealQuote: '「我從來沒想過這件事，我不懂，也不知道該怎麼面對。」',
    keyNeed: { id: 'k_need', name: '可以不懂，別說傷人的話', kind: '需求卡', text: '你們可以先不懂，但請不要說傷人的話。' },
    keyWorry: { id: 'k_worry', name: '怕親戚眼光、不知所措', kind: '擔心卡（可能）', text: '他們可能怕親戚怎麼看，也還不知道要怎麼面對。' },
  },

  confront: {
    goLabel: '走到客廳，再談一次',
    cutTip: '每句話裡，有傷人的話，也有底下的擔心。拿剪刀從兩者中間剪開。',
    cutHint: '在紙條上移動，剪刀線會跟著；在分開的地方點一下。',
    cutMiss: '好像不是從這裡分開的。哪裡開始是傷人的話、哪裡開始是擔心？',
    needCut: '先把紙條剪開，看看底下的擔心。',
    hurtSay: '「{hurt}」——這句話讓我很受傷。',
    cardTip: '剩下的是擔心（可能）。找一張說得上話的卡遞過去。',
    reword: '換了個說法。這句話底下，可能是什麼擔心？',
    sofa: '沙發上的距離',
    lines: [
      {
        id: 'c1', who: '媽媽', text: '那種事傳出去多難聽，親戚要是知道了，做爸媽的要怎麼面對大家？', seam: 10, keys: ['親戚', '面對'],
        more: '你二姑、三姨，每年過年都在問誰家孩子結婚了沒。',
        answer: ['scarf'],
        hero: '媽，衣櫃裡那條芥末黃的圍巾，是你覺得我喜歡黃色才織的吧？你一直在看的是我，不是親戚。',
        soft: '……那條還沒織完啦。',
        wrong: '你講這個，跟親戚有什麼關係。',
        under: '我其實很怕，哪天這種事也落到我們家，我不知道該怎麼辦。',
      },
      {
        id: 'c2', who: '爸爸', text: '一定是交了什麼朋友被帶壞，一時想不清楚而已。', seam: 13, keys: ['一時', '想不清楚'],
        more: '男生就是要成家，以後老了才有人照顧。',
        answer: ['photo'],
        hero: '爸，我那個朋友，跟他在一起三年了。搬家是他陪的，生病也是他顧的。他過得很好，不是一時的。',
        soft: '……三年了啊。',
        wrong: '年輕人嘛，以後就會改變。',
        under: '我不懂這些……可是我也怕自己說錯什麼。',
      },
      {
        id: 'c3', who: '媽媽', text: '他爸媽一定是從小太放縱他，以後老了一個人，要怎麼辦？', seam: 13, keys: ['以後', '一個人'],
        more: '這條路那麼難走，做爸媽的又不能陪一輩子。',
        answer: ['drawing'],
        hero: '媽，你在我的畫後面寫過：「做喜歡的事，要一直畫下去。」……他不是一個人。他有很在乎他的人。',
        soft: '……那張畫，你還記得喔。',
        wrong: '那是小時候，跟現在不一樣。',
        under: '我是怕孩子以後吃苦、受委屈。換成誰家的孩子，我都會怕。',
      },
      {
        id: 'ck', who: '媽媽', text: '就不能跟別人一樣嗎？我們這一代，真的不知道該怎麼面對這種事。', seam: 10, keys: ['不知道該怎麼面對'], key: true,
        more: '我和你爸，一個晚上都沒說話。',
        answer: ['k_need', 'k_worry'],
        hero: '媽、爸，你們可以先不懂，可以慢慢來。只是說那些話的時候，可能有人正在聽，而且會很痛。請不要再那樣說了。',
        soft: '……好。我們……以後不那樣說了。',
        wrong: '你幹嘛這麼在意別人家的事。',
        under: '我不想變成會傷人的爸媽，可是我真的不知道該怎麼做。',
      },
    ],
    dadAside: ['（爸爸把電視的聲音轉小了一點。）', '（媽媽倒了一杯熱茶，推到你面前。）', '（爸爸看著窗外的鞭炮，沒說話。）'],
    mislead: '結婚？你表姊那是……那不一樣啦。',
    misleadUnder: '（媽媽往沙發的另一邊坐了一點）',
    misleadSelf: '（……也對。拿表姊來比，只會讓爸媽更不知道怎麼辦。）',
    listenOnce: '（已經說完了。）',
    pauseCat: '媽媽坐得好遠。沒關係，我們先到旁邊坐一下。',
    retryLine: '（再談一次。電視關掉了，媽媽把桌上的橘子推過來。）',
    finals: [
      { id: 'f1', label: '說出口', say: '其實……那個朋友，就是我。', need: 0, ending: 'crack' },
      { id: 'f2', label: '先不說，只說自己想要的', say: '我只是希望，你們以後別再那樣說人。', need: 0, ending: 'lamps' },
      { id: 'f3', label: '今天先到這裡', say: '我先回台北了。等你們想聽的時候，我再說。', need: 0, ending: 'blank' },
    ],
  },

  // 換位視角（第一次用）：用媽媽的手機，打字、刪掉、最後送出一句。只是「可能」的樣子。
  swap: {
    learnTitle: '習得新技能：換位視角',
    learnText: '用家人的角度，看見他們「可能」的樣子。不是事實，只是一種可能。',
    title: '換位視角：那天深夜，媽媽的手機',
    sub: '以下都只是「可能」的樣子。按「繼續打字」，看看媽媽可能打了什麼。',
    to: '澄澄',
    typeBtn: '繼續打字', delBtn: '刪掉', sendHesitate: '媽媽的手指停在送出鍵上……又放下了。',
    drafts: ['今天那些話，你聽了是不是很難過', '媽媽不知道該怎麼辦', '媽媽不是不愛你，只是'],
    deletedLabel: '刪掉的字',
    pickTitle: '最後，媽媽可能會傳出哪一句？',
    picks: ['到家了嗎？', '天冷，圍巾記得戴。', '早點睡。'],
    done: '傳出去了。那些刪掉的字，阿澄不會看到——可是媽媽打過。',
  },

  dadView: {
    title: '那天晚上，爸媽的房間',
    sub: '點點看床頭櫃上的東西。以下都只是「可能」的樣子，不是事實。',
    done: '翻完了。這些都只是可能——真正的答案，要等爸媽自己說。',
    items: [
      { id: 'd1', name: '爸爸的手機', text: '也許……搜尋紀錄停在：「同性戀　是天生的嗎」。下一筆是：「怎麼跟孩子聊」。' },
      { id: 'd2', name: '抽屜裡的畫', text: '也許……抽屜裡收著另一張阿澄小時候的畫，背面寫著日期，一張都沒丟。',
        icon: '<svg viewBox="0 0 64 64"><rect x="6" y="30" width="52" height="26" fill="#B38655" stroke="#6E5238" stroke-width="3"/><rect x="26" y="40" width="12" height="4" fill="#6E5238"/><rect x="14" y="8" width="34" height="26" fill="#FFFBF2" stroke="#C9C2B0" stroke-width="2" transform="rotate(-6 31 21)"/><circle cx="24" cy="18" r="4" fill="#E8786E"/><circle cx="38" cy="16" r="5" fill="#F0A35C"/></svg>' },
      { id: 'd3', name: '親戚群組', text: '也許……親戚群組被設成了靜音。媽媽打了一句「每個家都有自己的事」，又刪掉了。',
        icon: '<svg viewBox="0 0 64 64"><rect x="18" y="4" width="28" height="56" rx="6" fill="#5A4A3A"/><rect x="21" y="10" width="22" height="40" rx="2" fill="#E8EEF6"/><rect x="24" y="16" width="16" height="6" rx="3" fill="#BFD4FF"/><rect x="24" y="26" width="12" height="6" rx="3" fill="#BFD4FF"/><path d="M27 40 l4 0 4 -4 v12 l-4 -4 h-4z" fill="#5A6280"/><path d="M38 38 l6 6 M44 38 l-6 6" stroke="#E8564A" stroke-width="2.5"/></svg>' },
    ],
  },

  money: [
    { id: 's5_pillow', where: 'bed', amount: 50, text: '枕頭底下壓著一個紅包，是去年阿嬤塞的，一直忘了拿。' },
    { id: 's5_piggy', where: 'piggy', amount: 30, text: '小時候的撲滿，搖出了幾枚硬幣。' },
  ],

  allowanceAmount: 100,
  endings: {
    crack: { name: '一道縫', text: '客廳安靜了很久。爸爸起身去倒茶，倒了三杯。隔天早上，媽媽坐在沙發上，還在織那條芥末黃的圍巾。', dad: '（爸爸經過時停下來，說了一句：「……顏色挑得不錯。」）', allowance: '媽媽偷偷塞了一個紅包，裡面是 {n} 元，什麼也沒說。', swap: '前一天深夜，媽媽傳來的是：「{s}」' },
    lamps: { name: '各自的燈', text: '媽媽點點頭：「……好，以後不那樣說了。」回台北的車上，手機亮了一下。媽媽傳來：「你那個朋友，過年也要好好吃飯。」', dad: '（家裡的燈還亮著。台北的燈也亮著。）', allowance: '背包裡多了一個紅包，裝著 {n} 元。', swap: '那天深夜，媽媽也傳了一句：「{s}」' },
    blank: { name: '留白', text: '阿澄提早回了台北，寫了一封信，沒有寄出。隔天早上，媽媽傳來一張照片——是那張小時候的畫，什麼字也沒打。', dad: '（爸爸在照片底下，按了一個讚。）', allowance: '過了幾天，收到媽媽轉帳的 {n} 元，備註寫著：「紅包」。', swap: '前一晚，媽媽其實傳過一句：「{s}」' },
  },

  review: {
    voices: [
      '我不是討厭那個朋友，我是從來不知道該怎麼面對。（這是一種可能）',
      '我怕自己的孩子以後的路，比我們想的還要難走。（這是一種可能）',
    ],
    questions: ['阿澄當時有什麼感受？', '他最希望爸媽先做到什麼？', '如果重來，你會怎麼回應？'],
    letterPrompt: '寫一句話給劇中的爸媽（可以略過，只存在這台電腦）',
  },

  hints: {
    trace:    ['牆上那張畫的顏色都褪光了。', '點書桌上方的畫，沿著淡淡的線描一次。', '四個圖案都要描：媽媽、澄澄、房子、太陽。描完翻到背面看看。'],
    lock:     ['衣櫃上了一個四色轉盤鎖。', '畫框背面寫著先畫什麼。每個圖案是什麼顏色？', '媽媽紅、澄澄綠、房子藍、太陽橘：紅、綠、藍、橘。'],
    yarn:     ['衣櫃裡有一團打結的毛線。', '點衣櫃，拖動線結，讓線都不再交叉。', '先把外圍的線結拉成一個圈，再把中間的拉進圈裡。'],
    photo:    ['床上的手機有一堆未讀。', '點手機，看看相簿。', '相簿裡「兩個人」那張，點一下。'],
    scarf:    ['芥末黃的圍巾，是誰的顏色？', '打開手機相簿，把圍巾拖到照片上。', '把芥末黃圍巾拖到「他」那張照片上。'],
    msg:      ['也許可以在家族群組旁敲側擊。', '房間裡的東西會給你字塊：春聯、喜帖、照片、畫框背面。', '用媽媽自己說過的「做喜歡的事」組一句話，傳到家族群組。'],
    door:     ['想說的都整理好了，去門那裡吧。', '點房間左邊的門，打開推理板。', '點門就可以開始推理。'],
    board:    ['每個答案要放兩張證據。', '問題 ① 看阿澄自己過得怎樣、媽媽以前說過什麼；問題 ② 看爸媽沒說出口的話。', '① 可以不懂但不要說傷人的話：我們的照片＋小時候的畫。② 怕親戚眼光、不知所措：爸爸的「不講這個」＋收回的訊息。'],
    confront: ['先把紙條剪開：傷人的話在前面，擔心在後面。', '剪開之後，看剩下的擔心，找說得上話的卡。', '{answer}'],
  },
};
