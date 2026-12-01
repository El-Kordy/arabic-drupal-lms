/**
 * @file
 * Academy Mercury — Enhanced code blocks with language badge and copy button.
 */
(function (Drupal, once) {
  'use strict';

  function enhanceCodeBlocks(root) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    root.querySelectorAll('pre').forEach(function (pre) {
      if (pre.closest('.academy-code-wrap')) return;

      var codeEl = pre.querySelector('code');
      var rawText = (codeEl ? codeEl.textContent : pre.textContent) || '';
      var lang = 'CODE';

      if (codeEl && codeEl.className) {
        var match = codeEl.className.match(/language-([a-z0-9_+-]+)/i);
        if (match && match[1]) {
          lang = match[1].toUpperCase();
        }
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
        if (!navigator.clipboard || !navigator.clipboard.writeText) return;
        navigator.clipboard.writeText(rawText).then(function () {
          copyBtn.textContent = 'تم النسخ ✓';
          copyBtn.classList.add('is-copied');
          window.setTimeout(function () {
            copyBtn.textContent = 'نسخ';
            copyBtn.classList.remove('is-copied');
          }, 1800);
        }).catch(function () {
          // Ignore clipboard permission errors cleanly.
        });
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

  Drupal.behaviors.academyCodeBlocks = {
    attach: function (context) {
      enhanceCodeBlocks(context);

      once('ac-anu-code-observer', '#anu-application', context).forEach(function (appRoot) {
        enhanceCodeBlocks(appRoot);
        var observer = new MutationObserver(function () {
          enhanceCodeBlocks(appRoot);
        });
        observer.observe(appRoot, { childList: true, subtree: true });
      });
    },
  };
})(Drupal, once);
