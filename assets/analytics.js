/* 本地优先的增长事件层：只写本机 localStorage，不发网络请求。
   不生成设备 ID、不存 cookie、不读取通讯录/剪贴板历史，只记录白名单参数。
   v0.9 的原生事件会通过官方事件总线 / window.__wdlsTrack 进入这里；外层不修改游戏源码。 */
(function () {
  'use strict';

  var EVENTS_KEY = 'wj_growth_events_v2';
  var ATTRIB_KEY = 'wj_growth_attrib_v2';
  var MAX_EVENTS = 800;
  var LIMITS = { seed: 64, source: 48, medium: 48, campaign: 64, ref: 48 };
  var EVENT_RE = /^[a-z][a-z0-9_]{1,39}$/;
  var SEED_RE = /^[A-Za-z0-9_-]{1,64}$/;

  // 与 v0.9 原生事件名对齐；外层页面自有事件保留清晰前缀/名称。
  var FUNNEL = [
    { id: 'visit', label: '到访', events: ['landing_view'], note: '落地页成功加载' },
    { id: 'start', label: '开局', events: ['run_start'], note: '原生 run_start：进入出生准备即记，不是“走完”' },
    { id: 'complete', label: '完成', events: ['life_complete'], note: '原生 life_complete：观察到结局' },
    { id: 'poster', label: '海报', events: ['poster_open'], note: '原生 poster_open：打开战报弹层' },
    { id: 'share', label: '分享', events: ['share_copy', 'share_native', 'poster_save', 'challenge_link_copy'], note: '复制 / 系统分享成功回执 / 保存海报 / 外层复制挑战链接之和，不是成功传播' },
    { id: 'return', label: '回流', events: ['challenge_inbound'], note: '带合法 seed 的 play.html 被打开，仅代表本次到访' }
  ];
  var DIAGNOSTICS = [
    { event: 'app_open', label: '打开试玩（原生 app_open）' },
    { event: 'first_year', label: '真正出生（原生 first_year）' },
    { event: 'challenge_accept', label: '点击原生应战卡' },
    { event: 'challenge_same', label: '原生结算同编号再开' },
    { event: 'daily_click', label: '游戏内点击今日同命（原生）' },
    { event: 'contact_open', label: '打开联系我们（原生）' },
    { event: 'sponsor_open', label: '打开赞助支持（原生）' },
    { event: 'daily_challenge_click', label: '落地页点击今日命簿（外层）' },
    { event: 'cta_click', label: '落地页 CTA 点击（外层）' },
    { event: 'seed_submit', label: '落地页手动提交编号（外层）' },
    { event: 'dashboard_view', label: '打开本地实验台（外层）' }
  ];

  function clean(value, max) {
    if (value === null || value === undefined) return '';
    return String(value).normalize('NFKC').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max || 64);
  }
  function isValidSeed(value) { return SEED_RE.test(String(value || '').trim()) && String(value || '').trim().length <= 64; }

  function readJSON(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (_) { return fallback; }
  }

  function writeJSON(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (_) { return false; }
  }

  function allowedParams() {
    var q = new URLSearchParams(window.location.search);
    var out = {};
    var rawSeed = String(q.get('seed') || '').trim();
    out.seed = isValidSeed(rawSeed) ? rawSeed : '';
    out.source = clean(q.get('utm_source'), LIMITS.source);
    out.medium = clean(q.get('utm_medium'), LIMITS.medium);
    out.campaign = clean(q.get('utm_campaign'), LIMITS.campaign);
    out.ref = clean(q.get('ref'), LIMITS.ref);
    return out;
  }

  // 归因只保存在本标签页的 sessionStorage，关闭标签页即消失。
  function attribution(remember) {
    var fromUrl = allowedParams();
    var stored = {};
    try {
      var raw = window.sessionStorage.getItem(ATTRIB_KEY);
      if (raw) stored = JSON.parse(raw) || {};
    } catch (_) {}
    var merged = {
      source: fromUrl.source || clean(stored.source, LIMITS.source),
      medium: fromUrl.medium || clean(stored.medium, LIMITS.medium),
      campaign: fromUrl.campaign || clean(stored.campaign, LIMITS.campaign),
      ref: fromUrl.ref || clean(stored.ref, LIMITS.ref)
    };
    if (fromUrl.seed) merged.seed = fromUrl.seed;
    if (remember !== false) {
      try { window.sessionStorage.setItem(ATTRIB_KEY, JSON.stringify(merged)); } catch (_) {}
    }
    return merged;
  }

  function readEvents() {
    var list = readJSON(EVENTS_KEY, []);
    if (!Array.isArray(list)) return [];
    return list.filter(function (e) { return e && typeof e.name === 'string' && EVENT_RE.test(e.name) && typeof e.ts === 'string'; });
  }

  function cleanDetail(detail) {
    if (!detail || typeof detail !== 'object' || Array.isArray(detail)) return undefined;
    var out = {};
    Object.keys(detail).slice(0, 16).forEach(function (k) {
      if (!/^[a-zA-Z][a-zA-Z0-9_]{0,29}$/.test(k)) return;
      var v = detail[k];
      if (typeof v === 'string') out[k] = clean(v, 96);
      else if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
      else if (typeof v === 'boolean') out[k] = v;
    });
    return Object.keys(out).length ? out : undefined;
  }

  function track(name, detail) {
    if (!EVENT_RE.test(String(name || ''))) return null;
    var attr = attribution(false);
    var ev = {
      ts: new Date().toISOString(),
      name: name,
      page: clean(window.location.pathname.split('/').pop() || 'index.html', 40)
    };
    if (attr.source) ev.source = attr.source;
    if (attr.medium) ev.medium = attr.medium;
    if (attr.campaign) ev.campaign = attr.campaign;
    if (attr.ref) ev.ref = attr.ref;
    var d = cleanDetail(detail);
    if (d) ev.detail = d;
    var list = readEvents();
    list.push(ev);
    if (list.length > MAX_EVENTS) list = list.slice(list.length - MAX_EVENTS);
    writeJSON(EVENTS_KEY, list);
    try { window.dispatchEvent(new CustomEvent('wj-growth-event', { detail: ev })); } catch (_) {}
    return ev;
  }

  function counts() {
    var out = {};
    readEvents().forEach(function (e) { out[e.name] = (out[e.name] || 0) + 1; });
    return out;
  }

  function summarize() {
    var c = counts();
    var rows = FUNNEL.map(function (step) {
      var n = step.events.reduce(function (sum, e) { return sum + (c[e] || 0); }, 0);
      return { id: step.id, label: step.label, note: step.note, events: step.events.slice(), count: n };
    });
    var baseline = rows[0] ? rows[0].count : 0;
    rows.forEach(function (r) { r.pctOfFirst = baseline ? Math.round((r.count / baseline) * 1000) / 10 : null; });
    var prev = null;
    rows.forEach(function (r) {
      r.pctOfPrev = prev && prev > 0 ? Math.round((r.count / prev) * 1000) / 10 : null;
      prev = r.count;
    });
    return { rows: rows, counts: c, totalEvents: readEvents().length, firstStepCount: baseline };
  }

  function exportData() {
    return {
      schema: 'wangju-growth-local-events/2',
      exportedAt: new Date().toISOString(),
      scope: '仅此浏览器 localStorage，手动导出；非线上统计，不含账号或设备 ID',
      summary: summarize(),
      events: readEvents()
    };
  }

  function reset() {
    try {
      window.localStorage.removeItem(EVENTS_KEY);
      window.sessionStorage.removeItem(ATTRIB_KEY);
    } catch (_) {}
    try { window.dispatchEvent(new CustomEvent('wj-growth-reset')); } catch (_) {}
    return true;
  }

  function localDateSeed(date) {
    var d = date || new Date();
    var p = function (n) { return String(n).padStart(2, '0'); };
    return 'WD-DAILY-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
  }

  function challengeUrl(seed, options) {
    options = options || {};
    var url = new URL('play.html', window.location.href);
    var safeSeed = String(seed || '').trim();
    if (isValidSeed(safeSeed)) url.searchParams.set('seed', safeSeed);
    var ref = clean(options.ref, LIMITS.ref);
    if (ref) url.searchParams.set('ref', ref);
    url.searchParams.set('utm_source', clean(options.source || 'share', LIMITS.source));
    url.searchParams.set('utm_medium', clean(options.medium || 'challenge_link', LIMITS.medium));
    var campaign = clean(options.campaign, LIMITS.campaign);
    if (campaign) url.searchParams.set('utm_campaign', campaign);
    return url.href;
  }

  function withIncomingAttribution(href) {
    var attr = attribution(true);
    var url = new URL(href, window.location.href);
    if (attr.source) url.searchParams.set('utm_source', attr.source);
    else if (!url.searchParams.get('utm_source')) url.searchParams.set('utm_source', 'landing');
    // 出站 medium 保留“点击的是哪个位置”；入站 medium 只作来源背景，不覆盖 CTA 位置。
    if (!url.searchParams.get('utm_medium')) url.searchParams.set('utm_medium', 'landing_cta');
    if (attr.campaign) url.searchParams.set('utm_campaign', attr.campaign);
    if (attr.ref) url.searchParams.set('ref', attr.ref);
    return url.href;
  }

  window.WJGrowth = {
    version: '0.3.0',
    gamesVersionTarget: '0.9.0',
    FUNNEL: FUNNEL,
    DIAGNOSTICS: DIAGNOSTICS,
    allowedParams: allowedParams,
    attribution: attribution,
    track: track,
    readEvents: readEvents,
    counts: counts,
    summarize: summarize,
    exportData: exportData,
    reset: reset,
    localDateSeed: localDateSeed,
    challengeUrl: challengeUrl,
    withIncomingAttribution: withIncomingAttribution,
    isValidSeed: isValidSeed,
    clean: clean
  };

  if ('serviceWorker' in navigator && /^https?:$/.test(window.location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* 离线增强失败不影响页面 */ });
    });
  }
})();
