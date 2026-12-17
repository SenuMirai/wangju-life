/* v0.9 增长桥接层：在由原版单文件派生的 play.html 顶层运行。
   1) 只消费官方事件总线 window.WDLS_ANALYTICS / wdls:event，不写游戏内部状态；
   2) 原生 ?seed= 应战卡、分享链接、系统分享、同编号再开、PWA 由 v0.9 自己负责；
   3) 外层只补：带来源参数的挑战链接复制、本地事件收纳、读取仪表盘；不接管任何游戏按钮。 */
(function () {
  'use strict';
  var G = window.WJGrowth;
  if (!G) return;

  var params = G.allowedParams();
  var requestedSeed = params.seed || '';
  var PHASE_LABELS = { gender: '定下模样', talents: '抽三样天赋', allocate: '分二十点底子', playing: '正在过这一生', ended: '这一生已写完' };
  var NATIVE_EVENTS = { app_open: 1, run_start: 1, first_year: 1, life_complete: 1, poster_open: 1, poster_save: 1, share_copy: 1, share_native: 1, daily_click: 1, challenge_accept: 1, challenge_same: 1, contact_open: 1, sponsor_open: 1 };

  // 仅注入本地增长层自己的界面，样式全部走 .wjg- 前缀（bridge.css）。
  var markup = [
    '<button type="button" class="wjg-fab" id="growth-fab" aria-haspopup="dialog" aria-controls="growth-drawer">',
    '<span class="wjg-fab-dot" aria-hidden="true"></span><span class="wjg-fab-full">增长层 · 本地演示</span><span class="wjg-fab-short">增长层</span></button>',
    '<div class="wjg-notice" id="growth-notice" role="status" aria-live="polite"><span id="growth-notice-text"></span>',
    '<button type="button" class="wjg-notice-close" id="growth-notice-close" aria-label="关闭提示">×</button></div>',
    '<dialog class="wjg-dialog" id="growth-drawer" aria-labelledby="drawer-title"><div class="wjg-drawer-inner">',
    '<header class="wjg-drawer-head"><div><p class="wjg-kicker">GROWTH BRIDGE · v0.9 · LOCAL ONLY</p><h2 id="drawer-title">挑战链接与本地数据</h2></div>',
    '<button type="button" class="wjg-drawer-close" id="drawer-close" aria-label="关闭增长层面板">×</button></header>',
    '<div class="wjg-drawer-body">',
    "<details class=\"wjg-changelog\" id=\"growth-changelog\"><summary><span class=\"wjg-cl-icon\" aria-hidden=\"true\">▸</span><b>更新日志</b><small>点开看每次版本更新 · 共 22 版</small></summary><ol class=\"wjg-cl-list\"><li><b>v2.6.2</b><span>五维顺口：悟性改名才智、心性改名心态、机遇改名幸运；属性字、评价、事件描述与100字攻略统一，新玩家更容易懂。</span></li><li><b>v2.6.1</b><span>把幸运属性的显示名统一为中性的「机遇」，状态评价换成小确幸、欧气满满等游戏化说法，与首页攻略卡一致。</span></li><li><b>v2.6.0</b><span>一眼会玩：主菜单去掉命理联想词，改成能看懂五维作用、玩家主动权与金手指绝活的100字玩法卡；增长层日志同步收录本版。</span></li><li><b>v2.5.0</b><span>万象小纸条：主菜单三栏介绍换成萌趣玩法攻略卡；增长层新增可展开的逐版本更新日志。</span></li><li><b>v2.4.0</b><span>万象自流：融合不再强制占位，后续选择可反转路线，属性解锁精通做法，完整融合结局需年龄与评级撑得起。</span></li><li><b>v2.3.0</b><span>万界合章：全部77对主辅组合拥有专属起点、三条路线、后续抉择和专属收束，不再只有宫斗×修仙。</span></li><li><b>v2.2.0</b><span>两界相融：460条融合衔接、每条新岔路增加阴暗选项、12条真实霉运；大肥鱼改为蓝色鲸鱼AI女仆。</span></li><li><b>v2.1.0</b><span>改命：时空权能可回溯或跳至下一节点；推演、先知类金手指可提前看见选项的未来回响。</span></li><li><b>v2.0.0</b><span>万象续章：新增综漫；31题材、40件命外之物，大量新事件、长线因果回响与新的题材岔路。</span></li><li><b>v1.1.0</b><span>扫码成局：人生战报底部自动生成带本局编号的应战二维码。</span></li><li><b>v1.0.1</b><span>长按稳定：手机正文禁止选字和系统菜单；触摸被打断后手势也能恢复。</span></li><li><b>v1.0.0</b><span>掌心顺滑：三位数年龄不再裁切，稳定滚动防抽动，长按自动流逝、右滑提速，底部常驻完整状态坞。</span></li><li><b>v0.9.0</b><span>署名与打赏：页脚与关于页署名千宇·未来；新增关于、联系邮箱与自愿赞赏支持。</span></li><li><b>v0.8.1</b><span>补丁：长局海报不再压挑战编号，结算页旧版同编号再战按钮真的能再开一局。</span></li><li><b>v0.8.0</b><span>链接成真：同编号应战深链、手机原生分享、本地漏斗事件、PWA安装与离线。</span></li><li><b>v0.7.0</b><span>命运出圈：可保存的720×1080人生战报、今日同命、同编号再战、归档收藏与成就。</span></li><li><b>v0.6.0</b><span>终局万象：SS/SSS与题材专属结局、更多转机、最后一幕与终局判定、更温暖清晰的结算报告。</span></li><li><b>v0.5.0</b><span>新世界：武侠、御兽、美食加入；大肥鱼等新转机与四世界出身签，百味人生开席。</span></li><li><b>v0.4.0</b><span>转生去真异世：七档天赋与史诗/传说/神话、死亡叙事与寿终先兆，更多结局可能。</span></li><li><b>v0.3.0</b><span>爽文篇：三拍主线、辅线前兆与余波、长命卷；命外之物开始拥有专属剧情与更丰富岔路。</span></li><li><b>v0.2.0</b><span>隐藏题材、寿元不可见、性别与事件更贴合；新增末世、第四天灾、游戏降临、穿书等世界，滚动阅读更顺滑。</span></li><li><b>v0.1.0</b><span>梦开始的地方：抽三样天赋、分二十点属性，从零岁一岁一岁看过这一生。</span></li></ol></details>",
    '<dl class="wjg-status"><dt>当前人生</dt><dd id="drawer-seed">尚未开始</dd><dt>进度</dt><dd id="drawer-phase">等待游戏载入</dd><dt>保存范围</dt><dd>仅此浏览器，不上传</dd></dl>',
    '<p class="wjg-lead">v0.9 的游戏首页原生支持“朋友向你发来一场同命挑战”卡片：对方打开链接后，点“应战”才带入编号；有未完成局时会先确认。这里复制的外层链接额外带上活动/来源参数，方便日后接合规统计。</p>',
    '<div class="wjg-link-box" id="drawer-link">先开一局，才能生成属于这一生的挑战链接。</div>',
    '<div class="wjg-actions"><button type="button" class="wjg-btn wjg-btn-primary" id="copy-link-btn" disabled>复制挑战链接</button>',
    
    '<a class="wjg-btn wjg-btn-outline" href="index.html">回到落地页</a></div>',
    '<h3 class="wjg-mini-title">本浏览器里的漏斗</h3>',
    '<ul class="wjg-stats" id="drawer-stats"></ul><ol class="wjg-events" id="drawer-events"></ol>',
    '<p class="wjg-foot">这里没有账号、没有上传表单，也没有第三方统计。v0.9 原生事件由官方事件总线 <code>wdls:event</code> 转存到本机；外层不改游戏源码，也不自动发帖或带你应战。导出的数据仅在你主动操作时保存到本机。</p>',
    '<p class="wjg-foot"><strong>与 v0.9 原生能力的分工：</strong>应战卡、带 URL 分享词、系统分享回退、结算“同编号再开”、页脚署名和关于/联系/赞助弹层都由 v0.9 原生完成；本层不接管任何游戏按钮，只把原生事件转存到本机并补外层归因。</p>',
    '</div></div></dialog>'
  ].join('');
  document.body.insertAdjacentHTML('beforeend', markup);

  var drawer = document.getElementById('growth-drawer');
  var fab = document.getElementById('growth-fab');
  var closeDrawerBtn = document.getElementById('drawer-close');
  var copyBtn = document.getElementById('copy-link-btn');
  var drawerLink = document.getElementById('drawer-link');
  var drawerSeed = document.getElementById('drawer-seed');
  var drawerPhase = document.getElementById('drawer-phase');
  var drawerStats = document.getElementById('drawer-stats');
  var drawerEvents = document.getElementById('drawer-events');
  var notice = document.getElementById('growth-notice');
  var noticeText = document.getElementById('growth-notice-text');
  var noticeClose = document.getElementById('growth-notice-close');
  var noticeTimer = null;
  var lastLink = '';
  var lastSeed = '';

  function showNotice(message) {
    if (!notice || !noticeText) return;
    noticeText.textContent = message;
    notice.classList.add('is-show');
    if (noticeTimer) window.clearTimeout(noticeTimer);
    noticeTimer = window.setTimeout(function () { notice.classList.remove('is-show'); }, 8000);
  }

  function setDrawerLink(seed) {
    if (!seed || !G.isValidSeed(seed)) {
      lastSeed = ''; lastLink = '';
      if (drawerLink) drawerLink.textContent = '先开一局，才能生成属于这一生的挑战链接。';
      if (copyBtn) copyBtn.disabled = true;
      return;
    }
    lastSeed = seed;
    lastLink = G.challengeUrl(seed, { source: 'share', medium: 'challenge_link', campaign: 'same_seed', ref: 'local-demo' });
    if (drawerLink) drawerLink.textContent = lastLink;
    if (copyBtn) copyBtn.disabled = false;
  }

  function refreshSummary() {
    if (!drawerStats) return;
    var summary = G.summarize();
    drawerStats.replaceChildren();
    summary.rows.forEach(function (row) {
      var li = document.createElement('li'); li.textContent = row.label + ' ' + row.count; drawerStats.appendChild(li);
    });
    var events = G.readEvents().slice(-7).reverse();
    drawerEvents.replaceChildren();
    events.forEach(function (ev) {
      var li = document.createElement('li');
      var time = '';
      try { time = new Date(ev.ts).toLocaleTimeString('zh-CN', { hour12: false }); } catch (_) { time = ev.ts.slice(11, 19); }
      var extra = '';
      if (ev.detail && ev.detail.seed) extra += ' · ' + ev.detail.seed;
      if (ev.detail && ev.detail.via) extra += ' · via=' + ev.detail.via;
      if (ev.source) extra += ' · ' + ev.source;
      li.textContent = time + '  ' + ev.name + extra;
      drawerEvents.appendChild(li);
    });
  }

  function snapshot() {
    var app = window.__WDLS_APP__; if (!app) return;
    var state = null; var ui = null;
    try { state = app.getState(); ui = app.getUi(); } catch (_) { return; }
    if (drawerSeed) drawerSeed.textContent = state && state.seed ? state.seed : requestedSeed || '尚未开始（随机投胎）';
    var ageLabel = state && state.age >= 0 ? ' · ' + state.age + ' 岁' : ' · 尚未出生';
    if (drawerPhase) drawerPhase.textContent = state && state.phase ? (PHASE_LABELS[state.phase] || state.phase) + ageLabel : '等待游戏载入';
    setDrawerLink(state && state.seed ? state.seed : '');
  }

  function ingestNative(evt) {
    if (!evt || !NATIVE_EVENTS[evt.name]) return;
    var props = (evt.props && typeof evt.props === 'object') ? evt.props : {};
    G.track(evt.name, props);
    refreshSummary();
  }

  // 先收下桥接脚本执行前原生已经发出的 app_open，再接住后续 wdls:event。
  var initialNative = Array.isArray(window.WDLS_ANALYTICS) ? window.WDLS_ANALYTICS.slice() : [];
  window.addEventListener('wdls:event', function (event) { if (event && event.detail) ingestNative(event.detail); });
  initialNative.forEach(ingestNative);
  if (requestedSeed) G.track('challenge_inbound', { seed: requestedSeed, hasUtmSource: !!params.source });

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; }
    } catch (_) {}
    try {
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
      document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); return !!ok;
    } catch (_) { return false; }
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', async function () {
      if (!lastLink) return;
      var ok = await copyText(lastLink);
      if (ok) {
        G.track('challenge_link_copy', { seed: lastSeed, surface: 'growth_drawer' });
        copyBtn.textContent = '已复制，去发给朋友吧';
        refreshSummary();
        window.setTimeout(function () { copyBtn.textContent = '复制挑战链接'; }, 2400);
      } else {
        showNotice('浏览器没让自动复制。链接已显示在面板里，长按或选中复制即可。');
      }
    });
  }

  if (fab && drawer) {
    fab.addEventListener('click', function () {
      refreshSummary(); snapshot();
      if (typeof drawer.showModal === 'function') drawer.showModal(); else drawer.setAttribute('open', '');
    });
  }
  if (closeDrawerBtn) closeDrawerBtn.addEventListener('click', function () { if (drawer) drawer.close(); });
  if (drawer) drawer.addEventListener('click', function (event) { if (event.target === drawer && drawer.open) drawer.close(); });
  if (noticeClose) noticeClose.addEventListener('click', function () { notice.classList.remove('is-show'); });

  window.addEventListener('wj-growth-event', refreshSummary);
  window.addEventListener('storage', refreshSummary);
  window.setInterval(snapshot, 500);
  snapshot();
  refreshSummary();
})();
