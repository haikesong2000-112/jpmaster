/* ============================================================
 *  data_fr.js · 法语课程数据（Français · CEFR A1 → C1）
 *  词库：50 词（每级 10 词）  语法：15 条（每级 3 条）  字母表：26 个字母及法语读音
 *  说明：法语撇号统一使用排版撇号 ’（U+2019），避免与 JS 单引号冲突。
 * ============================================================ */
window.COURSE_EXTRA = window.COURSE_EXTRA || {};
window.COURSE_EXTRA.fr = {
  id: 'fr',
  flag: '🇫🇷',
  name: '法语',
  native: 'Français',
  logo: 'É',
  tts: 'fr-FR',
  ttsNet: 'fr',
  script: 'latin',
  levels: ['A1', 'A2', 'B1', 'B2', 'C1'],
  levelNames: { A1: 'A1 入门', A2: 'A2 基础', B1: 'B1 进阶', B2: 'B2 中高级', C1: 'C1 高级' },
  levelDesc: 'CEFR A1 → C1',
  exam: { name: 'DELF / DALF', label: 'DELF / DALF 考试倒计时', auto: 'delf', hint: 'DELF / DALF 由法国国际教育署在各地考点按场次组织（常见 3/6/11 月）。留空时按常规考季估算下一场预计日期（具体以官方公布为准）；可在设置中填写你的准确日期。' },
  chartName: '字母与发音',
  chartTitle: '法语字母表',
  quizTitle: '字母测验',
  tabChart: '字母',
  greet: { late: 'Bonsoir（夜深了）', morning: 'Bonjour', day: 'Bonjour, bon après-midi', evening: 'Bonsoir' },
  sample: 'Bonjour ! Allons-y, étudions le français ensemble.',
  aiPlaceholder: '问点什么…（例如：帮我区分 passé composé 和 imparfait）',
  readingRule: '与单词拼写相同（含冠词、重音符号，撇号写作 ’）',
  typingHint: '写出单词拼写',
  typingPlaceholder: '输入法语单词…',
  soundAsk: '这个词怎么读？重音、联诵和鼻化元音有什么要注意的？',
  exHint: '每句附中文翻译，',
  genExample: 'la maison|la maison|房子|名',
  posHint: '名 / 动 / 形 / 副 / 代 / 数 / 介 / 连 / 冠 / 叹 / 短语',
  quickGrammar: '详细讲解法语 passé composé 和 imparfait 的区别，给 5 组对比例句。',
  translatePrompt: '把这句话翻译成法语并说明语感：我今天有点累，想早点回家。',
  sysPrompt:
`你是一位专业的法语教师（具备 DELF C1 以上水平与中文母语教学经验）。
请严格遵守：
1. 解释法语时给出「拼写（音标或读音提示）· 词性 · 中文释义」，名词标明阴阳性（le/la），动词给出常用变位。
2. 例句要自然地道并附中文翻译，尽量贴近日常交流与 DELF 考试实际用法。
3. 用户用中文提问时用中文讲解，法语部分保持地道自然。
4. 语法讲解给出变位 / 结构、常见搭配、易错点（阴阳性、配合、联诵），以及 1-2 个对比辨析。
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
              { r: '元音', k: ['a', 'e', 'i', 'o', 'u', 'y'], y: ['a', 'e', 'i', 'o', 'u', 'i grec'] },
              { r: '辅音 1', k: ['b', 'c', 'd', 'f', 'g'], y: ['bé', 'cé', 'dé', 'effe', 'gé'] },
              { r: '辅音 2', k: ['h', 'j', 'k', 'l', 'm'], y: ['ache', 'ji', 'ka', 'elle', 'emme'] },
              { r: '辅音 3', k: ['n', 'p', 'q', 'r', 's'], y: ['enne', 'pé', 'cu', 'erre', 'esse'] },
              { r: '辅音 4', k: ['t', 'v', 'w', 'x', 'z'], y: ['té', 'vé', 'double vé', 'ixe', 'zède'] }
            ]
          }
        ]
      }
    ]
  },
  vocabRaw: `
la maison|la maison|房子|名|A1
le livre|le livre|书|名|A1
l’eau|l’eau|水|名|A1
bonjour|bonjour|你好；早上好|叹|A1
merci|merci|谢谢|叹|A1
être|être|是|动|A1
avoir|avoir|有|动|A1
bon|bon|好的|形|A1
grand|grand|大的；高的|形|A1
je|je|我|代|A1
la nourriture|la nourriture|食物|名|A2
le travail|le travail|工作|名|A2
la ville|la ville|城市|名|A2
le voyage|le voyage|旅行|名|A2
parler|parler|说话；讲|动|A2
manger|manger|吃|动|A2
habiter|habiter|居住|动|A2
hier|hier|昨天|副|A2
toujours|toujours|总是；一直|副|A2
heureux|heureux|幸福的；快乐的|形|A2
la santé|la santé|健康|名|B1
l’environnement|l’environnement|环境|名|B1
l’entreprise|l’entreprise|公司；企业|名|B1
le développement|le développement|发展|名|B1
obtenir|obtenir|获得；得到|动|B1
améliorer|améliorer|改善；提高|动|B1
expliquer|expliquer|解释|动|B1
pourtant|pourtant|然而；可是|连|B1
cependant|cependant|然而；不过|副|B1
capable|capable|有能力的|形|B1
la recherche|la recherche|研究；寻找|名|B2
la société|la société|社会；公司|名|B2
la technologie|la technologie|技术；科技|名|B2
le budget|le budget|预算|名|B2
la proposition|la proposition|提议；建议|名|B2
soutenir|soutenir|支持；支撑|动|B2
favoriser|favoriser|促进；有利于|动|B2
surgir|surgir|出现；产生|动|B2
ainsi|ainsi|因此；这样|副|B2
indispensable|indispensable|不可或缺的|形|B2
l’événement|l’événement|事件；大事|名|C1
l’incertitude|l’incertitude|不确定性|名|C1
l’enjeu|l’enjeu|关键问题；赌注|名|C1
la répercussion|la répercussion|影响；反响|名|C1
la divergence|la divergence|分歧；差异|名|C1
englober|englober|涵盖；包含|动|C1
assumer|assumer|承担；假定|动|C1
saper|saper|削弱；破坏|动|C1
susceptible|susceptible|易受影响的；敏感的|形|C1
sciemment|sciemment|明知地；故意地|副|C1
le pain|le pain|面包|名|A1
la table|la table|桌子|名|A1
la chaise|la chaise|椅子|名|A1
la voiture|la voiture|汽车|名|A1
l’école|l’école|学校|名|A1
boire|boire|喝|动|A1
aller|aller|去|动|A1
voir|voir|看见|动|A1
petit|petit|小的|形|A1
bonsoir|bonsoir|晚上好|叹|A1
la famille|la famille|家庭；家人|名|A2
l’ami|l’ami|朋友|名|A2
le magasin|le magasin|商店|名|A2
l’argent|l’argent|钱|名|A2
le train|le train|火车|名|A2
acheter|acheter|买|动|A2
écrire|écrire|写|动|A2
écouter|écouter|听|动|A2
rapide|rapide|快的|形|A2
tôt|tôt|早地|副|A2
le gouvernement|le gouvernement|政府|名|B1
l’éducation|l’éducation|教育|名|B1
la culture|la culture|文化|名|B1
le projet|le projet|项目|名|B1
la réunion|la réunion|会议|名|B1
décider|décider|决定|动|B1
participer|participer|参加|动|B1
résoudre|résoudre|解决|动|B1
de plus|de plus|此外；而且|副|B1
nécessaire|nécessaire|必要的|形|B1
l’économie|l’économie|经济|名|B2
la politique|la politique|政治；政策|名|B2
l’investissement|l’investissement|投资|名|B2
l’analyse|l’analyse|分析|名|B2
le risque|le risque|风险|名|B2
garantir|garantir|保证|动|B2
évaluer|évaluer|评估|动|B2
proposer|proposer|提议；提出|动|B2
sans doute|sans doute|毫无疑问；大概|副|B2
durable|durable|可持续的|形|B2
la trajectoire|la trajectoire|轨迹；历程|名|C1
la prémisse|la prémisse|前提|名|C1
la nuance|la nuance|细微差别|名|C1
la contrepartie|la contrepartie|补偿；对应面|名|C1
l’ampleur|l’ampleur|规模；广度|名|C1
entraîner|entraîner|导致；带来|动|C1
élucider|élucider|阐明；弄清|动|C1
contourner|contourner|绕过；回避|动|C1
catégorique|catégorique|明确的；断然的|形|C1
d’avance|d’avance|事先；预先|副|C1
`,
  grammar: [
    /* ---------------- A1 ---------------- */
    {
      lv: 'A1', g: '主语代词 + être（现在时）', mean: '是……（身份 / 状态）',
      conn: 'je suis / tu es / il·elle est / nous sommes / vous êtes / ils·elles sont',
      note: '法语动词随人称变化；主语代词通常不可省略，与变位动词一起构成完整句子。',
      ex: [['Je suis étudiant.', '我是学生。'], ['Elle est très gentille.', '她很友善。']]
    },
    {
      lv: 'A1', g: '不定冠词 un / une / des', mean: '一个 / 一些（不特指）',
      conn: '阳性单数 un + 名词；阴性单数 une + 名词；复数 des + 名词',
      note: '名词有阴阳性，冠词需与名词性数一致；定冠词 le / la / les 用于特指或整体概念。',
      ex: [['J’ai un chat et une tortue.', '我有一只猫和一只乌龟。'], ['Ce sont des livres intéressants.', '这是一些有趣的书。']]
    },
    {
      lv: 'A1', g: '否定 ne … pas', mean: '不……；没有……',
      conn: '主语 + ne + 变位动词 + pas',
      note: 'ne 与 pas 夹住变位动词；口语中 ne 常省略，只说 J’ai pas…；不定式否定为 ne pas + 不定式。',
      ex: [['Je ne parle pas japonais.', '我不会说日语。'], ['Il n’est pas venu hier.', '他昨天没来。']]
    },
    /* ---------------- A2 ---------------- */
    {
      lv: 'A2', g: '复合过去时 passé composé', mean: '已经……；过去做了……',
      conn: 'avoir / être 的现在时 + 过去分词',
      note: '表示已完成的过去动作；以 être 作助动词的动词（aller, venir, arriver 等）以及代词式动词，过去分词要与主语性数一致。',
      ex: [['J’ai visité le musée hier.', '我昨天参观了博物馆。'], ['Elle est partie à Paris.', '她去了巴黎。']]
    },
    {
      lv: 'A2', g: '最近将来时 aller + 不定式', mean: '将要 / 打算……',
      conn: 'aller（vais / vas / va / allons / allez / vont）+ 动词原形',
      note: '表示即将发生或已决定的将来动作；比简单将来时更口语化、时间更近。',
      ex: [['Je vais appeler mon ami ce soir.', '我今晚要给朋友打电话。'], ['Il va pleuvoir.', '要下雨了。']]
    },
    {
      lv: 'A2', g: '部分冠词 du / de la / des', mean: '一些（不可数或泛指）',
      conn: 'du（阳性）/ de la（阴性）/ de l’（元音或哑音 h 前）/ des（复数）+ 名词',
      note: '用于表示不可数或不确定数量的食物、饮料等；否定句中 du / de la / des 通常变为 de。',
      ex: [['Je bois du café le matin.', '我早上喝咖啡。'], ['Elle achète des fruits au marché.', '她在市场买了一些水果。']]
    },
    /* ---------------- B1 ---------------- */
    {
      lv: 'B1', g: '未完成过去时 imparfait', mean: '过去正在……；过去常常……',
      conn: '直陈式现在时 nous 变位去掉 -ons + 词尾（-ais / -ais / -ait / -ions / -iez / -aient）',
      note: '表示过去的背景、持续状态或习惯动作；与复合过去时搭配：imparfait 写背景，passé composé 写发生的动作。',
      ex: [['Quand j’étais petit, je jouais au football.', '我小时候常踢足球。'], ['Il pleuvait quand je suis sorti.', '我出门时正下着雨。']]
    },
    {
      lv: 'B1', g: '关系从句 qui / que / où', mean: '……的人 / 物 / 地点',
      conn: '先行词 + qui（作主语）/ que（作直接宾语）/ où（作地点或时间状语）',
      note: 'qui 后接变位动词；que 后接主语；où 相当于 in which / when；dont 表示所属或动词搭配 de。',
      ex: [['La femme qui parle est ma professeure.', '正在说话的那位女士是我的老师。'], ['Le livre que je lis est passionnant.', '我正在读的这本书很精彩。']]
    },
    {
      lv: 'B1', g: 'si + 现在时（真实条件）', mean: '如果……就……',
      conn: 'Si + 直陈式现在时，主句用现在时 / 简单将来时 / 命令式',
      note: '表示真实可能的条件；主句用将来时则 si 从句不能用将来时；与事实相反时见 B2 条件式。',
      ex: [['Si tu veux, on peut y aller ensemble.', '如果你愿意，我们可以一起去。'], ['S’il pleut demain, nous resterons à la maison.', '如果明天下雨，我们就待在家里。']]
    },
    /* ---------------- B2 ---------------- */
    {
      lv: 'B2', g: '虚拟式 subjonctif（愿望 / 必要 / 情感）', mean: '希望 / 必须 / 重要的是……',
      conn: '主句 + que + 从句主语 + 虚拟式（que je sois, que tu aies, qu’il fasse…）',
      note: '用于 il faut que、vouloir que、bien que、pour que 等结构；主从句主语不同时，从句用虚拟式。',
      ex: [['Il faut que tu finisses ce travail aujourd’hui.', '你今天必须完成这项工作。'], ['Bien qu’il soit fatigué, il continue à travailler.', '尽管很累，他仍继续工作。']]
    },
    {
      lv: 'B2', g: '被动语态 être + 过去分词', mean: '被……',
      conn: '主语 + être + 过去分词（+ par + 施事者），分词与主语性数一致',
      note: '施事者用 par 引出；客观陈述中常用代词式动词表被动（Ce livre se vend bien.）。',
      ex: [['La décision a été prise par le conseil.', '该决定由董事会作出。'], ['Ces maisons sont construites en bois.', '这些房子是木制的。']]
    },
    {
      lv: 'B2', g: '条件式现在时（si 假设句）', mean: '如果……就……（与现在事实相反）',
      conn: 'Si + 未完成过去时，主句用条件式现在时（-rais / -rais / -rait / -rions / -riez / -raient）',
      note: '表示与现在事实相反的假设；与过去事实相反时：Si + 愈过去时，主句用条件式过去时。',
      ex: [['Si j’avais plus de temps, je voyagerais davantage.', '如果我有更多时间，我会多去旅行。'], ['Si nous habitions près de la mer, nous nagerions chaque jour.', '如果我们住在海边，就会每天游泳。']]
    },
    /* ---------------- C1 ---------------- */
    {
      lv: 'C1', g: '副动词 en + 现在分词', mean: '一边……一边……；通过……',
      conn: 'en + 现在分词（-ant）',
      note: '副动词表示与主句同时发生的动作、方式或条件，主语通常与主句一致；不能单独作谓语。',
      ex: [['Il apprend le français en écoutant des podcasts.', '他通过听播客学法语。'], ['En travaillant sérieusement, tu réussiras.', '只要认真学习，你就会成功。']]
    },
    {
      lv: 'C1', g: 'si bien que / de sorte que', mean: '以至于……；结果是……',
      conn: '主句 + si bien que + 直陈式（结果）；de sorte que + 虚拟式（目的）',
      note: '表示结果时用直陈式；de sorte que 后接虚拟式时表示目的。',
      ex: [['Il a plu toute la nuit, si bien que les routes sont inondées.', '雨下了一整夜，结果道路被淹了。'], ['Parlez plus fort, de sorte que tout le monde puisse entendre.', '请大声一点，好让所有人都能听见。']]
    },
    {
      lv: 'C1', g: 'ne … que / ne … aucun', mean: '只是……；没有任何……',
      conn: 'ne + 动词 + que + 被限定成分；ne + 动词 + aucun(e) + 名词',
      note: 'ne…que 表示限定（= seulement），que 放在被限定成分前；aucun(e) 与名词性数一致，表示完全否定。',
      ex: [['Il ne reste que deux billets.', '只剩下两张票了。'], ['Je n’ai aucune idée de ce qui s’est passé.', '我完全不知道发生了什么。']]
    }
  ]
};
