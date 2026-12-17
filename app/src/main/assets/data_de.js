/* ============================================================
 *  data_de.js · 德语课程数据（Deutsch · CEFR A1 → C1）
 *  词库：50 词（每级 10 词，名词带定冠词）  语法：15 条（每级 3 条）  字母表：26 字母 + 变元音 + ß
 * ============================================================ */
window.COURSE_EXTRA = window.COURSE_EXTRA || {};
window.COURSE_EXTRA.de = {
  id: 'de',
  flag: '🇩🇪',
  name: '德语',
  native: 'Deutsch',
  logo: 'ß',
  tts: 'de-DE',
  ttsNet: 'de',
  script: 'latin',
  levels: ['A1', 'A2', 'B1', 'B2', 'C1'],
  levelNames: { A1: 'A1 入门', A2: 'A2 基础', B1: 'B1 进阶', B2: 'B2 中高级', C1: 'C1 高级' },
  levelDesc: 'CEFR A1 → C1',
  exam: { name: 'Goethe / TestDaF', label: 'Goethe / TestDaF 考试倒计时', auto: 'goethe', hint: '歌德学院考试与 TestDaF 均在各地考点按场次组织（常见双数月场次）。留空时按常规考季估算下一场预计日期（具体以官方公布为准）；可在设置中填写你报名的准确日期（TestDaF 证书对应 B2–C1）。' },
  chartName: '字母与发音',
  chartTitle: '德语字母表',
  quizTitle: '字母测验',
  tabChart: '字母',
  greet: { late: 'Gute Nacht（夜深了）', morning: 'Guten Morgen', day: 'Guten Tag', evening: 'Guten Abend' },
  sample: 'Hallo! Lernen wir zusammen Deutsch.',
  aiPlaceholder: '问点什么…（例如：帮我区分 Akkusativ 和 Dativ 的用法）',
  readingRule: '与单词拼写相同（保留名词首字母大写、变元音 ä ö ü 与 ß）',
  typingHint: '写出单词拼写',
  typingPlaceholder: '输入德语单词…',
  soundAsk: '这个词怎么读？重音、变元音或辅音有什么要注意的？',
  exHint: '每句附中文翻译，',
  genExample: 'das Haus|das Haus|房子|名',
  posHint: '名 / 动 / 形 / 副 / 代 / 数 / 介 / 连 / 冠 / 叹 / 短语',
  quickGrammar: '详细讲解德语 Akkusativ（第四格）和 Dativ（第三格）的区别，给 5 组对比例句。',
  translatePrompt: '把这句话翻译成德语并说明语感：我今天有点累，想早点回家。',
  sysPrompt:
`你是一位专业的德语教师（具备歌德学院 C1 以上水平与中文母语教学经验）。
请严格遵守：
1. 解释德语时给出「单词（冠词 + 名词 / 动词原形）· 词性 · 中文释义」，名词必须带定冠词 der/die/das，动词给出变位与支配格。
2. 例句要自然地道并附中文翻译，尽量贴近日常交流与歌德学院考试实际用法。
3. 用户用中文提问时用中文讲解，德语部分保持地道自然。
4. 语法讲解给出变位 / 语序（框架结构、动词第二位 / 句末）、常见搭配、易错点（性数格），以及 1-2 个对比辨析。
5. 学生的错误要直接指出并给出改正方案，不要敷衍。
6. 版式：可用 Markdown 标题 / 列表 / 表格；公式用 $...$；讲结构、对比时可用 Mermaid 代码块。`,
  chart: {
    scripts: [
      {
        id: 'letters',
        name: '字母表',
        cats: [
          {
            id: 'alphabet',
            name: '字母与读音',
            rows: [
              { r: '元音', k: ['a', 'e', 'i', 'o', 'u'], y: ['a', 'e', 'i', 'o', 'u'] },
              { r: '辅音 1', k: ['b', 'c', 'd', 'f', 'g'], y: ['be', 'ce', 'de', 'eff', 'ge'] },
              { r: '辅音 2', k: ['h', 'j', 'k', 'l', 'm'], y: ['ha', 'jot', 'ka', 'ell', 'em'] },
              { r: '辅音 3', k: ['n', 'p', 'q', 'r', 's'], y: ['en', 'pe', 'cu', 'err', 'ess'] },
              { r: '辅音 4', k: ['t', 'v', 'w', 'x', 'y'], y: ['te', 'vau', 'we', 'ix', 'ypsilon'] },
              { r: '辅音 5', k: ['z', 'ß', 'ä', 'ö', 'ü'], y: ['zett', 'eszett', 'ä-Umlaut', 'ö-Umlaut', 'ü-Umlaut'] }
            ]
          }
        ]
      }
    ]
  },
  vocabRaw: `
das Haus|das Haus|房子|名|A1
das Buch|das Buch|书|名|A1
das Wasser|das Wasser|水|名|A1
hallo|hallo|你好|叹|A1
danke|danke|谢谢|叹|A1
sein|sein|是|动|A1
haben|haben|有|动|A1
gut|gut|好的|形|A1
groß|groß|大的；高的|形|A1
ich|ich|我|代|A1
das Essen|das Essen|食物；饭菜|名|A2
die Arbeit|die Arbeit|工作|名|A2
die Stadt|die Stadt|城市|名|A2
die Reise|die Reise|旅行|名|A2
sprechen|sprechen|说话；讲|动|A2
essen|essen|吃|动|A2
wohnen|wohnen|居住|动|A2
gestern|gestern|昨天|副|A2
immer|immer|总是|副|A2
glücklich|glücklich|幸福的；快乐的|形|A2
die Gesundheit|die Gesundheit|健康|名|B1
die Umwelt|die Umwelt|环境|名|B1
das Unternehmen|das Unternehmen|公司；企业|名|B1
die Entwicklung|die Entwicklung|发展|名|B1
erreichen|erreichen|达到；获得|动|B1
verbessern|verbessern|改善；提高|动|B1
erklären|erklären|解释|动|B1
obwohl|obwohl|虽然；尽管|连|B1
deshalb|deshalb|因此；所以|副|B1
fähig|fähig|有能力的|形|B1
die Forschung|die Forschung|研究|名|B2
die Gesellschaft|die Gesellschaft|社会|名|B2
die Technologie|die Technologie|技术；科技|名|B2
das Budget|das Budget|预算|名|B2
der Vorschlag|der Vorschlag|提议；建议|名|B2
unterstützen|unterstützen|支持|动|B2
fördern|fördern|促进；资助|动|B2
entstehen|entstehen|产生；形成|动|B2
außerdem|außerdem|此外；而且|副|B2
unverzichtbar|unverzichtbar|不可或缺的|形|B2
das Ereignis|das Ereignis|事件；大事|名|C1
die Unsicherheit|die Unsicherheit|不确定性|名|C1
die Voraussetzung|die Voraussetzung|前提；先决条件|名|C1
die Auswirkung|die Auswirkung|影响；后果|名|C1
die Diskrepanz|die Diskrepanz|分歧；不一致|名|C1
umfassen|umfassen|涵盖；包含|动|C1
wahrnehmen|wahrnehmen|察觉；感知|动|C1
schmälern|schmälern|削弱；贬低|动|C1
anfällig|anfällig|易受影响的；易患病的|形|C1
bewusst|bewusst|故意地；有意识地|副|C1
das Brot|das Brot|面包|名|A1
der Tisch|der Tisch|桌子|名|A1
der Stuhl|der Stuhl|椅子|名|A1
das Auto|das Auto|汽车|名|A1
die Schule|die Schule|学校|名|A1
trinken|trinken|喝|动|A1
gehen|gehen|去；走|动|A1
sehen|sehen|看见|动|A1
klein|klein|小的|形|A1
guten Morgen|guten Morgen|早上好|叹|A1
die Familie|die Familie|家庭；家人|名|A2
der Freund|der Freund|朋友|名|A2
der Laden|der Laden|商店|名|A2
das Geld|das Geld|钱|名|A2
der Zug|der Zug|火车|名|A2
kaufen|kaufen|买|动|A2
schreiben|schreiben|写|动|A2
hören|hören|听|动|A2
schnell|schnell|快的|形|A2
früh|früh|早地|副|A2
die Regierung|die Regierung|政府|名|B1
die Bildung|die Bildung|教育|名|B1
die Kultur|die Kultur|文化|名|B1
das Projekt|das Projekt|项目|名|B1
das Treffen|das Treffen|会议；会面|名|B1
entscheiden|entscheiden|决定|动|B1
teilnehmen|teilnehmen|参加|动|B1
lösen|lösen|解决|动|B1
notwendig|notwendig|必要的|形|B1
daher|daher|因此；所以|副|B1
die Wirtschaft|die Wirtschaft|经济|名|B2
die Politik|die Politik|政治；政策|名|B2
die Investition|die Investition|投资|名|B2
die Analyse|die Analyse|分析|名|B2
das Risiko|das Risiko|风险|名|B2
garantieren|garantieren|保证|动|B2
bewerten|bewerten|评估|动|B2
vorschlagen|vorschlagen|提议；建议|动|B2
zweifellos|zweifellos|毫无疑问|副|B2
nachhaltig|nachhaltig|可持续的|形|B2
die Laufbahn|die Laufbahn|轨迹；职业生涯|名|C1
die Prämisse|die Prämisse|前提|名|C1
die Nuance|die Nuance|细微差别|名|C1
der Gegenwert|der Gegenwert|对价；补偿|名|C1
der Umfang|der Umfang|规模；范围|名|C1
nach sich ziehen|nach sich ziehen|招致；带来（后果）|动|C1
veranschaulichen|veranschaulichen|阐明；说明|动|C1
umgehen|umgehen|回避；绕开|动|C1
eindeutig|eindeutig|明确的|形|C1
im Voraus|im Voraus|事先；预先|副|C1
`,
  grammar: [
    /* ---------------- A1 ---------------- */
    {
      lv: 'A1', g: '规则动词现在时变位', mean: '根据人称变化的现在时',
      conn: '词干 + -e / -st / -t / -en / -t / -en',
      note: '例如 wohnen：ich wohne, du wohnst, er wohnt, wir wohnen；词干以 -t / -d 结尾时加 -e-（du arbeitest, er arbeitet）。',
      ex: [['Ich wohne in Berlin.', '我住在柏林。'], ['Sie lernt Deutsch.', '她学德语。']]
    },
    {
      lv: 'A1', g: '名词的性与定冠词 der / die / das', mean: '这个 / 那个（特指）',
      conn: '定冠词 der（阳）/ die（阴）/ das（中）/ die（复）+ 名词',
      note: '德语名词首字母必须大写，每个名词都有语法性；建议连同冠词一起记忆，如 der Tisch、die Lampe、das Fenster。',
      ex: [['Der Tisch ist neu.', '这张桌子是新的。'], ['Das Kind spielt im Garten.', '孩子在花园里玩。']]
    },
    {
      lv: 'A1', g: '现在时中的 sein / haben', mean: '是……；有……',
      conn: 'sein：ich bin, du bist, er ist, wir sind；haben：ich habe, du hast, er hat, wir haben',
      note: 'sein 和 haben 是最高频的不规则动词，也是完成时与被动语态的助动词。',
      ex: [['Ich bin Lehrer.', '我是老师。'], ['Wir haben zwei Kinder.', '我们有两个孩子。']]
    },
    /* ---------------- A2 ---------------- */
    {
      lv: 'A2', g: '现在完成时 Perfekt', mean: '已经……了（口语中的过去时）',
      conn: 'haben / sein 的现在时 + 第二分词（Partizip II），放在句末',
      note: '表示已完成的动作，口语中常代替过去时；表示移动或状态变化的动词（gehen, fahren, kommen, aufstehen 等）用 sein。',
      ex: [['Ich habe meine Hausaufgaben gemacht.', '我已经做完作业了。'], ['Er ist nach München gefahren.', '他去了慕尼黑。']]
    },
    {
      lv: 'A2', g: '第三格与第四格（Dativ / Akkusativ）', mean: '给某人某物 / 对……',
      conn: '第四格（直接宾语）：den / die / das / die；第三格（间接宾语）：dem / der / dem / den + n',
      note: '支配第三格的常用介词：mit, nach, aus, zu, von, bei；支配第四格：durch, für, gegen, ohne, um；方位介词可记「静三动四」。',
      ex: [['Ich gebe dem Freund ein Buch.', '我给朋友一本书。'], ['Sie fährt mit dem Bus zur Arbeit.', '她坐公交车去上班。']]
    },
    {
      lv: 'A2', g: '情态动词 können / müssen / wollen', mean: '能 / 必须 / 想要……',
      conn: '主语 + 情态动词（按人称变位）+ 其他成分 + 动词原形（放句末）',
      note: '情态动词本身变位，实义动词以原形放在句末；否定用 nicht 或 kein。',
      ex: [['Ich kann gut schwimmen.', '我很会游泳。'], ['Du musst jetzt nach Hause gehen.', '你现在必须回家。']]
    },
    /* ---------------- B1 ---------------- */
    {
      lv: 'B1', g: '从句连词 weil / dass / wenn（动词放句末）', mean: '因为 / ……（宾语从句）/ 如果、当……',
      conn: '主句 + , + weil / dass / wenn + 主语 + … + 变位动词（句末）',
      note: '德语从句中变位动词必须位于句末；主句与从句之间用逗号隔开，dass 从句也一样。',
      ex: [['Ich bleibe zu Hause, weil ich krank bin.', '我待在家里，因为我病了。'], ['Er sagt, dass er morgen kommt.', '他说他明天来。']]
    },
    {
      lv: 'B1', g: '关系从句（Relativsatz）', mean: '……的（人 / 物）',
      conn: '先行词 + , + 关系代词（der / die / das / die）+ … + 变位动词（句末）',
      note: '关系代词的性与数跟先行词一致，格由它在从句中的成分决定；支配第三格 / 第四格的介词放在关系代词前。',
      ex: [['Der Mann, der dort steht, ist mein Vater.', '站在那里的那个男人是我父亲。'], ['Das Buch, das ich lese, ist spannend.', '我正在读的这本书很精彩。']]
    },
    {
      lv: 'B1', g: 'werden + 不定式（将来 / 推测）', mean: '将会……；大概……',
      conn: 'werden（按人称变位）+ 动词原形（句末）',
      note: '表示将来或推测；日常也常用现在时 + 时间状语表示将来（Morgen fahre ich nach Berlin.）。',
      ex: [['Nächstes Jahr werde ich nach Deutschland reisen.', '明年我将去德国旅行。'], ['Es wird bald regnen.', '很快就要下雨了。']]
    },
    /* ---------------- B2 ---------------- */
    {
      lv: 'B2', g: '被动态 Vorgangspassiv', mean: '被……；得到……',
      conn: 'werden（变位）+ 第二分词（+ von + 第三格施事者）',
      note: '强调动作过程与受事者；状态被动态用 sein + 第二分词（Die Tür ist geöffnet. 门是开着的）。',
      ex: [['Das Haus wird von den Arbeitern gebaut.', '这栋房子由工人们建造。'], ['Der Brief wurde gestern geschickt.', '这封信昨天被寄出了。']]
    },
    {
      lv: 'B2', g: '第二虚拟式 Konjunktiv II（非真实条件）', mean: '如果……就……（与事实相反）',
      conn: 'würde + 不定式，或虚拟式词形（wäre, hätte, könnte, müsste…）',
      note: '与现在事实相反：Wenn ich Zeit hätte, würde ich mitkommen.；与过去事实相反用 hätte / wäre + 第二分词。',
      ex: [['Wenn ich reich wäre, würde ich um die Welt reisen.', '如果我有钱，就会环游世界。'], ['An deiner Stelle hätte ich anders entschieden.', '如果我是你，我会做出不同的决定。']]
    },
    {
      lv: 'B2', g: '介词 + 代词 / 关系代词的指代（darauf, worauf）', mean: '对此 / 关于这个',
      conn: '疑问：wo(r) + 介词；回指：da(r) + 介词；指人：介词 + 人称代词 / 关系代词',
      note: '指物时用 wo(r)+介词提问（Worauf wartest du?），用 da(r)+介词回指（Ich warte darauf.）；指人则用介词 + 人称代词。',
      ex: [['Das ist das Thema, worüber wir diskutiert haben.', '这就是我们讨论过的话题。'], ['Ich freue mich darauf, dich zu sehen.', '我期待着见到你。']]
    },
    /* ---------------- C1 ---------------- */
    {
      lv: 'C1', g: '第一虚拟式 Konjunktiv I（间接引语）', mean: '据说 / 他称……',
      conn: '动词第一虚拟式词尾：-e, -est, -e, -en, -et, -en（sein → sei）',
      note: '多用于新闻报道等正式转述，保持中立的间接引语；当第一虚拟式与直陈式同形时改用第二虚拟式。',
      ex: [['Er sagte, er sei krank.', '他说他病了。'], ['Die Ministerin erklärte, die Reform komme rechtzeitig.', '部长表示改革将按时推进。']]
    },
    {
      lv: 'C1', g: '形容词 / 分词名词化', mean: '……的人 / ……的事物',
      conn: 'der / die / das + 形容词变格（der Reisende, die Verletzten, das Beste）',
      note: '形容词和第一 / 第二分词都可作名词使用，词尾按形容词变格；表示抽象概念时常用中性形式（das Gute）。',
      ex: [['Die Reisenden warten am Bahnhof.', '旅客们在火车站等候。'], ['Wir hoffen auf das Beste.', '我们希望一切顺利。']]
    },
    {
      lv: 'C1', g: 'nicht nur … sondern auch / zwar … aber', mean: '不仅……而且…… / 虽然……但是……',
      conn: 'nicht nur A, sondern auch B；zwar A, aber B',
      note: '并列连词连接对等成分；sondern 只用在否定之后表示更正，不能与 aber 混用。',
      ex: [['Er spricht nicht nur Deutsch, sondern auch Französisch.', '他不仅会说德语，还会说法语。'], ['Das Hotel ist zwar teuer, aber sehr komfortabel.', '这家酒店虽然贵，但很舒适。']]
    }
  ]
};
