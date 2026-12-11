/**
 * 工具：从 index.html 构建酒馆助手脚本版与 GitHub 热更新发版三件套（零依赖，仅使用 Node 内置模块）
 *
 *   node 工具-构建脚本版.js
 *
 * 产物：
 *   1. HYPNO-LINK_催眠模拟器.js          —— Shadow DOM 悬浮窗脚本本体（自带在线自更新）
 *   2. dist/HYPNO-LINK-<VERSION>.js      —— 按版本命名的发版本体（绕开 jsDelivr 7 天浏览器缓存）
 *   3. version.txt                       —— 多源热更新版本指针
 *   4. HYPNO-LINK脚本.json               —— 酒馆助手 → 脚本库 → 导入直接选中，导入后请手动打开右侧开关
 */
'use strict';

const fs = require('fs');
const path = require('path');

const DIR = __dirname;
const SRC = path.join(DIR, 'index.html');
const OUT_JS = path.join(DIR, 'HYPNO-LINK_催眠模拟器.js');
const OUT_JSON = path.join(DIR, 'HYPNO-LINK脚本.json');
const DIST_DIR = path.join(DIR, 'dist');
const POINTER_FILE = path.join(DIR, 'version.txt');

const OWNER = 'fJForever';
const REPO = 'HYPNO-LINK';
const BRANCH = 'main';

const src = fs.readFileSync(SRC, 'utf8');
const verM = src.match(/var VERSION = '([^']+)'/);
const VERSION = verM ? verM[1] : '0.1.0';
const OUT_VERSIONED = path.join(DIST_DIR, 'HYPNO-LINK-' + VERSION + '.js');

/* ---------- 抽取 style / shell / script ---------- */
const styleM = src.match(/<style>([\s\S]*?)<\/style>/);
if (!styleM) throw new Error('未找到 <style> 区块');
const css = styleM[1];

const shellStart = src.indexOf('<div id="shell"');
const scriptAt = src.indexOf('<script>', shellStart);
if (shellStart < 0 || scriptAt < 0) throw new Error('未找到 #shell 区块');
let shell = src.slice(shellStart, scriptAt).trim();
if (!/<\/div>\s*$/.test(shell)) throw new Error('#shell 区块结尾异常');

let js = src.slice(scriptAt + '<script>'.length, src.lastIndexOf('</script>')).trim();
if (js.indexOf('</script>') !== -1) throw new Error('脚本内含未转义的 </script>');

/* ---------- 作用域改写（与 TOY·LINK 同一套酒馆助手 iframe 穿透方案） ---------- */
const RULES = [
  ['document.querySelectorAll(', 'ROOT.querySelectorAll('],
  ['document.querySelector(', 'ROOT.querySelector('],
  ['window.addEventListener(', 'ONWIN('],
  ['window.removeEventListener(', 'OFFWIN('],
  ['document.addEventListener(', 'ONDOC('],
  ['document.body.appendChild(ta);', 'MOUNT(ta);'],
  ['  var S = {', '  var S = HL_S = {'],
  ["('vibrate' in navigator)", "('vibrate' in NAV)"],
  ['navigator.vibrate(', 'NAV.vibrate('],
  ['window.AudioContext || window.webkitAudioContext', 'WIN.AudioContext || WIN.webkitAudioContext'],
  ["fitSaved === null ? (window.innerWidth < 860)", "fitSaved === null ? (viewport().w < 860)"]
];
RULES.forEach(function (r) { js = js.split(r[0]).join(r[1]); });

/* ---------- 8 项 MUST 构建自检 ---------- */
const MUST = [
  ['ROOT.querySelector(s);', '$ 定义替换'],
  ['ROOT.querySelectorAll(s)', '$$ 定义替换'],
  ["ONWIN('resize'", 'resize 双绑替换'],
  ["ONDOC('visibilitychange'", 'visibilitychange 替换'],
  ["'vibrate' in NAV", '振动检测替换'],
  ['NAV.vibrate(0)', '振动停止替换'],
  ['var S = HL_S = {', '状态暴露给悬浮球'],
  ['fitSaved === null ? (viewport().w < 860)', '首开全屏视口判断替换']
];
MUST.forEach(function (m) {
  if (js.indexOf(m[0]) === -1) throw new Error('构建自检失败（' + m[1] + '）：未命中 ' + m[0]);
});

/* ---------- 顶栏插入 ✕、底栏插入安全区「收起」 ---------- */
if (shell.indexOf('</header>') < 0) throw new Error('未找到 </header>');
shell = shell.replace(
  '</header>',
  '  <button class="bar-btn" id="btn-close" type="button" aria-label="收起面板">✕</button>\n  </header>'
);
if (shell.split('</nav>').length !== 2) throw new Error('</nav> 数量不为 1');
shell = shell.replace(
  '</nav>',
  '  <button class="tab" id="tab-hide" type="button" aria-label="收起面板"><b>⌄</b>收起</button>\n  </nav>'
);

const BALL_ID = '__hypnolink_ball__';
const HOST_ID = '__hypnolink_host__';
const BTN_NAME = 'HYPNO·LINK 催眠仪';

const EXTRA_CSS = [
  ':host{',
  '  position:fixed;inset:0;z-index:2147483001;display:block;color-scheme:light;',
  '  --bg:#fff5fa;--pink:#ff83bc;--pink-deep:#e5488f;--pink-soft:#ffe6f2;',
  '  --pink-a12:rgba(255,131,188,.12);--pink-a22:rgba(255,131,188,.22);--pink-a38:rgba(255,131,188,.38);--pink-a60:rgba(255,131,188,.60);',
  '  --card:rgba(255,255,255,.88);--card-2:rgba(255,244,250,.94);',
  '  --line:rgba(229,72,143,.22);--line-2:rgba(229,72,143,.42);',
  '  --acc:#a84ee0;--acc-a14:rgba(168,78,224,.14);--acc-a38:rgba(168,78,224,.38);',
  '  --danger:#df385a;--danger-a14:rgba(223,56,90,.14);--ok:#1fa66f;',
  '  --ink:#341526;--dim:#7c4a64;--dim-2:#a2748c;',
  '  --r:16px;--safe-t:env(safe-area-inset-top,0px);--safe-b:env(safe-area-inset-bottom,0px);',
  '  --font:"PingFang SC","HarmonyOS Sans SC","Hiragino Sans GB","Source Han Sans SC","Microsoft YaHei",system-ui,-apple-system,sans-serif;',
  '}',
  '#btn-close{display:none}'
].join('\n');

/* ---------- 悬浮球 SVG（经典粉白同心环 + 中心粉爱心） ---------- */
function HYPNO_BALL_SVG(u) {
  return '' +
  '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
  '<defs>' +
    '<filter id="' + u + 'Sh" x="-25%" y="-25%" width="150%" height="150%"><feDropShadow dx="0" dy="2" stdDeviation="2.2" flood-color="#7c1849" flood-opacity=".35"/></filter>' +
  '</defs>' +
  '<g filter="url(#' + u + 'Sh)">' +
    '<circle cx="32" cy="32" r="28" fill="#ffffff" stroke="#341526" stroke-width="2.6"/>' +
    '<circle cx="32" cy="32" r="23.5" fill="none" stroke="#ff83bc" stroke-width="4.5"/>' +
    '<circle cx="32" cy="32" r="15" fill="none" stroke="#ff83bc" stroke-width="4.5"/>' +
    '<circle cx="32" cy="32" r="9.5" fill="#ffffff" stroke="#341526" stroke-width="1.8"/>' +
    '<path d="M32 37.5 C28 34.4 25.4 31.8 25.4 29.2 A3.6 3.6 0 0 1 32 27.6 A3.6 3.6 0 0 1 38.6 29.2 C38.6 31.8 36 34.4 32 37.5 Z" fill="#e5488f"/>' +
  '</g>' +
  '</svg>';
}

/* ---------- 自更新模块（与 TOY·LINK 同一套多源指针 + 版本化本体 + 三重防变砖校验） ---------- */
function buildSelfUpdateBlock() {
  return [
    '  (function () {',
    '    var VERSION = "' + VERSION + '";',
    '    var UPD_POINTERS = [',
    '      "https://fastly.jsdelivr.net/gh/' + OWNER + '/' + REPO + '@' + BRANCH + '/version.txt",',
    '      "https://cdn.jsdelivr.net/gh/' + OWNER + '/' + REPO + '@' + BRANCH + '/version.txt",',
    '      "https://raw.githubusercontent.com/' + OWNER + '/' + REPO + '/' + BRANCH + '/version.txt"',
    '    ];',
    '    var UPD_BASES = [',
    '      "https://cdn.jsdelivr.net/gh/' + OWNER + '/' + REPO + '@' + BRANCH + '/dist/",',
    '      "https://fastly.jsdelivr.net/gh/' + OWNER + '/' + REPO + '@' + BRANCH + '/dist/",',
    '      "https://raw.githubusercontent.com/' + OWNER + '/' + REPO + '/' + BRANCH + '/dist/"',
    '    ];',
    '    function thai(name) {',
    '      try { if (typeof window[name] === "function") return window[name]; } catch (e) {}',
    '      try { if (typeof TavernHelper !== "undefined" && TavernHelper && typeof TavernHelper[name] === "function") return TavernHelper[name].bind(TavernHelper); } catch (e) {}',
    '      try { var p = window.parent; if (p && p !== window && p.TavernHelper && typeof p.TavernHelper[name] === "function") return p.TavernHelper[name].bind(p.TavernHelper); } catch (e) {}',
    '      return null;',
    '    }',
    '    function newerThan(mine, theirs) {',
    '      var a = String(mine).split(".").map(Number), b = String(theirs).split(".").map(Number);',
    '      for (var i = 0; i < 3; i++) { var x = a[i] || 0, y = b[i] || 0; if (y > x) return true; if (y < x) return false; }',
    '      return false;',
    '    }',
    '    function fetchText(url, ms) {',
    '      var ctl = (typeof AbortController !== "undefined") ? new AbortController() : null;',
    '      var timer = ctl ? setTimeout(function () { ctl.abort(); }, ms) : null;',
    '      return fetch(url, { cache: "no-store", signal: ctl ? ctl.signal : undefined }).then(function (r) {',
    '        if (timer) clearTimeout(timer);',
    '        if (!r.ok) throw new Error("HTTP " + r.status);',
    '        return r.text();',
    '      }, function (e) { if (timer) clearTimeout(timer); throw e; });',
    '    }',
    '    function myHandles() {',
    '      var ids = {}, names = {};',
    '      var idFn = thai("getScriptId"); if (idFn) { try { var s = idFn(); if (s) ids[s] = 1; } catch (e) {} }',
    '      var nmFn = thai("getScriptName"); if (nmFn) { try { var n = nmFn(); if (n) names[n] = 1; } catch (e) {} }',
    '      return { ids: ids, names: names, ok: Object.keys(ids).length > 0 || Object.keys(names).length > 0 };',
    '    }',
    '    function isMe(it, h) {',
    '      if (!it) return false;',
    '      if (h.ids[it.id]) return true;',
    '      return !!(h.names[it.name] && String(it.content || "").length > 5000);',
    '    }',
    '    function writeBackSelf(code, done) {',
    '      var upd = thai("updateScriptTreesWith"), trees = thai("getScriptTrees");',
    '      if (!upd || !trees) { done(false, "无脚本库管理接口"); return; }',
    '      var h = myHandles(); if (!h.ok) { done(false, "无法识别自身脚本 ID 或名称"); return; }',
    '      var scopes = ["global", "preset", "character"], i = 0;',
    '      (function nextScope() {',
    '        if (i >= scopes.length) { done(false, "三个作用域内均未找到自身"); return; }',
    '        var scope = scopes[i++], hit = false;',
    '        try {',
    '          var list = trees({ type: scope }) || [];',
    '          (function walk(a) {',
    '            for (var k = 0; k < a.length; k++) {',
    '              var it = a[k]; if (!it) continue;',
    '              if (it.type === "folder" && it.scripts) walk(it.scripts);',
    '              else if (isMe(it, h)) hit = true;',
    '            }',
    '          })(list);',
    '        } catch (e) {}',
    '        if (!hit) { nextScope(); return; }',
    '        try {',
    '          upd(function (script_trees) {',
    '            (function walk(a) {',
    '              if (!a || !a.length) return;',
    '              for (var k = 0; k < a.length; k++) {',
    '                var it = a[k]; if (!it) continue;',
    '                if (it.type === "folder" && it.scripts) walk(it.scripts);',
    '                else if (isMe(it, h)) it.content = code;',
    '              }',
    '            })(script_trees);',
    '            return script_trees;',
    '          }, { type: scope });',
    '          done(true, scope);',
    '        } catch (e) { done(false, "写回 " + scope + " 失败"); }',
    '      })();',
    '    }',
    '    function selfUpdate() {',
    '      console.log("[HYPNO·LINK] v" + VERSION + " 启动，检查在线更新…");',
    '      if (!thai("updateScriptTreesWith") || !thai("getScriptTrees")) return;',
    '      var best = "", pi = 0;',
    '      (function nextPointer() {',
    '        if (pi >= UPD_POINTERS.length) { afterPointer(); return; }',
    '        var u = UPD_POINTERS[pi++];',
    '        fetchText(u, 6000).then(function (txt) {',
    '          var v = String(txt || "").trim();',
    '          if (/^[0-9]+\\.[0-9]+\\.[0-9]+$/.test(v) && newerThan(best || "0.0.0", v)) best = v;',
    '          if (best && newerThan(VERSION, best)) { afterPointer(); return; }',
    '          nextPointer();',
    '        }, function (e) {',
    '          console.log("[HYPNO·LINK] 指针源失败 " + u + "：" + ((e && e.message) || e));',
    '          nextPointer();',
    '        });',
    '      })();',
    '      function afterPointer() {',
    '        var remote = best;',
    '        if (!remote) { console.log("[HYPNO·LINK] 未获取到版本指针，保持当前版本"); return; }',
    '        if (!newerThan(VERSION, remote)) { console.log("[HYPNO·LINK] 已是最新（线上 " + remote + "）"); return; }',
    '        console.log("[HYPNO·LINK] 发现新版 v" + remote + "（当前 v" + VERSION + "），准备更新");',
    '        var file = "HYPNO-LINK-" + remote + ".js", j = 0;',
    '        (function tryNext() {',
    '          if (j >= UPD_BASES.length) { console.log("[HYPNO·LINK] 所有更新源均不可达，保持当前版本"); return; }',
    '          var url = UPD_BASES[j++] + file;',
    '          fetchText(url, 15000).then(function (code) {',
    '            if (!code || code.length < 50000) throw new Error("内容异常 " + (code ? code.length : 0) + " 字符");',
    '            if (code.indexOf("function HYPNOLINK_BOOT") === -1 || code.indexOf("var VERSION = \'" + remote + "\'") === -1) {',
    '              throw new Error("取到的不是 v" + remote + " 本体");',
    '            }',
    '            try { new Function(code); } catch (e) {',
    '              var csp = (typeof EvalError !== "undefined" && e instanceof EvalError) || /Content Security Policy|unsafe-eval/i.test(String((e && e.message) || e));',
    '              if (!csp) throw new Error("v" + remote + " 语法校验失败：" + ((e && e.message) || e));',
    '            }',
    '            writeBackSelf(code, function (ok, where) {',
    '              if (ok) {',
    '                console.log("[HYPNO·LINK] 已写入脚本库（" + where + "），刷新页面生效");',
    '                try { toastr.info("HYPNO·LINK 已更新到 v" + remote + "，刷新页面生效", "HYPNO·LINK"); } catch (e) {}',
    '              } else { console.log("[HYPNO·LINK] 写回失败：" + where); }',
    '            });',
    '          }).catch(function (e) {',
    '            console.log("[HYPNO·LINK] 更新源失败 " + url + "：" + ((e && e.message) || e));',
    '            tryNext();',
    '          });',
    '        })();',
    '      }',
    '    }',
    '    try { selfUpdate(); } catch (e) {}',
    '  })();'
  ].join('\n');
}

function resolvePageStr() {
  return [
    '  function resolvePage() {',
    '    try { if (typeof $ === "function" && $("body").length) { var b = $("body")[0]; if (b && b.ownerDocument && b.ownerDocument.defaultView) return { doc: b.ownerDocument, win: b.ownerDocument.defaultView, via: "jq" }; } } catch (e) {}',
    '    try { if (window.parent && window.parent !== window && window.parent.document && window.parent.document.body) return { doc: window.parent.document, win: window.parent, via: "parent" }; } catch (e) {}',
    '    return { doc: document, win: window, via: "self" };',
    '  }'
  ].join('\n');
}

const body = [
  '/* ============================================================',
  ' * HYPNO·LINK 催眠操控仪 v' + VERSION + ' · 酒馆助手脚本（支持自动热更新）',
  ' * 仓库：https://github.com/' + OWNER + '/' + REPO,
  ' * 许可：Copyright (c) 2026 ' + OWNER + '（可读可学可自用，禁止商用与二改发布，详见 LICENSE）',
  ' * 由 index.html 自动构建，请勿手改；修改源码后运行：node 工具-构建脚本版.js',
  ' * ============================================================ */',
  'function HYPNOLINK_BOOT() {',
  '  "use strict";',
  buildSelfUpdateBlock(),
  resolvePageStr(),
  '  var PAGE = resolvePage(), DOC = PAGE.doc, WIN = PAGE.win;',
  '  function sweepOrphans(keepHost, keepBall, keepCss) {',
  '    var sel = "#' + HOST_ID + ', #' + BALL_ID + ', #' + BALL_ID + '_css";',
  '    var roots = [DOC]; if (document && document !== DOC) roots.push(document);',
  '    for (var ri = 0; ri < roots.length; ri++) {',
  '      try {',
  '        var nodes = roots[ri].querySelectorAll(sel);',
  '        for (var ni = 0; ni < nodes.length; ni++) {',
  '          var el = nodes[ni];',
  '          if (el === keepHost || el === keepBall || el === keepCss) continue;',
  '          if (el.parentNode) el.parentNode.removeChild(el);',
  '        }',
  '      } catch (e) {}',
  '    }',
  '  }',
  '  var prevInst = null;',
  '  try { prevInst = WIN.__HYPNOLINK__ || window.__HYPNOLINK__ || null; } catch (e) { prevInst = window.__HYPNOLINK__ || null; }',
  '  if (prevInst) {',
  '    if (prevInst.frameWin === window && prevInst.version === "' + VERSION + '" && prevInst.host && prevInst.host.isConnected) {',
  '      prevInst.toggle(); return;',
  '    }',
  '    try { if (prevInst.stop) prevInst.stop(); } catch (e) {}',
  '  }',
  '  sweepOrphans(null, null, null);',
  '  try { WIN.__HYPNOLINK__ = null; WIN.__hypnolink_ready = false; } catch (e) {}',
  '  window.__HYPNOLINK__ = null;',
  '',
  '  var FOREIGN = [];',
  '  function ONWIN(ev, fn, opt) { try { WIN.addEventListener(ev, fn, opt); FOREIGN.push([WIN, ev, fn, opt]); } catch (e) {} }',
  '  function OFFWIN(ev, fn, opt) { try { WIN.removeEventListener(ev, fn, opt); } catch (e) {} }',
  '  function ONDOC(ev, fn, opt) { try { DOC.addEventListener(ev, fn, opt); FOREIGN.push([DOC, ev, fn, opt]); } catch (e) {} }',
  '  function OFFALL() { FOREIGN.forEach(function (x) { try { x[0].removeEventListener(x[1], x[2], x[3]); } catch (e) {} }); FOREIGN = []; }',
  '  function MOUNT(el) { try { DOC.body.appendChild(el); } catch (e) { document.body.appendChild(el); } }',
  '  function BYID(id) { try { return DOC.getElementById(id) || document.getElementById(id); } catch (e) { return document.getElementById(id); } }',
  '  var NAV = WIN.navigator || navigator;',
  '  var HL_S = null;',
  '  var CSS = ' + JSON.stringify(EXTRA_CSS + '\n' + css) + ';',
  '  var HTML = ' + JSON.stringify(shell) + ';',
  '',
  '  var host = DOC.createElement("div");',
  '  host.id = "' + HOST_ID + '";',
  '  host.style.cssText = "position:fixed;inset:0;z-index:2147483001;display:none;pointer-events:none;";',
  '  var root = host.attachShadow({ mode: "open" });',
  '  var styleEl = DOC.createElement("style"); styleEl.textContent = CSS; root.appendChild(styleEl);',
  '  var holder = DOC.createElement("div"); holder.innerHTML = HTML; while (holder.firstChild) root.appendChild(holder.firstChild);',
  '  MOUNT(host);',
  '  var shellEl = root.querySelector("#shell");',
  '  if (shellEl) { shellEl.style.position = "fixed"; shellEl.style.pointerEvents = "auto"; }',
  '',
  '  /* ---------- 悬浮球 ---------- */',
  '  ' + HYPNO_BALL_SVG.toString(),
  '  var BALL_ID = "' + BALL_ID + '", BALL_POS_KEY = "hypnolink_ball_pos", BALL_PREF_KEY = "hypnolink_ball_pref";',
  '  var bStyle = DOC.createElement("style"); bStyle.id = BALL_ID + "_css";',
  '  bStyle.textContent = "#" + BALL_ID + "{position:fixed;right:12px;bottom:112px;width:58px;height:58px;z-index:2147483001;cursor:pointer;user-select:none;touch-action:none;border-radius:50%;transition:transform .22s,box-shadow .25s;box-shadow:0 8px 22px rgba(176,34,102,.38)}"',
  '    + "#" + BALL_ID + ".live{box-shadow:0 0 24px rgba(255,104,174,.88)}"',
  '    + "#" + BALL_ID + ".red{box-shadow:0 0 26px rgba(230,70,118,.92)}"',
  '    + "#" + BALL_ID + ":active{transform:scale(.91)}";',
  '  try { (DOC.head || DOC.body).appendChild(bStyle); } catch (e) {}',
  '  var ball = DOC.createElement("div"); ball.id = BALL_ID; ball.setAttribute("role", "button"); ball.title = "HYPNO·LINK 催眠仪（可拖动）";',
  '  ball.innerHTML = HYPNO_BALL_SVG("hlb"); MOUNT(ball);',
  '  function syncBallPref() {',
  '    try {',
  '      var p = JSON.parse(localStorage.getItem(BALL_PREF_KEY) || "{}");',
  '      var sz = (p.size === 44 || p.size === 58 || p.size === 72) ? p.size : 58;',
  '      ball.style.width = sz + "px"; ball.style.height = sz + "px";',
  '    } catch (e) {}',
  '  }',
  '  syncBallPref();',
  '  var ballPulse = setInterval(function () {',
  '    if (!HL_S) return;',
  '    var hasAct = !!(HL_S.activeEffects && HL_S.activeEffects.length > 0);',
  '    var lastFail = !!(HL_S.lastOutcome && !HL_S.lastOutcome.ok);',
  '    ball.classList.toggle("live", !!(HL_S.casting || HL_S.armed || HL_S.frozen || hasAct));',
  '    ball.classList.toggle("red", lastFail || !!(HL_S.target === "user" && (HL_S.casting || hasAct)));',
  '  }, 300);',
  '',
  '  /* ---------- 最先绑定开合与生存兜底 ---------- */',
  '  var opened = false, stopped = false;',
  '  function applyOpen() { if (stopped) return; sweepOrphans(host, ball, bStyle); host.style.display = opened ? "block" : "none"; ball.style.display = opened ? "none" : "block"; }',
  '  function open() { if (stopped) return; opened = true; applyOpen(); setTimeout(layout, 0); }',
  '  function collapse() { if (stopped) return; opened = false; applyOpen(); }',
  '  function toggle() { if (stopped) return; opened = !opened; applyOpen(); if (opened) setTimeout(layout, 0); }',
  '  var closeBtn = root.querySelector("#btn-close");',
  '  if (closeBtn) { closeBtn.style.display = "grid"; closeBtn.addEventListener("click", collapse); }',
  '  var hideTab = root.querySelector("#tab-hide");',
  '  if (hideTab) hideTab.addEventListener("click", function (e) { e.stopPropagation(); collapse(); });',
  '  setTimeout(function () { if (!WIN.__hypnolink_ready) { collapse(); console.log("[HYPNO·LINK] 启动未完成，已自动收起面板防遮挡"); } }, 2500);',
  '',
  '  /* 悬浮球拖动 + 点按 */',
  '  var bDrag = null;',
  '  ball.addEventListener("pointerdown", function (e) {',
  '    var r = ball.getBoundingClientRect();',
  '    bDrag = { sx: e.clientX, sy: e.clientY, ox: r.left, oy: r.top, moved: false };',
  '    try { ball.setPointerCapture(e.pointerId); } catch (err) {}',
  '  });',
  '  ball.addEventListener("pointermove", function (e) {',
  '    if (!bDrag) return;',
  '    var dx = e.clientX - bDrag.sx, dy = e.clientY - bDrag.sy;',
  '    if (!bDrag.moved && dx * dx + dy * dy > 36) bDrag.moved = true;',
  '    if (!bDrag.moved) return;',
  '    var vp = viewport(); var sz = ball.offsetWidth || 58;',
  '    ball.style.right = "auto"; ball.style.bottom = "auto";',
  '    ball.style.left = Math.min(Math.max(6, bDrag.ox + dx), vp.w - sz - 6) + "px";',
  '    ball.style.top = Math.min(Math.max(6, bDrag.oy + dy), vp.h - sz - 6) + "px";',
  '  });',
  '  ball.addEventListener("pointerup", function () {',
  '    if (!bDrag) return;',
  '    var wasMoved = bDrag.moved; bDrag = null;',
  '    if (!wasMoved) toggle();',
  '    else { try { localStorage.setItem(BALL_POS_KEY, ball.style.left + "," + ball.style.top); } catch (e) {} }',
  '  });',
  '  try {',
  '    var sp = (localStorage.getItem(BALL_POS_KEY) || "").split(",");',
  '    if (sp.length === 2 && sp[0].indexOf("px") > 0) { ball.style.right = "auto"; ball.style.bottom = "auto"; ball.style.left = sp[0]; ball.style.top = sp[1]; }',
  '  } catch (e) {}',
  '',
  '  function viewport() {',
  '    var w = WIN.innerWidth || (DOC.documentElement && DOC.documentElement.clientWidth) || 360;',
  '    var h = WIN.innerHeight || (DOC.documentElement && DOC.documentElement.clientHeight) || 640;',
  '    return { w: w > 0 ? w : 360, h: h > 0 ? h : 640 };',
  '  }',
  '  var ROOT = root;',
  '',
  '  /* ==================== 同源主逻辑 ==================== */',
  js,
  '  /* ==================== 同源主逻辑结束 ==================== */',
  '',
  '  var POS_KEY = "hypnolink_win_pos", FIT_K = "hypnolink_fit_mode", laying = false;',
  '  function layout() {',
  '    if (!shellEl || laying) return;',
  '    laying = true;',
  '    try {',
  '      var vp = viewport();',
  '      var full = shellEl.classList.contains("fit") || vp.w < 300 || vp.h < 320;',
  '      if (full) {',
  '        shellEl.style.left = "0px"; shellEl.style.top = "0px";',
  '        shellEl.style.width = vp.w + "px"; shellEl.style.height = vp.h + "px";',
  '        shellEl.style.maxHeight = "none"; shellEl.style.borderRadius = "0px";',
  '      } else {',
  '        var w = Math.max(300, Math.min(384, vp.w - 20));',
  '        var h = Math.max(360, Math.min(Math.round(vp.h * 0.82), vp.h - 90, 680));',
  '        shellEl.style.width = w + "px"; shellEl.style.height = h + "px"; shellEl.style.maxHeight = h + "px";',
  '        shellEl.style.borderRadius = "22px"; shellEl.style.boxShadow = "0 24px 70px rgba(0,0,0,.74)";',
  '        var L = Math.max(8, vp.w - w - 18), T = Math.max(8, vp.h - h - 76);',
  '        try {',
  '          var ps = (localStorage.getItem(POS_KEY) || "").split(",");',
  '          if (ps.length === 2 && isFinite(parseFloat(ps[0])) && isFinite(parseFloat(ps[1]))) {',
  '            L = Math.min(Math.max(4, parseFloat(ps[0])), Math.max(4, vp.w - w - 4));',
  '            T = Math.min(Math.max(4, parseFloat(ps[1])), Math.max(4, vp.h - h - 4));',
  '          }',
  '        } catch (e) {}',
  '        shellEl.style.left = L + "px"; shellEl.style.top = T + "px";',
  '      }',
  '      try { WIN.dispatchEvent(new Event("resize")); } catch (e) {}',
  '    } finally { laying = false; }',
  '  }',
  '  var barEl = ROOT.querySelector(".bar");',
  '  if (barEl) {',
  '    barEl.style.cursor = "grab"; barEl.style.touchAction = "none";',
  '    var wd = { on: false, ox: 0, oy: 0 };',
  '    barEl.addEventListener("pointerdown", function (e) {',
  '      if (shellEl.classList.contains("fit") || (e.target && e.target.closest && e.target.closest("button"))) return;',
  '      var r = shellEl.getBoundingClientRect(); wd.on = true; wd.ox = e.clientX - r.left; wd.oy = e.clientY - r.top;',
  '      try { barEl.setPointerCapture(e.pointerId); } catch (err) {}',
  '    });',
  '    barEl.addEventListener("pointermove", function (e) {',
  '      if (!wd.on) return; var vp = viewport();',
  '      var L = Math.min(Math.max(4, e.clientX - wd.ox), Math.max(4, vp.w - shellEl.offsetWidth - 4));',
  '      var T = Math.min(Math.max(4, e.clientY - wd.oy), Math.max(4, vp.h - shellEl.offsetHeight - 4));',
  '      shellEl.style.left = L + "px"; shellEl.style.top = T + "px";',
  '      try { localStorage.setItem(POS_KEY, Math.round(L) + "," + Math.round(T)); } catch (err) {}',
  '    });',
  '    barEl.addEventListener("pointerup", function () { wd.on = false; });',
  '  }',
  '  layout();',
  '  ONWIN("resize", layout);',
  '  var sb = ROOT.querySelector("#btn-size"), sf = ROOT.querySelector("#s-fit");',
  '  if (sb) sb.addEventListener("click", function () { setTimeout(layout, 0); });',
  '  if (sf) sf.addEventListener("click", function () { setTimeout(layout, 0); });',
  '',
  '  var btnOff = null;',
  '  var inst = {',
  '    version: "' + VERSION + '", frameWin: window, host: host, root: root, ball: ball, open: open, collapse: collapse, toggle: toggle, syncBallPref: syncBallPref,',
  '    resetLayout: function () { try { localStorage.removeItem(POS_KEY); localStorage.removeItem(FIT_K); } catch (e) {} shellEl.classList.remove("fit"); layout(); return "已复位"; },',
  '    logText: function () { try { return window.__hypnolink_inner.logText(); } catch (e) { return ""; } },',
  '    stop: function () {',
  '      if (stopped) return; stopped = true;',
  '      clearInterval(ballPulse);',
  '      try { if (btnOff) { btnOff(); btnOff = null; } } catch (e) {}',
  '      try { if (window.__hypnolink_inner) window.__hypnolink_inner.disposeInner(); } catch (e) {}',
  '      OFFALL();',
  '      try { if (host && host.parentNode) host.parentNode.removeChild(host); } catch (e) {}',
  '      try { if (ball && ball.parentNode) ball.parentNode.removeChild(ball); } catch (e) {}',
  '      try { if (bStyle && bStyle.parentNode) bStyle.parentNode.removeChild(bStyle); } catch (e) {}',
  '      try { if (WIN.__HYPNOLINK__ === inst) WIN.__HYPNOLINK__ = null; } catch (e) {}',
  '      if (window.__HYPNOLINK__ === inst) window.__HYPNOLINK__ = null;',
  '    }',
  '  };',
  '  window.__HYPNOLINK__ = inst;',
  '  try { WIN.__HYPNOLINK__ = inst; } catch (e) {}',
  '',
  '  /* ---------- 注册酒馆助手脚本按钮 ---------- */',
  '  function pickApi(n) {',
  '    try { if (typeof window[n] === "function") return window[n]; } catch (e) {}',
  '    try { if (typeof TavernHelper !== "undefined" && TavernHelper && typeof TavernHelper[n] === "function") return TavernHelper[n].bind(TavernHelper); } catch (e) {}',
  '    try { var p = window.parent; if (p && p !== window && p.TavernHelper && typeof p.TavernHelper[n] === "function") return p.TavernHelper[n].bind(p.TavernHelper); } catch (e) {}',
  '    return null;',
  '  }',
  '  try {',
  '    var rsb = pickApi("replaceScriptButtons"); if (rsb) rsb([{ name: "' + BTN_NAME + '", visible: true }]);',
  '    var eon = pickApi("eventOn"), erl = pickApi("eventRemoveListener"), gbe = pickApi("getButtonEvent");',
  '    if (eon && gbe) {',
  '      var btnEv = gbe("' + BTN_NAME + '");',
  '      var btnFn = function () { open(); };',
  '      eon(btnEv, btnFn);',
  '      btnOff = function () { if (erl) erl(btnEv, btnFn); };',
  '    }',
  '  } catch (e) {}',
  '',
  '  var bye = function () { inst.stop(); };',
  '  ONWIN("pagehide", bye);',
  '  try { window.addEventListener("unload", bye); } catch (e) {}',
  '',
  '  applyOpen();',
  '  try { WIN.__hypnolink_ready = true; } catch (e) {}',
  '  console.log("[HYPNO·LINK] 已挂载到酒馆页面 via " + PAGE.via);',
  '}',
  'try { if (typeof $ === "function") { $(function () { HYPNOLINK_BOOT(); }); } else { HYPNOLINK_BOOT(); } } catch (e) { console.log("[HYPNO·LINK] 启动失败：", e); }'
].join('\n');

const ARTIFACT = body + '\n';
fs.writeFileSync(OUT_JS, ARTIFACT, 'utf8');
fs.mkdirSync(DIST_DIR, { recursive: true });
fs.writeFileSync(OUT_VERSIONED, ARTIFACT, 'utf8');
fs.writeFileSync(POINTER_FILE, VERSION + '\n', 'utf8');

const SCRIPT_INFO = [
  'v' + VERSION + ' · HYPNO·LINK 催眠操控仪（自动热更新 · 单次 5 秒施术判定 · 8 术式 + 意识层次 · 失败分支）',
  '',
  '【自动热更新】启动时自动检查 GitHub 仓库（' + OWNER + '/' + REPO + '）多源版本指针，发现新版后经三重校验安全写回脚本库，刷新页面即生效；完整本体存于本地，断网亦可离线使用。',
  '【一击 5 秒决胜负】选定 8 种催眠术式（绝对服从 / 常识改写 / 认知蒙蔽与定向解除遮蔽 / 后催眠植入 / 时间停止 / 体质改造 / 记忆消除 / 唤醒解除）、受术意识层次（随术式默认 / 清醒身控 / 认知覆写 / 感知盲区）与成功率（0%~100%），5 秒读条后直出成败；',
  '【多分支失败后果 & 角色底色护栏】判定失败自动或手动触发 4 种高张力分支（察觉异样 / 识破被催眠不知施术人 / 当场抓包是你 / 反噬或将计就计反杀）；内置防木偶化底色护栏与「实况」场景导演快捷模板；',
  '【护眼分层视觉 & 双向互动演出】操控者视角淡樱护眼小屏，「TA 催眠你」自动破框魅红全屏并支持可开关的反抗按钮劫持演出；正文顶部纯 DOM 挂载 5 秒读条与成败横幅，零污染 AI 上下文；',
  '内置 NSFW / 极限支配与改造（默认关闭，首次开启轻提示并展开 4 项独立子开关）/ 忍耐暗爽开关、生理适配、可独立开关的「沉浸防出戏守则」（默认关闭避免与外部预设冲突）与精简世界书无痕装卸。',
  '',
  '【安装提示】导入后请务必手动打开脚本右侧开关；右下角粉白同心环悬浮球或脚本按钮「HYPNO·LINK 催眠仪」即可呼出。'
].join('\n');

fs.writeFileSync(OUT_JSON, JSON.stringify({
  type: 'script',
  enabled: true,
  name: 'HYPNO·LINK 催眠操控仪',
  id: 'hypnolink-simulator',
  content: ARTIFACT,
  info: SCRIPT_INFO,
  button: {
    enabled: true,
    buttons: [{ name: BTN_NAME, visible: true }]
  },
  data: {},
  export_with: { data: true, button: true }
}, null, 2), 'utf8');

const kb = (Buffer.byteLength(ARTIFACT, 'utf8') / 1024).toFixed(1);
console.log('构建成功 v' + VERSION + '（热更新源：' + OWNER + '/' + REPO + '@' + BRANCH + '）：');
console.log('  本地本体：' + path.basename(OUT_JS) + ' (' + kb + ' KB)');
console.log('  发版本体：dist/' + path.basename(OUT_VERSIONED) + ' (' + kb + ' KB)');
console.log('  版本指针：version.txt → ' + VERSION);
console.log('  导入 JSON：' + path.basename(OUT_JSON));
console.log('  CSS ' + css.length + ' 字符 | HTML ' + shell.length + ' 字符 | JS ' + js.length + ' 字符');
