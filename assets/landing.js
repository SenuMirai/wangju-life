(function () {
  'use strict';
  var G = window.WJGrowth;
  if (!G) return;

  var incoming = G.attribution(true);
  var dailySeed = G.localDateSeed();
  var dailyLabel = document.getElementById('daily-seed');
  var dailyButton = document.getElementById('daily-challenge');
  var seedForm = document.getElementById('seed-form');
  var seedInput = document.getElementById('challenge-seed-input');
  var toastEl = document.getElementById('toast');
  var toastTimer = null;

  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-show');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove('is-show'); }, 3200);
  }

  if (dailyLabel) dailyLabel.textContent = dailySeed;

  // 把外站带来的 source / campaign / ref 带到试玩入口；落地页上的点击位置保留在 medium。
  document.querySelectorAll('[data-growth-link]').forEach(function (link) {
    link.href = G.withIncomingAttribution(link.getAttribute('href'));
    link.addEventListener('click', function () {
      G.track('cta_click', { target: link.getAttribute('data-track-cta') || 'unknown' });
    });
  });

  if (dailyButton) {
    dailyButton.addEventListener('click', function () {
      G.track('daily_challenge_click', { seed: dailySeed });
      var next = G.challengeUrl(dailySeed, {
        source: incoming.source || 'daily_challenge',
        medium: 'daily_challenge',
        campaign: 'daily_seed'
      });
      window.location.href = G.withIncomingAttribution(next);
    });
  }

  if (seedForm && seedInput) {
    seedForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var seed = G.clean(seedInput.value, 64);
      if (!seed) {
        toast('先粘贴一个挑战编号，再接着走这一世。');
        seedInput.focus();
        return;
      }
      if (!G.isValidSeed(seed)) {
        toast('编号只能用英文字母、数字、下划线或连字符，最多 64 位。');
        seedInput.focus();
        return;
      }
      G.track('seed_submit', { seed: seed });
      var next = G.challengeUrl(seed, {
        source: incoming.source || 'seed_form',
        medium: 'seed_form',
        campaign: 'friend_challenge'
      });
      window.location.href = G.withIncomingAttribution(next);
    });
  }

  G.track('landing_view', { dailySeed: dailySeed, hasIncomingRef: !!incoming.ref });
})();
