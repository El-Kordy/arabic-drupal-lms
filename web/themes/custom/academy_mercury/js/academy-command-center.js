(function (Drupal, once) {
  'use strict';

  function enhanceCodeBlocks(root) {
    if (!root) return;
    var pres = root.querySelectorAll('pre');
    pres.forEach(function (pre) {
      if (pre.closest('.academy-code-wrap')) return;
      var codeEl = pre.querySelector('code');
      var rawText = (codeEl ? codeEl.textContent : pre.textContent) || '';
      var lang = 'CODE';
      if (codeEl && codeEl.className) {
        var m = codeEl.className.match(/language-([a-z0-9_+-]+)/i);
        if (m && m[1]) lang = m[1].toUpperCase();
      }

      var wrap = document.createElement('div');
      wrap.className = 'academy-code-wrap';
      wrap.setAttribute('dir', 'ltr');

      var bar = document.createElement('div');
      bar.className = 'academy-code-bar';

      var langSpan = document.createElement('span');
      langSpan.className = 'academy-code-lang';
      langSpan.textContent = lang;

      var copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'academy-code-copy';
      copyBtn.textContent = 'نسخ';
      copyBtn.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(rawText).then(function () {
            copyBtn.textContent = 'تم النسخ ✓';
            copyBtn.classList.add('is-copied');
            setTimeout(function () {
              copyBtn.textContent = 'نسخ';
              copyBtn.classList.remove('is-copied');
            }, 1800);
          });
        }
      });

      bar.appendChild(langSpan);
      bar.appendChild(copyBtn);

      if (pre.parentNode) {
        pre.parentNode.insertBefore(wrap, pre);
        wrap.appendChild(bar);
        wrap.appendChild(pre);
      }
    });
  }

  Drupal.behaviors.academyCommandCenter = {
    attach: function (context) {
      enhanceCodeBlocks(context);

      once('academy-anu-observer', '#anu-application', context).forEach(function (appRoot) {
        enhanceCodeBlocks(appRoot);
        var observer = new MutationObserver(function () {
          enhanceCodeBlocks(appRoot);
        });
        observer.observe(appRoot, { childList: true, subtree: true });
      });
    }
  };
})(Drupal, once);
