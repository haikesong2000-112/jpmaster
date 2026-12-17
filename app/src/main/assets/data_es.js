/* ============================================================
 *  data_es.js · 西班牙语课程数据（Español · CEFR A1 → C1）
 *  词库：50 词（每级 10 词）  语法：15 条（每级 3 条）  字母表：27 字母 + 常见双写
 *  字段约定与日语数据一致：
 *    vocabRaw：单词|读音|中文释义|词性|等级（拉丁语系读音列与单词拼写相同）
 *    grammar ：{lv, g, mean, conn, note, ex:[[西语例句, 中文翻译], ...]}
 *    chart   ：{scripts:[{id, name, cats:[{id, name, rows:[{r, k:[], y:[]}]}]}]}
 * ============================================================ */
window.COURSE_EXTRA = window.COURSE_EXTRA || {};
window.COURSE_EXTRA.es = {
  id: 'es',
  flag: '🇪🇸',
  name: '西班牙语',
  native: 'Español',
  logo: 'Ñ',
  tts: 'es-ES',
  ttsNet: 'es',
  script: 'latin',
  levels: ['A1', 'A2', 'B1', 'B2', 'C1'],
  levelNames: { A1: 'A1 入门', A2: 'A2 基础', B1: 'B1 进阶', B2: 'B2 中高级', C1: 'C1 高级' },
  levelDesc: 'CEFR A1 → C1',
  exam: { name: 'DELE', label: 'DELE 考试倒计时', auto: 'dele', hint: 'DELE 由塞万提斯学院按场次组织（常见 4/5/7/10/11 月）。留空时按常规考季估算下一场预计日期（具体以官方公布为准）；可在设置中填写你报名的准确日期。' },
  chartName: '字母与发音',
  chartTitle: '西班牙语字母表',
  quizTitle: '字母测验',
  tabChart: '字母',
  greet: { late: 'Buenas noches（夜深了）', morning: 'Buenos días', day: 'Hola, buenas tardes', evening: 'Buenas noches' },
  sample: 'Hola, ¿qué tal? Vamos a estudiar español juntos.',
  aiPlaceholder: '问点什么…（例如：帮我区分 ser 和 estar 的用法）',
  readingRule: '与单词拼写相同（拉丁字母，含重音符号与冠词）',
  typingHint: '写出单词拼写',
  typingPlaceholder: '输入西班牙语单词…',
  soundAsk: '这个词怎么读？重音和发音有什么要注意的？',
  exHint: '每句附中文翻译，',
  genExample: 'la casa|la casa|房子|名',
  posHint: '名 / 动 / 形 / 副 / 代 / 数 / 介 / 连 / 冠 / 叹 / 短语',
  quickGrammar: '详细讲解西班牙语中 ser 和 estar 的区别，给 5 组对比例句。',
  translatePrompt: '把这句话翻译成西班牙语并说明语感：我今天有点累，想早点回家。',
  sysPrompt:
`你是一位专业的西班牙语教师（具备 DELE C1 以上水平与中文母语教学经验）。
请严格遵守：
1. 解释西班牙语时给出「单词（读音提示）· 词性 · 中文释义」，名词标明阴阳性（el/la），动词给出常用变位。
2. 例句要自然地道并附中文翻译，尽量贴近日常交流与 DELE 考试实际用法。
3. 用户用中文提问时用中文讲解，西班牙语部分保持地道自然。
4. 语法讲解给出变位 / 结构、常见搭配、易错点，以及 1-2 个对比辨析。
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
            name: '字母与名称',
            rows: [
              { r: '元音', k: ['a', 'e', 'i', 'o', 'u'], y: ['a', 'e', 'i', 'o', 'u'] },
              { r: '辅音 1', k: ['b', 'c', 'd', 'f', 'g'], y: ['be', 'ce', 'de', 'efe', 'ge'] },
              { r: '辅音 2', k: ['h', 'j', 'k', 'l', 'm'], y: ['hache', 'jota', 'ka', 'ele', 'eme'] },
              { r: '辅音 3', k: ['n', 'ñ', 'p', 'q', 'r'], y: ['ene', 'eñe', 'pe', 'cu', 'erre'] },
              { r: '辅音 4', k: ['s', 't', 'v', 'w', 'x'], y: ['ese', 'te', 'uve', 'uve doble', 'equis'] },
              { r: '辅音 5', k: ['y', 'z', 'll', 'ch', 'rr'], y: ['ye', 'zeta', 'elle', 'che', 'erre doble'] }
            ]
          }
        ]
      }
    ]
  },
  vocabRaw: `
la casa|la casa|房子|名|A1
el libro|el libro|书|名|A1
el agua|el agua|水|名|A1
hola|hola|你好|叹|A1
gracias|gracias|谢谢|叹|A1
ser|ser|是（本质、身份）|动|A1
tener|tener|有；拥有|动|A1
bueno|bueno|好的|形|A1
grande|grande|大的|形|A1
yo|yo|我|代|A1
la comida|la comida|食物；饭菜|名|A2
el trabajo|el trabajo|工作|名|A2
la ciudad|la ciudad|城市|名|A2
el viaje|el viaje|旅行|名|A2
hablar|hablar|说话；讲|动|A2
comer|comer|吃|动|A2
vivir|vivir|居住；生活|动|A2
ayer|ayer|昨天|副|A2
siempre|siempre|总是|副|A2
feliz|feliz|幸福的；快乐的|形|A2
la salud|la salud|健康|名|B1
el medio ambiente|el medio ambiente|环境|名|B1
la empresa|la empresa|公司；企业|名|B1
el desarrollo|el desarrollo|发展|名|B1
conseguir|conseguir|获得；做到|动|B1
mejorar|mejorar|改善；提高|动|B1
explicar|explicar|解释|动|B1
aunque|aunque|虽然；尽管|连|B1
sin embargo|sin embargo|然而；不过|副|B1
capaz|capaz|有能力的|形|B1
la investigación|la investigación|研究；调查|名|B2
la sociedad|la sociedad|社会|名|B2
la tecnología|la tecnología|技术；科技|名|B2
el presupuesto|el presupuesto|预算|名|B2
la propuesta|la propuesta|提议；方案|名|B2
apoyar|apoyar|支持；依靠|动|B2
fomentar|fomentar|促进；鼓励|动|B2
surgir|surgir|出现；产生|动|B2
asimismo|asimismo|同样地；此外|副|B2
imprescindible|imprescindible|不可或缺的|形|B2
el acontecimiento|el acontecimiento|事件；大事|名|C1
la incertidumbre|la incertidumbre|不确定性|名|C1
el planteamiento|el planteamiento|阐述；设想|名|C1
la repercusión|la repercusión|影响；反响|名|C1
la discrepancia|la discrepancia|分歧；不一致|名|C1
abarcar|abarcar|涵盖；包含|动|C1
desempeñar|desempeñar|担任；扮演|动|C1
menoscabar|menoscabar|损害；削弱|动|C1
susceptible|susceptible|易受影响的；敏感的|形|C1
a sabiendas|a sabiendas|明知地；故意地|副|C1
el pan|el pan|面包|名|A1
la mesa|la mesa|桌子|名|A1
la silla|la silla|椅子|名|A1
el coche|el coche|汽车|名|A1
la escuela|la escuela|学校|名|A1
beber|beber|喝|动|A1
ir|ir|去|动|A1
ver|ver|看见|动|A1
pequeño|pequeño|小的|形|A1
buenos días|buenos días|早上好|叹|A1
la familia|la familia|家庭；家人|名|A2
el amigo|el amigo|朋友|名|A2
la tienda|la tienda|商店|名|A2
el dinero|el dinero|钱|名|A2
el tren|el tren|火车|名|A2
comprar|comprar|买|动|A2
escribir|escribir|写|动|A2
escuchar|escuchar|听|动|A2
rápido|rápido|快的|形|A2
temprano|temprano|早地|副|A2
el gobierno|el gobierno|政府|名|B1
la educación|la educación|教育|名|B1
la cultura|la cultura|文化|名|B1
el proyecto|el proyecto|项目|名|B1
la reunión|la reunión|会议|名|B1
decidir|decidir|决定|动|B1
participar|participar|参加|动|B1
resolver|resolver|解决|动|B1
además|además|此外|副|B1
necesario|necesario|必要的|形|B1
la economía|la economía|经济|名|B2
la política|la política|政治；政策|名|B2
la inversión|la inversión|投资|名|B2
el análisis|el análisis|分析|名|B2
el riesgo|el riesgo|风险|名|B2
garantizar|garantizar|保证|动|B2
evaluar|evaluar|评估|动|B2
plantear|plantear|提出；阐述|动|B2
sin duda|sin duda|毫无疑问|副|B2
sostenible|sostenible|可持续的|形|B2
la trayectoria|la trayectoria|轨迹；历程|名|C1
la premisa|la premisa|前提|名|C1
el matiz|el matiz|细微差别|名|C1
la contrapartida|la contrapartida|补偿；对应面|名|C1
la envergadura|la envergadura|规模；重要性|名|C1
acarrear|acarrear|带来（后果）|动|C1
dilucidar|dilucidar|阐明；弄清|动|C1
soslayar|soslayar|回避；绕过|动|C1
taxativo|taxativo|绝对的；明确的|形|C1
de antemano|de antemano|事先；预先|副|C1
`,
  grammar: [
    /* ---------------- A1 ---------------- */
    {
      lv: 'A1', g: 'ser + 名词/形容词', mean: '是……（身份、国籍、本质特征）',
      conn: '主语 + ser（soy / eres / es / somos / sois / son）+ 名词 / 形容词',
      note: 'ser 表示身份、国籍、职业与固有特征；主语代词常省略，动词变位已体现人称。',
      ex: [['Yo soy estudiante.', '我是学生。'], ['Madrid es la capital de España.', '马德里是西班牙的首都。']]
    },
    {
      lv: 'A1', g: 'estar + 形容词/地点', mean: '处于……；在……',
      conn: '主语 + estar（estoy / estás / está / estamos / estáis / están）+ 形容词 / 地点',
      note: 'estar 表示暂时状态或位置；与 ser 对比：es alegre（天性开朗）vs está alegre（现在很高兴）。',
      ex: [['Estoy muy cansado hoy.', '我今天很累。'], ['El libro está sobre la mesa.', '书在桌子上。']]
    },
    {
      lv: 'A1', g: '名词的性与冠词', mean: '阳性用 el/un，阴性用 la/una',
      conn: 'el / la / un / una + 名词（形容词需与名词同性同数）',
      note: '以 -o 结尾多为阳性，以 -a 结尾多为阴性，也有例外（el día、la mano）；复数分别为 los/las、unos/unas。',
      ex: [['Tengo un libro nuevo.', '我有一本新书。'], ['La casa es muy bonita.', '这房子很漂亮。']]
    },
    /* ---------------- A2 ---------------- */
    {
      lv: 'A2', g: '现在完成时 haber + 过去分词', mean: '已经……了（与现在有关的过去）',
      conn: 'haber（he / has / ha / hemos / habéis / han）+ 过去分词',
      note: '表示与现在仍有联系的已完成动作；haber 与分词之间不能插入其他词，分词不随主语变化。',
      ex: [['He terminado mi tarea.', '我已经完成作业了。'], ['¿Has estado alguna vez en México?', '你去过墨西哥吗？']]
    },
    {
      lv: 'A2', g: '简单过去时（pretérito indefinido）', mean: '过去发生并已经结束的动作',
      conn: '动词词干 + 过去时词尾（-é / -aste / -ó / -amos / -asteis / -aron 等）',
      note: '常与 ayer、el año pasado、hace dos días 等时间状语连用；强调动作已完成，与未完成过去时区分。',
      ex: [['Ayer fui al cine con mis amigos.', '昨天我和朋友们去了电影院。'], ['Ella nació en Sevilla.', '她出生在塞维利亚。']]
    },
    {
      lv: 'A2', g: 'ir a + 不定式', mean: '打算 / 将要……',
      conn: 'ir（voy / vas / va / vamos / vais / van）+ a + 动词原形',
      note: '口语中最常用的将来表达，表示近期计划或根据现状作出的推测。',
      ex: [['Vamos a viajar el próximo verano.', '我们打算明年夏天去旅行。'], ['Va a llover pronto.', '很快就要下雨了。']]
    },
    /* ---------------- B1 ---------------- */
    {
      lv: 'B1', g: '虚拟式现在时（愿望与建议）', mean: '希望 / 建议 / 要求某人做某事',
      conn: '主句动词（querer / esperar / recomendar 等）+ que + 从句用虚拟式现在时',
      note: '当主句与从句主语不一致时，从句用虚拟式，如 Quiero que vengas.；若主语一致则用不定式 Quiero venir.',
      ex: [['Espero que llegues a tiempo.', '我希望你准时到。'], ['El médico me recomienda que descanse.', '医生建议我休息。']]
    },
    {
      lv: 'B1', g: '条件句 si + 陈述式现在时', mean: '如果……就……（真实条件）',
      conn: 'Si + 现在时，主句用现在时 / 将来时 / 命令式',
      note: '表示可能实现的真实条件；与事实相反的假设需用过去未完成虚拟式（Si tuviera…）。',
      ex: [['Si estudias todos los días, aprobarás el examen.', '如果你每天学习，就会通过考试。'], ['Si tienes tiempo, ven a casa.', '如果你有时间，就来我家吧。']]
    },
    {
      lv: 'B1', g: 'lo que 引导名词性从句', mean: '……的事情 / 东西',
      conn: 'lo que + 从句（在句中作主语或宾语）',
      note: 'lo que 指代一个概念或整件事，中性形式不带性数变化；与 el que / la que（指人或具体事物）区分。',
      ex: [['Lo que más me gusta es leer.', '我最喜欢的事情是阅读。'], ['No entiendo lo que dices.', '我不明白你说的话。']]
    },
    /* ---------------- B2 ---------------- */
    {
      lv: 'B2', g: '定语从句中的虚拟式（先行词不确定）', mean: '寻找 / 需要尚未确定的人或物',
      conn: '主句 + 名词 + que + 虚拟式（先行词不确定或不存在时）',
      note: '如 Busco a alguien que hable inglés.（找一位会说英语的人）；若先行词确定则用陈述式。',
      ex: [['Necesitamos un empleado que sepa inglés.', '我们需要一名会英语的员工。'], ['No hay nadie que pueda resolverlo.', '没有人能解决这个问题。']]
    },
    {
      lv: 'B2', g: '被动语态 ser + 过去分词', mean: '被……',
      conn: 'ser + 过去分词（+ por + 施事者），分词与主语性数一致',
      note: '多用于书面语；口语中更常用 se 被动 / 无人称句式（Se venden casas）。',
      ex: [['La propuesta fue aprobada por el comité.', '该提案被委员会批准了。'], ['Estos libros fueron escritos en el siglo XX.', '这些书是二十世纪写的。']]
    },
    {
      lv: 'B2', g: '过去未完成虚拟式（si 假设句）', mean: '如果……就……（与现在或将来事实相反）',
      conn: 'Si + 过去未完成虚拟式（-ra / -se），主句用简单条件式（-ría）',
      note: '表示与现在或将来事实相反的假设；与过去事实相反时主句用复合条件式（habría + 分词）。',
      ex: [['Si tuviera más tiempo, viajaría por el mundo.', '如果我有更多时间，就会环游世界。'], ['Si fuera tú, aceptaría la oferta.', '如果我是你，我会接受这个提议。']]
    },
    /* ---------------- C1 ---------------- */
    {
      lv: 'C1', g: 'se 无人称句与被动 se', mean: '人们…… / 被……（不点明施事）',
      conn: 'se + 动词第三人称单数（无人称）或第三人称复数 / 单数（与受事名词一致）',
      note: 'se 无人称句用第三人称单数；被动 se 的动词与受事名词数一致（Se vende piso / Se venden pisos），多用于告示与新闻。',
      ex: [['Se dice que la economía mejorará.', '据说经济会好转。'], ['Se buscan voluntarios para el proyecto.', '该项目正在招募志愿者。']]
    },
    {
      lv: 'C1', g: '关系形容词 cuyo', mean: '……的（表示所属关系）',
      conn: 'cuyo / cuya / cuyos / cuyas + 名词（与后面的名词性数一致）',
      note: 'cuyo 相当于关系代词 de quien / del cual，但需与所修饰的名词保持性数一致，且不能与冠词连用。',
      ex: [['El autor cuya novela ganó el premio visitó la universidad.', '那部获奖小说的作者访问了大学。'], ['Las personas cuyos datos faltan deben llamar.', '缺少资料的人请打电话。']]
    },
    {
      lv: 'C1', g: 'a pesar de + 名词/不定式', mean: '尽管……',
      conn: 'a pesar de + 名词 / 不定式 / 代词（接从句时用 a pesar de que + 陈述式）',
      note: '表示让步，后接已知事实；与 aunque 不同，a pesar de 后不能直接接变位动词。',
      ex: [['A pesar de la lluvia, salimos a caminar.', '尽管下雨，我们还是出去散步了。'], ['A pesar de estar enfermo, fue a trabajar.', '尽管生病了，他还是去上班了。']]
    }
  ]
};
