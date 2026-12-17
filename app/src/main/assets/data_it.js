/* ============================================================
 *  data_it.js · 意大利语课程数据（Italiano · CEFR A1 → C1）
 *  词库：50 词（每级 10 词，名词带冠词）  语法：15 条（每级 3 条）  字母表：21 个本土字母 + 5 个外来字母
 *  说明：意大利语撇号统一使用排版撇号 ’（U+2019），避免与 JS 单引号冲突。
 * ============================================================ */
window.COURSE_EXTRA = window.COURSE_EXTRA || {};
window.COURSE_EXTRA.it = {
  id: 'it',
  flag: '🇮🇹',
  name: '意大利语',
  native: 'Italiano',
  logo: 'À',
  tts: 'it-IT',
  ttsNet: 'it',
  script: 'latin',
  levels: ['A1', 'A2', 'B1', 'B2', 'C1'],
  levelNames: { A1: 'A1 入门', A2: 'A2 基础', B1: 'B1 进阶', B2: 'B2 中高级', C1: 'C1 高级' },
  levelDesc: 'CEFR A1 → C1',
  exam: { name: 'CILS / CELI', label: 'CILS / CELI 考试倒计时', auto: 'cils', hint: 'CILS（锡耶纳外国人大学）与 CELI（佩鲁贾外国人大学）按考季组织（常见 4/6/10/12 月）。留空时按常规考季估算下一场预计日期（具体以官方公布为准）；可在设置中填写你的准确日期。' },
  chartName: '字母与发音',
  chartTitle: '意大利语字母表',
  quizTitle: '字母测验',
  tabChart: '字母',
  greet: { late: 'Buonanotte（夜深了）', morning: 'Buongiorno', day: 'Buon pomeriggio', evening: 'Buonasera' },
  sample: 'Ciao! Studiamo l’italiano insieme.',
  aiPlaceholder: '问点什么…（例如：帮我区分 passato prossimo 和 imperfetto）',
  readingRule: '与单词拼写相同（含冠词、重音符号，撇号写作 ’）',
  typingHint: '写出单词拼写',
  typingPlaceholder: '输入意大利语单词…',
  soundAsk: '这个词怎么读？重音、双辅音或发音有什么要注意的？',
  exHint: '每句附中文翻译，',
  genExample: 'la casa|la casa|房子|名',
  posHint: '名 / 动 / 形 / 副 / 代 / 数 / 介 / 连 / 冠 / 叹 / 短语',
  quickGrammar: '详细讲解意大利语 passato prossimo 和 imperfetto 的区别，给 5 组对比例句。',
  translatePrompt: '把这句话翻译成意大利语并说明语感：我今天有点累，想早点回家。',
  sysPrompt:
`你是一位专业的意大利语教师（具备 CELI / CILS C1 以上水平与中文母语教学经验）。
请严格遵守：
1. 解释意大利语时给出「拼写（读音提示）· 词性 · 中文释义」，名词标明阴阳性与冠词（il/la），动词给出常用变位。
2. 例句要自然地道并附中文翻译，尽量贴近日常交流与 CELI / CILS 考试实际用法。
3. 用户用中文提问时用中文讲解，意大利语部分保持地道自然。
4. 语法讲解给出变位 / 结构、常见搭配、易错点（冠词、性数配合、虚拟式），以及 1-2 个对比辨析。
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
              { r: '辅音 1', k: ['b', 'c', 'd', 'f', 'g'], y: ['bi', 'ci', 'di', 'effe', 'gi'] },
              { r: '辅音 2', k: ['h', 'l', 'm', 'n', 'p'], y: ['acca', 'elle', 'emme', 'enne', 'pi'] },
              { r: '辅音 3', k: ['q', 'r', 's', 't', 'v'], y: ['cu', 'erre', 'esse', 'ti', 'vu'] },
              { r: '外来字母', k: ['z', 'j', 'k', 'w', 'x'], y: ['zeta', 'i lunga', 'cappa', 'doppia vu', 'ics'] },
              { r: '外来字母', k: ['y', '', '', '', ''], y: ['ipsilon', '', '', '', ''] }
            ]
          }
        ]
      }
    ]
  },
  vocabRaw: `
la casa|la casa|房子|名|A1
il libro|il libro|书|名|A1
l’acqua|l’acqua|水|名|A1
ciao|ciao|你好；再见|叹|A1
grazie|grazie|谢谢|叹|A1
essere|essere|是|动|A1
avere|avere|有|动|A1
buono|buono|好的|形|A1
grande|grande|大的|形|A1
io|io|我|代|A1
il cibo|il cibo|食物|名|A2
il lavoro|il lavoro|工作|名|A2
la città|la città|城市|名|A2
il viaggio|il viaggio|旅行|名|A2
parlare|parlare|说话；讲|动|A2
mangiare|mangiare|吃|动|A2
abitare|abitare|居住|动|A2
ieri|ieri|昨天|副|A2
sempre|sempre|总是|副|A2
felice|felice|幸福的；快乐的|形|A2
la salute|la salute|健康|名|B1
l’ambiente|l’ambiente|环境|名|B1
l’azienda|l’azienda|公司；企业|名|B1
lo sviluppo|lo sviluppo|发展|名|B1
ottenere|ottenere|获得；得到|动|B1
migliorare|migliorare|改善；提高|动|B1
spiegare|spiegare|解释|动|B1
sebbene|sebbene|虽然；尽管|连|B1
tuttavia|tuttavia|然而；不过|连|B1
capace|capace|有能力的|形|B1
la ricerca|la ricerca|研究；寻找|名|B2
la società|la società|社会；公司|名|B2
la tecnologia|la tecnologia|技术；科技|名|B2
il bilancio|il bilancio|预算；资产负债表|名|B2
la proposta|la proposta|提议；方案|名|B2
sostenere|sostenere|支持；支撑|动|B2
favorire|favorire|促进；有利于|动|B2
sorgere|sorgere|出现；产生|动|B2
inoltre|inoltre|此外；而且|副|B2
indispensabile|indispensabile|不可或缺的|形|B2
l’avvenimento|l’avvenimento|事件；大事|名|C1
l’incertezza|l’incertezza|不确定性|名|C1
il presupposto|il presupposto|前提；先决条件|名|C1
la ripercussione|la ripercussione|影响；反响|名|C1
la divergenza|la divergenza|分歧；差异|名|C1
comprendere|comprendere|涵盖；理解|动|C1
rivestire|rivestire|担任；具有（角色）|动|C1
minare|minare|削弱；破坏|动|C1
suscettibile|suscettibile|易受影响的；敏感的|形|C1
consapevolmente|consapevolmente|有意识地；明知地|副|C1
il pane|il pane|面包|名|A1
il tavolo|il tavolo|桌子|名|A1
la sedia|la sedia|椅子|名|A1
la macchina|la macchina|汽车|名|A1
la scuola|la scuola|学校|名|A1
bere|bere|喝|动|A1
andare|andare|去|动|A1
vedere|vedere|看见|动|A1
piccolo|piccolo|小的|形|A1
buongiorno|buongiorno|早上好|叹|A1
la famiglia|la famiglia|家庭；家人|名|A2
l’amico|l’amico|朋友|名|A2
il negozio|il negozio|商店|名|A2
i soldi|i soldi|钱|名|A2
il treno|il treno|火车|名|A2
comprare|comprare|买|动|A2
scrivere|scrivere|写|动|A2
ascoltare|ascoltare|听|动|A2
veloce|veloce|快的|形|A2
presto|presto|早地；很快|副|A2
il governo|il governo|政府|名|B1
l’istruzione|l’istruzione|教育|名|B1
la cultura|la cultura|文化|名|B1
il progetto|il progetto|项目|名|B1
la riunione|la riunione|会议|名|B1
decidere|decidere|决定|动|B1
partecipare|partecipare|参加|动|B1
risolvere|risolvere|解决|动|B1
necessario|necessario|必要的|形|B1
perciò|perciò|因此；所以|副|B1
l’economia|l’economia|经济|名|B2
la politica|la politica|政治；政策|名|B2
l’investimento|l’investimento|投资|名|B2
l’analisi|l’analisi|分析|名|B2
il rischio|il rischio|风险|名|B2
garantire|garantire|保证|动|B2
valutare|valutare|评估|动|B2
proporre|proporre|提议；提出|动|B2
senza dubbio|senza dubbio|毫无疑问|副|B2
sostenibile|sostenibile|可持续的|形|B2
la traiettoria|la traiettoria|轨迹；历程|名|C1
la premessa|la premessa|前提|名|C1
la sfumatura|la sfumatura|细微差别|名|C1
la contropartita|la contropartita|补偿；对应面|名|C1
la portata|la portata|规模；范围|名|C1
comportare|comportare|导致；带来|动|C1
chiarire|chiarire|阐明；弄清|动|C1
eludere|eludere|回避；规避|动|C1
categorico|categorico|明确的；断然的|形|C1
in anticipo|in anticipo|事先；预先|副|C1
`,
  grammar: [
    /* ---------------- A1 ---------------- */
    {
      lv: 'A1', g: '主语代词 + essere（现在时）', mean: '是……（身份 / 特征）',
      conn: 'io sono, tu sei, lui/lei è, noi siamo, voi siete, loro sono',
      note: '意大利语主语代词常省略，因为动词变位已体现人称；è 带重音符号，表示「是」。',
      ex: [['Io sono studente.', '我是学生。'], ['Lei è molto simpatica.', '她很友善。']]
    },
    {
      lv: 'A1', g: '名词的性与冠词 il / la / l’', mean: '这个 / 那个（定冠词）',
      conn: '阳性：il / lo（s+辅音、z、gn 前）/ l’（元音前）；阴性：la / l’（元音前）；复数：i / gli / le',
      note: '以 -o 结尾通常为阳性，以 -a 结尾通常为阴性，以 -e 结尾可阳可阴需记忆；冠词与名词性数一致。',
      ex: [['Il libro è sul tavolo.', '书在桌子上。'], ['L’amica di Marco è italiana.', '马可的女性朋友是意大利人。']]
    },
    {
      lv: 'A1', g: '否定句 non … mai / niente', mean: '不……；从不……；什么也不……',
      conn: '主语 + non + 变位动词（+ mai / niente / nessuno）',
      note: '否定词 non 必须放在变位动词前；mai（从不）、niente（没什么）放在动词后；意大利语中双重否定是正确用法。',
      ex: [['Non parlo giapponese.', '我不会说日语。'], ['Non mangio mai la carne.', '我从不吃肉。']]
    },
    /* ---------------- A2 ---------------- */
    {
      lv: 'A2', g: '近过去时 passato prossimo', mean: '已经……了；过去做了……',
      conn: 'avere / essere 的现在时 + 过去分词',
      note: '与 essere 连用的动词（andare, venire, arrivare, partire 及代词式动词）过去分词要与主语性数一致；avere 不变化。',
      ex: [['Ho visitato il museo ieri.', '我昨天参观了博物馆。'], ['Siamo andati al mare.', '我们去了海边。']]
    },
    {
      lv: 'A2', g: '最近将来 stare per / 简单将来时', mean: '马上要…… / 将会……',
      conn: 'stare per + 不定式；简单将来时：动词词干 + -ò / -ai / -à / -emo / -ete / -anno',
      note: 'stare per 表示即将发生；简单将来时多用于书面或较远的将来，日常口语常用现在时 + 时间词。',
      ex: [['Sto per uscire.', '我正要出门。'], ['Domani andrò a Roma.', '明天我将去罗马。']]
    },
    {
      lv: 'A2', g: '直接宾语代词 lo / la / li / le', mean: '它 / 他 / 她 / 他们（作宾语）',
      conn: 'lo / la / li / le + 变位动词；不定式前写作 -lo / -la 等',
      note: '过去分词与 lo / la / li / le 连用时需与代词性数一致（Ho comprato il libro → L’ho comprato.）。',
      ex: [['Conosci quella ragazza? Sì, la conosco.', '你认识那个女孩吗？是的，我认识她。'], ['Hai letto i libri? Li ho letti.', '你读那些书了吗？我读过了。']]
    },
    /* ---------------- B1 ---------------- */
    {
      lv: 'B1', g: '未完成过去时 imperfetto', mean: '过去正在……；过去常常……',
      conn: '词干 + -avo/-avi/-ava/-avamo/-avate/-avano（-ere：-evo…；-ire：-ivo…）',
      note: '表示过去持续的状态、背景或习惯；与近过去时对比：imperfetto 写情景，passato prossimo 写完成的动作。',
      ex: [['Quando ero piccolo, giocavo a calcio.', '我小时候常踢足球。'], ['Mentre studiavo, è arrivato Marco.', '我正在学习时，马可来了。']]
    },
    {
      lv: 'B1', g: '关系代词 che / cui / il quale', mean: '……的（人 / 物）',
      conn: '先行词 + che（主语 / 直接宾语）+ 从句；介词 + cui / il quale',
      note: 'che 可作主语或直接宾语，不随先行词变化；介词后只能用 cui 或 il quale / la quale / i quali / le quali。',
      ex: [['Il libro che leggo è interessante.', '我正在读的书很有趣。'], ['La persona a cui ho scritto è mia cugina.', '我写信给的那个人是我表姐。']]
    },
    {
      lv: 'B1', g: 'se 条件句（真实条件）', mean: '如果……就……',
      conn: 'Se + 直陈式现在时，主句用现在时 / 将来时 / 命令式',
      note: '表示真实可能的条件；与事实相反时用虚拟式：Se avessi tempo, viaggerei.（未完成虚拟式 + 条件式现在时）。',
      ex: [['Se hai tempo, vieni con noi.', '如果你有时间，就和我们一起来吧。'], ['Se piove, restiamo a casa.', '如果下雨，我们就待在家里。']]
    },
    /* ---------------- B2 ---------------- */
    {
      lv: 'B2', g: '虚拟式 congiuntivo（愿望 / 必要 / 情感）', mean: '希望 / 必须 / 重要的是……',
      conn: '主句 + che + 从句主语 + 虚拟式现在时（io parli, tu parli, lui parli, noi parliamo…）',
      note: '用于 volere / desiderare / è necessario / benché / affinché 等结构；主从句主语不同时，从句用虚拟式。',
      ex: [['Bisogna che tu finisca subito.', '你必须马上完成。'], ['Penso che sia una buona idea.', '我觉得这是个好主意。']]
    },
    {
      lv: 'B2', g: '被动语态 essere + 过去分词', mean: '被……',
      conn: 'essere + 过去分词（+ da + 施事者），分词与主语性数一致',
      note: '也可用 venire + 过去分词表示动作被动，或用 si 被动形式（Si parla italiano.）；施事者用 da 引出。',
      ex: [['La decisione è stata presa dal consiglio.', '该决定由董事会作出。'], ['Il libro fu scritto nel 1950.', '这本书写于1950年。']]
    },
    {
      lv: 'B2', g: '条件式现在时 / 过去时', mean: '会…… / 本来会……',
      conn: '条件式现在时：-erei / -eresti / -erebbe / -eremmo / -ereste / -erebbero；过去时：条件式 + 过去分词',
      note: '用于与事实相反的条件句主句，也表示礼貌请求或推测；过去条件式表示与过去事实相反或未实现的过去动作。',
      ex: [['Vorrei un caffè, per favore.', '我想要一杯咖啡，谢谢。'], ['Se avessi studiato, avrei superato l’esame.', '如果我当时学习了，就会通过考试。']]
    },
    /* ---------------- C1 ---------------- */
    {
      lv: 'C1', g: '副动词 gerundio（同时 / 原因 / 方式）', mean: '一边……；由于……',
      conn: '-ando（-are 动词）/ -endo（-ere、-ire 动词）',
      note: '副动词与主句主语一致时表同时、方式或原因；进行时用 stare + gerundio（sto leggendo）。',
      ex: [['Ha risposto sorridendo.', '他微笑着回答。'], ['Essendo stanco, è andato a dormire.', '由于累了，他去睡觉了。']]
    },
    {
      lv: 'C1', g: 'si 无人称句与被动 si', mean: '人们……；被……',
      conn: 'si + 动词第三人称单数（无人称）；si + 动词第三人称（与主语一致）',
      note: '无人称 si 用于泛指；被动 si 的动词与受事名词数一致（Si vende casa / Si vendono case），多用于告示。',
      ex: [['In Italia si mangia molto bene.', '在意大利吃得很好。'], ['Si cercano volontari per il progetto.', '该项目正在招募志愿者。']]
    },
    {
      lv: 'C1', g: '非真实条件（与过去事实相反）', mean: '如果当时……就……了',
      conn: 'Se + 过去虚拟式（avessi fatto…），主句用条件式过去时（avrei fatto…）',
      note: '表示与过去事实相反的假设或遗憾；过去虚拟式由 avere / essere 的虚拟式现在时 + 过去分词构成。',
      ex: [['Se avessi saputo la verità, avrei agito diversamente.', '如果我当时知道真相，就会采取不同的行动。'], ['Se fossi partito prima, non avrei perso il treno.', '如果我早点出发，就不会错过火车了。']]
    }
  ]
};
