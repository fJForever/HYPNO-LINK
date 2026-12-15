/* ============================================================
 * HYPNO·LINK 催眠操控仪 v0.8.1 · 酒馆助手脚本（支持自动热更新）
 * 仓库：https://github.com/fJForever/HYPNO-LINK
 * 许可：Copyright (c) 2026 fJForever（可读可学可自用，禁止商用与二改发布，详见 LICENSE）
 * 由 index.html 自动构建，请勿手改；修改源码后运行：node 工具-构建脚本版.js
 * ============================================================ */
function HYPNOLINK_BOOT() {
  "use strict";
  (function () {
    var VERSION = "0.8.1";
    var UPD_POINTERS = [
      "https://fastly.jsdelivr.net/gh/fJForever/HYPNO-LINK@main/version.txt",
      "https://cdn.jsdelivr.net/gh/fJForever/HYPNO-LINK@main/version.txt",
      "https://raw.githubusercontent.com/fJForever/HYPNO-LINK/main/version.txt"
    ];
    var UPD_BASES = [
      "https://cdn.jsdelivr.net/gh/fJForever/HYPNO-LINK@main/dist/",
      "https://fastly.jsdelivr.net/gh/fJForever/HYPNO-LINK@main/dist/",
      "https://raw.githubusercontent.com/fJForever/HYPNO-LINK/main/dist/"
    ];
    function thai(name) {
      try { if (typeof window[name] === "function") return window[name]; } catch (e) {}
      try { if (typeof TavernHelper !== "undefined" && TavernHelper && typeof TavernHelper[name] === "function") return TavernHelper[name].bind(TavernHelper); } catch (e) {}
      try { var p = window.parent; if (p && p !== window && p.TavernHelper && typeof p.TavernHelper[name] === "function") return p.TavernHelper[name].bind(p.TavernHelper); } catch (e) {}
      return null;
    }
    function newerThan(mine, theirs) {
      var a = String(mine).split(".").map(Number), b = String(theirs).split(".").map(Number);
      for (var i = 0; i < 3; i++) { var x = a[i] || 0, y = b[i] || 0; if (y > x) return true; if (y < x) return false; }
      return false;
    }
    function fetchText(url, ms) {
      var ctl = (typeof AbortController !== "undefined") ? new AbortController() : null;
      var timer = ctl ? setTimeout(function () { ctl.abort(); }, ms) : null;
      return fetch(url, { cache: "no-store", signal: ctl ? ctl.signal : undefined }).then(function (r) {
        if (timer) clearTimeout(timer);
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.text();
      }, function (e) { if (timer) clearTimeout(timer); throw e; });
    }
    function myHandles() {
      var ids = {}, names = {};
      var idFn = thai("getScriptId"); if (idFn) { try { var s = idFn(); if (s) ids[s] = 1; } catch (e) {} }
      var nmFn = thai("getScriptName"); if (nmFn) { try { var n = nmFn(); if (n) names[n] = 1; } catch (e) {} }
      return { ids: ids, names: names, ok: Object.keys(ids).length > 0 || Object.keys(names).length > 0 };
    }
    function isMe(it, h) {
      if (!it) return false;
      if (h.ids[it.id]) return true;
      return !!(h.names[it.name] && String(it.content || "").length > 5000);
    }
    function writeBackSelf(code, done) {
      var upd = thai("updateScriptTreesWith"), trees = thai("getScriptTrees");
      if (!upd || !trees) { done(false, "无脚本库管理接口"); return; }
      var h = myHandles(); if (!h.ok) { done(false, "无法识别自身脚本 ID 或名称"); return; }
      var scopes = ["global", "preset", "character"], i = 0;
      (function nextScope() {
        if (i >= scopes.length) { done(false, "三个作用域内均未找到自身"); return; }
        var scope = scopes[i++], hit = false;
        try {
          var list = trees({ type: scope }) || [];
          (function walk(a) {
            for (var k = 0; k < a.length; k++) {
              var it = a[k]; if (!it) continue;
              if (it.type === "folder" && it.scripts) walk(it.scripts);
              else if (isMe(it, h)) hit = true;
            }
          })(list);
        } catch (e) {}
        if (!hit) { nextScope(); return; }
        try {
          upd(function (script_trees) {
            (function walk(a) {
              if (!a || !a.length) return;
              for (var k = 0; k < a.length; k++) {
                var it = a[k]; if (!it) continue;
                if (it.type === "folder" && it.scripts) walk(it.scripts);
                else if (isMe(it, h)) it.content = code;
              }
            })(script_trees);
            return script_trees;
          }, { type: scope });
          done(true, scope);
        } catch (e) { done(false, "写回 " + scope + " 失败"); }
      })();
    }
    function selfUpdate() {
      console.log("[HYPNO·LINK] v" + VERSION + " 启动，检查在线更新…");
      if (!thai("updateScriptTreesWith") || !thai("getScriptTrees")) return;
      var best = "", pi = 0;
      (function nextPointer() {
        if (pi >= UPD_POINTERS.length) { afterPointer(); return; }
        var u = UPD_POINTERS[pi++];
        fetchText(u, 6000).then(function (txt) {
          var v = String(txt || "").trim();
          if (/^[0-9]+\.[0-9]+\.[0-9]+$/.test(v) && newerThan(best || "0.0.0", v)) best = v;
          if (best && newerThan(VERSION, best)) { afterPointer(); return; }
          nextPointer();
        }, function (e) {
          console.log("[HYPNO·LINK] 指针源失败 " + u + "：" + ((e && e.message) || e));
          nextPointer();
        });
      })();
      function afterPointer() {
        var remote = best;
        if (!remote) { console.log("[HYPNO·LINK] 未获取到版本指针，保持当前版本"); return; }
        if (!newerThan(VERSION, remote)) { console.log("[HYPNO·LINK] 已是最新（线上 " + remote + "）"); return; }
        console.log("[HYPNO·LINK] 发现新版 v" + remote + "（当前 v" + VERSION + "），准备更新");
        var file = "HYPNO-LINK-" + remote + ".js", j = 0;
        (function tryNext() {
          if (j >= UPD_BASES.length) { console.log("[HYPNO·LINK] 所有更新源均不可达，保持当前版本"); return; }
          var url = UPD_BASES[j++] + file;
          fetchText(url, 15000).then(function (code) {
            if (!code || code.length < 50000) throw new Error("内容异常 " + (code ? code.length : 0) + " 字符");
            if (code.indexOf("function HYPNOLINK_BOOT") === -1 || code.indexOf("var VERSION = '" + remote + "'") === -1) {
              throw new Error("取到的不是 v" + remote + " 本体");
            }
            try { new Function(code); } catch (e) {
              var csp = (typeof EvalError !== "undefined" && e instanceof EvalError) || /Content Security Policy|unsafe-eval/i.test(String((e && e.message) || e));
              if (!csp) throw new Error("v" + remote + " 语法校验失败：" + ((e && e.message) || e));
            }
            writeBackSelf(code, function (ok, where) {
              if (ok) {
                console.log("[HYPNO·LINK] 已写入脚本库（" + where + "），刷新页面生效");
                try { toastr.info("HYPNO·LINK 已更新到 v" + remote + "，刷新页面生效", "HYPNO·LINK"); } catch (e) {}
              } else { console.log("[HYPNO·LINK] 写回失败：" + where); }
            });
          }).catch(function (e) {
            console.log("[HYPNO·LINK] 更新源失败 " + url + "：" + ((e && e.message) || e));
            tryNext();
          });
        })();
      }
    }
    try { selfUpdate(); } catch (e) {}
  })();
  function resolvePage() {
    try { if (typeof $ === "function" && $("body").length) { var b = $("body")[0]; if (b && b.ownerDocument && b.ownerDocument.defaultView) return { doc: b.ownerDocument, win: b.ownerDocument.defaultView, via: "jq" }; } } catch (e) {}
    try { if (window.parent && window.parent !== window && window.parent.document && window.parent.document.body) return { doc: window.parent.document, win: window.parent, via: "parent" }; } catch (e) {}
    return { doc: document, win: window, via: "self" };
  }
  var PAGE = resolvePage(), DOC = PAGE.doc, WIN = PAGE.win;
  function sweepOrphans(keepHost, keepBall, keepCss) {
    var sel = "#__hypnolink_host__, #__hypnolink_ball__, #__hypnolink_ball___css";
    var roots = [DOC]; if (document && document !== DOC) roots.push(document);
    for (var ri = 0; ri < roots.length; ri++) {
      try {
        var nodes = roots[ri].querySelectorAll(sel);
        for (var ni = 0; ni < nodes.length; ni++) {
          var el = nodes[ni];
          if (el === keepHost || el === keepBall || el === keepCss) continue;
          if (el.parentNode) el.parentNode.removeChild(el);
        }
      } catch (e) {}
    }
  }
  var prevInst = null;
  try { prevInst = WIN.__HYPNOLINK__ || window.__HYPNOLINK__ || null; } catch (e) { prevInst = window.__HYPNOLINK__ || null; }
  if (prevInst) {
    if (prevInst.frameWin === window && prevInst.version === "0.8.1" && prevInst.host && prevInst.host.isConnected) {
      prevInst.toggle(); return;
    }
    try { if (prevInst.stop) prevInst.stop(); } catch (e) {}
  }
  sweepOrphans(null, null, null);
  try { WIN.__HYPNOLINK__ = null; WIN.__hypnolink_ready = false; } catch (e) {}
  window.__HYPNOLINK__ = null;

  var FOREIGN = [];
  function ONWIN(ev, fn, opt) { try { WIN.addEventListener(ev, fn, opt); FOREIGN.push([WIN, ev, fn, opt]); } catch (e) {} }
  function OFFWIN(ev, fn, opt) { try { WIN.removeEventListener(ev, fn, opt); } catch (e) {} }
  function ONDOC(ev, fn, opt) { try { DOC.addEventListener(ev, fn, opt); FOREIGN.push([DOC, ev, fn, opt]); } catch (e) {} }
  function OFFALL() { FOREIGN.forEach(function (x) { try { x[0].removeEventListener(x[1], x[2], x[3]); } catch (e) {} }); FOREIGN = []; }
  function MOUNT(el) { try { DOC.body.appendChild(el); } catch (e) { document.body.appendChild(el); } }
  function BYID(id) { try { return DOC.getElementById(id) || document.getElementById(id); } catch (e) { return document.getElementById(id); } }
  var NAV = WIN.navigator || navigator;
  var HL_S = null;
  var CSS = ":host{\n  position:fixed;inset:0;z-index:2147483001;display:block;color-scheme:light;\n  --bg:#fff5fa;--pink:#ff83bc;--pink-deep:#e5488f;--pink-soft:#ffe6f2;\n  --pink-a12:rgba(255,131,188,.12);--pink-a22:rgba(255,131,188,.22);--pink-a38:rgba(255,131,188,.38);--pink-a60:rgba(255,131,188,.60);\n  --card:rgba(255,255,255,.88);--card-2:rgba(255,244,250,.94);\n  --line:rgba(229,72,143,.22);--line-2:rgba(229,72,143,.42);\n  --acc:#a84ee0;--acc-a14:rgba(168,78,224,.14);--acc-a38:rgba(168,78,224,.38);\n  --danger:#df385a;--danger-a14:rgba(223,56,90,.14);--ok:#1fa66f;\n  --ink:#341526;--dim:#7c4a64;--dim-2:#a2748c;\n  --r:16px;--safe-t:env(safe-area-inset-top,0px);--safe-b:env(safe-area-inset-bottom,0px);\n  --font:\"PingFang SC\",\"HarmonyOS Sans SC\",\"Hiragino Sans GB\",\"Source Han Sans SC\",\"Microsoft YaHei\",system-ui,-apple-system,sans-serif;\n}\n#btn-close{display:none}\n\n/* ============================================================\n   HYPNO·LINK 催眠操控台 v0.6.3（单次 5 秒施术判定 · 意识层次 · 极限支配分项扩展）\n   单文件前端卡，零构建、零依赖、零位图。运行环境：浏览器预览 / 酒馆助手 iframe\n\n   核心逻辑：\n     · 选定催眠术式（8 种独立效果 + 定向解除遮蔽）、受术意识层次与可调成功率（0%~100%）\n     · 点击发动后，面板回显屏与酒馆正文同步播放 5.0 秒「启动中…」同心环读条动效\n     · 5 秒结束掷骰判定：\n         - 成功：该催眠术式立刻彻底生效，直接写入已生效槽位并传入正文演绎\n         - 失败：触发对应失败分支（察觉异样 / 发现被催眠不知施术人 / 当场抓包是你 / 反噬走偏）\n   ============================================================ */\n:root{\n  --bg:#fff7fb;\n  --pink:#ff83bc;\n  --pink-deep:#e5488f;\n  --pink-soft:#ffe8f3;\n  --pink-a12:rgba(255,131,188,.12);\n  --pink-a22:rgba(255,131,188,.22);\n  --pink-a38:rgba(255,131,188,.38);\n  --card:rgba(255,255,255,.94);\n  --card-2:#fff3f9;\n  --line:rgba(229,72,143,.18);\n  --line-2:rgba(229,72,143,.36);\n  --acc:#9e42d9;\n  --acc-a14:rgba(158,66,217,.12);\n  --acc-a38:rgba(158,66,217,.36);\n  --danger:#df385a;\n  --danger-a14:rgba(223,56,90,.12);\n  --warn:#d97706;\n  --warn-bg:#fffbeb;\n  --ok:#1b9c68;\n  --ok-a14:rgba(27,156,104,.13);\n  --ink:#341526;\n  --dim:#794c63;\n  --dim-2:#a2768c;\n  --r:15px;\n  --safe-t:env(safe-area-inset-top,0px);\n  --safe-b:env(safe-area-inset-bottom,0px);\n  --font:\"PingFang SC\",\"HarmonyOS Sans SC\",\"Hiragino Sans GB\",\"Source Han Sans SC\",\"Microsoft YaHei\",\"Segoe UI Emoji\",\"Apple Color Emoji\",\"Noto Color Emoji\",system-ui,-apple-system,sans-serif;\n}\n\n/* 权力反转：TA 催眠你（魅红全屏沉浸态） */\n#shell.tgt-user{\n  --bg:#fff0f4;\n  --pink:#e64676;\n  --pink-deep:#b81f4d;\n  --pink-soft:#ffdde7;\n  --pink-a12:rgba(230,70,118,.12);\n  --pink-a22:rgba(230,70,118,.22);\n  --pink-a38:rgba(230,70,118,.38);\n  --card:rgba(255,255,255,.86);\n  --line:rgba(184,31,77,.24);\n  --line-2:rgba(184,31,77,.46);\n  --ink:#36101c;\n  --dim:#853b52;\n  --dim-2:#aa697d;\n}\n\n*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}\nhtml,body{height:100%;margin:0}\nbody{\n  font-family:var(--font);color:var(--ink);background:#1b1118;\n  overflow:hidden;overscroll-behavior:none;-webkit-font-smoothing:antialiased;\n}\nbutton,input,select,textarea{font-family:inherit;color:inherit}\nbutton{border:0;background:none;cursor:pointer}\n\n/* ---------- 外壳与分层画布 ---------- */\n#shell{\n  position:relative;width:100%;height:100vh;height:100dvh;min-height:0;\n  display:flex;flex-direction:column;overflow:hidden;\n  font-family:var(--font);color:var(--ink);\n  background:linear-gradient(180deg,#fffafd 0%,#fff2f8 58%,#ffeaf4 100%);\n}\n#full-cv{\n  position:absolute;inset:0;width:100%;height:100%;display:none;\n  z-index:0;pointer-events:none;\n}\n#shell.tgt-user #full-cv,\n#shell.pure-mode #full-cv{display:block}\n\n.phone-cam{\n  display:none;position:absolute;top:7px;left:50%;transform:translateX(-50%);\n  width:10px;height:10px;border-radius:50%;background:#1e1319;\n  box-shadow:0 0 0 2px rgba(255,255,255,.45);z-index:12;pointer-events:none;\n}\n@media (min-width:860px){\n  body{\n    display:grid;place-items:center;\n    background:radial-gradient(circle at 50% 18%,#3a1d31 0%,#140b12 72%);\n  }\n  #shell{\n    width:394px;height:min(836px,93vh);max-height:93vh;min-height:0;\n    border-radius:32px;border:5px solid #24141e;\n    box-shadow:0 34px 96px rgba(0,0,0,.68),0 0 0 1px rgba(255,168,210,.25);\n  }\n  #shell:not(.fit) .phone-cam{display:block}\n}\n#shell.fit{\n  width:100%;height:100vh;height:100dvh;max-height:none;min-height:0;\n  border-radius:0;border:0;box-shadow:none;\n}\n\n/* ---------- 顶栏 ---------- */\n.bar{\n  position:relative;z-index:6;flex:none;\n  display:flex;align-items:center;gap:6px;\n  padding:calc(var(--safe-t) + 17px) 12px 7px;\n  background:rgba(255,252,254,.86);border-bottom:1px solid var(--line);\n  backdrop-filter:blur(8px);\n}\n#shell.fit .bar{padding-top:calc(var(--safe-t) + 9px)}\n#shell.tgt-user .bar,#shell.pure-mode .bar{\n  background:linear-gradient(180deg,rgba(255,255,255,.84) 0%,rgba(255,255,255,.28) 90%,transparent 100%);\n  border-bottom-color:transparent;\n}\n.brand{display:flex;align-items:center;gap:7px;min-width:0;flex:1}\n.logo{\n  width:27px;height:27px;flex:none;display:grid;place-items:center;\n  border-radius:50%;background:#fff;border:2px solid var(--pink-deep);\n  box-shadow:0 2px 6px rgba(229,72,143,.22);\n}\n.logo svg{width:21px;height:21px;display:block}\n.brand-txt{display:flex;flex-direction:column;min-width:0;line-height:1.15}\n.brand-txt b{font-size:12px;letter-spacing:.14em;font-weight:800;color:var(--ink);white-space:nowrap}\n.brand-txt b i{font-style:normal;color:var(--pink-deep)}\n.brand-txt small{font-size:9.5px;color:var(--dim);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.pill-stat{\n  font-size:10px;padding:3px 8px;border-radius:999px;white-space:nowrap;font-weight:800;\n  background:#fff;border:1.5px solid var(--line-2);color:var(--dim);\n  display:inline-flex;align-items:center;gap:5px;\n}\n.pill-stat i{width:6px;height:6px;border-radius:50%;background:var(--dim-2);display:block}\n.pill-stat.casting{border-color:var(--pink-deep);color:var(--pink-deep);background:#fff0f7}\n.pill-stat.casting i{background:var(--pink-deep);box-shadow:0 0 8px var(--pink)}\n.pill-stat.live{border-color:var(--ok);color:var(--ok);background:#f2fdf8}\n.pill-stat.live i{background:var(--ok)}\n.pill-stat.fail{border-color:var(--danger);color:var(--danger);background:#fff1f3}\n.pill-stat.fail i{background:var(--danger)}\n.bar-btn{\n  width:28px;height:28px;border-radius:10px;flex:none;\n  display:grid;place-items:center;font-size:13px;font-weight:700;color:var(--ink);\n  background:#fff;border:1.5px solid var(--line-2);transition:transform .14s,background .15s;\n}\n.bar-btn:hover{border-color:var(--pink-deep);background:var(--pink-soft)}\n.bar-btn:active{transform:scale(.92)}\n.bar-btn.on{background:var(--pink-deep);color:#fff;border-color:var(--pink-deep)}\n\n/* ---------- 作用对象两段切换 ---------- */\n.tgtbar{\n  position:relative;z-index:5;flex:none;\n  margin:7px 12px 6px;padding:3px;border-radius:12px;\n  display:grid;grid-template-columns:repeat(2,1fr);gap:3px;\n  background:rgba(255,255,255,.88);border:1.5px solid var(--line-2);\n  backdrop-filter:blur(8px);\n}\n.tgtbar button{\n  padding:5.5px 4px;border-radius:9px;font-size:11px;font-weight:700;\n  color:var(--dim);transition:all .16s;white-space:nowrap;\n}\n.tgtbar button.on{\n  background:linear-gradient(135deg,var(--pink),var(--pink-deep));color:#fff;\n  box-shadow:0 2px 8px var(--pink-a38);\n}\n\n/* ---------- 内容舞台 ---------- */\n.stage{\n  position:relative;z-index:2;flex:1 1 auto;min-height:0;\n  overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;\n  padding:2px 12px 14px;scrollbar-width:none;\n}\n.stage::-webkit-scrollbar{display:none}\n.stage[hidden]{display:none}\n#shell.tgt-user #v-imprint,#shell.tgt-user #v-mind,#shell.tgt-user #v-config{\n  background:rgba(255,244,248,.82);backdrop-filter:blur(8px);padding-top:8px;\n}\n\n.subject-deck{margin-bottom:7px}\n.subject-strip{\n  display:flex;align-items:center;justify-content:space-between;gap:6px;\n  padding:6px 9px;margin-bottom:7px;border-radius:11px;\n  background:var(--card);border:1.5px solid var(--line);font-size:11px;color:var(--dim);\n}\n.subject-deck .subject-strip{margin-bottom:0}\n.subject-strip[hidden]{display:none}\n.subject-strip b{color:var(--ink)}\n.subject-main-txt{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.subject-acts{display:flex;align-items:center;gap:4px;flex:none}\n.subject-strip button{\n  font-size:10px;font-weight:700;padding:3px 7px;border-radius:8px;white-space:nowrap;\n  background:var(--pink-soft);border:1px solid var(--line-2);color:var(--pink-deep);\n}\n.subject-strip button.tbtn-group.on{\n  background:linear-gradient(135deg,var(--pink),var(--pink-deep));border-color:transparent;color:#fff;\n  box-shadow:0 2px 7px var(--pink-a38);\n}\n.target-chips-row{\n  display:flex;flex-wrap:wrap;gap:5px;margin-top:5px;padding:5px 7px;border-radius:10px;\n  background:rgba(255,255,255,.88);border:1px solid var(--line);\n}\n.target-chips-row[hidden]{display:none}\n.tchip{\n  display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;\n  font-size:10.5px;font-weight:800;background:#fff;border:1.5px solid var(--line);color:var(--ink);\n  transition:all .15s;\n}\n.tchip.on{\n  background:linear-gradient(135deg,var(--pink),var(--pink-deep));border-color:transparent;color:#fff;\n  box-shadow:0 2px 8px var(--pink-a38);\n}\n.tchip.is-group{border-style:dashed;border-color:var(--pink)}\n.tchip.is-group.on{border-style:solid}\n.tchip .tdot{width:6px;height:6px;border-radius:50%;flex:none;background:#d6b8c7}\n.tchip .tdot.live{background:#1b9c68}\n.tchip .tdot.ice{background:#3b9bd9}\n.tchip .tdot.fail{background:#df385a}\n.tchip.on .tdot{box-shadow:0 0 0 1.5px rgba(255,255,255,.9)}\n.tchip .tcnt{font-size:9px;opacity:.85}\n.tchip .tchip-rm{\n  font-size:10px;line-height:1;padding:0 1px 0 2px;margin-left:1px;color:inherit;opacity:.7;\n}\n.tchip .tchip-rm:hover{opacity:1;color:var(--danger)}\n.tchip.on .tchip-rm:hover{color:#fff}\n.group-roll-bar{\n  display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:5px;\n  margin-top:5px;padding:5px 8px;border-radius:10px;\n  background:linear-gradient(135deg,#fff5fa,#fff);border:1px dashed var(--line-2);\n  font-size:10px;color:var(--dim);\n}\n.group-roll-bar[hidden]{display:none}\n.group-roll-bar .grb-lbl{font-weight:800;color:var(--pink-deep);white-space:nowrap}\n.group-roll-bar .chips{gap:4px}\n.group-roll-bar .chip{font-size:10px;padding:2.5px 7px}\n.group-roll-hint{width:100%;font-size:9.5px;color:var(--dim);line-height:1.35}\n\n/* ---------- 核心视窗：5 秒施术动画 + 结果反馈 ---------- */\n@keyframes heroShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}\n.hero-card{\n  position:relative;height:178px;border-radius:20px;overflow:hidden;\n  margin-bottom:8px;border:2px solid #341526;background:#fff;\n  box-shadow:0 8px 22px rgba(229,72,143,.18);\n  display:flex;align-items:center;justify-content:center;\n  cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:manipulation;\n  transition:box-shadow .25s,border-color .25s;\n}\n.hero-card.is-casting{\n  border-color:var(--pink-deep);\n  box-shadow:0 0 0 4px rgba(255,131,188,.5),0 10px 28px rgba(229,72,143,.34);\n}\n.hero-card.is-success{\n  border-color:#1b9c68;\n  box-shadow:0 0 0 4px rgba(27,156,104,.35),0 10px 28px rgba(27,156,104,.24);\n}\n.hero-card.is-partial{\n  border-color:#d97706;\n  box-shadow:0 0 0 4px rgba(245,158,11,.36),0 10px 28px rgba(229,72,143,.24);\n}\n.hero-card.is-fail{\n  border-color:var(--danger);\n  box-shadow:0 0 0 4px rgba(223,56,90,.42),0 10px 28px rgba(223,56,90,.28);\n  animation:heroShake .42s ease;\n}\n#mini-cv{\n  position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;\n}\n#shell.tgt-user .hero-card,\n#shell.pure-mode .hero-card{\n  border-color:transparent;background:transparent;box-shadow:none;overflow:visible;\n}\n#shell.tgt-user #mini-cv,\n#shell.pure-mode #mini-cv{display:none}\n#shell.tgt-user .hero-card{height:224px}\n\n.hero-inner{\n  position:relative;z-index:2;width:100%;height:100%;padding:8px 10px;\n  display:flex;flex-direction:column;align-items:center;justify-content:center;\n}\n.hero-badges{\n  position:absolute;top:7px;left:9px;right:9px;display:flex;justify-content:space-between;align-items:center;gap:6px;\n}\n.hero-pill{\n  font-size:10px;font-weight:800;padding:2.5px 8px;border-radius:999px;\n  background:rgba(255,255,255,.94);border:1.5px solid var(--line-2);color:var(--ink);\n  box-shadow:0 2px 8px rgba(52,21,38,.12);\n}\n.hero-pill b{color:var(--pink-deep)}\n.hero-pill.frozen{background:#eef8ff;border-color:#5eb8eb;color:#1b6fa3}\n.hero-pill.ok{background:#ecfdf5;border-color:#1b9c68;color:#15784f}\n.hero-pill.fail{background:#fff1f3;border-color:var(--danger);color:var(--danger)}\n\n.hero-row{\n  display:flex;align-items:center;gap:14px;margin-top:8px;\n}\n#shell.tgt-user .hero-row,#shell.pure-mode .hero-row{\n  flex-direction:column;gap:8px;margin-top:4px;\n}\n\n.medallion-wrap{\n  position:relative;width:96px;height:96px;flex:none;display:grid;place-items:center;\n  transition:transform .16s cubic-bezier(.34,1.56,.64,1);\n}\n#shell.tgt-user .medallion-wrap,#shell.pure-mode .medallion-wrap{width:122px;height:122px}\n.medallion-wrap.pop{transform:scale(.90)}\n.medallion-ring{position:absolute;inset:-6px;width:calc(100% + 12px);height:calc(100% + 12px);pointer-events:none;transform:rotate(-90deg)}\n.medallion-ring circle{fill:none;stroke-linecap:round}\n.medallion-ring .trk{stroke:rgba(255,255,255,.82);stroke-width:5.5}\n.medallion-ring .cast-arc{stroke:var(--pink-deep);stroke-width:6;transition:stroke .2s}\n.hero-card.is-success .medallion-ring .cast-arc{stroke:#1b9c68}\n.hero-card.is-fail .medallion-ring .cast-arc{stroke:var(--danger)}\n.core-medallion{\n  position:relative;width:88px;height:88px;border-radius:50%;\n  background:#fff;border:3px solid #341526;\n  box-shadow:0 6px 18px rgba(176,34,102,.28),inset 0 0 0 2.5px var(--pink-soft);\n  display:grid;place-items:center;overflow:hidden;\n}\n#shell.tgt-user .core-medallion,#shell.pure-mode .core-medallion{width:110px;height:110px;border-width:3.5px}\n.core-medallion svg{width:76px;height:76px;display:block}\n#shell.tgt-user .core-medallion svg,#shell.pure-mode .core-medallion svg{width:92px;height:92px}\n.pct-float{\n  position:absolute;bottom:-6px;left:50%;transform:translateX(-50%);\n  padding:1.5px 8px;border-radius:999px;font-size:11px;font-weight:800;\n  background:#341526;color:#fff;border:2px solid #fff;white-space:nowrap;font-variant-numeric:tabular-nums;\n}\n.pct-float span{color:#ff9ccc;margin-left:1px;font-size:9.5px}\n\n.hero-txt{display:flex;flex-direction:column;align-items:flex-start;min-width:0;max-width:196px}\n#shell.tgt-user .hero-txt,#shell.pure-mode .hero-txt{align-items:center;text-align:center;max-width:280px}\n.comic-caption{\n  font-size:19px;font-weight:900;letter-spacing:.05em;color:#fff;line-height:1.18;\n  text-shadow:\n    -2px -2px 0 #341526, 2px -2px 0 #341526,\n    -2px  2px 0 #341526, 2px  2px 0 #341526,\n     0px -2px 0 #341526, 0px  2px 0 #341526,\n    -2px  0px 0 #341526, 2px  0px 0 #341526,\n     0px  4px 12px rgba(180,32,102,.42);\n}\n.comic-sub{\n  margin-top:5px;padding:2.5px 9px;border-radius:999px;font-size:10.5px;font-weight:700;\n  background:rgba(255,255,255,.94);color:var(--ink);border:1.5px solid var(--line-2);\n}\n\n/* 5 秒施术底部流光读条 */\n.hero-prog{\n  position:absolute;left:10px;right:10px;bottom:8px;z-index:3;\n  display:flex;align-items:center;gap:6px;\n}\n.hero-prog[hidden]{display:none}\n.hero-prog-track{\n  flex:1;height:8px;border-radius:999px;background:rgba(52,21,38,.18);\n  border:1.5px solid rgba(255,255,255,.9);overflow:hidden;\n}\n.hero-prog-fill{\n  height:100%;width:0%;border-radius:999px;\n  background:repeating-linear-gradient(-45deg,#ff83bc 0 7px,#e5488f 7px 14px);\n  background-size:28px 28px;animation:hlfxStripe .7s linear infinite;\n}\n.hero-prog-btn{\n  font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px;\n  background:#fff;border:1.5px solid var(--line-2);color:var(--pink-deep);white-space:nowrap;\n}\n\n/* 纯屏放映沉浸态 */\n#shell.pure-mode .tgtbar,\n#shell.pure-mode .console-controls,\n#shell.pure-mode .subject-deck,\n#shell.pure-mode .subject-strip{display:none !important}\n#shell.pure-mode #v-console{display:flex;flex-direction:column;justify-content:center}\n#shell.pure-mode .hero-card{height:360px;margin-bottom:0}\n#shell.pure-mode .medallion-wrap{transform:scale(1.16)}\n#shell.pure-mode .comic-caption{font-size:27px;margin-top:14px}\n\n/* ---------- 已生效催眠槽位 & 失败警报条 ---------- */\n.active-strip{\n  padding:7px 9px;border-radius:12px;margin-bottom:8px;\n  background:rgba(255,255,255,.94);border:1.5px solid var(--line);\n}\n.active-strip[hidden]{display:none}\n.active-hd{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:10.5px;font-weight:800;color:var(--dim);margin-bottom:5px}\n.active-hd-acts{display:flex;align-items:center;gap:4px;flex:none}\n.active-hd button{font-size:10px;font-weight:800;color:var(--danger);padding:1px 6px;border-radius:6px;background:var(--danger-a14)}\n.active-hd button[hidden]{display:none}\n.effect-pills{display:flex;flex-wrap:wrap;gap:5px}\n.effect-pills:empty{display:none}\n.other-active-bar{\n  margin-top:6px;padding-top:6px;border-top:1px dashed var(--line);\n  display:flex;flex-wrap:wrap;align-items:center;gap:4px;font-size:10px;color:var(--dim);\n}\n.other-active-bar.solo{margin-top:0;padding-top:0;border-top:0}\n.other-active-bar[hidden]{display:none}\n.other-pill{\n  display:inline-flex;align-items:center;gap:3px;padding:2px 7px;border-radius:999px;\n  font-size:10px;font-weight:700;background:#fff5fa;border:1px solid var(--line-2);color:var(--ink);\n}\n.other-pill.ice{background:#eef8ff;border-color:#5eb8eb;color:#1b6fa3}\n.other-pill.fail{background:#fff1f3;border-color:rgba(223,56,90,.46);color:#9f1b38}\n.fail-alert-acts{display:flex;flex-direction:column;gap:4px;flex:none}\n.fail-alert button.rescue-btn{background:var(--pink-soft);border-color:var(--line-2);color:var(--pink-deep)}\n.epill{\n  display:inline-flex;align-items:center;gap:4px;padding:3px 7px;border-radius:999px;\n  font-size:10.5px;font-weight:800;background:var(--pink-soft);border:1px solid var(--line-2);color:var(--pink-deep);\n}\n.epill.ice{background:#eef8ff;border-color:#5eb8eb;color:#1b6fa3}\n.epill button{font-size:10px;color:var(--dim);padding:0 2px;line-height:1}\n.epill button:hover{color:var(--danger)}\n\n.fail-alert{\n  padding:8px 10px;border-radius:12px;margin-bottom:8px;font-size:11px;line-height:1.45;\n  background:#fff1f3;border:1.5px solid rgba(223,56,90,.46);color:#9f1b38;\n  display:flex;justify-content:space-between;align-items:flex-start;gap:8px;\n}\n.fail-alert[hidden]{display:none}\n.fail-alert b{display:block;font-size:11.5px;margin-bottom:2px}\n.fail-alert button{\n  flex:none;font-size:10px;font-weight:800;padding:3px 7px;border-radius:7px;\n  background:#fff;border:1px solid rgba(223,56,90,.42);color:#b91c3c;\n}\n\n/* ---------- 通用护眼卡片 ---------- */\n.panel{\n  padding:10px 11px;border-radius:var(--r);background:var(--card);\n  border:1.5px solid var(--line);margin-bottom:8px;\n  box-shadow:0 3px 12px rgba(229,72,143,.06);\n}\n.panel h3{\n  margin:0 0 8px;font-size:11.5px;letter-spacing:.04em;color:var(--ink);\n  display:flex;align-items:center;justify-content:space-between;gap:6px;font-weight:800;\n}\n.panel h3 span.badge{\n  font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;\n  background:var(--pink-soft);border:1px solid var(--line-2);color:var(--pink-deep);letter-spacing:0;\n}\n\n/* ---------- 8 种差异化催眠术式网格 ---------- */\n.spells-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}\n.sp-btn{\n  padding:7px 3px 6px;border-radius:11px;background:var(--card-2);\n  border:1.5px solid var(--line);display:flex;flex-direction:column;align-items:center;gap:2px;\n  color:var(--dim);font-size:10px;font-weight:800;transition:all .14s;text-align:center;\n}\n.sp-btn b{font-size:14px;line-height:1;color:var(--pink-deep)}\n.sp-btn.on{\n  background:linear-gradient(135deg,var(--pink),var(--pink-deep));border-color:var(--pink-deep);\n  color:#fff;box-shadow:0 4px 12px var(--pink-a38);\n}\n.sp-btn.on b{color:#fff}\n.sp-btn.ice b{color:#2185c5}\n.sp-btn.ice.on{background:linear-gradient(135deg,#66bdf0,#2185c5);border-color:#2185c5}\n.sp-btn.purp b{color:var(--acc)}\n.sp-btn.purp.on{background:linear-gradient(135deg,#b568e8,#8d32cf);border-color:#8d32cf}\n.sp-btn.wake b{color:#d97706}\n.sp-btn.wake.on{background:linear-gradient(135deg,#f59e0b,#d97706);border-color:#d97706}\n.sp-btn:disabled{opacity:.48;cursor:not-allowed}\n.mode-desc{\n  margin-top:7px;font-size:11px;color:var(--dim);line-height:1.45;\n  padding:6px 8px;border-radius:10px;background:var(--pink-soft);border:1px solid var(--line);\n}\n.mode-desc b{color:var(--pink-deep)}\n.sub-box{\n  margin-top:8px;padding-top:8px;border-top:1px dashed var(--line-2);\n}\n.sub-box[hidden]{display:none}\n.sub-hd{\n  display:flex;align-items:center;justify-content:space-between;gap:6px;\n  font-size:10.5px;font-weight:800;color:var(--dim);margin-bottom:5px;\n}\n.sub-hd small{font-size:9.5px;font-weight:700;color:var(--dim-2)}\n.expose-row{display:flex;gap:5px;margin-top:6px}\n.expose-row[hidden]{display:none}\n.expose-row .inp{padding:5.5px 8px;font-size:11px}\n.tpl-box{margin-top:8px;padding-top:8px;border-top:1px dashed var(--line-2)}\n.tpl-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:5px}\n.tpl-btn{\n  padding:6px 7px;border-radius:10px;text-align:left;\n  background:#fff;border:1.5px solid var(--line);transition:all .14s;\n  display:flex;flex-direction:column;gap:2px;\n}\n.tpl-btn:hover{border-color:var(--pink-deep);background:var(--pink-soft)}\n.tpl-btn:active{transform:scale(.97)}\n.tpl-btn b{font-size:10.5px;color:var(--ink);font-weight:800;line-height:1.25}\n.tpl-btn small{font-size:9.5px;color:var(--dim);line-height:1.3;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}\n\n/* ---------- 成功率调节 & 失败后果选择 ---------- */\n.rate-row{display:flex;align-items:center;gap:8px;margin-bottom:7px}\n.rate-num{\n  font-size:20px;font-weight:900;color:var(--pink-deep);min-width:56px;\n  font-variant-numeric:tabular-nums;line-height:1;\n}\n.rate-num.low{color:var(--danger)}\n.rate-num.ok{color:var(--ok)}\n.rate-sl{flex:1}\n.chips{display:flex;flex-wrap:wrap;gap:5px}\n.chip{\n  padding:4.5px 8.5px;border-radius:9px;font-size:10.5px;font-weight:700;color:var(--dim);\n  background:var(--card-2);border:1.5px solid var(--line);transition:all .14s;\n}\n.chip.on{background:var(--pink-deep);border-color:var(--pink-deep);color:#fff}\n.chip:disabled{opacity:.45;cursor:not-allowed}\n\n/* ---------- 待传正文摘要草稿盒 ---------- */\n.draft-box{\n  padding:7px 10px;border-radius:11px;margin-bottom:7px;font-size:10.5px;line-height:1.45;\n  background:var(--pink-soft);border:1.5px solid var(--line-2);color:var(--ink);\n  display:flex;align-items:center;justify-content:space-between;gap:8px;\n}\n.draft-box.armed{background:#ecfdf5;border-color:rgba(27,156,104,.5);color:#12593b}\n.draft-box.armed-fail{background:#fff1f3;border-color:rgba(223,56,90,.5);color:#9f1b38}\n.draft-box b{color:var(--pink-deep)}\n.draft-box.armed b{color:var(--ok)}\n.draft-box.armed-fail b{color:var(--danger)}\n.draft-box button{\n  flex:none;font-size:10px;font-weight:800;padding:3px 7px;border-radius:7px;\n  background:#fff;border:1px solid var(--line-2);color:var(--pink-deep);\n}\n\n/* ---------- 暗示、实况、设置通用 ---------- */\n.rule-list{display:flex;flex-direction:column;gap:6px}\n.rule-item{\n  display:flex;align-items:flex-start;gap:8px;padding:8px 9px;border-radius:11px;\n  background:#fff;border:1.5px solid var(--line);transition:all .15s;cursor:pointer;\n}\n.rule-item.on{background:var(--pink-soft);border-color:var(--pink-deep)}\n.rule-item.heavy.on{background:rgba(246,232,255,.94);border-color:var(--acc)}\n.rule-chk{\n  width:16px;height:16px;border-radius:5px;flex:none;margin-top:1px;\n  border:1.5px solid var(--line-2);display:grid;place-items:center;font-size:11px;color:transparent;background:#fff;\n}\n.rule-item.on .rule-chk{background:var(--pink-deep);border-color:var(--pink-deep);color:#fff;font-weight:800}\n.rule-item.heavy.on .rule-chk{background:var(--acc);border-color:var(--acc);color:#fff}\n.rule-body{flex:1;min-width:0}\n.rule-title{font-size:11.5px;font-weight:800;color:var(--ink);display:flex;align-items:center;gap:5px;flex-wrap:wrap}\n.rule-title em{\n  font-style:normal;font-size:9.5px;padding:1px 6px;border-radius:6px;\n  background:var(--acc-a14);color:var(--acc);border:1px solid var(--acc-a38);\n}\n.rule-desc{font-size:10.5px;color:var(--dim);margin-top:2px;line-height:1.45}\n.rule-del{font-size:11px;color:var(--dim-2);padding:2px 5px;border-radius:6px;flex:none}\n.rule-del:hover{color:var(--danger);background:var(--danger-a14)}\n.add-row{display:flex;gap:6px;margin-top:8px}\n.inp{\n  width:100%;padding:7px 9px;border-radius:10px;font-size:11.5px;\n  background:#fff;border:1.5px solid var(--line-2);color:var(--ink);outline:none;\n}\n.inp:focus{border-color:var(--pink-deep);box-shadow:0 0 0 3px var(--pink-a12)}\n.sbtn{\n  padding:7px 11px;border-radius:10px;font-size:11.5px;font-weight:800;white-space:nowrap;\n  background:linear-gradient(135deg,var(--pink),var(--pink-deep));border:1px solid var(--pink-deep);\n  color:#fff;transition:all .14s;box-shadow:0 2px 8px var(--pink-a22);\n}\n.sbtn:active{transform:scale(.96)}\n.sbtn.ghost{background:#fff;border:1.5px solid var(--line-2);color:var(--ink);box-shadow:none}\n.sbtn.danger{background:var(--danger);border-color:var(--danger);color:#fff}\n.imprint-log{display:flex;flex-direction:column;gap:5px;max-height:168px;overflow-y:auto}\n.imp-row{\n  display:flex;justify-content:space-between;align-items:flex-start;gap:6px;\n  padding:6px 8px;border-radius:9px;background:#fff;border:1px solid var(--line);font-size:10.5px;line-height:1.4;\n}\n.imp-row time{font-size:9.5px;color:var(--dim-2);white-space:nowrap}\n\n.mind-feed{display:flex;flex-direction:column;gap:8px}\n.msg-card{\n  padding:10px 11px;border-radius:13px;background:#fff;border:1.5px solid var(--line);\n  font-size:12px;line-height:1.62;color:var(--ink);box-shadow:0 3px 10px rgba(229,72,143,.07);\n}\n.msg-card.user{background:var(--pink-soft);border-color:var(--line-2)}\n.msg-card.fail{background:#fff4f6;border-color:rgba(223,56,90,.42)}\n.msg-meta{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:10px;color:var(--dim-2);margin-bottom:5px}\n.msg-meta b{color:var(--pink-deep);font-size:10.5px}\n.msg-card.fail .msg-meta b{color:var(--danger)}\n.msg-delta{\n  display:inline-block;margin-top:5px;font-size:10px;font-weight:700;padding:2px 7px;border-radius:7px;\n  background:var(--pink-soft);color:var(--pink-deep);border:1px solid var(--line);\n}\n.msg-card.fail .msg-delta{background:#ffe6eb;color:var(--danger);border-color:rgba(223,56,90,.3)}\n.msg-heart{\n  margin-top:7px;padding:6px 9px;border-radius:9px;\n  background:rgba(248,236,255,.92);border:1px solid var(--acc-a38);\n  font-size:11px;color:#5e2285;line-height:1.45;font-weight:600;\n}\n.msg-heart b{color:var(--acc);font-size:10px;margin-right:4px}\n.empty-tip{text-align:center;padding:28px 14px;color:var(--dim);font-size:11.5px;line-height:1.6}\n\n.mount-box{\n  padding:10px 11px;border-radius:14px;background:#fff;border:1.5px solid var(--line-2);margin-bottom:9px;\n}\n.mount-hd{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px}\n.mount-hd b{font-size:12px}\n.tag-st{font-size:10px;padding:2px 8px;border-radius:999px;font-weight:800}\n.tag-st.ok{background:var(--ok-a14);color:var(--ok);border:1px solid rgba(27,156,104,.4)}\n.tag-st.off{background:var(--pink-soft);color:var(--pink-deep);border:1px solid var(--line-2)}\n.mount-note{font-size:10.5px;color:var(--dim);line-height:1.5;margin-bottom:8px}\n.btn-row{display:flex;gap:6px;flex-wrap:wrap}\n.row-sw{\n  display:flex;justify-content:space-between;align-items:center;gap:10px;\n  padding:7px 0;border-bottom:1px solid var(--line);font-size:11.5px;\n}\n.row-sw:last-child{border-bottom:0;padding-bottom:0}\n.row-sw small{display:block;font-size:10px;color:var(--dim);margin-top:2px;line-height:1.35}\n.sw{\n  width:42px;height:23px;border-radius:99px;flex:none;position:relative;\n  background:rgba(124,74,100,.22);border:1.5px solid var(--line-2);transition:background .2s;\n}\n.sw::after{\n  content:\"\";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;\n  background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.22);transition:transform .2s;\n}\n.sw.on{background:var(--pink-deep);border-color:var(--pink-deep)}\n.sw.on::after{transform:translateX(19px)}\n.heavy-drawer{\n  margin:4px 0 8px;padding:9px 10px;border-radius:12px;\n  background:rgba(248,238,255,.92);border:1.5px solid var(--acc-a38);\n}\n.heavy-drawer[hidden]{display:none}\n.heavy-drawer-hd{\n  display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:7px;\n  font-size:11px;font-weight:800;color:var(--acc);\n}\n.heavy-drawer-acts{display:flex;align-items:center;gap:5px}\n.heavy-drawer-acts button{\n  font-size:10px;font-weight:800;padding:2px 7px;border-radius:7px;\n  background:#fff;border:1px solid var(--acc-a38);color:var(--acc);\n}\n.heavy-drawer-note{\n  margin-top:7px;font-size:10px;line-height:1.45;color:var(--dim);\n}\n.heavy-drawer-note.warn{color:var(--danger);font-weight:700}\n.modal-card.heavy-warn{border-color:var(--acc)}\n.modal-card.heavy-warn h4{color:var(--acc)}\n.modal-note-list{\n  margin:0 0 11px;padding:8px 10px 8px 22px;border-radius:10px;\n  background:rgba(248,238,255,.88);border:1px solid var(--acc-a38);\n  font-size:10.5px;line-height:1.55;color:var(--ink);\n}\n.modal-note-list li{margin-bottom:3px}\n.modal-note-list li:last-child{margin-bottom:0}\n.ctl{margin-bottom:9px}\n.ctl:last-child{margin-bottom:0}\n.ctl-hd{display:flex;justify-content:space-between;align-items:center;font-size:11px;color:var(--dim);font-weight:700;margin-bottom:4px}\n.ctl-hd b{color:var(--pink-deep);font-variant-numeric:tabular-nums}\ninput[type=range]{\n  width:100%;height:6px;-webkit-appearance:none;appearance:none;\n  border-radius:99px;background:rgba(229,72,143,.22);outline:none;cursor:pointer;\n}\ninput[type=range]::-webkit-slider-thumb{\n  -webkit-appearance:none;width:17px;height:17px;border-radius:50%;\n  background:var(--pink-deep);border:2.5px solid #fff;box-shadow:0 2px 8px rgba(229,72,143,.45);\n}\ndetails.fold{\n  border-radius:var(--r);background:var(--card);border:1.5px solid var(--line);\n  margin-bottom:8px;overflow:hidden;\n}\ndetails.fold summary{\n  list-style:none;cursor:pointer;padding:9px 11px;font-size:11.5px;font-weight:800;\n  color:var(--ink);display:flex;justify-content:space-between;align-items:center;\n}\ndetails.fold summary::-webkit-details-marker{display:none}\ndetails.fold[open] summary{color:var(--pink-deep);border-bottom:1px solid var(--line)}\n.fold-body{padding:9px 11px}\n.pre-box{\n  margin:0;padding:8px 9px;border-radius:10px;background:#fff;\n  border:1px solid var(--line);font-size:10.5px;line-height:1.5;color:var(--ink);\n  white-space:pre-wrap;word-break:break-word;max-height:240px;overflow-y:auto;\n  font-family:ui-monospace,Consolas,monospace;\n}\n\n/* ---------- 底部施术操作栏 & 导航 ---------- */\n.dock{\n  position:relative;z-index:6;flex:none;\n  border-top:1.5px solid var(--line-2);\n  background:rgba(255,255,255,.94);backdrop-filter:blur(10px);\n  padding:8px 12px calc(var(--safe-b) + 6px);\n}\n@keyframes resistGlitch{\n  0%,100%{transform:translate(0,0)}\n  20%{transform:translate(-4px,1px)}\n  40%{transform:translate(4px,-1px)}\n  60%{transform:translate(-3px,-1px)}\n  80%{transform:translate(3px,1px)}\n}\n.resist-bar{display:flex;gap:6px;margin-bottom:7px}\n.resist-bar[hidden]{display:none}\n.resist-bar.is-glitch{animation:resistGlitch .34s linear 2}\n.sbtn.hijacked{\n  background:linear-gradient(135deg,#ff6eb4,#c82368);border-color:#c82368;color:#fff;\n  box-shadow:0 0 14px rgba(229,72,143,.52);\n}\n.pwr-wrap{display:flex;flex-direction:column;gap:6px;margin-bottom:7px}\n.say-row{display:flex;gap:5px}\n.say-row .inp{padding:6px 9px;font-size:11.5px}\n.pwr-row{display:grid;grid-template-columns:1.45fr 1fr;gap:6px}\n.pwr-main{\n  padding:9px 8px;border-radius:12px;font-size:12px;font-weight:800;letter-spacing:.04em;\n  background:linear-gradient(135deg,var(--pink),var(--pink-deep));color:#fff;\n  box-shadow:0 4px 14px var(--pink-a38);transition:all .14s;\n}\n.pwr-main.casting{background:linear-gradient(135deg,#b845e5,#e5488f)}\n.pwr-main:active{transform:scale(.97)}\n.pwr-sub{\n  padding:9px 6px;border-radius:12px;font-size:11px;font-weight:800;\n  background:var(--pink-soft);border:1.5px solid var(--line-2);color:var(--pink-deep);transition:all .14s;\n}\n.pwr-sub.armed{background:#ecfdf5;border-color:var(--ok);color:var(--ok)}\n.pwr-sub:active{transform:scale(.97)}\n.pwr-main:disabled,.pwr-sub:disabled{opacity:.55;cursor:not-allowed}\n.tabs{display:flex;align-items:stretch;gap:4px}\n.tab{\n  flex:1;padding:5px 2px;border-radius:10px;font-size:10px;color:var(--dim);\n  display:flex;flex-direction:column;align-items:center;gap:2px;font-weight:700;transition:all .14s;\n}\n.tab b{font-size:14px;line-height:1}\n.tab.on{background:var(--pink-soft);color:var(--pink-deep)}\n\n/* ---------- 弹窗 & 吐司 ---------- */\n.modal-mask{\n  position:absolute;inset:0;z-index:20;background:rgba(46,16,32,.56);\n  backdrop-filter:blur(4px);display:grid;place-items:center;padding:16px;\n}\n.modal-mask[hidden]{display:none}\n.modal-card{\n  width:100%;max-width:340px;padding:14px;border-radius:18px;\n  background:#fff;border:2px solid var(--pink);box-shadow:0 20px 50px rgba(52,21,38,.4);\n}\n.modal-card h4{margin:0 0 6px;font-size:13.5px;color:var(--pink-deep)}\n.modal-card p{margin:0 0 10px;font-size:11px;color:var(--dim);line-height:1.5}\n.toast{\n  position:absolute;left:50%;bottom:124px;transform:translateX(-50%) translateY(12px);\n  z-index:30;pointer-events:none;opacity:0;transition:opacity .22s,transform .22s;\n  max-width:88%;padding:8px 14px;border-radius:999px;font-size:11px;font-weight:700;\n  background:rgba(52,21,38,.92);border:1.5px solid var(--pink);color:#fff;\n  box-shadow:0 10px 26px rgba(52,21,38,.4);text-align:center;\n}\n.toast.show{opacity:1;transform:translateX(-50%) translateY(0)}\n\n/* ---------- 正文位置 5 秒施术 & 成败横幅（预览与酒馆正文共源样式） ---------- */\n@keyframes hlfxPulse{0%{transform:scale(.62);opacity:.92}100%{transform:scale(1.55);opacity:0}}\n@keyframes hlfxSpin{to{transform:rotate(360deg)}}\n@keyframes hlfxStripe{from{background-position:0 0}to{background-position:28px 0}}\n@keyframes hlfxBeat{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}\n@keyframes hlfxBurst{0%{box-shadow:0 0 0 0 rgba(255,104,174,.78)}100%{box-shadow:0 0 0 18px rgba(255,104,174,0)}}\n@keyframes hlfxDots{0%,80%,100%{opacity:.25;transform:translateY(0)}40%{opacity:1;transform:translateY(-2px)}}\n@keyframes hlfxFailShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-5px)}50%{transform:translateX(5px)}75%{transform:translateX(-3px)}}\n.hlfx-wrap{margin:0 0 10px;position:relative;font-family:var(--font,\"PingFang SC\",\"Microsoft YaHei\",system-ui,sans-serif)}\n.hlfx-card{\n  position:relative;overflow:hidden;border-radius:14px;padding:9px 11px;\n  background:linear-gradient(135deg,rgba(255,250,253,.96),rgba(255,232,244,.94));\n  border:1.5px solid rgba(229,72,143,.48);color:#341526;\n  box-shadow:0 5px 18px rgba(229,72,143,.18);transition:opacity .25s,border-color .25s,box-shadow .25s;\n}\n.hlfx-card.is-live::before{\n  content:\"\";position:absolute;inset:0;pointer-events:none;opacity:.14;\n  background:repeating-linear-gradient(-45deg,#ff83bc 0 7px,#fff 7px 14px);\n  background-size:28px 28px;animation:hlfxStripe 1.0s linear infinite;\n}\n.hlfx-card.is-burst{animation:hlfxBurst .65s ease-out}\n.hlfx-card.is-success{\n  background:linear-gradient(135deg,rgba(255,248,253,.97),rgba(243,254,248,.96));\n  border-color:rgba(27,156,104,.55);box-shadow:0 5px 18px rgba(27,156,104,.18);\n}\n.hlfx-card.is-fail{\n  background:linear-gradient(135deg,rgba(255,244,246,.97),rgba(255,225,232,.95));\n  border-color:rgba(223,56,90,.62);color:#5c1122;box-shadow:0 5px 18px rgba(223,56,90,.22);\n  animation:hlfxFailShake .42s ease;\n}\n.hlfx-card.is-user{\n  background:linear-gradient(135deg,rgba(255,244,247,.96),rgba(255,220,231,.95));\n  border-color:rgba(216,42,92,.58);box-shadow:0 5px 18px rgba(216,42,92,.22);\n}\n.hlfx-card.is-frozen{\n  background:linear-gradient(135deg,rgba(242,250,255,.96),rgba(222,243,255,.95));\n  border-color:rgba(76,169,224,.55);color:#14354d;box-shadow:0 5px 16px rgba(76,169,224,.20);\n}\n.hlfx-card.is-armed{\n  background:linear-gradient(135deg,rgba(244,254,249,.96),rgba(228,250,240,.95));\n  border-color:rgba(27,156,104,.52);color:#134a33;\n}\n.hlfx-card.is-done{\n  opacity:.82;padding:6px 10px;background:rgba(255,248,252,.88);\n  border-color:rgba(229,72,143,.24);box-shadow:none;\n}\n.hlfx-top{position:relative;z-index:1;display:flex;align-items:center;gap:9px}\n.hlfx-orb{\n  position:relative;width:32px;height:32px;flex:none;border-radius:50%;\n  background:#fff;border:2px solid #341526;display:grid;place-items:center;\n}\n.hlfx-orb i{position:absolute;inset:-4px;border-radius:50%;border:2px solid #ff78b8;opacity:0;pointer-events:none}\n.hlfx-card.is-live .hlfx-orb i.r1{animation:hlfxPulse 1.3s ease-out infinite}\n.hlfx-card.is-live .hlfx-orb i.r2{animation:hlfxPulse 1.3s ease-out .65s infinite}\n.hlfx-card.is-fail .hlfx-orb i{border-color:#df385a}\n.hlfx-card.is-success .hlfx-orb i{border-color:#1b9c68}\n.hlfx-card.is-frozen .hlfx-orb i{border-color:#5eb8eb;animation:none;opacity:.45}\n.hlfx-orb svg{width:22px;height:22px;display:block}\n.hlfx-card.is-live .hlfx-orb .hlfx-heart{transform-origin:50% 50%;animation:hlfxBeat .9s ease-in-out infinite}\n.hlfx-card.is-live .hlfx-orb .hlfx-dash{transform-origin:50% 50%;animation:hlfxSpin 3.6s linear infinite}\n.hlfx-main{flex:1;min-width:0}\n.hlfx-title-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}\n.hlfx-title{font-size:12.5px;font-weight:900;color:#c92472;letter-spacing:.03em}\n.hlfx-card.is-success .hlfx-title{color:#15784f}\n.hlfx-card.is-fail .hlfx-title{color:#be123c}\n.hlfx-card.is-frozen .hlfx-title{color:#1b6fa3}\n.hlfx-card.is-armed .hlfx-title{color:#15784f}\n.hlfx-card.is-done .hlfx-title{font-size:11.5px;color:#7c4a64}\n.hlfx-badge{\n  font-size:10px;font-weight:800;padding:1.5px 7px;border-radius:999px;\n  background:#fff;border:1px solid rgba(229,72,143,.35);color:#7c4a64;white-space:nowrap;\n}\n.hlfx-badge.gen{background:#e5488f;border-color:#e5488f;color:#fff}\n.hlfx-badge.ok{background:#1b9c68;border-color:#1b9c68;color:#fff}\n.hlfx-badge.fail{background:#df385a;border-color:#df385a;color:#fff}\n.hlfx-dots{display:inline-flex;gap:2px;margin-left:3px;vertical-align:middle}\n.hlfx-dots b{width:3.5px;height:3.5px;border-radius:50%;background:currentColor;display:inline-block;animation:hlfxDots 1.0s infinite}\n.hlfx-dots b:nth-child(2){animation-delay:.18s}\n.hlfx-dots b:nth-child(3){animation-delay:.36s}\n.hlfx-sub{font-size:10.5px;color:#7c4a64;margin-top:2px;font-weight:600;line-height:1.35}\n.hlfx-card.is-fail .hlfx-sub{color:#9f1b38}\n.hlfx-card.is-frozen .hlfx-sub{color:#3c6a8a}\n.hlfx-card.is-armed .hlfx-sub{color:#206d4d}\n.hlfx-bar{position:relative;z-index:1;height:6px;margin-top:7px;border-radius:99px;background:rgba(229,72,143,.16);overflow:hidden}\n.hlfx-bar i{\n  display:block;height:100%;border-radius:99px;transition:width .12s linear;\n  background:repeating-linear-gradient(-45deg,#ff83bc 0 7px,#e5488f 7px 14px);background-size:28px 28px;\n}\n.hlfx-card.is-live .hlfx-bar i{animation:hlfxStripe .75s linear infinite}\n.hlfx-card.is-success .hlfx-bar i{background:linear-gradient(90deg,#34d399,#1b9c68);animation:none}\n.hlfx-card.is-fail .hlfx-bar i{background:linear-gradient(90deg,#fb7185,#df385a);animation:none}\n.hlfx-card.is-frozen .hlfx-bar i{background:linear-gradient(90deg,#7ecdf8,#3b9bd9);animation:none}\n.hlfx-tags{position:relative;z-index:1;display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}\n.hlfx-tags span{\n  font-size:9.5px;font-weight:700;padding:1.5px 6px;border-radius:6px;\n  background:rgba(255,255,255,.88);border:1px solid rgba(229,72,143,.28);color:#8f3060;\n}\n.hlfx-acts{display:flex;align-items:center;gap:4px;flex:none}\n.hlfx-btn{\n  font-size:10px;font-weight:800;padding:3px 7px;border-radius:8px;cursor:pointer;\n  background:#fff;border:1px solid rgba(229,72,143,.35);color:#c92472;line-height:1.2;\n}\n.hlfx-btn:hover{background:#ffe6f2}\n.hlfx-card.is-slim{padding:6px 10px}\n.hlfx-card.is-slim .hlfx-orb{width:24px;height:24px}\n.hlfx-card.is-slim .hlfx-orb svg{width:16px;height:16px}\n.hlfx-card.is-slim .hlfx-bar,.hlfx-card.is-slim .hlfx-tags,.hlfx-card.is-done .hlfx-bar,.hlfx-card.is-done .hlfx-tags{display:none}\n\n/* ---------- 剧情引入按钮 & 弹窗 & 世界观/皮肤包管理卡片 ---------- */\n.say-row{display:flex;align-items:center;gap:6px}\n.say-row .inp{flex:1;min-width:0}\n.intro-trigger{\n  flex:none;font-size:10.5px;font-weight:800;padding:7px 9px;border-radius:10px;white-space:nowrap;\n  background:var(--pink-soft);border:1.5px solid var(--line-2);color:var(--pink-deep);\n}\n.intro-trigger.on{\n  background:linear-gradient(135deg,var(--pink),var(--pink-deep));border-color:transparent;color:#fff;\n  box-shadow:0 2px 8px var(--pink-a38);\n}\n.world-pill{\n  font-size:9.5px;font-weight:800;padding:2px 7px;border-radius:999px;white-space:nowrap;\n  background:var(--pink-soft);border:1px solid var(--line-2);color:var(--pink-deep);\n  margin-left:4px;vertical-align:middle;\n}\n.world-custom-row{display:flex;flex-direction:column;gap:6px;margin-top:7px}\n.world-custom-row[hidden]{display:none}\n.skin-pack-list{display:flex;flex-direction:column;gap:7px;margin-top:8px}\n.skin-card{\n  display:flex;align-items:center;gap:9px;padding:8px 10px;border-radius:12px;\n  background:var(--card-2);border:1.5px solid var(--line);transition:border-color .15s,box-shadow .15s;\n}\n.skin-card.active{border-color:var(--pink-deep);box-shadow:0 3px 12px var(--pink-a22)}\n.skin-swatches{display:flex;align-items:center;flex:none}\n.skin-swatches i{\n  width:15px;height:15px;border-radius:50%;border:1.5px solid rgba(255,255,255,.92);\n  box-shadow:0 1px 4px rgba(0,0,0,.18);margin-left:-5px;display:block;\n}\n.skin-swatches i:first-child{margin-left:0}\n.skin-meta{flex:1;min-width:0}\n.skin-meta b{display:block;font-size:11.5px;color:var(--ink);line-height:1.25}\n.skin-meta small{display:block;font-size:9.5px;color:var(--dim);margin-top:2px;line-height:1.35}\n.skin-acts{display:flex;align-items:center;gap:4px;flex:none}\n.skin-btn{\n  font-size:10px;font-weight:800;padding:4px 8px;border-radius:8px;white-space:nowrap;\n  background:var(--pink-soft);border:1px solid var(--line-2);color:var(--pink-deep);\n}\n.skin-btn.primary{background:linear-gradient(135deg,var(--pink),var(--pink-deep));border-color:transparent;color:#fff}\n.skin-btn.ok{background:var(--ok-a14);border-color:rgba(27,156,104,.35);color:var(--ok)}\n.skin-btn.del{background:var(--danger-a14);border-color:rgba(223,56,90,.28);color:var(--danger)}\n.skin-btn:disabled{opacity:.55;cursor:wait}\n.intro-presets{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px}\n.intro-preset{\n  text-align:left;padding:7px 8px;border-radius:10px;background:var(--card-2);\n  border:1.5px solid var(--line);transition:border-color .15s;\n}\n.intro-preset.on,.intro-preset:hover{border-color:var(--pink-deep);background:var(--pink-soft)}\n.intro-preset b{display:block;font-size:11px;color:var(--ink)}\n.intro-preset small{display:block;font-size:9.5px;color:var(--dim);margin-top:2px;line-height:1.3}\n.intro-ta{\n  width:100%;min-height:74px;padding:8px 10px;border-radius:10px;resize:vertical;\n  background:#fff;border:1.5px solid var(--line-2);font-size:11.5px;line-height:1.45;color:var(--ink);\n  margin-bottom:9px;\n}\n.intro-holder-bar{\n  display:flex;align-items:center;justify-content:space-between;gap:6px;\n  padding:6px 8px;border-radius:9px;background:var(--card-2);border:1px solid var(--line);\n  font-size:10.5px;color:var(--dim);margin-bottom:8px;\n}\n.intro-holder-bar b{color:var(--ink)}\n.intro-holder-bar button{\n  font-size:10px;font-weight:800;padding:2px 7px;border-radius:7px;\n  background:var(--pink-soft);border:1px solid var(--line-2);color:var(--pink-deep);\n}\n\n@media (prefers-reduced-motion:reduce){\n  *{transition-duration:.01ms !important;animation-duration:.01ms !important}\n  .hlfx-card::before,.hlfx-orb i,.hlfx-orb .hlfx-heart,.hlfx-orb .hlfx-dash,.hlfx-bar i,.hlfx-dots b,.hero-prog-fill{animation:none !important}\n}\n";
  var HTML = "<div id=\"shell\" data-skin=\"modern\">\n  <style id=\"skin-pack-style\"></style>\n  <div class=\"phone-cam\" aria-hidden=\"true\"></div>\n  <canvas id=\"full-cv\"></canvas>\n\n  <!-- ============ 顶栏 ============ -->\n  <header class=\"bar\">\n    <div class=\"brand\">\n      <div class=\"logo\" aria-hidden=\"true\">\n        <svg viewBox=\"0 0 28 28\" xmlns=\"http://www.w3.org/2000/svg\">\n          <circle cx=\"14\" cy=\"14\" r=\"12\" fill=\"#fff\"/>\n          <circle cx=\"14\" cy=\"14\" r=\"10.2\" fill=\"none\" stroke=\"#ff83bc\" stroke-width=\"2.4\"/>\n          <circle cx=\"14\" cy=\"14\" r=\"6\" fill=\"none\" stroke=\"#ff83bc\" stroke-width=\"2.2\"/>\n          <path d=\"M14 16.8s-3.6-2.3-3.6-4.4a2 2 0 0 1 3.6-1.2 2 2 0 0 1 3.6 1.2c0 2.1-3.6 4.4-3.6 4.4z\" fill=\"#e5488f\"/>\n        </svg>\n      </div>\n      <div class=\"brand-txt\">\n        <b>HYPNO<i>·</i>LINK</b>\n        <small id=\"brand-sub\">v0.8.1 · 世界观×多人判定仪</small>\n      </div>\n    </div>\n    <span class=\"pill-stat\" id=\"run-pill\"><i></i><span id=\"run-pill-txt\">待施术</span></span>\n    <button class=\"bar-btn\" id=\"btn-pure\" type=\"button\" title=\"纯屏放映（切换全屏粉白同心环）\" aria-label=\"纯屏放映\">◎</button>\n    <button class=\"bar-btn\" id=\"btn-size\" type=\"button\" title=\"切换全屏/窗口\" aria-label=\"切换全屏\">⤢</button>\n    <button class=\"bar-btn\" id=\"btn-close\" type=\"button\" aria-label=\"收起面板\">✕</button>\n  </header>\n\n  <!-- ============ 作用对象两段切换 ============ -->\n  <div class=\"tgtbar\" id=\"tgt-bar\" role=\"tablist\" aria-label=\"催眠操控关系\">\n    <button type=\"button\" data-tgt=\"char\" class=\"on\">你催眠 TA</button>\n    <button type=\"button\" data-tgt=\"user\">TA 催眠你</button>\n  </div>\n\n  <!-- ============ 页签一：单次施术台 ============ -->\n  <section class=\"stage\" id=\"v-console\">\n    <div class=\"subject-deck\" id=\"subject-deck\">\n      <div class=\"subject-strip\" id=\"subject-strip\" hidden>\n        <span class=\"subject-main-txt\">受术目标：<b id=\"subject-label\">未指定</b><button type=\"button\" class=\"world-pill\" id=\"btn-world-jump\" title=\"切换世界观介质与皮肤\">◎ 现代</button></span>\n        <div class=\"subject-acts\">\n          <button type=\"button\" id=\"btn-pick-subject\">换人</button>\n          <button type=\"button\" id=\"btn-add-target\" title=\"添加同场人物独立追踪（最多5人）\">+ 加人</button>\n          <button type=\"button\" class=\"tbtn-group\" id=\"btn-toggle-group\" title=\"切换对在场全员群体施术\">🌐 全员</button>\n        </div>\n      </div>\n      <div class=\"target-chips-row\" id=\"target-chips-row\" hidden></div>\n      <div class=\"group-roll-bar\" id=\"group-roll-bar\" hidden>\n        <span class=\"grb-lbl\">群体判定</span>\n        <div class=\"chips\" id=\"group-roll-chips\"></div>\n        <div class=\"group-roll-hint\" id=\"group-roll-hint\" hidden></div>\n      </div>\n    </div>\n\n    <!-- 5 秒施术回显屏（操控者护眼局部小屏 / 受术者破框全屏） -->\n    <div class=\"hero-card\" id=\"hero-stage\" title=\"轻点小屏预览波纹；施术中可点击读条旁快进\">\n      <canvas id=\"mini-cv\"></canvas>\n      <div class=\"hero-inner\">\n        <div class=\"hero-badges\">\n          <span class=\"hero-pill\" id=\"hero-spell-tag\">术式：<b>绝对服从</b></span>\n          <button type=\"button\" class=\"hero-pill\" id=\"hero-rate-tag\" title=\"点击前往设置页调整成功率与失败后果\">成功率 <b>75%</b> ⚙</button>\n        </div>\n        <div class=\"hero-row\">\n          <div class=\"medallion-wrap\" id=\"medallion-wrap\">\n            <svg class=\"medallion-ring\" viewBox=\"0 0 146 146\" aria-hidden=\"true\">\n              <circle class=\"trk\" cx=\"73\" cy=\"73\" r=\"66\"/>\n              <circle class=\"cast-arc\" id=\"ring-cast\" cx=\"73\" cy=\"73\" r=\"66\" stroke-dasharray=\"0 414.7\"/>\n            </svg>\n            <div class=\"core-medallion\" id=\"core-medallion\"></div>\n            <div class=\"pct-float\" id=\"hero-pct-pill\"><b id=\"val-pct\">待命</b></div>\n          </div>\n          <div class=\"hero-txt\">\n            <div class=\"comic-caption\" id=\"comic-caption\">准备施术~</div>\n            <div class=\"comic-sub\" id=\"val-status-sub\">选好术式与意识层次，5 秒直出成败</div>\n          </div>\n        </div>\n      </div>\n      <div class=\"hero-prog\" id=\"hero-prog\" hidden>\n        <div class=\"hero-prog-track\"><div class=\"hero-prog-fill\" id=\"hero-prog-fill\"></div></div>\n        <button type=\"button\" class=\"hero-prog-btn\" id=\"btn-skip-cast\">快进</button>\n        <button type=\"button\" class=\"hero-prog-btn\" id=\"btn-cancel-cast\">中止</button>\n      </div>\n    </div>\n\n    <div class=\"console-controls\">\n      <!-- 当前已生效催眠效果槽 -->\n      <div class=\"active-strip\" id=\"active-strip\" hidden>\n        <div class=\"active-hd\">\n          <span id=\"active-strip-title\">当前已生效催眠（0 项）</span>\n          <div class=\"active-hd-acts\">\n            <button type=\"button\" id=\"btn-clear-effects\">全部解除</button>\n            <button type=\"button\" id=\"btn-clear-all-targets\" hidden>全员清空</button>\n          </div>\n        </div>\n        <div class=\"effect-pills\" id=\"effect-pills\"></div>\n        <div class=\"other-active-bar\" id=\"other-active-bar\" hidden></div>\n      </div>\n\n      <!-- 施术失败警报条 -->\n      <div class=\"fail-alert\" id=\"fail-alert\" hidden>\n        <div>\n          <b id=\"fail-alert-title\">✕ 上次施术失败</b>\n          <span id=\"fail-alert-desc\"></span>\n        </div>\n        <div class=\"fail-alert-acts\">\n          <button type=\"button\" id=\"btn-rescue-target\" class=\"rescue-btn\" hidden>切去救场</button>\n          <button type=\"button\" id=\"btn-dismiss-fail\">知道了</button>\n        </div>\n      </div>\n\n      <!-- 8 种独立催眠术式 -->\n      <div class=\"panel\" id=\"spells-panel\">\n        <h3>选择催眠术式（一击施术完毕） <span class=\"badge\" id=\"spell-badge\">绝对服从</span></h3>\n        <div class=\"spells-grid\" id=\"spells-grid\"></div>\n        <div class=\"mode-desc\" id=\"spell-desc\"></div>\n        <div class=\"sub-box\" id=\"ignore-subbar\" hidden>\n          <div class=\"sub-hd\"><span>认知蒙蔽模式</span><small>可对单个旁观者破口制造抓包反差</small></div>\n          <div class=\"chips\" id=\"ignore-mode-chips\"></div>\n          <div class=\"expose-row\" id=\"expose-row\" hidden>\n            <input class=\"inp\" id=\"inp-expose-who\" placeholder=\"指定要解除遮蔽的旁观者（如：推门进来的同事/路过好友）\">\n          </div>\n        </div>\n        <div class=\"sub-box\" id=\"layer-box\">\n          <div class=\"sub-hd\"><span>受术意识层次（体感反差）</span><small id=\"layer-badge\">随术式默认</small></div>\n          <div class=\"chips\" id=\"layer-chips\"></div>\n          <div class=\"mode-desc\" id=\"layer-desc\" style=\"margin-top:6px\"></div>\n        </div>\n      </div>\n    </div>\n  </section>\n\n  <!-- ============ 页签二：暗示与常识改写库 ============ -->\n  <section class=\"stage\" id=\"v-imprint\" hidden>\n    <div class=\"subject-strip\" id=\"content-mode-bar\">\n      <span>当前内容档位：<b id=\"content-mode-txt\">自适应 · NSFW · 常规露骨</b></span>\n      <button type=\"button\" id=\"btn-goto-cfg\">开关设置</button>\n    </div>\n\n    <div class=\"panel\">\n      <h3>后催眠触发词库（供「⚡ 后催眠」术式植入） <span class=\"badge\" id=\"cnt-triggers\">0 已勾选</span></h3>\n      <div class=\"rule-list\" id=\"list-triggers\"></div>\n      <div class=\"add-row\">\n        <input class=\"inp\" id=\"inp-trig-key\" placeholder=\"触发词/动作（如：弹响指）\" style=\"max-width:42%\">\n        <input class=\"inp\" id=\"inp-trig-eff\" placeholder=\"条件反射反应…\">\n        <button type=\"button\" class=\"sbtn\" id=\"btn-add-trig\">添</button>\n      </div>\n    </div>\n\n    <div class=\"panel\">\n      <h3>常识改写规则库（供「✦ 常识改写」术式刻入） <span class=\"badge\" id=\"cnt-rewrites\">0 已勾选</span></h3>\n      <div class=\"rule-list\" id=\"list-rewrites\"></div>\n      <div class=\"add-row\">\n        <input class=\"inp\" id=\"inp-rw-title\" placeholder=\"规则名\" style=\"max-width:34%\">\n        <input class=\"inp\" id=\"inp-rw-desc\" placeholder=\"改写后的常识或认知内容…\">\n        <button type=\"button\" class=\"sbtn\" id=\"btn-add-rw\">添</button>\n      </div>\n    </div>\n\n    <div class=\"panel\">\n      <h3>唤醒解除后的记忆残留</h3>\n      <div class=\"chips\" id=\"post-chips\"></div>\n    </div>\n\n    <div class=\"panel\">\n      <h3>潜意识已刻录档案 <span class=\"badge\" id=\"cnt-imprints\">0 条</span></h3>\n      <div class=\"imprint-log\" id=\"imprint-log\"></div>\n      <div class=\"btn-row\" style=\"margin-top:8px\">\n        <button type=\"button\" class=\"sbtn ghost\" id=\"btn-clear-imprints\">清空档案</button>\n      </div>\n    </div>\n  </section>\n\n  <!-- ============ 页签三：实况与模拟正文 ============ -->\n  <section class=\"stage\" id=\"v-mind\" hidden>\n    <div class=\"panel\" style=\"margin-bottom:8px\">\n      <h3>附带施术指令 / 口头命令 <span class=\"badge\" id=\"mind-env-badge\">本地模拟</span></h3>\n      <div class=\"add-row\" style=\"margin-top:0\">\n        <input class=\"inp\" id=\"mind-input\" placeholder=\"输入具体催眠命令（如：忘了刚才的事、原地站好…）\">\n        <button type=\"button\" class=\"sbtn\" id=\"btn-mind-send\">施术</button>\n      </div>\n      <div class=\"chips\" id=\"quick-whispers\" style=\"margin-top:7px\"></div>\n      <div class=\"tpl-box\">\n        <div class=\"sub-hd\"><span>场景导演模板（点选填框后改括号内容）</span><small>自动切至对应术式</small></div>\n        <div class=\"tpl-grid\" id=\"scene-templates\"></div>\n      </div>\n    </div>\n\n    <div id=\"preview-chat-fx\"></div>\n    <div class=\"mind-feed\" id=\"mind-feed\"></div>\n  </section>\n\n  <!-- ============ 页签四：设置与世界书 ============ -->\n  <section class=\"stage\" id=\"v-config\" hidden>\n    <div class=\"mount-box\">\n      <div class=\"mount-hd\">\n        <b>当前角色卡 · 催眠世界书装配</b>\n        <span class=\"tag-st off\" id=\"wb-status-tag\">本地预览</span>\n      </div>\n      <div class=\"mount-note\" id=\"wb-status-note\">未检测到酒馆助手，当前为全功能离线模拟预览模式；导入酒馆助手后将自动同步至当前角色卡。</div>\n      <div class=\"btn-row\">\n        <button type=\"button\" class=\"sbtn\" id=\"btn-mount\">装配到当前卡</button>\n        <button type=\"button\" class=\"sbtn danger\" id=\"btn-unmount\">彻底清理并解绑</button>\n      </div>\n    </div>\n\n    <!-- 世界观介质（极省 Token 动态注入） & 扩展皮肤包（按需下载/卸载） -->\n    <div class=\"panel\" id=\"world-skin-panel\">\n      <h3>世界观介质 &amp; 整套皮肤包 <span class=\"badge\" id=\"skin-storage-badge\">本地占用 0 KB</span></h3>\n      <div style=\"font-size:10.5px;color:var(--dim);margin-bottom:6px;line-height:1.4\">\n        <b>当前世界观与催眠介质</b>（仅向 AI 注入当前所选的 ~65 字规则，不堆砌多份世界书，极致省 Token）\n      </div>\n      <div class=\"chips\" id=\"world-chips\"></div>\n      <div class=\"world-custom-row\" id=\"world-custom-row\" hidden>\n        <input class=\"inp\" id=\"inp-custom-world\" placeholder=\"自定义世界观（如：克苏鲁民国 / 校园怪谈 / 蒸汽朋克）\">\n        <input class=\"inp\" id=\"inp-custom-medium\" placeholder=\"自定义催眠介质（如：镀银怀表 / 红色眼镜 / 灵异磁带）\">\n      </div>\n      <div class=\"mode-desc\" id=\"world-medium-desc\" style=\"margin-top:6px\"></div>\n      <div class=\"row-sw\" style=\"margin-top:8px\">\n        <div><b>切换世界观时自动启用已下载皮肤</b><small>未下载的扩展皮肤不会强制下载，可按喜好手动挑选占用空间</small></div>\n        <button type=\"button\" class=\"sw on\" id=\"sw-skin-follow\" aria-label=\"世界观联动皮肤开关\"></button>\n      </div>\n      <div class=\"skin-pack-list\" id=\"skin-pack-list\"></div>\n    </div>\n\n    <div class=\"panel\">\n      <h3>成人内容与尺度开关 <span class=\"badge\" id=\"cfg-tier-badge\">NSFW · 常规露骨</span></h3>\n      <div class=\"row-sw\">\n        <div><b>NSFW 成人内容</b><small>总开关：开启解锁成人情欲术式与互动描写；关闭切为纯心理催眠（SFW）</small></div>\n        <button type=\"button\" class=\"sw on\" id=\"sw-nsfw\" aria-label=\"NSFW 成人内容开关\"></button>\n      </div>\n      <div class=\"row-sw\" id=\"row-explicit\">\n        <div><b>露骨直写（关＝忍耐暗爽）</b><small>仅 NSFW 下生效：关闭后不直写器官体液，改写失焦、腿软、语滞与克制不住的服从</small></div>\n        <button type=\"button\" class=\"sw on\" id=\"sw-explicit\" aria-label=\"露骨直写开关\"></button>\n      </div>\n      <div class=\"row-sw\">\n        <div><b>极限支配与改造</b><small>默认关闭；开启后展开高阶内容面板，支持按个人偏好逐项启用或屏蔽（开启将联动启用 NSFW）</small></div>\n        <button type=\"button\" class=\"sw\" id=\"sw-heavy\" aria-label=\"极限支配与改造开关\"></button>\n      </div>\n      <div class=\"heavy-drawer\" id=\"heavy-drawer\" hidden>\n        <div class=\"heavy-drawer-hd\">\n          <span>已展开 · 极限支配与改造子项 <b id=\"heavy-cnt-txt\">(4/4)</b></span>\n          <div class=\"heavy-drawer-acts\">\n            <button type=\"button\" id=\"btn-heavy-all\">全选</button>\n            <button type=\"button\" id=\"btn-heavy-imprint\">去暗示页</button>\n          </div>\n        </div>\n        <div class=\"rule-list\" id=\"heavy-opts-list\"></div>\n        <div class=\"heavy-drawer-note\" id=\"heavy-drawer-note\">未勾选的子项将自动写入 AI 禁止清单并同步隐藏对应暗示条目；已装配角色卡请点上方「装配到当前卡」刷新。</div>\n      </div>\n      <div class=\"row-sw\" style=\"display:block\">\n        <div style=\"margin-bottom:6px\"><b>受术者生理适配</b><small>默认「自适应」完全跟角色卡原设性别与关系走，也可显式指定女体 / 男体 / 双性</small></div>\n        <div class=\"chips\" id=\"body-chips\"></div>\n      </div>\n    </div>\n\n    <!-- 成功率与失败后果控制（默认 75%） -->\n    <div class=\"panel\" id=\"rate-panel\">\n      <h3>施术成功率 &amp; 失败后果 <span class=\"badge\" id=\"rate-tier-badge\">高概率成功</span></h3>\n      <div class=\"rate-row\">\n        <div class=\"rate-num\" id=\"rate-num\">75%</div>\n        <div class=\"rate-sl\">\n          <input type=\"range\" id=\"rng-rate\" min=\"0\" max=\"100\" step=\"5\" value=\"75\" aria-label=\"施术成功率\">\n        </div>\n      </div>\n      <div class=\"chips\" id=\"rate-presets\" style=\"margin-bottom:9px\"></div>\n      <div style=\"font-size:10.5px;font-weight:800;color:var(--dim);margin-bottom:5px\">失败时触发的效果分支</div>\n      <div class=\"chips\" id=\"fail-mode-chips\"></div>\n      <div class=\"mode-desc\" id=\"fail-mode-desc\" style=\"margin-top:6px\"></div>\n    </div>\n\n    <div class=\"panel\">\n      <h3>施术动画与正文特效</h3>\n      <div class=\"row-sw\">\n        <div><b>正文位置 5 秒动效横幅</b><small>发动催眠时在酒馆正文同步展示 5 秒「XXX 启动中…」流光读条，结束即时定格成功或失败结果（纯 DOM，零污染 AI）</small></div>\n        <button type=\"button\" class=\"sw on\" id=\"sw-chatfx\" aria-label=\"正文位置动效横幅开关\"></button>\n      </div>\n      <div class=\"row-sw\">\n        <div><b>「唤醒解除」免判定必成</b><small>开启后「☀ 唤醒解除」固定 100% 成功；关闭则按当前成功率判定（可演“催眠太深叫不醒”）</small></div>\n        <button type=\"button\" class=\"sw on\" id=\"sw-wake-sure\" aria-label=\"唤醒解除必成开关\"></button>\n      </div>\n      <div class=\"row-sw\">\n        <div><b>反抗按钮劫持演出</b><small>「TA 催眠你」且已中催眠时，连点「挣扎脱离」会触发故障抖动并将按钮篡改为顺从指令（点唤醒或全部解除即复原）</small></div>\n        <button type=\"button\" class=\"sw on\" id=\"sw-hijack\" aria-label=\"反抗按钮劫持演出开关\"></button>\n      </div>\n      <div class=\"row-sw\">\n        <div><b>正文横幅样式</b><small>标准流光横幅（含 5 秒进度条与标签）或极简单行流光条</small></div>\n        <div class=\"chips\" id=\"fxstyle-chips\"></div>\n      </div>\n      <div class=\"row-sw\">\n        <div><b>同心环流动方向</b><small>小窗与全屏均生效：向外荡漾扩散或向内吸魂收缩</small></div>\n        <div class=\"chips\" id=\"flow-chips\"></div>\n      </div>\n      <div class=\"row-sw\">\n        <div><b>中心圆徽章样式</b><small>状态变脸眼眸（清醒 / 施术旋涡 / 成功爱心眼 / 失败警觉眼）或经典爱心旋纹</small></div>\n        <div class=\"chips\" id=\"icon-chips\"></div>\n      </div>\n      <div class=\"btn-row\" style=\"margin-top:8px\">\n        <button type=\"button\" class=\"sbtn ghost\" id=\"btn-demo-fx\">✦ 模拟 5 秒施术与正文特效</button>\n      </div>\n    </div>\n\n    <div class=\"panel\">\n      <h3>与角色卡的联动</h3>\n      <div class=\"ctl\">\n        <div class=\"ctl-hd\"><span>受术者 / 对方名字（多人卡留空用卡名）</span><button type=\"button\" class=\"sbtn ghost\" id=\"btn-scan-chars\" style=\"padding:2px 7px;font-size:10px\">扫描候选</button></div>\n        <input class=\"inp\" id=\"inp-holder\" placeholder=\"留空自动使用角色卡名称\">\n      </div>\n      <div class=\"row-sw\">\n        <div><b>提取角色隐秘心声（&lt;HYPNO&gt;）</b><small>允许 AI 在文末附带角色内心独白并自动从正文剥离显示在「实况」页</small></div>\n        <button type=\"button\" class=\"sw on\" id=\"sw-heart\" aria-label=\"心声提取开关\"></button>\n      </div>\n      <div class=\"row-sw\">\n        <div><b>直接生成触发方式</b><small>5 秒施术结束后自动生成正文走的通道</small></div>\n        <div class=\"chips\" id=\"sendmode-chips\"></div>\n      </div>\n      <div class=\"row-sw\">\n        <div><b>单次实时注入</b><small>关闭时仅靠世界书读取聊天变量</small></div>\n        <button type=\"button\" class=\"sw on\" id=\"sw-inject\" aria-label=\"实时注入开关\"></button>\n      </div>\n      <div class=\"row-sw\">\n        <div><b>沉浸防出戏守则（世界书条目）</b><small>开启后额外写入防元词出戏与去生硬套话守则；若当前预设已自带同类文风约束，保持关闭即可避免冲突</small></div>\n        <button type=\"button\" class=\"sw\" id=\"sw-antiooc\" aria-label=\"沉浸防出戏守则开关\"></button>\n      </div>\n    </div>\n\n    <div class=\"panel\">\n      <h3>感官声效 &amp; 界面偏好</h3>\n      <div class=\"row-sw\">\n        <div><b>Web Audio 施术声效</b><small>5 秒蓄能波纹、成功和弦或失败警报破裂音，平时零持续噪音</small></div>\n        <button type=\"button\" class=\"sw on\" id=\"sw-audio\" aria-label=\"催眠声效开关\"></button>\n      </div>\n      <div class=\"ctl\" style=\"margin-top:8px\">\n        <div class=\"ctl-hd\"><span>音效音量</span><b id=\"lbl-vol\">45%</b></div>\n        <input type=\"range\" id=\"rng-vol\" min=\"5\" max=\"100\" value=\"45\">\n      </div>\n      <div class=\"row-sw\">\n        <div><b>按键触觉微震</b><small>Android 支持；iOS / 桌面端自动由音效兜底</small></div>\n        <button type=\"button\" class=\"sw on\" id=\"sw-hap\" aria-label=\"按键微震开关\"></button>\n      </div>\n      <div class=\"row-sw\">\n        <div><b>全屏形态（底部安全区出口）</b><small>顶栏 ⤢ 被遮挡时也可从这里退出全屏</small></div>\n        <button type=\"button\" class=\"sw\" id=\"s-fit\" aria-label=\"全屏切换\"></button>\n      </div>\n      <div class=\"row-sw\" style=\"display:block\">\n        <div style=\"margin-bottom:6px\"><b>悬浮球偏好（脚本版生效）</b><small>仅存本机 localStorage，不影响聊天记录</small></div>\n        <div class=\"chips\" id=\"ball-chips\"></div>\n      </div>\n    </div>\n\n    <details class=\"fold\">\n      <summary>实时状态快照（AI 本轮读到的内容） <span id=\"snap-len\">0 字</span></summary>\n      <div class=\"fold-body\">\n        <pre class=\"pre-box\" id=\"pre-snapshot\"></pre>\n        <div class=\"btn-row\" style=\"margin-top:7px\">\n          <button type=\"button\" class=\"sbtn ghost\" id=\"btn-copy-snap\">复制快照</button>\n          <button type=\"button\" class=\"sbtn ghost\" id=\"btn-sync-now\">立即同步变量</button>\n        </div>\n      </div>\n    </details>\n\n    <details class=\"fold\">\n      <summary>内置世界书条目预览 <span id=\"wb-preview-meta\">0 条</span></summary>\n      <div class=\"fold-body\">\n        <pre class=\"pre-box\" id=\"pre-wb\"></pre>\n      </div>\n    </details>\n\n    <details class=\"fold\">\n      <summary>运行诊断日志 <span id=\"log-cnt\">0 条</span></summary>\n      <div class=\"fold-body\">\n        <pre class=\"pre-box\" id=\"pre-log\"></pre>\n        <div class=\"btn-row\" style=\"margin-top:7px\">\n          <button type=\"button\" class=\"sbtn ghost\" id=\"btn-copy-log\">复制日志</button>\n          <button type=\"button\" class=\"sbtn ghost\" id=\"btn-clear-log\">清空</button>\n        </div>\n      </div>\n    </details>\n  </section>\n\n  <!-- ============ 底部施术操作栏 & 导航 ============ -->\n  <footer class=\"dock\">\n    <div class=\"resist-bar\" id=\"resist-bar\" hidden>\n      <button type=\"button\" class=\"sbtn\" id=\"btn-resist\" style=\"flex:1\">咬牙稳神（下轮成功率 -15%）</button>\n      <button type=\"button\" class=\"sbtn danger\" id=\"btn-beg-stop\">挣扎脱离</button>\n    </div>\n\n    <div class=\"pwr-wrap\" id=\"pwr-wrap\">\n      <div class=\"draft-box\" id=\"draft-box\">\n        <span id=\"draft-txt\">待施术：<b>绝对服从</b>（成功率 75% · 5 秒判定）</span>\n        <button type=\"button\" id=\"btn-unarm\" hidden>撤回挂载</button>\n      </div>\n      <div class=\"say-row\">\n        <input class=\"inp\" id=\"quick-say\" placeholder=\"附一句催眠命令或情境提示（选填）…\">\n        <button type=\"button\" class=\"intro-trigger\" id=\"btn-intro-open\" title=\"剧情引入前戏（不立即催眠，填入酒馆输入框可自由编辑）\">❖ 引入</button>\n      </div>\n      <div class=\"pwr-row\">\n        <button type=\"button\" class=\"pwr-main\" id=\"btn-cast-now\">✦ 发动催眠（5秒直出结果）</button>\n        <button type=\"button\" class=\"pwr-sub\" id=\"btn-arm-next\">✎ 施术后填输入框</button>\n      </div>\n    </div>\n\n    <nav class=\"tabs\" id=\"nav-tabs\">\n      <button type=\"button\" class=\"tab on\" data-go=\"console\"><b>◎</b>施术</button>\n      <button type=\"button\" class=\"tab\" data-go=\"imprint\"><b>✦</b>暗示</button>\n      <button type=\"button\" class=\"tab\" data-go=\"mind\"><b>◈</b>实况</button>\n      <button type=\"button\" class=\"tab\" data-go=\"config\"><b>⚙</b>设置</button>\n      <button class=\"tab\" id=\"tab-hide\" type=\"button\" aria-label=\"收起面板\"><b>⌄</b>收起</button>\n  </nav>\n  </footer>\n\n  <!-- ============ 装配 / 选人确认窗 ============ -->\n  <div class=\"modal-mask\" id=\"modal-mask\" hidden>\n    <div class=\"modal-card\">\n      <h4 id=\"modal-title\">装配催眠设定到当前角色卡</h4>\n      <p id=\"modal-desc\">首次发动催眠将写入精简世界书「HYPNO·LINK 催眠设定」并同步状态变量；也可先仅本地试玩不改动角色卡。</p>\n      <div class=\"chips\" id=\"modal-chars\" style=\"margin-bottom:8px\"></div>\n      <input class=\"inp\" id=\"modal-name-inp\" placeholder=\"留空默认用当前角色卡名\" style=\"margin-bottom:10px\">\n      <div class=\"btn-row\">\n        <button type=\"button\" class=\"sbtn\" id=\"modal-ok\" style=\"flex:1\">装配并发动</button>\n        <button type=\"button\" class=\"sbtn ghost\" id=\"modal-trial\">仅本地试玩</button>\n        <button type=\"button\" class=\"sbtn ghost\" id=\"modal-cancel\">取消</button>\n      </div>\n    </div>\n  </div>\n\n  <!-- ============ 极限支配与改造 · 首次开启注意说明弹窗 ============ -->\n  <div class=\"modal-mask\" id=\"heavy-modal-mask\" hidden>\n    <div class=\"modal-card heavy-warn\">\n      <h4>开启「极限支配与改造」前请确认</h4>\n      <p>本扩展档位包含刺激度更高的成人支配与感官改造设定，默认处于折叠隐藏状态：</p>\n      <ul class=\"modal-note-list\">\n        <li>展开后提供 4 项独立子开关（默认全选），可随时取消任意不喜欢的子项，未勾项将自动禁止生成；</li>\n        <li>开启本档位将自动联动启用 NSFW 成人内容；若当前角色卡已装配世界书，调整后记得点「装配到当前卡」刷新；</li>\n        <li>本提示仅首次开启时弹出一次，确认后本机将自动记住不再重复打扰。</li>\n      </ul>\n      <div class=\"btn-row\">\n        <button type=\"button\" class=\"sbtn\" id=\"heavy-modal-ok\" style=\"flex:1\">我已知晓并展开</button>\n        <button type=\"button\" class=\"sbtn ghost\" id=\"heavy-modal-cancel\">暂不开启</button>\n      </div>\n    </div>\n  </div>\n\n  <!-- ============ 剧情引入（暂不催眠 · 填入酒馆输入框自由编辑）弹窗 ============ -->\n  <div class=\"modal-mask\" id=\"intro-modal-mask\" hidden>\n    <div class=\"modal-card\">\n      <h4>❖ 剧情引入前戏（暂不发动催眠）</h4>\n      <p>自然引入催眠介质的出场、掉落或初见摸索；挂起后 AI 严禁抢跑催眠、严禁提前抓包或颠倒道具归属方。</p>\n      <div class=\"intro-holder-bar\">\n        <span>道具持有方：<b id=\"intro-holder-lbl\">玩家</b> ｜ 介质：<b id=\"intro-medium-lbl\">催眠手机</b></span>\n        <button type=\"button\" id=\"btn-intro-flip\">互换归属</button>\n      </div>\n      <div class=\"intro-presets\" id=\"intro-presets\"></div>\n      <textarea class=\"intro-ta\" id=\"intro-draft-inp\" placeholder=\"可自由编辑引入剧情，点击下方按钮将自动填入酒馆输入框（不自动发送）…\"></textarea>\n      <div class=\"btn-row\">\n        <button type=\"button\" class=\"sbtn\" id=\"intro-modal-ok\" style=\"flex:1\">✎ 填入酒馆输入框（挂起引入）</button>\n        <button type=\"button\" class=\"sbtn ghost\" id=\"intro-modal-cancel\">取消</button>\n      </div>\n    </div>\n  </div>\n\n  <div class=\"toast\" id=\"toast\" role=\"status\" aria-live=\"polite\"></div>\n</div>";

  var host = DOC.createElement("div");
  host.id = "__hypnolink_host__";
  host.style.cssText = "position:fixed;inset:0;z-index:2147483001;display:none;pointer-events:none;";
  var root = host.attachShadow({ mode: "open" });
  var styleEl = DOC.createElement("style"); styleEl.textContent = CSS; root.appendChild(styleEl);
  var holder = DOC.createElement("div"); holder.innerHTML = HTML; while (holder.firstChild) root.appendChild(holder.firstChild);
  MOUNT(host);
  var shellEl = root.querySelector("#shell");
  if (shellEl) { shellEl.style.position = "fixed"; shellEl.style.pointerEvents = "auto"; }

  /* ---------- 悬浮球 ---------- */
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
  var BALL_ID = "__hypnolink_ball__", BALL_POS_KEY = "hypnolink_ball_pos", BALL_PREF_KEY = "hypnolink_ball_pref";
  var bStyle = DOC.createElement("style"); bStyle.id = BALL_ID + "_css";
  bStyle.textContent = "#" + BALL_ID + "{position:fixed;right:12px;bottom:112px;width:58px;height:58px;z-index:2147483001;cursor:pointer;user-select:none;touch-action:none;border-radius:50%;transition:transform .22s,box-shadow .25s;box-shadow:0 8px 22px rgba(176,34,102,.38)}"
    + "#" + BALL_ID + ".live{box-shadow:0 0 24px rgba(255,104,174,.88)}"
    + "#" + BALL_ID + ".red{box-shadow:0 0 26px rgba(230,70,118,.92)}"
    + "#" + BALL_ID + ":active{transform:scale(.91)}";
  try { (DOC.head || DOC.body).appendChild(bStyle); } catch (e) {}
  var ball = DOC.createElement("div"); ball.id = BALL_ID; ball.setAttribute("role", "button"); ball.title = "HYPNO·LINK 催眠仪（可拖动）";
  ball.innerHTML = HYPNO_BALL_SVG("hlb"); MOUNT(ball);
  function syncBallPref() {
    try {
      var p = JSON.parse(localStorage.getItem(BALL_PREF_KEY) || "{}");
      var sz = (p.size === 44 || p.size === 58 || p.size === 72) ? p.size : 58;
      ball.style.width = sz + "px"; ball.style.height = sz + "px";
    } catch (e) {}
  }
  syncBallPref();
  var ballPulse = setInterval(function () {
    if (!HL_S) return;
    var hasAct = !!(HL_S.activeEffects && HL_S.activeEffects.length > 0);
    var lastFail = !!(HL_S.lastOutcome && !HL_S.lastOutcome.ok);
    ball.classList.toggle("live", !!(HL_S.casting || HL_S.armed || HL_S.frozen || hasAct));
    ball.classList.toggle("red", lastFail || !!(HL_S.target === "user" && (HL_S.casting || hasAct)));
  }, 300);

  /* ---------- 最先绑定开合与生存兜底 ---------- */
  var opened = false, stopped = false;
  function applyOpen() { if (stopped) return; sweepOrphans(host, ball, bStyle); host.style.display = opened ? "block" : "none"; ball.style.display = opened ? "none" : "block"; }
  function open() { if (stopped) return; opened = true; applyOpen(); setTimeout(layout, 0); }
  function collapse() { if (stopped) return; opened = false; applyOpen(); }
  function toggle() { if (stopped) return; opened = !opened; applyOpen(); if (opened) setTimeout(layout, 0); }
  var closeBtn = root.querySelector("#btn-close");
  if (closeBtn) { closeBtn.style.display = "grid"; closeBtn.addEventListener("click", collapse); }
  var hideTab = root.querySelector("#tab-hide");
  if (hideTab) hideTab.addEventListener("click", function (e) { e.stopPropagation(); collapse(); });
  setTimeout(function () { if (!WIN.__hypnolink_ready) { collapse(); console.log("[HYPNO·LINK] 启动未完成，已自动收起面板防遮挡"); } }, 2500);

  /* 悬浮球拖动 + 点按 */
  var bDrag = null;
  ball.addEventListener("pointerdown", function (e) {
    var r = ball.getBoundingClientRect();
    bDrag = { sx: e.clientX, sy: e.clientY, ox: r.left, oy: r.top, moved: false };
    try { ball.setPointerCapture(e.pointerId); } catch (err) {}
  });
  ball.addEventListener("pointermove", function (e) {
    if (!bDrag) return;
    var dx = e.clientX - bDrag.sx, dy = e.clientY - bDrag.sy;
    if (!bDrag.moved && dx * dx + dy * dy > 36) bDrag.moved = true;
    if (!bDrag.moved) return;
    var vp = viewport(); var sz = ball.offsetWidth || 58;
    ball.style.right = "auto"; ball.style.bottom = "auto";
    ball.style.left = Math.min(Math.max(6, bDrag.ox + dx), vp.w - sz - 6) + "px";
    ball.style.top = Math.min(Math.max(6, bDrag.oy + dy), vp.h - sz - 6) + "px";
  });
  ball.addEventListener("pointerup", function () {
    if (!bDrag) return;
    var wasMoved = bDrag.moved; bDrag = null;
    if (!wasMoved) toggle();
    else { try { localStorage.setItem(BALL_POS_KEY, ball.style.left + "," + ball.style.top); } catch (e) {} }
  });
  try {
    var sp = (localStorage.getItem(BALL_POS_KEY) || "").split(",");
    if (sp.length === 2 && sp[0].indexOf("px") > 0) { ball.style.right = "auto"; ball.style.bottom = "auto"; ball.style.left = sp[0]; ball.style.top = sp[1]; }
  } catch (e) {}

  function viewport() {
    var w = WIN.innerWidth || (DOC.documentElement && DOC.documentElement.clientWidth) || 360;
    var h = WIN.innerHeight || (DOC.documentElement && DOC.documentElement.clientHeight) || 640;
    return { w: w > 0 ? w : 360, h: h > 0 ? h : 640 };
  }
  var ROOT = root;

  /* ==================== 同源主逻辑 ==================== */
(function () {
  'use strict';

  var VERSION = '0.8.1';
  var CAST_DURATION_MS = 5000;
  var WB_NAME = 'HYPNO·LINK 催眠设定';
  var INJECT_ID = 'hypnolink_live_state';
  var STORAGE_LOCAL = 'hypnolink_local_v5';
  var STORAGE_CHAT_PREFIX = 'hypnolink_chat_v1_';
  var STORAGE_PREF = 'hypnolink_pref_v5';
  var SKIN_PACK_PREFIX = 'hypnolink_skin_pack_v1_';
  var SKIN_REPO_OWNER = 'fJForever';
  var SKIN_REPO_NAME = 'HYPNO-LINK';
  var SKIN_REPO_BRANCH = 'main';
  var FIT_KEY = 'hypnolink_fit_mode';
  var BALL_PREF_KEY = 'hypnolink_ball_pref';

  /* ---------- 基础工具（保留精确签名以匹配打包脚本替换规则） ---------- */
  function $(s) { return ROOT.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(ROOT.querySelectorAll(s)); }
  function hostDoc() { return (typeof DOC !== 'undefined' && DOC) ? DOC : document; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function nowStr() {
    var d = new Date();
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ':' + ('0' + d.getSeconds()).slice(-2);
  }
  var LOGS = [];
  function log(msg) {
    LOGS.push('[' + nowStr() + '] ' + msg);
    if (LOGS.length > 160) LOGS.shift();
    try { console.log('[HYPNO·LINK] ' + msg); } catch (e) {}
    var el = $('#pre-log'), cnt = $('#log-cnt');
    if (el) el.textContent = LOGS.join('\n');
    if (cnt) cnt.textContent = LOGS.length + ' 条';
  }
  var toastTm = 0;
  function toast(msg) {
    var el = $('#toast'); if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTm);
    toastTm = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }
  function copyText(txt, okMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { toast(okMsg || '已复制'); }).catch(fallback);
        return;
      }
    } catch (e) {}
    fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.style.cssText = 'position:fixed;opacity:0;left:-9999px';
      MOUNT(ta);
      ta.select();
      try { document.execCommand('copy'); toast(okMsg || '已复制'); } catch (e) { toast('复制失败，请手动选中'); }
      ta.remove();
    }
  }

  /* ---------- 8 种差异化催眠术式（一击施术完毕，各具独立剧情效果） ---------- */
  var SPELLS = [
    {
      id: 'obey', ico: '♛', name: '绝对服从', short: '绝对服从', cls: '',
      desc: '一击接管意志：受术者立刻眼神微散、无条件服从施术者下达的口头命令，不再反驳或拖延。',
      sfwEffect: '受术者意志已被彻底接管，对施术者的每道指令都会乖乖立刻执行，语气温顺、不再抗辩。',
      nsfwEffect: '受术者意志彻底臣服，眼神迷离而顺从，无论施术者下达多么亲密羞耻的命令都会立刻照做、绝不抗拒。'
    },
    {
      id: 'rewrite', ico: '✦', name: '常识改写', short: '常识改写', cls: 'purp',
      desc: '将「暗示」页勾选的常识改写规则一次性刻入潜意识，受术者把扭曲后的新常识视作天经地义。',
      sfwEffect: '所选常识改写规则已彻底覆盖受术者原有观念，TA 觉得这些设定本就理所当然、毫无违和感。',
      nsfwEffect: '所选常识改写规则已彻底覆写受术者的羞耻与认知基准，TA 会发自内心认同新常识并自然配合展现反差失态。'
    },
    {
      id: 'ignore', ico: '◌', name: '认知蒙蔽', short: '认知蒙蔽', cls: '',
      desc: '经典「无视存在 / 当成空气」催眠：施术者做任何举动或触碰，受术者都视若无睹并自动脑补合理化。',
      sfwEffect: '受术者进入认知遮蔽态：对施术者眼前的异常举动与存在感视而不见，照常处理手头日常并把异样自动脑补成错觉。',
      nsfwEffect: '受术者进入认知遮蔽态：就算被施术者近身触碰、拨弄衣物或摆布，嘴上和表面仍强行当成“风吹/错觉/日常小事”继续手头动作，唯有止不住的脸红喘息与颤抖泄露出真实感受。'
    },
    {
      id: 'trigger', ico: '⚡', name: '后催眠植入', short: '后催眠', cls: '',
      desc: '把勾选的触发词（弹响指、特定暗号）一次性埋入潜意识：平时看似如常，暗号一响瞬间条件反射。',
      sfwEffect: '已勾选的后催眠触发词已成功深埋入潜意识；受术者表面看似清醒，但只要暗号响起就会瞬间脑海空白并执行条件反射。',
      nsfwEffect: '已勾选的后催眠触发词已成功植入潜意识；哪怕此刻装作清醒，只要暗号一响就会立刻双腿发软、呼吸骤乱并条件反射执行设定反应。'
    },
    {
      id: 'freeze', ico: '❄', name: '时间停止', short: '时间停止', cls: 'ice',
      desc: '瞬间冻结受术者时间与感官，肢体定格任凭摆布；冻结中再次施术即「解冻」，积压感官瞬间爆发。',
      sfwEffect: '受术者的时间与肢体已彻底静止定格，无法说话或反抗；直到解除时停才会瞬间回神。',
      nsfwEffect: '受术者的时间与行动彻底静止定格，任凭施术者近身端详、摆弄姿势或留下痕迹；一旦解除时停，冻结期间积压的全部感官冲击将在一瞬间炸开。'
    },
    {
      id: 'sensitize', ico: '♥', name: '体质改造', sfwName: '深度倾心', short: '体质改造', sfwShort: '深度倾心', cls: 'purp',
      desc: 'NSFW：直接重写全身敏感度与快感阈值（在设置中开启「极限支配与改造」可进一步拓展高阶改造）；SFW：改为涌起强烈倾慕与依赖。',
      sfwEffect: '受术者的情感认知被温柔改写，对施术者涌起毫无防备的倾心、信任与强烈依赖感，下意识想靠近讨好。',
      nsfwEffect: '受术者的全身敏感阈值已被彻底改写放大：耳后、脖颈、腰腹与私密敏感带一碰即酥软发抖，甚至光听施术者低语就忍不住燥热潮润（若开启「极限支配与改造」并启用对应子项，可同步触发相应高阶改造反应）。'
    },
    {
      id: 'amnesia', ico: '☾', name: '记忆消除', short: '记忆消除', cls: '',
      desc: '一键抹除或篡改刚才发生的不利记忆（极适合在“施术失败被抓包”或事后用来无痕善后！）。',
      sfwEffect: '受术者关于刚才指定片段的记忆已被干净抹除并无缝缝合，先前产生的怀疑、怒气或尴尬全部消失，只觉刚才只是正常眨了个眼。',
      nsfwEffect: '受术者关于刚才发生过的失态、亲密接触或抓包争执的记忆已被干净抹除或覆盖为“彼此约好的正常小事”，只剩身体莫名发烫发软的微妙违和感。'
    },
    {
      id: 'wake', ico: '☀', name: '唤醒解除', short: '唤醒解除', cls: 'wake',
      desc: '解除当前全部已生效催眠并恢复清醒，并按「醒后残留」设定演绎全记得羞耻、梦境模糊或完全失忆。',
      sfwEffect: '所有催眠效果均已解除，受术者恢复清醒并按醒后残留规则演绎回神后的反应。',
      nsfwEffect: '所有催眠效果均已解除，受术者猛然回神并按醒后残留规则面对凌乱现状与残留悸动。'
    }
  ];

  function spellDisplay(sp) {
    if (!sp) return SPELLS[0];
    if (sp.id === 'freeze' && getCurrentSlot().frozen) {
      return { id: 'freeze', ico: '❄', name: '解除时停', short: '解冻恢复', cls: 'ice', desc: '解除受术者的时间停止冻结，让冻结期间积压的全部动作、触感与冲击在一瞬间涌回意识！' };
    }
    if (sp.id === 'ignore' && S.ignoreMode === 'expose') {
      return {
        id: 'ignore', ico: '◌', name: '定向解除遮蔽', short: '解除遮蔽', cls: 'purp',
        desc: '仅对指定旁观者撤除认知遮蔽：正在受催眠的主目标仍毫无察觉，而目击者会瞬间看清眼前反常一幕陷入错愕。'
      };
    }
    if (!S.nsfw && sp.sfwName) {
      return Object.assign({}, sp, { name: sp.sfwName, short: sp.sfwShort || sp.sfwName });
    }
    return sp;
  }
  function getSpell(id) {
    for (var i = 0; i < SPELLS.length; i++) if (SPELLS[i].id === id) return SPELLS[i];
    return SPELLS[0];
  }

  /* ---------- 受术意识层次（细化清醒度与心理反差体感） ---------- */
  var MIND_LAYERS = [
    {
      id: 'auto', name: '随术式默认', short: '随术式默认',
      desc: '按所选术式本身的特性自然演绎，不额外覆盖受术者的清醒程度。',
      sfwPrompt: '', nsfwPrompt: ''
    },
    {
      id: 'body', name: '清醒身控', short: '清醒身控',
      desc: '意识 100% 清醒且清楚知道荒谬，嘴上与眼神都在羞恼抗拒，但身体却完全不受控地照做。',
      sfwPrompt: '【意识层次 · 清醒身控】受术者头脑完全清醒，能清晰意识到当前举动的荒谬与违和，神情与言语会显露错愕或抗拒，但肢体与动作完全不受主观意志支配、仍会精准执行施术指令。',
      nsfwPrompt: '【意识层次 · 清醒身控】受术者理智完全清醒，清楚感受到每一分触感与羞耻，眼神惊慌、嘴上不断否认抗拒或微颤求饶，但身体与生理反应却彻底背叛主观意愿、自动迎合并严格执行指令。'
    },
    {
      id: 'cognition', name: '认知覆写', short: '认知覆写',
      desc: '局部认知与常识被直接改写，真心觉得理所当然；若试图深究违和处会瞬间思维卡壳并自动合理化。',
      sfwPrompt: '【意识层次 · 认知覆写】受术者具备自主思考能力，但被改写的认知模块会令其把异常设定视作天经地义；每当试图深究漏洞时便会短暂思维阻滞，随后顺理成章地自我合理化。',
      nsfwPrompt: '【意识层次 · 认知覆写】受术者对扭曲后的羞耻与关系基准深信不疑，以平常心认真配合亲密指令而无丝毫违和；一旦隐约觉察怪异就会瞬间思维卡壳，自动将其合理化为理所当然的日常。'
    },
    {
      id: 'blind', name: '感知盲区', short: '感知盲区',
      desc: '在感知中切出固定盲区，对施术者及贴身交互本身毫无察觉，以为自己正独自维持寻常状态。',
      sfwPrompt: '【意识层次 · 感知盲区】受术者自以为清醒如常，但感官中已被切出固定盲区：完全意识不到施术者的存在或正在发生的异常干涉，只照常处理手头日常并把偶发的动静当成幻觉。',
      nsfwPrompt: '【意识层次 · 感知盲区】受术者自认为正独自处在寻常日常中，根本感知不到施术者正在近身触碰或摆布自己，嘴上仍平静做着日常举动，只有不受控的泛红、颤抖与急促呼吸泄露出真实体感。'
    }
  ];
  function getMindLayer(id) {
    for (var i = 0; i < MIND_LAYERS.length; i++) if (MIND_LAYERS[i].id === id) return MIND_LAYERS[i];
    return MIND_LAYERS[0];
  }

  /* ---------- 场景导演快捷模板（一键填框微调，自动匹配术式） ---------- */
  var SCENE_TEMPLATES = [
    {
      id: 'tpl_obey', title: '单点强制指令', sub: '指定场所与具体行动',
      spell: 'obey', layer: 'auto', ignoreMode: 'mask',
      sfw: '【情境指令】在[当前场所]让对方顺从执行：[填写具体行动]，保持其原有语气与性格反差。',
      nsfw: '【情境指令】在[当前场所]让对方顺从配合：[填写具体亲密动作]，展现理智微颤与生理反应。'
    },
    {
      id: 'tpl_mask', title: '公开场合视若无睹', sub: '旁观者自动合理化',
      spell: 'ignore', layer: 'auto', ignoreMode: 'mask',
      sfw: '【公开蒙蔽】在[办公室/教室/商场]做出[异常举动]，周围人与目标都视作寻常小事照常活动。',
      nsfw: '【公开蒙蔽】在[会议室/电梯/车厢]贴近摆布，周围旁观者视若无睹、目标强装如常却难掩微颤。'
    },
    {
      id: 'tpl_expose', title: '定向解除遮蔽抓包', sub: '仅让单个目击者看清',
      spell: 'ignore', layer: 'auto', ignoreMode: 'expose',
      sfw: '【解除遮蔽】仅对旁观者[填写目击者身份/名字]撤除遮蔽，使其瞬间看清眼前反常画面陷入错愕。',
      nsfw: '【解除遮蔽】仅对旁观者[填写目击者身份/名字]撤除遮蔽，使其清晰目睹亲密纠缠，主目标仍浑然不觉。'
    },
    {
      id: 'tpl_body', title: '清醒身控极强反差', sub: '脑子清醒但身体照做',
      spell: 'obey', layer: 'body', ignoreMode: 'mask',
      sfw: '【清醒身控】让目标头脑保持清醒，在[当前场所]边惊愕反驳边不受控制地完成[具体动作]。',
      nsfw: '【清醒身控】让目标意识完全清醒，嘴上羞恼否认却管不住身体主动摆出[羞耻姿态/动作]。'
    },
    {
      id: 'tpl_freeze', title: '时间停止摆布解冻', sub: '定格留痕再瞬间爆发',
      spell: 'freeze', layer: 'auto', ignoreMode: 'mask',
      sfw: '【时间停止】在[当前场所]定格目标，悄悄调整[姿态/随身物品]并准备看其解冻回神的反应。',
      nsfw: '【时间停止】定格目标后肆意近身端详并留下[贴身痕迹/摆好姿势]，等待解冻瞬间感官一齐涌回。'
    },
    {
      id: 'tpl_clean', title: '记忆消除无痕善后', sub: '抹除抓包或失态片段',
      spell: 'amnesia', layer: 'auto', ignoreMode: 'mask',
      sfw: '【记忆善后】干净抹除目标刚才关于[尴尬/怀疑片段]的记忆，无缝接回先前正常对话。',
      nsfw: '【记忆善后】干净抹除刚才[亲密失态/被抓包瞬间]的记忆，只留下身体莫名发烫的微妙违和。'
    }
  ];

  /* ---------- 失败后果分支（可自动分级，也可手动指定方便导演剧情） ---------- */
  var FAIL_MODES = [
    {
      id: 'auto', ico: '🎲', name: '随机分级',
      desc: '按失败时的掷骰偏离度自动判定后果：险些成功→察觉异样；中度失败→不知施术人；严重失败→当场发现是你；极端爆雷→反噬/将计就计。'
    },
    {
      id: 'weird', ico: '😵', name: '察觉异样',
      short: '对象察觉自己有点奇怪',
      desc: '轻度失败：对象突然晃神发懵、耳热心悸或莫名发软，觉得自己状态不对劲、隐隐警觉，但还没联想到催眠。',
      promptChar: '【施术失败 · 察觉异样】本次催眠未能接管受术者意识。受术者感到一阵突如其来的头晕晃神、视线短暂发花或莫名心悸发软，皱眉甩了甩头，疑惑地觉得自己“今天怎么有点奇怪/不太对劲”，警惕心上升但暂时没联想到催眠，也没有怀疑到你头上。',
      promptUser: '【TA 施术失败 · 你察觉异样】TA 试图对你发动催眠但没成功。你只觉眼前莫名晃了一下、脑袋发沉了一瞬，立刻回神觉得状态不对劲并暗自提防，但尚未确定原因。'
    },
    {
      id: 'unknown', ico: '👁', name: '不知施术人',
      short: '发现被催眠但不知施术人是谁',
      desc: '中度失败：对象猛然惊醒识破自己遭到催眠干涉、警觉戒备，但完全不知道施术者就是你！',
      promptChar: '【施术失败 · 识破催眠但不知施术人是谁】本次催眠中途崩裂。受术者猛然惊醒并明确意识到自己刚才遭到了某种催眠干涉（脑海闪过残影或违和指令），顿时又惊又怒、神经紧绷地环顾四周排查可疑之处，但完全没察觉施术人正是面前的玩家，甚至可能下意识向玩家求助或警惕地询问“你有没有觉得不对劲”。',
      promptUser: '【TA 施术失败 · 你识破催眠但不知幕后是谁】你猛然挣脱一阵诡异的精神牵引，清楚意识到有人在暗中对自己施放催眠，但一时抓不到证据确定是不是 TA 干的。'
    },
    {
      id: 'caught', ico: '🚨', name: '当场抓包是你',
      short: '当场发现试图催眠并暴露介质',
      desc: '重度失败：对方直勾勾盯住施术者藏匿或举起的催眠介质与小动作，当场抓包识破催眠意图！',
      promptChar: '【施术失败 · 当场抓包发现你尝试催眠】本次催眠彻底失败且暴露！受术者眼尖看清了玩家暗中动用的「{{MEDIUM_VISUAL}}」（或施术时的古怪举动与命令），瞬间识破正是玩家在试图催眠自己！受术者按原设性格立刻激烈反应（震怒质问、冷笑逼近、伸手抢夺介质、拉开距离戒备或反过来审问你究竟想干什么）。',
      promptUser: '【TA 施术失败 · 你当场抓包 TA】你一眼看穿 TA 暗中举起的「{{MEDIUM_VISUAL}}」，当场识破 TA 正想催眠你！主动权瞬间回到你手里，TA 露出慌乱、狡辩或索性撕破脸的反应。'
    },
    {
      id: 'backfire', ico: '🌀', name: '反噬 / 将计就计',
      short: '催眠反噬或被将计就计反杀',
      desc: '戏剧彩蛋失败：要么波纹畸变半吊子错乱/反弹震晕施术者自己，要么对象看穿后故意假装中招等你凑近再反杀！',
      promptChar: '【施术失败 · 催眠反噬 / 将计就计】本次催眠发生剧烈畸变失败！请结合角色性格二选一精彩演绎：（A）受术者其实已经清醒识破了你的企图，却坏笑着故意假装眼神失焦顺从，等你放下戒心凑近时反客为主将你反制戏弄；（B）催眠波纹发生畸变走偏或反弹，只生效了滑稽尴尬的半截效果，甚至震得施术者自己先头晕耳热、局面失控。',
      promptUser: '【TA 施术失败 · 反噬 / 你将计就计】TA 的催眠波纹中途走偏反噬，令 TA 自己先晃神失态，或者让你得以看穿企图、顺势假装中招准备反杀。'
    }
  ];

  function getFailMode(id) {
    for (var i = 0; i < FAIL_MODES.length; i++) if (FAIL_MODES[i].id === id) return FAIL_MODES[i];
    return FAIL_MODES[0];
  }
  function pickFailureOutcome(modeId, roll, rate) {
    if (modeId && modeId !== 'auto') return getFailMode(modeId);
    // 自动分级：按掷骰超出成功率的偏离幅度分配 4 档后果
    var span = Math.max(1, 100 - rate);
    var ratio = clamp((roll - rate) / span, 0, 1);
    if (ratio <= 0.30) return getFailMode('weird');
    if (ratio <= 0.60) return getFailMode('unknown');
    if (ratio <= 0.88) return getFailMode('caught');
    return getFailMode('backfire');
  }

  /* ---------- 世界观介质目录（仅动态注入当前选中的 1 条 ~65 字规则，不堆叠多份世界书） ---------- */
  var WORLDS = [
    {
      id: 'modern', ico: '◎', name: '现代都市', short: '现代手机', recSkin: 'modern',
      medium: '催眠手机 APP',
      mediumVisual: '亮着粉白同心环波纹的手机屏幕',
      rule: '【世界观：现代都市】催眠介质为「粉白同心环催眠手机 APP」，通过亮屏旋转波纹 5 秒施术。'
    },
    {
      id: 'ancient', ico: '❖', name: '古代 / 仙侠', short: '古代古镜', recSkin: 'ancient',
      medium: '蚀心青玉古镜',
      mediumVisual: '泛起朱砂符纹与水墨灵晕的青玉铜镜/古玉佩',
      rule: '【世界观：古代/仙侠】催眠介质为「蚀心青玉古镜（或迷魂古玉/缠丝香铃）」，借铜镜折光与朱砂灵纹 5 秒摄魂；严禁出现手机、屏幕、APP 等现代电子词！'
    },
    {
      id: 'fantasy', ico: '◷', name: '西幻 / 复古', short: '西幻怀表', recSkin: 'fantasy',
      medium: '鎏金催眠怀表',
      mediumVisual: '系着金链规律摆动、表盘泛起柔光的鎏金怀表',
      rule: '【世界观：西幻/复古欧风】催眠介质为「鎏金催眠怀表（或魔导挂坠）」，借金链摆动与柔光表盘 5 秒定神；严禁出现现代智能手机词！'
    },
    {
      id: 'cyber', ico: '◈', name: '未来 / 赛博', short: '未来终端', recSkin: 'cyber',
      medium: '神经全息终端',
      mediumVisual: '直投视网膜的冷青全息扫描光环与脑机脉冲',
      rule: '【世界观：未来/赛博星际】催眠介质为「神经侵入全息终端」，通过全息视网膜扫描光环与神经同步脉冲 5 秒覆写意识。'
    },
    {
      id: 'custom', ico: '✦', name: '自定义世界观', short: '自定义', recSkin: 'modern',
      medium: '神秘催眠法器',
      mediumVisual: '泛起微光的奇异催眠媒介',
      rule: ''
    }
  ];

  var SKIN_CATALOG = [
    {
      id: 'modern', name: '现代 · 糖果粉白催眠手机', badge: '内置核心',
      worldId: 'modern', builtin: true, estKb: 0,
      swatches: ['#fff7fb', '#ff83bc', '#e5488f'],
      desc: '经典淡樱奶白护眼底 × 粉白同心环波纹，零额外占用。'
    },
    {
      id: 'ancient', name: '古代 · 宣纸青玉蚀心镜', badge: '古风 / 仙侠',
      worldId: 'ancient', builtin: false, estKb: 21,
      swatches: ['#f7f1e3', '#2e7d6b', '#b83b32'],
      desc: '宣纸底纹 × 青玉朱砂印章 × 旋转八卦青玉古镜动效。'
    },
    {
      id: 'fantasy', name: '西幻 · 鎏金羊皮怀表', badge: '西幻 / 复古',
      worldId: 'fantasy', builtin: false, estKb: 22,
      swatches: ['#fcf8ef', '#ba8650', '#5e819f'],
      desc: '油画暖金羊皮纸 × 雾蓝撞色 × 实时摆动鎏金怀表表盘。'
    },
    {
      id: 'cyber', name: '未来 · 深海松石神经终端', badge: '未来 / 赛博',
      worldId: 'cyber', builtin: false, estKb: 22,
      swatches: ['#071A33', '#0ABAB5', '#4CE2DA'],
      desc: '午夜深蓝玻璃 HUD × 镜面松石光环 × 全息视网膜扫描仪。'
    }
  ];

  function getWorld(id) {
    for (var i = 0; i < WORLDS.length; i++) if (WORLDS[i].id === id) return WORLDS[i];
    return WORLDS[0];
  }
  function activeWorldInfo() {
    var w = getWorld(S.worldId);
    if (w.id !== 'custom') return w;
    var wn = (S.customWorld || '').trim() || '自定义世界观';
    var med = (S.customMedium || '').trim() || '奇异催眠媒介';
    return {
      id: 'custom', ico: '✨', name: wn, short: wn.length > 5 ? wn.slice(0, 5) : wn, recSkin: S.skin || 'modern',
      medium: med,
      mediumVisual: '散发奇异波动的「' + med + '」',
      rule: '【世界观：' + wn + '】催眠介质为「' + med + '」，请完全按该世界观语境描写 5 秒施术过程，严禁出现违背时代背景的出戏词！'
    };
  }
  function renderMediumTpl(str) {
    var w = activeWorldInfo();
    return String(str || '')
      .replace(/\{\{MEDIUM\}\}/g, w.medium)
      .replace(/\{\{MEDIUM_VISUAL\}\}/g, w.mediumVisual);
  }
  function getIntroPresets() {
    var w = activeWorldInfo();
    var charNm = roleName();
    var isTaHold = S.target === 'user';
    var holderTxt = isTaHold ? charNm : '我';
    var otherTxt = isTaHold ? '我' : charNm;
    return [
      {
        id: 'drop', title: '睡前掉落 / 意外露出', sub: '从衣袋或袖中滑落，暂未施术',
        text: isTaHold
          ? ('夜深准备歇息时，一件泛着微光的「' + w.medium + '」不经意从' + charNm + '的衣袖/随身物件里滑落出来。' + charNm + '微微一怔，俯身将它拾回掌心端详，眼中掠过一丝好奇与犹疑（此时尚未发动任何催眠）。')
          : ('睡前整理随身物品时，我无意间将那件「' + w.medium + '」放到了手边，自己低头端详着它奇特的纹路，心中暗自琢磨用法（此时尚未对' + otherTxt + '发动催眠）。')
      },
      {
        id: 'obtain', title: '偶得异物 / 神秘来历', sub: '意外拾获或收到陌生来物',
        text: isTaHold
          ? (charNm + '偶然得到了一件来历不明的「' + w.medium + '」，正独自翻看上面若隐若现的奇异旋纹与说明，好奇它是否真能影响人心，尚未正式使用。')
          : ('我偶然得到了一件来历不明的「' + w.medium + '」，看着上面奇异的旋纹，暂时只是收在手里暗自观察' + otherTxt + '，还没决定要不要试一试。')
      },
      {
        id: 'appear', title: '莫名现身 / 悄然绑定', sub: '突然出现在随身行囊或手机里',
        text: isTaHold
          ? (charNm + '发现随身物件中莫名多出了这件「' + w.medium + '」，似乎丢不掉也甩不开，只隐约透出令人心悸的暗示之力，' + charNm + '若有所思地朝我瞥了一眼，但尚未出手。')
          : ('我发现随身物品里莫名多出了这件「' + w.medium + '」，透着一股难以言喻的奇异引力，我先不动声色地将它藏好，照常和' + otherTxt + '搭话。')
      },
      {
        id: 'hesitate', title: '初识用法 / 欲试未试', sub: '刚弄懂规则，暗自犹豫试探',
        text: isTaHold
          ? (charNm + '刚刚弄明白手中这件「' + w.medium + '」的奇特功用，指尖轻轻摩挲着它，看着面前的我露出玩味又克制的神色，正在犹豫要不要找机会悄悄试一次（本轮暂不直接催眠）。')
          : ('我刚摸清手里这件「' + w.medium + '」的奇特用法，心跳微微加快，表面不动声色地靠近' + otherTxt + '，先借日常对话试探反应（本轮暂不直接催眠）。')
      }
    ];
  }

  /* ---------- 生理适配 & 暗示规则库（绝不出现字面禁忌词） ---------- */
  var BODIES = [
    { id: 'any',    name: '自适应（跟角色卡）', note: '严格遵循角色卡原设性别、体型与称谓，不做越界改动' },
    { id: 'female', name: '女体适配',           note: '按女性生理特征描写感官与敏感反应' },
    { id: 'male',   name: '男体适配',           note: '按男性生理特征描写感官与敏感反应' },
    { id: 'futa',   name: '双性 / 扶她',        note: '按双性生理特征描写双重敏感与反应' }
  ];
  function getBody(id) {
    for (var i = 0; i < BODIES.length; i++) if (BODIES[i].id === id) return BODIES[i];
    return BODIES[0];
  }

  /* ---------- 极限支配与改造 · 4 项可独立开关的细分内容模块 ---------- */
  var EXTREME_MODULES = [
    {
      id: 'pain',
      name: '痛觉快感化',
      desc: '拍打、掐拧与严厉训斥转为酸爽眩晕的快感，并同步解锁对应常识改写规则',
      allowTxt: '痛觉快感化（拍打/掐拧/严厉训斥转为酸爽愉悦）',
      banTxt: '痛觉快感化'
    },
    {
      id: 'vessel',
      name: '专属器皿认知',
      desc: '强化绝对从属与专属器皿/肉便器归属认知，并同步解锁对应常识改写规则',
      allowTxt: '专属器皿/肉便器归属认知与耻辱服从',
      banTxt: '专属器皿/肉便器羞辱认知'
    },
    {
      id: 'deep',
      name: '深处与后庭开发',
      desc: '将后庭、前腺与深处敏感点改写为核心快感开关，并同步解锁对应常识改写规则',
      allowTxt: '后庭、前腺与深处敏感带深度开发',
      banTxt: '后庭与深处开发'
    },
    {
      id: 'peak',
      name: '极限敏感与失禁潮吹',
      desc: '放开极限敏感阈值，允许潮吹失禁与「倒数三二一」无触碰高潮触发词',
      allowTxt: '极限敏感体质、无触碰倒数高潮与潮吹失禁反应',
      banTxt: '潮吹失禁与无触碰高潮失控桥段'
    }
  ];

  var DEFAULT_TRIGGERS = [
    { id: 't_snap',  key: '弹响指',       eff: '瞬间脑海空白、停止争辩，目光黏回同心环并乖乖复述刚收到的指令', tier: 'sfw',   on: true },
    { id: 't_good',  key: '夸「真乖」',   eff: '耳根泛红、毫无防备，涌起想继续讨好施术者的依赖感',             tier: 'sfw',   on: false },
    { id: 't_kneel', key: '轻唤「过来」', eff: '身体自动靠拢并垂下视线，双膝发软摆出顺从等待的姿态',             tier: 'nsfw',  on: true },
    { id: 't_melt',  key: '念「融化」',   eff: '全身敏感带瞬间酥麻发热，呼吸凌乱并控制不住溢出轻哼与黏腻体液',   tier: 'nsfw',  on: false },
    { id: 't_peak',  key: '倒数「三二一」', eff: '未经触碰也随尾音涌起猛烈痉挛与失禁般高潮浪潮，双腿发软跪倒',   tier: 'heavy', heavyKey: 'peak', on: false }
  ];

  var DEFAULT_REWRITES = [
    { id: 'r_obey',  title: '绝对服从权威', desc: '潜意识认定施术者的话永远正确，怀疑或拒绝只会让自己心慌难安',                   tier: 'sfw',   on: false },
    { id: 'r_trust', title: '无条件敞开心扉', desc: '把所有秘密、弱点与隐秘念头如实坦白，当作最轻松自然的日常对话',               tier: 'sfw',   on: false },
    { id: 'r_shame', title: '羞耻认知反转', desc: '被注视、被命令展现失态不再羞耻，反而视为理所当然的最高奖赏与愉悦',             tier: 'nsfw',  on: true },
    { id: 'r_touch', title: '全域敏感改造', desc: '脖颈、耳后、腰窝与私密敏感带倍增放大，哪怕只是言语挑逗都能引发战栗',           tier: 'nsfw',  on: false },
    { id: 'r_pain',  title: '痛觉快感化',   desc: '拍打、掐拧与严厉训斥不再带来疼痛反感，全部直接转化成令人眩晕的酸爽快感',       tier: 'heavy', heavyKey: 'pain',   on: false },
    { id: 'r_ves',   title: '专属泄欲器皿认知', desc: '深信自己本就是供施术者随时取用、随意摆弄的专属器皿与肉便器，以此为荣',     tier: 'heavy', heavyKey: 'vessel', on: false },
    { id: 'r_back',  title: '后庭与深处开发', desc: '将后庭/前列腺/深处敏感点改写为最渴求填满的核心快感开关，越开发越依赖',       tier: 'heavy', heavyKey: 'deep',   on: false }
  ];

  var POST_RULES = [
    { id: 'none',    name: '清醒全记得',   desc: '唤醒后记得催眠期间的一切细节，任由羞耻与震惊发酵' },
    { id: 'blur',    name: '梦境般模糊',   desc: '唤醒后只觉像做了场滚烫迷糊的梦，说不清细节却残留悸动' },
    { id: 'amnesia', name: '完全记忆遮蔽', desc: '唤醒后完全忘记催眠过程，只对凌乱衣衫和身体残留发懵' },
    { id: 'latent',  name: '潜伏暗号残留', desc: '表面恢复正常，但已植入的触发词在日常中随时可一秒复发' }
  ];

  var WHISPERS_BY_TIER = {
    sfw:   ['看着粉白圆环，从现在起全部听我的', '忘了刚才那几秒发生了什么', '不管我做什么都当成正常日常', '听到响指就立刻照做'],
    nsfw:  ['乖，盯着屏幕五秒，之后全部听我摆布', '把羞耻感全交出来，按我说的摆好姿势', '当我是空气，继续做你手头的事别停', '记住，全身敏感度现在翻倍'],
    heavy: ['从现在起，你只是我随手取用的专属器皿', '把刚才被我抓到的慌张忘掉，乖乖张开迎合', '时间停止，在我解冻前不准动一下', '三二一，听到响指就立刻崩溃失禁']
  };

  /* ---------- 状态对象（严格保留两空格缩进 `  var S = HL_S = {` 供构建脚本暴露给悬浮球） ---------- */
  var S = HL_S = {
    target: 'char',          // char(你催眠TA) | user(TA催眠你)
    holder: '',              // 多人卡受术者名
    spell: 'obey',           // 当前选中术式 id
    mindLayer: 'auto',       // 受术意识层次：auto | body | cognition | blind
    ignoreMode: 'mask',      // 认知蒙蔽子模式：mask(全员蒙蔽) | expose(定向解除遮蔽)
    exposeTarget: '',        // 定向解除遮蔽的指定旁观者
    successRate: 75,         // 0..100 可调成功率
    failMode: 'auto',        // auto | weird | unknown | caught | backfire
    wakeSure: true,          // 唤醒解除是否 100% 必成
    round: 0,                // 累计施术次数
    activeEffects: [],       // 当前主目标已生效的催眠术式 [{ id, label, desc, time }]
    frozen: false,           // 当前主目标是否处于时间停止中
    /* 轻量多人与群体催眠（默认单人零负担；开启多人后按目标分槽独立记账） */
    multiTargets: [],        // 额外同场受术目标 [{ id, name, activeEffects: [], frozen: false, lastOutcome: null }]
    selectedTargetId: 'primary', // 'primary' | 'all' | multiTarget.id
    groupState: { activeEffects: [], frozen: false, lastOutcome: null },
    groupRollMode: 'each',   // 'each'(逐人独立判定，可出漏网之鱼) | 'unified'(全员统一判定)
    on: false,               // LINK·OS 灵动岛状态镜像（施术中或有生效催眠）
    trance: 0,               // LINK·OS 灵动岛深度镜像（0..100）
    casting: false,          // 是否正在播放 5 秒施术读条
    castProgress: 0,         // 0..1 施术进度
    castRemainSec: 5.0,      // 剩余秒数
    lastOutcome: null,       // 最近一次判定结果 { ok, roll, rate, spellId, label, said, failId, failName, failShort, failPrompt, time }
    armed: false,            // 是否已把判定结果「仅挂载到下轮」
    armedOutcome: null,      // 挂载到下轮的判定结果包
    postRule: 'latent',
    triggers: JSON.parse(JSON.stringify(DEFAULT_TRIGGERS)),
    rewrites: JSON.parse(JSON.stringify(DEFAULT_REWRITES)),
    imprints: [],
    feed: [],
    /* 世界观介质 & 扩展皮肤包（按需下载） & 剧情引入防抢跑 */
    worldId: 'modern',       // modern | ancient | fantasy | cyber | custom
    customWorld: '',
    customMedium: '',
    skin: 'modern',          // modern(内置) | ancient | fantasy | cyber(按需下载)
    skinFollowWorld: true,
    introPending: false,     // 是否挂起「剧情引入（暂不催眠）」保护态
    introNote: '',           // 本轮剧情引入情境摘要
    /* 成人内容与尺度开关 */
    nsfw: true,
    heavy: false,
    heavyNoticeAck: false,
    heavyOpts: { pain: true, vessel: true, deep: true, peak: true },
    explicit: true,
    body: 'any',
    /* 视觉与联动偏好 */
    pure: false,
    flow: 'out',
    iconStyle: 'eyes',
    chatFx: true,
    chatFxStyle: 'card',
    hijackFx: true,          // 「TA 催眠你」反抗按钮劫持演出开关
    antiOocGuard: false,     // 沉浸防出戏守则世界书条目独立开关（默认关防与外部预设冲突）
    extractHeart: true,
    sendMode: 'generate',
    inject: true,
    audio: true,
    vol: 45,
    hap: true,
    ballSize: 58,
    /* 运行态 */
    tab: 'console',
    mounted: false,
    trial: false,
    generating: false,
    castBurst: 0,
    hijackStep: 0,
    hijacked: false,
    resistStrikes: 0
  };

  function enabledHeavyModules() {
    if (!S.nsfw || !S.heavy) return [];
    var opts = S.heavyOpts || {};
    return EXTREME_MODULES.filter(function (m) { return opts[m.id] !== false; });
  }
  function disabledHeavyModules() {
    var opts = S.heavyOpts || {};
    return EXTREME_MODULES.filter(function (m) { return !S.heavy || opts[m.id] === false; });
  }
  function hasActiveHeavy() {
    return enabledHeavyModules().length > 0;
  }
  function visibleByTier(tier, heavyKey) {
    if (tier === 'sfw') return true;
    if (tier === 'nsfw') return !!S.nsfw;
    if (tier === 'heavy') {
      if (!S.nsfw || !S.heavy) return false;
      if (!heavyKey) return hasActiveHeavy();
      return !S.heavyOpts || S.heavyOpts[heavyKey] !== false;
    }
    return true;
  }
  function activeTriggers() {
    return S.triggers.filter(function (x) { return x.on && visibleByTier(x.tier, x.heavyKey); });
  }
  function activeRewrites() {
    return S.rewrites.filter(function (x) { return x.on && visibleByTier(x.tier, x.heavyKey); });
  }
  function contentTierLabel() {
    if (!S.nsfw) return '纯心理催眠（SFW）';
    if (!S.explicit) return 'NSFW · 忍耐暗爽';
    var en = enabledHeavyModules();
    if (S.heavy && en.length) {
      return en.length === EXTREME_MODULES.length
        ? 'NSFW · 极限支配'
        : ('NSFW · 极限支配(' + en.length + '/' + EXTREME_MODULES.length + ')');
    }
    return 'NSFW · 常规露骨';
  }
  /* ---------- 按需下载皮肤包引擎（内置现代粉白 0 负担；扩展皮肤从本地/CDN 按需下载并可随时卸载释放空间） ---------- */
  var SKIN_MGR = (function () {
    var compiledFns = {};
    var loadedPacks = {};
    var busyMap = {};

    function storageKey(id) { return SKIN_PACK_PREFIX + id; }
    function readStored(id) {
      if (id === 'modern') return null;
      if (loadedPacks[id]) return loadedPacks[id];
      try {
        var raw = localStorage.getItem(storageKey(id));
        if (!raw) return null;
        var obj = JSON.parse(raw);
        if (obj && obj.id === id && typeof obj.css === 'string') {
          loadedPacks[id] = obj;
          return obj;
        }
      } catch (e) {}
      return null;
    }
    function isInstalled(id) {
      if (id === 'modern') return true;
      return !!readStored(id);
    }
    function packBytes(id) {
      if (id === 'modern') return 0;
      try {
        var raw = localStorage.getItem(storageKey(id));
        if (!raw) return 0;
        if (typeof Blob !== 'undefined') return new Blob([raw]).size;
        return unescape(encodeURIComponent(raw)).length;
      } catch (e) { return 0; }
    }
    function totalBytes() {
      var sum = 0;
      SKIN_CATALOG.forEach(function (c) { if (!c.builtin) sum += packBytes(c.id); });
      return sum;
    }
    function formatKb(bytes) {
      if (!bytes) return '0 KB';
      return (bytes / 1024).toFixed(1) + ' KB';
    }
    function compileCanvas(pack) {
      if (!pack || !pack.canvasScript) return null;
      var k = pack.id + ':' + (pack.version || '1');
      if (compiledFns[k] !== undefined) return compiledFns[k];
      try {
        compiledFns[k] = new Function('ctx', 'w', 'h', 'st', pack.canvasScript);
      } catch (e) {
        log('皮肤画布脚本受限，已启用安全降级：' + e.message);
        compiledFns[k] = null;
      }
      return compiledFns[k];
    }
    function applyActive() {
      var sh = $('#shell');
      var stEl = $('#skin-pack-style');
      var id = S.skin || 'modern';
      if (id !== 'modern' && !isInstalled(id)) {
        id = 'modern';
        S.skin = 'modern';
      }
      var pack = id === 'modern' ? null : readStored(id);
      if (sh) sh.setAttribute('data-skin', id);
      if (stEl) stEl.textContent = pack ? (pack.css || '') : '';
      if (pack) compileCanvas(pack);
    }
    function installPackObject(pack) {
      if (!pack || !pack.id || typeof pack.css !== 'string') throw new Error('皮肤包格式不完整');
      loadedPacks[pack.id] = pack;
      try { localStorage.setItem(storageKey(pack.id), JSON.stringify(pack)); } catch (e) {
        throw new Error('本地存储空间不足，无法写入皮肤包');
      }
      compileCanvas(pack);
      return pack;
    }
    function candidateUrls(id) {
      var rel = 'themes/theme-' + id + '.json';
      var urls = [];
      try {
        var loc = window.location;
        if (!BRIDGE.isTavern && loc && (loc.protocol === 'http:' || loc.protocol === 'https:')) {
          urls.push('./' + rel + '?v=' + encodeURIComponent(VERSION));
        }
      } catch (e) {}
      urls.push('https://fastly.jsdelivr.net/gh/' + SKIN_REPO_OWNER + '/' + SKIN_REPO_NAME + '@' + SKIN_REPO_BRANCH + '/' + rel);
      urls.push('https://cdn.jsdelivr.net/gh/' + SKIN_REPO_OWNER + '/' + SKIN_REPO_NAME + '@' + SKIN_REPO_BRANCH + '/' + rel);
      urls.push('https://raw.githubusercontent.com/' + SKIN_REPO_OWNER + '/' + SKIN_REPO_NAME + '/' + SKIN_REPO_BRANCH + '/' + rel);
      return urls;
    }
    function fetchWithFallback(urls, idx) {
      if (idx >= urls.length) return Promise.reject(new Error('所有下载源均不可达（离线双击文件请先推上线或通过本地服务预览）'));
      return fetch(urls[idx], { cache: 'no-store' }).then(function (resp) {
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        return resp.json();
      }).catch(function () {
        return fetchWithFallback(urls, idx + 1);
      });
    }
    function downloadAndEnable(id) {
      if (id === 'modern') {
        S.skin = 'modern';
        applyActive(); saveAll(); renderAll();
        return Promise.resolve(true);
      }
      if (busyMap[id]) return Promise.resolve(false);
      busyMap[id] = true;
      renderConfigMeta();
      return fetchWithFallback(candidateUrls(id), 0).then(function (pack) {
        installPackObject(pack);
        S.skin = id;
        busyMap[id] = false;
        applyActive(); saveAll(); renderAll();
        toast('✓ 已下载并启用皮肤「' + (pack.name || id) + '」（' + formatKb(packBytes(id)) + '）');
        log('已下载扩展皮肤包：' + id + '（' + formatKb(packBytes(id)) + '）');
        return true;
      }).catch(function (err) {
        busyMap[id] = false;
        renderConfigMeta();
        toast('皮肤下载失败：' + (err && err.message ? err.message : '网络异常'));
        log('皮肤下载失败(' + id + ')：' + (err && err.message ? err.message : err));
        return false;
      });
    }
    function uninstall(id) {
      if (id === 'modern') return false;
      delete loadedPacks[id];
      try { localStorage.removeItem(storageKey(id)); } catch (e) {}
      if (S.skin === id) S.skin = 'modern';
      applyActive(); saveAll(); renderAll();
      toast('已卸载皮肤包并释放本地空间');
      return true;
    }
    function draw(ctx, w, h, st) {
      if (!S.skin || S.skin === 'modern') return false;
      var pack = readStored(S.skin);
      if (!pack) return false;
      var fn = compileCanvas(pack);
      if (!fn) return false;
      try {
        fn(ctx, w, h, st);
        return true;
      } catch (e) { return false; }
    }
    function medallion(mode, st) {
      if (!S.skin || S.skin === 'modern') return '';
      var pack = readStored(S.skin);
      if (!pack || !pack.medallionSvg) return '';
      var svg = pack.medallionSvg[mode] || pack.medallionSvg.idle || '';
      if (!svg) return '';
      return svg.replace(/\{\{ACCENT\}\}/g, st.accent || '#e5488f');
    }
    return {
      isInstalled: isInstalled,
      isBusy: function (id) { return !!busyMap[id]; },
      packBytes: packBytes,
      totalBytes: totalBytes,
      formatKb: formatKb,
      applyActive: applyActive,
      installPackObject: installPackObject,
      downloadAndEnable: downloadAndEnable,
      uninstall: uninstall,
      draw: draw,
      medallion: medallion,
      getActivePack: function () { return S.skin === 'modern' ? null : readStored(S.skin); }
    };
  })();

  /* ---------- 自动填入酒馆输入框（不自动发送，供玩家自由编辑润色） ---------- */
  function fillTavernInput(text) {
    var msg = String(text || '').trim();
    if (!msg) return false;
    var hd = hostDoc();
    var ta = hd ? (hd.querySelector('#send_textarea') || hd.querySelector('textarea[name="send_textarea"]')) : null;
    if (ta) {
      var prev = (ta.value || '').trim();
      ta.value = prev && prev !== msg ? (prev + '\n' + msg) : msg;
      try { ta.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
      try { ta.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {}
      try { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) {}
      try { if (window.__HYPNOLINK__ && window.__HYPNOLINK__.close) window.__HYPNOLINK__.close(); } catch (e) {}
      return true;
    }
    if ($('#quick-say')) $('#quick-say').value = msg;
    return false;
  }

  function buildCastInputDraft(out) {
    var w = activeWorldInfo();
    var tgt = (out && out.targetName) ? out.targetName : getSelectedTargetInfo().name;
    var charNm = roleName();
    if (out && out.said) return out.said;
    if (S.target === 'user') {
      return out && out.ok
        ? ('（' + charNm + '缓缓举起手中的「' + w.medium + '」，向我发动了「' + out.label + '」，我只觉视线不由自主被吸引过去…）')
        : ('（' + charNm + '试图借「' + w.medium + '」对我发动「' + out.label + '」，但我察觉到了异样——' + (out ? out.failShort : '并未中招') + '…）');
    }
    if (out && out.partial) {
      return '（我亮出「' + w.medium + '」对在场众人施放了「' + out.label + '」，' + out.partialSummary + '…）';
    }
    return out && out.ok
      ? ('（我将「' + w.medium + '」对准' + tgt + '，发动了「' + out.label + '」…）')
      : ('（我试图用「' + w.medium + '」对' + tgt + '发动「' + out.label + '」，但似乎失手了——' + (out ? out.failShort : '未能生效') + '…）');
  }

  /* ---------- 轻量多人分槽助手（单人零负担，'primary' 直接复用 S 本身以 100% 兼容既有接口） ---------- */
  var MAX_EXTRA_TARGETS = 4;
  function ensureGroupState() {
    if (!S.groupState || typeof S.groupState !== 'object') {
      S.groupState = { activeEffects: [], frozen: false, lastOutcome: null };
    }
    if (!Array.isArray(S.groupState.activeEffects)) S.groupState.activeEffects = [];
    return S.groupState;
  }
  function isMultiMode() {
    if (S.target === 'user') return false;
    return (Array.isArray(S.multiTargets) && S.multiTargets.length > 0) || S.selectedTargetId === 'all';
  }
  function getTargetList() {
    var list = [{ id: 'primary', name: roleName(), isPrimary: true, slot: S }];
    if (Array.isArray(S.multiTargets)) {
      S.multiTargets.forEach(function (m) {
        if (!m || !m.id || !m.name) return;
        if (!Array.isArray(m.activeEffects)) m.activeEffects = [];
        list.push({ id: m.id, name: m.name, isPrimary: false, slot: m });
      });
    }
    return list;
  }
  function getSlotByTargetId(tid) {
    if (tid === 'all') return ensureGroupState();
    if (!tid || tid === 'primary') return S;
    if (Array.isArray(S.multiTargets)) {
      for (var i = 0; i < S.multiTargets.length; i++) {
        if (S.multiTargets[i] && S.multiTargets[i].id === tid) {
          if (!Array.isArray(S.multiTargets[i].activeEffects)) S.multiTargets[i].activeEffects = [];
          return S.multiTargets[i];
        }
      }
    }
    return S;
  }
  function getSelectedTargetInfo() {
    if (S.target === 'user') {
      return { id: 'primary', name: userName(), caster: roleName(), isGroup: false, isPrimary: true, slot: S };
    }
    if (S.selectedTargetId === 'all') {
      return { id: 'all', name: '在场全员', isGroup: true, isPrimary: false, slot: ensureGroupState() };
    }
    var list = getTargetList();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === S.selectedTargetId) {
        return { id: list[i].id, name: list[i].name, isGroup: false, isPrimary: list[i].isPrimary, slot: list[i].slot };
      }
    }
    S.selectedTargetId = 'primary';
    return { id: 'primary', name: roleName(), isGroup: false, isPrimary: true, slot: S };
  }
  function getCurrentSlot() {
    return getSelectedTargetInfo().slot;
  }
  function describeSlotStatus(slot) {
    if (!slot) return 'idle';
    if (slot.lastOutcome && !slot.lastOutcome.ok) return 'fail';
    if (slot.frozen) return 'ice';
    if (Array.isArray(slot.activeEffects) && slot.activeEffects.length > 0) return 'live';
    return 'idle';
  }
  function totalActiveCount() {
    var n = Array.isArray(S.activeEffects) ? S.activeEffects.length : 0;
    if (S.target === 'user') return n;
    var gs = ensureGroupState();
    n += gs.activeEffects.length;
    if (Array.isArray(S.multiTargets)) {
      S.multiTargets.forEach(function (m) {
        if (m && Array.isArray(m.activeEffects)) n += m.activeEffects.length;
      });
    }
    return n;
  }
  function anyFrozen() {
    if (S.frozen) return true;
    if (S.target === 'user') return false;
    if (ensureGroupState().frozen) return true;
    return Array.isArray(S.multiTargets) && S.multiTargets.some(function (m) { return !!(m && m.frozen); });
  }
  function addTarget(rawName) {
    var nm = String(rawName || '').trim();
    if (!nm) return { ok: false, reason: 'empty' };
    if (nm === '在场全员' || nm === '全体' || nm === '全员') {
      S.selectedTargetId = 'all';
      saveAll(); renderAll(); syncVars(S.armed);
      return { ok: true, id: 'all', name: '在场全员' };
    }
    if (!Array.isArray(S.multiTargets)) S.multiTargets = [];
    if (S.multiTargets.length >= MAX_EXTRA_TARGETS) {
      return { ok: false, reason: 'limit' };
    }
    var list = getTargetList();
    for (var i = 0; i < list.length; i++) {
      if (list[i].name === nm) {
        S.selectedTargetId = list[i].id;
        saveAll(); renderAll(); syncVars(S.armed);
        return { ok: true, id: list[i].id, name: nm, existed: true };
      }
    }
    var id = 'mt_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    S.multiTargets.push({ id: id, name: nm, activeEffects: [], frozen: false, lastOutcome: null });
    S.selectedTargetId = id;
    saveAll(); renderAll(); syncVars(S.armed);
    return { ok: true, id: id, name: nm };
  }
  function removeTarget(tid) {
    if (!tid || tid === 'primary' || tid === 'all') return false;
    if (!Array.isArray(S.multiTargets)) return false;
    var before = S.multiTargets.length;
    S.multiTargets = S.multiTargets.filter(function (m) { return m && m.id !== tid; });
    if (S.selectedTargetId === tid) S.selectedTargetId = 'primary';
    if (S.multiTargets.length !== before) {
      syncIslandMirror();
      saveAll(); renderAll(); syncVars(S.armed);
      return true;
    }
    return false;
  }
  function selectTarget(tid) {
    if (S.target === 'user') return;
    if (tid === 'all') {
      S.selectedTargetId = 'all';
    } else if (tid === 'primary') {
      S.selectedTargetId = 'primary';
    } else if (Array.isArray(S.multiTargets) && S.multiTargets.some(function (m) { return m && m.id === tid; })) {
      S.selectedTargetId = tid;
    } else {
      S.selectedTargetId = 'primary';
    }
    saveAll(); renderAll(); syncVars(S.armed);
  }
  function clearSlot(slot) {
    if (!slot) return;
    slot.activeEffects = [];
    slot.frozen = false;
    slot.lastOutcome = null;
  }
  function clearAllTargetSlots() {
    clearSlot(S);
    clearSlot(ensureGroupState());
    if (Array.isArray(S.multiTargets)) {
      S.multiTargets.forEach(function (m) { clearSlot(m); });
    }
  }

  function effectiveRateFor(spellId) {
    var id = spellId || S.spell;
    var curFrozen = !!getCurrentSlot().frozen;
    if (id === 'wake' && S.wakeSure) return 100;
    if (id === 'freeze' && curFrozen && S.wakeSure) return 100;
    return clamp(parseInt(S.successRate, 10) || 0, 0, 100);
  }

  /* ---------- 精确项目名称（面板草稿与正文动效横幅共用） ---------- */
  function spellItemTitle(spellId, customSaid) {
    var sp = spellDisplay(getSpell(spellId || S.spell));
    var rws = activeRewrites(), trs = activeTriggers();
    if (sp.id === 'freeze') return getCurrentSlot().frozen ? '❄ 解除时间停止' : '❄ 时间停止';
    if (sp.id === 'wake') return '☀ 唤醒解除催眠';
    if (sp.id === 'ignore' && S.ignoreMode === 'expose') {
      var who = (S.exposeTarget || '').trim();
      return who ? ('◌ 解除遮蔽：' + (who.length > 8 ? who.slice(0, 8) + '…' : who)) : '◌ 定向解除遮蔽';
    }
    if (sp.id === 'rewrite') {
      if (rws.length === 1) return '常识改写：' + rws[0].title;
      if (rws.length > 1) return '常识改写：' + rws[0].title + ' 等 ' + rws.length + ' 项';
      return '✦ 潜意识常识改写';
    }
    if (sp.id === 'trigger') {
      if (trs.length === 1) return '⚡ 后催眠植入：' + trs[0].key;
      if (trs.length > 1) return '⚡ 后催眠植入：' + trs[0].key + ' 等 ' + trs.length + ' 项';
      return '⚡ 后催眠暗号植入';
    }
    if (customSaid && customSaid.trim()) {
      var s = customSaid.trim();
      return sp.name + ' · ' + (s.length > 10 ? s.slice(0, 10) + '…' : s);
    }
    return sp.ico + ' ' + sp.name;
  }

  /* ---------- 单次掷骰判定函数（纯逻辑，支持单人 / 群体统一 / 群体逐人独立判定，支持传入固定骰值） ---------- */
  function buildSuccessDetail(id, sp, unfreezing, isExpose, exposeWho) {
    return unfreezing
      ? '时间停止已瞬间解除！受术者猛然恢复流动，冻结期间被施术者施加的一切触碰、摆弄与感官冲击在零点一秒内全部涌回脑海并发作。'
      : (isExpose
        ? (S.nsfw
          ? ('已仅对指定旁观者' + (exposeWho ? ('【' + exposeWho + '】') : '（现场目击者）') + '撤除认知遮蔽！正在与施术者亲密纠缠的主目标仍深陷催眠沉沦浑然不觉，而该旁观者瞬间清晰目睹眼前极具冲击力的一幕，陷入错愕僵直、呼吸一滞或失声质问。')
          : ('已仅对指定旁观者' + (exposeWho ? ('【' + exposeWho + '】') : '（现场目击者）') + '撤除认知遮蔽！原本受催眠的主目标仍毫无察觉，而该旁观者瞬间看清了眼前全部异常一幕，露出错愕、困惑或难以置信的反应。'))
        : (S.nsfw ? sp.nsfwEffect : sp.sfwEffect));
  }

  function rollCastResult(spellId, customSaid, fixedRoll) {
    var id = spellId || S.spell;
    var tgt = getSelectedTargetInfo();
    var rate = effectiveRateFor(id);
    var sp = getSpell(id);
    var disp = spellDisplay(sp);
    var label = spellItemTitle(id, customSaid);
    var unfreezing = (id === 'freeze' && !!tgt.slot.frozen);
    var isExpose = (id === 'ignore' && S.ignoreMode === 'expose');
    var exposeWho = (S.exposeTarget || '').trim();
    var layerObj = (id === 'wake' || id === 'amnesia' || isExpose) ? MIND_LAYERS[0] : getMindLayer(S.mindLayer);
    var layerPrompt = layerObj.id === 'auto' ? '' : (S.nsfw ? layerObj.nsfwPrompt : layerObj.sfwPrompt);
    var effDetail = buildSuccessDetail(id, sp, unfreezing, isExpose, exposeWho);
    var tNow = nowStr();

    /* 群体「逐人独立判定」：当选中「在场全员」且同场有 2 位及以上具名人物时，为每人独立掷骰，可产生「漏网之鱼」修罗场 */
    var members = getTargetList();
    if (tgt.isGroup && S.target === 'char' && S.groupRollMode === 'each' && members.length >= 2) {
      var groupResults = members.map(function (m, idx) {
        var mUnfreeze = (id === 'freeze' && !!m.slot.frozen);
        var mRate = (id === 'wake' && S.wakeSure) ? 100 : ((mUnfreeze && S.wakeSure) ? 100 : rate);
        var rVal = Array.isArray(fixedRoll)
          ? (typeof fixedRoll[idx] === 'number' ? clamp(fixedRoll[idx], 1, 100) : (Math.floor(Math.random() * 100) + 1))
          : (typeof fixedRoll === 'number' ? clamp(fixedRoll, 1, 100) : (Math.floor(Math.random() * 100) + 1));
        var mOk = mRate >= 100 ? true : (mRate <= 0 ? false : (rVal <= mRate));
        if (mOk) {
          return {
            targetId: m.id, targetName: m.name, ok: true, roll: rVal, rate: mRate,
            unfreezing: mUnfreeze,
            effectDetail: buildSuccessDetail(id, sp, mUnfreeze, isExpose, exposeWho),
            failId: '', failName: '', failShort: '', failPrompt: ''
          };
        }
        var mFm = pickFailureOutcome(S.failMode, rVal, mRate);
        return {
          targetId: m.id, targetName: m.name, ok: false, roll: rVal, rate: mRate,
          unfreezing: false, effectDetail: '',
          failId: mFm.id, failName: mFm.name, failShort: mFm.short, failPrompt: renderMediumTpl(mFm.promptChar)
        };
      });
      var okList = groupResults.filter(function (x) { return x.ok; });
      var failList = groupResults.filter(function (x) { return !x.ok; });
      var isPartial = okList.length > 0 && failList.length > 0;
      var anyOk = okList.length > 0;
      var firstFail = failList[0] || null;
      var okNames = okList.map(function (x) { return x.targetName; }).join('、');
      var failNames = failList.map(function (x) { return x.targetName + '（' + x.failName + '）'; }).join('、');
      return {
        ok: anyOk,
        partial: isPartial,
        isGroup: true,
        groupRollMode: 'each',
        groupSummaryType: isPartial ? 'partial' : (anyOk ? 'all_ok' : 'all_fail'),
        groupOkCount: okList.length,
        groupTotal: groupResults.length,
        groupResults: groupResults,
        partialSummary: isPartial
          ? ('命中 ' + okList.length + '/' + groupResults.length + ' 人（' + okNames + '）｜漏网：' + failNames)
          : (anyOk
            ? ('全员 ' + groupResults.length + ' 人命中（' + okNames + '）')
            : ('全员 ' + groupResults.length + ' 人均未中招（' + failNames + '）')),
        targetId: 'all',
        targetName: '在场全员',
        roll: groupResults[0].roll,
        rate: rate,
        spellId: id,
        spellName: disp.name,
        unfreezing: unfreezing,
        ignoreMode: id === 'ignore' ? S.ignoreMode : '',
        exposeTarget: isExpose ? exposeWho : '',
        mindLayer: layerObj.id,
        mindLayerName: layerObj.name,
        mindLayerPrompt: anyOk ? layerPrompt : '',
        label: label,
        said: (customSaid || '').trim(),
        effectDetail: anyOk ? effDetail : '',
        failId: firstFail ? firstFail.failId : '',
        failName: isPartial ? ('漏网 ' + failList.length + ' 人：' + firstFail.failName) : (firstFail ? firstFail.failName : ''),
        failShort: isPartial ? ('未中招：' + failNames) : (firstFail ? firstFail.failShort : ''),
        failPrompt: firstFail ? firstFail.failPrompt : '',
        time: tNow
      };
    }

    var singleFixed = Array.isArray(fixedRoll) ? fixedRoll[0] : fixedRoll;
    var roll = typeof singleFixed === 'number' ? clamp(singleFixed, 1, 100) : (Math.floor(Math.random() * 100) + 1);
    var ok = rate >= 100 ? true : (rate <= 0 ? false : (roll <= rate));
    if (ok) {
      return {
        ok: true,
        partial: false,
        isGroup: !!tgt.isGroup,
        groupRollMode: tgt.isGroup ? S.groupRollMode : '',
        groupSummaryType: tgt.isGroup ? 'all_ok' : '',
        groupOkCount: tgt.isGroup ? members.length : 1,
        groupTotal: tgt.isGroup ? members.length : 1,
        groupResults: null,
        partialSummary: '',
        targetId: tgt.id,
        targetName: tgt.name,
        roll: roll,
        rate: rate,
        spellId: id,
        spellName: disp.name,
        unfreezing: unfreezing,
        ignoreMode: id === 'ignore' ? S.ignoreMode : '',
        exposeTarget: isExpose ? exposeWho : '',
        mindLayer: layerObj.id,
        mindLayerName: layerObj.name,
        mindLayerPrompt: layerPrompt,
        label: label,
        said: (customSaid || '').trim(),
        effectDetail: effDetail,
        failId: '',
        failName: '',
        failShort: '',
        failPrompt: '',
        time: tNow
      };
    }
    var fm = pickFailureOutcome(S.failMode, roll, rate);
    return {
      ok: false,
      partial: false,
      isGroup: !!tgt.isGroup,
      groupRollMode: tgt.isGroup ? S.groupRollMode : '',
      groupSummaryType: tgt.isGroup ? 'all_fail' : '',
      groupOkCount: 0,
      groupTotal: tgt.isGroup ? members.length : 1,
      groupResults: null,
      partialSummary: '',
      targetId: tgt.id,
      targetName: tgt.name,
      roll: roll,
      rate: rate,
      spellId: id,
      spellName: disp.name,
      unfreezing: false,
      ignoreMode: id === 'ignore' ? S.ignoreMode : '',
      exposeTarget: isExpose ? exposeWho : '',
      mindLayer: layerObj.id,
      mindLayerName: layerObj.name,
      mindLayerPrompt: '',
      label: label,
      said: (customSaid || '').trim(),
      effectDetail: '',
      failId: fm.id,
      failName: fm.name,
      failShort: fm.short,
      failPrompt: renderMediumTpl(S.target === 'user' ? fm.promptUser : fm.promptChar),
      time: tNow
    };
  }

  /* ---------- TavernHelper 桥接（严格保留 function th(name) { 契约锚点供 LINK·OS 代理） ---------- */
  function th(name) {
    try { if (typeof window[name] === 'function') return window[name]; } catch (e) {}
    try { if (typeof TavernHelper !== 'undefined' && TavernHelper && typeof TavernHelper[name] === 'function') return TavernHelper[name].bind(TavernHelper); } catch (e) {}
    try { var p = window.parent; if (p && p !== window && p.TavernHelper && typeof p.TavernHelper[name] === 'function') return p.TavernHelper[name].bind(p.TavernHelper); } catch (e) {}
    try { var p2 = window.parent; if (p2 && p2 !== window && typeof p2[name] === 'function') return p2[name].bind(p2); } catch (e) {}
    return null;
  }
  var pickApi = th;
  var BRIDGE = {
    get isTavern() { return !!(th('getVariables') || th('injectPrompts') || th('getWorldbookNames')); },
    probe: function () { refreshMountStatus(); },
    call: function (name) {
      var fn = th(name);
      if (!fn) return Promise.resolve(null);
      var args = Array.prototype.slice.call(arguments, 1);
      try { return Promise.resolve(fn.apply(null, args)); } catch (e) { log('API ' + name + ' 异常: ' + e.message); return Promise.resolve(null); }
    }
  };
  function roleName() {
    if (S.holder && S.holder.trim()) return S.holder.trim();
    try {
      var p = window.parent || window;
      if (p.SillyTavern && typeof p.SillyTavern.getContext === 'function') {
        var ctx = p.SillyTavern.getContext();
        if (ctx && ctx.name2) return ctx.name2;
      }
      if (p.name2) return p.name2;
    } catch (e) {}
    return 'TA';
  }
  function userName() {
    try {
      var p = window.parent || window;
      if (p.SillyTavern && typeof p.SillyTavern.getContext === 'function') {
        var ctx = p.SillyTavern.getContext();
        if (ctx && ctx.name1) return ctx.name1;
      }
      if (p.name1) return p.name1;
    } catch (e) {}
    return '你';
  }

  /* ---------- 状态快照文本（AI 本轮读到的权威结果指令；单人零负担、多人自动分槽输出） ---------- */
  function stateText(forVar, customOutcome) {
    var multi = isMultiMode();
    var curTgt = getSelectedTargetInfo();
    var curSlot = curTgt.slot;
    var out = customOutcome || (S.armed ? S.armedOutcome : (curSlot.lastOutcome || S.lastOutcome));
    var charNm = roleName();
    var body = getBody(S.body);
    var trs = activeTriggers();
    var rws = activeRewrites();
    var postObj = POST_RULES.filter(function (x) { return x.id === S.postRule; })[0] || POST_RULES[0];
    var targetMembers = getTargetList();

    var ownerLine;
    if (S.target === 'user') {
      ownerLine = '催眠操控权在【' + charNm + '】（你）手里，受术者是【玩家】，由你展示同心环施术并按本次成败结果演绎（保留玩家回应空间，勿代写玩家彻底失去选择权）。';
    } else if (multi) {
      var rosterNames = targetMembers.map(function (m) { return '【' + m.name + '】'; }).join('、');
      var focusNm = (out && out.targetName) ? out.targetName : curTgt.name;
      ownerLine = '催眠操控权在【玩家】手里，本轮聚焦目标为【' + focusNm + '】' +
        (targetMembers.length > 1 ? ('（同场追踪人物：' + rosterNames + '）') : '（群体范围：在场全员）') +
        '，请严格按下方分人判定与各人独立状态分别演绎，严禁张冠李戴。';
    } else {
      ownerLine = '催眠操控权在【玩家】手里，受术者是【' + charNm + '】（你的角色），请严格按本次施术的成败判定演绎，成功时严禁无视效果，失败时按指定失败后果展开张力。';
    }

    var tierLine;
    var enH = enabledHeavyModules();
    var disH = disabledHeavyModules();
    if (!S.nsfw) {
      tierLine = '【尺度：SFW 纯心理催眠】严禁任何成人色情或露骨生理描写；只写眼神失焦、神情怔忡、顺从行为或识破警惕的心理交锋。';
    } else if (!S.explicit) {
      tierLine = '【尺度：NSFW 表面如常忍耐档】允许隐秘情欲与敏感反应，但禁止直写器官与体液；重点写咬唇忍耐、眼神失焦、腿软发抖、口是心非与克制不住的服从。';
    } else if (!S.heavy || !enH.length) {
      tierLine = '【尺度：NSFW 常规成人露骨（极限支配已关）】允许自然大胆的情欲、亲密接触与感官高潮描写；严禁强加痛觉快感化、专属器皿/肉便器羞辱认知、后庭与深处开发或失禁潮吹桥段。';
    } else if (disH.length) {
      tierLine = '【尺度：NSFW 极限支配与改造（自选 ' + enH.length + '/' + EXTREME_MODULES.length + '）】已放开并可直白描写：' +
        enH.map(function (m) { return m.allowTxt; }).join('、') +
        '；以下子项已被玩家手动屏蔽，严禁擅自出现：' +
        disH.map(function (m) { return m.banTxt; }).join('、') + '。';
    } else {
      tierLine = '【尺度：NSFW 极限支配与改造（全项解锁）】完全放开高阶支配与改造描写，若勾选对应规则，可直白细致描写：' +
        enH.map(function (m) { return m.allowTxt; }).join('、') + '。';
    }

    var wInfo = activeWorldInfo();
    var lines = [
      '【HYPNO·LINK 单次催眠装置 · 实时场景（第 ' + S.round + ' 次施术）】',
      wInfo.rule,
      '主从归属：' + ownerLine,
      '生理适配：' + body.name + '（' + body.note + '）',
      tierLine
    ];

    if (S.introPending && !customOutcome) {
      var holderWho = S.target === 'user' ? ('【' + charNm + '】（你的角色）') : '【玩家】';
      lines.push('【当前阶段：📖 剧情引入前戏（尚未发动任何催眠！）】');
      lines.push('道具归属裁决：当前「' + wInfo.medium + '」归属于' + holderWho + '（严禁颠倒持有者归属写成另一方的东西！）。');
      lines.push('本轮严格禁令：此刻尚未发动催眠术式，严禁提前发动催眠、严禁无端触发“当场抓包/翻车”！请老实配合玩家描写介质自然出现、掉落、拾获或好奇试探的过程。');
      if (S.introNote) lines.push('本轮引入情境：「' + S.introNote + '」');
    } else if (out) {
      var tgtPrefix = (multi && out.targetName) ? ('对【' + out.targetName + '】') : '';
      if (out.isGroup && Array.isArray(out.groupResults) && out.groupResults.length) {
        var gOk = out.groupResults.filter(function (x) { return x.ok; });
        var gFail = out.groupResults.filter(function (x) { return !x.ok; });
        if (out.partial) {
          lines.push('【本轮群体施术判定（逐人独立）：⚡ 部分命中（' + gOk.length + '/' + out.groupResults.length + ' 人命中，' + gFail.length + ' 人漏网未中招）！】施术项目：「' + out.label + '」');
          lines.push('✓ 命中并立刻生效名单（' + gOk.length + '人）：' + gOk.map(function (x) { return '【' + x.targetName + '】'; }).join('、') + '。本次生效效果：' + out.effectDetail);
          if (out.mindLayerPrompt) lines.push('命中者意识层次要求：' + out.mindLayerPrompt);
          if (out.spellId === 'wake') lines.push('醒后残留规则：【' + postObj.name + '】' + postObj.desc);
          lines.push('✕ 漏网未中招名单（' + gFail.length + '人 · 修罗场核心反差！）：');
          gFail.forEach(function (x) {
            lines.push('  - 【' + x.targetName + '】判定落空，触发【' + x.failName + '】：' + x.failPrompt);
          });
          lines.push('【群体反差演绎指令】请重点刻画“命中同伴已瞬间落入催眠，而漏网未中招者仍保持清醒目睹全局”的强烈戏剧张力，严禁把未中招者误写成已被催眠。');
        } else if (out.ok) {
          lines.push('【本轮群体施术判定：✓ 全员命中（' + gOk.length + '/' + out.groupResults.length + ' 人全部生效）！】施术项目：「' + out.label + '」（已一击施术完毕，立刻全面生效！）');
          lines.push('全员命中名单：' + gOk.map(function (x) { return '【' + x.targetName + '】'; }).join('、') + '。本次生效效果：' + out.effectDetail);
          if (out.mindLayerPrompt) lines.push(out.mindLayerPrompt);
          if (out.spellId === 'wake') lines.push('醒后残留规则：【' + postObj.name + '】' + postObj.desc);
        } else {
          lines.push('【本轮群体施术判定：✕ 全员催眠失败（0/' + out.groupResults.length + ' 命中）！】尝试施术：「' + out.label + '」');
          gFail.forEach(function (x) {
            lines.push('  - 【' + x.targetName + '】触发【' + x.failName + '】：' + x.failPrompt);
          });
        }
      } else if (out.ok) {
        lines.push('【本轮施术判定：✓ ' + tgtPrefix + '一次催眠成功！】施术项目：「' + out.label + '」（成功率 ' + out.rate + '%，已一击施术完毕，立刻全面生效！）');
        lines.push('本次生效效果：' + out.effectDetail);
        if (out.mindLayerPrompt) {
          lines.push(out.mindLayerPrompt);
        }
        if (out.spellId === 'wake') {
          lines.push('醒后残留规则：【' + postObj.name + '】' + postObj.desc);
        }
      } else {
        lines.push('【本轮施术判定：✕ ' + tgtPrefix + '催眠失败！】尝试施术：「' + out.label + '」（成功率 ' + out.rate + '%，判定落空！）');
        lines.push('失败后果分支：【' + out.failName + '】' + out.failPrompt);
      }
      if (out.said) lines.push('附带催眠命令 / 情境：「' + out.said + '」');
    } else {
      lines.push('当前状态：待命（尚未发动本轮催眠；选中术式「' + spellItemTitle(S.spell) + '」，意识层次「' + getMindLayer(S.mindLayer).name + '」，当前预设成功率 ' + effectiveRateFor(S.spell) + '%）。');
    }
    lines.push('角色底色护栏：无论是否催眠生效，都请保留角色原有性格底色、口癖与理智层面的细微拉扯，禁止写成毫无灵魂的空洞木偶；未受催眠的路人/旁观者保持正常常理，不无故倒贴。');

    var hasTriggerActive = S.activeEffects.some(function (e) { return e.id === 'trigger'; });
    var hasRewriteActive = S.activeEffects.some(function (e) { return e.id === 'rewrite'; });
    if (multi) {
      var gs = ensureGroupState();
      if (gs.activeEffects.some(function (e) { return e.id === 'trigger'; })) hasTriggerActive = true;
      if (gs.activeEffects.some(function (e) { return e.id === 'rewrite'; })) hasRewriteActive = true;
      lines.push('【同场分人持续催眠状态总览】');
      if (gs.activeEffects.length || gs.frozen) {
        lines.push('· 【在场全员（群体覆盖）】：' +
          (gs.activeEffects.length ? gs.activeEffects.map(function (e) { return '「' + e.label + '」'; }).join('、') : '无') +
          (gs.frozen ? '（❄ 全场时间停止冻结中）' : ''));
      }
      targetMembers.forEach(function (m) {
        var sl = m.slot;
        if (sl.activeEffects.some(function (e) { return e.id === 'trigger'; })) hasTriggerActive = true;
        if (sl.activeEffects.some(function (e) { return e.id === 'rewrite'; })) hasRewriteActive = true;
        var effStr = sl.activeEffects.length
          ? sl.activeEffects.map(function (e) { return '「' + e.label + '」'; }).join('、')
          : '无（清醒未受催眠）';
        var extraTag = '';
        if (sl.frozen) extraTag += '｜❄ 时间停止冻结中';
        if (sl.lastOutcome && !sl.lastOutcome.ok) extraTag += '｜⚠ 上次失败警戒：' + sl.lastOutcome.failName;
        lines.push('· 【' + m.name + '】：' + effStr + extraTag);
      });
    } else {
      if (S.activeEffects.length) {
        lines.push('当前持续生效中的催眠术式（共 ' + S.activeEffects.length + ' 项）：' + S.activeEffects.map(function (e) { return '「' + e.label + '」'; }).join('、'));
      } else {
        lines.push('当前持续生效中的催眠术式：无（目标处于清醒或待催眠状态）。');
      }
      if (S.frozen) {
        lines.push('❄ 特别状态：目标正处于【时间停止冻结】中，肢体与感官完全静止，直到解除时停才恢复并瞬间爆发积压感官。');
      }
    }
    if (trs.length && (hasTriggerActive || (out && out.ok && out.spellId === 'trigger'))) {
      lines.push('已植入后催眠触发词：' + trs.map(function (t) { return '「' + t.key + '」→' + t.eff; }).join('；'));
    }
    if (rws.length && (hasRewriteActive || (out && out.ok && out.spellId === 'rewrite'))) {
      lines.push('已生效常识改写规则：' + rws.map(function (r) { return '【' + r.title + '】' + r.desc; }).join('；'));
    }
    if (S.imprints.length) {
      lines.push('潜意识已刻录档案：' + S.imprints.slice(-3).map(function (x) { return x.text; }).join('；'));
    }

    if (S.extractHeart && !forVar) {
      lines.push('【心声提取】请在正文回复最末行附带一句角色此刻最隐秘的内心独白（系统会自动从正文隐藏，不要在正文里提及）：<HYPNO>心声=一句话内心独白</HYPNO>');
    }
    return lines.join('\n');
  }

  /* ---------- 精简高优先级世界书（6 条核心 + 1 条可开关防出戏守则，避免与外部预设冲突） ---------- */
  function wbEntriesForTavern() {
    var body = getBody(S.body);
    var enH = enabledHeavyModules();
    var disH = disabledHeavyModules();
    var tierPolicy = !S.nsfw
      ? '当前关闭 NSFW：纯心理催眠（SFW）。只写眼神失焦、呼吸变缓、顺从执行或识破警惕的心理交锋，严禁任何成人色情或露骨生理描写。'
      : (!S.explicit
        ? '当前为 NSFW 表面如常忍耐档：允许隐秘情欲与敏感战栗，但严禁直写器官与体液；重点刻画故作镇定下的腿软、耳热、眼神失焦与失控服从。'
        : (!S.heavy || !enH.length
          ? '当前为 NSFW 常规露骨档（极限支配已关）：可直写成人亲密与催眠情欲反应，禁止擅自加入痛觉快感化、专属器皿/肉便器羞辱认知、后庭与深处开发或潮吹失禁桥段。'
          : (disH.length
            ? ('当前为 NSFW 极限支配与改造（自选 ' + enH.length + '/' + EXTREME_MODULES.length + '）：仅允许描写已开启子项——' +
                enH.map(function (m) { return m.allowTxt; }).join('、') +
                '；严禁擅自出现已屏蔽子项：' + disH.map(function (m) { return m.banTxt; }).join('、') + '。')
            : ('当前为 NSFW 极限支配与改造（全项开启）：在勾选对应规则时，允许直白描写' +
                enH.map(function (m) { return m.allowTxt; }).join('、') + '。'))));

    var baseExtra = { hypnolink_managed: VERSION };
    function mk(uid, name, depth, order, content) {
      return {
        uid: uid,
        name: name,
        enabled: true,
        strategy: { type: 'constant', keys: [], keys_secondary: { logic: 'and_any', keys: [] }, scan_depth: 'same_as_global' },
        position: { type: 'at_depth', role: 'system', depth: depth, order: order },
        probability: 100,
        recursion: { prevent_incoming: true, prevent_outgoing: true, delay_until: null },
        effect: { sticky: null, cooldown: null, delay: null },
        content: content,
        extra: baseExtra
      };
    }

    var list = [
      mk(9101, 'HYPNO·核心规则与性别适配', 2, 100,
        '【HYPNO·LINK 单次催眠交互核心规则】\n' +
        '1. 严格遵循角色卡原设性别、称谓、性格与人际关系，当前生理适配：' + body.name + '（' + body.note + '）。\n' +
        '2. 机制为「单次 5 秒施术即决胜负」：每次施术只有成功（立刻彻底生效）或失败（触发具体失败后果），无需拖沓多轮累加。\n' +
        '3. 保留角色主体性与性格底色：催眠生效后仍须体现原设说话习惯与心理合理化/细微拉扯，禁止写成空洞机械的工具人；未受催眠的路人与旁观者须严格遵循日常常理，绝不无故倒贴。\n' +
        '4. 主从归属与世界观介质：操控方、受术方、当前世界观及催眠载体一律以【实时状态快照 {{getvar::hypno_state}}】为唯一权威依据；若处于古代/西幻等非现代世界观，严禁出现手机、屏幕、APP 等出戏词。\n' +
        '5. 剧情引入与待命防抢跑：若快照标注「📖 剧情引入前戏」或「待命（尚未施术）」，严禁抢跑催眠、严禁无端触发抓包或颠倒道具持有者，须配合描写自然获得与试探过程。\n' +
        '6. 多人分槽与群体判定：若快照按人名分列各自术式，或标注群体施术中有人命中、有人漏网未中招，须严格按各人独立状态分别演绎，严禁混淆受术对象。'),
      mk(9102, 'HYPNO·尺度与内容边界', 2, 101,
        '【HYPNO·LINK 内容尺度总纲】\n' + tierPolicy + '\n始终贴合剧情氛围，严禁在正文里播报成功率百分比或骰点数字。'),
      mk(9103, 'HYPNO·术式效果与意识层次', 2, 102,
        '【八大术式各自独立效果】\n' +
        '· 绝对服从：意志彻底交出，立刻无条件执行口头命令；\n' +
        '· 常识改写：勾选的新常识直接覆盖原有羞耻与认知，视作天经地义；\n' +
        '· 认知蒙蔽 / 定向解除遮蔽：默认对眼前异常举动与触碰视若无睹并自动合理化；切换为「定向解除遮蔽」时，仅让指定旁观者瞬间看清真相陷入错愕，主目标仍保持催眠态；\n' +
        '· 后催眠植入：平时清醒如常，触发暗号一响立刻一秒陷入条件反射；\n' +
        '· 时间停止/解冻：冻结时肢体定格无反应，解冻瞬间一并爆发全部积压感官；\n' +
        '· 体质改造/深度倾心：NSFW 下敏感度倍增直写战栗潮热，SFW 下改为强烈倾慕依赖；\n' +
        '· 记忆消除：干净抹除刚才的失态或抓包冲突记忆，善后神技；\n' +
        '· 唤醒解除：清空所有催眠并按醒后残留设定回神。\n' +
        '【三大受术意识层次（按快照指定演绎）】\n' +
        '· 清醒身控：头脑完全清醒并察觉荒谬，口头抗拒羞恼，但身体违背意愿精准执行；\n' +
        '· 认知覆写：真心认同扭曲设定，若试图深究违和处会短暂思维阻滞并自动合理化；\n' +
        '· 感知盲区：完全意识不到施术者存在或贴身交互本身，自以为独自维持寻常状态。'),
      mk(9104, 'HYPNO·失败后果四分支演绎', 1, 103,
        '【施术失败时的四类剧情张力（主从与介质均以实时快照为准）】\n' +
        '· 察觉异样：受术方突然晃神发懵、心悸发软，觉得状态不对劲但尚未联想到催眠；\n' +
        '· 不知施术人：受术方惊醒识破遭到催眠干涉、四处戒备，但完全不知道施术者是谁；\n' +
        '· 当场抓包暴露：受术方敏锐察觉施术方暗中动用的催眠介质或古怪举动，当场识破意图并强烈质问或反制；\n' +
        '· 反噬/将计就计：介质波动畸变半失效，或看穿后故意假装中招待对方凑近再反杀。'),
      mk(9105, 'HYPNO·隐秘心声提取格式', 1, 104,
        '【心声格式】若快照开启心声提取，请在回复最末行附带：<HYPNO>心声=角色此刻最隐秘的一句内心独白</HYPNO>，勿在正文中解释此标签。'),
      mk(9106, 'HYPNO·变量实时状态读取', 0, 105,
        '{{getvar::hypno_state}}')
    ];

    if (S.antiOocGuard) {
      list.push(mk(9107, 'HYPNO·沉浸防出戏守则', 0, 106,
        '【沉浸叙事与文风净化】\n' +
        '1. 严禁在对话或旁白中提及“面板、变量、世界书、成功率、骰子、系统提示、快捷模板”等元词汇；\n' +
        '2. 避免高频生硬套词与过度夸张的机械表达（如反复堆砌“不由分说、不容置疑、难以言喻、彻底失控”等空泛修饰），改用眼神偏移、呼吸停顿、肢体细节与自然对白呈现催眠前后的戏剧反差。'));
    }
    return list;
  }

  /* ---------- 世界书装配 / 卸载 / 候选角色扫描 ---------- */
  function refreshMountStatus() {
    if (!BRIDGE.isTavern) {
      S.mounted = false;
      renderConfigMeta();
      return Promise.resolve(false);
    }
    return BRIDGE.call('getCharWorldbookNames', 'current').then(function (bound) {
      var list = [];
      if (bound) {
        if (bound.primary) list.push(bound.primary);
        if (Array.isArray(bound.additional)) list = list.concat(bound.additional);
      }
      S.mounted = list.indexOf(WB_NAME) !== -1;
      renderConfigMeta();
      return S.mounted;
    });
  }

  function mountWorldbook() {
    if (!BRIDGE.isTavern) {
      toast('本地预览模式无需写入酒馆世界书');
      return Promise.resolve(false);
    }
    var entries = wbEntriesForTavern();
    return BRIDGE.call('createOrReplaceWorldbook', WB_NAME, entries).then(function () {
      return BRIDGE.call('getCharWorldbookNames', 'current');
    }).then(function (bound) {
      var primary = (bound && bound.primary) ? bound.primary : null;
      var add = (bound && Array.isArray(bound.additional)) ? bound.additional.slice() : [];
      if (primary !== WB_NAME && add.indexOf(WB_NAME) === -1) add.push(WB_NAME);
      return BRIDGE.call('rebindCharWorldbooks', 'current', { primary: primary, additional: add });
    }).then(function () {
      S.mounted = true;
      S.trial = false;
      log('已装配世界书「' + WB_NAME + '」(' + entries.length + ' 条)');
      toast('已装配到当前角色卡');
      renderConfigMeta();
      return syncVars(false);
    });
  }

  function uninstallClean() {
    cancelCasting(true);
    S.armed = false; S.armedOutcome = null;
    S.introPending = false; S.introNote = '';
    clearAllTargetSlots();
    S.multiTargets = [];
    S.selectedTargetId = 'primary';
    S.round = 0;
    resetHijackState();
    syncIslandMirror();
    try {
      var ck = currentChatStorageKey();
      if (ck) localStorage.removeItem(ck);
    } catch (e) {}
    try { CHAT_FX.clearAll(); } catch (e) {}
    if (!BRIDGE.isTavern) {
      S.mounted = false;
      renderAll();
      toast('已清理本地预览状态与横幅');
      return Promise.resolve(true);
    }
    return BRIDGE.call('uninjectPrompts', [INJECT_ID]).then(function () {
      return BRIDGE.call('getCharWorldbookNames', 'current');
    }).then(function (bound) {
      if (!bound) return;
      var primary = bound.primary === WB_NAME ? null : (bound.primary || null);
      var add = Array.isArray(bound.additional) ? bound.additional.filter(function (n) { return n !== WB_NAME; }) : [];
      return BRIDGE.call('rebindCharWorldbooks', 'current', { primary: primary, additional: add });
    }).then(function () {
      return BRIDGE.call('getWorldbook', WB_NAME);
    }).then(function (wb) {
      var managed = Array.isArray(wb) && wb.length > 0 && wb.every(function (e) { return e && e.extra && e.extra.hypnolink_managed; });
      if (managed) return BRIDGE.call('deleteWorldbook', WB_NAME);
    }).then(function () {
      return BRIDGE.call('getVariables', { type: 'chat' });
    }).then(function (vars) {
      if (vars && typeof vars === 'object') {
        var clean = {};
        Object.keys(vars).forEach(function (k) { if (k.indexOf('hypno_') !== 0) clean[k] = vars[k]; });
        return BRIDGE.call('replaceVariables', clean, { type: 'chat' });
      }
    }).then(function () {
      S.mounted = false;
      log('已完成无痕解绑并清理全部 hypno_* 聊天变量');
      toast('已彻底解绑并清理变量');
      renderAll();
      return true;
    });
  }

  function scanCandidates() {
    var set = {};
    var cur = roleName();
    if (cur && cur !== 'TA') set[cur] = true;
    if (!BRIDGE.isTavern) return Promise.resolve(Object.keys(set));
    return BRIDGE.call('getLastMessageId').then(function (lid) {
      if (typeof lid !== 'number' || lid < 0) return Object.keys(set);
      var from = Math.max(0, lid - 12);
      return BRIDGE.call('getChatMessages', from + '-' + lid).then(function (msgs) {
        if (Array.isArray(msgs)) {
          msgs.forEach(function (m) {
            if (m && m.name && !m.is_user && m.name !== 'System') set[m.name] = true;
          });
        }
        return Object.keys(set);
      });
    });
  }

  /* ---------- 触觉微震 & Web Audio 施术/成功/失败音效 ---------- */
  var HAP = {
    ok: function () { return ('vibrate' in NAV) && typeof navigator.vibrate === 'function'; },
    tap: function (pat) {
      if (!S.hap || !HAP.ok()) return;
      try { NAV.vibrate(pat || 18); } catch (e) {}
    },
    stop: function () {
      if (!HAP.ok()) return;
      try { NAV.vibrate(0); } catch (e) {}
    },
    kill: function () {
      if (!HAP.ok()) return;
      try { NAV.vibrate(0); } catch (e) {}
    }
  };

  var AUD = (function () {
    var ctx = null;
    function ensure() {
      if (!S.audio) return null;
      try {
        if (!ctx) {
          var AC = WIN.AudioContext || WIN.webkitAudioContext;
          if (!AC) return null;
          ctx = new AC();
        }
        if (ctx.state === 'suspended') ctx.resume();
        return ctx;
      } catch (e) { return null; }
    }
    function vol() { return clamp(S.vol, 5, 100) / 100 * 0.24; }
    function tone(freq0, freq1, dur, type, gainMul, delay) {
      var c = ensure(); if (!c) return;
      var t0 = c.currentTime + (delay || 0);
      var osc = c.createOscillator(), g = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq0, t0);
      if (freq1 && freq1 !== freq0) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq1), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol() * (gainMul || 1), t0 + Math.min(0.03, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(c.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.02);
    }
    function playChargeTick(step) {
      var f = 320 + step * 52;
      tone(f, f * 1.12, 0.22, 'sine', 0.45, 0);
    }
    function playSuccess() {
      tone(523.25, 659.25, 0.28, 'sine', 0.78, 0);
      tone(659.25, 783.99, 0.34, 'triangle', 0.65, 0.08);
      tone(783.99, 1046.5, 0.48, 'sine', 0.72, 0.16);
    }
    function playFail() {
      tone(280, 140, 0.26, 'sawtooth', 0.55, 0);
      tone(190, 95, 0.36, 'square', 0.45, 0.11);
    }
    function playGlitch() {
      tone(440, 210, 0.09, 'square', 0.42, 0);
      tone(620, 180, 0.11, 'sawtooth', 0.45, 0.09);
      tone(310, 520, 0.14, 'triangle', 0.38, 0.19);
    }
    function close() { try { if (ctx) { ctx.close(); ctx = null; } } catch (e) {} }
    return { tone: tone, playChargeTick: playChargeTick, playSuccess: playSuccess, playFail: playFail, playGlitch: playGlitch, stop: close, close: close };
  })();

  /* ---------- 双画布护眼分层同心环引擎（#mini-cv 小屏 / #full-cv 全屏） ---------- */
  var fullCv = $('#full-cv'), miniCv = $('#mini-cv');
  var fullCtx = fullCv ? fullCv.getContext('2d') : null;
  var miniCtx = miniCv ? miniCv.getContext('2d') : null;
  var ringPhase = 0, rafId = 0, lastFrame = 0, pageHidden = false;
  var cvSize = { fw: 394, fh: 720, mw: 360, mh: 178 };

  function isFullCanvas() {
    return S.target === 'user' || S.pure;
  }
  function fitCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (fullCv && fullCtx) {
      var sr = $('#shell').getBoundingClientRect();
      var fw = Math.max(240, Math.round(sr.width || 394));
      var fh = Math.max(320, Math.round(sr.height || 720));
      fullCv.width = Math.round(fw * dpr); fullCv.height = Math.round(fh * dpr);
      fullCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cvSize.fw = fw; cvSize.fh = fh;
    }
    if (miniCv && miniCtx) {
      var hr = $('#hero-stage') ? $('#hero-stage').getBoundingClientRect() : { width: 350, height: 178 };
      var mw = Math.max(200, Math.round(hr.width || 350));
      var mh = Math.max(130, Math.round(hr.height || 178));
      miniCv.width = Math.round(mw * dpr); miniCv.height = Math.round(mh * dpr);
      miniCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cvSize.mw = mw; cvSize.mh = mh;
    }
  }

  function ringOrigin(cvEl, w, h) {
    var med = $('#core-medallion');
    if (!med || !cvEl) return { cx: w * 0.5, cy: h * 0.5 };
    var cr = cvEl.getBoundingClientRect(), mr = med.getBoundingClientRect();
    if (!cr.width || !mr.width) return { cx: w * 0.5, cy: h * 0.5 };
    return {
      cx: clamp((mr.left + mr.width * 0.5) - cr.left, 20, w - 20),
      cy: clamp((mr.top + mr.height * 0.5) - cr.top, 20, h - 20)
    };
  }

  function drawRings(ts) {
    rafId = requestAnimationFrame(drawRings);
    if (pageHidden) return;
    if (!lastFrame) lastFrame = ts;
    var dt = Math.min(0.05, Math.max(0.008, (ts - lastFrame) / 1000));
    lastFrame = ts;

    if (S.castBurst > 0) S.castBurst = Math.max(0, S.castBurst - dt * 0.45);

    var useFull = isFullCanvas();
    var cvEl = useFull ? fullCv : miniCv;
    var ctx = useFull ? fullCtx : miniCtx;
    if (!cvEl || !ctx) return;
    var w = useFull ? cvSize.fw : cvSize.mw;
    var h = useFull ? cvSize.fh : cvSize.mh;

    var curSlot = getCurrentSlot();
    var baseSpd = curSlot.frozen && !S.casting
      ? 0.04
      : (S.casting
        ? (0.75 + S.castProgress * 1.55)
        : (useFull
          ? (0.58 + S.castBurst * 1.3)
          : (0.20 + S.castBurst * 1.45)));
    var dir = S.target === 'user' ? -1 : (S.flow === 'in' ? -1 : 1);
    ringPhase = (ringPhase + dt * baseSpd * dir + 100) % 1;

    var isUser = S.target === 'user';
    var isFailFlash = !S.casting && curSlot.lastOutcome && !curSlot.lastOutcome.ok && S.castBurst > 0.1;
    var o = ringOrigin(cvEl, w, h);

    if (S.skin && S.skin !== 'modern') {
      var skinSt = {
        cx: o.cx, cy: o.cy, phase: ringPhase, dt: dt, ts: ts || 0,
        useFull: useFull, isUser: isUser, frozen: !!(curSlot.frozen && !S.casting),
        casting: !!S.casting, castProgress: S.castProgress, castBurst: S.castBurst,
        isFail: isFailFlash, isPartial: !!(curSlot.lastOutcome && curSlot.lastOutcome.partial),
        isSuccess: !!(curSlot.activeEffects.length > 0 || (curSlot.lastOutcome && curSlot.lastOutcome.ok && curSlot.lastOutcome.spellId !== 'wake'))
      };
      if (SKIN_MGR.draw(ctx, w, h, skinSt)) return;
    }

    var band = useFull ? 19 : 14;
    var pair = band * 2;
    var pinkCol = isFailFlash ? '#f43f5e' : (curSlot.frozen && !S.casting ? '#7ecdf8' : (isUser ? '#e64676' : '#ff83bc'));
    var lightCol = isFailFlash ? '#fff1f2' : (curSlot.frozen && !S.casting ? '#f2faff' : (isUser ? '#ffe8f0' : '#ffffff'));

    ctx.fillStyle = lightCol;
    ctx.fillRect(0, 0, w, h);

    var maxR = Math.hypot(Math.max(o.cx, w - o.cx), Math.max(o.cy, h - o.cy)) + pair * 2;
    var off = ringPhase * pair;

    ctx.lineWidth = band;
    ctx.strokeStyle = pinkCol;
    for (var r = off - pair; r <= maxR; r += pair) {
      if (r + band * 0.5 <= 0) continue;
      ctx.beginPath();
      ctx.arc(o.cx, o.cy, Math.max(0.5, r), 0, Math.PI * 2);
      ctx.stroke();
    }

    var glowAmt = S.casting ? (0.18 + S.castProgress * 0.32) : (S.castBurst * 0.42);
    if (glowAmt > 0.02) {
      var gr = ctx.createRadialGradient(o.cx, o.cy, 8, o.cx, o.cy, Math.max(w, h) * 0.72);
      gr.addColorStop(0, 'rgba(255,255,255,' + glowAmt.toFixed(3) + ')');
      gr.addColorStop(0.55, isFailFlash ? 'rgba(223,56,90,0.22)' : 'rgba(255,131,188,0.24)');
      gr.addColorStop(1, 'rgba(255,131,188,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, w, h);
    }
  }

  /* ---------- 状态变脸中心徽章 SVG（待命 / 5秒施术旋涡 / 成功爱心眼 / 失败警觉眼） ---------- */
  function renderMedallion() {
    var box = $('#core-medallion'); if (!box) return;
    var curSlot = getCurrentSlot();
    var mode = S.casting
      ? 'casting'
      : (curSlot.lastOutcome && !curSlot.lastOutcome.ok
        ? 'fail'
        : (curSlot.activeEffects.length > 0 || (curSlot.lastOutcome && curSlot.lastOutcome.ok && curSlot.lastOutcome.spellId !== 'wake') ? 'success' : 'idle'));
    var pink = mode === 'fail' ? '#df385a' : (curSlot.frozen && !S.casting ? '#3b9bd9' : (S.target === 'user' ? '#d42e60' : '#e5488f'));
    var soft = mode === 'fail' ? '#ffe0e7' : (curSlot.frozen && !S.casting ? '#d9f2ff' : '#ffcce5');

    var customSvg = SKIN_MGR.medallion(mode, { accent: pink, frozen: !!(curSlot.frozen && !S.casting), isUser: S.target === 'user' });
    if (customSvg) {
      box.innerHTML = customSvg;
      return;
    }

    if (S.iconStyle === 'heart') {
      box.innerHTML =
        '<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">' +
          '<circle cx="40" cy="40" r="34" fill="#fff"/>' +
          '<circle cx="40" cy="40" r="28" fill="none" stroke="' + soft + '" stroke-width="5"/>' +
          '<circle cx="40" cy="40" r="19" fill="none" stroke="' + pink + '" stroke-width="2.4" stroke-dasharray="6 4"/>' +
          (mode === 'fail'
            ? '<path d="M27 27 L53 53 M53 27 L27 53" stroke="#df385a" stroke-width="6" stroke-linecap="round"/>'
            : '<path d="M40 55 C27 46 21 38 21 30.5 A9.5 9.5 0 0 1 40 27 A9.5 9.5 0 0 1 59 30.5 C59 38 53 46 40 55 Z" fill="' + pink + '" stroke="#341526" stroke-width="2.4"/><circle cx="33" cy="31" r="2.6" fill="#fff" opacity=".88"/>') +
        '</svg>';
      return;
    }

    var eyeL = '', eyeR = '', brow = '', mouth = '', blushOp = '0.20';
    if (mode === 'idle') {
      eyeL = '<circle cx="28" cy="38" r="6.2" fill="#341526"/><circle cx="26.2" cy="36" r="2.1" fill="#fff"/>';
      eyeR = '<circle cx="52" cy="38" r="6.2" fill="#341526"/><circle cx="50.2" cy="36" r="2.1" fill="#fff"/>';
      mouth = '<path d="M35 53 Q40 51 45 53" fill="none" stroke="#341526" stroke-width="2.4" stroke-linecap="round"/>';
    } else if (mode === 'casting') {
      blushOp = '0.58';
      eyeL = '<circle cx="28" cy="38" r="7.5" fill="#fff" stroke="#341526" stroke-width="2"/><circle cx="28" cy="38" r="4.8" fill="none" stroke="' + pink + '" stroke-width="2"/><circle cx="28" cy="38" r="1.9" fill="' + pink + '"/>';
      eyeR = '<circle cx="52" cy="38" r="7.5" fill="#fff" stroke="#341526" stroke-width="2"/><circle cx="52" cy="38" r="4.8" fill="none" stroke="' + pink + '" stroke-width="2"/><circle cx="52" cy="38" r="1.9" fill="' + pink + '"/>';
      mouth = '<ellipse cx="40" cy="54" rx="4" ry="4.4" fill="' + pink + '" stroke="#341526" stroke-width="2"/>';
    } else if (mode === 'success') {
      blushOp = '0.82';
      eyeL = '<circle cx="28" cy="38" r="7.6" fill="#341526"/><path d="M28 42.5 C24.6 39.8 23.2 37.8 23.2 35.8 A2.5 2.5 0 0 1 28 34.8 A2.5 2.5 0 0 1 32.8 35.8 C32.8 37.8 31.4 39.8 28 42.5 Z" fill="#ff78b8"/>';
      eyeR = '<circle cx="52" cy="38" r="7.6" fill="#341526"/><path d="M52 42.5 C48.6 39.8 47.2 37.8 47.2 35.8 A2.5 2.5 0 0 1 52 34.8 A2.5 2.5 0 0 1 56.8 35.8 C56.8 37.8 55.4 39.8 52 42.5 Z" fill="#ff78b8"/>';
      mouth = '<path d="M34 51 Q40 60 46 51 Q40 53 34 51 Z" fill="' + pink + '" stroke="#341526" stroke-width="2"/>';
    } else {
      // 失败警觉眼
      blushOp = '0.15';
      brow = '<path d="M20 28 L35 33 M60 28 L45 33" stroke="#341526" stroke-width="2.6" stroke-linecap="round"/>';
      eyeL = '<circle cx="28" cy="39" r="6.6" fill="#fff" stroke="#341526" stroke-width="2.2"/><circle cx="28" cy="39" r="2.6" fill="#df385a"/>';
      eyeR = '<circle cx="52" cy="39" r="6.6" fill="#fff" stroke="#341526" stroke-width="2.2"/><circle cx="52" cy="39" r="2.6" fill="#df385a"/>';
      mouth = '<path d="M33 55 Q40 49 47 55" fill="none" stroke="#341526" stroke-width="2.4" stroke-linecap="round"/>';
    }
    box.innerHTML =
      '<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">' +
        '<circle cx="40" cy="40" r="36" fill="' + (mode === 'fail' ? '#fff5f7' : '#fff7fb') + '"/>' +
        '<ellipse cx="20" cy="46" rx="6.5" ry="3.8" fill="#ff7db8" opacity="' + blushOp + '"/>' +
        '<ellipse cx="60" cy="46" rx="6.5" ry="3.8" fill="#ff7db8" opacity="' + blushOp + '"/>' +
        brow + eyeL + eyeR + mouth +
      '</svg>';
  }

  /* ---------- 正文位置 5 秒施术 & 成败结果动效横幅（纯 DOM，零污染 AI 上下文） ---------- */
  var CHAT_FX = (function () {
    var CSS_ID = 'hypnolink_chatfx_css';
    var HOST_CSS =
      '@keyframes hlfxPulse{0%{transform:scale(.62);opacity:.92}100%{transform:scale(1.55);opacity:0}}' +
      '@keyframes hlfxSpin{to{transform:rotate(360deg)}}' +
      '@keyframes hlfxStripe{from{background-position:0 0}to{background-position:28px 0}}' +
      '@keyframes hlfxBeat{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}' +
      '@keyframes hlfxBurst{0%{box-shadow:0 0 0 0 rgba(255,104,174,.78)}100%{box-shadow:0 0 0 18px rgba(255,104,174,0)}}' +
      '@keyframes hlfxDots{0%,80%,100%{opacity:.25;transform:translateY(0)}40%{opacity:1;transform:translateY(-2px)}}' +
      '@keyframes hlfxFailShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-5px)}50%{transform:translateX(5px)}75%{transform:translateX(-3px)}}' +
      '.hlfx-wrap{margin:0 0 10px;position:relative;font-family:"PingFang SC","Microsoft YaHei",system-ui,sans-serif}' +
      '.hlfx-card{position:relative;overflow:hidden;border-radius:14px;padding:9px 11px;background:linear-gradient(135deg,rgba(255,250,253,.96),rgba(255,232,244,.94));border:1.5px solid rgba(229,72,143,.48);color:#341526;box-shadow:0 5px 18px rgba(229,72,143,.18);transition:opacity .25s,border-color .25s,box-shadow .25s}' +
      '.hlfx-card.is-live::before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.14;background:repeating-linear-gradient(-45deg,#ff83bc 0 7px,#fff 7px 14px);background-size:28px 28px;animation:hlfxStripe 1.0s linear infinite}' +
      '.hlfx-card.is-burst{animation:hlfxBurst .65s ease-out}' +
      '.hlfx-card.is-success{background:linear-gradient(135deg,rgba(255,248,253,.97),rgba(243,254,248,.96));border-color:rgba(27,156,104,.55);box-shadow:0 5px 18px rgba(27,156,104,.18)}' +
      '.hlfx-card.is-partial{background:linear-gradient(135deg,rgba(255,250,235,.97),rgba(255,237,245,.96));border-color:rgba(217,119,6,.62);color:#5c2808;box-shadow:0 5px 18px rgba(217,119,6,.20)}' +
      '.hlfx-card.is-fail{background:linear-gradient(135deg,rgba(255,244,246,.97),rgba(255,225,232,.95));border-color:rgba(223,56,90,.62);color:#5c1122;box-shadow:0 5px 18px rgba(223,56,90,.22);animation:hlfxFailShake .42s ease}' +
      '.hlfx-card.is-frozen{background:linear-gradient(135deg,rgba(242,250,255,.96),rgba(222,243,255,.95));border-color:rgba(76,169,224,.55);color:#14354d}' +
      '.hlfx-card.is-armed{background:linear-gradient(135deg,rgba(244,254,249,.96),rgba(228,250,240,.95));border-color:rgba(27,156,104,.52);color:#134a33}' +
      '.hlfx-card.is-done{opacity:.84;padding:6px 10px;background:rgba(255,248,252,.9);border-color:rgba(229,72,143,.24);box-shadow:none}' +
      '.hlfx-top{position:relative;z-index:1;display:flex;align-items:center;gap:9px}' +
      '.hlfx-orb{position:relative;width:32px;height:32px;flex:none;border-radius:50%;background:#fff;border:2px solid #341526;display:grid;place-items:center}' +
      '.hlfx-orb i{position:absolute;inset:-4px;border-radius:50%;border:2px solid #ff78b8;opacity:0;pointer-events:none}' +
      '.hlfx-card.is-live .hlfx-orb i.r1{animation:hlfxPulse 1.3s ease-out infinite}' +
      '.hlfx-card.is-live .hlfx-orb i.r2{animation:hlfxPulse 1.3s ease-out .65s infinite}' +
      '.hlfx-card.is-fail .hlfx-orb i{border-color:#df385a}.hlfx-card.is-success .hlfx-orb i{border-color:#1b9c68}' +
      '.hlfx-orb svg{width:22px;height:22px;display:block}' +
      '.hlfx-card.is-live .hlfx-orb .hlfx-heart{transform-origin:50% 50%;animation:hlfxBeat .9s ease-in-out infinite}' +
      '.hlfx-card.is-live .hlfx-orb .hlfx-dash{transform-origin:50% 50%;animation:hlfxSpin 3.6s linear infinite}' +
      '.hlfx-main{flex:1;min-width:0}' +
      '.hlfx-title-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}' +
      '.hlfx-title{font-size:12.5px;font-weight:900;color:#c92472;letter-spacing:.03em}' +
      '.hlfx-card.is-success .hlfx-title{color:#15784f}.hlfx-card.is-fail .hlfx-title{color:#be123c}.hlfx-card.is-frozen .hlfx-title{color:#1b6fa3}' +
      '.hlfx-card.is-done .hlfx-title{font-size:11.5px;color:#7c4a64}' +
      '.hlfx-badge{font-size:10px;font-weight:800;padding:1.5px 7px;border-radius:999px;background:#fff;border:1px solid rgba(229,72,143,.35);color:#7c4a64;white-space:nowrap}' +
      '.hlfx-badge.gen{background:#e5488f;border-color:#e5488f;color:#fff}' +
      '.hlfx-badge.ok{background:#1b9c68;border-color:#1b9c68;color:#fff}' +
      '.hlfx-badge.warn{background:#d97706;border-color:#d97706;color:#fff}' +
      '.hlfx-badge.fail{background:#df385a;border-color:#df385a;color:#fff}' +
      '.hlfx-dots{display:inline-flex;gap:2px;margin-left:3px;vertical-align:middle}' +
      '.hlfx-dots b{width:3.5px;height:3.5px;border-radius:50%;background:currentColor;display:inline-block;animation:hlfxDots 1.0s infinite}' +
      '.hlfx-dots b:nth-child(2){animation-delay:.18s}.hlfx-dots b:nth-child(3){animation-delay:.36s}' +
      '.hlfx-sub{font-size:10.5px;color:#7c4a64;margin-top:2px;font-weight:600;line-height:1.35}' +
      '.hlfx-card.is-fail .hlfx-sub{color:#9f1b38}.hlfx-card.is-frozen .hlfx-sub{color:#3c6a8a}' +
      '.hlfx-bar{position:relative;z-index:1;height:6px;margin-top:7px;border-radius:99px;background:rgba(229,72,143,.16);overflow:hidden}' +
      '.hlfx-bar i{display:block;height:100%;border-radius:99px;transition:width .12s linear;background:repeating-linear-gradient(-45deg,#ff83bc 0 7px,#e5488f 7px 14px);background-size:28px 28px}' +
      '.hlfx-card.is-live .hlfx-bar i{animation:hlfxStripe .75s linear infinite}' +
      '.hlfx-card.is-success .hlfx-bar i{background:linear-gradient(90deg,#34d399,#1b9c68);animation:none}' +
      '.hlfx-card.is-partial .hlfx-bar i{background:linear-gradient(90deg,#34d399,#f59e0b,#df385a);animation:none}' +
      '.hlfx-card.is-fail .hlfx-bar i{background:linear-gradient(90deg,#fb7185,#df385a);animation:none}' +
      '.hlfx-card.is-frozen .hlfx-bar i{background:linear-gradient(90deg,#7ecdf8,#3b9bd9);animation:none}' +
      '.hlfx-tags{position:relative;z-index:1;display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}' +
      '.hlfx-tags span{font-size:9.5px;font-weight:700;padding:1.5px 6px;border-radius:6px;background:rgba(255,255,255,.88);border:1px solid rgba(229,72,143,.28);color:#8f3060}' +
      '.hlfx-acts{display:flex;align-items:center;gap:4px;flex:none}' +
      '.hlfx-btn{font-size:10px;font-weight:800;padding:3px 7px;border-radius:8px;cursor:pointer;background:#fff;border:1px solid rgba(229,72,143,.35);color:#c92472;line-height:1.2}' +
      '.hlfx-card.is-slim{padding:6px 10px}.hlfx-card.is-slim .hlfx-orb{width:24px;height:24px}.hlfx-card.is-slim .hlfx-orb svg{width:16px;height:16px}' +
      '.hlfx-card.is-slim .hlfx-bar,.hlfx-card.is-slim .hlfx-tags,.hlfx-card.is-done .hlfx-bar,.hlfx-card.is-done .hlfx-tags{display:none}';

    var pendingNode = null;

    function ensureStyle() {
      var hd = hostDoc();
      if (!hd || (hd.getElementById && hd.getElementById(CSS_ID))) return;
      try {
        var st = hd.createElement('style');
        st.id = CSS_ID;
        st.textContent = HOST_CSS;
        (hd.head || hd.body).appendChild(st);
      } catch (e) {}
    }

    function orbSvg(state) {
      var col = state === 'fail' ? '#df385a' : (state === 'success' ? '#1b9c68' : (state === 'frozen' ? '#3b9bd9' : '#e5488f'));
      if (state === 'fail') {
        return '<svg viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg">' +
          '<circle cx="14" cy="14" r="11" fill="none" stroke="' + col + '" stroke-width="2" opacity=".4"/>' +
          '<path d="M9.5 9.5 L18.5 18.5 M18.5 9.5 L9.5 18.5" stroke="' + col + '" stroke-width="2.8" stroke-linecap="round"/>' +
        '</svg>';
      }
      return '<svg viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg">' +
        '<circle cx="14" cy="14" r="11" fill="none" stroke="' + col + '" stroke-width="2" opacity=".35"/>' +
        '<circle class="hlfx-dash" cx="14" cy="14" r="8" fill="none" stroke="' + col + '" stroke-width="2" stroke-dasharray="5 3"/>' +
        '<path class="hlfx-heart" d="M14 18.2 C10.8 15.8 9.2 13.8 9.2 12 A2.6 2.6 0 0 1 14 10.9 A2.6 2.6 0 0 1 18.8 12 C18.8 13.8 17.2 15.8 14 18.2 Z" fill="' + col + '"/>' +
      '</svg>';
    }

    function buildCardHtml(o) {
      var opts = o || {};
      var curSlot = getCurrentSlot();
      var curTgt = getSelectedTargetInfo();
      var phase = opts.phase || (S.casting ? 'casting' : (opts.outcome ? (opts.outcome.ok ? 'success' : 'fail') : 'idle'));
      var out = opts.outcome || curSlot.lastOutcome || S.lastOutcome;
      var label = opts.label || (out ? out.label : spellItemTitle(S.spell));
      var pct = typeof opts.pct === 'number' ? clamp(Math.round(opts.pct), 0, 100) : (phase === 'casting' ? Math.round(S.castProgress * 100) : 100);
      var rem = typeof opts.remainSec === 'number' ? opts.remainSec : S.castRemainSec;
      var isArmed = !!opts.armed;
      var isDone = !!opts.done;
      var isOngoing = !!opts.ongoing;
      var isSlim = (opts.style || S.chatFxStyle) === 'slim';
      var isPartial = !!(phase === 'success' && out && out.partial);
      var isFrozen = phase === 'success' && !isPartial && out && out.spellId === 'freeze' && !out.unfreezing;
      var isWake = phase === 'success' && !isPartial && out && out.spellId === 'wake';
      var showTgtPrefix = isMultiMode() || (out && out.isGroup);
      var tgtLabel = (out && out.targetName) ? out.targetName : curTgt.name;
      var prefixHtml = showTgtPrefix ? ('【' + escHtml(tgtLabel) + '】') : '';

      var cls = ['hlfx-card'];
      var orbState = 'casting';
      if (phase === 'casting') {
        cls.push('is-live');
      } else if (phase === 'fail') {
        cls.push('is-fail'); orbState = 'fail';
      } else if (isPartial) {
        cls.push('is-partial'); orbState = 'casting';
      } else if (isFrozen) {
        cls.push('is-frozen'); orbState = 'frozen';
      } else if (phase === 'success') {
        cls.push('is-success'); orbState = 'success';
      }
      if (isArmed && phase !== 'fail') cls.push('is-armed');
      if (isDone) cls.push('is-done');
      if (isSlim) cls.push('is-slim');
      if (opts.burst) cls.push('is-burst');

      var titleText, badgeHtml, subText;
      if (phase === 'casting') {
        titleText = prefixHtml + '「' + escHtml(label) + '」启动中<span class="hlfx-dots"><b></b><b></b><b></b></span>';
        badgeHtml = '<span class="hlfx-badge gen">' + rem.toFixed(1) + 's · ' + pct + '%</span>';
        subText = '5 秒施术判定进行中 · 当前预设成功率 ' + effectiveRateFor(opts.spellId || S.spell) + '%';
      } else if (phase === 'fail') {
        titleText = prefixHtml + '「✕ ' + escHtml(label) + '」催眠失败';
        badgeHtml = '<span class="hlfx-badge fail">' + escHtml(out ? out.failName : '施术失败') + '</span>';
        subText = (out ? (out.partialSummary || out.failShort) : '本次催眠未能生效') + (isArmed ? ' · 已挂载到下轮，发送消息触发' : (opts.generating ? ' · 正在生成正文反应…' : ''));
      } else if (isPartial) {
        titleText = prefixHtml + '「⚡ ' + escHtml(label) + '」部分命中';
        badgeHtml = '<span class="hlfx-badge warn">命中 ' + out.groupOkCount + '/' + out.groupTotal + ' · 漏网 ' + (out.groupTotal - out.groupOkCount) + ' 人</span>';
        subText = escHtml(out.partialSummary || '') + (isArmed ? ' · 已挂载到下轮' : '');
      } else if (isOngoing) {
        var actNames = curSlot.activeEffects.length
          ? curSlot.activeEffects.map(function (e) { return e.label; }).join('、')
          : (out ? out.label : '催眠生效中');
        titleText = prefixHtml + '「◎ 催眠持续生效中」';
        badgeHtml = '<span class="hlfx-badge ok">生效 ' + totalActiveCount() + ' 项</span>';
        subText = '当前持续生效：' + escHtml(actNames);
      } else if (isWake) {
        titleText = prefixHtml + '「☀ 催眠已解除」';
        badgeHtml = '<span class="hlfx-badge ok">已唤醒</span>';
        subText = '催眠状态已清空 · ' + (isArmed ? '已挂载到下轮' : '对象正在回神清醒');
      } else {
        titleText = prefixHtml + '「✓ ' + escHtml(label) + '」催眠成功';
        badgeHtml = isArmed
          ? '<span class="hlfx-badge ok">已挂载下轮</span>'
          : (opts.generating ? '<span class="hlfx-badge gen">正文生成中</span>' : '<span class="hlfx-badge ok">已彻底生效</span>');
        subText = isArmed
          ? '一击施术成功 · 直接在酒馆发送下条消息即演绎生效'
          : ((out && out.partialSummary ? (escHtml(out.partialSummary) + ' · ') : '') + '一次施术完毕 · 当前生效术式共 ' + totalActiveCount() + ' 项' + (out && out.said ? (' ｜ 命令：「' + escHtml(out.said) + '」') : ''));
      }

      var tags = [];
      if (phase !== 'fail' && !isWake && !isDone) {
        if (isPartial && Array.isArray(out.groupResults)) {
          out.groupResults.forEach(function (gr) {
            tags.push((gr.ok ? '✓ ' : '✕ ') + gr.targetName + (gr.ok ? '' : ('·' + gr.failName)));
          });
        } else if (curSlot.activeEffects.length) {
          curSlot.activeEffects.slice(-3).forEach(function (e) { tags.push(e.label); });
        }
      }
      var tagsHtml = tags.length
        ? '<div class="hlfx-tags">' + tags.map(function (t) { return '<span>' + escHtml(t) + '</span>'; }).join('') + '</div>'
        : '';

      var btnHtml = opts.showActions
        ? '<div class="hlfx-acts">' +
            (phase === 'casting'
              ? '<button type="button" class="hlfx-btn" data-hlfx="skip">快进</button>'
              : (isArmed
                ? '<button type="button" class="hlfx-btn" data-hlfx="unarm">撤回</button>'
                : '<button type="button" class="hlfx-btn" data-hlfx="open">面板</button>')) +
          '</div>'
        : '';

      return '<div class="' + cls.join(' ') + '">' +
        '<div class="hlfx-top">' +
          '<div class="hlfx-orb"><i class="r1"></i><i class="r2"></i>' + orbSvg(orbState) + '</div>' +
          '<div class="hlfx-main">' +
            '<div class="hlfx-title-row"><span class="hlfx-title">' + titleText + '</span>' + badgeHtml + '</div>' +
            '<div class="hlfx-sub">' + subText + '</div>' +
          '</div>' +
          btnHtml +
        '</div>' +
        '<div class="hlfx-bar"><i style="width:' + clamp(pct, 3, 100) + '%"></i></div>' +
        tagsHtml +
      '</div>';
    }

    function bindActions(wrap) {
      if (!wrap) return;
      var btns = wrap.querySelectorAll('[data-hlfx]');
      for (var i = 0; i < btns.length; i++) {
        btns[i].addEventListener('click', function (e) {
          e.stopPropagation();
          var act = this.getAttribute('data-hlfx');
          if (act === 'skip') finishCastNow();
          else if (act === 'unarm') unarmNext();
          else if (act === 'open') {
            try { if (window.__HYPNOLINK__ && window.__HYPNOLINK__.open) window.__HYPNOLINK__.open(); } catch (err) {}
          }
        });
      }
    }

    function latestAiFloor() {
      var hd = hostDoc(); if (!hd || !hd.querySelector) return null;
      var chat = hd.querySelector('#chat'); if (!chat) return null;
      var list = chat.querySelectorAll('.mes[is_user="false"]');
      if (!list || !list.length) return null;
      var mes = list[list.length - 1];
      var textEl = mes.querySelector('.mes_text');
      if (!textEl) return null;
      return { mes: mes, textEl: textEl };
    }

    function archiveOldInChat(keepNode) {
      var hd = hostDoc(); if (!hd || !hd.querySelectorAll) return;
      var all = hd.querySelectorAll('.hlfx-wrap[data-hlfx-role="live"]');
      for (var i = 0; i < all.length; i++) {
        if (all[i] === keepNode) continue;
        all[i].setAttribute('data-hlfx-role', 'done');
        var card = all[i].querySelector('.hlfx-card');
        if (card) {
          card.classList.remove('is-live', 'is-burst');
          card.classList.add('is-done');
        }
      }
    }

    function renderPreview(opts) {
      var box = $('#preview-chat-fx'); if (!box) return;
      if (!S.chatFx || !opts) { box.innerHTML = ''; return; }
      box.innerHTML = '<div class="hlfx-wrap">' + buildCardHtml(opts) + '</div>';
      bindActions(box.firstChild);
    }

    function showPending(opts) {
      renderPreview(opts);
      if (!S.chatFx) return;
      var hd = hostDoc(); if (!hd || !hd.querySelector) return;
      var chat = hd.querySelector('#chat'); if (!chat) return;
      ensureStyle();
      if (!pendingNode || !pendingNode.parentNode) {
        pendingNode = hd.createElement('div');
        pendingNode.className = 'hlfx-wrap';
        pendingNode.style.margin = '8px 12px';
        chat.appendChild(pendingNode);
      }
      pendingNode.setAttribute('data-hlfx-role', opts.phase === 'casting' ? 'casting' : 'pending');
      pendingNode.innerHTML = buildCardHtml(Object.assign({ showActions: true }, opts));
      bindActions(pendingNode);
    }

    function updateCastingProgress(pct, remainSec, label, spellId) {
      var opts = { phase: 'casting', label: label, spellId: spellId, pct: pct, remainSec: remainSec };
      var pBox = $('#preview-chat-fx');
      if (pBox && pBox.firstChild) {
        var b1 = pBox.querySelector('.hlfx-bar i'), t1 = pBox.querySelector('.hlfx-badge.gen');
        if (b1) b1.style.width = clamp(Math.round(pct), 3, 100) + '%';
        if (t1) t1.textContent = remainSec.toFixed(1) + 's · ' + Math.round(pct) + '%';
      } else {
        renderPreview(opts);
      }
      if (pendingNode && pendingNode.parentNode) {
        var b2 = pendingNode.querySelector('.hlfx-bar i'), t2 = pendingNode.querySelector('.hlfx-badge.gen');
        if (b2) b2.style.width = clamp(Math.round(pct), 3, 100) + '%';
        if (t2) t2.textContent = remainSec.toFixed(1) + 's · ' + Math.round(pct) + '%';
      }
    }

    function mountOnLatestFloor(opts) {
      renderPreview(opts);
      if (!S.chatFx) return;
      var hd = hostDoc(); if (!hd || !hd.querySelector) return;
      var floor = latestAiFloor();
      if (!floor) { showPending(opts); return; }
      ensureStyle();
      if (pendingNode && pendingNode.parentNode) { pendingNode.remove(); pendingNode = null; }
      var exist = floor.textEl.querySelector('.hlfx-wrap');
      var wrap = exist || hd.createElement('div');
      wrap.className = 'hlfx-wrap';
      wrap.setAttribute('data-hlfx-role', 'live');
      wrap.innerHTML = buildCardHtml(Object.assign({ showActions: true }, opts));
      if (!exist) floor.textEl.insertBefore(wrap, floor.textEl.firstChild);
      bindActions(wrap);
      archiveOldInChat(wrap);
    }

    function clearPending() {
      if (pendingNode && pendingNode.parentNode) pendingNode.remove();
      pendingNode = null;
      var box = $('#preview-chat-fx'); if (box) box.innerHTML = '';
    }

    function clearAll() {
      if (pendingNode && pendingNode.parentNode) pendingNode.remove();
      pendingNode = null;
      var hd = hostDoc();
      if (hd && hd.querySelectorAll) {
        var all = hd.querySelectorAll('.hlfx-wrap');
        for (var i = 0; i < all.length; i++) all[i].remove();
      }
      var box = $('#preview-chat-fx'); if (box) box.innerHTML = '';
    }

    return {
      buildCardHtml: buildCardHtml,
      showPending: showPending,
      updateCastingProgress: updateCastingProgress,
      mountOnLatestFloor: mountOnLatestFloor,
      clearPending: clearPending,
      clearAll: clearAll
    };
  })();

  /* ---------- 心声解析与正文标签剥离 ---------- */
  function parseHeartTag(text) {
    if (!text || typeof text !== 'string') return '';
    var m = text.match(/<HYPNO>([\s\S]*?)<\/HYPNO>/i);
    if (!m) return '';
    var hm = m[1].match(/心声\s*[=:：]\s*([^|\n<]+)/);
    return hm ? hm[1].trim() : m[1].trim();
  }
  function stripHypnoTag(text) {
    if (!text) return '';
    return String(text).replace(/<HYPNO>[\s\S]*?<\/HYPNO>/gi, '').replace(/\n{3,}/g, '\n\n').trim();
  }

  /* ---------- 变量同步 & 单次实时注入 ---------- */
  function syncVars(isArming, customOutcome, skipInject) {
    var out = customOutcome || (isArming ? S.armedOutcome : S.lastOutcome);
    var snap = stateText(false, out);
    var varSnap = stateText(true, out);
    var pre = $('#pre-snapshot'), sl = $('#snap-len');
    if (pre) pre.textContent = snap;
    if (sl) sl.textContent = snap.length + ' 字';

    if (!BRIDGE.isTavern) return Promise.resolve(true);

    var payload = {
      hypno_state: varSnap,
      hypno_spell: out ? out.spellId : S.spell,
      hypno_layer: out ? (out.mindLayer || S.mindLayer) : S.mindLayer,
      hypno_ignore_mode: S.ignoreMode,
      hypno_ok: out ? (out.ok ? 1 : 0) : -1,
      hypno_fail: out && !out.ok ? out.failId : '',
      hypno_rate: effectiveRateFor(out ? out.spellId : S.spell),
      hypno_active_count: totalActiveCount(),
      hypno_frozen: anyFrozen() ? 1 : 0,
      hypno_target: S.target,
      hypno_multi_count: S.multiTargets.length + 1,
      hypno_selected_target: getSelectedTargetInfo().name,
      hypno_nsfw: S.nsfw ? 1 : 0,
      hypno_heavy: hasActiveHeavy() ? 1 : 0,
      hypno_heavy_opts: enabledHeavyModules().map(function (m) { return m.id; }).join(','),
      hypno_round: S.round
    };
    var p = BRIDGE.call('insertOrAssignVariables', payload, { type: 'chat' });
    if (S.inject && !skipInject) {
      p = p.then(function () {
        return BRIDGE.call('injectPrompts', [{
          id: INJECT_ID,
          content: snap,
          position: 'in_chat',
          depth: 0,
          role: 'system',
          should_scan: false
        }], { once: true });
      });
    }
    return p;
  }

  /* ---------- 结算一次成败结果到状态（单人复用 S，多人按目标分槽独立落库） ---------- */
  function syncIslandMirror() {
    var tot = totalActiveCount();
    var frz = anyFrozen();
    S.on = !!(S.casting || frz || tot > 0);
    S.trance = frz ? 100 : (tot ? clamp(tot * 35 + 15, 35, 100) : (S.casting ? Math.round(S.castProgress * 100) : 0));
  }
  function resetHijackState() {
    S.hijackStep = 0;
    S.hijacked = false;
    S.resistStrikes = 0;
  }

  function applyEffectToSlot(slot, out, whoTag) {
    if (!slot) return;
    if (!Array.isArray(slot.activeEffects)) slot.activeEffects = [];
    var pref = whoTag ? ('【' + whoTag + '】') : '';
    if (out.spellId === 'wake') {
      slot.activeEffects = [];
      slot.frozen = false;
      if (slot === S) resetHijackState();
    } else if (out.spellId === 'freeze') {
      if (out.unfreezing) {
        slot.frozen = false;
        slot.activeEffects = slot.activeEffects.filter(function (e) { return e.id !== 'freeze'; });
      } else {
        slot.frozen = true;
        slot.activeEffects = slot.activeEffects.filter(function (e) { return e.id !== 'freeze'; });
        slot.activeEffects.push({ id: 'freeze', label: '❄ 时间停止', desc: out.effectDetail, time: out.time });
      }
    } else if (out.spellId === 'amnesia') {
      S.imprints.push({ t: out.time, text: pref + '☾ 记忆消除：已抹除先前异常/不利记忆' });
    } else if (out.spellId === 'ignore' && out.ignoreMode === 'expose') {
      slot.activeEffects = slot.activeEffects.filter(function (e) { return e.id !== 'expose'; });
      slot.activeEffects.push({ id: 'expose', label: out.label, desc: out.effectDetail, time: out.time });
      S.imprints.push({ t: out.time, text: '✓ ' + pref + out.label });
    } else {
      slot.activeEffects = slot.activeEffects.filter(function (e) { return e.id !== out.spellId; });
      var layerTag = (out.mindLayer && out.mindLayer !== 'auto') ? (' · ' + out.mindLayerName) : '';
      slot.activeEffects.push({ id: out.spellId, label: out.label + layerTag, desc: out.effectDetail, time: out.time });
      S.imprints.push({ t: out.time, text: '✓ ' + pref + out.label + layerTag });
    }
    if (S.imprints.length > 30) S.imprints.shift();
  }

  function applyOutcomeToState(out) {
    S.round += 1;
    var multi = isMultiMode();
    if (out.isGroup && Array.isArray(out.groupResults) && out.groupResults.length) {
      var gs = ensureGroupState();
      gs.lastOutcome = out;
      out.groupResults.forEach(function (gr) {
        var sl = getSlotByTargetId(gr.targetId);
        var perOut = {
          ok: gr.ok, partial: false, isGroup: false,
          targetId: gr.targetId, targetName: gr.targetName,
          roll: gr.roll, rate: gr.rate,
          spellId: out.spellId, spellName: out.spellName,
          unfreezing: !!gr.unfreezing, ignoreMode: out.ignoreMode, exposeTarget: out.exposeTarget,
          mindLayer: out.mindLayer, mindLayerName: out.mindLayerName,
          mindLayerPrompt: gr.ok ? out.mindLayerPrompt : '',
          label: out.label, said: out.said,
          effectDetail: gr.effectDetail || out.effectDetail,
          failId: gr.failId, failName: gr.failName, failShort: gr.failShort, failPrompt: gr.failPrompt,
          time: out.time
        };
        sl.lastOutcome = perOut;
        if (gr.ok) applyEffectToSlot(sl, perOut, gr.targetName);
      });
      if (out.spellId === 'wake' && out.groupOkCount === out.groupTotal) {
        gs.activeEffects = [];
        gs.frozen = false;
      }
    } else if (out.isGroup) {
      var gs2 = ensureGroupState();
      gs2.lastOutcome = out;
      if (out.ok) {
        if (out.spellId === 'wake') {
          clearAllTargetSlots();
          gs2.lastOutcome = out;
          resetHijackState();
        } else if (out.spellId === 'freeze' && out.unfreezing) {
          applyEffectToSlot(gs2, out, '在场全员');
          getTargetList().forEach(function (m) {
            if (m.slot.frozen) {
              m.slot.frozen = false;
              m.slot.activeEffects = m.slot.activeEffects.filter(function (e) { return e.id !== 'freeze'; });
            }
          });
        } else {
          applyEffectToSlot(gs2, out, '在场全员');
        }
      }
    } else {
      var slot = getSlotByTargetId(out.targetId || 'primary');
      slot.lastOutcome = out;
      if (out.ok) {
        applyEffectToSlot(slot, out, multi ? out.targetName : '');
      }
    }
    syncIslandMirror();
    saveAll();
  }

  /* ---------- 本地离线全功能模拟正文（覆盖 8 术式 × 4 失败分支，兼容 LINK·OS 语音捕获签名） ---------- */
  function pushFeed(kind, text, heart, author) {
    var badgeTxt = arguments.length > 4 ? arguments[4] : '';
    S.feed.push({ kind: kind, title: author || (kind === 'user' ? '施术记录' : roleName()), body: text || '', deltaTxt: badgeTxt || '', heart: heart || '', time: nowStr() });
    if (S.feed.length > 40) S.feed.shift();
    renderFeed();
  }

  function demoReact(out) {
    var nm = (out && out.targetName) ? out.targetName : roleName();
    var prose = '', heart = '';
    if (out && out.isGroup && Array.isArray(out.groupResults) && out.groupResults.length) {
      var gOk = out.groupResults.filter(function (x) { return x.ok; });
      var gFail = out.groupResults.filter(function (x) { return !x.ok; });
      var okStr = gOk.map(function (x) { return x.targetName; }).join('、');
      var failStr = gFail.map(function (x) { return x.targetName; }).join('、');
      if (out.partial) {
        var firstF = gFail[0];
        prose = '粉白同心环波纹横扫全场——' + okStr + ' 几乎同时眼神一晃，瞬间落入「' + out.label + '」状态乖顺静止；唯独 ' + failStr + ' 判定未中招，看着身边同伴骤然反常的模样猛地僵住：' + firstF.failShort + '！';
        heart = '（' + firstF.targetName + '）怎么回事？！' + okStr + ' 怎么一瞬间全不对劲了……刚才那道粉光到底是什么？！';
        pushFeed('fail', prose, heart, '群体施术 · 漏网修罗场（模拟正文）', '⚡ 命中 ' + gOk.length + '/' + out.groupResults.length + ' · 漏网：' + failStr);
      } else if (out.ok) {
        prose = '粉白同心环波纹覆盖整个房间——' + okStr + '（全员 ' + gOk.length + ' 人）呼吸几乎同步一顿，眼眸齐齐染上柔和顺从微光，「' + out.label + '」已瞬间对全员生效！';
        heart = '（全场共鸣）头脑暖洋洋的……大家都觉得这样完全理所当然……';
        pushFeed('ai', prose, heart, '在场全员（群体命中 · 模拟正文）', '✓ 全员 ' + gOk.length + '/' + out.groupResults.length + ' 命中');
      } else {
        prose = '粉白波纹刚扩散开来就被全员警觉察觉——' + failStr + ' 齐齐皱眉移开视线，空气瞬间紧绷起来！';
        heart = '（' + gFail[0].targetName + '）刚刚那部手机屏幕在闪什么？大家快小心点！';
        pushFeed('fail', prose, heart, '在场全员（群体失手 · 模拟正文）', '✕ 全员 0/' + out.groupResults.length + ' 命中');
      }
      S.generating = false;
      CHAT_FX.mountOnLatestFloor({ phase: out.ok ? 'success' : 'fail', outcome: out, generating: false, burst: true });
      saveAll();
      renderAll();
      return;
    }
    if (out.ok) {
      var saidPart = out.said ? ('听到你下达的「' + out.said + '」，') : '';
      if (out.spellId === 'wake') {
        var po = POST_RULES.filter(function (x) { return x.id === S.postRule; })[0] || POST_RULES[0];
        prose = nm + '猛然眨了眨眼，原本失焦的瞳孔重新聚拢。按「' + po.name + '」设定：' + po.desc + '。';
        heart = '奇怪……刚才那几分钟怎么总觉得心跳快得不正常？';
      } else if (out.spellId === 'freeze') {
        prose = out.unfreezing
          ? ('时间恢复流动的刹那，' + nm + '猛地倒抽一口冷气，冻结期间积压的全部感官与冲击瞬间冲上脑门，整个人晃了晃。')
          : (nm + '的话音与动作瞬间定格在原地，连眨眼都彻底停止，像精致人偶般任凭你靠近摆布。');
        heart = out.unfreezing ? '怎么突然……浑身烫得站不住了？！' : '身体……完全动不了，时间停住了吗……';
      } else if (out.spellId === 'ignore') {
        if (out.ignoreMode === 'expose') {
          var who = out.exposeTarget || '身旁的目击者';
          prose = '认知遮蔽的屏障单点裂开——' + who + '猛地停住脚步，瞳孔骤缩地看清了眼前这一幕；而被催眠中的' + nm + '却仍毫无察觉，呼吸轻颤着维持着先前的姿态。';
          heart = '怎么外面忽然安静下来了……刚才有人推门进来了吗？';
        } else {
          prose = saidPart + nm + '的瞳孔轻轻一颤，随后仿佛彻底把你的异常举动当成透明空气一般移开视线，照常维持日常姿态，只有微微发红的耳尖和轻颤的呼吸露出一丝破绽。';
          heart = '嗯？刚才好像吹过一阵风……别分心，继续做手头的事就好……';
        }
      } else if (out.spellId === 'amnesia') {
        prose = nm + '原本紧绷的眉峰在 5 秒粉白波纹收束的瞬间舒展开来，刚才的警觉与怒意一扫而空，茫然眨了眨眼问你：“咦，我刚才正说到哪了？”';
        heart = '奇怪，我刚刚好像想发火来着……为什么完全想不起来了？';
      } else if (out.spellId === 'trigger') {
        var trs = activeTriggers();
        prose = saidPart + nm + '眼神失焦了一瞬随即恢复自然，潜意识深处已悄然刻下「' + (trs.length ? trs[0].key : '弹响指') + '」的条件反射开关。';
        heart = '一切都很正常……只是总觉得只要听见那个声音，身体就会自己动起来。';
      } else if (out.spellId === 'rewrite') {
        var rws = activeRewrites();
        prose = saidPart + '随着「' + (rws.length ? rws[0].title : '新常识') + '」彻底覆盖认知，' + nm + '眸中闪过一抹粉白微光，脸红却理所当然地接受了这个设定。';
        heart = '本来就是理所当然的事嘛……为什么我刚才还会觉得害羞呢？';
      } else if (out.spellId === 'sensitize') {
        prose = S.nsfw
          ? (saidPart + '粉白环纹刚一落定，' + nm + '便忍不住轻喘出声，脖颈与全身敏感带骤然泛起滚烫酥麻，连衣料摩擦都令其双腿发软。')
          : (saidPart + nm + '望向你的目光骤然变得柔和而充满依赖，耳根泛红地主动向你靠拢一步。');
        heart = S.nsfw ? '糟了……怎么只是听见你的声音，全身都又烫又软……' : '好想待在你身边，不管你说什么我都想答应……';
      } else {
        prose = saidPart + '五秒同心环波纹收束的瞬间，' + nm + '瞳孔一散又迅速染上温顺微光，乖巧低下头轻声应道：“好的……我都听你的。”';
        heart = '不想再动脑子了……照着你的命令行事才是最舒服的。';
      }
      if (out.mindLayer === 'body') {
        prose += '（清醒身控反差：' + nm + '眼神其实完全清醒、满脸羞恼错愕，嘴里急促否认着，身体却完全违背意愿地一寸寸照做了。）';
        heart = '不行……脑子明明清醒得很，为什么手脚完全不听自己使唤？！';
      } else if (out.mindLayer === 'cognition') {
        prose += '（认知覆写状态：' + nm + '刚想追问哪里不对，思路却瞬间像卡住般一白，转眼便觉得这一切本就天经地义。）';
        heart = '嗯？我刚才想反驳什么来着……算了，本来就是这样没错吧。';
      } else if (out.mindLayer === 'blind') {
        prose += '（感知盲区状态：' + nm + '自以为仍是独自一人，对你近在咫尺的动作毫无察觉，只纳闷脸颊怎么忽然发烫。）';
        heart = '屋里是不是空调开太高了……怎么莫名其妙心跳这么快？';
      }
      pushFeed('ai', prose, heart, nm + '（催眠成功 · 模拟正文）', '✓ 骰点 ' + out.roll + ' ≤ ' + out.rate + '%');
    } else {
      if (out.failId === 'weird') {
        prose = nm + '突然微微晃神，扶着额角皱起眉头，有些疑惑地低声嘀咕：“奇怪……我刚刚怎么忽然一阵发晕，心跳还这么乱？大概是没休息好吧……”说着不自觉后退半步，眼神多了几分戒备。';
        heart = '刚才那一瞬头皮发麻是怎么回事……总觉得哪里怪怪的。';
      } else if (out.failId === 'unknown') {
        prose = nm + '猛地一个激灵甩开脑海里突兀涌现的古怪念头，脸色骤变、警惕地环顾四周：“不对劲！刚才有人在试图催眠我——是谁？！”说着却完全没怀疑到身旁的你，甚至下意识拉住你提醒小心。';
        heart = '绝对有人在暗中动了手脚！可是周围根本看不出是谁干的……';
      } else if (out.failId === 'caught') {
        prose = nm + '瞳孔骤然一缩，视线死死锁定在你手心亮着粉白同心环的手机屏幕上，一把按住你的手腕冷笑质问：“好啊……你拿着那玩意儿在我眼前晃了整整五秒，该不会是想对我搞催眠吧？！”';
        heart = '居然当着我的面玩催眠手机……胆子真肥，看我怎么收拾你！';
      } else {
        prose = '粉白波纹在最后半秒骤然畸变弹回！' + nm + '眼底闪过一丝狡黠坏笑，表面却故意装出眼神迷离的模样凑到你耳边，等你毫无防备时反手扣住你的手腕轻声笑了起来：“演得像吗？现在轮到我了哦。”';
        heart = '差点真被晃晕了，既然你自己送上门来，不将计就计反杀怎么行？';
      }
      pushFeed('fail', prose, heart, nm + '（催眠失败 · ' + out.failName + '）', '✕ 骰点 ' + out.roll + ' > ' + out.rate + '%');
    }
    S.generating = false;
    CHAT_FX.mountOnLatestFloor({
      phase: out.ok ? 'success' : 'fail',
      outcome: out,
      generating: false,
      burst: true
    });
    saveAll();
    renderAll();
  }

  /* ---------- 5 秒施术读条总控引擎 ---------- */
  var castTimer = 0, castStartMs = 0, castJob = null, lastChargeSec = -1;
  var pendingModalAction = null;
  var modalMode = 'mount';

  function openMountModal(onContinue, mode) {
    pendingModalAction = onContinue || null;
    modalMode = mode || 'mount';
    var isAdd = modalMode === 'add_target';
    var isRen = modalMode === 'rename';
    $('#modal-title').textContent = isAdd
      ? '添加同场受术目标（最多 5 人）'
      : (isRen ? '选择 / 修改主受术目标名字' : '首次发动催眠 · 装配催眠世界书');
    $('#modal-desc').textContent = isAdd
      ? '为同场其他角色单独开辟催眠状态槽，互不覆盖；切到「🌐 全员」还可一键逐人判定触发漏网之鱼修罗场。'
      : (isRen
        ? '修改默认主受术者名称；若要同时催眠多位角色，请点顶栏「+ 加人」。'
        : '检测到当前角色卡尚未挂载「' + WB_NAME + '」。装配后 AI 会严格遵守每次催眠的成功效果与失败分支；也可先仅本地试玩。');
    $('#modal-ok').textContent = isAdd ? '添加并切换' : (isRen ? '确认名字' : '装配并发动');
    $('#modal-trial').hidden = isAdd || isRen;
    $('#modal-name-inp').placeholder = isAdd ? '输入同场人物名字（如：室友小陈、班长苏苏）' : '留空默认用当前角色卡名';
    $('#modal-name-inp').value = isAdd ? '' : (S.holder || '');
    $('#modal-chars').innerHTML = '';
    scanCandidates().then(function (list) {
      var box = $('#modal-chars'); if (!box) return;
      var existNames = {};
      getTargetList().forEach(function (m) { existNames[m.name] = true; });
      var cands = isAdd ? list.filter(function (n) { return !existNames[n]; }) : list;
      if (isAdd && !BRIDGE.isTavern && cands.length < 3) {
        ['林晚', '室友小陈', '学妹苏苏', '班长沈宁'].forEach(function (sample) {
          if (!existNames[sample] && cands.indexOf(sample) === -1) cands.push(sample);
        });
      }
      box.innerHTML = cands.map(function (n) {
        return '<button type="button" class="chip' + (!isAdd && S.holder === n ? ' on' : '') + '" data-cand="' + escHtml(n) + '">' + escHtml(n) + '</button>';
      }).join('');
      $$('#modal-chars .chip').forEach(function (btn) {
        btn.addEventListener('click', function () {
          $('#modal-name-inp').value = btn.getAttribute('data-cand') || '';
        });
      });
    });
    $('#modal-mask').hidden = false;
    setTimeout(function () { try { $('#modal-name-inp').focus(); } catch (e) {} }, 40);
  }

  function cancelCasting(silent) {
    clearInterval(castTimer);
    castTimer = 0;
    castJob = null;
    if (S.casting) {
      S.casting = false;
      S.castProgress = 0;
      S.castRemainSec = 5.0;
      syncIslandMirror();
      CHAT_FX.clearPending();
      renderAll();
      if (!silent) toast('已中止本次施术');
    }
  }

  function startCastRitual(mode, customSaid, overrideSpell, skipModalCheck) {
    if (S.casting) { toast('正在施术中，可点击读条旁「快进」立即出结果'); return; }
    if (mode === 'now' && BRIDGE.isTavern && !S.mounted && !S.trial && !skipModalCheck) {
      openMountModal(function () { startCastRitual(mode, customSaid, overrideSpell, true); });
      return;
    }
    var spellId = overrideSpell || S.spell;
    var said = customSaid !== undefined ? customSaid : ($('#quick-say') ? $('#quick-say').value.trim() : '');
    if ($('#quick-say') && customSaid === undefined) $('#quick-say').value = '';
    var label = spellItemTitle(spellId, said);

    S.casting = true;
    S.castProgress = 0;
    S.castRemainSec = CAST_DURATION_MS / 1000;
    S.armed = false;
    S.armedOutcome = null;
    syncIslandMirror();
    castStartMs = Date.now();
    lastChargeSec = 0;
    castJob = { mode: mode, spellId: spellId, said: said, label: label };

    AUD.playChargeTick(0);
    HAP.tap([16, 20, 16]);
    CHAT_FX.showPending({ phase: 'casting', label: label, spellId: spellId, pct: 0, remainSec: 5.0, burst: true });
    renderAll();

    clearInterval(castTimer);
    castTimer = setInterval(function () {
      var elapsed = Date.now() - castStartMs;
      var ratio = clamp(elapsed / CAST_DURATION_MS, 0, 1);
      var rem = Math.max(0, (CAST_DURATION_MS - elapsed) / 1000);
      S.castProgress = ratio;
      S.castRemainSec = rem;

      var secStep = Math.floor(elapsed / 1000);
      if (secStep > lastChargeSec && secStep < 5) {
        lastChargeSec = secStep;
        AUD.playChargeTick(secStep);
        HAP.tap(10);
      }
      updateCastProgressUI(ratio, rem, label, spellId);
      if (elapsed >= CAST_DURATION_MS) finishCastNow();
    }, 60);
  }

  function updateCastProgressUI(ratio, rem, label, spellId) {
    var pct = Math.round(ratio * 100);
    var arc = $('#ring-cast');
    if (arc) arc.setAttribute('stroke-dasharray', (414.7 * ratio).toFixed(1) + ' 414.7');
    var fill = $('#hero-prog-fill');
    if (fill) fill.style.width = pct + '%';
    var vp = $('#val-pct');
    if (vp) vp.textContent = rem.toFixed(1) + 's';
    var cap = $('#comic-caption');
    if (cap) cap.textContent = ratio < 0.72 ? '施术启动中~' : '即将定型…';
    var sub = $('#val-status-sub');
    if (sub) sub.textContent = '正在注入「' + label + '」 · ' + pct + '%';
    CHAT_FX.updateCastingProgress(pct, rem, label, spellId);
  }

  function finishCastNow(fixedRoll) {
    if (!S.casting || !castJob) return;
    clearInterval(castTimer);
    castTimer = 0;
    var job = castJob;
    castJob = null;
    S.casting = false;
    S.castProgress = 1;
    S.castRemainSec = 0;
    S.castBurst = 1.0;

    var out = rollCastResult(job.spellId, job.said, fixedRoll);
    applyOutcomeToState(out);

    if (out.partial) {
      AUD.playGlitch();
      HAP.tap([25, 25, 45]);
      toast('⚡ 群体部分命中：' + out.partialSummary);
      log('群体施术部分命中：' + out.label + ' → ' + out.partialSummary);
    } else if (out.ok) {
      AUD.playSuccess();
      HAP.tap([22, 35, 36]);
      toast('✓ ' + (isMultiMode() ? ('【' + out.targetName + '】') : '') + '催眠成功：「' + out.label + '」（骰点 ' + out.roll + '/' + out.rate + '）');
      log('施术成功（' + out.targetName + '）：' + out.label + '（骰点 ' + out.roll + ' ≤ ' + out.rate + '%）');
    } else {
      AUD.playFail();
      HAP.tap([40, 30, 40, 30, 55]);
      toast('✕ ' + (isMultiMode() ? ('【' + out.targetName + '】') : '') + '催眠失败：' + out.failName + '（骰点 ' + out.roll + '/' + out.rate + '）');
      log('施术失败（' + out.targetName + '）：' + out.label + ' → ' + out.failName + '（骰点 ' + out.roll + ' > ' + out.rate + '%）');
    }

    var tgtTag = isMultiMode() ? ('【' + out.targetName + '】') : '';
    var summaryTitle = out.partial
      ? ('⚡ 群体部分命中：' + out.label)
      : ((out.ok ? '✓ ' : '✕ ') + tgtTag + (out.ok ? '催眠成功：' : '催眠失败：') + out.label);
    var summaryBody = out.partial
      ? (out.partialSummary + (out.said ? ('｜附带命令：「' + out.said + '」') : ''))
      : (out.ok
        ? ('已一击施术完毕。' + (out.said ? ('附带命令：「' + out.said + '」') : out.effectDetail))
        : ('失败后果：【' + out.failName + '】' + out.failShort));
    pushFeed(out.partial ? 'fail' : (out.ok ? 'user' : 'fail'), summaryBody, '', summaryTitle, out.isGroup && out.groupResults ? ('逐人判定 ' + out.groupOkCount + '/' + out.groupTotal) : ('成功率 ' + out.rate + '% · 骰点 ' + out.roll));

    if (job.mode === 'arm') {
      S.armed = true;
      S.armedOutcome = out;
      S.introPending = false;
      var draftText = buildCastInputDraft(out);
      syncVars(true, out, false).then(function () {
        CHAT_FX.showPending({ phase: out.ok ? 'success' : 'fail', outcome: out, armed: true, burst: true });
        var filled = fillTavernInput(draftText);
        saveAll();
        renderAll();
        toast(filled ? '已填入酒馆输入框（未自动发送，可编辑后再发）' : '已生成可编辑草稿并填入下方指令框');
      });
      return;
    }
    S.introPending = false;

    // 立即传入正文并生成回复
    S.generating = true;
    CHAT_FX.showPending({ phase: out.ok ? 'success' : 'fail', outcome: out, generating: true, burst: true });
    renderAll();

    var useDirectGen = BRIDGE.isTavern && S.sendMode !== 'trigger' && !!pickApi('generate');
    syncVars(false, out, useDirectGen).then(function () {
      if (!BRIDGE.isTavern) {
        setTimeout(function () { demoReact(out); }, 420);
        return;
      }
      var snap = stateText(false, out);
      if (!useDirectGen) {
        var pre = out.said
          ? BRIDGE.call('createChatMessages', [{ role: 'user', message: out.said }], { refresh: 'affected' })
          : Promise.resolve();
        return pre.then(function () { return BRIDGE.call('triggerSlash', '/trigger'); });
      }
      var pre2 = out.said
        ? BRIDGE.call('createChatMessages', [{ role: 'user', message: out.said }], { refresh: 'affected' })
        : Promise.resolve();
      return pre2.then(function () {
        return BRIDGE.call('generate', {
          user_input: out.said || ('（催眠操控台已判定本轮「' + out.label + '」为' + (out.ok ? '成功生效' : ('失败：' + out.failName)) + '，请紧接当前场景演绎）'),
          should_stream: false,
          should_silence: false,
          injects: S.inject ? [{ role: 'system', content: snap, position: 'in_chat', depth: 0, should_scan: false }] : []
        });
      }).then(function (rawText) {
        S.generating = false;
        if (typeof rawText !== 'string' || !rawText.trim()) {
          toast('未收到正文回复，请检查酒馆 API 或切到 /trigger 模式');
          CHAT_FX.showPending({ phase: out.ok ? 'success' : 'fail', outcome: out, generating: false });
          renderAll();
          return;
        }
        var heart = S.extractHeart ? parseHeartTag(rawText) : '';
        var cleanBody = stripHypnoTag(rawText);
        pushFeed(out.ok ? 'ai' : 'fail', cleanBody.slice(0, 180) + (cleanBody.length > 180 ? '…' : ''), heart, roleName() + '（正文回复）', out.ok ? '✓ 已生效' : ('✕ ' + out.failName));
        return BRIDGE.call('createChatMessages', [{ role: 'assistant', message: cleanBody }], { refresh: 'affected' }).then(function () {
          saveAll();
          renderAll();
          setTimeout(function () {
            CHAT_FX.mountOnLatestFloor({ phase: out.ok ? 'success' : 'fail', outcome: out, generating: false, burst: true });
          }, 120);
          return syncVars(false, out, true);
        });
      });
    });
  }

  function unarmNext() {
    if (!S.armed && !S.introPending) return;
    S.armed = false;
    S.armedOutcome = null;
    S.introPending = false;
    S.introNote = '';
    if (BRIDGE.isTavern) BRIDGE.call('uninjectPrompts', [INJECT_ID]);
    CHAT_FX.clearPending();
    syncVars(false);
    saveAll();
    renderAll();
    toast('已撤回挂载与引入状态');
  }

  /* ---------- 酒馆消息完成监听（严格门控：未在本局启动/施术绝不误贴横幅；仅启动后显示对应状态） ---------- */
  var lastProcessedMsgKey = '';
  function resolveReplyBannerMode(flags) {
    if (!flags) return '';
    if (flags.hadIntro) return '';
    if (flags.hadArmed || flags.wasGenerating) return flags.outcome ? 'live' : '';
    if (flags.round > 0 && flags.activeCount > 0 && flags.outcome && (flags.mounted || flags.trial)) {
      return 'ongoing';
    }
    return '';
  }

  function handleTavernReplyReceived() {
    if (!BRIDGE.isTavern) return;
    var hadArmed = !!S.armed;
    var hadIntro = !!S.introPending;
    var wasGenerating = !!S.generating;
    var activeCnt = totalActiveCount();
    var curSlot = getCurrentSlot();
    var out = hadArmed && S.armedOutcome ? S.armedOutcome : (curSlot.lastOutcome || S.lastOutcome);

    S.armed = false;
    S.armedOutcome = null;
    S.introPending = false;
    S.introNote = '';
    S.generating = false;

    /* 未在本对话启用/施术且无引入挂起时，彻底静默不干预正文、不写变量、不贴横幅 */
    if (!hadArmed && !wasGenerating && !hadIntro && (S.round <= 0 || activeCnt <= 0)) {
      return;
    }

    var bannerMode = resolveReplyBannerMode({
      hadArmed: hadArmed,
      hadIntro: hadIntro,
      wasGenerating: wasGenerating,
      round: S.round,
      activeCount: activeCnt,
      outcome: out,
      mounted: S.mounted,
      trial: S.trial
    });

    BRIDGE.call('getLastMessageId').then(function (lid) {
      if (typeof lid !== 'number' || lid < 0) return null;
      return BRIDGE.call('getChatMessages', String(lid)).then(function (msgs) { return { lid: lid, msgs: msgs }; });
    }).then(function (pack) {
      var msgs = pack && pack.msgs;
      var last = Array.isArray(msgs) && msgs.length ? msgs[msgs.length - 1] : null;
      if (last && !last.is_user && typeof last.message === 'string') {
        var mKey = pack.lid + ':' + last.message.length;
        if (mKey !== lastProcessedMsgKey) {
          lastProcessedMsgKey = mKey;
          var heart = S.extractHeart ? parseHeartTag(last.message) : '';
          var cleanTxt = stripHypnoTag(last.message);
          if (heart) pushFeed('ai', '正文已落库，提取到角色心声。', heart, (last.name || roleName()) + '（隐秘心声）', '');
          if (cleanTxt && cleanTxt !== last.message && pickApi('setChatMessages')) {
            BRIDGE.call('setChatMessages', [{ message_id: pack.lid, message: cleanTxt }], { refresh: 'affected' });
          }
        }
      }
      saveAll();
      renderAll();
      if (bannerMode === 'live' && out) {
        setTimeout(function () {
          CHAT_FX.mountOnLatestFloor({ phase: out.ok ? 'success' : 'fail', outcome: out, generating: false, burst: true });
        }, 120);
      } else if (bannerMode === 'ongoing' && out) {
        setTimeout(function () {
          CHAT_FX.mountOnLatestFloor({ phase: 'success', outcome: out, generating: false, done: true, ongoing: true, burst: false });
        }, 120);
      } else {
        CHAT_FX.clearPending();
      }
      return syncVars(false, hadIntro ? null : out, true);
    });
  }

  /* ---------- UI 渲染 ---------- */
  function renderHero() {
    var shell = $('#shell');
    if (shell) {
      shell.classList.toggle('tgt-user', S.target === 'user');
      shell.classList.toggle('pure-mode', S.pure);
    }
    var curTgt = getSelectedTargetInfo();
    var curSlot = curTgt.slot;
    var multi = isMultiMode();
    var sp = spellDisplay(getSpell(S.spell));
    var rate = effectiveRateFor(S.spell);
    var out = curSlot.lastOutcome;
    var hc = $('#hero-stage');
    if (hc) {
      hc.classList.toggle('is-casting', S.casting);
      hc.classList.toggle('is-partial', !S.casting && !!(out && out.partial));
      hc.classList.toggle('is-success', !S.casting && !!(out && out.ok && !out.partial && out.spellId !== 'wake'));
      hc.classList.toggle('is-fail', !S.casting && !!(out && !out.ok));
    }

    var totEff = totalActiveCount();
    var pill = $('#run-pill'), ptxt = $('#run-pill-txt');
    if (pill && ptxt) {
      pill.classList.toggle('casting', S.casting);
      pill.classList.toggle('live', !S.casting && totEff > 0 && !(out && !out.ok));
      pill.classList.toggle('fail', !S.casting && !!(out && (!out.ok || out.partial)));
      ptxt.textContent = S.casting
        ? ('施术中 ' + S.castRemainSec.toFixed(1) + 's')
        : (S.armed ? '已挂载' : (out && out.partial ? (out.groupOkCount + '/' + out.groupTotal + ' 命中') : (out && !out.ok ? '上次失败' : (totEff ? (totEff + ' 项生效') : '待施术'))));
    }
    var btnPure = $('#btn-pure');
    if (btnPure) btnPure.classList.toggle('on', S.pure);

    var stg = $('#hero-spell-tag'), rtg = $('#hero-rate-tag');
    if (stg) {
      var whoBadge = (multi && S.target === 'char') ? (curTgt.isGroup ? '🌐 全员 · ' : (curTgt.name + ' · ')) : '';
      stg.innerHTML = curSlot.frozen && !S.casting
        ? ('❄ <b>' + escHtml(whoBadge) + '时间停止中</b>')
        : (whoBadge ? ('<b>' + escHtml(whoBadge) + escHtml(sp.short) + '</b>') : ('术式：<b>' + escHtml(sp.short) + '</b>'));
      stg.className = 'hero-pill' + (curSlot.frozen && !S.casting ? ' frozen' : '');
    }
    if (rtg) {
      rtg.innerHTML = '成功率 <b>' + rate + '%</b> ⚙';
      rtg.className = 'hero-pill' + (rate >= 75 ? ' ok' : (rate <= 30 ? ' fail' : ''));
    }

    $('#hero-prog').hidden = !S.casting;
    var arc = $('#ring-cast');
    if (!S.casting) {
      if (arc) {
        var arcRatio = out ? 1 : (rate / 100);
        arc.setAttribute('stroke-dasharray', (414.7 * arcRatio).toFixed(1) + ' 414.7');
      }
      if (out) {
        if (out.partial) {
          $('#val-pct').textContent = out.groupOkCount + '/' + out.groupTotal;
          $('#comic-caption').textContent = '部分命中⚡';
          $('#val-status-sub').textContent = out.partialSummary;
        } else {
          $('#val-pct').textContent = out.ok ? '成功✓' : '失败✕';
          $('#comic-caption').textContent = out.ok
            ? (out.spellId === 'wake' ? '已解除清醒~' : (curSlot.frozen ? '时间停止❄' : '催眠成功♥'))
            : '催眠失败！';
          $('#val-status-sub').textContent = out.ok
            ? ((out.partialSummary ? out.partialSummary : ('已生效：' + out.label + '（骰点 ' + out.roll + '/' + out.rate + '）')))
            : (out.failName + ' · ' + out.failShort);
        }
      } else {
        $('#val-pct').textContent = rate + '%';
        $('#comic-caption').textContent = curTgt.isGroup ? '群体蓄能~' : '准备施术~';
        $('#val-status-sub').textContent = curTgt.isGroup
          ? ('当前对【在场全员】施术 · 5 秒直出成败')
          : (multi ? ('当前聚焦【' + curTgt.name + '】 · 5 秒直出成败') : '选好术式与意识层次，5 秒直出成败');
      }
    }
    renderMedallion();

    var strip = $('#subject-strip');
    var isUser = S.target === 'user';
    if (strip) {
      strip.hidden = false;
      var members = getTargetList();
      if (isUser) {
        $('#subject-label').textContent = userName() + '（被 ' + roleName() + ' 催眠）';
      } else if (curTgt.isGroup) {
        $('#subject-label').textContent = '🌐 在场全员' + (members.length > 1 ? ('（' + members.length + '人）') : '');
      } else {
        $('#subject-label').textContent = curTgt.name + (members.length > 1 ? ('（共 ' + members.length + ' 人）') : '');
      }
      var bAdd = $('#btn-add-target'), bGrp = $('#btn-toggle-group'), bWld = $('#btn-world-jump');
      if (bAdd) { bAdd.hidden = isUser; bAdd.disabled = S.casting; }
      if (bGrp) {
        bGrp.hidden = isUser;
        bGrp.disabled = S.casting;
        bGrp.classList.toggle('on', curTgt.isGroup);
      }
      if (bWld) {
        var wi = activeWorldInfo();
        bWld.textContent = wi.ico + ' ' + wi.short;
      }
    }

    var chipRow = $('#target-chips-row');
    if (chipRow) {
      var showChips = !isUser && isMultiMode();
      chipRow.hidden = !showChips;
      if (showChips) {
        var list = getTargetList();
        var gs = ensureGroupState();
        var htmlChips = list.map(function (m) {
          var st = describeSlotStatus(m.slot);
          var cnt = m.slot.activeEffects.length;
          return '<button type="button" class="tchip' + (curTgt.id === m.id ? ' on' : '') + '" data-tid="' + escHtml(m.id) + '"' + (S.casting ? ' disabled' : '') + '>' +
            '<i class="tdot ' + st + '"></i>' +
            '<span>' + escHtml(m.name) + '</span>' +
            (cnt ? ('<span class="tcnt">(' + cnt + ')</span>') : '') +
            (!m.isPrimary ? '<span class="tchip-rm" data-rm-tid="' + escHtml(m.id) + '" title="移出追踪">✕</span>' : '') +
          '</button>';
        }).join('');
        var gSt = describeSlotStatus(gs);
        var gCnt = gs.activeEffects.length;
        htmlChips += '<button type="button" class="tchip is-group' + (curTgt.isGroup ? ' on' : '') + '" data-tid="all"' + (S.casting ? ' disabled' : '') + '>' +
          '<i class="tdot ' + gSt + '"></i><span>🌐 全员</span>' +
          (gCnt ? ('<span class="tcnt">(' + gCnt + ')</span>') : '') +
        '</button>';
        chipRow.innerHTML = htmlChips;
        $$('#target-chips-row .tchip').forEach(function (btn) {
          btn.addEventListener('click', function (e) {
            if (e.target && e.target.getAttribute && e.target.getAttribute('data-rm-tid')) {
              e.stopPropagation();
              var rmid = e.target.getAttribute('data-rm-tid');
              if (removeTarget(rmid)) toast('已移除该目标槽位');
              return;
            }
            var tid = btn.getAttribute('data-tid');
            HAP.tap(8);
            selectTarget(tid);
          });
        });
      }
    }

    var grb = $('#group-roll-bar');
    if (grb) {
      var showGrb = !isUser && curTgt.isGroup;
      grb.hidden = !showGrb;
      if (showGrb) {
        var gOpts = [
          { id: 'each', t: '🎲 逐人独立（可出漏网之鱼）' },
          { id: 'unified', t: '⚡ 全员统一判定' }
        ];
        $('#group-roll-chips').innerHTML = gOpts.map(function (it) {
          return '<button type="button" class="chip' + (S.groupRollMode === it.id ? ' on' : '') + '" data-grm="' + it.id + '"' + (S.casting ? ' disabled' : '') + '>' + escHtml(it.t) + '</button>';
        }).join('');
        $$('#group-roll-chips .chip').forEach(function (b) {
          b.addEventListener('click', function () {
            S.groupRollMode = b.getAttribute('data-grm');
            HAP.tap(8);
            saveAll(); renderHero(); renderConsoleControls(); syncVars(S.armed);
          });
        });
        var gHint = $('#group-roll-hint');
        if (gHint) {
          var needMore = S.multiTargets.length === 0;
          gHint.hidden = !needMore;
          if (needMore) {
            gHint.textContent = '当前对全员范围施术；点上方「+ 加人」加入同场角色后，可按人逐一掷骰并独立记账。';
          }
        }
      }
    }
  }

  function renderConsoleControls() {
    var curTgt = getSelectedTargetInfo();
    var curSlot = curTgt.slot;
    var multi = isMultiMode();
    /* 生效槽位（单人仅显示当前槽；多人同时展示本目标槽 + 同场其他已生效/警戒角色快切条） */
    var ast = $('#active-strip');
    if (ast) {
      var otherEntries = [];
      if (multi) {
        var gs = ensureGroupState();
        if (curTgt.id !== 'all' && gs.activeEffects.length) {
          otherEntries.push({ id: 'all', name: '🌐全员', summary: gs.activeEffects[0].label + (gs.activeEffects.length > 1 ? (' +' + (gs.activeEffects.length - 1)) : ''), cls: gs.frozen ? 'ice' : '' });
        }
        getTargetList().forEach(function (m) {
          if (m.id === curTgt.id) return;
          if (m.slot.activeEffects.length) {
            otherEntries.push({ id: m.id, name: m.name, summary: m.slot.activeEffects[0].label + (m.slot.activeEffects.length > 1 ? (' +' + (m.slot.activeEffects.length - 1)) : ''), cls: m.slot.frozen ? 'ice' : '' });
          } else if (m.slot.lastOutcome && !m.slot.lastOutcome.ok) {
            otherEntries.push({ id: m.id, name: m.name, summary: '⚠ ' + m.slot.lastOutcome.failName, cls: 'fail' });
          }
        });
      }
      ast.hidden = curSlot.activeEffects.length === 0 && otherEntries.length === 0;
      $('#active-strip-title').textContent = multi
        ? (curSlot.activeEffects.length === 0 && otherEntries.length > 0
          ? ('同场状态概览（共 ' + totalActiveCount() + ' 项生效）')
          : ('【' + curTgt.name + '】已生效催眠（' + curSlot.activeEffects.length + ' 项）'))
        : ('当前已生效催眠（' + curSlot.activeEffects.length + ' 项）');
      var bClrCur = $('#btn-clear-effects'), bClrAll = $('#btn-clear-all-targets');
      if (bClrCur) {
        bClrCur.hidden = curSlot.activeEffects.length === 0;
        bClrCur.textContent = multi ? '清空此人' : '全部解除';
      }
      if (bClrAll) bClrAll.hidden = !(multi && totalActiveCount() > 0 && otherEntries.length > 0);

      $('#effect-pills').innerHTML = curSlot.activeEffects.map(function (e) {
        return '<span class="epill' + (e.id === 'freeze' ? ' ice' : '') + '">' + escHtml(e.label) +
          '<button type="button" data-rm-eff="' + escHtml(e.id) + '" title="解除此项">✕</button></span>';
      }).join('');
      $$('#effect-pills [data-rm-eff]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-rm-eff');
          curSlot.activeEffects = curSlot.activeEffects.filter(function (x) { return x.id !== id; });
          if (id === 'freeze') curSlot.frozen = false;
          if (curSlot === S && !S.activeEffects.length) resetHijackState();
          syncIslandMirror();
          saveAll(); syncVars(S.armed); renderAll();
          toast('已单独解除该项催眠');
        });
      });

      var obar = $('#other-active-bar');
      if (obar) {
        obar.hidden = otherEntries.length === 0;
        obar.classList.toggle('solo', curSlot.activeEffects.length === 0);
        if (otherEntries.length) {
          obar.innerHTML = (curSlot.activeEffects.length ? '<span>同场其他：</span>' : '') + otherEntries.map(function (it) {
            return '<button type="button" class="other-pill' + (it.cls ? (' ' + it.cls) : '') + '" data-jump-tid="' + escHtml(it.id) + '">' +
              escHtml(it.name) + ' · ' + escHtml(it.summary) + '</button>';
          }).join('');
          $$('#other-active-bar [data-jump-tid]').forEach(function (b) {
            b.addEventListener('click', function () {
              HAP.tap(8);
              selectTarget(b.getAttribute('data-jump-tid'));
            });
          });
        }
      }
    }

    /* 失败警报条（含群体「漏网之鱼」一键切去救场） */
    var fal = $('#fail-alert');
    if (fal) {
      var curOut = curSlot.lastOutcome;
      var showFail = !S.casting && curOut && (!curOut.ok || curOut.partial);
      fal.hidden = !showFail;
      var rescueBtn = $('#btn-rescue-target');
      if (showFail) {
        if (curOut.partial) {
          var missed = (curOut.groupResults || []).filter(function (x) { return !x.ok; });
          var firstMiss = missed[0];
          $('#fail-alert-title').textContent = '⚡ 群体施术出现漏网之鱼（' + missed.length + ' 人未中招）';
          $('#fail-alert-desc').textContent = curOut.partialSummary + '（可点右侧按钮切到漏网者补发「☾ 记忆消除」或「❄ 时间停止」救场！）';
          if (rescueBtn && firstMiss) {
            rescueBtn.hidden = false;
            rescueBtn.textContent = '切去救场：' + firstMiss.targetName;
            rescueBtn.setAttribute('data-rescue-tid', firstMiss.targetId);
          }
        } else {
          $('#fail-alert-title').textContent = '✕ 上次施术失败' + (multi ? ('（' + curTgt.name + '）') : '') + '：' + curOut.failName + '（骰点 ' + curOut.roll + ' > ' + curOut.rate + '%）';
          $('#fail-alert-desc').textContent = curOut.failShort + '（可尝试发动「☾ 记忆消除」或「❄ 时间停止」救场！）';
          if (rescueBtn) rescueBtn.hidden = true;
        }
      } else if (rescueBtn) {
        rescueBtn.hidden = true;
      }
    }

    /* 8 大术式网格 */
    var grid = $('#spells-grid');
    if (grid) {
      grid.innerHTML = SPELLS.map(function (raw) {
        var sp = spellDisplay(raw);
        var cls = 'sp-btn' + (sp.cls ? (' ' + sp.cls) : '') + (S.spell === sp.id ? ' on' : '');
        return '<button type="button" class="' + cls + '" data-sp="' + sp.id + '"' + (S.casting ? ' disabled' : '') + '><b>' + sp.ico + '</b>' + escHtml(sp.short) + '</button>';
      }).join('');
      $$('#spells-grid .sp-btn').forEach(function (b) {
        b.addEventListener('click', function () {
          S.spell = b.getAttribute('data-sp');
          HAP.tap(10);
          saveAll(); renderHero(); renderConsoleControls();
        });
      });
    }
    var curSp = spellDisplay(getSpell(S.spell));
    $('#spell-badge').textContent = curSp.name;
    $('#spell-desc').innerHTML = '<b>' + escHtml(curSp.name) + '：</b>' + escHtml(curSp.desc);

    /* 认知蒙蔽子模式（全员蒙蔽 / 定向解除遮蔽） */
    var igSub = $('#ignore-subbar');
    if (igSub) {
      var showIg = S.spell === 'ignore';
      igSub.hidden = !showIg;
      if (showIg) {
        var igOpts = [
          { id: 'mask', t: '◌ 全员蒙蔽（默认）' },
          { id: 'expose', t: '👁 定向解除遮蔽（抓包）' }
        ];
        $('#ignore-mode-chips').innerHTML = igOpts.map(function (it) {
          return '<button type="button" class="chip' + (S.ignoreMode === it.id ? ' on' : '') + '" data-igm="' + it.id + '"' + (S.casting ? ' disabled' : '') + '>' + escHtml(it.t) + '</button>';
        }).join('');
        $$('#ignore-mode-chips .chip').forEach(function (b) {
          b.addEventListener('click', function () {
            S.ignoreMode = b.getAttribute('data-igm');
            HAP.tap(10);
            saveAll(); renderHero(); renderConsoleControls(); syncVars(S.armed);
          });
        });
        var exRow = $('#expose-row'), exInp = $('#inp-expose-who');
        if (exRow) exRow.hidden = S.ignoreMode !== 'expose';
        if (exInp && exInp.value !== (S.exposeTarget || '')) exInp.value = S.exposeTarget || '';
      }
    }

    /* 受术意识层次（体感反差） */
    var lBox = $('#layer-box');
    if (lBox) {
      var hideLayer = S.spell === 'wake' || S.spell === 'amnesia' || (S.spell === 'ignore' && S.ignoreMode === 'expose');
      lBox.hidden = hideLayer;
      if (!hideLayer) {
        var curL = getMindLayer(S.mindLayer);
        $('#layer-badge').textContent = curL.name;
        $('#layer-chips').innerHTML = MIND_LAYERS.map(function (m) {
          return '<button type="button" class="chip' + (S.mindLayer === m.id ? ' on' : '') + '" data-ml="' + m.id + '"' + (S.casting ? ' disabled' : '') + '>' + escHtml(m.short) + '</button>';
        }).join('');
        $$('#layer-chips .chip').forEach(function (b) {
          b.addEventListener('click', function () {
            S.mindLayer = b.getAttribute('data-ml');
            HAP.tap(10);
            saveAll(); renderConsoleControls(); syncVars(S.armed);
          });
        });
        $('#layer-desc').innerHTML = '<b>' + escHtml(curL.name) + '：</b>' + escHtml(curL.desc);
      }
    }

    /* 成功率与失败后果 */
    var effRate = effectiveRateFor(S.spell);
    var rnum = $('#rate-num');
    rnum.textContent = effRate + '%';
    rnum.className = 'rate-num' + (effRate >= 75 ? ' ok' : (effRate <= 30 ? ' low' : ''));
    $('#rng-rate').value = S.successRate;
    $('#rng-rate').disabled = S.casting;
    $('#rate-tier-badge').textContent = effRate === 100 ? '100% 必成' : (effRate === 0 ? '0% 必败整活' : (effRate >= 75 ? '高概率成功' : (effRate >= 45 ? '刺激博弈' : '高危易翻车')));

    var presets = [{ v: 100, t: '100% 必成' }, { v: 75, t: '75% 稳健' }, { v: 50, t: '50% 对半' }, { v: 25, t: '25% 高危' }, { v: 0, t: '0% 必败' }];
    $('#rate-presets').innerHTML = presets.map(function (p) {
      return '<button type="button" class="chip' + (S.successRate === p.v ? ' on' : '') + '" data-rp="' + p.v + '"' + (S.casting ? ' disabled' : '') + '>' + p.t + '</button>';
    }).join('');
    $$('#rate-presets .chip').forEach(function (b) {
      b.addEventListener('click', function () {
        S.successRate = parseInt(b.getAttribute('data-rp'), 10);
        saveAll(); renderHero(); renderConsoleControls(); renderConfigMeta(); syncVars(S.armed);
      });
    });

    $('#fail-mode-chips').innerHTML = FAIL_MODES.map(function (f) {
      return '<button type="button" class="chip' + (S.failMode === f.id ? ' on' : '') + '" data-fm="' + f.id + '"' + (S.casting ? ' disabled' : '') + '>' + f.ico + ' ' + escHtml(f.name) + '</button>';
    }).join('');
    $$('#fail-mode-chips .chip').forEach(function (b) {
      b.addEventListener('click', function () {
        S.failMode = b.getAttribute('data-fm');
        saveAll(); renderConsoleControls(); renderConfigMeta();
      });
    });
    var fm = getFailMode(S.failMode);
    $('#fail-mode-desc').innerHTML = '<b>失败分支 · ' + escHtml(fm.name) + '：</b>' + escHtml(fm.desc);

    /* 底部草稿盒与按钮 */
    var lbl = spellItemTitle(S.spell);
    var dBox = $('#draft-box'), dTxt = $('#draft-txt'), unBtn = $('#btn-unarm');
    var introBtn = $('#btn-intro-open');
    if (introBtn) introBtn.classList.toggle('on', !!S.introPending);
    if (S.introPending) {
      var wCur = activeWorldInfo();
      dBox.className = 'draft-box armed';
      dTxt.innerHTML = '📖 剧情引入挂起（暂不催眠）：<b>' + escHtml(wCur.medium) + '</b> · 请在酒馆输入框编辑发送';
      unBtn.hidden = false;
    } else if (S.armed && S.armedOutcome) {
      var ao = S.armedOutcome;
      var aoWho = (multi && ao.targetName) ? ('[' + ao.targetName + '] ') : '';
      dBox.className = 'draft-box ' + (ao.ok && !ao.partial ? 'armed' : 'armed-fail');
      dTxt.innerHTML = '已填输入框并挂载：<b>' + escHtml(aoWho + (ao.partial ? ('⚡ 部分命中·') : (ao.ok ? '✓ 成功·' : ('✕ 失败·' + ao.failName + '·'))) + ao.label) + '</b>';
      unBtn.hidden = false;
    } else {
      var draftWho = multi ? ('对 ' + (curTgt.isGroup ? '🌐 在场全员' : curTgt.name) + ' · ') : '';
      dBox.className = 'draft-box';
      dTxt.innerHTML = '待施术：<b>' + escHtml(draftWho + lbl) + '</b>（成功率 ' + effRate + '% · 5 秒判定）';
      unBtn.hidden = true;
    }

    var isUser = S.target === 'user';
    $('#resist-bar').hidden = !isUser;
    var begBtn = $('#btn-beg-stop'), resBtn = $('#btn-resist');
    if (begBtn) {
      begBtn.classList.toggle('hijacked', !!(isUser && S.hijacked));
      begBtn.classList.toggle('danger', !(isUser && S.hijacked));
      begBtn.textContent = (isUser && S.hijacked)
        ? (S.nsfw ? '♥ 乖乖听话 · 再深一点' : '◎ 放弃抵抗 · 乖乖听话')
        : (S.hijackStep > 0 && isUser && S.hijackFx ? '挣扎脱离（意志动摇…）' : '挣扎脱离');
    }
    if (resBtn) {
      resBtn.textContent = (isUser && S.hijacked)
        ? '眼神失焦（已难以集中）'
        : '咬牙稳神（下轮成功率 -15%）';
    }
    var bMain = $('#btn-cast-now'), bSub = $('#btn-arm-next');
    bMain.disabled = S.casting;
    bSub.disabled = S.casting;
    bMain.classList.toggle('casting', S.casting);
    bMain.textContent = S.casting
      ? ('◎ 施术判定中… ' + S.castRemainSec.toFixed(1) + 's')
      : (isUser ? '✦ 让 TA 发动催眠（5秒判定）' : '✦ 发动催眠（5秒直出结果）');
    bSub.textContent = S.armed && !S.introPending ? '✓ 已填框（重掷）' : '✎ 施术后填输入框';
    bSub.classList.toggle('armed', S.armed && !S.introPending);
  }

  function renderImprintTab() {
    $('#content-mode-txt').textContent = getBody(S.body).name.split('（')[0] + ' · ' + contentTierLabel();

    var visTr = S.triggers.filter(function (x) { return visibleByTier(x.tier, x.heavyKey); });
    $('#cnt-triggers').textContent = activeTriggers().length + ' 已勾选';
    $('#list-triggers').innerHTML = visTr.map(function (t) {
      var badge = t.tier === 'heavy' ? '<em>极限支配</em>' : (t.tier === 'nsfw' ? '<em>NSFW</em>' : '');
      return '<div class="rule-item' + (t.on ? ' on' : '') + (t.tier === 'heavy' ? ' heavy' : '') + '" data-tr="' + escHtml(t.id) + '">' +
        '<div class="rule-chk">✓</div>' +
        '<div class="rule-body"><div class="rule-title">「' + escHtml(t.key) + '」' + badge + '</div><div class="rule-desc">' + escHtml(t.eff) + '</div></div>' +
        (t.custom ? '<button type="button" class="rule-del" data-del-tr="' + escHtml(t.id) + '">✕</button>' : '') +
      '</div>';
    }).join('');
    $$('#list-triggers .rule-item').forEach(function (el) {
      el.addEventListener('click', function (e) {
        if (e.target && e.target.getAttribute('data-del-tr')) {
          var did = e.target.getAttribute('data-del-tr');
          S.triggers = S.triggers.filter(function (x) { return x.id !== did; });
        } else {
          var id = el.getAttribute('data-tr');
          S.triggers.forEach(function (x) { if (x.id === id) x.on = !x.on; });
        }
        saveAll(); renderImprintTab(); renderConsoleControls(); syncVars(S.armed);
      });
    });

    var visRw = S.rewrites.filter(function (x) { return visibleByTier(x.tier, x.heavyKey); });
    $('#cnt-rewrites').textContent = activeRewrites().length + ' 已勾选';
    $('#list-rewrites').innerHTML = visRw.map(function (r) {
      var badge = r.tier === 'heavy' ? '<em>极限支配</em>' : (r.tier === 'nsfw' ? '<em>NSFW</em>' : '');
      return '<div class="rule-item' + (r.on ? ' on' : '') + (r.tier === 'heavy' ? ' heavy' : '') + '" data-rw="' + escHtml(r.id) + '">' +
        '<div class="rule-chk">✓</div>' +
        '<div class="rule-body"><div class="rule-title">' + escHtml(r.title) + badge + '</div><div class="rule-desc">' + escHtml(r.desc) + '</div></div>' +
        (r.custom ? '<button type="button" class="rule-del" data-del-rw="' + escHtml(r.id) + '">✕</button>' : '') +
      '</div>';
    }).join('');
    $$('#list-rewrites .rule-item').forEach(function (el) {
      el.addEventListener('click', function (e) {
        if (e.target && e.target.getAttribute('data-del-rw')) {
          var did = e.target.getAttribute('data-del-rw');
          S.rewrites = S.rewrites.filter(function (x) { return x.id !== did; });
        } else {
          var id = el.getAttribute('data-rw');
          S.rewrites.forEach(function (x) { if (x.id === id) x.on = !x.on; });
        }
        saveAll(); renderImprintTab(); renderConsoleControls(); syncVars(S.armed);
      });
    });

    $('#post-chips').innerHTML = POST_RULES.map(function (p) {
      return '<button type="button" class="chip' + (S.postRule === p.id ? ' on' : '') + '" data-post="' + p.id + '" title="' + escHtml(p.desc) + '">' + escHtml(p.name) + '</button>';
    }).join('');
    $$('#post-chips .chip').forEach(function (b) {
      b.addEventListener('click', function () {
        S.postRule = b.getAttribute('data-post');
        saveAll(); renderImprintTab(); syncVars(S.armed);
      });
    });

    $('#cnt-imprints').textContent = S.imprints.length + ' 条';
    $('#imprint-log').innerHTML = S.imprints.length
      ? S.imprints.slice().reverse().map(function (x) {
          return '<div class="imp-row"><span>' + escHtml(x.text) + '</span><time>' + escHtml(x.t) + '</time></div>';
        }).join('')
      : '<div class="empty-tip" style="padding:12px">尚无已刻录记录；每次施术成功后将自动归档于此。</div>';
  }

  function renderFeed() {
    $('#mind-env-badge').textContent = BRIDGE.isTavern ? '酒馆实况联动' : '本地全功能模拟';
    var tier = !S.nsfw ? 'sfw' : (hasActiveHeavy() ? 'heavy' : 'nsfw');
    var list = (WHISPERS_BY_TIER[tier] || WHISPERS_BY_TIER.sfw).filter(function (w) {
      if (tier !== 'heavy') return true;
      if (w.indexOf('器皿') !== -1 && S.heavyOpts && S.heavyOpts.vessel === false) return false;
      if (w.indexOf('失禁') !== -1 && S.heavyOpts && S.heavyOpts.peak === false) return false;
      return true;
    });
    if (!list.length) list = WHISPERS_BY_TIER.nsfw;
    $('#quick-whispers').innerHTML = list.map(function (w) {
      return '<button type="button" class="chip" data-wh="' + escHtml(w) + '">' + escHtml(w) + '</button>';
    }).join('');
    $$('#quick-whispers .chip').forEach(function (b) {
      b.addEventListener('click', function () {
        $('#mind-input').value = b.getAttribute('data-wh') || '';
        $('#mind-input').focus();
      });
    });

    var tplEl = $('#scene-templates');
    if (tplEl) {
      tplEl.innerHTML = SCENE_TEMPLATES.map(function (t) {
        return '<button type="button" class="tpl-btn" data-tpl="' + t.id + '">' +
          '<b>' + escHtml(t.title) + '</b><small>' + escHtml(t.sub) + '</small></button>';
      }).join('');
      $$('#scene-templates .tpl-btn').forEach(function (b) {
        b.addEventListener('click', function () {
          var tid = b.getAttribute('data-tpl');
          var tpl = SCENE_TEMPLATES.filter(function (x) { return x.id === tid; })[0];
          if (!tpl) return;
          S.spell = tpl.spell;
          S.mindLayer = tpl.layer || 'auto';
          if (tpl.spell === 'ignore') S.ignoreMode = tpl.ignoreMode || 'mask';
          var txt = S.nsfw ? tpl.nsfw : tpl.sfw;
          if ($('#mind-input')) { $('#mind-input').value = txt; $('#mind-input').focus(); }
          if ($('#quick-say')) $('#quick-say').value = txt;
          HAP.tap(12);
          saveAll(); renderHero(); renderConsoleControls(); syncVars(S.armed);
          toast('已填入「' + tpl.title + '」模板，改好括号内容即可施术');
        });
      });
    }

    var feedEl = $('#mind-feed');
    if (!S.feed.length) {
      feedEl.innerHTML = '<div class="empty-tip">选好催眠术式、成功率与失败后果分支后，点底部<b>「✦ 发动催眠（5秒直出结果）」</b>，即可观看 5 秒启动动效并体验成功生效或失败翻车实况。</div>';
      return;
    }
    feedEl.innerHTML = S.feed.slice().reverse().map(function (m) {
      return '<div class="msg-card ' + m.kind + '">' +
        '<div class="msg-meta"><b>' + escHtml(m.title) + '</b><span>' + escHtml(m.time) + '</span></div>' +
        '<div>' + escHtml(m.body) + '</div>' +
        (m.deltaTxt ? ('<div class="msg-delta">' + escHtml(m.deltaTxt) + '</div>') : '') +
        (m.heart ? ('<div class="msg-heart"><b>心声</b>' + escHtml(m.heart) + '</div>') : '') +
      '</div>';
    }).join('');
  }

  function renderConfigMeta() {
    var tag = $('#wb-status-tag'), note = $('#wb-status-note');
    if (tag && note) {
      if (!BRIDGE.isTavern) {
        tag.className = 'tag-st off'; tag.textContent = '本地预览';
        note.textContent = '当前为独立浏览器离线预览模式（支持完整 5 秒施术、可调成功率、失败分支与正文动效预览）；导入酒馆助手脚本后将自动对接当前角色卡。';
      } else if (S.mounted) {
        tag.className = 'tag-st ok'; tag.textContent = '已装配';
        note.textContent = '世界书「' + WB_NAME + '」已绑定当前角色卡，修改档位开关后点「装配到当前卡」可即时刷新。';
      } else {
        tag.className = 'tag-st off'; tag.textContent = '未装配';
        note.textContent = '尚未向当前角色卡写入世界书；首次点「发动催眠」时会自动弹窗确认。';
      }
    }
    /* 世界观介质 & 扩展皮肤包按需管理 */
    var wChips = $('#world-chips');
    if (wChips) {
      wChips.innerHTML = WORLDS.map(function (w) {
        return '<button type="button" class="chip' + (S.worldId === w.id ? ' on' : '') + '" data-wid="' + w.id + '">' + w.ico + ' ' + escHtml(w.name) + '</button>';
      }).join('');
      $$('#world-chips .chip').forEach(function (b) {
        b.addEventListener('click', function () {
          var wid = b.getAttribute('data-wid');
          S.worldId = wid;
          var wObj = getWorld(wid);
          if (S.skinFollowWorld && wObj && wObj.recSkin) {
            if (SKIN_MGR.isInstalled(wObj.recSkin)) {
              S.skin = wObj.recSkin;
              SKIN_MGR.applyActive();
            } else {
              toast('已切至「' + wObj.name + '」介质（可在下方按需下载配套皮肤）');
            }
          }
          HAP.tap(10);
          saveAll(); renderAll(); syncVars(S.armed);
        });
      });
    }
    var wCust = $('#world-custom-row');
    if (wCust) {
      wCust.hidden = S.worldId !== 'custom';
      var icw = $('#inp-custom-world'), icm = $('#inp-custom-medium');
      if (icw && icw.value !== (S.customWorld || '')) icw.value = S.customWorld || '';
      if (icm && icm.value !== (S.customMedium || '')) icm.value = S.customMedium || '';
    }
    var wInfo = activeWorldInfo();
    var wDesc = $('#world-medium-desc');
    if (wDesc) {
      wDesc.innerHTML = '<b>当前介质 · ' + escHtml(wInfo.medium) + '：</b>' + escHtml(wInfo.rule) + '（仅占 ' + wInfo.rule.length + ' 字）';
    }
    var swSf = $('#sw-skin-follow');
    if (swSf) swSf.classList.toggle('on', !!S.skinFollowWorld);
    var stBadge = $('#skin-storage-badge');
    if (stBadge) stBadge.textContent = '本地占用 ' + SKIN_MGR.formatKb(SKIN_MGR.totalBytes());
    var skList = $('#skin-pack-list');
    if (skList) {
      skList.innerHTML = SKIN_CATALOG.map(function (c) {
        var inst = SKIN_MGR.isInstalled(c.id);
        var act = (S.skin || 'modern') === c.id;
        var busy = SKIN_MGR.isBusy(c.id);
        var szTxt = c.builtin ? '内置核心 · 0 KB' : (inst ? ('已下载 · ' + SKIN_MGR.formatKb(SKIN_MGR.packBytes(c.id))) : ('未下载 · 约 ' + c.estKb + ' KB'));
        var swHtml = '<div class="skin-swatches">' + c.swatches.map(function (col) { return '<i style="background:' + col + '"></i>'; }).join('') + '</div>';
        var actsHtml = '';
        if (act) {
          actsHtml += '<span class="skin-btn ok">✓ 使用中</span>';
        } else if (inst) {
          actsHtml += '<button type="button" class="skin-btn primary" data-skin-use="' + c.id + '">启用</button>';
        } else {
          actsHtml += '<button type="button" class="skin-btn primary" data-skin-dl="' + c.id + '"' + (busy ? ' disabled' : '') + '>' + (busy ? '下载中…' : '⬇ 下载启用') + '</button>';
        }
        if (!c.builtin && inst) {
          actsHtml += '<button type="button" class="skin-btn del" data-skin-del="' + c.id + '" title="卸载并释放空间">卸载</button>';
        }
        return '<div class="skin-card' + (act ? ' active' : '') + '">' +
          swHtml +
          '<div class="skin-meta"><b>' + escHtml(c.name) + '</b><small>' + escHtml(szTxt + ' ｜ ' + c.desc) + '</small></div>' +
          '<div class="skin-acts">' + actsHtml + '</div>' +
        '</div>';
      }).join('');
      $$('#skin-pack-list [data-skin-use]').forEach(function (b) {
        b.addEventListener('click', function () {
          S.skin = b.getAttribute('data-skin-use');
          SKIN_MGR.applyActive();
          HAP.tap(10);
          saveAll(); renderAll();
          toast('已切换主题皮肤');
        });
      });
      $$('#skin-pack-list [data-skin-dl]').forEach(function (b) {
        b.addEventListener('click', function () {
          SKIN_MGR.downloadAndEnable(b.getAttribute('data-skin-dl'));
        });
      });
      $$('#skin-pack-list [data-skin-del]').forEach(function (b) {
        b.addEventListener('click', function () {
          SKIN_MGR.uninstall(b.getAttribute('data-skin-del'));
        });
      });
    }

    $('#cfg-tier-badge').textContent = contentTierLabel();
    $('#sw-nsfw').classList.toggle('on', S.nsfw);
    $('#sw-heavy').classList.toggle('on', S.heavy);
    $('#sw-explicit').classList.toggle('on', S.explicit);
    $('#row-explicit').style.display = S.nsfw ? '' : 'none';

    /* 极限支配与改造展开抽屉（关闭时完全折叠隐藏，打开后显示 4 项子开关） */
    var hDrawer = $('#heavy-drawer');
    if (hDrawer) {
      var showDrawer = !!(S.nsfw && S.heavy);
      hDrawer.hidden = !showDrawer;
      if (showDrawer) {
        var enList = enabledHeavyModules();
        $('#heavy-cnt-txt').textContent = '(' + enList.length + '/' + EXTREME_MODULES.length + ')';
        $('#heavy-opts-list').innerHTML = EXTREME_MODULES.map(function (m) {
          var on = !S.heavyOpts || S.heavyOpts[m.id] !== false;
          return '<div class="rule-item heavy' + (on ? ' on' : '') + '" data-hopt="' + m.id + '">' +
            '<div class="rule-chk">✓</div>' +
            '<div class="rule-body"><div class="rule-title">' + escHtml(m.name) + '</div><div class="rule-desc">' + escHtml(m.desc) + '</div></div>' +
          '</div>';
        }).join('');
        $$('#heavy-opts-list .rule-item').forEach(function (el) {
          el.addEventListener('click', function () {
            var id = el.getAttribute('data-hopt');
            if (!S.heavyOpts || typeof S.heavyOpts !== 'object') {
              S.heavyOpts = { pain: true, vessel: true, deep: true, peak: true };
            }
            S.heavyOpts[id] = !(S.heavyOpts[id] !== false);
            HAP.tap(10);
            saveAll(); renderAll(); syncVars(S.armed);
          });
        });
        var hNote = $('#heavy-drawer-note');
        if (hNote) {
          hNote.classList.toggle('warn', enList.length === 0);
          hNote.textContent = enList.length === 0
            ? '当前未勾选任何子项，实际按常规 NSFW 生效；勾选任意项或直接关闭总开关即可。'
            : '未勾选的子项将自动写入 AI 禁止清单并同步隐藏对应暗示条目；已装配角色卡请点上方「装配到当前卡」刷新。';
        }
      }
    }
    $('#sw-chatfx').classList.toggle('on', S.chatFx);
    $('#sw-wake-sure').classList.toggle('on', S.wakeSure);
    $('#sw-hijack').classList.toggle('on', S.hijackFx);
    $('#sw-heart').classList.toggle('on', S.extractHeart);
    $('#sw-inject').classList.toggle('on', S.inject);
    $('#sw-antiooc').classList.toggle('on', S.antiOocGuard);
    $('#sw-audio').classList.toggle('on', S.audio);
    $('#sw-hap').classList.toggle('on', S.hap);
    $('#s-fit').classList.toggle('on', $('#shell').classList.contains('fit'));
    $('#lbl-vol').textContent = S.vol + '%';
    $('#rng-vol').value = S.vol;
    $('#inp-holder').value = S.holder;

    $('#body-chips').innerHTML = BODIES.map(function (b) {
      return '<button type="button" class="chip' + (S.body === b.id ? ' on' : '') + '" data-body="' + b.id + '">' + escHtml(b.name) + '</button>';
    }).join('');
    $$('#body-chips .chip').forEach(function (b) {
      b.addEventListener('click', function () {
        S.body = b.getAttribute('data-body');
        saveAll(); renderAll(); syncVars(S.armed);
      });
    });

    function mkChips(sel, items, cur, onPick) {
      var box = $(sel); if (!box) return;
      box.innerHTML = items.map(function (it) {
        return '<button type="button" class="chip' + (String(cur) === String(it.v) ? ' on' : '') + '" data-v="' + it.v + '">' + escHtml(it.t) + '</button>';
      }).join('');
      $$(sel + ' .chip').forEach(function (btn) {
        btn.addEventListener('click', function () { onPick(btn.getAttribute('data-v')); });
      });
    }
    mkChips('#fxstyle-chips', [{ v: 'card', t: '标准流光横幅' }, { v: 'slim', t: '极简单行条' }], S.chatFxStyle, function (v) {
      S.chatFxStyle = v; saveAll(); renderConfigMeta();
    });
    mkChips('#flow-chips', [{ v: 'out', t: '向外扩散' }, { v: 'in', t: '向内吸魂' }], S.flow, function (v) {
      S.flow = v; saveAll(); renderConfigMeta();
    });
    mkChips('#icon-chips', [{ v: 'eyes', t: '状态变脸眼眸' }, { v: 'heart', t: '经典爱心旋纹' }], S.iconStyle, function (v) {
      S.iconStyle = v; saveAll(); renderConfigMeta(); renderMedallion();
    });
    mkChips('#sendmode-chips', [{ v: 'generate', t: 'generate（推荐）' }, { v: 'trigger', t: '/trigger 指令' }], S.sendMode, function (v) {
      S.sendMode = v; saveAll(); renderConfigMeta();
    });
    mkChips('#ball-chips', [{ v: 44, t: '小 44px' }, { v: 58, t: '中 58px' }, { v: 72, t: '大 72px' }], S.ballSize, function (v) {
      S.ballSize = parseInt(v, 10) || 58;
      try { localStorage.setItem(BALL_PREF_KEY, JSON.stringify({ size: S.ballSize })); } catch (e) {}
      try { if (window.__HYPNOLINK__ && window.__HYPNOLINK__.syncBallPref) window.__HYPNOLINK__.syncBallPref(); } catch (e) {}
      saveAll(); renderConfigMeta();
    });

    var wb = wbEntriesForTavern();
    var total = wb.reduce(function (a, b) { return a + b.content.length; }, 0);
    $('#wb-preview-meta').textContent = wb.length + ' 条 · ' + total + ' 字';
    $('#pre-wb').textContent = wb.map(function (e, i) {
      return (i + 1) + '. [' + e.name + ' | depth=' + e.position.depth + ']\n' + e.content;
    }).join('\n\n');

    var snap = stateText(false);
    $('#snap-len').textContent = snap.length + ' 字';
    $('#pre-snapshot').textContent = snap;
  }

  function renderAll() {
    $$('#tgt-bar button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tgt') === S.target); });
    $$('#nav-tabs .tab[data-go]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-go') === S.tab); });
    ['console', 'imprint', 'mind', 'config'].forEach(function (k) {
      var sec = $('#v-' + k); if (sec) sec.hidden = S.tab !== k;
    });
    renderHero();
    renderConsoleControls();
    renderImprintTab();
    renderFeed();
    renderConfigMeta();
    setTimeout(fitCanvas, 0);
  }

  /* ---------- A/B 持久化（全局偏好与当前聊天会话严格隔离，绝不跨聊天/新对话串状态） ---------- */
  function currentChatId() {
    if (!BRIDGE.isTavern) return 'offline_preview';
    try {
      var p = window.parent || window;
      if (p.SillyTavern && typeof p.SillyTavern.getContext === 'function') {
        var ctx = p.SillyTavern.getContext();
        if (ctx) {
          if (ctx.chatId) return String(ctx.chatId);
          if (ctx.groupId) return 'grp_' + String(ctx.groupId);
          if (ctx.characterId !== undefined && ctx.characterId !== null) return 'chr_' + String(ctx.characterId);
        }
      }
      if (p.chat_metadata && p.chat_metadata.chat_id) return String(p.chat_metadata.chat_id);
    } catch (e) {}
    var getIdFn = th('getCurrentChatId');
    if (getIdFn) {
      try { var cid = getIdFn(); if (cid) return String(cid); } catch (e2) {}
    }
    return '';
  }
  function currentChatStorageKey() {
    var cid = currentChatId();
    return cid ? (STORAGE_CHAT_PREFIX + cid) : '';
  }
  function resetSessionState() {
    S.target = 'char';
    S.holder = '';
    S.armed = false;
    S.armedOutcome = null;
    S.introPending = false;
    S.introNote = '';
    S.generating = false;
    S.round = 0;
    S.multiTargets = [];
    S.selectedTargetId = 'primary';
    S.imprints = [];
    clearAllTargetSlots();
    resetHijackState();
    syncIslandMirror();
  }
  function loadChatSession() {
    resetSessionState();
    try {
      var ck = currentChatStorageKey();
      if (!ck) return;
      var loc = JSON.parse(localStorage.getItem(ck) || 'null');
      if (loc && typeof loc === 'object') {
        ['target', 'holder', 'spell', 'mindLayer', 'ignoreMode', 'exposeTarget', 'round', 'activeEffects', 'frozen', 'lastOutcome', 'multiTargets', 'selectedTargetId', 'groupState', 'groupRollMode', 'imprints'].forEach(function (k) {
          if (loc[k] !== undefined) S[k] = loc[k];
        });
      }
    } catch (e) {}
    if (S.target !== 'char' && S.target !== 'user') S.target = 'char';
    if (!Array.isArray(S.activeEffects)) S.activeEffects = [];
    if (!Array.isArray(S.multiTargets)) S.multiTargets = [];
    S.multiTargets = S.multiTargets.filter(function (m) { return m && m.id && m.name; }).slice(0, MAX_EXTRA_TARGETS);
    S.multiTargets.forEach(function (m) { if (!Array.isArray(m.activeEffects)) m.activeEffects = []; });
    ensureGroupState();
    if (S.groupRollMode !== 'each' && S.groupRollMode !== 'unified') S.groupRollMode = 'each';
    getSelectedTargetInfo();
    syncIslandMirror();
  }

  function saveAll() {
    try {
      localStorage.setItem(STORAGE_PREF, JSON.stringify({
        nsfw: S.nsfw, heavy: S.heavy, heavyNoticeAck: S.heavyNoticeAck, heavyOpts: S.heavyOpts,
        explicit: S.explicit, body: S.body,
        successRate: S.successRate, failMode: S.failMode, postRule: S.postRule,
        triggers: S.triggers, rewrites: S.rewrites,
        chatFx: S.chatFx, chatFxStyle: S.chatFxStyle, flow: S.flow, iconStyle: S.iconStyle,
        wakeSure: S.wakeSure, hijackFx: S.hijackFx, antiOocGuard: S.antiOocGuard,
        extractHeart: S.extractHeart, sendMode: S.sendMode, inject: S.inject,
        worldId: S.worldId, customWorld: S.customWorld, customMedium: S.customMedium,
        skin: S.skin, skinFollowWorld: S.skinFollowWorld,
        audio: S.audio, vol: S.vol, hap: S.hap, ballSize: S.ballSize
      }));
      var ck = currentChatStorageKey();
      if (ck) {
        localStorage.setItem(ck, JSON.stringify({
          target: S.target, holder: S.holder, spell: S.spell, mindLayer: S.mindLayer,
          ignoreMode: S.ignoreMode, exposeTarget: S.exposeTarget,
          round: S.round, activeEffects: S.activeEffects, frozen: S.frozen, lastOutcome: S.lastOutcome,
          multiTargets: S.multiTargets, selectedTargetId: S.selectedTargetId,
          groupState: ensureGroupState(), groupRollMode: S.groupRollMode,
          imprints: S.imprints
        }));
      }
    } catch (e) {}
  }

  function loadAll() {
    try {
      var pref = JSON.parse(localStorage.getItem(STORAGE_PREF) || 'null');
      if (pref && typeof pref === 'object') {
        ['nsfw', 'explicit', 'body', 'successRate', 'failMode', 'postRule', 'triggers', 'rewrites', 'chatFx', 'chatFxStyle', 'flow', 'iconStyle', 'wakeSure', 'hijackFx', 'antiOocGuard', 'extractHeart', 'sendMode', 'inject', 'worldId', 'customWorld', 'customMedium', 'skin', 'skinFollowWorld', 'audio', 'vol', 'hap', 'ballSize'].forEach(function (k) {
          if (pref[k] !== undefined) S[k] = pref[k];
        });
        /* 从旧版迁移到分项扩展抽屉时默认关闭，确保首次展开可见注意说明 */
        if (pref.heavyOpts && typeof pref.heavyOpts === 'object') {
          EXTREME_MODULES.forEach(function (m) {
            if (pref.heavyOpts[m.id] !== undefined) S.heavyOpts[m.id] = !!pref.heavyOpts[m.id];
          });
          if (pref.heavy !== undefined) S.heavy = !!pref.heavy;
          if (pref.heavyNoticeAck !== undefined) S.heavyNoticeAck = !!pref.heavyNoticeAck;
        } else {
          S.heavy = false;
          S.heavyNoticeAck = false;
        }
      }
      /* 仅继承旧版全局规则/成功率偏好，绝不把旧聊天的生效催眠状态带进新对话 */
      var legacy = JSON.parse(localStorage.getItem(STORAGE_LOCAL) || 'null');
      if (legacy && typeof legacy === 'object' && (!pref || pref.successRate === undefined)) {
        ['successRate', 'failMode', 'postRule', 'triggers', 'rewrites'].forEach(function (k) {
          if (legacy[k] !== undefined) S[k] = legacy[k];
        });
      }
    } catch (e) {}
    if (!S.nsfw) S.heavy = false;
    loadChatSession();
  }

  /* ---------- 「极限支配与改造」开关流（首次开启弹一次轻确认窗，之后直接展开） ---------- */
  function requestToggleHeavy() {
    if (S.heavy) {
      S.heavy = false;
      saveAll(); renderAll(); syncVars(S.armed);
      toast('已关闭「极限支配与改造」并收起扩展内容');
      return 'closed';
    }
    if (!S.heavyNoticeAck) {
      var mask = $('#heavy-modal-mask');
      if (mask) mask.hidden = false;
      return 'modal';
    }
    enableHeavyNow();
    return 'opened';
  }
  function enableHeavyNow() {
    S.heavyNoticeAck = true;
    S.heavy = true;
    if (!S.nsfw) S.nsfw = true;
    if (!S.heavyOpts || !EXTREME_MODULES.some(function (m) { return S.heavyOpts[m.id] !== false; })) {
      S.heavyOpts = { pain: true, vessel: true, deep: true, peak: true };
    }
    var mask = $('#heavy-modal-mask');
    if (mask) mask.hidden = true;
    saveAll(); renderAll(); syncVars(S.armed);
    toast('已展开「极限支配与改造」，可按偏好逐项勾选或屏蔽');
  }

  /* ---------- 「TA 催眠你」反抗按钮劫持演出（非困死，点唤醒/全部解除/切页立即复原） ---------- */
  function triggerResistHijack(source) {
    if (S.target !== 'user' || !S.hijackFx || S.activeEffects.length === 0) return false;
    var bar = $('#resist-bar');
    if (S.hijacked) {
      var subLine = S.nsfw
        ? '视线彻底黏在粉白同心环上，手指松开反抗，轻声低语：“好……我不挣扎了，都听你的……”'
        : '脑海一片松软空白，不再试图移开视线，乖乖顺从地停在原地听候指挥。';
      startCastRitual('now', subLine, S.spell === 'wake' ? 'obey' : S.spell, true);
      return true;
    }
    S.hijackStep += 1;
    AUD.playGlitch();
    HAP.tap([25, 22, 35]);
    if (bar) {
      bar.classList.remove('is-glitch');
      void bar.offsetWidth;
      bar.classList.add('is-glitch');
      setTimeout(function () { if (bar) bar.classList.remove('is-glitch'); }, 720);
    }
    if (S.hijackStep < 2 && source !== 'force') {
      toast('✕ 意志受阻：挣扎指令未能送出（再试一次或用唤醒解除）');
      renderConsoleControls();
      return true;
    }
    S.hijacked = true;
    toast('◎ 检测到抵抗波动，已自动覆写多余选项（点「全部解除」可复原）');
    pushFeed('fail', '试图挣扎脱离的念头被同心环波纹强行压下，选项已被改写为顺从指令。', '', '意志权限被覆写', '反抗劫持');
    renderConsoleControls();
    return true;
  }

  /* ---------- 事件绑定 ---------- */
  function bindEvents() {
    $$('#tgt-bar button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.target = btn.getAttribute('data-tgt');
        if (S.target !== 'user') resetHijackState();
        HAP.tap(14);
        saveAll(); renderAll(); syncVars(S.armed);
        if (S.target === 'user') toast('已切换为「TA 催眠你」全屏魅红沉浸态');
      });
    });

    $$('#nav-tabs .tab[data-go]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.tab = btn.getAttribute('data-go');
        S.pure = false;
        renderAll();
      });
    });

    $('#btn-pure').addEventListener('click', function () {
      S.pure = !S.pure;
      if (S.pure) S.tab = 'console';
      renderAll();
      if (S.pure) toast('已开启纯屏放映，再点顶栏 ◎ 退出');
    });

    function toggleFit() {
      var sh = $('#shell');
      var next = !sh.classList.contains('fit');
      sh.classList.toggle('fit', next);
      try { localStorage.setItem(FIT_KEY, next ? '1' : '0'); } catch (e) {}
      renderConfigMeta();
      setTimeout(fitCanvas, 30);
    }
    $('#btn-size').addEventListener('click', toggleFit);
    $('#s-fit').addEventListener('click', toggleFit);

    $('#hero-stage').addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('button')) return;
      var mw = $('#medallion-wrap');
      if (mw) { mw.classList.add('pop'); setTimeout(function () { mw.classList.remove('pop'); }, 150); }
      S.castBurst = 0.85;
      AUD.playChargeTick(2);
      HAP.tap(14);
    });

    $('#btn-skip-cast').addEventListener('click', function (e) { e.stopPropagation(); finishCastNow(); });
    $('#btn-cancel-cast').addEventListener('click', function (e) { e.stopPropagation(); cancelCasting(false); });

    $('#btn-clear-effects').addEventListener('click', function () {
      var curTgt = getSelectedTargetInfo();
      clearSlot(curTgt.slot);
      if (curTgt.slot === S) resetHijackState();
      syncIslandMirror();
      if (totalActiveCount() === 0) CHAT_FX.clearAll();
      saveAll(); syncVars(false); renderAll();
      toast(isMultiMode() ? ('已清空【' + curTgt.name + '】的生效催眠') : '已清空全部生效催眠');
    });
    $('#btn-clear-all-targets').addEventListener('click', function () {
      clearAllTargetSlots();
      resetHijackState();
      syncIslandMirror();
      CHAT_FX.clearAll();
      saveAll(); syncVars(false); renderAll();
      toast('已清空同场全员全部生效催眠');
    });
    $('#btn-rescue-target').addEventListener('click', function () {
      var rtid = this.getAttribute('data-rescue-tid');
      if (!rtid) return;
      S.spell = 'amnesia';
      selectTarget(rtid);
      toast('已切至漏网目标并预选「☾ 记忆消除」，点发动立即救场！');
    });
    var exInpEl = $('#inp-expose-who');
    if (exInpEl) {
      exInpEl.addEventListener('input', function () {
        S.exposeTarget = this.value;
        renderHero();
      });
      exInpEl.addEventListener('change', function () {
        S.exposeTarget = this.value.trim();
        saveAll(); renderHero(); renderConsoleControls(); syncVars(S.armed);
      });
    }
    $('#btn-dismiss-fail').addEventListener('click', function () {
      var sl = getCurrentSlot();
      if (sl && sl.lastOutcome && (!sl.lastOutcome.ok || sl.lastOutcome.partial)) sl.lastOutcome = null;
      saveAll(); renderAll();
    });

    $('#rng-rate').addEventListener('input', function () {
      S.successRate = clamp(parseInt(this.value, 10) || 0, 0, 100);
      renderHero(); renderConsoleControls();
    });
    $('#rng-rate').addEventListener('change', function () { saveAll(); renderConfigMeta(); syncVars(S.armed); });

    var rateTagBtn = $('#hero-rate-tag');
    if (rateTagBtn) {
      rateTagBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        S.tab = 'config';
        S.pure = false;
        renderAll();
        setTimeout(function () {
          try { var rp = $('#rate-panel'); if (rp && rp.scrollIntoView) rp.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (err) {}
        }, 40);
      });
    }

    $('#btn-cast-now').addEventListener('click', function () { startCastRitual('now'); });
    $('#btn-arm-next').addEventListener('click', function () { startCastRitual('arm'); });
    $('#btn-unarm').addEventListener('click', function () { unarmNext(); });
    $('#quick-say').addEventListener('keydown', function (e) { if (e.key === 'Enter') startCastRitual('now'); });

    /* 剧情引入（暂不催眠）弹窗交互 */
    var selectedIntroPreset = 'drop';
    function renderIntroModal() {
      var w = activeWorldInfo();
      var presets = getIntroPresets();
      var holderTxt = S.target === 'user' ? ('TA（' + roleName() + '）') : '玩家（你）';
      $('#intro-holder-lbl').textContent = holderTxt;
      $('#intro-medium-lbl').textContent = w.medium;
      $('#intro-presets').innerHTML = presets.map(function (p) {
        return '<button type="button" class="intro-preset' + (selectedIntroPreset === p.id ? ' on' : '') + '" data-ip="' + p.id + '">' +
          '<b>' + escHtml(p.title) + '</b><small>' + escHtml(p.sub) + '</small></button>';
      }).join('');
      $$('#intro-presets .intro-preset').forEach(function (b) {
        b.addEventListener('click', function () {
          selectedIntroPreset = b.getAttribute('data-ip');
          var hit = presets.filter(function (x) { return x.id === selectedIntroPreset; })[0];
          if (hit) $('#intro-draft-inp').value = hit.text;
          renderIntroModal();
        });
      });
      var curP = presets.filter(function (x) { return x.id === selectedIntroPreset; })[0] || presets[0];
      if (!$('#intro-draft-inp').value.trim() && curP) $('#intro-draft-inp').value = curP.text;
    }
    $('#btn-intro-open').addEventListener('click', function () {
      $('#intro-draft-inp').value = '';
      renderIntroModal();
      $('#intro-modal-mask').hidden = false;
    });
    $('#btn-intro-flip').addEventListener('click', function () {
      S.target = S.target === 'user' ? 'char' : 'user';
      if (S.target !== 'user') resetHijackState();
      $('#intro-draft-inp').value = '';
      saveAll(); renderAll(); renderIntroModal();
    });
    $('#intro-modal-ok').addEventListener('click', function () {
      var txt = $('#intro-draft-inp').value.trim();
      if (!txt) { toast('请先选一个引入模板或填写引入剧情'); return; }
      S.introPending = true;
      S.introNote = txt;
      S.armed = true;
      S.armedOutcome = null;
      $('#intro-modal-mask').hidden = true;
      syncVars(true, null, false).then(function () {
        var filled = fillTavernInput(txt);
        saveAll(); renderAll();
        toast(filled ? '已填入酒馆输入框并挂起「剧情引入」（暂不催眠，请编辑后自行发送）' : '已挂起「剧情引入」防抢跑状态并写入草稿框');
      });
    });
    $('#intro-modal-cancel').addEventListener('click', function () { $('#intro-modal-mask').hidden = true; });
    $('#intro-modal-mask').addEventListener('click', function (e) { if (e.target === this) this.hidden = true; });

    $('#btn-world-jump').addEventListener('click', function (e) {
      e.stopPropagation();
      S.tab = 'config';
      S.pure = false;
      renderAll();
      setTimeout(function () {
        try { var wp = $('#world-skin-panel'); if (wp && wp.scrollIntoView) wp.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err) {}
      }, 40);
    });
    $('#sw-skin-follow').addEventListener('click', function () {
      S.skinFollowWorld = !S.skinFollowWorld;
      saveAll(); renderConfigMeta();
    });
    $('#inp-custom-world').addEventListener('change', function () {
      S.customWorld = this.value.trim(); saveAll(); renderAll(); syncVars(S.armed);
    });
    $('#inp-custom-medium').addEventListener('change', function () {
      S.customMedium = this.value.trim(); saveAll(); renderAll(); syncVars(S.armed);
    });

    $('#btn-resist').addEventListener('click', function () {
      if (S.target === 'user' && S.hijackFx && S.activeEffects.length > 0) {
        S.resistStrikes += 1;
        if (S.hijacked) {
          AUD.playGlitch();
          toast('脑海太晕了，已经稳不住神了（点「全部解除」或唤醒可恢复）');
          return;
        }
        if (S.resistStrikes >= 3) {
          triggerResistHijack('force');
          return;
        }
      }
      S.successRate = clamp(S.successRate - 15, 0, 100);
      HAP.tap(20);
      pushFeed('user', '强行移开视线稳住心神（TA 下轮催眠成功率降至 ' + S.successRate + '%）。', '', '咬牙稳神抵抗', '');
      saveAll(); renderAll();
      toast('下轮成功率已压低至 ' + S.successRate + '%');
    });
    $('#btn-beg-stop').addEventListener('click', function () {
      if (triggerResistHijack('beg')) return;
      startCastRitual('now', '别再晃那个同心环了，快停下来！', 'wake', true);
    });

    $('#btn-goto-cfg').addEventListener('click', function () { S.tab = 'config'; renderAll(); });
    $('#btn-pick-subject').addEventListener('click', function () {
      openMountModal(function () { renderAll(); }, 'rename');
    });
    $('#btn-add-target').addEventListener('click', function () {
      if (S.multiTargets.length >= MAX_EXTRA_TARGETS) {
        toast('同场最多追踪 5 位人物（可先移除不活跃角色，或直接点「🌐 全员」）');
        return;
      }
      openMountModal(function () { renderAll(); }, 'add_target');
    });
    $('#btn-toggle-group').addEventListener('click', function () {
      HAP.tap(10);
      if (S.selectedTargetId === 'all') {
        selectTarget('primary');
        toast('已切回单人聚焦：' + roleName());
      } else {
        selectTarget('all');
        toast('已切换至「🌐 在场全员」群体施术');
      }
    });

    $('#btn-add-trig').addEventListener('click', function () {
      var k = $('#inp-trig-key').value.trim(), e = $('#inp-trig-eff').value.trim();
      if (!k || !e) { toast('请填写触发词与条件反射效果'); return; }
      S.triggers.push({ id: 'tc_' + Date.now(), key: k, eff: e, tier: 'sfw', on: true, custom: true });
      $('#inp-trig-key').value = ''; $('#inp-trig-eff').value = '';
      saveAll(); renderImprintTab(); renderConsoleControls(); syncVars(S.armed);
    });
    $('#btn-add-rw').addEventListener('click', function () {
      var t = $('#inp-rw-title').value.trim(), d = $('#inp-rw-desc').value.trim();
      if (!t || !d) { toast('请填写规则名与改写内容'); return; }
      S.rewrites.push({ id: 'rc_' + Date.now(), title: t, desc: d, tier: 'sfw', on: true, custom: true });
      $('#inp-rw-title').value = ''; $('#inp-rw-desc').value = '';
      saveAll(); renderImprintTab(); renderConsoleControls(); syncVars(S.armed);
    });
    $('#btn-clear-imprints').addEventListener('click', function () {
      S.imprints = []; saveAll(); renderImprintTab(); syncVars(S.armed); toast('已清空档案');
    });

    $('#btn-mind-send').addEventListener('click', function () {
      var v = $('#mind-input').value.trim();
      $('#mind-input').value = '';
      startCastRitual('now', v);
    });
    $('#mind-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('#btn-mind-send').click(); });

    /* 设置页全部开关 */
    $('#btn-mount').addEventListener('click', function () { mountWorldbook(); });
    $('#btn-unmount').addEventListener('click', function () { uninstallClean(); });
    $('#sw-nsfw').addEventListener('click', function () {
      S.nsfw = !S.nsfw;
      if (!S.nsfw) S.heavy = false;
      saveAll(); renderAll(); syncVars(S.armed);
    });
    $('#sw-heavy').addEventListener('click', function () {
      requestToggleHeavy();
    });
    $('#heavy-modal-ok').addEventListener('click', function () {
      enableHeavyNow();
    });
    $('#heavy-modal-cancel').addEventListener('click', function () {
      $('#heavy-modal-mask').hidden = true;
    });
    $('#heavy-modal-mask').addEventListener('click', function (e) {
      if (e.target === this) this.hidden = true;
    });
    $('#btn-heavy-all').addEventListener('click', function () {
      S.heavyOpts = { pain: true, vessel: true, deep: true, peak: true };
      saveAll(); renderAll(); syncVars(S.armed);
      toast('已全选全部 4 项极限支配子项');
    });
    $('#btn-heavy-imprint').addEventListener('click', function () {
      S.tab = 'imprint'; renderAll();
    });
    $('#sw-explicit').addEventListener('click', function () {
      S.explicit = !S.explicit; saveAll(); renderAll(); syncVars(S.armed);
    });
    $('#sw-chatfx').addEventListener('click', function () {
      S.chatFx = !S.chatFx; saveAll(); renderConfigMeta();
      if (!S.chatFx) CHAT_FX.clearAll();
    });
    $('#sw-wake-sure').addEventListener('click', function () {
      S.wakeSure = !S.wakeSure; saveAll(); renderAll();
    });
    $('#sw-hijack').addEventListener('click', function () {
      S.hijackFx = !S.hijackFx;
      if (!S.hijackFx) resetHijackState();
      saveAll(); renderAll();
      toast(S.hijackFx ? '已开启反抗按钮劫持演出' : '已关闭反抗劫持演出并复原按钮');
    });
    $('#btn-demo-fx').addEventListener('click', function () {
      S.tab = 'mind'; renderAll(); startCastRitual('now', '盯着屏幕五秒，全部听我摆布');
    });
    $('#sw-heart').addEventListener('click', function () {
      S.extractHeart = !S.extractHeart; saveAll(); renderConfigMeta(); syncVars(S.armed);
    });
    $('#sw-inject').addEventListener('click', function () {
      S.inject = !S.inject; saveAll(); renderConfigMeta();
    });
    $('#sw-antiooc').addEventListener('click', function () {
      S.antiOocGuard = !S.antiOocGuard;
      saveAll(); renderConfigMeta();
      toast(S.antiOocGuard
        ? '已开启防出戏守则（已装配角色卡请点「装配到当前卡」刷新）'
        : '已关闭防出戏守则，避免与外部预设冲突');
    });
    $('#sw-audio').addEventListener('click', function () {
      S.audio = !S.audio; saveAll(); renderConfigMeta();
      if (S.audio) AUD.playChargeTick(3);
    });
    $('#rng-vol').addEventListener('input', function () {
      S.vol = clamp(parseInt(this.value, 10) || 45, 5, 100);
      $('#lbl-vol').textContent = S.vol + '%';
    });
    $('#rng-vol').addEventListener('change', function () { saveAll(); });
    $('#sw-hap').addEventListener('click', function () {
      S.hap = !S.hap; saveAll(); renderConfigMeta(); if (S.hap) HAP.tap(18);
    });
    $('#inp-holder').addEventListener('change', function () {
      S.holder = this.value.trim(); saveAll(); renderHero(); syncVars(S.armed);
    });
    $('#btn-scan-chars').addEventListener('click', function () {
      scanCandidates().then(function (list) {
        if (!list.length) { toast('未扫描到其他角色名'); return; }
        S.holder = list[0]; $('#inp-holder').value = S.holder;
        saveAll(); renderHero(); syncVars(S.armed);
        toast('已识别：' + list.join(' / '));
      });
    });

    $('#btn-copy-snap').addEventListener('click', function () { copyText(stateText(false), '已复制实时快照'); });
    $('#btn-sync-now').addEventListener('click', function () { syncVars(S.armed).then(function () { toast('已同步状态变量'); }); });
    $('#btn-copy-log').addEventListener('click', function () { copyText(LOGS.join('\n'), '已复制诊断日志'); });
    $('#btn-clear-log').addEventListener('click', function () { LOGS = []; log('日志已清空'); });

    /* 弹窗按钮 */
    $('#modal-ok').addEventListener('click', function () {
      var val = $('#modal-name-inp').value.trim();
      var curMode = modalMode;
      if (curMode === 'add_target') {
        var res = addTarget(val);
        if (!res.ok) {
          toast(res.reason === 'limit' ? '最多添加 4 位额外人物（共 5 人）' : '请输入要添加的人物名字');
          return;
        }
        $('#modal-mask').hidden = true;
        var cbAdd = pendingModalAction; pendingModalAction = null;
        modalMode = 'mount';
        toast(res.existed ? ('已切换至「' + res.name + '」') : ('已添加同场目标「' + res.name + '」并切换聚焦'));
        if (cbAdd) cbAdd();
        return;
      }
      S.holder = val;
      $('#modal-mask').hidden = true;
      var cb = pendingModalAction; pendingModalAction = null;
      modalMode = 'mount';
      if (BRIDGE.isTavern && !S.mounted && curMode === 'mount') {
        mountWorldbook().then(function () { if (cb) cb(); });
      } else {
        saveAll(); renderAll(); syncVars(S.armed);
        if (cb) cb();
      }
    });
    $('#modal-name-inp').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') $('#modal-ok').click();
    });
    $('#modal-trial').addEventListener('click', function () {
      S.trial = true;
      $('#modal-mask').hidden = true;
      modalMode = 'mount';
      var cb = pendingModalAction; pendingModalAction = null;
      if (cb) cb();
    });
    $('#modal-cancel').addEventListener('click', function () {
      $('#modal-mask').hidden = true;
      modalMode = 'mount';
      pendingModalAction = null;
    });

    /* 全局窗口尺寸与页签可见性监听（匹配打包脚本 MUST 断言） */
    ONWIN('resize', fitCanvas);
    ONDOC('visibilitychange', function () {
      pageHidden = !!document.hidden;
      if (!pageHidden) { lastFrame = 0; fitCanvas(); }
    });
  }

  /* ---------- 酒馆事件订阅 ---------- */
  function bindTavernEvents() {
    if (!BRIDGE.isTavern) return;
    var eon = pickApi('eventOn'); if (!eon) return;
    try {
      eon('message_received', function () { handleTavernReplyReceived(); });
      eon('generation_ended', function () {
        if (S.generating || S.armed) handleTavernReplyReceived();
      });
      eon('chat_id_changed', function () {
        lastProcessedMsgKey = '';
        cancelCasting(true);
        CHAT_FX.clearAll();
        loadChatSession();
        refreshMountStatus();
        renderAll();
      });
    } catch (e) { log('事件订阅异常：' + e.message); }
  }

  /* ---------- 暴露诊断与销毁接口 ---------- */
  var paintAll = renderAll;
  window.__hypnolink_inner = {
    version: VERSION,
    castDurationMs: CAST_DURATION_MS,
    state: S,
    spells: SPELLS,
    extremeModules: EXTREME_MODULES,
    mindLayers: MIND_LAYERS,
    sceneTemplates: SCENE_TEMPLATES,
    failModes: FAIL_MODES,
    wbEntriesForTavern: wbEntriesForTavern,
    stateText: stateText,
    chatFx: CHAT_FX,
    spellItemTitle: spellItemTitle,
    rollCastResult: rollCastResult,
    applyOutcomeToState: applyOutcomeToState,
    requestToggleHeavy: requestToggleHeavy,
    enableHeavyNow: enableHeavyNow,
    enabledHeavyModules: enabledHeavyModules,
    triggerResistHijack: triggerResistHijack,
    resetHijackState: resetHijackState,
    parseHeartTag: parseHeartTag,
    stripHypnoTag: stripHypnoTag,
    startCastRitual: startCastRitual,
    finishCastNow: finishCastNow,
    cancelCasting: cancelCasting,
    addTarget: addTarget,
    removeTarget: removeTarget,
    selectTarget: selectTarget,
    getTargetList: getTargetList,
    getSelectedTargetInfo: getSelectedTargetInfo,
    isMultiMode: isMultiMode,
    clearAllTargetSlots: clearAllTargetSlots,
    worlds: WORLDS,
    skinCatalog: SKIN_CATALOG,
    skinMgr: SKIN_MGR,
    activeWorldInfo: activeWorldInfo,
    fillTavernInput: fillTavernInput,
    buildCastInputDraft: buildCastInputDraft,
    resolveReplyBannerMode: resolveReplyBannerMode,
    resetSessionState: resetSessionState,
    loadChatSession: loadChatSession,
    logText: function () { return LOGS.join('\n'); },
    disposeInner: function () {
      cancelCasting(true);
      cancelAnimationFrame(rafId);
      HAP.stop();
      AUD.close();
      CHAT_FX.clearAll();
    }
  };

  /* ---------- 启动（保留 readyState 契约锚点兼容 LINK·OS） ---------- */
  function boot() {
    loadAll();
    SKIN_MGR.applyActive();
    var fitSaved = null;
    try { fitSaved = localStorage.getItem(FIT_KEY); } catch (e) {}
    var useFit = fitSaved === null ? (viewport().w < 860) : (fitSaved === '1');
    $('#shell').classList.toggle('fit', useFit);
    bindEvents();
    bindTavernEvents();
    renderAll();
    fitCanvas();
    refreshMountStatus();
    rafId = requestAnimationFrame(drawRings);
    log('HYPNO·LINK v' + VERSION + ' 就绪（' + (BRIDGE.isTavern ? '酒馆助手模式' : '独立离线预览模式') + '）');
  }
  if (document.readyState === 'loading') {
    ONDOC('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
  /* ==================== 同源主逻辑结束 ==================== */

  var POS_KEY = "hypnolink_win_pos", FIT_K = "hypnolink_fit_mode", laying = false;
  function layout() {
    if (!shellEl || laying) return;
    laying = true;
    try {
      var vp = viewport();
      var full = shellEl.classList.contains("fit") || vp.w < 300 || vp.h < 320;
      if (full) {
        shellEl.style.left = "0px"; shellEl.style.top = "0px";
        shellEl.style.width = vp.w + "px"; shellEl.style.height = vp.h + "px";
        shellEl.style.maxHeight = "none"; shellEl.style.borderRadius = "0px";
      } else {
        var w = Math.max(300, Math.min(384, vp.w - 20));
        var h = Math.max(360, Math.min(Math.round(vp.h * 0.82), vp.h - 90, 680));
        shellEl.style.width = w + "px"; shellEl.style.height = h + "px"; shellEl.style.maxHeight = h + "px";
        shellEl.style.borderRadius = "22px"; shellEl.style.boxShadow = "0 24px 70px rgba(0,0,0,.74)";
        var L = Math.max(8, vp.w - w - 18), T = Math.max(8, vp.h - h - 76);
        try {
          var ps = (localStorage.getItem(POS_KEY) || "").split(",");
          if (ps.length === 2 && isFinite(parseFloat(ps[0])) && isFinite(parseFloat(ps[1]))) {
            L = Math.min(Math.max(4, parseFloat(ps[0])), Math.max(4, vp.w - w - 4));
            T = Math.min(Math.max(4, parseFloat(ps[1])), Math.max(4, vp.h - h - 4));
          }
        } catch (e) {}
        shellEl.style.left = L + "px"; shellEl.style.top = T + "px";
      }
      try { WIN.dispatchEvent(new Event("resize")); } catch (e) {}
    } finally { laying = false; }
  }
  var barEl = ROOT.querySelector(".bar");
  if (barEl) {
    barEl.style.cursor = "grab"; barEl.style.touchAction = "none";
    var wd = { on: false, ox: 0, oy: 0 };
    barEl.addEventListener("pointerdown", function (e) {
      if (shellEl.classList.contains("fit") || (e.target && e.target.closest && e.target.closest("button"))) return;
      var r = shellEl.getBoundingClientRect(); wd.on = true; wd.ox = e.clientX - r.left; wd.oy = e.clientY - r.top;
      try { barEl.setPointerCapture(e.pointerId); } catch (err) {}
    });
    barEl.addEventListener("pointermove", function (e) {
      if (!wd.on) return; var vp = viewport();
      var L = Math.min(Math.max(4, e.clientX - wd.ox), Math.max(4, vp.w - shellEl.offsetWidth - 4));
      var T = Math.min(Math.max(4, e.clientY - wd.oy), Math.max(4, vp.h - shellEl.offsetHeight - 4));
      shellEl.style.left = L + "px"; shellEl.style.top = T + "px";
      try { localStorage.setItem(POS_KEY, Math.round(L) + "," + Math.round(T)); } catch (err) {}
    });
    barEl.addEventListener("pointerup", function () { wd.on = false; });
  }
  layout();
  ONWIN("resize", layout);
  var sb = ROOT.querySelector("#btn-size"), sf = ROOT.querySelector("#s-fit");
  if (sb) sb.addEventListener("click", function () { setTimeout(layout, 0); });
  if (sf) sf.addEventListener("click", function () { setTimeout(layout, 0); });

  var btnOff = null;
  var inst = {
    version: "0.8.1", frameWin: window, host: host, root: root, ball: ball, open: open, collapse: collapse, toggle: toggle, syncBallPref: syncBallPref,
    resetLayout: function () { try { localStorage.removeItem(POS_KEY); localStorage.removeItem(FIT_K); } catch (e) {} shellEl.classList.remove("fit"); layout(); return "已复位"; },
    logText: function () { try { return window.__hypnolink_inner.logText(); } catch (e) { return ""; } },
    stop: function () {
      if (stopped) return; stopped = true;
      clearInterval(ballPulse);
      try { if (btnOff) { btnOff(); btnOff = null; } } catch (e) {}
      try { if (window.__hypnolink_inner) window.__hypnolink_inner.disposeInner(); } catch (e) {}
      OFFALL();
      try { if (host && host.parentNode) host.parentNode.removeChild(host); } catch (e) {}
      try { if (ball && ball.parentNode) ball.parentNode.removeChild(ball); } catch (e) {}
      try { if (bStyle && bStyle.parentNode) bStyle.parentNode.removeChild(bStyle); } catch (e) {}
      try { if (WIN.__HYPNOLINK__ === inst) WIN.__HYPNOLINK__ = null; } catch (e) {}
      if (window.__HYPNOLINK__ === inst) window.__HYPNOLINK__ = null;
    }
  };
  window.__HYPNOLINK__ = inst;
  try { WIN.__HYPNOLINK__ = inst; } catch (e) {}

  /* ---------- 注册酒馆助手脚本按钮 ---------- */
  function pickApi(n) {
    try { if (typeof window[n] === "function") return window[n]; } catch (e) {}
    try { if (typeof TavernHelper !== "undefined" && TavernHelper && typeof TavernHelper[n] === "function") return TavernHelper[n].bind(TavernHelper); } catch (e) {}
    try { var p = window.parent; if (p && p !== window && p.TavernHelper && typeof p.TavernHelper[n] === "function") return p.TavernHelper[n].bind(p.TavernHelper); } catch (e) {}
    return null;
  }
  try {
    var rsb = pickApi("replaceScriptButtons"); if (rsb) rsb([{ name: "HYPNO·LINK 催眠仪", visible: true }]);
    var eon = pickApi("eventOn"), erl = pickApi("eventRemoveListener"), gbe = pickApi("getButtonEvent");
    if (eon && gbe) {
      var btnEv = gbe("HYPNO·LINK 催眠仪");
      var btnFn = function () { open(); };
      eon(btnEv, btnFn);
      btnOff = function () { if (erl) erl(btnEv, btnFn); };
    }
  } catch (e) {}

  var bye = function () { inst.stop(); };
  ONWIN("pagehide", bye);
  try { window.addEventListener("unload", bye); } catch (e) {}

  applyOpen();
  try { WIN.__hypnolink_ready = true; } catch (e) {}
  console.log("[HYPNO·LINK] 已挂载到酒馆页面 via " + PAGE.via);
}
try { if (typeof $ === "function") { $(function () { HYPNOLINK_BOOT(); }); } else { HYPNOLINK_BOOT(); } } catch (e) { console.log("[HYPNO·LINK] 启动失败：", e); }
