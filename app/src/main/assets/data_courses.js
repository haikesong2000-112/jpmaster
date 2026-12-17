/* ============================================================
 *  data_courses.js · 课程注册表（语言骚舒者 v2.0）
 *  汇总 7 门语言：日语（复用 data_kana / data_vocab / data_grammar）
 *  以及西班牙语、韩语、法语、德语、俄语、意大利语（data_es / ko / fr / de / ru / it）。
 *  加载顺序：data_kana.js → data_vocab.js → data_grammar.js → data_es.js … data_it.js → data_courses.js → app.js
 * ============================================================ */
(function(){
  var KANA = window.KANA || { hira: [], kata: [], dakuHira: [], dakuKata: [], youonHira: [], youonKata: [] };

  var JA_SYS =
  '你是一位专业的日语教师（具备 JLPT N1 以上水平与中文母语教学经验）。\n' +
  '请严格遵守：\n' +
  '1. 解释日语时给出「漢字（かな）·声调/词性·中文释义」，动词标注自他动词与ます形。\n' +
  '2. 例句要给假名注音并附中文翻译，尽量贴近 JLPT 实际考法。\n' +
  '3. 用户用中文提问时用中文讲解，日语部分保持地道自然。\n' +
  '4. 语法讲解给出接续形式、常见搭配、易错点，以及 1-2 个对比辨析。\n' +
  '5. 学生的错误要直接指出并给出改正方案，不要敷衍。\n' +
  '6. 版式：可用 Markdown 标题 / 列表 / 表格；公式用 $...$ 或单独一行的 $$...$$；\n' +
  '   讲结构、流程、对比、时间线时用 Mermaid 代码块（```mermaid + flowchart TD / sequenceDiagram / pie）；\n' +
  '   数据对比可用 ```chart 代码块（JSON：{"type":"bar|line|pie","title":"","labels":[],"values":[]}）。';

  var ja = {
    id: 'ja',
    flag: '🇯🇵',
    name: '日语',
    native: '日本語',
    logo: 'あ',
    tts: 'ja-JP',
    ttsNet: 'ja',
    script: 'kana',
    levels: ['N5', 'N4', 'N3', 'N2', 'N1'],
    levelNames: { N5: 'N5 入门', N4: 'N4 基础', N3: 'N3 中级', N2: 'N2 上级', N1: 'N1 最高级' },
    levelDesc: 'JLPT N5 → N1',
    chartName: '五十音',
    chartTitle: '五十音图',
    quizTitle: '五十音测验',
    tabChart: '五十音',
    greet: { late: 'こんばんは（深夜了）', morning: 'おはよう ございます', day: 'こんにちは', evening: 'こんばんは' },
    sample: 'こんにちは。日本語を一緒に勉強しましょう。',
    aiPlaceholder: '问点什么…（例如：帮我区分は和が的用法）',
    readingRule: '完整平假名读音（片假名词也写平假名读音）',
    typingHint: '写出读音',
    typingPlaceholder: 'ここに入力',
    typingUnit: '假名',
    soundAsk: '这个词的声调怎么读？有什么规律？',
    exHint: '每句用「汉字(かな)」标注读音，句末用括号写中文翻译，',
    genExample: '規制|きせい|限制；管制|名',
    posHint: '名 / 动1 / 动2 / 动3 / 形1 / 形2 / 副 / 连体 / 接续 / 惯用 / 感',
    wordCols: '表記|かな|中文释义|词性',
    quickGrammar: '详细讲解日语助词「は」和「が」的区别，给 5 组例句。',
    translatePrompt: '把这句话翻译成日语并说明语感：我今天有点累，想早点回家。',
    exam: { name: 'JLPT', label: 'JLPT 考试倒计时', auto: 'jlpt', hint: '官方考试：每年 7 月与 12 月的第一个周日（报名一般提前 3 个月，留意教育部考试中心通知）。' },
    sysPrompt: JA_SYS,
    chart: {
      scripts: [
        {
          id: 'hira', name: '平假名',
          cats: [
            { id: 'base', name: '清音', rows: KANA.hira },
            { id: 'daku', name: '浊音/半浊音', rows: KANA.dakuHira },
            { id: 'youon', name: '拗音', rows: KANA.youonHira }
          ]
        },
        {
          id: 'kata', name: '片假名',
          cats: [
            { id: 'base', name: '清音', rows: KANA.kata },
            { id: 'daku', name: '浊音/半浊音', rows: KANA.dakuKata },
            { id: 'youon', name: '拗音', rows: KANA.youonKata }
          ]
        }
      ]
    },
    vocabRaw: window.VOCAB_RAW || '',
    grammar: window.GRAMMAR_DATA || []
  };

  var extra = window.COURSE_EXTRA || {};
  var order = ['es', 'ko', 'fr', 'de', 'ru', 'it'];
  var list = [ja];
  order.forEach(function(id){ if(extra[id]) list.push(extra[id]); });

  /* 少数界面的默认值，集中在这里补全，避免每个数据文件重复书写 */
  var DEFAULT_GREET = { late: '夜深了，注意休息', morning: '早上好', day: '你好', evening: '晚上好' };
  list.forEach(function(c){
    c.greet = Object.assign({}, DEFAULT_GREET, c.greet || {});
    if(!c.levels || !c.levels.length) c.levels = ['A1', 'A2', 'B1', 'B2', 'C1'];
    if(!c.levelNames) c.levelNames = {};
    c.levelNames.ALL = '全部等级';
    if(!c.exam) c.exam = null;
    if(!c.script) c.script = 'latin';
    if(!c.tabChart) c.tabChart = c.chartName || '字母';
    if(!c.quizTitle) c.quizTitle = '字母测验';
    if(!c.typingUnit) c.typingUnit = '字符';
    if(!c.exHint) c.exHint = '每句附中文翻译，';
    if(!c.soundAsk) c.soundAsk = '这个词怎么读？重音和发音有什么要注意的？';
    if(!c.posHint) c.posHint = '名 / 动 / 形 / 副 / 代 / 数 / 介 / 连 / 叹 / 短语';
    if(!c.wordCols) c.wordCols = '单词|读音|中文释义|词性';
    if(!c.chart) c.chart = { scripts: [] };
  });

  window.COURSES = list;
  window.COURSE_MAP = {};
  list.forEach(function(c){ window.COURSE_MAP[c.id] = c; });
})();
