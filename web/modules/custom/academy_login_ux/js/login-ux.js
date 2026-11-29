(function () {
  if (window.__acLoginUxInitV3) return;
  window.__acLoginUxInitV3 = true;

  var ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  var LATIN_LETTER_RE = /[A-Za-z]/;
  var ASCII_SYMBOL_NUM_RE = /[0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/;

  var EYE_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/>' +
    '<circle cx="12" cy="12" r="3"/></svg>';

  var EYE_OFF_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/>' +
    '<path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/>' +
    '<path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/>' +
    '<path d="m2 2 20 20"/></svg>';

  function isTargetField(el) {
    if (!el || el.tagName !== 'INPUT') return false;
    var type = (el.getAttribute('type') || '').toLowerCase();
    var name = (el.getAttribute('name') || '').toLowerCase();
    var id = (el.id || '').toLowerCase();
    return (
      type === 'password' ||
      name === 'pass' ||
      name.indexOf('pass[') === 0 ||
      id === 'edit-pass' ||
      name === 'name' ||
      id === 'edit-name' ||
      el.hasAttribute('data-ac-bidi')
    );
  }

  function detectDirection(text, incomingChar) {
    var combined = String(text || '') + (incomingChar && incomingChar.length === 1 ? incomingChar : '');
    for (var i = 0; i < combined.length; i++) {
      var ch = combined.charAt(i);
      if (ARABIC_RE.test(ch)) return 'rtl';
      if (LATIN_LETTER_RE.test(ch)) return 'ltr';
    }
    for (var j = 0; j < combined.length; j++) {
      if (ASCII_SYMBOL_NUM_RE.test(combined.charAt(j))) return 'ltr';
    }
    return null;
  }

  function applyDir(el, dir) {
    if (!dir) return;
    el.setAttribute('dir', dir);
    el.style.setProperty('direction', dir, 'important');
    el.style.setProperty('text-align', dir === 'rtl' ? 'right' : 'left', 'important');
  }

  function syncField(el, incomingChar) {
    var dir = detectDirection(el.value, incomingChar);
    if (dir) applyDir(el, dir);
  }

  document.addEventListener('keydown', function (e) {
    if (!isTargetField(e.target)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key && e.key.length === 1) syncField(e.target, e.key);
  }, true);

  document.addEventListener('beforeinput', function (e) {
    if (!isTargetField(e.target)) return;
    if (e.data) syncField(e.target, e.data.charAt(0));
  }, true);

  document.addEventListener('input', function (e) {
    if (!isTargetField(e.target)) return;
    syncField(e.target, '');
  }, true);

  document.addEventListener('paste', function (e) {
    if (!isTargetField(e.target)) return;
    var clip = e.clipboardData || window.clipboardData;
    var pasted = clip ? clip.getData('text') : '';
    if (pasted) syncField(e.target, pasted);
    setTimeout(function () { syncField(e.target, ''); }, 0);
  }, true);

  function updateEyeIcon(toggle, passInput) {
    var isHidden = (passInput.getAttribute('type') || 'password').toLowerCase() === 'password';
    toggle.innerHTML = isHidden ? EYE_OFF_SVG : EYE_SVG;
    toggle.setAttribute('aria-label', isHidden ? 'إظهار كلمة المرور' : 'إخفاء كلمة المرور');
    toggle.setAttribute('title', isHidden ? 'إظهار كلمة المرور' : 'إخفاء كلمة المرور');
  }

  function wrapAndStylePasswordToggle() {
    var passInput = document.querySelector('#edit-pass, input[name="pass"]');
    if (!passInput) return;
    var formItem = passInput.closest('.form-item-pass, .form-type-password, .js-form-type-password') || passInput.parentElement;
    if (!formItem) return;
    var toggle = formItem.querySelector('.shwpd, .eye-close, .eye-open');
    if (!toggle) return;

    if (!passInput.parentElement.classList.contains('ac-pass-field-wrap')) {
      var wrap = document.createElement('div');
      wrap.className = 'ac-pass-field-wrap';
      passInput.parentNode.insertBefore(wrap, passInput);
      wrap.appendChild(passInput);
      wrap.appendChild(toggle);
    } else if (toggle.parentElement !== passInput.parentElement) {
      passInput.parentElement.appendChild(toggle);
    }

    updateEyeIcon(toggle, passInput);

    if (!toggle.dataset.acEyeBound) {
      toggle.dataset.acEyeBound = '1';
      toggle.addEventListener('click', function () {
        setTimeout(function () { updateEyeIcon(toggle, passInput); }, 10);
      });
    }
  }

  function replaceLoginBrandLogo(logoUrl) {
    if (!logoUrl) return;
    var selectors = [
      '.user-form-page__user-form-header a',
      '.user-form-page__logo a',
      '.user-form-page__logo',
      '.gin-login-logo',
      '.site-branding__logo',
      '.site-branding__name a',
      '.block-system-branding-block a',
      'header a[href="/"]',
      'a.toolbar-logo'
    ];
    selectors.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el) {
        var existing = el.querySelector('.ac-login-brand-logo');
        if (existing) {
          if (existing.getAttribute('src') !== logoUrl) existing.setAttribute('src', logoUrl);
          return;
        }
        var txt = (el.textContent || '').trim().toLowerCase();
        if (el.querySelector('svg') || el.querySelector('img') || txt === 'wnm' || txt === 'home' || txt === '') {
          el.innerHTML = '<img src="' + logoUrl + '" alt="Logo" class="ac-login-brand-logo" />';
        }
      });
    });

    document.querySelectorAll('h1, h2, a, div, span').forEach(function (el) {
      if (el.children.length === 0 && (el.textContent || '').trim().toLowerCase() === 'wnm') {
        el.innerHTML = '<img src="' + logoUrl + '" alt="Logo" class="ac-login-brand-logo" />';
      }
    });
  }

  function enhanceLoginPage() {
    document.querySelectorAll('input[type="password"], input[name="pass"], input[name^="pass["], #edit-pass, #edit-name, input[name="name"]').forEach(function (el) {
      syncField(el, '');
    });

    var path = window.location.pathname || '';
    var isAuthPage =
      path.indexOf('/user/login') !== -1 ||
      path.indexOf('/user/password') !== -1 ||
      path.indexOf('/user/register') !== -1 ||
      !!document.querySelector('form.user-login-form, form.user-pass, .user-form-page');

    if (!isAuthPage) return;

    var logoUrl = (window.drupalSettings && window.drupalSettings.academyLoginUx && window.drupalSettings.academyLoginUx.logoUrl) || '/themes/custom/academy_mercury/images/logo-transparent.png';
    replaceLoginBrandLogo(logoUrl);
    wrapAndStylePasswordToggle();

    // Clean Arabic UI copy

    // Ensure Arabic labels & remove description under username even if contrib module runs late
    document.querySelectorAll('label').forEach(function (lbl) {
      var raw = (lbl.textContent || '').replace(/\*/g, '').trim();
      var req = lbl.classList.contains('form-required') || !!lbl.querySelector('.form-required');
      if (/^username or email address$/i.test(raw) || /^username$/i.test(raw)) {
        lbl.textContent = 'اسم المستخدم أو البريد الإلكتروني';
        if (req) lbl.classList.add('form-required');
      } else if (/^password$/i.test(raw)) {
        lbl.textContent = 'كلمة المرور';
        if (req) lbl.classList.add('form-required');
      }
    });
    document.querySelectorAll('.form-item-name .description, .form-item-name .form-item__description').forEach(function (d) {
      d.remove();
    });
    document.querySelectorAll('h1, .page-title, .user-form-page__page-title').forEach(function (h) {
      if (/^log\s*in$/i.test((h.textContent || '').trim())) h.textContent = 'تسجيل الدخول';
    });
    document.querySelectorAll('a').forEach(function (a) {
      var raw = (a.textContent || '').trim();
      if (/forgot your password\??/i.test(raw)) a.textContent = 'هل نسيت كلمة المرور؟';
      else if (/back to login/i.test(raw)) a.textContent = 'العودة إلى تسجيل الدخول';
    });
  }

  function runAll() {
    enhanceLoginPage();
    setTimeout(enhanceLoginPage, 150);
    setTimeout(enhanceLoginPage, 450);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runAll);
  } else {
    runAll();
  }
})();
