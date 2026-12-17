(function () {
  'use strict';
  var EMAIL = 'qianyuweilai@qq.com';
  var button = document.getElementById('copy-email');
  var toastEl = document.getElementById('toast');
  var timer = null;
  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-show');
    if (timer) window.clearTimeout(timer);
    timer = window.setTimeout(function () { toastEl.classList.remove('is-show'); }, 3200);
  }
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
  if (button) {
    button.addEventListener('click', async function () {
      var ok = await copyText(EMAIL);
      if (ok) {
        button.textContent = '已复制邮箱';
        toast('邮箱已复制：' + EMAIL);
        window.setTimeout(function () { button.textContent = '复制邮箱'; }, 2400);
      } else {
        toast('浏览器没让自动复制，请手动选中邮箱：' + EMAIL);
      }
    });
  }
})();
