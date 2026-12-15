/**
 * 工具：HYPNO·LINK v0.6.1 自动化自检（语法 + 构建产物 + 极限支配分项/首次弹窗 + 48 组世界书与防出戏开关 + 意识层次/定向解除遮蔽/反抗劫持/导演模板/正文动效）
 * 运行：node 工具-自检.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const cp = require('child_process');

const DIR = __dirname;
const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');

// 1. 检查内联 <script> 语法
const sStart = html.indexOf('<script>');
const sEnd = html.lastIndexOf('</script>');
if (sStart < 0 || sEnd < sStart) throw new Error('index.html 缺少 <script> 区块');
const inlineJs = html.slice(sStart + '<script>'.length, sEnd);
new vm.Script(inlineJs, { filename: 'index.html:<script>' });
// 检查 HTML 节点 id 无重复 & 满足 LINK·OS 契约锚点
const bodyHtml = html.slice(html.indexOf('<div id="shell"'), sStart);
const idMatches = bodyHtml.match(/\bid="([^"]+)"/g) || [];
const seenIds = new Set();
for (const m of idMatches) {
  const id = m.slice(4, -1);
  if (seenIds.has(id)) throw new Error('index.html 存在重复元素 id: ' + id);
  seenIds.add(id);
}
if (!inlineJs.includes('function th(name) {') || !inlineJs.includes("if (document.readyState === 'loading')")) {
  throw new Error('index.html 缺少 LINK·OS 契约锚点');
}
console.log('[OK] 1/6 index.html 内联脚本语法、唯一 ID 与 LINK·OS 契约锚点校验通过');

// 2. 执行构建并校验生成的 JS 与 JSON
cp.execFileSync(process.execPath, [path.join(DIR, '工具-构建脚本版.js')], { cwd: DIR, stdio: 'inherit' });
const builtJs = fs.readFileSync(path.join(DIR, 'HYPNO-LINK_催眠模拟器.js'), 'utf8');
new vm.Script(builtJs, { filename: 'HYPNO-LINK_催眠模拟器.js' });
const builtJson = JSON.parse(fs.readFileSync(path.join(DIR, 'HYPNO-LINK脚本.json'), 'utf8'));
if (!builtJson.content || builtJson.type !== 'script' || !builtJson.button || !builtJson.button.buttons.length) {
  throw new Error('HYPNO-LINK脚本.json 结构不完整');
}
const FORBIDDEN_TRACES = ['全性向', '重口', '自我催眠', '幸福生活', '超超超', 'EatMore', 'PornHero', '雌堕', '哈基米', '白宴山', '0x0BEY'];
const jsonStr = JSON.stringify(builtJson);
for (const bad of FORBIDDEN_TRACES) {
  if (html.includes(bad) || builtJs.includes(bad) || jsonStr.includes(bad)) {
    throw new Error('源码或构建产物中不应出现违禁或外部痕迹词: ' + bad);
  }
}
if (!builtJs.includes("hd.querySelector('#chat')") || builtJs.includes("ROOT.querySelector('#chat')")) {
  throw new Error('构建脚本误替换了宿主正文 #chat 查询');
}
console.log('[OK] 2/6 脚本构建、JSON 结构与宿主 DOM 隔离校验通过');

// 3. 搭建最小模拟 DOM，加载主脚本并跑 36 组世界书 & 状态快照断言
function mkEl() {
  return {
    style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    addEventListener() {}, removeEventListener() {}, setAttribute() {}, getAttribute() { return ''; },
    appendChild() {}, remove() {}, select() {}, focus() {},
    querySelector() { return mkEl(); }, querySelectorAll() { return []; },
    getBoundingClientRect() { return { width: 380, height: 220, left: 0, top: 0 }; },
    getContext() {
      return {
        setTransform() {}, clearRect() {}, fillRect() {}, strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
        arc() {}, ellipse() {}, quadraticCurveTo() {}, bezierCurveTo() {}, rect() {}, clip() {},
        stroke() {}, fill() {}, fillText() {}, strokeText() {}, measureText() { return { width: 10 }; },
        closePath() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {}, setLineDash() {},
        createRadialGradient() { return { addColorStop() {} }; },
        createLinearGradient() { return { addColorStop() {} }; }
      };
    },
    value: '', textContent: '', innerHTML: '', hidden: false
  };
}
const sandbox = {
  window: {
    innerWidth: 400, innerHeight: 800, devicePixelRatio: 2,
    location: { hash: '' },
    addEventListener() {}, removeEventListener() {}, matchMedia() { return { matches: false }; }
  },
  document: {
    readyState: 'complete', hidden: false,
    body: mkEl(),
    querySelector() { return mkEl(); },
    querySelectorAll() { return []; },
    createElement() { return mkEl(); },
    addEventListener() {}, execCommand() { return true; }
  },
  navigator: { vibrate() {} },
  localStorage: { _m: {}, getItem(k) { return this._m[k] || null; }, setItem(k, v) { this._m[k] = String(v); }, removeItem(k) { delete this._m[k]; } },
  performance: { now: () => Date.now() },
  requestAnimationFrame: () => 0,
  cancelAnimationFrame() {},
  setInterval: () => 1,
  clearInterval() {},
  setTimeout: () => 1,
  clearTimeout() {},
  console: { log() {}, error: console.error }
};
sandbox.window.parent = sandbox.window;
vm.runInNewContext(inlineJs, sandbox);

const api = sandbox.window.__hypnolink_inner;
if (!api || typeof api.wbEntriesForTavern !== 'function' || typeof api.stateText !== 'function') {
  throw new Error('未能获取到 __hypnolink_inner 诊断接口');
}

// 校验 v0.6.1+ 冷启动默认值 & 首次开启确认弹窗流 & 4 项子开关精确隔离
if (api.state.successRate !== 75) {
  throw new Error('默认施术成功率应为 75%，实际: ' + api.state.successRate);
}
if (api.state.heavy !== false || api.state.heavyNoticeAck !== false) {
  throw new Error('「极限支配与改造」默认应关闭且未确认首次提示');
}
if (!Array.isArray(api.extremeModules) || api.extremeModules.length !== 4) {
  throw new Error('极限支配与改造子项数量应为 4');
}
for (const m of api.extremeModules) {
  if (api.state.heavyOpts[m.id] !== true) throw new Error('子项默认应全勾: ' + m.id);
}
// 首次点开关应仅弹出注意说明窗，不直接开启
if (api.requestToggleHeavy() !== 'modal' || api.state.heavy !== false) {
  throw new Error('首次点击「极限支配与改造」应先弹注意说明窗而非直接打开');
}
// 确认弹窗后开启并记住，再关闭、二次开启直接展开不再弹窗
api.enableHeavyNow();
if (!api.state.heavy || !api.state.heavyNoticeAck || api.enabledHeavyModules().length !== 4) {
  throw new Error('确认弹窗后未正确开启「极限支配与改造」');
}
if (api.requestToggleHeavy() !== 'closed' || api.state.heavy !== false) {
  throw new Error('关闭「极限支配与改造」失败');
}
if (api.requestToggleHeavy() !== 'opened' || api.state.heavy !== true) {
  throw new Error('已确认过提示后二次开启应直接展开不再弹窗');
}
// 校验分项屏蔽：关闭 vessel & deep 后，快照与世界书必须明确允许已勾项并禁止未勾项，且同步隐藏对应暗示规则
api.state.heavyOpts.vessel = false;
api.state.heavyOpts.deep = false;
api.state.rewrites.forEach(r => { if (r.id === 'r_ves' || r.id === 'r_pain') r.on = true; });
api.state.spell = 'rewrite';
const partialSnap = api.stateText(false, api.rollCastResult('rewrite', '', 1));
const partialWb = api.wbEntriesForTavern().map(e => e.content).join('\n');
if (!partialSnap.includes('自选 2/4') || !partialSnap.includes('痛觉快感化') || !partialSnap.includes('手动屏蔽') || !partialSnap.includes('后庭与深处开发')) {
  throw new Error('分项屏蔽时实时快照允许/禁止清单生成异常');
}
if (partialSnap.includes('【专属泄欲器皿认知】')) {
  throw new Error('已屏蔽 vessel 子项后仍泄漏了专属泄欲器皿认知规则');
}
if (!partialWb.includes('自选 2/4') || !partialWb.includes('严禁擅自出现已屏蔽子项')) {
  throw new Error('分项屏蔽时世界书策略文本生成异常');
}
// 复位 4 子项全选，继续 48 组矩阵测试
api.state.heavyOpts = { pain: true, vessel: true, deep: true, peak: true };
api.state.rewrites.forEach(r => { if (r.id === 'r_ves' || r.id === 'r_pain') r.on = false; });

const targets = ['char', 'user'];
const bodies = ['any', 'female', 'male', 'futa'];
const modes = [
  { name: 'SFW', nsfw: false, heavy: false, explicit: true },
  { name: 'NSFW-忍耐', nsfw: true, heavy: false, explicit: false },
  { name: 'NSFW-常规', nsfw: true, heavy: false, explicit: true },
  { name: 'NSFW-极限支配', nsfw: true, heavy: true, explicit: true }
];

let combos = 0;
for (const tg of targets) {
  for (const bd of bodies) {
    for (const md of modes) {
      api.state.target = tg;
      api.state.body = bd;
      api.state.nsfw = md.nsfw;
      api.state.heavy = md.heavy;
      api.state.explicit = md.explicit;
      api.state.spell = 'rewrite';
      api.state.successRate = 75;
      api.state.antiOocGuard = false;
      api.state.lastOutcome = api.rollCastResult('rewrite', '', 10);
      const wbOff = api.wbEntriesForTavern();
      if (!Array.isArray(wbOff) || wbOff.length !== 6) throw new Error('防出戏关闭时世界书条目数应为 6，实际: ' + wbOff.length);
      if (wbOff.some(e => e.uid === 9107)) throw new Error('防出戏关闭时不应输出 9107 条目');
      api.state.antiOocGuard = true;
      const wb = api.wbEntriesForTavern();
      if (!Array.isArray(wb) || wb.length !== 7) throw new Error('防出戏开启时世界书条目数应为 7，实际: ' + wb.length);
      if (!wb.some(e => e.uid === 9107 && e.content.includes('沉浸叙事与文风净化'))) {
        throw new Error('防出戏开启时缺少 9107 守则内容');
      }
      const total = wb.reduce((a, b) => a + b.content.length, 0);
      if (total < 600 || total > 3800) throw new Error('世界书字数超出精简目标: ' + total);
      if (!wb.every(e => e.extra && e.extra.hypnolink_managed === api.version)) {
        throw new Error('世界书缺少 hypnolink_managed 安全标记');
      }
      const allWbText = wb.map(e => e.content).join('\n');
      if (!allWbText.includes('严格遵循角色卡原设性别')) throw new Error('世界书缺少性别与关系适配声明');
      if (!allWbText.includes('保留角色主体性与性格底色')) throw new Error('世界书缺少防木偶化角色底色护栏');
      if (allWbText.includes('全性向')) throw new Error('世界书不应出现字面禁忌词');
      const snap = api.stateText(false);
      if (!snap.includes('HYPNO·LINK') || !snap.includes('实时场景') || !snap.includes('角色底色护栏')) {
        throw new Error('状态快照缺少核心锚点或防木偶化护栏');
      }
      if (tg === 'char' && !snap.includes('催眠操控权在【玩家】手里')) throw new Error('char 归属锚点缺失');
      if (tg === 'user' && !snap.includes('受术者是【玩家】')) throw new Error('user 归属锚点缺失');
      if (!md.nsfw) {
        if (!snap.includes('SFW 纯心理催眠')) throw new Error('SFW 禁令缺失');
        if (snap.includes('肉便器') || snap.includes('潮吹') || snap.includes('淫靡浸染')) {
          throw new Error('SFW 模式下泄漏了 NSFW/极限支配词条');
        }
      } else if (!md.explicit) {
        if (!snap.includes('表面如常忍耐档')) throw new Error('忍耐档禁令缺失');
      } else if (!md.heavy) {
        if (!snap.includes('极限支配已关') || snap.includes('【专属泄欲器皿认知】')) {
          throw new Error('极限支配关闭时未正确过滤高阶词条');
        }
      } else {
        if (!snap.includes('极限支配与改造（全项解锁）')) throw new Error('极限支配全项解锁锚点缺失');
      }
      combos++;
    }
  }
}
console.log('[OK] 3/6 全部 ' + combos + ' 组生理适配 × NSFW/极限支配分项/忍耐开关组合断言通过');

// 4. 验证护眼分层双画布、5 秒施术时长与单主题纯净度
if (html.includes('data-theme="watch"') || html.includes('data-theme="clinic"') || html.includes('theme-bar')) {
  throw new Error('index.html 仍残留旧多主题代码');
}
if (html.includes('全性向')) {
  throw new Error('index.html 仍残留字面禁忌词');
}
if (!html.includes('id="full-cv"') || !html.includes('id="mini-cv"') || !html.includes('id="core-medallion"') || !html.includes('id="hero-prog"')) {
  throw new Error('index.html 缺少双画布或 5 秒读条视觉节点');
}
for (const nid of ['ignore-subbar', 'layer-box', 'scene-templates', 'sw-hijack', 'sw-antiooc', 'heavy-drawer', 'heavy-opts-list', 'heavy-modal-mask', 'heavy-modal-ok', 'heavy-modal-cancel', 'subject-deck', 'btn-add-target', 'btn-toggle-group', 'target-chips-row', 'group-roll-bar', 'other-active-bar', 'btn-clear-all-targets', 'btn-rescue-target', 'skin-pack-style', 'btn-world-jump', 'world-skin-panel', 'world-chips', 'skin-pack-list', 'btn-intro-open', 'intro-modal-mask', 'intro-draft-inp']) {
  if (!html.includes('id="' + nid + '"')) throw new Error('index.html 缺少 v0.6.x~v0.8.x 新增节点: #' + nid);
}
const secConsole = html.slice(html.indexOf('id="v-console"'), html.indexOf('id="v-imprint"'));
const secConfig = html.slice(html.indexOf('id="v-config"'), html.indexOf('<footer class="dock">'));
if (secConsole.includes('id="rate-panel"') || !secConfig.includes('id="rate-panel"')) {
  throw new Error('施术成功率面板 #rate-panel 应位于设置页 #v-config 而非施术页 #v-console');
}
if (html.includes('data-tgt="self"')) {
  throw new Error('index.html 不应再包含自我催眠切换按钮');
}
if (api.castDurationMs !== 5000) {
  throw new Error('施术动效时长应为 5000ms，实际: ' + api.castDurationMs);
}
console.log('[OK] 4/6 护眼分层双画布、5 秒施术时长与 v0.6.3 两段切换/设置页布局校验通过');

// 5. 验证 8 种差异化催眠术式、可调成功率、4 种失败后果分支、心声剥离与正文动效横幅
api.state.nsfw = true; api.state.heavy = true; api.state.explicit = true; api.state.target = 'char';
api.state.activeEffects = []; api.state.frozen = false;

if (!Array.isArray(api.spells) || api.spells.length !== 8) {
  throw new Error('催眠术式数量异常: ' + (api.spells && api.spells.length));
}
const effectSet = new Set(api.spells.map(sp => sp.nsfwEffect));
if (effectSet.size !== 8) throw new Error('不同催眠术式应具备各自独立效果');

// 校验成功率边界（100% 必成 / 0% 必败 / 50% 临界判定）
api.state.successRate = 100;
if (!api.rollCastResult('obey', '', 100).ok) throw new Error('100% 成功率判定异常');
api.state.successRate = 0;
if (api.rollCastResult('obey', '', 1).ok) throw new Error('0% 成功率判定异常');
api.state.successRate = 50;
if (!api.rollCastResult('obey', '', 50).ok || api.rollCastResult('obey', '', 51).ok) {
  throw new Error('50% 成功率临界判定异常');
}

// 校验 4 种失败后果（自动分级 + 手动锁定）
api.state.failMode = 'auto';
api.state.successRate = 20;
const fWeird = api.rollCastResult('ignore', '', 32);
const fUnknown = api.rollCastResult('ignore', '', 55);
const fCaught = api.rollCastResult('ignore', '', 80);
const fBack = api.rollCastResult('ignore', '', 98);
if (fWeird.failId !== 'weird' || fUnknown.failId !== 'unknown' || fCaught.failId !== 'caught' || fBack.failId !== 'backfire') {
  throw new Error('自动分级失败后果映射异常: ' + [fWeird.failId, fUnknown.failId, fCaught.failId, fBack.failId].join(','));
}
for (const fm of ['weird', 'unknown', 'caught', 'backfire']) {
  api.state.failMode = fm;
  const fLocked = api.rollCastResult('rewrite', '', 99);
  if (fLocked.ok || fLocked.failId !== fm || !fLocked.failPrompt) {
    throw new Error('手动锁定失败分支失败: ' + fm);
  }
  const failSnap = api.stateText(false, fLocked);
  if (!failSnap.includes('✕ 催眠失败') || !failSnap.includes(fLocked.failName)) {
    throw new Error('失败状态快照缺少失败分支指令: ' + fm);
  }
}

// 校验 5 秒施术流程：启动 -> 成功落位 -> 失败不入生效槽 -> 唤醒清空
api.state.successRate = 80; api.state.failMode = 'caught';
api.startCastRitual('arm', '立刻听命', 'obey', true);
if (!api.state.casting) throw new Error('启动施术未进入 casting 读条态');
api.finishCastNow(15);
if (api.state.casting || !api.state.armed || api.state.activeEffects.length !== 1 || api.state.activeEffects[0].id !== 'obey') {
  throw new Error('施术成功落位或挂载状态异常');
}
api.startCastRitual('arm', '', 'ignore', true);
api.finishCastNow(95);
if (api.state.lastOutcome.ok || api.state.lastOutcome.failId !== 'caught' || api.state.activeEffects.length !== 1) {
  throw new Error('施术失败时不应写入生效槽，且应记录当场抓包失败分支');
}
api.startCastRitual('arm', '', 'wake', true);
api.finishCastNow(99); // wakeSure=true 应 100% 必成
if (!api.state.lastOutcome.ok || api.state.activeEffects.length !== 0) {
  throw new Error('唤醒解除必成或清空生效槽异常');
}

// 校验心声提取与标签剥离
const rawTxt = '正文表现。\n<HYPNO>心声=糟了，居然当场被抓包了</HYPNO>';
if (api.parseHeartTag(rawTxt) !== '糟了，居然当场被抓包了' || api.stripHypnoTag(rawTxt) !== '正文表现。') {
  throw new Error('心声标签提取或剥离异常');
}

// 校验 v0.6.0 新增：受术意识层次（3 档差异化体感）
if (!Array.isArray(api.mindLayers) || api.mindLayers.length !== 4) {
  throw new Error('受术意识层次档位数异常');
}
api.state.successRate = 100;
for (const lid of ['body', 'cognition', 'blind']) {
  api.state.mindLayer = lid;
  const rLayer = api.rollCastResult('obey', '', 1);
  const sLayer = api.stateText(false, rLayer);
  if (!rLayer.ok || rLayer.mindLayer !== lid || !rLayer.mindLayerPrompt || !sLayer.includes(rLayer.mindLayerName)) {
    throw new Error('受术意识层次注入异常: ' + lid);
  }
}
api.state.mindLayer = 'auto';

// 校验 v0.6.0 新增：认知蒙蔽 -> 定向解除遮蔽（单点破口不覆盖主催眠）
api.state.activeEffects = [{ id: 'obey', label: '♛ 绝对服从', desc: '', time: '00:00:00' }];
api.state.ignoreMode = 'expose';
api.state.exposeTarget = '推门进来的班长';
const rExpose = api.rollCastResult('ignore', '', 1);
if (!rExpose.ok || !rExpose.effectDetail.includes('推门进来的班长') || !rExpose.label.includes('解除遮蔽')) {
  throw new Error('定向解除遮蔽效果生成异常');
}
api.applyOutcomeToState(rExpose);
if (!api.state.activeEffects.some(e => e.id === 'obey') || !api.state.activeEffects.some(e => e.id === 'expose')) {
  throw new Error('定向解除遮蔽不应清除既有主催眠，应追加 expose 槽位');
}
api.state.ignoreMode = 'mask';
api.state.exposeTarget = '';

// 校验 v0.6.0 新增：场景导演快捷模板完整性
if (!Array.isArray(api.sceneTemplates) || api.sceneTemplates.length < 6) {
  throw new Error('场景导演快捷模板数量不足');
}
const spellIds = new Set(api.spells.map(sp => sp.id));
for (const tpl of api.sceneTemplates) {
  if (!spellIds.has(tpl.spell) || !tpl.sfw || !tpl.nsfw) {
    throw new Error('场景导演模板配置不完整: ' + tpl.id);
  }
}

// 校验 v0.6.0 新增：「TA 催眠你」反抗按钮劫持（2 次挣扎触发劫持，唤醒即恢复）
api.state.target = 'user';
api.state.hijackFx = true;
api.resetHijackState();
api.state.activeEffects = [{ id: 'obey', label: '♛ 绝对服从', desc: '', time: '00:00:00' }];
if (!api.triggerResistHijack('beg') || api.state.hijacked || api.state.hijackStep !== 1) {
  throw new Error('反抗劫持第 1 步状态异常');
}
if (!api.triggerResistHijack('beg') || !api.state.hijacked) {
  throw new Error('反抗劫持第 2 步未正确接管按钮');
}
api.startCastRitual('arm', '', 'wake', true);
api.finishCastNow(1);
if (api.state.hijacked || api.state.hijackStep !== 0 || api.state.activeEffects.length !== 0) {
  throw new Error('唤醒解除后应立即复原反抗劫持状态');
}
api.state.target = 'char';

// 校验正文动效横幅 3 态（5 秒启动中 / 成功 / 失败）
const fxCast = api.chatFx.buildCardHtml({ phase: 'casting', label: '✦ 常识改写', pct: 40, remainSec: 3.0 });
if (!fxCast.includes('启动中') || !fxCast.includes('3.0s') || !fxCast.includes('is-live')) {
  throw new Error('正文动效横幅（5秒启动中）渲染异常');
}
const fxOk = api.chatFx.buildCardHtml({ phase: 'success', outcome: api.rollCastResult('obey', '', 1) });
if (!fxOk.includes('催眠成功') || !fxOk.includes('is-success')) {
  throw new Error('正文动效横幅（成功态）渲染异常');
}
const fxFail = api.chatFx.buildCardHtml({ phase: 'fail', outcome: fCaught });
if (!fxFail.includes('催眠失败') || !fxFail.includes('is-fail') || !fxFail.includes('当场抓包是你')) {
  throw new Error('正文动效横幅（失败态）渲染异常');
}

// 校验 v0.7.0 新增：轻量多人分槽隔离 + 群体逐人独立判定（漏网之鱼）+ 群体一键唤醒
api.clearAllTargetSlots();
api.state.multiTargets = [];
api.state.selectedTargetId = 'primary';
api.state.holder = '林晚';
if (api.isMultiMode()) throw new Error('默认单人模式不应误判为多人模式');
const add1 = api.addTarget('室友小陈');
const add2 = api.addTarget('学妹苏苏');
if (!add1.ok || !add2.ok || !api.isMultiMode() || api.getTargetList().length !== 3) {
  throw new Error('多人目标添加或名单数量异常');
}
// 分别对主目标(林晚)施放绝对服从、对室友小陈施放时间停止，验证分槽完全隔离
api.selectTarget('primary');
api.state.successRate = 100;
api.applyOutcomeToState(api.rollCastResult('obey', '', 1));
api.selectTarget(add1.id);
api.applyOutcomeToState(api.rollCastResult('freeze', '', 1));
const listAfterIso = api.getTargetList();
if (listAfterIso[0].slot.activeEffects.length !== 1 || listAfterIso[0].slot.frozen) {
  throw new Error('主目标分槽状态被串台污染');
}
if (listAfterIso[1].slot.activeEffects.length !== 1 || !listAfterIso[1].slot.frozen) {
  throw new Error('第二目标时间停止分槽状态异常');
}
if (listAfterIso[2].slot.activeEffects.length !== 0 || listAfterIso[2].slot.frozen) {
  throw new Error('未施术的第三目标应保持清醒空槽');
}
// 切到「在场全员」执行逐人独立判定（60%成功率，骰点 [10, 20, 92] -> 2人命中 + 学妹苏苏漏网抓包）
api.selectTarget('all');
api.state.groupRollMode = 'each';
api.state.successRate = 60;
api.state.failMode = 'caught';
const gPartial = api.rollCastResult('rewrite', '', [10, 20, 92]);
if (!gPartial.ok || !gPartial.partial || gPartial.groupOkCount !== 2 || gPartial.groupTotal !== 3) {
  throw new Error('群体逐人独立判定（部分命中漏网之鱼）结果异常');
}
api.applyOutcomeToState(gPartial);
if (!listAfterIso[0].slot.activeEffects.some(e => e.id === 'rewrite') ||
    !listAfterIso[1].slot.activeEffects.some(e => e.id === 'rewrite') ||
    listAfterIso[2].slot.activeEffects.some(e => e.id === 'rewrite')) {
  throw new Error('群体部分命中写槽隔离失败（漏网者不应写入生效槽）');
}
if (!listAfterIso[2].slot.lastOutcome || listAfterIso[2].slot.lastOutcome.ok || listAfterIso[2].slot.lastOutcome.failId !== 'caught') {
  throw new Error('漏网者未正确记录独立失败分支');
}
const gSnap = api.stateText(false, gPartial);
if (!gSnap.includes('漏网未中招名单') || !gSnap.includes('【同场分人持续催眠状态总览】') || !gSnap.includes('【学妹苏苏】')) {
  throw new Error('多人群体快照缺少分人总览或漏网反差指令');
}
const fxPartial = api.chatFx.buildCardHtml({ phase: 'success', outcome: gPartial });
if (!fxPartial.includes('is-partial') || !fxPartial.includes('部分命中') || !fxPartial.includes('漏网 1 人')) {
  throw new Error('正文动效横幅（群体部分命中态）渲染异常');
}
// 群体统一唤醒应清空全员槽位，移除多余目标后无缝恢复单人模式
api.state.groupRollMode = 'unified';
api.applyOutcomeToState(api.rollCastResult('wake', '', 1));
if (listAfterIso.some(m => m.slot.activeEffects.length > 0 || m.slot.frozen)) {
  throw new Error('群体唤醒未能清空全部成员状态');
}
api.removeTarget(add1.id);
api.removeTarget(add2.id);
api.selectTarget('primary');
if (api.isMultiMode()) throw new Error('移除额外目标后未能恢复极简单人模式');

// 校验 v0.8.0 新增：省 Token 动态世界观介质、防主从冲突世界书、剧情引入防抢跑、输入框回填与三套按需皮肤包
const wbCheck = api.wbEntriesForTavern();
const wbChars = wbCheck.reduce((a, b) => a + b.content.length, 0);
if (wbChars > 2400) throw new Error('世界书总字数超标（应严控节省 Token <= 2400 字），实际: ' + wbChars);
const wbJoined = wbCheck.map(e => e.content).join('\n');
if (!wbJoined.includes('剧情引入前戏') || !wbJoined.includes('严禁出现手机、屏幕、APP')) {
  throw new Error('世界书缺少 v0.8.0 动态世界观或剧情引入防抢跑守则');
}
api.state.worldId = 'ancient';
api.state.target = 'char';
api.state.failMode = 'caught';
api.state.successRate = 0;
const ancFail = api.rollCastResult('obey', '', 90);
if (ancFail.failPrompt.includes('手机') || !ancFail.failPrompt.includes('青玉铜镜')) {
  throw new Error('古代世界观失败抓包提示仍泄漏现代手机词或未替换古镜介质');
}
api.state.target = 'user';
api.state.introPending = true;
api.state.introNote = '睡前从衣袖滑落蚀心青玉古镜';
const introSnap = api.stateText(false);
if (!introSnap.includes('📖 剧情引入前戏') || !introSnap.includes('归属于【林晚】') || !introSnap.includes('严禁提前发动催眠')) {
  throw new Error('剧情引入防抢跑快照或 TA 持有者归属裁决异常');
}
api.state.introPending = false;
api.state.introNote = '';
const draftStr = api.buildCastInputDraft(ancFail);
if (!draftStr.includes('蚀心青玉古镜')) throw new Error('填入酒馆输入框草稿未同步当前世界观介质');
api.state.worldId = 'modern';
api.state.target = 'char';

// 校验 themes/ 下三套按需扩展皮肤包（JSON / CSS作用域 / ES5 Canvas / 4态SVG / 体积 / 卸载释放空间）
for (const sid of ['ancient', 'fantasy', 'cyber']) {
  const spath = path.join(DIR, 'themes', 'theme-' + sid + '.json');
  if (!fs.existsSync(spath)) throw new Error('缺少扩展皮肤包: ' + spath);
  const raw = fs.readFileSync(spath, 'utf8');
  for (const bad of FORBIDDEN_TRACES) {
    if (raw.includes(bad)) throw new Error('皮肤包包含禁忌词(' + sid + '): ' + bad);
  }
  const pack = JSON.parse(raw);
  if (pack.id !== sid || !pack.css || !pack.css.includes('#shell[data-skin="' + sid + '"]') || !pack.canvasScript) {
    throw new Error('皮肤包结构或作用域校验失败: ' + sid);
  }
  for (const stKey of ['idle', 'casting', 'success', 'fail']) {
    if (!pack.medallionSvg || !pack.medallionSvg[stKey] || !pack.medallionSvg[stKey].includes('<svg')) {
      throw new Error('皮肤包缺少四态矢量徽章(' + sid + '.' + stKey + ')');
    }
  }
  const fn = new Function('ctx', 'w', 'h', 'st', pack.canvasScript);
  fn(mkEl().getContext(), 360, 180, {
    cx: 100, cy: 90, phase: 0.3, dt: 0.016, ts: 1200, useFull: false,
    isUser: false, frozen: false, casting: true, castProgress: 0.5, castBurst: 0.4,
    isFail: false, isPartial: false, isSuccess: false
  });
  api.skinMgr.installPackObject(pack);
  if (!api.skinMgr.isInstalled(sid) || api.skinMgr.packBytes(sid) <= 0) {
    throw new Error('皮肤包写入 localStorage 或体积统计失败: ' + sid);
  }
  api.skinMgr.uninstall(sid);
  if (api.skinMgr.isInstalled(sid)) throw new Error('皮肤包卸载未能释放本地空间: ' + sid);
}

// 校验 v0.8.1 新增：未启动/新开聊天/剧情引入回合绝不误贴横幅，仅启动施术后显示对应状态
const fakeOkOut = api.rollCastResult('obey', '', 1);
if (api.resolveReplyBannerMode({ hadArmed: false, hadIntro: false, wasGenerating: false, round: 0, activeCount: 0, outcome: fakeOkOut, mounted: false, trial: false }) !== '') {
  throw new Error('未在本局启动或施术时不应挂载正文横幅');
}
if (api.resolveReplyBannerMode({ hadArmed: true, hadIntro: true, wasGenerating: false, round: 0, activeCount: 0, outcome: fakeOkOut, mounted: true, trial: false }) !== '') {
  throw new Error('剧情引入（暂不催眠）回合不应挂载催眠成功横幅');
}
if (api.resolveReplyBannerMode({ hadArmed: true, hadIntro: false, wasGenerating: false, round: 1, activeCount: 1, outcome: fakeOkOut, mounted: true, trial: false }) !== 'live') {
  throw new Error('正式施术触发回合应挂载完整 live 横幅');
}
if (api.resolveReplyBannerMode({ hadArmed: false, hadIntro: false, wasGenerating: false, round: 1, activeCount: 1, outcome: fakeOkOut, mounted: true, trial: false }) !== 'ongoing') {
  throw new Error('本局已启动且仍有生效催眠时后续回合应挂载精简 ongoing 状态条');
}
api.resetSessionState();
if (api.state.round !== 0 || api.state.activeEffects.length !== 0 || api.state.lastOutcome !== null) {
  throw new Error('切换聊天重置会话状态失败');
}

console.log('[OK] 5/6 8 术式、意识层次、多人分槽、动态世界观、剧情引入、输入框草稿、按聊天隔离防误贴横幅与 3 套扩展皮肤包断言全部通过');

// 6. 校验热更新分发三件套（version.txt + dist/HYPNO-LINK-<ver>.js + selfUpdate 引擎）与开源许可文件
const verTxt = fs.readFileSync(path.join(DIR, 'version.txt'), 'utf8').trim();
if (verTxt !== api.version) {
  throw new Error('version.txt 与 index.html 版本号不一致: ' + verTxt + ' vs ' + api.version);
}
const distFile = path.join(DIR, 'dist', 'HYPNO-LINK-' + api.version + '.js');
if (!fs.existsSync(distFile)) {
  throw new Error('缺少发版版本化脚本: ' + distFile);
}
const distJs = fs.readFileSync(distFile, 'utf8');
if (distJs !== builtJs) {
  throw new Error('dist 版本化本体与本地 HYPNO-LINK_催眠模拟器.js 内容不一致');
}
new vm.Script(distJs, { filename: path.basename(distFile) });
for (const anchor of [
  'fJForever/HYPNO-LINK@main/version.txt',
  'fJForever/HYPNO-LINK/main/version.txt',
  'fJForever/HYPNO-LINK@main/dist/',
  'function selfUpdate()',
  'updateScriptTreesWith',
  'function HYPNOLINK_BOOT'
]) {
  if (!distJs.includes(anchor)) throw new Error('热更新自更新模块缺少关键锚点: ' + anchor);
}
for (const licFile of ['LICENSE', 'LICENSE.md']) {
  const lp = path.join(DIR, licFile);
  if (!fs.existsSync(lp)) throw new Error('缺少许可文件: ' + licFile);
  const lc = fs.readFileSync(lp, 'utf8');
  if (!lc.includes('Copyright (c) 2026 fJForever') || !lc.includes('禁止')) {
    throw new Error('许可文件缺少作者署名或禁止条款: ' + licFile);
  }
}
console.log('[OK] 6/6 热更新分发三件套（version.txt / dist / selfUpdate）与双许可文件校验通过');
console.log('ALL CHECKS PASSED!');
