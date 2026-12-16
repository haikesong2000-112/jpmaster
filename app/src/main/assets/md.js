/* ============================================================
 *  md.js · 迷你 Markdown / LaTeX / Mermaid / 图表 渲染器（零依赖）
 *  暴露：window.MDRender = { render(text) -> html, latex, mermaid, chart }
 * ============================================================ */
(function(){
'use strict';

function esc(s){
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function attrEsc(s){ return esc(s).replace(/&amp;/g, '&'); }

/* ============================================================
 *  1) LaTeX 迷你渲染
 * ============================================================ */
var SYM = {
  'alpha':'α','beta':'β','gamma':'γ','delta':'δ','epsilon':'ε','varepsilon':'ε','zeta':'ζ','eta':'η',
  'theta':'θ','vartheta':'ϑ','iota':'ι','kappa':'κ','lambda':'λ','mu':'μ','nu':'ν','xi':'ξ','pi':'π',
  'rho':'ρ','sigma':'σ','tau':'τ','upsilon':'υ','phi':'φ','varphi':'φ','chi':'χ','psi':'ψ','omega':'ω',
  'Gamma':'Γ','Delta':'Δ','Theta':'Θ','Lambda':'Λ','Xi':'Ξ','Pi':'Π','Sigma':'Σ','Phi':'Φ','Psi':'Ψ','Omega':'Ω',
  'times':'×','cdot':'·','div':'÷','pm':'±','mp':'∓','ast':'∗','star':'⋆','bullet':'•','oplus':'⊕','otimes':'⊗',
  'le':'≤','leq':'≤','ge':'≥','geq':'≥','ne':'≠','neq':'≠','approx':'≈','equiv':'≡','sim':'∼','simeq':'≃',
  'propto':'∝','ll':'≪','gg':'≫','prec':'≺','succ':'≻','in':'∈','notin':'∉','ni':'∋',
  'to':'→','rightarrow':'→','leftarrow':'←','leftrightarrow':'↔','Rightarrow':'⇒','Leftarrow':'⇐',
  'Leftrightarrow':'⇔','mapsto':'↦','implies':'⇒','iff':'⇔','longrightarrow':'⟶','longleftarrow':'⟵',
  'uparrow':'↑','downarrow':'↓','updownarrow':'↕','nearrow':'↗','searrow':'↘',
  'infty':'∞','partial':'∂','nabla':'∇','forall':'∀','exists':'∃','nexists':'∄',
  'subset':'⊂','subseteq':'⊆','supset':'⊃','supseteq':'⊇','subsetneq':'⊊','cup':'∪','cap':'∩',
  'setminus':'∖','emptyset':'∅','varnothing':'∅','aleph':'ℵ',
  'sum':'∑','prod':'∏','coprod':'∐','int':'∫','iint':'∬','oint':'∮','sqrt':'√',
  'ldots':'…','dots':'…','cdots':'⋯','vdots':'⋮','ddots':'⋱','therefore':'∴','because':'∵',
  'angle':'∠','perp':'⊥','parallel':'∥','degree':'°','circ':'∘','prime':'′','hbar':'ℏ','ell':'ℓ',
  'quad':' ','qquad':'  ','space':' ','left':'','right':'','displaystyle':'','textstyle':'',
  'scriptstyle':'','limits':'','nolimits':'','bigl':'','bigr':'','Bigl':'','Bigr':'','biggl':'','biggr':'',
  'Biggl':'','Biggr':'','big':'','Big':'','bigg':'','Bigg':'','!':'',';':' ','\\':'\n',
  '{':'{','}':'}','%':'%','$':'$','&':'&','#':'#','_':'_','|':'‖','langle':'⟨','rangle':'⟩',
  'lfloor':'⌊','rfloor':'⌋','lceil':'⌈','rceil':'⌉','models':'⊨','vdash':'⊢','top':'⊤','bot':'⊥',
  'leftharpoonup':'↼','rightharpoonup':'⇀','not':'/', 'mid':'|', 'nmid':'∤'
};
var BB = { 'R':'ℝ','C':'ℂ','N':'ℕ','Q':'ℚ','Z':'ℤ','H':'ℍ','P':'ℙ','E':'𝔼','F':'𝔽' };

function readGroup(s, i){
  var n = s.length;
  while(i < n && (s.charAt(i) === ' ' || s.charAt(i) === '\n')) i++;
  if(s.charAt(i) === '{'){
    var depth = 0, start = i + 1, j = i;
    for(; j < n; j++){
      var c = s.charAt(j);
      if(c === '\\'){ j++; continue; }
      if(c === '{') depth++;
      else if(c === '}'){ depth--; if(depth === 0) return { txt: s.slice(start, j), i: j + 1 }; }
    }
    return { txt: s.slice(start), i: n };
  }
  if(s.charAt(i) === '\\'){
    var m = /^\\([a-zA-Z]+|.)/.exec(s.slice(i));
    if(m) return { txt: m[0], i: i + m[0].length };
  }
  return { txt: s.charAt(i), i: i + 1 };
}

function mapBB(t){
  var out = '';
  for(var i = 0; i < t.length; i++){
    var ch = t.charAt(i);
    out += BB[ch] || ch;
  }
  return out;
}

function envBlock(env, body){
  var rows = body.split(/\\\\/).map(function(r){ return r.trim(); }).filter(function(r){ return r !== ''; });
  var cells = rows.map(function(r){ return r.split('&').map(function(c){ return c.trim(); }); });
  var htmlRows = cells.map(function(cs){
    return cs.map(function(c){ return texParse(c, 0).html; }).join('<span class="lt-sep">,</span> ');
  }).join('<br>');
  if(env === 'cases'){
    return '<span class="lt-cases"><span class="lt-brace">{</span><span class="lt-cases-body">' + htmlRows + '</span></span>';
  }
  if(env === 'pmatrix' || env === 'bmatrix' || env === 'vmatrix' || env === 'matrix' || env === 'smallmatrix'){
    var open = '', close = '';
    if(env === 'pmatrix'){ open = '('; close = ')'; }
    if(env === 'bmatrix'){ open = '['; close = ']'; }
    if(env === 'vmatrix'){ open = '|'; close = '|'; }
    var trs = cells.map(function(cs){
      return '<tr>' + cs.map(function(c){ return '<td>' + texParse(c, 0).html + '</td>'; }).join('') + '</tr>';
    }).join('');
    return '<span class="lt-mat"><span class="lt-mat-br">' + open + '</span><table class="lt-mat-t">' + trs + '</table><span class="lt-mat-br">' + close + '</span></span>';
  }
  return '<span class="lt-aligned">' + htmlRows + '</span>';
}

function texParse(s, i){
  var out = '';
  var n = s.length;
  while(i < n){
    var c = s.charAt(i);
    if(c === '\\'){
      var m = /^\\([a-zA-Z]+|.)/.exec(s.slice(i));
      if(!m){ i++; continue; }
      var name = m[1];
      i += m[0].length;
      if(name === 'frac' || name === 'dfrac' || name === 'tfrac' || name === 'cfrac'){
        var a = readGroup(s, i); i = a.i;
        var b = readGroup(s, i); i = b.i;
        out += '<span class="lt-frac"><span class="lt-num">' + texParse(a.txt, 0).html + '</span><span class="lt-den">' + texParse(b.txt, 0).html + '</span></span>';
        continue;
      }
      if(name === 'sqrt'){
        var idx = null;
        if(s.charAt(i) === '['){
          var e = s.indexOf(']', i);
          if(e > 0){ idx = s.slice(i + 1, e); i = e + 1; }
        }
        var g = readGroup(s, i); i = g.i;
        out += '<span class="lt-sqrt">' + (idx ? '<sup class="lt-root">' + texParse(idx, 0).html + '</sup>' : '') +
               '<span class="lt-rad">√</span><span class="lt-rad-body">' + texParse(g.txt, 0).html + '</span></span>';
        continue;
      }
      if(name === 'text' || name === 'textrm' || name === 'textnormal' || name === 'mathrm' || name === 'mathbf' ||
         name === 'textbf' || name === 'boldsymbol' || name === 'bm' || name === 'operatorname' || name === 'mathcal' ||
         name === 'mathbb' || name === 'mathsf' || name === 'mathtt' || name === 'mathit' || name === 'textit'){
        var g2 = readGroup(s, i); i = g2.i;
        var t = g2.txt;
        if(name === 'mathbb') t = mapBB(t);
        var cls = (name === 'mathbf' || name === 'textbf' || name === 'boldsymbol' || name === 'bm') ? 'lt-b'
                : (name === 'text' || name === 'textrm' || name === 'textnormal' || name === 'textit') ? 'lt-t' : 'lt-rm';
        out += '<span class="' + cls + '">' + esc(t) + '</span>';
        continue;
      }
      if(name === 'hat' || name === 'bar' || name === 'vec' || name === 'tilde' || name === 'dot' || name === 'ddot' ||
         name === 'overline' || name === 'underline' || name === 'widehat' || name === 'widetilde'){
        var g3 = readGroup(s, i); i = g3.i;
        var h = texParse(g3.txt, 0).html;
        if(name === 'overline' || name === 'widehat') out += '<span class="lt-ovl">' + h + '</span>';
        else if(name === 'underline') out += '<span class="lt-udl">' + h + '</span>';
        else {
          var ac = ({ 'hat':'^', 'bar':'‾', 'vec':'⃗', 'tilde':'~', 'widetilde':'~', 'dot':'˙', 'ddot':'¨' })[name] || '';
          out += h + '<span class="lt-accent">' + ac + '</span>';
        }
        continue;
      }
      if(name === 'begin'){
        var gb = readGroup(s, i); i = gb.i;
        var env = gb.txt.trim();
        var endTag = '\\end{' + env + '}';
        var ePos = s.indexOf(endTag, i);
        var body = ePos >= 0 ? s.slice(i, ePos) : s.slice(i);
        i = ePos >= 0 ? ePos + endTag.length : n;
        out += envBlock(env, body);
        continue;
      }
      if(name === 'end'){ var ge = readGroup(s, i); i = ge.i; continue; }
      if(SYM[name] !== undefined){ out += esc(SYM[name]); continue; }
      out += '<span class="lt-rm">' + esc(name) + '</span>';
      continue;
    }
    if(c === '{'){ var g4 = readGroup(s, i); i = g4.i; out += texParse(g4.txt, 0).html; continue; }
    if(c === '^' || c === '_'){
      var tag = c === '^' ? 'sup' : 'sub';
      var nx = s.charAt(i + 1);
      var inner, ni;
      if(nx === '{'){ var g5 = readGroup(s, i + 1); inner = texParse(g5.txt, 0).html; ni = g5.i; }
      else if(nx === '\\'){ var g6 = readGroup(s, i + 1); inner = texParse(g6.txt, 0).html; ni = g6.i; }
      else { inner = esc(nx); ni = i + 2; }
      out += '<' + tag + '>' + inner + '</' + tag + '>';
      i = ni;
      continue;
    }
    if(c === '~'){ out += ' '; i++; continue; }
    if(c === '&'){ i++; continue; }
    out += esc(c);
    i++;
  }
  return { html: out, i: i };
}

function latex(expr, block){
  var src = String(expr == null ? '' : expr).trim();
  var inner;
  try { inner = texParse(src, 0).html; } catch(e){ inner = esc(src); }
  return block ? ('<div class="lt lt-block">' + inner + '</div>') : ('<span class="lt">' + inner + '</span>');
}

/* ============================================================
 *  2) Mermaid 迷你渲染（flowchart / sequenceDiagram / pie）
 * ============================================================ */
var SVG_ID = 0;

function textWidth(s, fs){
  var w = 0;
  for(var i = 0; i < s.length; i++){
    w += s.charCodeAt(i) > 255 ? fs : fs * 0.56;
  }
  return w;
}

var NODE_TOK = '@@TOK@@';

function shapeOf(raw){
  if(!raw) return null;
  var t = raw, shape = 'rect';
  if(/^\(\(.*\)\)$/.test(raw)){ shape = 'circle'; t = raw.slice(2, -2); }
  else if(/^\(\[.*\]\)$/.test(raw)){ shape = 'stadium'; t = raw.slice(2, -2); }
  else if(/^\[\[.*\]\]$/.test(raw)){ shape = 'sub'; t = raw.slice(2, -2); }
  else if(/^\{\{.*\}\}$/.test(raw)){ shape = 'hex'; t = raw.slice(2, -2); }
  else if(/^\[.*\]$/.test(raw)){ shape = 'rect'; t = raw.slice(1, -1); }
  else if(/^\(.*\)$/.test(raw)){ shape = 'round'; t = raw.slice(1, -1); }
  else if(/^\{.*\}$/.test(raw)){ shape = 'diamond'; t = raw.slice(1, -1); }
  else if(/^>.*\]$/.test(raw)){ shape = 'flag'; t = raw.slice(1, -1); }
  return { shape: shape, text: t.replace(/^"|"$/g, '').replace(/<br\s*\/?>/gi, ' ') };
}

function flowSvg(code){
  var lines = String(code || '').split(/\r?\n/);
  var dir = 'TD';
  var nodes = {}, order = [], edges = [];

  function ensure(id, rawShape){
    if(!nodes[id]){ nodes[id] = { text: id, shape: 'rect' }; order.push(id); }
    var s = shapeOf(rawShape);
    if(s){ nodes[id].shape = s.shape; nodes[id].text = s.text || id; }
  }

  for(var i = 0; i < lines.length; i++){
    var ln = lines[i].trim();
    if(!ln || ln.indexOf('%%') === 0) continue;
    var dm = /^(flowchart|graph)\s+(TD|TB|BT|RL|LR)/i.exec(ln);
    if(dm){ dir = dm[2].toUpperCase(); continue; }
    if(/^(flowchart|graph)/i.test(ln)) continue;
    if(/^(subgraph|end|classDef|class |style |linkStyle|click |direction)/i.test(ln)) continue;

    /* 处理 A -- text --> B 与 A -->|text| B */
    var label = '';
    var work = ln;
    var mid = /^(.+?)\s*--\s+([^->]+?)\s+-->\s*(.+)$/.exec(work);
    if(mid){ label = mid[2].trim(); work = mid[1] + ' --> ' + mid[3]; }
    var pipe = /\|([^|]*)\|/.exec(work);
    if(pipe){ if(!label) label = pipe[1].trim(); work = work.replace(pipe[0], ' '); }

    var em = /^\s*([^\s\[\]\(\)\{\}]+)\s*(\(\(.*?\)\)|\(\[.*?\]\)|\[\[.*?\]\]|\{\{.*?\}\}|\[.*?\]|\(.*?\)|\{.*?\}|>.*?\])?\s*(-->|---|-\.->|==>|-\.-|--x|--o)\s*([^\s\[\]\(\)\{\}]+)\s*(\(\(.*?\)\)|\(\[.*?\]\)|\[\[.*?\]\]|\{\{.*?\}\}|\[.*?\]|\(.*?\)|\{.*?\}|>.*?\])?\s*$/.exec(work);
    if(em){
      ensure(em[1], em[2]);
      ensure(em[4], em[5]);
      edges.push({ a: em[1], b: em[4], label: label, kind: em[3] });
      continue;
    }
    var nm = /^\s*([^\s\[\]\(\)\{\}]+)\s*(\(\(.*?\)\)|\(\[.*?\]\)|\[\[.*?\]\]|\{\{.*?\}\}|\[.*?\]|\(.*?\)|\{.*?\}|>.*?\])?\s*$/.exec(ln);
    if(nm && nm[1]) ensure(nm[1], nm[2]);
  }
  if(!order.length) return null;

  var LR = (dir === 'LR' || dir === 'RL');
  var BT = (dir === 'BT');

  var layer = {};
  order.forEach(function(id){ layer[id] = 0; });
  for(var it = 0; it < order.length + 2; it++){
    var changed = false;
    edges.forEach(function(e){
      if(layer[e.a] === undefined || layer[e.b] === undefined) return;
      if(layer[e.b] < layer[e.a] + 1){ layer[e.b] = layer[e.a] + 1; changed = true; }
    });
    if(!changed) break;
  }
  var maxL = 0;
  order.forEach(function(id){ if(layer[id] > maxL) maxL = layer[id]; });
  if(BT) order.forEach(function(id){ layer[id] = maxL - layer[id]; });

  var layers = [];
  for(var l = 0; l <= maxL; l++) layers.push([]);
  order.forEach(function(id){ layers[layer[id]].push(id); });

  var FS = 12, NH = 32, GAP_X = 24, GAP_Y = 44;
  var nw = {}, box = {}, pos = {};
  order.forEach(function(id){
    var t = nodes[id].text || id;
    var w = Math.max(56, textWidth(t, FS) + 26);
    if(nodes[id].shape === 'diamond') w += 26;
    nw[id] = w;
  });
  layers.forEach(function(ids, li){
    var y = 16 + li * (NH + GAP_Y);
    var x = 18 + (li % 2 === 0 ? 0 : 14);
    ids.forEach(function(id){
      var w = nw[id];
      if(LR) pos[id] = { x: 18 + li * 150, y: x };
      else pos[id] = { x: x, y: y };
      box[id] = { w: w, h: NH };
      x += w + GAP_X;
    });
  });

  var W = 0, H = 0;
  order.forEach(function(id){
    var p = pos[id], b = box[id];
    if(p.x + b.w > W) W = p.x + b.w;
    if(p.y + b.h > H) H = p.y + b.h;
  });
  W += 22; H += 22;

  var gid = 'fl' + (++SVG_ID);
  var svg = '<svg class="mm-svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg">';
  svg += '<defs><marker id="' + gid + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="currentColor" opacity=".75"></path></marker></defs>';

  edges.forEach(function(e){
    var pa = pos[e.a], pb = pos[e.b];
    if(!pa || !pb) return;
    var ba = box[e.a], bb = box[e.b];
    var x1, y1, x2, y2;
    if(LR){
      x1 = pa.x + ba.w; y1 = pa.y + ba.h / 2;
      x2 = pb.x; y2 = pb.y + bb.h / 2;
      if(pb.x <= pa.x){ x1 = pa.x; x2 = pb.x + bb.w; }
    } else {
      x1 = pa.x + ba.w / 2; y1 = pa.y + ba.h;
      x2 = pb.x + bb.w / 2; y2 = pb.y;
      if(pb.y <= pa.y){ y1 = pa.y; y2 = pb.y + bb.h; }
    }
    var dashed = (e.kind && e.kind.indexOf('.') >= 0) ? ' stroke-dasharray="5 4"' : '';
    var mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    var d = LR ? ('M' + x1 + ',' + y1 + ' C' + mx + ',' + y1 + ' ' + mx + ',' + y2 + ' ' + x2 + ',' + y2)
               : ('M' + x1 + ',' + y1 + ' C' + x1 + ',' + my + ' ' + x2 + ',' + my + ' ' + x2 + ',' + y2);
    svg += '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.4" opacity=".55"' + dashed + ' marker-end="url(#' + gid + ')"></path>';
    if(e.label){
      var lw = textWidth(e.label, 11) + 12;
      svg += '<rect x="' + (mx - lw / 2) + '" y="' + (my - 9) + '" width="' + lw + '" height="17" rx="5" fill="var(--card2)" opacity=".95"></rect>' +
             '<text x="' + mx + '" y="' + (my + 3) + '" text-anchor="middle" font-size="11" fill="currentColor" opacity=".85">' + esc(e.label) + '</text>';
    }
  });

  order.forEach(function(id){
    var p = pos[id], b = box[id], n = nodes[id];
    var t = n.text || id;
    if(t.length > 22) t = t.slice(0, 21) + '…';
    var shape = n.shape || 'rect';
    svg += '<g class="mm-node">';
    if(shape === 'diamond'){
      var cx = p.x + b.w / 2, cy = p.y + b.h / 2;
      svg += '<polygon points="' + cx + ',' + (cy - b.h / 2) + ' ' + (p.x + b.w) + ',' + cy + ' ' + cx + ',' + (cy + b.h / 2) + ' ' + p.x + ',' + cy + '" fill="var(--card2)" stroke="var(--acc)" stroke-width="1.3"></polygon>';
    } else if(shape === 'circle'){
      svg += '<ellipse cx="' + (p.x + b.w / 2) + '" cy="' + (p.y + b.h / 2) + '" rx="' + (b.w / 2) + '" ry="' + (b.h / 2) + '" fill="var(--card2)" stroke="var(--acc)" stroke-width="1.3"></ellipse>';
    } else if(shape === 'hex'){
      var w2 = b.w, cx2 = p.x + w2 / 2, cy2 = p.y + b.h / 2, k = 10;
      svg += '<polygon points="' + (p.x + k) + ',' + p.y + ' ' + (p.x + w2 - k) + ',' + p.y + ' ' + (p.x + w2) + ',' + cy2 + ' ' + (p.x + w2 - k) + ',' + (p.y + b.h) + ' ' + (p.x + k) + ',' + (p.y + b.h) + ' ' + p.x + ',' + cy2 + '" fill="var(--card2)" stroke="var(--acc)" stroke-width="1.3"></polygon>';
    } else {
      var rx = (shape === 'round' || shape === 'stadium') ? b.h / 2 : 7;
      svg += '<rect x="' + p.x + '" y="' + p.y + '" width="' + b.w + '" height="' + b.h + '" rx="' + rx + '" fill="var(--card2)" stroke="var(--acc)" stroke-width="1.3"></rect>';
    }
    svg += '<text x="' + (p.x + b.w / 2) + '" y="' + (p.y + b.h / 2 + 4) + '" text-anchor="middle" font-size="12" fill="var(--txt)">' + esc(t) + '</text></g>';
  });
  svg += '</svg>';
  return svg;
}

function seqSvg(code){
  var lines = String(code || '').split(/\r?\n/);
  var parts = [], pmap = {}, msgs = [];
  function addPart(id, name){
    if(!id) return;
    if(!pmap[id]){ pmap[id] = { id: id, name: name || id }; parts.push(pmap[id]); }
    else if(name) pmap[id].name = name;
  }
  for(var i = 0; i < lines.length; i++){
    var ln = lines[i].trim();
    if(!ln || ln.indexOf('%%') === 0) continue;
    if(/^sequenceDiagram/i.test(ln)) continue;
    var pm = /^(participant|actor)\s+([^\s]+)(?:\s+as\s+(.+))?$/.exec(ln);
    if(pm){ addPart(pm[2], pm[3] ? pm[3].trim() : pm[2]); continue; }
    var nm = /^Note\s+(over|left of|right of)\s+([^\s:]+)(?:\s*,\s*([^\s:]+))?\s*:\s*(.*)$/i.exec(ln);
    if(nm){ addPart(nm[2]); if(nm[3]) addPart(nm[3]); msgs.push({ type: 'note', a: nm[2], b: nm[3] || nm[2], text: nm[4] }); continue; }
    var mm = /^([^\s:\-]+)\s*(-->>|->>|-->|->|--x|-x|--\)|-\))\s*([^\s:]+)\s*:\s*(.*)$/.exec(ln);
    if(mm){ addPart(mm[1]); addPart(mm[3]); msgs.push({ type: 'msg', a: mm[1], b: mm[3], text: mm[4], dashed: mm[2].indexOf('--') === 0 }); continue; }
  }
  if(!parts.length) return null;
  var COLW = 150, TOP = 18, BOXH = 26, ROWH = 42;
  var W = Math.max(300, parts.length * COLW);
  var H = TOP + BOXH + 26 + msgs.length * ROWH + 16;
  var cxOf = {};
  parts.forEach(function(p, idx){ cxOf[p.id] = 40 + idx * COLW + (COLW - 80) / 2; });

  var gid = 'sq' + (++SVG_ID);
  var svg = '<svg class="mm-svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg">';
  svg += '<defs><marker id="' + gid + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="currentColor" opacity=".8"></path></marker></defs>';

  parts.forEach(function(p){
    var cx = cxOf[p.id];
    var t = p.name.length > 12 ? p.name.slice(0, 11) + '…' : p.name;
    var w = Math.max(70, textWidth(t, 12) + 22);
    svg += '<rect x="' + (cx - w / 2) + '" y="' + TOP + '" width="' + w + '" height="' + BOXH + '" rx="7" fill="var(--card2)" stroke="var(--acc)" stroke-width="1.3"></rect>';
    svg += '<text x="' + cx + '" y="' + (TOP + 17) + '" text-anchor="middle" font-size="12" fill="var(--txt)">' + esc(t) + '</text>';
    svg += '<line x1="' + cx + '" y1="' + (TOP + BOXH) + '" x2="' + cx + '" y2="' + (H - 10) + '" stroke="currentColor" stroke-width="1" stroke-dasharray="4 5" opacity=".3"></line>';
  });

  msgs.forEach(function(m, idx){
    var y = TOP + BOXH + 30 + idx * ROWH;
    if(m.type === 'note'){
      var xa = cxOf[m.a], xb = cxOf[m.b];
      var l2 = Math.min(xa, xb) + 40, r2 = Math.max(xa, xb);
      var w2 = Math.max(120, textWidth(m.text, 11) + 24);
      var x2 = Math.max(6, (l2 + r2) / 2 - w2 / 2);
      var tx = m.text.length > 34 ? m.text.slice(0, 33) + '…' : m.text;
      svg += '<rect x="' + x2 + '" y="' + (y - 14) + '" width="' + w2 + '" height="22" rx="5" fill="rgba(240,180,41,.16)" stroke="rgba(240,180,41,.55)"></rect>';
      svg += '<text x="' + (x2 + w2 / 2) + '" y="' + (y + 1) + '" text-anchor="middle" font-size="11" fill="currentColor" opacity=".9">' + esc(tx) + '</text>';
      return;
    }
    var x1 = cxOf[m.a], x2b = cxOf[m.b];
    var d2 = x2b >= x1 ? 1 : -1;
    var xx1 = x1 + d2 * 8, xx2 = x2b - d2 * 8;
    svg += '<line x1="' + xx1 + '" y1="' + y + '" x2="' + xx2 + '" y2="' + y + '" stroke="currentColor" stroke-width="1.4" opacity=".7"' + (m.dashed ? ' stroke-dasharray="5 4"' : '') + ' marker-end="url(#' + gid + ')"></line>';
    var label = m.text || '';
    if(label.length > 26) label = label.slice(0, 25) + '…';
    svg += '<text x="' + ((x1 + x2b) / 2) + '" y="' + (y - 7) + '" text-anchor="middle" font-size="11.5" fill="currentColor" opacity=".9">' + esc(label) + '</text>';
  });
  svg += '</svg>';
  return svg;
}

function pieHtml(code){
  var title = '', items = [];
  String(code || '').split(/\r?\n/).forEach(function(ln){
    ln = ln.trim();
    if(!ln) return;
    var tm = /^pie\s+(?:showData\s+)?(?:title\s+)?(.*)$/i.exec(ln);
    if(tm){ title = tm[1] || title; return; }
    var m = /^"(.*?)"\s*:\s*([0-9.]+)/.exec(ln);
    if(m) items.push({ label: m[1], value: parseFloat(m[2]) });
  });
  if(!items.length) return null;
  return chartHtml({ type: 'pie', title: title, labels: items.map(function(x){ return x.label; }), values: items.map(function(x){ return x.value; }) });
}

function mermaid(code){
  var src = String(code || '').trim();
  var first = (src.split(/\r?\n/)[0] || '').trim();
  var out = null;
  try{
    if(/^(flowchart|graph)/i.test(first) || (/(-->|---|-\.->|==>)/.test(src) && !/^(sequence|pie)/i.test(first))) out = flowSvg(src);
    else if(/^sequenceDiagram/i.test(first)) out = seqSvg(src);
    else if(/^pie/i.test(first)) out = pieHtml(src);
  }catch(e){ out = null; }
  if(!out) return '<pre class="md-code"><code>' + esc(src) + '</code></pre>';
  return '<div class="mm-wrap">' + out + '</div>';
}

/* ============================================================
 *  3) 图表（bar / line / pie）
 * ============================================================ */
function chartHtml(cfg){
  if(!cfg || !cfg.type) return null;
  var labels = cfg.labels || (cfg.data || []).map(function(d){ return d.label; }) || [];
  var values = cfg.values || (cfg.data || []).map(function(d){ return d.value; }) || [];
  values = values.map(function(v){ return +v || 0; });
  if(!values.length) return null;
  var title = cfg.title ? '<div class="ch-title">' + esc(cfg.title) + '</div>' : '';
  var max = Math.max.apply(null, values);
  if(max <= 0) max = 1;

  if(cfg.type === 'pie'){
    var sum = values.reduce(function(a, b){ return a + b; }, 0) || 1;
    var colors = ['#4f8cff', '#ff5d73', '#ffb020', '#33c88a', '#a78bfa', '#22d3ee', '#f472b6', '#fb923c'];
    var acc = 0, stops = [];
    values.forEach(function(v, i){
      var from = acc / sum * 360, to = (acc + v) / sum * 360;
      stops.push(colors[i % colors.length] + ' ' + from.toFixed(1) + 'deg ' + to.toFixed(1) + 'deg');
      acc += v;
    });
    var legend = labels.map(function(l, i){
      return '<div class="ch-lg"><i style="background:' + colors[i % colors.length] + '"></i>' + esc(l) + ' <b>' + values[i] + '</b></div>';
    }).join('');
    return '<div class="ch-wrap">' + title +
      '<div class="ch-pie-row"><div class="ch-pie" style="background:conic-gradient(' + stops.join(',') + ')"><div class="ch-pie-hole"></div></div>' +
      '<div class="ch-legend">' + legend + '</div></div></div>';
  }

  if(cfg.type === 'line'){
    var W = 320, H = 150, PL = 28, PR = 10, PT = 16, PB = 24;
    var n = values.length;
    var stepX = n > 1 ? (W - PL - PR) / (n - 1) : 0;
    var pts = values.map(function(v, i){ return [PL + i * stepX, PT + (H - PT - PB) * (1 - v / max)]; });
    var poly = pts.map(function(p){ return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    var area = 'M' + PL + ',' + (H - PB) + ' L' + pts.map(function(p){ return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' L') + ' L' + (PL + (n - 1) * stepX).toFixed(1) + ',' + (H - PB) + ' Z';
    var dots = pts.map(function(p, i){
      return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3" fill="#4f8cff"></circle>' +
             '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] - 7).toFixed(1) + '" text-anchor="middle" font-size="9" fill="currentColor" opacity=".8">' + values[i] + '</text>';
    }).join('');
    var xlabels = labels.map(function(l, i){
      if(n > 6 && i % 2 === 1) return '';
      return '<text x="' + (PL + i * stepX).toFixed(1) + '" y="' + (H - 7) + '" text-anchor="middle" font-size="9" fill="currentColor" opacity=".65">' + esc(String(l).slice(0, 5)) + '</text>';
    }).join('');
    return '<div class="ch-wrap">' + title +
      '<svg class="ch-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none">' +
      '<line x1="' + PL + '" y1="' + (H - PB) + '" x2="' + (W - PR) + '" y2="' + (H - PB) + '" stroke="currentColor" opacity=".25"></line>' +
      '<line x1="' + PL + '" y1="' + PT + '" x2="' + PL + '" y2="' + (H - PB) + '" stroke="currentColor" opacity=".25"></line>' +
      '<path d="' + area + '" fill="rgba(79,140,255,.14)"></path>' +
      '<polyline points="' + poly + '" fill="none" stroke="#4f8cff" stroke-width="2" stroke-linejoin="round"></polyline>' +
      dots + xlabels +
      '<text x="3" y="' + (PT + 8) + '" font-size="9" fill="currentColor" opacity=".6">' + max + '</text>' +
      '<text x="3" y="' + (H - PB) + '" font-size="9" fill="currentColor" opacity=".6">0</text>' +
      '</svg></div>';
  }

  var rows = values.map(function(v, i){
    var pct = Math.round(v / max * 100);
    return '<div class="ch-row"><span class="ch-lb">' + esc(labels[i] == null ? String(i + 1) : labels[i]) + '</span>' +
      '<span class="ch-track"><i style="width:' + pct + '%"></i></span>' +
      '<span class="ch-val">' + v + '</span></div>';
  }).join('');
  return '<div class="ch-wrap">' + title + '<div class="ch-bars">' + rows + '</div></div>';
}

function chart(code){
  var txt = String(code || '').trim();
  var cfg = null;
  try { cfg = JSON.parse(txt); } catch(e){ cfg = null; }
  if(!cfg){
    cfg = {};
    var labels = [], values = [];
    txt.split(/\r?\n/).forEach(function(ln){
      var m = /^([^=:]+)[=:]\s*(.+)$/.exec(ln.trim());
      if(!m) return;
      var k = m[1].trim().toLowerCase(), v = m[2].trim();
      if(k === 'type') cfg.type = v;
      else if(k === 'title') cfg.title = v;
      else { labels.push(m[1].trim()); values.push(parseFloat(v) || 0); }
    });
    cfg.labels = labels; cfg.values = values;
  }
  if(!cfg.type) cfg.type = 'bar';
  if(cfg.type === 'pie' && (cfg.data || []).length){
    cfg.labels = cfg.data.map(function(d){ return d.label; });
    cfg.values = cfg.data.map(function(d){ return d.value; });
  }
  var html = null;
  try { html = chartHtml(cfg); } catch(e){ html = null; }
  return html || ('<pre class="md-code"><code>' + esc(txt) + '</code></pre>');
}

/* ============================================================
 *  4) Markdown 主体
 * ============================================================ */
var BT = '\u0060';

function mdRender(src){
  var text = String(src == null ? '' : src).replace(/\r\n?/g, '\n');

  /* 1) 抽出围栏代码块 */
  var blocks = [];
  function stash(html){ blocks.push(html); return '\u0000B' + (blocks.length - 1) + '\u0000'; }

  var fenceRe = new RegExp(BT + BT + BT + '([a-zA-Z0-9_+-]*)\\n([\\s\\S]*?)' + BT + BT + BT, 'g');
  text = text.replace(fenceRe, function(m, lang, body){
    var L = String(lang || '').toLowerCase();
    if(L === 'mermaid') return stash(mermaid(body));
    if(L === 'chart' || L === 'echarts' || L === 'chartjs') return stash(chart(body));
    if(L === 'latex' || L === 'tex' || L === 'math') return stash(latex(body, true));
    return stash('<pre class="md-code"><code>' + esc(body.replace(/\n$/, '')) + '</code></pre>');
  });
  var openRe = new RegExp(BT + BT + BT + '([a-zA-Z0-9_+-]*)\\n([\\s\\S]*)$');
  text = text.replace(openRe, function(m, lang, body){
    return stash('<pre class="md-code"><code>' + esc(body) + '</code></pre>');
  });

  /* 2) 块级公式 $$…$$ 与 \[…\] */
  text = text.replace(/\$\$([\s\S]*?)\$\$/g, function(m, e){ return stash(latex(e, true)); });
  text = text.replace(/\\\[([\s\S]*?)\\\]/g, function(m, e){ return stash(latex(e, true)); });

  /* 3) 转义 */
  text = esc(text);

  /* 4) 行内代码占位 */
  var icRe = new RegExp(BT + '([^' + BT + '\\n]+)' + BT, 'g');
  text = text.replace(icRe, function(m, c){ return stash('<code class="md-ic">' + c + '</code>'); });

  /* 5) 行内公式 $…$ 与 \(…\) */
  text = text.replace(/\$([^\$\n]+?)\$/g, function(m, e){ return latex(e, false); });
  text = text.replace(/\\\(([\s\S]*?)\\\)/g, function(m, e){ return latex(e, false); });

  /* 6) 图片 / 链接 */
  text = text.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, function(m, alt, url){
    return '<img class="md-img" src="' + attrEsc(url) + '" alt="' + attrEsc(alt) + '" referrerpolicy="no-referrer" onerror="this.remove()">';
  });
  text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, function(m, t, url){
    return '<a class="md-a" href="' + attrEsc(url) + '">' + t + '</a>';
  });

  /* 7) 强调 */
  text = text.replace(/\*\*\*([^*\n]+)\*\*\*/g, '<b><i>$1</i></b>');
  text = text.replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>');
  text = text.replace(/(^|[^\w*])\*([^*\n]+)\*(?![\w*])/g, '$1<i>$2</i>');
  text = text.replace(/__([^_\n]+)__/g, '<b>$1</b>');
  text = text.replace(/~~([^~\n]+)~~/g, '<s>$1</s>');

  /* 8) 逐行块级 */
  var lines = text.split('\n');
  var html = '';
  var i = 0;
  var listStack = [];
  var para = [];

  function flushPara(){
    if(!para.length) return;
    html += '<p class="md-p">' + para.join('<br>') + '</p>';
    para = [];
  }
  function closeLists(){
    while(listStack.length){ html += (listStack.pop() === 'ol' ? '</ol>' : '</ul>'); }
  }
  function splitRow(row){
    var r = row.trim().replace(/^\|/, '').replace(/\|$/, '');
    return r.split('|').map(function(c){ return c.trim(); });
  }

  while(i < lines.length){
    var raw = lines[i];
    var ln = raw.trim();

    if(!ln){ flushPara(); closeLists(); i++; continue; }

    /* 引用 */
    if(/^&gt;\s?/.test(ln)){
      flushPara(); closeLists();
      var q = [];
      while(i < lines.length && /^\s*&gt;\s?/.test(lines[i])){ q.push(lines[i].trim().replace(/^&gt;\s?/, '')); i++; }
      html += '<blockquote class="md-q">' + q.join('<br>') + '</blockquote>';
      continue;
    }

    /* 表格 */
    if(ln.indexOf('|') >= 0 && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(lines[i + 1])){
      flushPara(); closeLists();
      var head = splitRow(ln);
      var seps = splitRow(lines[i + 1]);
      var align = seps.map(function(c){
        if(/^:.*:$/.test(c)) return 'center';
        if(/:$/.test(c)) return 'right';
        return 'left';
      });
      i += 2;
      html += '<table class="md-table"><thead><tr>' + head.map(function(c, k){
        return '<th style="text-align:' + (align[k] || 'left') + '">' + c + '</th>';
      }).join('') + '</tr></thead><tbody>';
      while(i < lines.length && lines[i].trim() && lines[i].indexOf('|') >= 0){
        var cells = splitRow(lines[i]);
        html += '<tr>' + cells.map(function(c, k){
          return '<td style="text-align:' + (align[k] || 'left') + '">' + c + '</td>';
        }).join('') + '</tr>';
        i++;
      }
      html += '</tbody></table>';
      continue;
    }

    /* 标题 */
    var hm = /^(#{1,6})\s+(.*)$/.exec(ln);
    if(hm){
      flushPara(); closeLists();
      html += '<div class="md-h md-h' + hm[1].length + '">' + hm[2] + '</div>';
      i++; continue;
    }

    /* 分割线 */
    if(/^(\*\s*){3,}$|^(-{3,})$|^(_\s*){3,}$/.test(ln)){ flushPara(); closeLists(); html += '<hr class="md-hr">'; i++; continue; }

    /* 列表 */
    var lm = /^(\s*)([-*+]|\d+[.)、]|[①-⑳])\s+(.*)$/.exec(raw);
    if(lm){
      flushPara();
      var indent = lm[1].length;
      var isOl = /^\d/.test(lm[2]) || /^[①-⑳]/.test(lm[2]);
      var tag = isOl ? 'ol' : 'ul';
      var lvl = Math.floor(indent / 2) + 1;
      while(listStack.length > lvl){ html += (listStack.pop() === 'ol' ? '</ol>' : '</ul>'); }
      while(listStack.length < lvl){ html += '<' + tag + ' class="md-list">'; listStack.push(tag); }
      html += '<li>' + lm[3] + '</li>';
      i++; continue;
    }
    if(listStack.length && !/^\s/.test(raw)) closeLists();

    /* 占位块 */
    if(/^\u0000B\d+\u0000$/.test(ln)){ flushPara(); closeLists(); html += ln; i++; continue; }

    para.push(raw);
    i++;
  }
  flushPara(); closeLists();

  html = html.replace(/\u0000B(\d+)\u0000/g, function(m, k){ return blocks[+k] || ''; });
  return html;
}

window.MDRender = { render: mdRender, latex: latex, mermaid: mermaid, chart: chart, esc: esc };
})();
