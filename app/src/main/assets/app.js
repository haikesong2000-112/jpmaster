/* ============================================================
 *  日本語マスター v1.9 · app.js
 *  首页 / 背单词(SM-2) / 五十音 / 词库中心 / 语法学习 / AI 助手(OpenAI 兼容) / 设置
 *  纯前端单页，零第三方依赖；原生能力（语音、HTTP 桥、剪贴板等）通过 window.JpApp 桥接。
 *  依赖的全局数据：window.KANA（data_kana.js）、window.VOCAB_RAW（data_vocab.js）、
 *  window.GRAMMAR_DATA（data_grammar.js）、window.MDRender（md.js）。
 * ============================================================ */
'use strict';

/* ---------------- 基础工具 ---------------- */
const $  = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const LSKEY = 'jpmaster.v1';
const BRIDGE = (typeof window.JpApp !== 'undefined') ? window.JpApp : null;
const DAY = 86400000;

function today(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
function toast(msg, ms){
  const t=$('#toast'); t.textContent=msg; t.classList.add('show');
  clearTimeout(t._tm); t._tm=setTimeout(()=>t.classList.remove('show'), ms||1800);
}
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function pad(n){ return String(n).padStart(2,'0'); }

/* 语音朗读：默认在线语音（联网下载 mp3），可选系统 TTS / 关闭 */
function speak(text){
  const mode = S.set.ttsMode || 'online';
  if(mode === 'off') return;
  const t = String(text||'').trim();
  if(!t) return;
  if(mode === 'online' && BRIDGE && BRIDGE.speakNet){
    try{ BRIDGE.speakNet(t, S.set.rate); return; }catch(e){}
  }
  if(BRIDGE && BRIDGE.speak){ try{ BRIDGE.speak(t, 'ja-JP', S.set.rate); return; }catch(e){} }
  if(window.speechSynthesis){
    try{
      speechSynthesis.cancel();
      const u=new SpeechSynthesisUtterance(t); u.lang='ja-JP'; u.rate=S.set.rate;
      speechSynthesis.speak(u);
    }catch(e){}
  }
}
function openExternal(url){
  if(BRIDGE && BRIDGE.openExternal){ try{ BRIDGE.openExternal(url); return; }catch(e){} }
  window.open(url,'_blank');
}

/* ---------------- 词库 ---------------- */
const WORDS = (()=>{
  const arr=[]; const raw=(window.VOCAB_RAW||'').trim().split('\n');
  raw.forEach(line=>{
    const p=line.split('|'); if(p.length<4) return;
    const w=p[0].trim(), kana=p[1].trim(), mean=p[2].trim(), pos=p[3].trim(), lv=(p[4]||'N3').trim().toUpperCase();
    if(!w) return;
    arr.push({ i:arr.length, w, kana, mean, pos, lv, id:w+'|'+kana, zh: /[\u4e00-\u9fa5]/.test(mean) ? mean : '' });
  });
  return arr;
})();
const WMAP = {}; WORDS.forEach(w=>WMAP[w.id]=w);

/* 释义语言：默认中文；英文词库没译过时退回原文 */
function hasCJK(str){ return /[\u4e00-\u9fa5]/.test(String(str || '')); }
function defLang(){ return S.set.defLang === 'en' ? 'en' : 'zh'; }
function defText(w){
  if(!w) return '';
  if(defLang() === 'en') return w.mean || w.zh || '';
  return w.zh || w.mean || '';
}

/* ---------------- 默认配置 ---------------- */
const DEF_SYS =
`你是一位专业的日语教师（具备 JLPT N1 以上水平与中文母语教学经验）。
请严格遵守：
1. 解释日语时给出「漢字（かな）·声调/词性·中文释义」，动词标注自他动词与ます形。
2. 例句要给假名注音并附中文翻译，尽量贴近 JLPT 实际考法。
3. 用户用中文提问时用中文讲解，日语部分保持地道自然。
4. 语法讲解给出接续形式、常见搭配、易错点，以及 1-2 个对比辨析。
5. 学生的错误要直接指出并给出改正方案，不要敷衍。
6. 版式：可用 Markdown 标题 / 列表 / 表格；公式用 $...$ 或单独一行的 $$...$$；
   讲结构、流程、对比、时间线时用 Mermaid 代码块（\`\`\`mermaid + flowchart TD / sequenceDiagram / pie）；
   数据对比可用 \`\`\`chart 代码块（JSON：{"type":"bar|line|pie","title":"","labels":[],"values":[]}）。`;

const PROVIDERS = [
  ['openai',      'OpenAI 官方',            'https://api.openai.com/v1'],
  ['deepseek',    'DeepSeek 官方',          'https://api.deepseek.com/v1'],
  ['openrouter',  'OpenRouter（多模型聚合）','https://openrouter.ai/api/v1'],
  ['moonshot',    'Moonshot / Kimi',        'https://api.moonshot.cn/v1'],
  ['dashscope',   '通义千问（兼容模式）',    'https://dashscope.aliyuncs.com/compatible-mode/v1'],
  ['zhipu',       '智谱 GLM',               'https://open.bigmodel.cn/api/paas/v4'],
  ['siliconflow', 'SiliconFlow 硅基流动',   'https://api.siliconflow.cn/v1'],
  ['groq',        'Groq',                   'https://api.groq.com/openai/v1'],
  ['ollama',      '本地 Ollama',            'http://localhost:11434/v1'],
  ['custom',      '自定义（OpenAI 兼容）',   '']
];

const PROMPT_PRESETS = [
  ['标准日语老师', DEF_SYS],
  ['单词精讲', '你是一位日语词汇专家。对用户给出的单词，输出：①表記・かな・声调 ②词性与自他 ③中文释义（分条列出不同义项）④常用搭配 ⑤两个N2级别的例句（带假名与翻译）⑥近义词/反义词辨析 ⑦记忆技巧（词源、联想、汉字音读）。'],
  ['作文批改', '你是一位严格的日语作文老师。请逐句批改用户的日语作文：先给修改后的完整版本，再逐条列出错误（原文/错误类型/改正/原因），最后给出整体评价与提升建议。'],
  ['会话陪练', '你是日语母语者，正在和中文学生做日常会话练习。每次只用日语回复 1-3 句（附中文翻译），并主动提出一个追问让学生继续说下去；如果学生有语法错误，用「✏️」开头简短纠正。'],
  ['翻译助手', '你是中日专业翻译。用户给出中文或日文句子时，给出：①自然译文 ②直译版本 ③语法与词汇注释 ④如果有歧义，指出不同理解方式。'],
  ['出题机', '你是 JLPT 命题老师。请按用户要求的等级与题型（语法/词汇/汉字/阅读/听力原文）出题，每题四个选项，先不给答案；用户回答后再逐题讲解。']
];

const DEFAULT_STATE = {
  ver: 2,
  set: {
    level:'N5', goal:20, theme:'dark', ttsMode:'online', rate:0.9, defLang:'zh', jlptDate:'', jlptLv:'N5',
    ai:{ provider:'openai', base:'https://api.openai.com/v1', key:'', model:'', models:[],
         effort:'medium', maxTok:'unlimited', temp:0.7, stream:true, sys:DEF_SYS }
  },
  rec:{}, days:{}, streak:0, lastDay:'', kana:{}, chat:[], fav:{}, lastProof:null,
  libs:{},        // 联网下载 / AI 生成的词库  { id: { name, lv, at, rows:[[w,kana,mean,pos]] } }
  aic:{},         // AI 例句/助记缓存  { wordId: 'markdown' }
  grammar:{ rec:{} }   // 语法学习进度  { rec: { grammarId: {seen,state,reps,right,wrong,fav,last} } }
};
let S = JSON.parse(JSON.stringify(DEFAULT_STATE));

function mergeState(o){
  o = (o && typeof o === 'object') ? o : {};
  const legacyTts = (o.set && typeof o.set.tts !== 'undefined') ? o.set.tts : undefined;
  const d = JSON.parse(JSON.stringify(DEFAULT_STATE));
  S = Object.assign(d, o);
  S.set = Object.assign({}, JSON.parse(JSON.stringify(DEFAULT_STATE.set)), o.set || {});
  S.set.ai = Object.assign({}, JSON.parse(JSON.stringify(DEFAULT_STATE.set.ai)), (o.set || {}).ai || {});
  if(legacyTts !== undefined && !S.set.ttsMode) S.set.ttsMode = legacyTts ? 'system' : 'off';
  delete S.set.tts;
  if(!S.set.ttsMode) S.set.ttsMode = 'online';
  ['rec','days','kana','fav','aic','libs'].forEach(function(k){
    if(!S[k] || typeof S[k] !== 'object' || Array.isArray(S[k])) S[k] = {};
  });
  if(!S.grammar || typeof S.grammar !== 'object' || Array.isArray(S.grammar)) S.grammar = { rec:{} };
  if(!S.grammar.rec || typeof S.grammar.rec !== 'object' || Array.isArray(S.grammar.rec)) S.grammar.rec = {};
  if(!Array.isArray(S.chat)) S.chat = [];
  return S;
}

function loadState(){
  try{
    const raw = localStorage.getItem(LSKEY);
    if(raw){
      const o = JSON.parse(raw);
      mergeState(o);
      delete S.bili; delete S.biliUser;     // v1.3 起移除 B站模块
    }
  }catch(e){ console.warn('state load fail', e); }
}
function saveState(){ try{ localStorage.setItem(LSKEY, JSON.stringify(S)); }catch(e){ toast('保存失败：存储已满'); } }

/* ---------------- 学习统计 ---------------- */
function dayRec(){
  const t = today();
  if(!S.days[t]) S.days[t] = { n:0, r:0, k:0, a:0 };
  return S.days[t];
}
function touchStreak(){
  const t = today();
  if(S.lastDay === t) return;
  const y = new Date(Date.now()-DAY);
  const ys = y.getFullYear()+'-'+pad(y.getMonth()+1)+'-'+pad(y.getDate());
  S.streak = (S.lastDay === ys) ? (S.streak||0)+1 : 1;
  S.lastDay = t;
}
function bump(kind, n){
  const d = dayRec(); d[kind] = (d[kind]||0) + n; touchStreak(); saveState(); refreshHome();
}

/* ---------------- SM-2 间隔重复 ---------------- */
/* rec: {due(ms), iv(天), ease, reps, wrong, fav, t(首次学习时间)} */
function recOf(id){ return S.rec[id]; }
function dueCount(list){
  const now = Date.now();
  return list.filter(w=>{ const r=S.rec[w.id]; return r && r.due<=now; }).length;
}
function learnedCount(list){ return list.filter(w=>!!S.rec[w.id]).length; }
function masteredList(list){ return list.filter(w=>{ const r=S.rec[w.id]; return r && r.iv>=21; }); }
function levelWords(){
  const lv = S.set.level;
  return lv==='ALL' ? WORDS : WORDS.filter(w=>w.lv===lv);
}

function gradeWord(id, g){
  const now = Date.now();
  let r = S.rec[id];
  if(!r){ r = { due:now, iv:0, ease:2.5, reps:0, wrong:0, fav:false, t:now }; S.rec[id]=r; }
  r.reps++;
  if(g===0){                      // 忘记
    r.wrong++; r.ease = Math.max(1.3, r.ease-0.22); r.iv = 10/1440; r.reps=1;
  }else if(g===1){                // 模糊
    r.ease = Math.max(1.3, r.ease-0.08);
    r.iv = r.iv < 1 ? 0.5 : Math.min(60, r.iv*1.25);
  }else if(g===2){                // 熟悉
    r.iv = r.iv < 1 ? 1 : Math.min(180, r.iv*r.ease);
  }else{                          // 秒杀
    r.ease = Math.min(3.2, r.ease+0.14);
    r.iv = r.iv < 1 ? 3 : Math.min(365, r.iv*r.ease*1.35);
  }
  r.due = now + r.iv*DAY;
  saveState();
}

/* ============================================================
 *  路由 / 导航
 * ============================================================ */
let curView = 'home';
function switchView(v){
  curView = v;
  $$('.view').forEach(el=>el.classList.toggle('active', el.id==='view-'+v));
  $$('#tabbar button').forEach(b=>b.classList.toggle('on', b.dataset.tab===v));
  $('#btnBack').classList.toggle('hidden', v==='home' || v==='vocab' || v==='kana' || v==='grammar' || v==='lib' || v==='ai');
  window.scrollTo(0,0);
  if(v==='home')  refreshHome();
  if(v==='vocab') renderVocab();
  if(v==='kana')  renderKana();
  if(v==='grammar') renderGrammar();
  if(v==='lib')   renderLib();
  if(v==='ai')    renderAI();
  if(v==='set')   fillSettings();
}
$$('#tabbar button').forEach(b=> b.onclick = ()=> switchView(b.dataset.tab));
$('#btnSettings').onclick = ()=> switchView('set');
$('#btnBack').onclick = ()=> switchView('home');

window.__handleBack = function(){
  if($('#grammarSheet') && !$('#grammarSheet').classList.contains('hidden')){ closeGrammarSheet(); return true; }
  if(typeof GS !== 'undefined' && GS && GS.on){ closeGramStudy(); return true; }
  if($('#wordSheet') && !$('#wordSheet').classList.contains('hidden')){ closeWordSheet(); return true; }
  if(STUDY && STUDY.on){ closeStudy(); return true; }
  if(curView!=='home'){ switchView('home'); return true; }
  return false;
};

/* ============================================================
 *  首页
 * ============================================================ */
const LEVELS = ['N5','N4','N3','N2','N1','ALL'];
const LVNAME = {N5:'N5 入门',N4:'N4 基础',N3:'N3 中级',N2:'N2 上级',N1:'N1 最高级',ALL:'全部等级'};

/* ============================================================
 *  JLPT 考试倒计时
 *  官方考试日：每年 7 月 / 12 月的第一个周日（中国大陆）
 *  可在设置里填自定义日期覆盖
 * ============================================================ */
const JLPT_LV = ['N5','N4','N3','N2','N1'];

function firstSunday(y, m){        // m: 0 起算的月份
  const d = new Date(y, m, 1);
  return new Date(y, m, 1 + ((7 - d.getDay()) % 7));
}
function jlptDates(){
  const out = [];
  const y = new Date().getFullYear();
  for(let yy = y-1; yy <= y+2; yy++){ out.push(firstSunday(yy, 6)); out.push(firstSunday(yy, 11)); }
  out.sort(function(a,b){ return a - b; });
  return out;
}
function jlptInfo(){
  const now = new Date();
  const today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = null, prev = null, custom = false;
  const all = jlptDates();
  const cus = String(S.set.jlptDate||'').trim();
  if(cus){
    const p = cus.split('-').map(Number);
    if(p.length === 3 && p[0] > 1970){
      const cd = new Date(p[0], p[1]-1, p[2]);
      if(!isNaN(cd.getTime()) && cd >= today0){ next = cd; custom = true; }
    }
  }
  if(!next){
    next = all.filter(function(d){ return d >= today0; })[0] || all[all.length-1];
  }
  prev = all.slice().reverse().filter(function(d){ return d < today0; })[0] || all[0];
  const days = Math.max(0, Math.round((next - today0) / DAY));
  const span = Math.max(1, next - prev);
  const pct = Math.max(0, Math.min(100, Math.round((today0 - prev) / span * 100)));
  return { next:next, prev:prev, days:days, pct:pct, custom:custom };
}
function fmtDateCn(d){
  const w = ['日','一','二','三','四','五','六'][d.getDay()];
  return d.getFullYear() + ' 年 ' + (d.getMonth()+1) + ' 月 ' + d.getDate() + ' 日（周' + w + '）';
}
function jlptLevel(){ return S.set.jlptLv || S.set.level || 'N5'; }

function renderJlpt(){
  const card = $('#jlptCard'); if(!card) return;
  const info = jlptInfo();
  const lv = jlptLevel();
  $('#jlptDays').textContent = info.days;
  $('#jlptDate').textContent = (info.custom ? '自定义考期 · ' : '下一场 · ') + fmtDateCn(info.next);
  $('#jlptLv').textContent = '目标 ' + lv;
  $('#jlptBar').style.width = info.pct + '%';
  $('#jlptPct').textContent = '备考进度 ' + info.pct + '%';

  const chips = $('#jlptChips');
  if(chips){
    chips.innerHTML = JLPT_LV.map(function(l){ return '<button data-lv="'+l+'" class="'+(l===lv?'on':'')+'">'+l+'</button>'; }).join('');
    chips.querySelectorAll('button').forEach(function(b){
      b.onclick = function(){ S.set.jlptLv = b.dataset.lv; saveState(); renderJlpt(); refreshHome(); };
    });
  }
  const hint = $('#jlptHint');
  if(hint){
    let t = '官方考试：每年 7 月与 12 月的第一个周日（报名一般提前 3 个月，留意教育部考试中心通知）。';
    if(info.days <= 7) t = '⚡ 只剩不到一周！这几天只做真题和错题复盘，别开新词。';
    else if(info.days <= 30) t = '📌 最后一个月：真题套卷 + 错题本，重点看听力和读解。';
    else if(info.days <= 90) t = '📖 冲刺期：按等级把语法/词汇过完，开始刷真题。';
    hint.textContent = t + (info.custom ? '（当前用的是设置里填的自定义考期）' : '');
  }
}


function renderLevelChips(){
  const html = LEVELS.map(l=>`<button data-lv="${l}" class="${S.set.level===l?'on':''}">${LVNAME[l]}</button>`).join('');
  ['#homeLevelChips','#vocabLevelChips'].forEach(sel=>{
    const box=$(sel); if(!box) return;
    box.innerHTML = html;
    box.querySelectorAll('button').forEach(b=> b.onclick = ()=>{
      S.set.level = b.dataset.lv; saveState();
      renderLevelChips(); refreshHome(); if(curView==='vocab') renderVocab();
    });
  });
}

function refreshHome(){
  const list = levelWords();
  const total = list.length;
  const learned = learnedCount(list);
  const due = dueCount(list);
  const master = masteredList(list).length;
  const d = dayRec();
  const goal = S.set.goal;
  const pct = Math.min(100, Math.round((d.n + d.r)/Math.max(1,goal)*100));

  $('#goalPct').textContent = pct + '%';
  $('#goalRing').style.background = `conic-gradient(#ffffff ${pct*3.6}deg, rgba(255,255,255,.28) 0deg)`;
  $('#todayLine').textContent = `今日新学 ${d.n} · 复习 ${d.r} · 目标 ${goal}`;
  $('#streakDays').textContent = S.streak||0;
  $('#stTotal').textContent = total;
  $('#stLearned').textContent = learned;
  $('#stDue').textContent = due;
  $('#stMaster').textContent = master;
  $('#aboutCount').textContent = WORDS.length;
  renderJlpt();

  const h = new Date().getHours();
  $('#greet').textContent = h<5?'こんばんは（深夜了）': h<11?'おはよう ございます': h<18?'こんにちは':'こんばんは';
  $('#subTitle').textContent = `${LVNAME[S.set.level]} · 词库 ${WORDS.length} 词`;

  const tips = [];
  tips.push(due>0 ? `📌 当前等级有 <b>${due}</b> 个单词到期待复习，先清复习再学新词效率最高。`
                  : `✅ 当前等级没有到期复习，可以放心学新词。`);
  tips.push(learned<total ? `📚 ${LVNAME[S.set.level]} 已学 ${learned}/${total}（${Math.round(learned/Math.max(1,total)*100)}%），还剩 ${total-learned} 词。`
                          : `🏆 ${LVNAME[S.set.level]} 词库已全部过一遍，建议切到更高等级或做「词义测验」巩固。`);
  $('#tipDue').innerHTML = tips[0];
  $('#tipLevel').innerHTML = tips[1];
}

$$('.quick').forEach(b=> b.onclick = ()=>{
  const act = b.dataset.act;
  if(act==='go-vocab-new'){   switchView('vocab'); setVocabMode('new');    openStudy(); }
  if(act==='go-vocab-review'){switchView('vocab'); setVocabMode('review'); openStudy(); }
  if(act==='go-quiz'){        switchView('vocab'); setVocabMode('quiz');   openStudy(); }
  if(act==='go-kana'){        switchView('kana'); }
  if(act==='go-grammar'){     switchView('grammar'); }
  if(act==='go-lib'){         switchView('lib'); }
  if(act==='go-ai'){          switchView('ai'); }
});

/* ============================================================
 *  单词模块 —— 「不背单词」风格沉浸卡片
 *  学新词 / 复习 / 词义测验 / 拼写测验
 * ============================================================ */
let MODE = 'new';
let STUDY = { on:false, queue:[], idx:0, revealed:false, right:0, wrong:0, opts:null, picked:null, qdir:'w2m', ai:'', aiLoading:false };

function hueOf(str){
  let h = 0;
  for(let i=0;i<str.length;i++) h = (h*31 + str.charCodeAt(i)) % 360;
  return h;
}
function fmtIv(d){
  if(!d) return '新词';
  if(d < 1) return Math.round(d*1440) + ' 分钟';
  if(d < 30) return (Math.round(d*10)/10) + ' 天';
  return Math.round(d) + ' 天';
}
const MODE_NAME = { new:'学新词', review:'复习', quiz:'词义测验', typing:'拼写测验' };

function setVocabMode(m){
  MODE = m;
  $$('#vocabSeg button').forEach(function(b){ b.classList.toggle('on', b.dataset.mode === m); });
  renderVocab();
}
$$('#vocabSeg button').forEach(function(b){ b.onclick = function(){ setVocabMode(b.dataset.mode); }; });

/* 按模式生成本轮队列 */
function buildQueueOf(m){
  const mode = m || MODE;
  const list = levelWords();
  const now = Date.now();
  let q = [];
  if(mode === 'new'){
    const rest = Math.max(5, S.set.goal - (dayRec().n || 0));
    q = list.filter(function(w){ return !S.rec[w.id]; }).slice(0, Math.min(rest, 30));
    if(!q.length) q = shuffle(list.slice()).filter(function(w){ return !S.rec[w.id]; }).slice(0, 20);
  } else if(mode === 'review'){
    q = list.filter(function(w){ const r = S.rec[w.id]; return r && r.due <= now; })
            .sort(function(a,b){ return S.rec[a.id].due - S.rec[b.id].due; }).slice(0, 30);
  } else if(mode === 'quiz'){
    const lv = shuffle(list.filter(function(w){ return !!S.rec[w.id]; }).slice());
    q = (lv.length >= 6 ? lv : shuffle(list.slice())).slice(0, 20);
  } else {
    const lv = shuffle(list.filter(function(w){ return !!S.rec[w.id]; }).slice());
    q = (lv.length >= 5 ? lv : shuffle(list.slice())).slice(0, 15);
  }
  return q;
}
function buildQueue(){ return buildQueueOf(MODE); }


/* 词汇页顶部「本轮计划」卡 */
function renderVocab(){
  const list = levelWords();
  const total = list.length;
  const learned = list.filter(function(w){ return !!S.rec[w.id]; }).length;
  const due = list.filter(function(w){ const r = S.rec[w.id]; return r && r.due <= Date.now(); }).length;
  const q = buildQueue();
  const goalLeft = Math.max(0, S.set.goal - (dayRec().n || 0));
  const box = $('#vocabPlan');
  if(box){
    box.innerHTML = '<div class="plan-head"><div>'
      + '<div class="plan-title">' + MODE_NAME[MODE] + '</div>'
      + '<div class="plan-sub">' + esc(LVNAME[S.set.level]) + ' · 本轮 ' + q.length + ' 词</div></div>'
      + '<div class="plan-meta"><span>待学 <b>' + (total - learned) + '</b></span>'
      + '<span>待复习 <b>' + due + '</b></span>'
      + '<span>今日还需 <b>' + goalLeft + '</b></span></div></div>'
      + '<button class="btn plan-go" id="planGo">' + (q.length ? '开始学习 →' : '暂无可学单词') + '</button>';
    const go = $('#planGo');
    if(go) go.onclick = function(){ openStudy(); };
  }
  renderWordList();
}

/* ---------- 词库列表：搜索 + 排序 + 单词本筛选 + 点击看详情 ---------- */
let WL_FILTER_FAV = false;
const LV_RANK = { N5:1, N4:2, N3:3, N2:4, N1:5 };
const FQ_RANK = { '高':0, '中':1, '低':2 };

function isFav(id){ return !!(S.fav && S.fav[id]); }
function favCount(){ return Object.keys(S.fav || {}).length; }
function toggleFav(id){
  if(!S.fav) S.fav = {};
  if(S.fav[id]){ delete S.fav[id]; toast('已从单词本移除'); }
  else { S.fav[id] = 1; toast('⭐ 已收藏到单词本'); }
  saveState(); renderWordList(); if(WS.id === id) renderWordSheet();
}

function sortWordList(list, mode){
  const arr = list.slice();
  const kanaOf = function(w){ return (w.kana || w.w || ''); };
  const cmpKana = function(a, b){
    const x = kanaOf(a), y = kanaOf(b);
    return x < y ? -1 : x > y ? 1 : 0;
  };
  if(mode === 'kana') arr.sort(cmpKana);
  else if(mode === 'kanaD') arr.sort(function(a,b){ return -cmpKana(a,b); });
  else if(mode === 'lvA') arr.sort(function(a,b){ return ((LV_RANK[a.lv]||9) - (LV_RANK[b.lv]||9)) || cmpKana(a,b); });
  else if(mode === 'lvD') arr.sort(function(a,b){ return ((LV_RANK[b.lv]||9) - (LV_RANK[a.lv]||9)) || cmpKana(a,b); });
  else if(mode === 'state') arr.sort(function(a,b){
    const ra = S.rec[a.id], rb = S.rec[b.id];
    return ((ra?1:0) - (rb?1:0)) || ((ra&&rb) ? (ra.due - rb.due) : 0);
  });
  else if(mode === 'due') arr.sort(function(a,b){
    const da = S.rec[a.id] ? S.rec[a.id].due : 9e15, db = S.rec[b.id] ? S.rec[b.id].due : 9e15;
    return da - db;
  });
  else if(mode === 'freq') arr.sort(function(a,b){
    const fa = (a.fq && FQ_RANK[a.fq] !== undefined) ? FQ_RANK[a.fq] : 9;
    const fb = (b.fq && FQ_RANK[b.fq] !== undefined) ? FQ_RANK[b.fq] : 9;
    return (fa - fb) || cmpKana(a,b);
  });
  else if(mode === 'fav') arr.sort(function(a,b){ return ((isFav(a.id)?0:1) - (isFav(b.id)?0:1)); });
  return arr;
}

function renderWordList(){
  const el = $('#wordSearch');
  const kw = ((el && el.value) || '').trim().toLowerCase();
  const sortEl = $('#wordSort');
  const sortMode = (sortEl && sortEl.value) || 'def';
  let list = WORDS;
  if(kw) list = WORDS.filter(function(w){ return (w.w + w.kana + w.mean + ' ' + (w.zh || '')).toLowerCase().indexOf(kw) >= 0; });
  if(WL_FILTER_FAV) list = list.filter(function(w){ return isFav(w.id); });
  list = sortWordList(list, sortMode);

  const fn = $('#wordFavN'); if(fn) fn.textContent = favCount();
  const fc = $('#wordFavOnly'); if(fc) fc.classList.toggle('on', WL_FILTER_FAV);
  const cnt = $('#wordCount');
  if(cnt) cnt.textContent = '共 ' + list.length + ' 词' + (list.length > 500 ? '（仅显示前 500，可用搜索缩小范围）' : '') + (WL_FILTER_FAV ? ' · 仅单词本' : '');

  const box = $('#wordList'); if(!box) return;
  box.innerHTML = list.slice(0, 500).map(function(w){
    const r = S.rec[w.id];
    const mark = r ? (r.iv >= 21 ? '★' : (r.due <= Date.now() ? '⏰' : '✓')) : '';
    return '<div class="word-item" data-id="' + esc(w.id) + '">'
      + '<span class="wi-l">' + esc(w.lv) + '</span>'
      + '<div class="wi-main"><div class="wi-w">' + esc(w.w) + ' ' + mark + (isFav(w.id) ? ' <span class="wi-fav">★</span>' : '') + '</div>'
      + '<div class="wi-k">' + esc(w.kana) + (w.ac ? (' ' + esc(w.ac)) : '') + ' · ' + esc(w.pos) + (w.ex ? ' · 有例句' : '') + '</div></div>'
      + '<div class="wi-m">' + esc(defText(w)) + '</div></div>';
  }).join('') || '<div class="empty">没有匹配的词</div>';
  box.querySelectorAll('.word-item').forEach(function(el2){
    el2.onclick = function(){ openWordSheet(el2.dataset.id); };
  });
}
if($('#wordSearch')) $('#wordSearch').oninput = function(){ renderWordList(); };
if($('#wordSort')) $('#wordSort').onchange = function(){ renderWordList(); };
if($('#wordFavOnly')) $('#wordFavOnly').onclick = function(){ WL_FILTER_FAV = !WL_FILTER_FAV; renderWordList(); };

/* ============================================================
 *  单词详情（参考有道词典）：发音 / 释义 / 例句 / 收藏 / AI 对话框
 * ============================================================ */
let WS = { id:null, ai:'', busy:false };
const WS_ASKS = [
  '这个词怎么用？给我 3 个例句',
  '和它的近义词怎么区分？',
  '怎么快速记住这个词？',
  '它常见的搭配 / 固定用法有哪些？',
  '这个词的声调怎么读？有什么规律？'
];

function openWordSheet(id){
  const w = WMAP[id]; if(!w) return;
  WS = { id:id, ai: S.aic[id] || '', busy:false };
  const sh = $('#wordSheet');
  if(sh) sh.classList.remove('hidden');
  document.body.classList.add('sheet-open');
  renderWordSheet();
  speak(w.kana || w.w);
}
function closeWordSheet(){
  const sh = $('#wordSheet'); if(sh) sh.classList.add('hidden');
  document.body.classList.remove('sheet-open');
  WS.id = null;
  renderWordList();
}
function wsSay(){ const w = WMAP[WS.id]; if(w) speak(w.kana || w.w); }

function renderWordSheet(){
  const w = WMAP[WS.id]; if(!w) return;
  const r = S.rec[w.id] || {};
  const fav = isFav(w.id);
  const fv = $('#wsFav'); if(fv) fv.textContent = fav ? '★' : '♡';
  const body = $('#wsBody'); if(!body) return;

  /* 学习状态说明 */
  let state = '还没学过';
  if(r.t){ state = '已学 ' + (r.reps || 1) + ' 次'; if(r.iv) state += ' · 间隔 ' + fmtIv(r.iv); }

  const zh = defText(w);
  const en = (w.zh && w.mean && w.zh !== w.mean) ? w.mean : '';

  let h = '';
  h += '<div class="ws-word-row"><div>'
    + '<div class="ws-word">' + esc(w.w) + (w.ac ? '<span class="ws-ac">' + esc(w.ac) + '</span>' : '') + '</div>'
    + '<div class="ws-kana">' + esc(w.kana) + '</div></div>'
    + '<button class="ws-say" id="wsSay" title="发音">🔊</button></div>';
  h += '<div class="ws-tags">'
    + '<span class="pill lv">' + esc(w.lv) + '</span>'
    + '<span class="pill">' + esc(w.pos) + '</span>'
    + (w.fq ? ('<span class="pill fq">真题' + esc(w.fq) + '频</span>') : '')
    + '<span class="pill">' + esc(state) + '</span>'
    + (w.ex ? '<span class="pill ok">含例句</span>' : '') + '</div>';

  h += '<div class="ws-sec"><div class="ws-sec-t">释义</div>'
    + '<div class="ws-mean">' + esc(zh || '（暂无释义）') + '</div>'
    + (en ? ('<div class="ws-en">原文：' + esc(en) + '</div>') : '') + '</div>';

  if(w.ex){
    h += '<div class="ws-sec"><div class="ws-sec-t">例句</div>'
      + '<div class="ws-ex">' + esc(w.ex) + '<button class="ws-say sm" id="wsExSay">🔊</button></div>'
      + (w.ez ? ('<div class="ws-ez">' + esc(w.ez) + '</div>') : '') + '</div>';
  }

  h += '<div class="ws-btns">'
    + '<button class="btn" id="wsAI">🤖 生成例句 / 助记</button>'
    + '<button class="btn ghost" id="wsFav2">' + (fav ? '★ 已在单词本' : '♡ 收藏到单词本') + '</button>'
    + '</div>';
  h += '<div id="wsAIOut" class="md ws-ai-out">' + (WS.ai ? mdToHtml(WS.ai) : '') + '</div>';
  body.innerHTML = h;

  const b1 = $('#wsSay'); if(b1) b1.onclick = wsSay;
  const b2 = $('#wsExSay'); if(b2) b2.onclick = function(){ speak(w.ex); };
  const b3 = $('#wsAI'); if(b3) b3.onclick = wsAI;
  const b4 = $('#wsFav2'); if(b4) b4.onclick = function(){ toggleFav(w.id); };

  const chips = $('#wsAskChips');
  if(chips){
    chips.innerHTML = WS_ASKS.map(function(q, i){ return '<button data-i="' + i + '">' + esc(q) + '</button>'; }).join('');
    chips.querySelectorAll('button').forEach(function(b){
      b.onclick = function(){ wsAsk(WS_ASKS[+b.dataset.i]); };
    });
  }
  const out = $('#wsAskOut'); if(out) out.innerHTML = '';
}

async function wsAI(){
  const w = WMAP[WS.id]; if(!w) return;
  const a = aiCfg();
  if(!a.model || (!a.key && !/localhost|127\.0\.0\.1/.test(a.base || ''))){ toast('请先到「AI」页配置模型和 API Key'); return; }
  if(WS.busy) return; WS.busy = true;
  const out = $('#wsAIOut'); if(out) out.innerHTML = '<span class="spin"></span> AI 正在写例句…';
  const prompt = '请为日语单词「' + w.w + '」（' + w.kana + '，' + (w.zh || w.mean) + '）做学习卡片，等级 ' + w.lv + '，词性 ' + w.pos + '。'
    + '用 Markdown 输出下面三块，简洁不啰嗦：\n### 例句\n两个自然例句，每句用「汉字(かな)」标注读音，句末括号里写中文翻译，难度贴合 ' + w.lv + '。\n'
    + '### 助记\n一句话联想 / 词根 / 谐音记忆法。\n### 搭配\n3 个常用搭配，各附中文。';
  try{
    const txt = await callAI([{ role:'system', content: (a.sys || DEF_SYS) }, { role:'user', content: prompt }], { stream:false });
    S.aic[w.id] = txt; WS.ai = txt;
    const keys = Object.keys(S.aic); if(keys.length > 400) delete S.aic[keys[0]];
    saveState();
    const o2 = $('#wsAIOut'); if(o2) o2.innerHTML = mdToHtml(txt);
  }catch(e){
    const o2 = $('#wsAIOut'); if(o2) o2.innerHTML = '<span style="color:var(--bad)">AI 失败：' + esc(e.message) + '</span>';
  }
  WS.busy = false;
}

async function wsAsk(q){
  const w = WMAP[WS.id]; if(!w) return;
  const a = aiCfg();
  if(!a.model || (!a.key && !/localhost|127\.0\.0\.1/.test(a.base || ''))){ toast('请先到「AI」页配置模型和 API Key'); return; }
  const out = $('#wsAskOut'); if(!out) return;
  out.innerHTML = '<span class="spin"></span> AI 正在回答…';
  const ctx = '【单词】' + w.w + '（' + w.kana + '） ' + (w.zh || w.mean) + ' · ' + w.pos + ' · ' + w.lv
    + (w.ac ? (' · 声调 ' + w.ac) : '')
    + (w.ex ? ('\n【例句】' + w.ex + (w.ez ? ('（' + w.ez + '）') : '')) : '')
    + '\n【我的问题】' + q;
  try{
    const txt = await callAI([{ role:'system', content: (a.sys || DEF_SYS) }, { role:'user', content: ctx }], { stream:false });
    out.innerHTML = mdToHtml(txt);
  }catch(e){
    out.innerHTML = '<span style="color:var(--bad)">失败：' + esc(e.message) + '</span>';
  }
}

if($('#wsClose')) $('#wsClose').onclick = closeWordSheet;
if($('#wsFav')) $('#wsFav').onclick = function(){ if(WS.id) toggleFav(WS.id); };
if($('#wsAskSend')) $('#wsAskSend').onclick = function(){
  const inp = $('#wsAskInput');
  const q = ((inp && inp.value) || '').trim();
  if(!q) return toast('先写你的问题');
  inp.value = ''; wsAsk(q);
};
if($('#wsAskInput')) $('#wsAskInput').onkeydown = function(e){ if(e.key === 'Enter') $('#wsAskSend').click(); };
if($('#wordSheet')) $('#wordSheet').onclick = function(e){ if(e.target && e.target.id === 'wordSheet') closeWordSheet(); };



/* ---------- 沉浸学习层 ---------- */
function openStudy(){
  const q = buildQueue();
  if(!q.length){
    toast(MODE === 'review' ? '没有到期复习的单词 🎉' : '这个等级暂时没有可学的词，去「词库」联网加词试试');
    return;
  }
  STUDY = { on:true, queue:q, idx:0, revealed:false, right:0, wrong:0, opts:null, picked:null, qdir:'w2m', dirLock:false, ai:'', aiLoading:false };
  $('#study').classList.remove('hidden');
  document.body.classList.add('studying');
  renderStudy();
}
function closeStudy(){
  STUDY.on = false;
  const st = $('#study'); if(st) st.classList.add('hidden');
  document.body.classList.remove('studying');
  renderVocab();
}

function gradeStep(w, g){
  const wasNew = !S.rec[w.id];
  gradeWord(w.id, g);
  if(g === 0) STUDY.wrong++; else STUDY.right++;
  STUDY.idx++; STUDY.revealed = false;
  STUDY.opts = null; STUDY.picked = null; STUDY.ai = ''; STUDY.aiLoading = false;
  bump(wasNew ? 'n' : 'r', 1);
  renderStudy();
}

/* ---------- AI：例句 + 助记 ---------- */
async function aiWordExtra(w){
  const a = aiCfg();
  if(!a.model || (!a.key && !/localhost|127\.0\.0\.1/.test(a.base || ''))){
    toast('请先到「AI」页配置模型和 API Key');
    switchView('ai');
    return;
  }
  if(STUDY.aiLoading) return;
  STUDY.aiLoading = true;
  const box = $('#stAi');
  if(box) box.innerHTML = '<span class="spin"></span> AI 正在想例句…';
  const prompt = '请为日语单词「' + w.w + '」（' + w.kana + '，' + (w.zh || w.mean) + (w.mean && w.zh && w.mean !== w.zh ? (' / ' + w.mean) : '') + '）做学习卡片，等级 ' + w.lv + '。'
    + '按下面的 Markdown 结构输出，简洁不啰嗦：\n'
    + '### 例句\n两个自然例句，每句用「汉字(かな)」标注读音，句末用括号写中文翻译，难度贴合 ' + w.lv + '。\n'
    + '### 助记\n一句话联想 / 词根 / 谐音记忆法。\n'
    + '### 搭配\n3 个常用搭配，各附中文。';
  try{
    const txt = await callAI([{ role:'system', content: (a.sys || DEF_SYS) }, { role:'user', content: prompt }], { stream:false });
    const still = STUDY.on && STUDY.queue[STUDY.idx] && STUDY.queue[STUDY.idx].id === w.id;
    S.aic[w.id] = txt;
    const keys = Object.keys(S.aic);
    if(keys.length > 300) delete S.aic[keys[0]];
    saveState();
    if(still){
      STUDY.ai = txt;
      const b2 = $('#stAi'); if(b2) b2.innerHTML = mdToHtml(txt);
    }
  }catch(e){
    const still = STUDY.on && STUDY.queue[STUDY.idx] && STUDY.queue[STUDY.idx].id === w.id;
    const b2 = still ? $('#stAi') : null;
    if(b2) b2.innerHTML = '<span style="color:var(--bad)">AI 失败：' + esc(e.message) + '</span>';
  }
  STUDY.aiLoading = false;
}

/* ---------- 渲染当前卡片 ---------- */
function renderStModes(){
  const box = $('#stModes'); if(!box) return;
  const lang = defLang() === 'en' ? 'en' : 'zh';
  let html = '';
  ['new','review','quiz','typing'].forEach(function(m){
    html += '<button class="stm' + (MODE === m ? ' on' : '') + '" data-m="' + m + '">' + MODE_NAME[m] + '</button>';
  });
  html += '<span class="stm-sep"></span>';
  html += '<button class="stm lang' + (lang === 'zh' ? ' on' : '') + '" id="stmLang">' + (lang === 'zh' ? '中文释义' : 'EN 英文') + '</button>';
  if(MODE === 'quiz'){
    html += '<button class="stm" id="stmDir">' + (STUDY.qdir === 'w2m' ? '词 → 义' : '义 → 词') + '</button>';
  }
  box.innerHTML = html;
  box.querySelectorAll('.stm[data-m]').forEach(function(b){
    b.onclick = function(){ if(MODE !== b.dataset.m) switchStudyMode(b.dataset.m); };
  });
  const lb = $('#stmLang');
  if(lb) lb.onclick = function(){ toggleDefLang(); };
  const db = $('#stmDir');
  if(db) db.onclick = function(){ studyToggleDir(); };
}

/* 学习层内切模式：重建队列，不退出 */
function switchStudyMode(m){
  const q = buildQueueOf(m);
  if(!q.length){ toast(MODE_NAME[m] + '：暂时没有可学的词'); return; }
  MODE = m;
  $$('#vocabSeg button').forEach(function(b){ b.classList.toggle('on', b.dataset.mode === m); });
  STUDY.queue = q; STUDY.idx = 0; STUDY.right = 0; STUDY.wrong = 0;
  STUDY.revealed = false; STUDY.opts = null; STUDY.picked = null; STUDY.ai = ''; STUDY.dirLock = false;
  renderStModes(); renderStudy();
}

/* 中/英 切换（学习层里的按钮，改的是全局释义语言） */
function toggleDefLang(){
  S.set.defLang = (defLang() === 'en') ? 'zh' : 'en';
  saveState();
  STUDY.opts = null; STUDY.picked = null;      // 让测验选项按新语言重建
  renderStModes();
  renderStudy();
  toast(S.set.defLang === 'en' ? '释义语言：英文（词库原文）' : '释义语言：中文');
}

/* 测验方向：词→义 / 义→词 */
function studyToggleDir(){
  STUDY.qdir = (STUDY.qdir === 'w2m') ? 'm2w' : 'w2m';
  STUDY.dirLock = true;
  STUDY.opts = null; STUDY.picked = null;
  renderStModes(); renderStudy();
}

function renderStudy(){
  renderStModes();
  const total = STUDY.queue.length;
  const body = $('#stBody'), acts = $('#stActions');
  const doneN = Math.min(STUDY.idx, total);
  $('#stBar').style.width = (total ? Math.round(doneN / total * 100) : 0) + '%';
  $('#stCount').textContent = (total ? Math.min(doneN + 1, total) : 0) + ' / ' + total;

  if(STUDY.idx >= total){
    const acc = (STUDY.right + STUDY.wrong) ? Math.round(STUDY.right / (STUDY.right + STUDY.wrong) * 100) : 0;
    body.innerHTML = '<div class="st-card st-finish" style="--h:210">'
      + '<div class="st-finish-ico">🎉</div>'
      + '<div class="st-finish-t">本轮完成 ' + total + ' 词</div>'
      + '<div class="st-finish-s">认识 ' + STUDY.right + ' · 不认识 ' + STUDY.wrong + ' · 正确率 ' + acc + '%</div></div>';
    acts.innerHTML = '<button class="btn ghost" id="stAgain">再来一轮</button><button class="btn" id="stDone">完成</button>';
    $('#stAgain').onclick = function(){ STUDY.idx = 0; STUDY.right = 0; STUDY.wrong = 0; STUDY.queue = buildQueue(); renderStudy(); };
    $('#stDone').onclick = closeStudy;
    return;
  }

  const w = STUDY.queue[STUDY.idx];
  const r = S.rec[w.id] || {};
  const hue = hueOf(w.w);

  if(MODE === 'new' || MODE === 'review'){
    const cached = S.aic[w.id] || '';
    const aiHtml = (STUDY.ai || cached) ? mdToHtml(STUDY.ai || cached) : '';
    body.innerHTML = '<div class="st-card" style="--h:' + hue + '">'
      + '<div class="st-wm">' + esc(w.lv) + '</div>'
      + '<div class="st-toprow"><span class="st-tag">' + esc(w.lv) + ' · ' + esc(w.pos) + '</span>'
      + '<span class="st-tag dim">' + (r.t ? ('第 ' + (r.reps || 1) + ' 次') : '新词') + '</span></div>'
      + '<div class="st-word">' + esc(w.w) + '</div>'
      + '<div class="st-kana">' + esc(w.kana) + '</div>'
      + '<button class="st-speak" id="stSpeak">🔊</button>'
      + '<div class="st-reveal' + (STUDY.revealed ? ' on' : '') + '">'
      + '<div class="st-mean">' + esc(defText(w)) + '</div>'
      + '<div class="st-sub">' + esc(w.pos) + ' · ' + esc(w.lv) + (r.iv ? (' · 间隔 ' + fmtIv(r.iv)) : '')
      + (defLang() === 'zh' && !w.zh && !hasCJK(w.mean) ? ' · 未译中文（词库页可点「🤖 译成中文」）' : '') + '</div>'
      + '<div class="st-ai md" id="stAi">' + aiHtml + '</div></div>'
      + (STUDY.revealed ? '' : '<div class="st-hint">轻点卡片显示释义</div>');
    body.querySelector('.st-card').onclick = function(){
      if(!STUDY.revealed){ STUDY.revealed = true; speak(w.kana || w.w); renderStudy(); }
    };
    const sp = $('#stSpeak');
    if(sp) sp.onclick = function(ev){ ev.stopPropagation(); speak(w.kana || w.w); };
    const aiBtn = $('#stAI');
    if(aiBtn) aiBtn.onclick = function(ev){ ev.stopPropagation(); aiWordExtra(w); };

    if(!STUDY.revealed){
      acts.innerHTML = '<button class="btn ghost" id="stReveal">显示释义</button><button class="btn" id="stAI2">🤖 AI 例句</button>';
      $('#stReveal').onclick = function(){ STUDY.revealed = true; speak(w.kana || w.w); renderStudy(); };
      $('#stAI2').onclick = function(){ STUDY.revealed = true; renderStudy(); aiWordExtra(w); };
    } else {
      acts.innerHTML = '<button class="gbtn g0" data-g="0"><b>不认识</b><small>10 分钟后再见</small></button>'
        + '<button class="gbtn g1" data-g="1"><b>模糊</b><small>短间隔</small></button>'
        + '<button class="gbtn g2" data-g="2"><b>认识</b><small>正常间隔</small></button>'
        + '<button class="gbtn g3" data-g="3"><b>秒懂</b><small>长间隔</small></button>';
      acts.querySelectorAll('.gbtn').forEach(function(b){
        b.onclick = function(){ gradeStep(w, +b.dataset.g); };
      });
    }
    return;
  }

  if(MODE === 'quiz'){
    if(!STUDY.opts){
      const dir = STUDY.dirLock ? STUDY.qdir : (Math.random() < 0.62 ? 'w2m' : 'm2w');
      STUDY.qdir = dir;
      if(dir === 'w2m'){
        /* 选项全部按当前释义语言取（默认中文），并且去重、跳过和答案相同的项 */
        const ans = defText(w);
        const opts = [ans]; const used = {}; used[ans] = 1;
        const pool = shuffle(WORDS.filter(function(x){ return x.id !== w.id; }).slice());
        for(let i2 = 0; i2 < pool.length && opts.length < 4; i2++){
          const t = defText(pool[i2]);
          if(!t || used[t]) continue;
          used[t] = 1; opts.push(t);
        }
        STUDY.opts = shuffle(opts);
      } else {
        const others = shuffle(WORDS.filter(function(x){ return x.id !== w.id && x.w !== w.w; }).slice()).slice(0, 3).map(function(x){ return x.w; });
        STUDY.opts = shuffle([w.w].concat(others));
      }
    }
    const isW2M = STUDY.qdir === 'w2m';
    const ansText = isW2M ? defText(w) : w.w;
    const needTr = isW2M && !hasCJK(ansText);      // 释义还是英文（没译过）
    const dirLabel = isW2M ? (hasCJK(ansText) ? '选中文释义' : '选释义(未译)') : '选出日语词';
    const qText = isW2M
      ? '<div class="st-word">' + esc(w.w) + '</div><div class="st-kana">' + esc(w.kana) + '</div>'
      : '<div class="st-mean" style="font-size:26px;margin-top:18px">' + esc(defText(w)) + '</div><button class="st-speak" id="stSpeak">🔊</button>';
    body.innerHTML = '<div class="st-card" style="--h:' + hue + '">'
      + '<div class="st-toprow"><span class="st-tag">' + esc(w.lv) + ' · ' + esc(w.pos) + '</span>'
      + '<span class="st-tag dim">' + dirLabel + '</span></div>'
      + qText
      + (needTr ? '<div class="st-trbar">这个词库的释义还是英文<button class="st-tr" id="stTr">🤖 一键全部译成中文</button></div>' : '')
      + '</div>';
    acts.innerHTML = '<div class="st-opts">' + STUDY.opts.map(function(o){
      return '<button class="st-opt" data-v="' + esc(o) + '">' + esc(o) + '</button>';
    }).join('') + '</div>';
    const spq = $('#stSpeak'); if(spq) spq.onclick = function(){ speak(w.kana || w.w); };
    const trBtn = $('#stTr');
    if(trBtn) trBtn.onclick = function(ev){
      ev.stopPropagation();
      aiTranslateLibs(null).then(function(){ STUDY.opts = null; if(STUDY.on) renderStudy(); });
    };
    const answer = ansText;
    acts.querySelectorAll('.st-opt').forEach(function(b){
      b.onclick = function(){
        if(STUDY.picked) return;
        STUDY.picked = b.dataset.v;
        const ok = b.dataset.v === answer;
        if(ok){ b.classList.add('right'); }
        else {
          b.classList.add('wrong');
          acts.querySelectorAll('.st-opt').forEach(function(x){ if(x.dataset.v === answer) x.classList.add('right'); });
        }
        gradeWord(w.id, ok ? 2 : 0);
        bump('r', 1);
        if(ok) STUDY.right++; else STUDY.wrong++;
        speak(w.kana || w.w);
        setTimeout(function(){ STUDY.idx++; STUDY.opts = null; STUDY.picked = null; STUDY.ai = ''; renderStudy(); }, ok ? 620 : 1300);
      };
    });
    return;
  }

  /* 拼写模式 */
  body.innerHTML = '<div class="st-card" style="--h:' + hue + '">'
    + '<div class="st-toprow"><span class="st-tag">' + esc(w.lv) + ' · ' + esc(w.pos) + '</span>'
    + '<span class="st-tag dim">写出读音</span></div>'
    + '<div class="st-mean" style="font-size:24px;margin-top:16px">' + esc(defText(w)) + '</div>'
    + '<div class="st-word small">' + esc(w.w) + '</div>'
    + '<div class="st-kana">' + esc((w.kana || '')[0] || '') + '… 共 ' + (w.kana || '').length + ' 个假名</div>'
    + '<input id="stInput" class="st-input" placeholder="ここに入力" autocomplete="off"></div>';
  acts.innerHTML = '<button class="btn ghost" id="stSkip">不会，看答案</button><button class="btn" id="stCheck">检查</button>';
  const inp = $('#stInput');
  const finishTyping = function(ok){
    if(!ok) toast('答案是「' + w.kana + '」'); else toast('✅ 正确');
    speak(w.kana);
    gradeWord(w.id, ok ? 2 : 0);
    bump('r', 1);
    if(ok) STUDY.right++; else STUDY.wrong++;
    setTimeout(function(){ STUDY.idx++; renderStudy(); }, ok ? 520 : 1100);
  };
  $('#stCheck').onclick = function(){ const v = (inp.value || '').trim(); if(!v) return; finishTyping(v === w.kana); };
  $('#stSkip').onclick = function(){ finishTyping(false); };
  try{ inp.focus(); }catch(e){}
  inp.onkeydown = function(e){ if(e.key === 'Enter') $('#stCheck').click(); };
}

if($('#stClose')) $('#stClose').onclick = closeStudy;

/* ============================================================
 *  五十音
 * ============================================================ */
let KSCRIPT = 'hira', KCAT = 'base';
let KQ = { q:null, ans:'', right:0, total:0, pool:[] };

$$('#kanaScriptSeg button').forEach(b=> b.onclick = ()=>{
  KSCRIPT = b.dataset.script;
  $$('#kanaScriptSeg button').forEach(x=>x.classList.toggle('on', x===b));
  renderKana();
});
$$('#kanaCatSeg button').forEach(b=> b.onclick = ()=>{
  KCAT = b.dataset.cat;
  $$('#kanaCatSeg button').forEach(x=>x.classList.toggle('on', x===b));
  renderKana();
});

function kanaRows(){
  const K = window.KANA;
  if(KCAT==='base') return KSCRIPT==='hira' ? K.hira : K.kata;
  if(KCAT==='daku') return KSCRIPT==='hira' ? K.dakuHira : K.dakuKata;
  return KSCRIPT==='hira' ? K.youonHira : K.youonKata;
}
function kanaPool(){
  const out=[]; kanaRows().forEach(r=> r.k.forEach((k,i)=>{ if(k) out.push({k, y:r.y[i]}); })); return out;
}

function renderKana(){
  const rows = kanaRows();
  $('#kanaGrid').innerHTML = rows.map(r=>{
    const cells = r.k.map((k,i)=>{
      if(!k) return `<div class="kana-cell blank"><b>·</b><small>&nbsp;</small></div>`;
      return `<div class="kana-cell" data-k="${esc(k)}" data-y="${esc(r.y[i])}"><b>${esc(k)}</b><small>${esc(r.y[i])}</small></div>`;
    }).join('');
    return `<div class="kana-row"><div class="kr-label">${esc(r.r)}</div>${cells}</div>`;
  }).join('');
  $$('#kanaGrid .kana-cell[data-k]').forEach(el=> el.onclick = ()=>{
    el.classList.add('hot');
    speak(el.dataset.k);
    const st = S.kana[el.dataset.k] || (S.kana[el.dataset.k]={r:0,w:0});
    st.r++; saveState();
    toast(el.dataset.k + ' → ' + el.dataset.y);
  });
}

function kqNew(){
  const pool = kanaPool();
  if(!pool.length) return;
  const item = pool[Math.floor(Math.random()*pool.length)];
  const opts = [item.y]; const used = {}; used[item.y] = 1;
  const others = shuffle(pool.filter(x=>x.k!==item.k));
  for(let i = 0; i < others.length && opts.length < 4; i++){
    if(!others[i].y || used[others[i].y]) continue;
    used[others[i].y] = 1; opts.push(others[i].y);
  }
  shuffle(opts);
  KQ.q = item; KQ.ans = item.y; KQ.opts = opts; KQ.picked = null;
  $('#kqQ').textContent = item.k;
  const box = $('#kqOpts');
  box.innerHTML = opts.map(o=>`<button data-v="${esc(o)}">${esc(o)}</button>`).join('');
  box.querySelectorAll('button').forEach(b=> b.onclick = ()=>{
    if(KQ.picked) return;
    KQ.picked = b.dataset.v;
    KQ.total++;
    const ok = KQ.picked===KQ.ans;
    if(ok){ KQ.right++; b.classList.add('on'); toast('✅ 正确'); }
    else{ toast('❌ 正确答案：'+KQ.ans); b.style.borderColor='var(--bad)'; b.style.color='var(--bad)';
          box.querySelectorAll('button').forEach(x=>{ if(x.dataset.v===KQ.ans) x.classList.add('on'); }); }
    const st = S.kana[KQ.q.k] || (S.kana[KQ.q.k]={r:0,w:0});
    if(ok) st.r++; else st.w++;
    saveState(); bump('k',1);
    $('#kqStat').textContent = `已答 ${KQ.total} 题 · 正确率 ${Math.round(KQ.right/KQ.total*100)}%`;
    speak(KQ.q.k);
    setTimeout(kqNew, ok?600:1200);
  });
}
$('#kqStart').onclick = ()=>{ KQ.right=0; KQ.total=0; $('#kqStat').textContent=''; kqNew(); };
$('#kqSpeak').onclick = ()=>{ if(KQ.q) speak(KQ.q.k); };

/* ============================================================
 *  语法学习模块（离线 JLPT N5→N1）
 *  浏览 / 搜索 / 收藏 / 卡片学习 / 语法测验 / AI 讲解
 * ============================================================ */
const GRAMMAR = (function(){
  const raw = Array.isArray(window.GRAMMAR_DATA) ? window.GRAMMAR_DATA : [];
  const seq = {};
  return raw.map(function(x, i){
    const lv = String(x.lv || 'N5').toUpperCase();
    seq[lv] = (seq[lv] || 0) + 1;
    return {
      id: x.id || ('g-' + lv.toLowerCase() + '-' + seq[lv]),
      i: i, lv: lv,
      g: x.g || '', mean: x.mean || '', conn: x.conn || '', note: x.note || '',
      ex: Array.isArray(x.ex) ? x.ex : []
    };
  });
})();
const GMAP = {}; GRAMMAR.forEach(function(x){ GMAP[x.id] = x; });
const G_LEVELS = ['N5','N4','N3','N2','N1','ALL'];
const G_FILTER_NAMES = { all:'全部', fav:'⭐ 收藏', todo:'未掌握', weak:'易错' };
let G_LV = 'N5';
let G_FILTER = 'all';
let G_KW = '';
let GSHEET = { id:null };
let GS = { on:false, mode:'learn', queue:[], idx:0, revealed:false, right:0, wrong:0, opts:null, picked:null, qdir:'w2m' };

function grec(id){ return (S.grammar && S.grammar.rec) ? S.grammar.rec[id] : undefined; }
function gEnsure(id){
  if(!S.grammar || typeof S.grammar !== 'object') S.grammar = { rec:{} };
  if(!S.grammar.rec || typeof S.grammar.rec !== 'object') S.grammar.rec = {};
  if(!S.grammar.rec[id]) S.grammar.rec[id] = { seen:0, state:0, reps:0, right:0, wrong:0, fav:false, last:0 };
  return S.grammar.rec[id];
}
function gLevelWords(lv){
  return lv === 'ALL' ? GRAMMAR.slice() : GRAMMAR.filter(function(x){ return x.lv === lv; });
}
function gMatch(x, kw){
  if(!kw) return true;
  const hay = (x.lv + ' ' + x.g + ' ' + x.mean + ' ' + x.conn + ' ' + x.note + ' ' + x.ex.map(function(e){ return e.join(' '); }).join(' ')).toLowerCase();
  return hay.indexOf(kw) >= 0;
}
function gFiltered(){
  const kw = G_KW.trim().toLowerCase();
  const base = kw ? GRAMMAR : gLevelWords(G_LV);
  return base.filter(function(x){
    if(!gMatch(x, kw)) return false;
    const r = grec(x.id) || {};
    if(G_FILTER === 'fav' && !r.fav) return false;
    if(G_FILTER === 'todo' && r.state === 2) return false;
    if(G_FILTER === 'weak' && !((r.wrong || 0) > 0)) return false;
    return true;
  });
}
function gBadge(r){
  if(!r || !r.seen) return '<span class="g-badge new">新</span>';
  if(r.state === 2) return '<span class="g-badge ok">已掌握</span>';
  if(r.state === 1) return '<span class="g-badge mid">学习中</span>';
  return '<span class="g-badge bad">需巩固</span>';
}
function gFavToggle(id){
  const r = gEnsure(id);
  r.fav = !r.fav;
  saveState();
  toast(r.fav ? '⭐ 已收藏该语法' : '已取消收藏');
  renderGrammar();
  if(GSHEET.id === id) renderGrammarSheet();
}
function renderGrammar(){
  if(!$('#view-grammar')) return;
  const all = GRAMMAR;
  const learned = all.filter(function(x){ const r = grec(x.id); return r && r.seen; }).length;
  const mastered = all.filter(function(x){ const r = grec(x.id); return r && r.state === 2; }).length;
  let right = 0, wrong = 0;
  all.forEach(function(x){ const r = grec(x.id); if(r){ right += r.right || 0; wrong += r.wrong || 0; } });
  const acc = (right + wrong) ? Math.round(right / (right + wrong) * 100) : 0;
  const pill = $('#gLvPill'); if(pill) pill.textContent = G_LV === 'ALL' ? '全部等级' : G_LV;
  const stats = $('#gStats');
  if(stats){
    stats.innerHTML = '<div class="gram-stat"><b>' + all.length + '</b><small>语法总量</small></div>'
      + '<div class="gram-stat"><b>' + learned + '</b><small>已学习</small></div>'
      + '<div class="gram-stat"><b>' + mastered + '</b><small>已掌握</small></div>'
      + '<div class="gram-stat"><b>' + (right + wrong ? acc + '%' : '—') + '</b><small>测验正确率</small></div>';
  }
  const lvc = $('#gLevelChips');
  if(lvc){
    lvc.innerHTML = G_LEVELS.map(function(l){
      const n = gLevelWords(l).length;
      return '<button data-glv="' + l + '" class="' + (G_LV === l ? 'on' : '') + '">' + (l === 'ALL' ? '全部' : l) + ' <small>' + n + '</small></button>';
    }).join('');
    lvc.querySelectorAll('button').forEach(function(b){
      b.onclick = function(){ G_LV = b.dataset.glv; renderGrammar(); };
    });
  }
  const fc = $('#gFilterChips');
  if(fc){
    fc.innerHTML = Object.keys(G_FILTER_NAMES).map(function(k){
      return '<button data-gf="' + k + '" class="' + (G_FILTER === k ? 'on' : '') + '">' + G_FILTER_NAMES[k] + '</button>';
    }).join('');
    fc.querySelectorAll('button').forEach(function(b){
      b.onclick = function(){ G_FILTER = b.dataset.gf; renderGrammar(); };
    });
  }
  const items = gFiltered();
  const cnt = $('#gCount');
  if(cnt) cnt.textContent = (G_KW.trim() ? '全部等级（搜索）' : (G_LV === 'ALL' ? '全部等级' : G_LV)) + ' · 共 ' + items.length + ' 个语法点'
    + (G_FILTER !== 'all' ? ' · ' + G_FILTER_NAMES[G_FILTER] : '')
    + (G_KW.trim() ? ' · 搜索「' + G_KW.trim() + '」' : '');
  const box = $('#gList');
  if(!box) return;
  if(!items.length){
    box.innerHTML = '<div class="card"><div class="empty">没有匹配的语法点，换个等级或筛选条件试试</div></div>';
    return;
  }
  box.innerHTML = items.map(function(x){
    const r = grec(x.id) || {};
    return '<div class="g-item" data-gid="' + esc(x.id) + '">'
      + '<span class="g-lv">' + esc(x.lv) + '</span>'
      + '<div class="g-main">'
      + '<div class="g-row-top"><span class="g-pattern-sm">' + esc(x.g) + '</span>' + gBadge(r) + '</div>'
      + '<div class="g-mean-sm">' + esc(x.mean) + '</div>'
      + '<div class="g-conn-sm">接续：' + esc(x.conn) + '</div>'
      + '</div>'
      + '<button class="g-star' + (r.fav ? ' on' : '') + '" data-gfav="' + esc(x.id) + '" aria-label="收藏">' + (r.fav ? '★' : '☆') + '</button>'
      + '</div>';
  }).join('');
  box.querySelectorAll('.g-item').forEach(function(el){
    el.onclick = function(){ openGrammarSheet(el.dataset.gid); };
  });
  box.querySelectorAll('[data-gfav]').forEach(function(b){
    b.onclick = function(ev){ ev.stopPropagation(); gFavToggle(b.dataset.gfav); };
  });
}

/* ---------- 语法详情弹层 ---------- */
function openGrammarSheet(id){
  const x = GMAP[id]; if(!x) return;
  GSHEET.id = id;
  const sh = $('#grammarSheet'); if(sh) sh.classList.remove('hidden');
  document.body.classList.add('sheet-open');
  renderGrammarSheet();
}
function closeGrammarSheet(){
  const sh = $('#grammarSheet'); if(sh) sh.classList.add('hidden');
  document.body.classList.remove('sheet-open');
  GSHEET.id = null;
  renderGrammar();
}
function renderGrammarSheet(){
  const x = GMAP[GSHEET.id]; if(!x) return;
  const r = grec(x.id) || {};
  const fav = !!r.fav;
  const fv = $('#gsFav'); if(fv) fv.textContent = fav ? '★' : '♡';
  const body = $('#gsBody'); if(!body) return;
  let h = '<div class="gs-head-row"><div class="gs-pattern">' + esc(x.g) + '</div><span class="gs-lv">' + esc(x.lv) + '</span></div>';
  h += '<div class="ws-tags"><span class="pill lv">' + esc(x.lv) + ' 语法</span>' + gBadge(r)
    + (r.seen ? '<span class="pill">学习 ' + (r.seen || 0) + ' 次</span>' : '') + '</div>';
  h += '<div class="ws-sec"><div class="ws-sec-t">释义</div><div class="ws-mean">' + esc(x.mean) + '</div></div>';
  h += '<div class="ws-sec"><div class="ws-sec-t">接续</div><div class="g-conn">' + esc(x.conn) + '</div></div>';
  h += '<div class="ws-sec"><div class="ws-sec-t">说明 / 易错点</div><div class="g-note">' + esc(x.note) + '</div></div>';
  h += '<div class="ws-sec"><div class="ws-sec-t">例句</div>' + x.ex.map(function(e, i){
    return '<div class="g-ex"><div class="g-ex-jp">' + esc(e[0])
      + '<button class="g-mini-say" data-gsay="' + i + '">🔊</button></div>'
      + '<div class="g-ex-cn">' + esc(e[1] || '') + '</div></div>';
  }).join('') + '</div>';
  if((r.right || 0) + (r.wrong || 0) > 0){
    h += '<div class="ws-sec"><div class="ws-sec-t">练习记录</div><div class="g-note">答对 ' + (r.right || 0) + ' 次 · 答错 ' + (r.wrong || 0) + ' 次</div></div>';
  }
  body.innerHTML = h;
  body.querySelectorAll('[data-gsay]').forEach(function(b){
    b.onclick = function(){ const e = x.ex[+b.dataset.gsay]; if(e) speak(e[0]); };
  });
  const mb = $('#gsMaster');
  if(mb){
    mb.textContent = (r.state === 2) ? '✓ 已掌握（点击取消）' : '✓ 标记已掌握';
    mb.onclick = function(){
      const rr = gEnsure(x.id);
      if(!rr.seen) rr.seen = 1;
      rr.state = (rr.state === 2) ? 1 : 2;
      rr.last = Date.now();
      saveState(); renderGrammarSheet(); renderGrammar();
      toast(rr.state === 2 ? '已标记为掌握' : '已取消掌握标记');
    };
  }
  const ab = $('#gsAI');
  if(ab){
    ab.onclick = function(){
      const prompt = '请讲解 JLPT ' + x.lv + ' 语法「' + x.g + '」（' + x.mean + '）。\n'
        + '请按以下结构用中文讲解：\n1. 接续形式与变形规则\n2. 核心含义与使用场景\n3. 易错点、常见误用\n4. 与近义语法的辨析\n5. 再给 3 个贴近 JLPT 考法的例句（带假名和中文翻译）。';
      closeGrammarSheet();
      askAI(prompt);
    };
  }
}
if($('#gsClose')) $('#gsClose').onclick = closeGrammarSheet;
if($('#gsFav')) $('#gsFav').onclick = function(){ if(GSHEET.id) gFavToggle(GSHEET.id); };
if($('#grammarSheet')) $('#grammarSheet').onclick = function(e){ if(e.target && e.target.id === 'grammarSheet') closeGrammarSheet(); };

/* ---------- 卡片学习 / 语法测验 ---------- */
function gQueueFor(mode){
  let pool = gFiltered();
  if(!pool.length){
    pool = gLevelWords(G_LV);
  }
  if(mode === 'quiz'){
    return shuffle(pool.slice()).slice(0, 12);
  }
  pool = pool.slice();
  pool.sort(function(a, b){
    const ra = grec(a.id) || {}, rb = grec(b.id) || {};
    return ((ra.state === 2 ? 2 : (ra.seen ? 1 : 0)) - (rb.state === 2 ? 2 : (rb.seen ? 1 : 0)));
  });
  return pool.slice(0, 15);
}
function gBuildOpts(x, dir){
  const ans = dir === 'w2m' ? x.mean : x.g;
  const used = {}; used[ans] = 1;
  const opts = [ans];
  let pool = shuffle(GRAMMAR.filter(function(y){ return y.id !== x.id && y.lv === x.lv; }).slice());
  if(pool.length < 3) pool = pool.concat(shuffle(GRAMMAR.filter(function(y){ return y.id !== x.id; }).slice()));
  for(let i = 0; i < pool.length && opts.length < 4; i++){
    const v = dir === 'w2m' ? pool[i].mean : pool[i].g;
    if(!v || used[v]) continue;
    used[v] = 1; opts.push(v);
  }
  return shuffle(opts);
}
function openGramStudy(mode){
  const q = gQueueFor(mode);
  if(!q.length){ toast('当前筛选下没有语法点，换个等级试试'); return; }
  GS = { on:true, mode:mode, queue:q, idx:0, revealed:false, right:0, wrong:0, opts:null, picked:null, qdir:'w2m' };
  const el = $('#gramStudy'); if(el) el.classList.remove('hidden');
  document.body.classList.add('studying');
  renderGramStudy();
}
function closeGramStudy(){
  GS.on = false;
  const el = $('#gramStudy'); if(el) el.classList.add('hidden');
  document.body.classList.remove('studying');
  renderGrammar();
}
if($('#gLearnBtn')) $('#gLearnBtn').onclick = function(){ openGramStudy('learn'); };
if($('#gQuizBtn')) $('#gQuizBtn').onclick = function(){ openGramStudy('quiz'); };
if($('#gSearch')) $('#gSearch').oninput = function(){ G_KW = this.value || ''; renderGrammar(); };
if($('#gstClose')) $('#gstClose').onclick = closeGramStudy;

function gradeGramLearn(x, g){
  const r = gEnsure(x.id);
  r.seen = (r.seen || 0) + 1;
  r.reps = (r.reps || 0) + 1;
  r.last = Date.now();
  if(g === 2){ r.state = 2; r.right = (r.right || 0) + 1; GS.right++; }
  else if(g === 1){ r.state = 1; GS.wrong++; }
  else { r.state = 0; r.wrong = (r.wrong || 0) + 1; GS.wrong++; }
  saveState();
  GS.idx++; GS.revealed = false; GS.opts = null; GS.picked = null;
  renderGramStudy();
}
function renderGramStudy(){
  const total = GS.queue.length;
  const doneN = Math.min(GS.idx, total);
  const bar = $('#gstBar'); if(bar) bar.style.width = (total ? Math.round(doneN / total * 100) : 0) + '%';
  const cnt = $('#gstCount'); if(cnt) cnt.textContent = (total ? Math.min(doneN + 1, total) : 0) + ' / ' + total;
  const modes = $('#gstModes');
  if(modes){
    modes.innerHTML = '<button class="stm' + (GS.mode === 'learn' ? ' on' : '') + '" data-gm="learn">📇 卡片学习</button>'
      + '<button class="stm' + (GS.mode === 'quiz' ? ' on' : '') + '" data-gm="quiz">🎯 语法测验</button>'
      + (GS.mode === 'quiz' ? '<span class="stm-sep"></span><button class="stm lang" id="gstDir">' + (GS.qdir === 'w2m' ? '看语法选释义' : '看释义选语法') + '</button>' : '')
      + '<span class="stm-sep"></span><span class="stm" style="pointer-events:none">' + (G_LV === 'ALL' ? '全部等级' : G_LV) + '</span>';
    modes.querySelectorAll('[data-gm]').forEach(function(b){
      b.onclick = function(){ if(GS.mode !== b.dataset.gm) openGramStudy(b.dataset.gm); };
    });
    const db = $('#gstDir');
    if(db) db.onclick = function(){ GS.qdir = GS.qdir === 'w2m' ? 'm2w' : 'w2m'; GS.opts = null; GS.picked = null; renderGramStudy(); };
  }
  const body = $('#gstBody'), acts = $('#gstActions');
  if(!body || !acts) return;

  if(GS.idx >= total){
    const acc = (GS.right + GS.wrong) ? Math.round(GS.right / (GS.right + GS.wrong) * 100) : 0;
    body.innerHTML = '<div class="st-card st-finish" style="--h:210">'
      + '<div class="st-finish-ico">' + (GS.mode === 'quiz' ? '🎯' : '🎉') + '</div>'
      + '<div class="st-finish-t">本轮完成 ' + total + ' 个语法点</div>'
      + '<div class="st-finish-s">' + (GS.mode === 'quiz'
          ? ('答对 ' + GS.right + ' · 答错 ' + GS.wrong + ' · 正确率 ' + acc + '%')
          : ('已掌握 ' + GS.right + ' · 需巩固 ' + GS.wrong)) + '</div></div>';
    acts.innerHTML = '<button class="btn ghost" id="gstAgain">再来一轮</button><button class="btn" id="gstDone">完成</button>';
    const ag = $('#gstAgain'); if(ag) ag.onclick = function(){
      const q = gQueueFor(GS.mode);
      if(!q.length){ toast('当前筛选下没有语法点'); return; }
      GS.queue = q; GS.idx = 0; GS.right = 0; GS.wrong = 0; GS.revealed = false; GS.opts = null; GS.picked = null;
      renderGramStudy();
    };
    const dn = $('#gstDone'); if(dn) dn.onclick = closeGramStudy;
    return;
  }

  const x = GS.queue[GS.idx];
  const r = grec(x.id) || {};
  const hue = (hueOf(x.g) + 200) % 360;

  if(GS.mode === 'learn'){
    let h = '<div class="st-card g-card" style="--h:' + hue + '">'
      + '<div class="st-toprow"><span class="st-tag">' + esc(x.lv) + ' 语法</span><span class="st-tag dim">' + (r.fav ? '★ 收藏' : (r.seen ? '第 ' + ((r.reps || 0) + 1) + ' 次' : '新语法')) + '</span></div>'
      + '<div class="g-pattern">' + esc(x.g) + '</div>';
    if(!GS.revealed){
      h += '<div class="g-front-tip">轻点卡片，查看释义 · 接续 · 例句</div></div>';
      body.innerHTML = h;
      const card = body.querySelector('.st-card');
      if(card) card.onclick = function(){ GS.revealed = true; renderGramStudy(); };
      acts.innerHTML = '<button class="btn" id="gstReveal">显示释义与例句</button>';
      const rv = $('#gstReveal'); if(rv) rv.onclick = function(){ GS.revealed = true; renderGramStudy(); };
      return;
    }
    h += '<div class="g-detail-box">'
      + '<div class="g-mean">' + esc(x.mean) + '</div>'
      + '<div class="g-row"><b>接续</b><span>' + esc(x.conn) + '</span></div>'
      + '<div class="g-row"><b>说明</b><span>' + esc(x.note) + '</span></div>'
      + '<div class="g-ex-title">例句</div>'
      + x.ex.map(function(e, i){
          return '<div class="g-ex"><div class="g-ex-jp">' + esc(e[0])
            + '<button class="g-mini-say" data-gsay="' + i + '">🔊</button></div>'
            + '<div class="g-ex-cn">' + esc(e[1] || '') + '</div></div>';
        }).join('')
      + '</div></div>';
    body.innerHTML = h;
    body.querySelectorAll('[data-gsay]').forEach(function(b){
      b.onclick = function(ev){ ev.stopPropagation(); const e = x.ex[+b.dataset.gsay]; if(e) speak(e[0]); };
    });
    acts.innerHTML = '<button class="gbtn g0" data-gg="0"><b>需巩固</b><small>加入易错</small></button>'
      + '<button class="gbtn g1" data-gg="1"><b>模糊</b><small>学习中</small></button>'
      + '<button class="gbtn g3" data-gg="2"><b>已掌握</b><small>完成</small></button>';
    acts.querySelectorAll('.gbtn').forEach(function(b){
      b.onclick = function(){ gradeGramLearn(x, +b.dataset.gg); };
    });
    return;
  }

  /* 语法测验 */
  const isW2M = GS.qdir === 'w2m';
  if(!GS.opts) GS.opts = gBuildOpts(x, GS.qdir);
  const ans = isW2M ? x.mean : x.g;
  body.innerHTML = '<div class="st-card g-card" style="--h:' + hue + '">'
    + '<div class="st-toprow"><span class="st-tag">' + esc(x.lv) + ' 语法测验</span><span class="st-tag dim">' + (isW2M ? '语法 → 释义' : '释义 → 语法') + '</span></div>'
    + (isW2M
        ? '<div class="g-pattern small">' + esc(x.g) + '</div><div class="g-kicker">选出正确的中文释义</div>'
        : '<div class="g-mean big">' + esc(x.mean) + '</div><div class="g-kicker">选出对应的语法形式</div>')
    + '</div>';
  acts.innerHTML = '<div class="st-opts">' + GS.opts.map(function(o){
    return '<button class="st-opt g-opt" data-gv="' + esc(o) + '">' + esc(o) + '</button>';
  }).join('') + '</div>';
  acts.querySelectorAll('.st-opt').forEach(function(b){
    b.onclick = function(){
      if(GS.picked) return;
      GS.picked = b.dataset.gv;
      const ok = GS.picked === ans;
      const rr = gEnsure(x.id);
      rr.seen = (rr.seen || 0) + 1; rr.reps = (rr.reps || 0) + 1; rr.last = Date.now();
      if(ok){ GS.right++; rr.right = (rr.right || 0) + 1; if(rr.state === 0) rr.state = 1; b.classList.add('right'); }
      else {
        GS.wrong++; rr.wrong = (rr.wrong || 0) + 1; rr.state = 0;
        b.classList.add('wrong');
        acts.querySelectorAll('.st-opt').forEach(function(el){ if(el.dataset.gv === ans) el.classList.add('right'); });
      }
      saveState();
      const session = GS;
      setTimeout(function(){
        if(!GS.on || GS !== session) return;
        GS.idx++; GS.opts = null; GS.picked = null; GS.revealed = false;
        renderGramStudy();
      }, ok ? 650 : 1400);
    };
  });
}

/* ============================================================
 *  词库中心：联网下载 / 自定义链接 / 粘贴导入 / AI 生成 + AI 翻译
 * ============================================================ */
const BASE_WORDS = WORDS.slice();   // 内置词库快照（用于重建）

/* ---------- 远程词表 ----------
   主源（中文 · 权威）：5mdld/anki-jlpt-decks「eggrolls JLPT 一万词」
      deck-source/notes.csv（TSV，约 6.6MB；N1–N5 约 10,600 词，据 2010–2025 真题整理）
      列：1 notetype / 2 deck（含等级，形如 ::1-N5）/ 4 表記 / 5 声调 / 6 词性 /
          7 かな / 8 中文释义(简) / 9 中文释义(繁) / 13 例句 / 15 例句中文
   备用（英文）：elzup/jlpt-word-list out/all.csv（表头 expression,reading,meaning,tags） */
const LIB_SRCS = {
  cn: {
    key: 'cn',
    name: 'eggrolls JLPT 一万词（中文 · 含例句/声调/频率）',
    urls: [
      'https://cdn.jsdelivr.net/gh/5mdld/anki-jlpt-decks@main/deck-source/notes.csv',
      'https://raw.githubusercontent.com/5mdld/anki-jlpt-decks/main/deck-source/notes.csv',
      'https://ghproxy.net/https://raw.githubusercontent.com/5mdld/anki-jlpt-decks/main/deck-source/notes.csv'
    ]
  },
  en: {
    key: 'en',
    name: 'elzup JLPT 词表（英文释义 · 备用）',
    urls: [
      'https://cdn.jsdelivr.net/gh/elzup/jlpt-word-list@master/out/all.csv',
      'https://raw.githubusercontent.com/elzup/jlpt-word-list/master/out/all.csv',
      'https://ghproxy.net/https://raw.githubusercontent.com/elzup/jlpt-word-list/master/out/all.csv'
    ]
  }
};
const LIB_LVS = ['N5','N4','N3','N2','N1'];
const LIB_NAME = { N5:'JLPT N5', N4:'JLPT N4', N3:'JLPT N3', N2:'JLPT N2', N1:'JLPT N1' };
const LIB_CACHE = {};      // { cn: 原文, en: 原文 } 内存缓存

/* ---------- 网络 ---------- */
function looksLikeHtml(s){
  const t = String(s || '').trim();
  return /^<!doctype|^<html|^<\?xml|^<head|^<body/i.test(t) || /<\/(html|body|head)>/i.test(t);
}
function looksLikeErrText(s){
  const t = String(s || '').trim();
  return /^404[:\s]|^Not Found|^Couldn't find|^Could not find|Bad Gateway|rate limit|^<!doctype|^<html/i.test(t.slice(0, 120));
}
/* 仅用于网络返回值的校验：太短 / HTML 错误页 / 典型报错文案 → 视为无效 */
function isErrBody(s){
  const t = String(s || '').trim();
  if(!t) return true;
  if(looksLikeHtml(t)) return true;
  if(looksLikeErrText(t)) return true;
  return false;
}
async function libFetchText(url){
  if(BRIDGE && BRIDGE.get){
    try{
      const r = JSON.parse(BRIDGE.get(url, JSON.stringify({})));
      if(r && r.ok && r.body && !isErrBody(r.body)) return r.body;
    }catch(e){}
  }
  try{
    const res = await fetch(url);
    if(res.ok){
      const txt = await res.text();
      if(txt && !isErrBody(txt)) return txt;
    }
  }catch(e){}
  return '';
}

/* ---------- 逐行 CSV（支持引号内逗号，例："principle, general rule"） ---------- */
function csvLine(line){
  const out = []; let cur = '', inQ = false;
  for(let i = 0; i < line.length; i++){
    const ch = line.charAt(i);
    if(inQ){
      if(ch === '"'){
        if(line.charAt(i + 1) === '"'){ cur += '"'; i++; }
        else inQ = false;
      } else cur += ch;
    } else {
      if(ch === '"') inQ = true;
      else if(ch === ','){ out.push(cur); cur = ''; }
      else cur += ch;
    }
  }
  out.push(cur);
  return out.map(function(x){ return x.trim(); });
}

const RE_W = /^(word|kanji|japanese|expression|term|vocab|単語|단어|headword|spelling|表記)$/i;
const RE_R = /^(kana|furigana|reading|yomi|hiragana|pronunciation|phonetic|音|読み|かな|ふりがな|カナ)$/i;
const RE_M = /^(meaning|meanings|english|translation|definition|def|gloss|chinese|意味|释义|中文|中文释义|中文意思|意思|日本語)$/i;
const RE_P = /^(pos|partofspeech|part_of_speech|type|品詞|词性)$/i;
const RE_L = /^(tags?|level|jlpt|grade|n[1-5]|等级|级别)$/i;

function cleanWord(w){ return String(w || '').replace(/^[\s\-\*•·]+/, '').replace(/^[0-9]+[.、)\]]\s*/, '').trim(); }

/* 从 tags / level 字段里认出等级：JLPT_5 → N5、JLPT_1 → N1、N3 → N3 */
function detectLv(s){
  const t = String(s || '').toUpperCase();
  let m = t.match(/JLPT[_\s-]?([1-5])/) || t.match(/\bN\s?([1-5])\b/) || t.match(/([1-5])\s?级/) || t.match(/([1-5])\s?級/);
  return m ? ('N' + m[1]) : '';
}

function normRow(out, seen, w, kana, mean, pos, lv){
  w = cleanWord(w);
  kana = String(kana || '').replace(/^[\s\-\*•·]+/, '').trim();
  if(!w || w.length > 24) return;
  mean = String(mean || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  pos = String(pos || '').trim() || '名';
  if(!kana && !mean) return;
  const key = w + '|' + kana;
  if(seen[key]) return;
  seen[key] = 1;
  out.push([w, kana, mean, pos, (lv || '').toUpperCase()]);
}

/* JSON 递归抽取：认 word / kana / meaning / level 等字段名 */
function harvest(node, out, seen, lv, depth){
  if(!node || depth > 6) return;
  if(Array.isArray(node)){
    if(node.length && Array.isArray(node[0]) && typeof node[0][0] === 'string'){
      node.forEach(function(r){ if(r.length >= 2) normRow(out, seen, r[0], r[1], r[2] || '', r[3] || '', lv); });
      return;
    }
    node.forEach(function(x){ harvest(x, out, seen, lv, depth + 1); });
    return;
  }
  if(typeof node === 'object'){
    const keys = Object.keys(node);
    const pick = function(re){ for(let i = 0; i < keys.length; i++){ if(re.test(keys[i])) return keys[i]; } return null; };
    const kw = pick(RE_W), kr = pick(RE_R), km = pick(RE_M), kp = pick(RE_P), kl = pick(RE_L);
    const str = function(k){
      const v = node[k];
      if(typeof v === 'string') return v;
      if(typeof v === 'number') return String(v);
      if(Array.isArray(v)) return v.filter(function(x){ return typeof x === 'string'; }).join('; ');
      if(v && typeof v === 'object') return String(v.en || v.value || v.text || '');
      return '';
    };
    if(kw && (kr || km)){
      normRow(out, seen, str(kw), kr ? str(kr) : '', km ? str(km) : '', kp ? str(kp) : '', kl ? detectLv(str(kl)) || lv : lv);
    }
    keys.forEach(function(k){
      const v = node[k];
      if(v && typeof v === 'object') harvest(v, out, seen, lv, depth + 1);
    });
  }
}

/* ---------- 万能解析：JSON / CSV（带表头） / 竖线文本 ---------- */
function libParse(text, lv, opts){
  opts = opts || {};
  const out = []; const seen = {};
  const t = String(text || '').replace(/^\uFEFF/, '').trim();
  if(!t || looksLikeHtml(t) || looksLikeErrText(t)) return out;

  /* 1) JSON */
  if(t.charAt(0) === '{' || t.charAt(0) === '['){
    try{
      const j = JSON.parse(t);
      harvest(j, out, seen, lv, 0);
      if(out.length) return out;
    }catch(e){}
  }

  /* 2) 逐行解析 */
  const lines = t.split(/\r?\n/).map(function(x){ return x.trim(); }).filter(Boolean);
  if(!lines.length) return out;

  /* 2a) 表头识别 */
  let idx = null;
  const first = lines[0];
  if(first.indexOf(',') > 0 || first.indexOf('|') > 0 || first.indexOf('\t') > 0){
    const sep = first.indexOf('|') > 0 ? '|' : (first.indexOf('\t') > 0 ? '\t' : ',');
    const head = sep === ',' ? csvLine(first) : first.split(sep).map(function(x){ return x.trim(); });
    const headL = head.map(function(h){ return h.toLowerCase(); });
    const find = function(re){ for(let i = 0; i < headL.length; i++){ if(re.test(headL[i])) return i; } return -1; };
    const iw = find(RE_W), ir = find(RE_R), im = find(RE_M), ip = find(RE_P), il = find(RE_L);
    if(iw >= 0 && (ir >= 0 || im >= 0)){
      idx = { sep:sep, w:iw, kana:ir, mean:im, pos:ip, lv:il };
      lines.shift();                       // 去掉表头行
    }
  }

  /* 2b) 逐行取字段 */
  for(let i = 0; i < lines.length; i++){
    const line = lines[i];
    if(!line || line.charAt(0) === '#') continue;

    let p;
    if(idx){
      p = idx.sep === ',' ? csvLine(line) : line.split(idx.sep).map(function(x){ return x.trim(); });
      const w = p[idx.w] || '';
      const kana = idx.kana >= 0 ? (p[idx.kana] || '') : '';
      const mean = idx.mean >= 0 ? (p[idx.mean] || '') : '';
      const pos = idx.pos >= 0 ? (p[idx.pos] || '') : '';
      const rowLv = idx.lv >= 0 ? (detectLv(p[idx.lv] || '') || lv) : lv;
      normRow(out, seen, w, kana, mean, pos, rowLv);
      continue;
    }

    /* 无表头：按分隔符猜 */
    if(line.indexOf('|') >= 0) p = line.split('|');
    else if(line.indexOf('\t') >= 0) p = line.split('\t');
    else if(line.indexOf(',') >= 0 && line.indexOf('，') < 0) p = csvLine(line);
    else continue;
    p = p.map(function(x){ return x.replace(/^"|"$/g, '').trim(); });
    if(p.length < 2) continue;
    if(/^[0-9]+$/.test(p[0])) continue;
    let pos = '';
    let mean = '';
    if(p.length >= 4){ mean = p[2]; pos = p[3]; }
    else if(p.length === 3){ mean = p[2]; }
    else { mean = p.slice(2).join(' '); }
    normRow(out, seen, p[0], p[1] || '', mean, pos, lv);
  }
  return out;
}

/* 解析结果按等级分组（用于 all.csv 一次性拆成 5 个库） */
function libParseGrouped(text){
  const rows = libParse(text, '', {});
  const g = {};
  rows.forEach(function(r){
    const lv = (r[4] || '').toUpperCase() || '自定义';
    (g[lv] = g[lv] || []).push([r[0], r[1], r[2], r[3]]);
  });
  return g;
}

/* ---------- eggrolls notes.csv（TSV）解析：中文释义 + 例句 + 声调 + 频率 ---------- */
function decodeEnt(str){
  return String(str || '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&#x27;/gi, "'")
    .replace(/&amp;/g, '&');
}
function stripHtml(str){
  return decodeEnt(String(str || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
}

/* 返回 [[w,kana,mean,pos,zh,ac,ex,ez,fq,lv], …] */
function parseEggrolls(text){
  const out = [];
  const seen = {};
  const lines = String(text || '').split('\n');
  for(let i = 0; i < lines.length; i++){
    const ln = lines[i];
    if(!ln || ln.charAt(0) === '#') continue;
    const p = ln.split('\t');
    if(p.length < 16) continue;
    const deck = p[1] || '';
    const m = deck.match(/-N([1-5])\b/) || deck.match(/N([1-5])/);
    if(!m) continue;                               // 非 JLPT 等级词（补充词）跳过
    const lv = 'N' + m[1];
    const w = stripHtml(p[3]);
    if(!w || w.length > 24) continue;
    const ac = stripHtml(p[4] || '');
    const pos = stripHtml(p[5] || '') || '名';
    const kana = stripHtml(p[6] || '');
    const zh = stripHtml(p[7] || p[8] || p[9] || '');
    if(!kana && !zh) continue;
    const ex = stripHtml(p[12] || '').slice(0, 120);
    const ez = stripHtml(p[14] || p[15] || '').slice(0, 100);
    const fm = deck.match(/-(高|中|低)频/) || String(p[38] || '').match(/(高|中|低)频/);
    const fq = fm ? fm[1] : '';
    const key = w + '|' + kana;
    if(seen[key]) continue;
    seen[key] = 1;
    out.push([w, kana, zh || '（无释义）', pos, zh, ac, ex, ez, fq, lv]);
  }
  return out;
}

function eggGrouped(text){
  const rows = parseEggrolls(text);
  const g = {};
  rows.forEach(function(r){
    const lv = r[9] || '自定义';
    (g[lv] = g[lv] || []).push(r.slice(0, 9));     // 去掉末尾的 lv 列（词库自带等级）
  });
  return g;
}

/* ---------- 词库应用 / 重建 ---------- */
function applyLibs(){
  Object.keys(S.libs || {}).forEach(function(id){
    const L = S.libs[id];
    (L.rows || []).forEach(function(row){
      const w = row[0], kana = row[1] || '', mean = row[2] || '', pos = row[3] || '名';
      if(!w) return;
      const key = w + '|' + kana;
      const zhRaw = (row[4] && !isLvTag(row[4])) ? String(row[4]).trim() : '';
      const zh = zhRaw || (hasCJK(mean) ? mean : '');
      const ac = row[5] || '', ex = row[6] || '', ez = row[7] || '', fq = row[8] || '';
      const old = WMAP[key];
      if(old){                                   // 已有词条：把缺的释义 / 声调 / 例句补上
        if(!old.zh && zh) old.zh = zh;
        if(!old.ac && ac) old.ac = ac;
        if(!old.ex && ex){ old.ex = ex; old.ez = ez; }
        if(!old.fq && fq) old.fq = fq;
        return;
      }
      const item = { i: WORDS.length, w: w, kana: kana, mean: mean, zh: zh, pos: pos,
                     ac: ac, ex: ex, ez: ez, fq: fq,
                     lv: (L.lv || '自定义').toUpperCase(), id: key, src: id };
      WORDS.push(item); WMAP[key] = item;
    });
  });
}

function rebuildWords(){
  WORDS.length = 0;
  BASE_WORDS.forEach(function(w, i){ w.i = i; WORDS.push(w); });
  Object.keys(WMAP).forEach(function(k){ delete WMAP[k]; });
  WORDS.forEach(function(w){ WMAP[w.id] = w; });
  applyLibs();
}

function libInstalled(id){ return (S.libs || {})[id]; }

/* ---------- 安装 / 删除 ---------- */
function isLvTag(v){ return /^(N[1-5]|自定义)$/i.test(String(v || '').trim()); }
function libNormRow(r){
  if(!Array.isArray(r)) return r;
  if(r.length >= 5 && isLvTag(r[4])) return r.slice(0, 4);
  return r;
}
function libInstall(id, name, lv, rows){
  let merged = (S.libs[id] && S.libs[id].rows) ? S.libs[id].rows.map(libNormRow) : [];
  rows = (rows || []).map(libNormRow);
  const S2 = {};
  merged.forEach(function(r){ S2[r[0] + '|' + r[1]] = 1; });
  rows.reduce && rows.forEach(function(r){
    const k = r[0] + '|' + r[1];
    if(!S2[k]){ S2[k] = 1; merged.push(r); }
    else {                       // 已存在：如果新数据带了中文释义而旧的没有，就补上
      for(let i2 = 0; i2 < merged.length; i2++){
        if(merged[i2][0] + '|' + merged[i2][1] === k && r[4] && !merged[i2][4]){ merged[i2][4] = r[4]; break; }
      }
    }
  });
  S.libs[id] = { name: name, lv: lv, at: Date.now(), rows: merged };
  saveState();
  rebuildWords();
  return merged.length;
}

function libRemove(id){
  if(!S.libs[id]) return;
  delete S.libs[id];
  saveState();
  rebuildWords();
  renderLib(); refreshHome(); renderVocab();
  toast('已删除该词库');
}

function libBtnBusy(sel, txt){
  const btns = document.querySelectorAll(sel);
  btns.forEach(function(b){ b.disabled = true; if(txt) b.textContent = txt; });
  return btns;
}

/* 取远程词表（多镜像重试，成功一次就内存缓存） */
async function libFetchSrc(key){
  const src = LIB_SRCS[key]; if(!src) return '';
  if(LIB_CACHE[key]) return LIB_CACHE[key];
  for(let i = 0; i < src.urls.length; i++){
    const txt = await libFetchText(src.urls[i]);
    if(txt && txt.length > (key === 'cn' ? 300 : 120)){ LIB_CACHE[key] = txt; return txt; }
  }
  return '';
}

/* 把原文解析成 { N5:[…], N4:[…], … } */
function libGroupOf(key, raw){
  if(key === 'cn') return eggGrouped(raw);
  return libParseGrouped(raw);
}

/* 下载单个等级 */
async function libDownloadLv(lv, key){
  key = key || 'cn';
  libBtnBusy('[data-lib="' + key + '-' + lv + '"]', '下载中…');
  const raw = await libFetchSrc(key);
  if(!raw){ delete LIB_CACHE[key]; renderLib(); toast('下载失败：3 个镜像都取不到（检查网络），可改用「AI 生成」或粘贴导入', 3600); return; }
  const g = libGroupOf(key, raw);
  const total = Object.keys(g).reduce(function(n, k){ return n + g[k].length; }, 0);
  if(!total){
    renderLib();
    toast('下载到 ' + raw.length + ' 字符但解析不出词条，首行：' + raw.slice(0, 60).replace(/\n/g, ' '), 4600);
    return;
  }
  const rows = g[lv] || [];
  if(!rows.length){
    renderLib();
    toast('文件解析成功（共 ' + total + ' 词），但没有 ' + lv + ' 级的词', 3200);
    return;
  }
  const id = (key === 'cn' ? 'jlpt-' : 'en-') + lv.toLowerCase();
  const nm = LIB_NAME[lv] + (key === 'cn' ? ' · 中文' : ' · 英文');
  const n = libInstall(id, nm, lv, rows);
  renderLib(); refreshHome(); renderVocab();
  toast('✅ ' + nm + ' 已入库 ' + n + ' 词' + (key === 'en' ? '（英文释义，可点「🤖 全部译完」）' : '（含例句/声调）'), 3200);
}

/* 一键把 N5→N1 全部入库 */
async function libDownloadAll(key){
  key = key || 'cn';
  libBtnBusy('[data-lib="' + key + '-ALL"]', '下载中…');
  const raw = await libFetchSrc(key);
  if(!raw){ delete LIB_CACHE[key]; renderLib(); toast('下载失败：3 个镜像都取不到（检查网络）', 3200); return; }
  const g = libGroupOf(key, raw);
  let sum = 0; const parts = [];
  LIB_LVS.forEach(function(lv){
    const rows = g[lv] || [];
    if(!rows.length) return;
    const id = (key === 'cn' ? 'jlpt-' : 'en-') + lv.toLowerCase();
    const nm = LIB_NAME[lv] + (key === 'cn' ? ' · 中文' : ' · 英文');
    libInstall(id, nm, lv, rows);
    sum += rows.length; parts.push(lv + ' ' + rows.length);
  });
  renderLib(); refreshHome(); renderVocab();
  if(!sum) return toast('解析不出词条，首行：' + raw.slice(0, 60).replace(/\n/g, ' '), 4200);
  toast('✅ 全部入库 ' + sum + ' 词（' + parts.join(' / ') + '）', 3800);
}

/* ---------- 自定义链接 / 粘贴 ---------- */
async function libImportUrl(){
  const url = ($('#libUrl').value || '').trim();
  const lv = $('#libUrlLv').value;
  if(!/^https?:/.test(url)) return toast('请输入 http(s) 开头的链接');
  toast('下载中…');
  const text = await libFetchText(url);
  if(!text) return toast('下载失败（网络或跨域）', 2800);
  const rows = libParse(text, lv).map(function(r){ return r.slice(0, 4); });
  if(!rows.length) return toast('解析不出词条（' + text.length + ' 字符）。首行：' + text.slice(0, 50).replace(/\n/g, ' '), 4600);
  const id = 'url-' + url.slice(-24).replace(/[^a-zA-Z0-9]/g, '');
  const n = libInstall(id, '自定义链接 · ' + lv, lv, rows);
  $('#libUrl').value = '';
  renderLib(); refreshHome(); renderVocab();
  toast('✅ 已导入 ' + n + ' 词');
}

function libImportPaste(){
  const text = ($('#libPaste').value || '').trim();
  const lv = $('#libPasteLv').value;
  if(!text) return toast('先粘贴内容');
  const rows = libParse(text, lv).map(function(r){ return r.slice(0, 4); });
  if(!rows.length) return toast('解析不出词条。支持：表記|かな|释义|词性 / CSV（带表头）/ JSON 数组', 3600);
  const n = libInstall('paste-' + String(lv).toLowerCase(), '粘贴导入 · ' + lv, lv, rows);
  $('#libPaste').value = '';
  renderLib(); refreshHome(); renderVocab();
  toast('✅ 已导入 ' + n + ' 词');
}

/* ---------- AI：生成词库 ---------- */
/* AI 生成词条的校验：必须「表記|かな|中文释义|词性」，且释义必须含中文、かな必须是假名 */
function validGenRow(r){
  if(!r || !r[0] || !r[1] || !r[2]) return false;
  if(!hasCJK(r[2])) return false;                              // 释义必须是中文
  if(!/[\u3040-\u30ff]/.test(r[1])) return false;              // かな必须是假名
  if(r[1].length > 14 || r[0].length > 16) return false;
  return true;
}

/* 归一化：去空格、去编号、词性收口 */
function cleanGenRow(r){
  const POS = /^(名|动1|动2|动3|形1|形2|副|连体|接续|惯用|感|叹|连体词|接头|接尾)$/;
  let w = String(r[0] || '').trim();
  let k = String(r[1] || '').trim();
  let m = String(r[2] || '').replace(/\s+/g, ' ').trim();
  let p = String(r[3] || '').trim();
  if(!POS.test(p)) p = '名';
  return [w, k, m, p];
}

/* 自检勘误：把刚生成的词表发回给 AI，让它逐条核对并给出修正表与说明 */
async function aiProofreadGen(rows, lv){
  const out = { rows: rows.slice(), fixed: 0, notes: [] };
  if(!rows.length) return out;
  const lines = rows.map(function(r, i){ return (i + 1) + '. ' + r[0] + '|' + r[1] + '|' + r[2] + '|' + r[3]; }).join('\n');
  const prompt = '下面是我刚生成的一份 JLPT ' + lv + ' 词汇表（格式：序号. 表記|かな|中文释义|词性），请逐条自检并勘误。\n'
    + '\n【逐条检查】\n'
    + '· 表記 写法是否规范（不要错字、不要多余中文）\n'
    + '· かな 读音是否正确完整（长音、促音、浊音；片假名词写平假名读音）\n'
    + '· 中文释义 是否准确、简洁、无英文、无日文\n'
    + '· 词性 是否正确（名 / 动1 / 动2 / 动3 / 形1 / 形2 / 副 / 连体 / 接续 / 惯用 / 感）\n'
    + '· 是否有重复词；是否难度贴合 JLPT ' + lv + '（太简单/太难的换成同级真正常考词）\n'
    + '\n【输出格式 必须严格遵守】\n'
    + '第一部分：用「## 勘误说明」开头，后面每条一行、以「- 」开头，写清改了什么，例如：\n'
    + '- 第3条 かな 错误：けんたい → けんてい\n'
    + '- 第7条 释义不准：修正为「…」\n'
    + '（若全部正确，只写一行：- 未发现错误）\n'
    + '第二部分：用「## 修正后的词表」开头，然后用 ``` 代码块给出**完整**的修正后词表，行数必须等于 ' + rows.length + '，每行「表記|かな|中文释义|词性」，不要编号、不要表头、不要英文。\n'
    + '\n【待检查词表】\n' + lines;
  const txt = await callAI([{ role:'system', content:'你是严谨的日汉词典校对编辑，负责 JLPT 词表勘误。只输出要求的两部分：勘误说明 + 修正后的词表。' }, { role:'user', content: prompt }], { stream:false });

  /* 抽取修正后的词表：优先代码块，其次整段解析 */
  let fixed = [];
  const fence = txt.match(/```(?:csv|tsv|text|markdown|md)?\s*([\s\S]*?)```/);
  if(fence) fixed = libParse(fence[1], lv);
  if(!fixed.length) fixed = libParse(txt, lv);
  fixed = fixed.filter(validGenRow).map(cleanGenRow);

  /* 抽取勘误说明 */
  const noteLines = txt.split(/\r?\n/).filter(function(ln){
    const t = ln.trim();
    return /^[-*•]\s+/.test(t) && t.indexOf('|') < 0 && t.length < 90;
  }).map(function(ln){ return ln.trim().replace(/^[-*•]\s+/, ''); });
  out.notes = noteLines.slice(0, 12);

  /* 合并：先按「表記」对齐，再按位置兜底；只有通过校验的修正才会覆盖 */
  const byWord = {};
  fixed.forEach(function(r){ if(!byWord[r[0]]) byWord[r[0]] = r; });
  const merged = [];
  const seen = {};
  for(let i = 0; i < rows.length; i++){
    const oldRow = rows[i];
    let cand = byWord[oldRow[0]] || (fixed.length === rows.length ? fixed[i] : null);
    let row = oldRow;
    if(cand && validGenRow(cand)){
      const changed = (cand[0] !== oldRow[0] || cand[1] !== oldRow[1] || cand[2] !== oldRow[2] || cand[3] !== oldRow[3]);
      if(changed){ row = cand; out.fixed++; }
    }
    const key = row[0] + '|' + row[1];
    if(seen[row[0]] || seen[key]) continue;      // 去重
    seen[row[0]] = 1; seen[key] = 1;
    merged.push(row);
  }
  /* 修正表里可能多出更好的词：补到尾部（不超过原数量） */
  fixed.forEach(function(r){
    if(merged.length >= rows.length) return;
    if(seen[r[0]]) return;
    seen[r[0]] = 1; merged.push(r); out.fixed++;
  });
  out.rows = merged;
  return out;
}

/* 一次性按用户数量生成 + 自检勘误 */
async function aiGenVocab(){
  const a = aiCfg();
  if(!a.model || (!a.key && !/localhost|127\.0\.0\.1/.test(a.base || ''))){
    toast('请先到「AI」页配置模型和 API Key'); switchView('ai'); return;
  }
  const lv = $('#libGenLv').value;
  let want = parseInt(($('#libGenN').value || '').trim(), 10);
  if(!want || want < 1) want = 20;
  if(want > 300) want = 300;
  $('#libGenN').value = want;
  const btn = $('#libGenGo');
  btn.disabled = true; btn.textContent = '生成中…';

  /* 已有同等级词表：避免撞词 */
  const knownSet = {};
  WORDS.filter(function(w){ return w.lv === lv; }).forEach(function(w){ knownSet[w.w] = 1; });
  const avoid = Object.keys(knownSet);

  let prompt = '你是 JLPT ' + lv + ' 命题老师。请一次性列出 ' + want + ' 个 JLPT ' + lv + ' 级别的高频日语单词。\n'
    + '\n【输出格式】每行一个词，严格用竖线分 4 列，不要编号、不要表头、不要 Markdown、不要解释、不要额外文字：\n'
    + '表記|かな|中文释义|词性\n'
    + '· 列1 表記：日语写法（汉字/假名/片假名，照常用写法）\n'
    + '· 列2 かな：完整平假名读音（片假名词也写平假名读音）\n'
    + '· 列3 中文释义：必须是简体中文，不许英文/日文/拼音；多个义项用「；」分隔，最长 14 字\n'
    + '· 列4 词性：只能用 名 / 动1 / 动2 / 动3 / 形1 / 形2 / 副 / 连体 / 接续 / 惯用 / 感\n'
    + '· 例：規制|きせい|限制；管制|名\n'
    + '· 必须一次性输出全部 ' + want + ' 行（行数必须等于 ' + want + '），不许省略、不许写「以下省略」。';
  if(avoid.length){
    prompt += '\n\n【我词库里已有的 ' + lv + ' 词（共 ' + avoid.length + ' 个，绝对不要重复）】\n' + avoid.slice(0, 200).join('、');
  }

  try{
    toast('AI 生成中：一次生成 ' + want + ' 个 ' + lv + ' 词…', 2000);
    const txt = await callAI([{ role:'system', content:'你是 JLPT 词汇专家，只输出「表記|かな|中文释义|词性」四列竖线格式的列表，一行一个词，中文释义一律用简体中文，严格按要求的行数输出。' }, { role:'user', content: prompt }], { stream:false });
    let rows = libParse(txt, lv);
    let rejected = 0;
    rows = rows.filter(function(r){
      if(validGenRow(r)) return true;
      rejected++; return false;
    }).map(cleanGenRow);

    /* 去重（和词库已有 / 彼此重复） */
    const seen = {};
    let got = [];
    rows.forEach(function(r){
      if(knownSet[r[0]] || seen[r[0]]) return;
      seen[r[0]] = 1; got.push(r);
    });
    if(!got.length) throw new Error('AI 返回的词条都不合格（释义需为中文、かな需为假名）');
    if(got.length > want) got = got.slice(0, want);

    /* 第二轮：自检勘误 */
    btn.textContent = '自检勘误中…';
    toast('AI 自检勘误中（核对读音 / 释义 / 词性 / 等级）…', 2200);
    let proof = { rows: got, fixed: 0, notes: [] };
    try{ proof = await aiProofreadGen(got, lv); }catch(e2){ proof.notes = ['（自检步骤失败：' + e2.message + '）']; }
    const finalRows = proof.rows.filter(validGenRow).map(cleanGenRow);

    const id = 'ai-' + String(lv).toLowerCase();
    const totalN = libInstall(id, 'AI 生成 · ' + lv, lv, finalRows);
    renderLib(); refreshHome(); renderVocab();
    toast('✅ 一次性生成 ' + got.length + ' 词 → 入库 ' + finalRows.length + ' 词（自检修正 ' + proof.fixed + ' 条' + (rejected ? ('，过滤 ' + rejected + ' 条不合格') : '') + '）', 3800);
    S.lastProof = { lv: lv, at: Date.now(), fixed: proof.fixed, notes: proof.notes || [], n: finalRows.length };
    saveState(); renderLib();
    if(proof.notes && proof.notes.length) console.log('AI 自检结果：\n' + proof.notes.join('\n'));
  }catch(e){
    toast('失败：' + e.message, 3600);
  }
  btn.disabled = false; btn.textContent = '🤖 让 AI 生成并入库';
}
/* 把词库里所有英文释义译成中文：能一次提交就一次提交完（不再 40 条一批），
   只有 prompt 太大（>11 万字符）或模型输出被截断时才自动续下一批 */
let TR_BUSY = false;
function pendingRows(ids){
  const list = ids && ids.length ? ids : Object.keys(S.libs || {});
  const items = [];
  list.forEach(function(id){
    const L = S.libs[id]; if(!L) return;
    (L.rows || []).forEach(function(r){
      if(r[2] && !(r[4] && !isLvTag(r[4])) && !hasCJK(r[2])) items.push({ r: r, id: id });
    });
  });
  return items;
}
function libTodoCount(ids){ return pendingRows(ids).length; }

async function aiTranslateLibs(ids){
  const a = aiCfg();
  if(!a.model || (!a.key && !/localhost|127\.0\.0\.1/.test(a.base || ''))){
    toast('请先到「AI」页配置模型和 API Key'); switchView('ai'); return 0;
  }
  if(TR_BUSY){ toast('正在翻译中，请稍等…'); return 0; }
  const first = pendingRows(ids);
  if(!first.length) { toast('这些词库的释义已经是中文了'); return 0; }
  const totalTodo = first.length;
  TR_BUSY = true;
  let done = 0, calls = 0, guard = 0;
  const MAX_CHARS = 110000;          // 单次 prompt 上限（约 3000 条），超过才拆分
  try{
    while(guard++ < 40){
      const items = pendingRows(ids);
      if(!items.length) break;
      /* 尽量一次装下全部 */
      const lines = [];
      let chars = 0, n = 0;
      for(let i = 0; i < items.length; i++){
        const r = items[i].r;
        const line = (i + 1) + '. ' + r[0] + ' = ' + String(r[2]).slice(0, 90);
        if(n > 0 && chars + line.length > MAX_CHARS) break;
        lines.push(line); chars += line.length + 1; n++;
      }
      toast('AI 翻译中：已完成 ' + done + ' / ' + totalTodo + '（本次提交 ' + n + ' 条）', 1600);
      const prompt = '你是日汉词典编辑。下面每行是一个日语单词和它的英文释义（格式「序号. 单词 = 英文释义」），请把英文释义译成简洁、自然、准确的简体中文。'
        + '\n\n【输出要求】\n'
        + '1. 每条只输出一行：「单词|中文释义」，也就是把等号后面的英文换成中文。\n'
        + '2. 行数、顺序必须与输入完全一致（共 ' + n + ' 行），不要漏行、不要多行、不要编号、不要表头、不要解释、不要 Markdown。\n'
        + '3. 中文释义不超过 14 个字；有多个义项时用「；」分隔，最多 3 个。\n'
        + '4. 译文里不要出现英文（专有名词、缩写除外）；不要只写词性；动词写「…」、形容词写「…的」。\n'
        + '5. 单词本身照抄输入（汉字/假名原样，不要转简体或改字）。\n\n' + lines.join('\n');
      const txt = await callAI([{ role: 'system', content: '你是日汉词典编辑，只输出「单词|中文释义」格式的列表，一行一条，不加任何多余文字。' }, { role: 'user', content: prompt }], { stream: false });
      calls++;
      /* 解析：按单词对齐；对不上时按行序兜底 */
      const map = {}; const arr = [];
      txt.split(/\r?\n/).forEach(function(ln){
        const t = ln.trim(); if(!t) return;
        const p = t.split('|');
        if(p.length < 2) return;
        const key = p[0].replace(/^[0-9]+[.、)\]\s]*/, '').trim();
        const val = p.slice(1).join('|').trim();
        if(!key || !val) return;
        if(!map[key]) map[key] = val;
        arr.push({ key: key, val: val });
      });
      let got = 0;
      for(let i = 0; i < n; i++){
        const r = items[i].r;
        let v = map[r[0]];
        if(!v && arr[i]) v = arr[i].val;
        if(v && !r[4]){ r[4] = String(v).replace(/\s+/g, ' ').slice(0, 30); got++; }
      }
      done += got;
      saveState(); rebuildWords(); renderLib(); renderVocab();
      if(got === 0) break;
    }
  }catch(e){
    toast('翻译中断：' + e.message + '（已译 ' + done + ' 条）', 3600);
  }
  TR_BUSY = false;
  saveState(); rebuildWords(); renderLib(); renderVocab();
  const left = pendingRows(ids).length;
  if(done > 0) toast('✅ 已翻译 ' + done + ' 条（' + calls + ' 次请求）' + (left ? ('，还剩 ' + left + ' 条，再点一次继续') : '，全部译完'), 3400);
  return done;
}

/* 单个词库入口（兼容旧调用） */
function aiTranslateLib(id){ return aiTranslateLibs([id]); }

/* ---------- 渲染词库页 ---------- */
function renderLib(){
  /* 统计 */
  const byLv = {};
  WORDS.forEach(function(w){ byLv[w.lv] = (byLv[w.lv] || 0) + 1; });
  const libN = WORDS.length - BASE_WORDS.length;
  const stats = $('#libStats');
  if(stats){
    stats.innerHTML = '<div class="lib-stat-row">'
      + '<div class="lib-stat"><b>' + WORDS.length + '</b><small>词库总量</small></div>'
      + '<div class="lib-stat"><b>' + BASE_WORDS.length + '</b><small>内置</small></div>'
      + '<div class="lib-stat"><b>' + libN + '</b><small>联网 / AI</small></div>'
      + '<div class="lib-stat"><b>' + (byLv[S.set.level] || 0) + '</b><small>当前等级 ' + S.set.level + '</small></div>'
      + '</div>'
      + '<div class="lib-lv">' + ['N5','N4','N3','N2','N1'].map(function(l){
          return '<span>' + l + ' <b>' + (byLv[l] || 0) + '</b></span>';
        }).join('') + '</div>';
  }

  /* 内置在线源 */
  const box = $('#libSources');
  if(box){
    const cnAny = LIB_LVS.some(function(lv){ return !!libInstalled('jlpt-' + lv.toLowerCase()); });
    let html = '<button class="btn lib-all" data-lib="cn-ALL">' + (cnAny ? '⬇ 更新全部中文词表（eggrolls N5→N1）' : '⬇ 一键下载中文词表（eggrolls JLPT 一万词 N5→N1）') + '</button>';
    html += LIB_LVS.map(function(lv){
      const id = 'jlpt-' + lv.toLowerCase();
      const L = libInstalled(id);
      const n = L ? (L.rows || []).length : 0;
      const ex = L ? ((L.rows || []).filter(function(r){ return r[6]; }).length) : 0;
      return '<div class="lib-item">'
        + '<div class="lib-ico">' + lv + '</div>'
        + '<div class="lib-info"><div class="lib-name">' + LIB_NAME[lv] + ' · 中文</div>'
        + '<div class="lib-desc">' + (L ? ('已入库 <b>' + n + '</b> 词' + (ex ? (' · ' + ex + ' 条带例句') : '') + ' · 可点「更新」重拉') : 'eggrolls JLPT 一万词（中文释义 + 例句 + 声调 + 高频标记）') + '</div></div>'
        + '<button class="btn tiny" data-lib="cn-' + lv + '">' + (L ? '更新' : '下载') + '</button>'
        + (L ? '<button class="btn tiny ghost" data-libdel="' + id + '">删除</button>' : '')
        + '</div>';
    }).join('');
    const enAny = LIB_LVS.some(function(lv){ return !!libInstalled('en-' + lv.toLowerCase()); });
    html += '<button class="btn ghost lib-all" data-lib="en-ALL" style="margin-top:6px">' + (enAny ? '⬇ 更新备用英文词表（elzup）' : '补充：下载 elzup 英文词表（备用，约 8000 词）') + '</button>';
    box.innerHTML = html;
    box.querySelectorAll('[data-lib]').forEach(function(b){
      b.onclick = function(){
        const v = b.dataset.lib;
        if(v === 'cn-ALL') return libDownloadAll('cn');
        if(v === 'en-ALL') return libDownloadAll('en');
        const p = v.split('-');
        libDownloadLv(p[1], p[0]);
      };
    });
    box.querySelectorAll('[data-libdel]').forEach(function(b){
      b.onclick = function(){ libRemove(b.dataset.libdel); };
    });
  }

  /* AI 自检勘误报告 */
  const proofBox = $('#libProof');
  if(proofBox){
    const P2 = S.lastProof;
    if(!P2){
      proofBox.innerHTML = '<div class="empty">还没有自检记录<br>用「AI 生成词库」后会在这里显示逐条勘误说明</div>';
    } else {
      const lines = ['### 🤖 AI 自检勘误 · ' + esc(P2.lv) + '（入库 ' + P2.n + ' 词，修正 ' + P2.fixed + ' 条）', ''];
      if(P2.notes && P2.notes.length){
        P2.notes.forEach(function(x){ lines.push('- ' + x); });
      } else {
        lines.push('- 未发现错误');
      }
      lines.push('', '（生成于 ' + new Date(P2.at).toLocaleString() + '）');
      proofBox.innerHTML = mdToHtml(lines.join('\n'));
    }
  }

  /* 已安装列表 */
  const inst = $('#libInstalled');
  if(inst){
    const ids = Object.keys(S.libs || {});
    if(!ids.length){
      inst.innerHTML = '<div class="empty">还没有联网词库<br>上面挑一个下载，或在下面粘贴 / 让 AI 生成</div>';
    } else {
      const todoAll = libTodoCount(ids);
      inst.innerHTML = (todoAll
          ? '<button class="btn lib-all" id="trAll">🤖 一键把全部词库译成中文（待译 ' + todoAll + ' 条）</button>'
          : '')
        + ids.map(function(id){
        const L = S.libs[id];
        const rows = L.rows || [];
        const en = rows.filter(function(r){ return r[2] && !(r[4] && !isLvTag(r[4])) && !hasCJK(r[2]); }).length;
        return '<div class="lib-inst">'
          + '<div class="lib-ico sm">' + esc(L.lv || '?') + '</div>'
          + '<div class="lib-info"><div class="lib-name">' + esc(L.name || id) + '</div>'
          + '<div class="lib-desc">' + rows.length + ' 词 · ' + new Date(L.at || Date.now()).toLocaleDateString()
          + (en ? (' · <b>' + en + '</b> 条未译成中文') : '') + '</div></div>'
          + (en ? '<button class="btn tiny ghost" data-libtr="' + id + '">🤖 全部译完</button>' : '')
          + '<button class="btn tiny ghost" data-libdel2="' + id + '">删除</button>'
          + '</div>';
      }).join('');
      const trAllBtn = inst.querySelector('#trAll');
      if(trAllBtn) trAllBtn.onclick = function(){ aiTranslateLibs(null); };
      inst.querySelectorAll('[data-libtr]').forEach(function(b){
        b.onclick = function(){ aiTranslateLibs([b.dataset.libtr]); };
      });
      inst.querySelectorAll('[data-libdel2]').forEach(function(b){
        b.onclick = function(){ libRemove(b.dataset.libdel2); };
      });
    }
  }
}

if($('#libUrlGo')) $('#libUrlGo').onclick = function(){ libImportUrl(); };
if($('#libPasteGo')) $('#libPasteGo').onclick = function(){ libImportPaste(); };
if($('#libGenGo')) $('#libGenGo').onclick = function(){ aiGenVocab(); };

/* ============================================================
 *  AI 助手
 * ============================================================ */
const AI_QUICK = [
  ['📖 讲解单词', '讲解我刚才答错的单词，给出例句和记忆方法'],
  ['🔍 は vs が', '详细讲解日语助词「は」和「が」的区别，给 5 组例句。'],
  ['🎯 出 5 道 N1 题', '请按 JLPT N1 难度出 5 道语法选择题（先不给答案）。'],
  ['📅 7 天计划', '按我当前的等级，给我排一份 7 天日语学习计划（含每天词汇量、语法点、练习方式）。'],
  ['🧠 助记法', '把下面这 10 个日语单词编成好记的联想/谐音记忆法：'],
  ['🌐 翻译练习', '把这句话翻译成日语并说明语感：我今天有点累，想早点回家。'],
  ['🗣 会话陪练', '我们开始日语会话练习，请你只用日语提问。'],
  ['📚 词库概况', '我现在的词库什么情况？各等级各有多少词、我已经学到哪了、有多少待复习？顺便给我接下来的学习建议。'],
  ['🧹 清空对话', '']
];

let chatBusy = false, abortCtrl = null;

function aiCfg(){ return S.set.ai; }
function isReasoningModel(m){
  return /^(o\d|o-|gpt-5)/i.test(m) || /reason/i.test(m);
}

function renderAI(){
  const a = aiCfg();
  // 快捷提问
  if($('#aiQuick')){
    $('#aiQuick').innerHTML = AI_QUICK.map((q,i)=>`<button data-i="${i}">${esc(q[0])}</button>`).join('');
    $$('#aiQuick button').forEach(b=> b.onclick = ()=>{
      const it = AI_QUICK[+b.dataset.i];
      if(!it[1]){ S.chat=[]; saveState(); renderChat(); return; }
      askAI(it[1]);
    });
  }
  // 徽标
  const model = a.model || '未选择模型';
  const tokens = a.maxTok==='unlimited' ? 'token 无限制' : ('max '+a.maxTok);
  const eff = a.effort==='none' ? '思考:关' : ('思考:'+a.effort);
  $('#aiBadges').innerHTML = `<span class="pill">${esc(model)}</span><span class="pill">${esc(eff)}</span>
     <span class="pill">${esc(tokens)}</span><span class="pill">${a.key?'Key ✓':'未填 Key'}</span>`;
  renderChat();
}

function fillAICfg(){
  const a = aiCfg();
  const sel = $('#aiProvider');
  sel.innerHTML = PROVIDERS.map(p=>`<option value="${p[0]}">${esc(p[1])}</option>`).join('');
  sel.value = a.provider || 'custom';
  $('#aiBase').value = a.base || '';
  $('#aiKey').value = a.key || '';
  $('#aiModelCustom').value = (a.models||[]).includes(a.model) ? '' : (a.model||'');
  $('#aiEffort').value = a.effort || 'medium';
  $('#aiMaxToken').value = String(a.maxTok);
  $('#aiTemp').value = a.temp;
  $('#aiTempVal').textContent = a.temp;
  $('#aiSys').value = a.sys || DEF_SYS;
  $('#aiStream').checked = !!a.stream;
  renderModelSelect();
  $('#aiPromptPresets').innerHTML = PROMPT_PRESETS.map((p,i)=>`<button data-i="${i}">${esc(p[0])}</button>`).join('');
  $$('#aiPromptPresets button').forEach(b=> b.onclick = ()=>{ $('#aiSys').value = PROMPT_PRESETS[+b.dataset.i][1]; toast('已载入预设提示词，记得点保存'); });
}
function renderModelSelect(){
  const a = aiCfg();
  const sel = $('#aiModel');
  const list = a.models||[];
  if(!list.length){ sel.innerHTML = `<option value="">（点击「获取最新」拉取模型列表）</option>`; sel.value=''; return; }
  const cur = a.model;
  sel.innerHTML = list.map(m=>`<option value="${esc(m)}" ${m===cur?'selected':''}>${esc(m)}</option>`).join('');
  if(cur) sel.value = cur;
}

/* 通过官方 /models 接口获取模型列表 */
async function fetchModels(){
  const base = ($('#aiBase').value||'').trim().replace(/\/$/,'');
  const key  = ($('#aiKey').value||'').trim();
  if(!base) return toast('请先填写 Base URL');
  toast('正在拉取模型列表…');
  const url = base + '/models';
  let ids = [];
  try{
    const res = await fetch(url, { headers: key? { 'Authorization':'Bearer '+key } : {} });
    if(!res.ok){ throw new Error('HTTP '+res.status+' '+(await res.text()).slice(0,160)); }
    const j = await res.json();
    const arr = j.data || j.models || j || [];
    ids = arr.map(x=> (typeof x==='string'? x : (x.id||x.name||x.model))).filter(Boolean);
  }catch(err){
    // 浏览器 CORS 受限时走原生桥接（/models 通常是 GET 接口）
    if(BRIDGE && BRIDGE.get){
      try{
        const r = JSON.parse(BRIDGE.get(url, JSON.stringify(key?{Authorization:'Bearer '+key}:{})));
        if(r.ok){
          const j = JSON.parse(r.body); const arr = j.data||j.models||j||[];
          ids = arr.map(x=> typeof x==='string'? x : (x.id||x.name||x.model)).filter(Boolean);
        }else throw new Error('HTTP '+r.status);
      }catch(e2){ return toast('获取失败：'+e2.message, 3000); }
    }else{
      return toast('获取失败：'+err.message, 3000);
    }
  }
  if(!ids.length) return toast('接口返回空列表（部分服务商不开放 /models）');

  // 排序：新旗舰模型优先
  const HOT = /(gpt-5|gpt-4\.5|gpt-4\.1|o4|o3|claude-(opus|sonnet)-4|gemini-2\.5|gemini-3|deepseek-(v3|r1)|qwen3|glm-4\.5|kimi-k2|grok-4)/i;
  ids.sort((x,y)=>{
    const hx = HOT.test(x)?0:1, hy = HOT.test(y)?0:1;
    if(hx!==hy) return hx-hy;
    return x<y?1:x>y?-1:0;
  });
  const a = aiCfg();
  a.models = ids; a.provider = $('#aiProvider').value; a.base = base; a.key = key;
  if(!a.model || !ids.includes(a.model)) a.model = ids[0];
  saveState(); renderModelSelect();
  $('#aiModel').value = a.model;
  toast(`已获取 ${ids.length} 个模型，默认选中 ${a.model}`, 2600);
  renderAI();
}

function saveAICfg(){
  const a = aiCfg();
  a.provider = $('#aiProvider').value;
  a.base = ($('#aiBase').value||'').trim().replace(/\/$/,'');
  a.key = ($('#aiKey').value||'').trim();
  const custom = ($('#aiModelCustom').value||'').trim();
  a.model = custom || $('#aiModel').value || '';
  a.effort = $('#aiEffort').value;
  a.maxTok = $('#aiMaxToken').value;
  const tv = parseFloat($('#aiTemp').value);
  a.temp = isNaN(tv) ? 0.7 : tv;
  a.sys = $('#aiSys').value || DEF_SYS;
  a.stream = $('#aiStream').checked;
  saveState(); renderAI(); toast('AI 配置已保存');
}

$('#aiCfgToggle').onclick = ()=>{
  const box = $('#aiCfg');
  box.classList.toggle('hidden');
  if(!box.classList.contains('hidden')) fillAICfg();
};
$('#aiProvider').onchange = ()=>{
  const p = PROVIDERS.find(x=>x[0]===$('#aiProvider').value);
  if(p && p[2]) $('#aiBase').value = p[2];
  const a = aiCfg(); a.models = []; a.provider = $('#aiProvider').value;
  saveState(); renderModelSelect();
};
$('#aiFetchModels').onclick = ()=> fetchModels();
$('#aiSave').onclick = ()=> saveAICfg();
$('#aiTemp').oninput = ()=> $('#aiTempVal').textContent = $('#aiTemp').value;
$('#aiTest').onclick = async ()=>{
  saveAICfg();
  const a = aiCfg();
  if(!a.key && !/localhost|127\.0\.0\.1/.test(a.base)) return toast('请先填写 API Key');
  if(!a.model) return toast('请先选择模型');
  toast('测试中…');
  try{
    const txt = await callAI([{role:'user',content:'回复两个字：正常'}], {maxTok:'512', effortTmp:'none'});
    toast('✅ 连接成功：'+txt.slice(0,40), 2600);
  }catch(e){ toast('❌ '+e.message, 3600); }
};

/* ---- 让 AI 读取词库与学习数据 ---- */
function libSnapshot(){
  const byLv = {};
  WORDS.forEach(function(w){ byLv[w.lv] = (byLv[w.lv] || 0) + 1; });
  const lv = S.set.level;
  const list = levelWords();
  const learned = list.filter(function(w){ return !!S.rec[w.id]; }).length;
  const due = list.filter(function(w){ const r = S.rec[w.id]; return r && r.due <= Date.now(); }).length;
  return { byLv: byLv, lv: lv, total: WORDS.length, lvTotal: list.length, learned: learned, due: due, today: dayRec() };
}

/* 拼一段「本机词库与学习数据」给 AI 当上下文 */
function libContext(userText){
  try{
    const st = libSnapshot();
    const t = String(userText || '');
    let s2 = '【本机词库与学习数据】（回答用户关于词库、进度、背单词的问题时可引用）\n';
    s2 += '词库总量 ' + st.total + ' 词；分级：' + Object.keys(st.byLv).map(function(k){ return k + ' ' + st.byLv[k]; }).join(' / ') + '\n';
    s2 += '当前学习等级 ' + st.lv + '：共 ' + st.lvTotal + ' 词，已学 ' + st.learned + '，待复习 ' + st.due
       + '；今日新学 ' + (st.today.n || 0) + '、复习 ' + (st.today.r || 0)
       + '；连续打卡 ' + (S.streak || 0) + ' 天\n';
    const libIds = Object.keys(S.libs || {});
    if(libIds.length){
      s2 += '联网 / AI 词库：' + libIds.map(function(id){
        const L2 = S.libs[id];
        return (L2.name || id) + '(' + (L2.rows || []).length + ' 词)';
      }).join('、') + '\n';
    }
    /* 与提问相关的词条（用户提到的词）+ 提到等级时的该级词表 + 当前等级样例 */
    const hits = [], seen = {};
    const push = function(w){
      if(!w || seen[w.id] || hits.length >= 40) return;
      seen[w.id] = 1; hits.push(w);
    };
    for(let i = 0; i < WORDS.length && hits.length < 16; i++){
      const w = WORDS[i];
      if(!w.w) continue;
      if(t.indexOf(w.w) >= 0 || (w.kana && t.indexOf(w.kana) >= 0)) push(w);
    }
    const lvM = t.match(/N([1-5])/i);
    if(lvM){
      WORDS.filter(function(w){ return w.lv === ('N' + lvM[1]); }).slice(0, 24).forEach(push);
    }
    levelWords().forEach(function(w){ if(hits.length < 34) push(w); });
    if(hits.length){
      s2 += '词库词条样例（表記|かな|释义|等级）：\n'
        + hits.map(function(w){ return w.w + '|' + w.kana + '|' + (w.zh || w.mean) + '|' + w.lv; }).join('\n');
    }
    return s2;
  }catch(e){ return ''; }
}

/* ---- 渲染：统一走 md.js（Markdown + LaTeX + Mermaid + 图表） ---- */
function mdToHtml(t){
  try{
    if(window.MDRender && typeof window.MDRender.render === 'function') return window.MDRender.render(t);
  }catch(e){ /* 渲染器异常 → 下面走兜底 */ }
  let s = esc(t);
  s = s.replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>');
  s = s.replace(/^#{1,6}\s*(.+)$/gm, '<div class="md-h">$1</div>');
  return s.replace(/\n/g, '<br>');
}

function renderChat(){
  const box = $('#aiChat');
  if(!S.chat.length){
    box.innerHTML = `<div class="msg sys">配置好 API Key 与模型后，向 AI 老师提问吧。<br>可以点上方快捷提问，或在单词卡上点「🤖 问 AI」。</div>`;
    return;
  }
  box.innerHTML = S.chat.map(m=>{
    if(m.role==='user') return `<div class="msg user">${esc(m.content)}</div>`;
    return `<div class="msg ai">${mdToHtml(m.content||'')}</div>`;
  }).join('');
  box.lastElementChild && box.lastElementChild.scrollIntoView({block:'end', behavior:'smooth'});
}

function buildBody(messages, opt){
  const a = aiCfg();
  const model = a.model || '';
  const op = opt||{};
  const body = { model, messages, stream: op.stream!==undefined? op.stream : !!a.stream };
  const maxTok = op.maxTok || a.maxTok;
  if(maxTok !== 'unlimited'){
    if(isReasoningModel(model)) body.max_completion_tokens = Number(maxTok);
    else body.max_tokens = Number(maxTok);
  }
  const eff = op.effortTmp || a.effort;
  if(eff && eff !== 'none'){
    body.reasoning_effort = eff;
    if(/claude|gemini|glm|qwen/i.test(model)) body.reasoning = { effort: eff };
  }
  if(!isReasoningModel(model)) body.temperature = a.temp;
  return body;
}
function aiHeaders(){
  const a = aiCfg();
  const h = { 'Content-Type':'application/json' };
  if(a.key) h['Authorization'] = 'Bearer '+a.key;
  if(/openrouter/.test(a.base)) { h['HTTP-Referer']='https://jpmaster.local'; h['X-Title']='JP Master'; }
  return h;
}
function aiEndpoint(){ return (aiCfg().base||'').replace(/\/$/,'') + '/chat/completions'; }

/* 统一调用（非流式） */
async function callAI(messages, opt){
  const a = aiCfg();
  const body = buildBody(messages, Object.assign({stream:false}, opt||{}));
  const url = aiEndpoint();
  try{
    const res = await fetch(url, { method:'POST', headers: aiHeaders(), body: JSON.stringify(body) });
    if(!res.ok) throw new Error('HTTP '+res.status+' '+ (await res.text()).slice(0,200));
    const j = await res.json();
    const m = j.choices && j.choices[0] && j.choices[0].message || {};
    return (m.content||m.reasoning_content||'').trim() || '（模型没有返回内容）';
  }catch(err){
    if(BRIDGE && BRIDGE.post){
      const r = JSON.parse(BRIDGE.post(url, JSON.stringify(aiHeaders()), JSON.stringify(body)));
      if(!r.ok) throw new Error('HTTP '+r.status+' '+(r.body||'').slice(0,160));
      const j = JSON.parse(r.body);
      const m = j.choices && j.choices[0] && j.choices[0].message || {};
      return (m.content||m.reasoning_content||'').trim() || '（模型没有返回内容）';
    }
    throw err;
  }
}

/* 流式聊天 */
async function sendChat(text){
  const a = aiCfg();
  if(!a.model) { toast('请先在模型配置里选择模型'); $('#aiCfg').classList.remove('hidden'); fillAICfg(); return; }
  if(!a.key && !/localhost|127\.0\.0\.1/.test(a.base)){ toast('请先填写 API Key'); $('#aiCfg').classList.remove('hidden'); fillAICfg(); return; }

  S.chat.push({ role:'user', content:text });
  if(S.chat.length>60) S.chat = S.chat.slice(-60);
  saveState();
  const aiMsg = { role:'assistant', content:'' };
  S.chat.push(aiMsg);
  renderChat();
  const box = $('#aiChat');
  const bubble = box.lastElementChild;

  const libCtx = libContext(text);
  const messages = [{ role:'system', content: a.sys||DEF_SYS }]
    .concat(libCtx ? [{ role:'system', content: libCtx }] : [])
    .concat(S.chat.slice(0,-2).slice(-12).map(m=>({role:m.role, content:m.content})))
    .concat([{ role:'user', content:text }]);

  chatBusy = true; $('#aiSend').disabled = true; $('#aiStop').classList.remove('hidden');
  abortCtrl = (typeof AbortController!=='undefined') ? new AbortController() : null;

  let lastPaint = 0, paintTimer = null;
  const paintNow = function(){
    lastPaint = Date.now();
    bubble.innerHTML = mdToHtml(aiMsg.content) + (chatBusy ? '<span class="thinking"> ▌</span>' : '');
    try{ box.lastElementChild && box.lastElementChild.scrollIntoView({block:'end'}); }catch(e){}
  };
  const paint = function(){
    var dt = Date.now() - lastPaint;
    if(dt > 120){ paintNow(); }
    else if(!paintTimer){ paintTimer = setTimeout(function(){ paintTimer = null; paintNow(); }, 130); }
  };

  try{
    if(a.stream && abortCtrl){
      const res = await fetch(aiEndpoint(), {
        method:'POST', headers: aiHeaders(), signal: abortCtrl.signal,
        body: JSON.stringify(buildBody(messages, {stream:true}))
      });
      if(!res.ok) throw new Error('HTTP '+res.status+' '+(await res.text()).slice(0,200));
      if(!res.body) throw new Error('no-stream-body');
      const reader = res.body.getReader(); const dec = new TextDecoder('utf-8');
      let buf = '';
      while(true){
        const {done, value} = await reader.read();
        if(done) break;
        buf += dec.decode(value, {stream:true});
        const lines = buf.split('\n'); buf = lines.pop()||'';
        for(const ln of lines){
          const s = ln.trim();
          if(!s.startsWith('data:')) continue;
          const payload = s.slice(5).trim();
          if(payload === '[DONE]') continue;
          try{
            const j = JSON.parse(payload);
            const d = j.choices && j.choices[0] && (j.choices[0].delta || j.choices[0].message);
            if(!d) continue;
            if(d.reasoning_content){ aiMsg.reasoning = (aiMsg.reasoning||'') + d.reasoning_content; }
            if(d.content){ aiMsg.content += d.content; paint(); }
          }catch(e){ /* 跳过不完整片段 */ }
        }
      }
      if(!aiMsg.content && aiMsg.reasoning) aiMsg.content = aiMsg.reasoning;
    }else{
      // 非流式（含浏览器 CORS 时走原生桥）
      const txt = await callAI(messages, {stream:false});
      aiMsg.content = txt; paint();
    }
    if(!aiMsg.content) aiMsg.content = '（空回复，可能是该模型需要关闭「无限制 token」或换用支持 chat/completions 的模型）';
  }catch(err){
    if(err.name==='AbortError'){ aiMsg.content += '\n\n（已停止）'; }
    else{
      // 流式失败时尝试降级为非流式/原生桥
      try{
        const txt = await callAI(messages, {stream:false});
        aiMsg.content = txt;
      }catch(e2){
        aiMsg.content = '❌ 请求失败：' + err.message +
          '\n\n排查建议：①检查 Base URL 是否以 /v1 结尾 ②API Key 是否有效 ③该服务商是否允许浏览器直连（CORS）④模型名是否存在。';
      }
    }
  }finally{
    chatBusy = false; $('#aiSend').disabled = false; $('#aiStop').classList.add('hidden');
    abortCtrl = null; saveState(); renderChat();
    const d = dayRec(); if(!d.a) { bump('a',1); }
  }
}

function askAI(prompt){
  switchView('ai');
  setTimeout(()=>{
    const a = aiCfg();
    if(!a.model || (!a.key && !/localhost|127\.0\.0\.1/.test(a.base))){
      $('#aiCfg').classList.remove('hidden'); fillAICfg();
      toast('请先配置 API Key 与模型');
      $('#aiInput').value = prompt;
      return;
    }
    sendChat(prompt);
  }, 120);
}

$('#aiSend').onclick = ()=>{
  const v = ($('#aiInput').value||'').trim();
  if(!v || chatBusy) return;
  $('#aiInput').value=''; $('#aiInput').style.height='auto';
  sendChat(v);
};
$('#aiStop').onclick = ()=>{ if(abortCtrl){ try{ abortCtrl.abort(); }catch(e){} } if(BRIDGE&&BRIDGE.stopSpeak){try{BRIDGE.stopSpeak();}catch(e){}} chatBusy=false; };
$('#aiInput').oninput = function(){ this.style.height='auto'; this.style.height = Math.min(120, this.scrollHeight)+'px'; };
$('#aiInput').onkeydown = e=>{ if(e.key==='Enter' && !e.shiftKey){ e.preventDefault(); $('#aiSend').click(); } };

/* ============================================================
 *  设置
 * ============================================================ */
function fillSettings(){
  $('#setGoal').value = S.set.goal;
  $('#setLevel').value = S.set.level==='ALL'?'N5':S.set.level;
  $('#setTheme').value = S.set.theme;
  $('#setTts').value = S.set.ttsMode || 'online';
  $('#setJlptDate').value = S.set.jlptDate || '';
  $('#setDefLang').value = (S.set.defLang === 'en') ? 'en' : 'zh';
  $('#setRate').value = S.set.rate;
  $('#setRateVal').textContent = S.set.rate;
  $('#aboutCount').textContent = WORDS.length;
}
$('#setRate').oninput = ()=> $('#setRateVal').textContent = $('#setRate').value;
$('#setTtsTest').onclick = ()=> speak('こんにちは。日本語を一緒に勉強しましょう。');
$('#setSave').onclick = ()=>{
  S.set.goal = Math.max(5, Math.min(200, parseInt($('#setGoal').value)||20));
  S.set.level = $('#setLevel').value;
  S.set.theme = $('#setTheme').value;
  S.set.ttsMode = $('#setTts').value;
  S.set.rate = parseFloat($('#setRate').value)||0.9;
  S.set.jlptDate = ($('#setJlptDate').value||'').trim();
  S.set.defLang = $('#setDefLang').value === 'en' ? 'en' : 'zh';
  applyTheme(); saveState(); renderLevelChips(); refreshHome(); toast('设置已保存');
};
/* ---------- 导出 / 导入（大词库不会卡死：默认不导出词条，异步生成 + 截断预览 + 原生剪贴板） ---------- */
let EXPORT_TEXT = '';
function buildExport(full){
  const o = {
    ver: S.ver, set: S.set, rec: S.rec, days: S.days, streak: S.streak, lastDay: S.lastDay,
    kana: S.kana, fav: S.fav, aic: S.aic, chat: S.chat, lastProof: S.lastProof, grammar: S.grammar
  };
  const libs = {};
  Object.keys(S.libs || {}).forEach(function(id){
    const L2 = S.libs[id];
    const m = { name: L2.name, lv: L2.lv, at: L2.at, n: (L2.rows || []).length };
    if(full) m.rows = L2.rows;
    libs[id] = m;
  });
  o.libs = libs;
  o._note = full ? '包含词库词条（完整导出）' : '默认导出不含词库词条，可在「词库」页重新下载';
  return o;
}

function copyOut(text){
  if(BRIDGE && BRIDGE.copyText){ try{ BRIDGE.copyText(text); return true; }catch(e){} }
  if(navigator.clipboard && navigator.clipboard.writeText){ try{ navigator.clipboard.writeText(text); return true; }catch(e){} }
  try{
    const tb = document.createElement('textarea');
    tb.value = text; tb.style.position = "fixed"; tb.style.opacity = "0";
    document.body.appendChild(tb); tb.select();
    const ok = document.execCommand ? document.execCommand("copy") : false;
    document.body.removeChild(tb);
    return !!ok;
  }catch(e){ return false; }
}

$('#btnExport').onclick = function(){
  const full = !!($('#ioFull') && $('#ioFull').checked);
  toast('正在整理数据…', 1200);
  setTimeout(function(){
    try{
      const t0 = Date.now();
      const json = JSON.stringify(buildExport(full));
      EXPORT_TEXT = json;
      const ta = $('#ioArea');
      const kb = Math.max(1, Math.round(json.length / 1024));
      if(json.length > 20000){
        ta.value = json.slice(0, 1200) + '\n…\n（预览已截断：完整数据共 ' + json.length + ' 字符 / ' + kb + ' KB，已复制到剪贴板；点「导入进度」会自动用完整数据）';
      } else {
        ta.value = json;
      }
      const copied = copyOut(json);
      toast('已导出 ' + kb + ' KB（' + (Date.now() - t0) + ' ms）' + (copied ? '，已复制到剪贴板' : '；复制失败，请勾选「含词库词条」后手动复制文本'), 3200);
    }catch(e){
      toast('导出失败：' + e.message, 3200);
    }
  }, 30);
};

$('#btnImport').onclick = function(){
  try{
    let txt = ($('#ioArea').value || '').trim();
    if(!txt) return toast('先粘贴要导入的 JSON');
    if(txt.indexOf('预览已截断') >= 0 && EXPORT_TEXT) txt = EXPORT_TEXT;   // 截断预览 → 用完整导出的数据
    const o = JSON.parse(txt);
    if(!o || typeof o !== 'object') throw new Error('格式错误');
    /* 词库：rows 缺省时保留本地已有的词条 */
    const oldLibs = S.libs || {};
    const merged = {};
    Object.keys(o.libs || {}).forEach(function(id){
      const src = o.libs[id];
      if(src.rows && src.rows.length){ merged[id] = { name: src.name, lv: src.lv, at: src.at || Date.now(), rows: src.rows }; }
      else if(oldLibs[id]){ merged[id] = oldLibs[id]; }
    });
    o.libs = merged;
    mergeState(o);
    rebuildWords();
    saveState(); applyTheme(); renderLevelChips(); renderKana(); renderLib(); refreshHome(); fillSettings(); renderAI(); renderVocab(); renderGrammar();
    toast('导入成功：' + WORDS.length + ' 词 / ' + Object.keys(S.rec).length + ' 条学习记录', 3000);
  }catch(e){ toast('导入失败：' + e.message, 3000); }
};
$('#btnReset').onclick = ()=>{
  if(!confirm('确定清空全部学习记录、设置与聊天记录？此操作不可恢复。')) return;
  localStorage.removeItem(LSKEY);
  S = JSON.parse(JSON.stringify(DEFAULT_STATE));
  rebuildWords(); renderLib(); renderVocab();
  applyTheme(); renderLevelChips(); refreshHome(); fillSettings(); renderAI(); renderKana(); renderGrammar();
  toast('已清空');
};
$('#btnAddVocab').onclick = function(){
  const text = ($('#customVocab').value || '').trim();
  if(!text) return toast('先粘贴词条（表記|かな|释义|词性|等级）');
  const byLv = {};
  text.split(/\r?\n/).forEach(function(line){
    const p = line.split('|');
    if(p.length < 3) return;
    const lv = ((p[4] || '自定义').trim().toUpperCase());
    (byLv[lv] = byLv[lv] || []).push([p[0].trim(), (p[1] || '').trim(), (p[2] || '').trim(), (p[3] || '名').trim()]);
  });
  let n = 0;
  const before = WORDS.length;
  Object.keys(byLv).forEach(function(lv){
    libInstall('manual-' + lv.toLowerCase(), '手动导入 · ' + lv, lv, byLv[lv]);
  });
  n = WORDS.length - before;
  if(n){ $('#customVocab').value = ''; toast('已导入 ' + n + ' 个词'); renderVocab(); renderLib(); refreshHome(); }
  else toast('没有可导入的新词（格式：表記|かな|释义|词性|等级）', 2600);
};

/* ---------------- 主题 ---------------- */
function applyTheme(){
  document.documentElement.setAttribute('data-theme', S.set.theme==='light'?'light':'dark');
  const m = document.querySelector('meta[name=theme-color]');
  if(m) m.setAttribute('content', S.set.theme==='light'?'#f4f6fa':'#0f1115');
}

/* ============================================================
 *  启动
 * ============================================================ */
let booted = false;
function boot(){
  if(booted) return; booted = true;
  loadState();
  applyTheme();
  // 新的一天重置连续天数判断
  if(S.lastDay && S.lastDay !== today()){
    const y = new Date(Date.now()-DAY);
    const ys = y.getFullYear()+'-'+pad(y.getMonth()+1)+'-'+pad(y.getDate());
    if(S.lastDay !== ys && S.streak) { S.streak = 0; saveState(); }
  }
  applyLibs();          // 把联网 / AI 词库并入词库
  renderLevelChips();
  renderKana();
  renderLib();
  renderAI();
  fillAICfg();
  refreshHome();
  renderGrammar();
  setVocabMode(MODE);
  switchView('home');
  console.log('JP Master ready ·', WORDS.length, 'words');
}
document.addEventListener('DOMContentLoaded', boot);
if(document.readyState!=='loading') boot();
