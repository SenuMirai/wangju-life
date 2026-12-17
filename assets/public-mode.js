/* 公开测试版模式：隐藏所有赞赏入口并阻断对应点击；不收集二维码，也不修改游戏原件。
   v0.9 游戏自带的应战、分享、关于、联系、同号再开、海报、PWA 等功能照常工作。 */
(function () {
  'use strict';
  document.documentElement.classList.add('wjg-public-mode');
  document.addEventListener('click', function (event) {
    var target = event.target && event.target.closest ? event.target.closest('[data-action="open-sponsor"]') : null;
    if (!target) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.stopImmediatePropagation) event.stopImmediatePropagation();
  }, true);
})();
