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

  var DIGIT_ONLY_RE = /[0-9\u0660-\u0669\u06F0-\u06F9]/g;

  function bindEmailGuard() {
    var EMAIL_CHAR_RE = /^[A-Za-z0-9._+\-@]$/;
    var EMAIL_STRIP_RE = /[^A-Za-z0-9._+\-@]/g;
    var EMAIL_FULL_RE = /^[A-Za-z0-9_+\-]+(?:\.[A-Za-z0-9_+\-]+)*@[A-Za-z0-9](?:[A-Za-z0-9\-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9\-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/;
    var ARABIC_EMAIL_MSG = 'أنت تحاول الكتابة بالعربية';
    var INVALID_EMAIL_MSG = 'يرجى إدخال بريد إلكتروني صحيح (مثل: name@example.com)';

    document.querySelectorAll('[data-ac-email-input], .user-register-form input[type="email"]').forEach(function (input) {
      var formItem = input.closest('.form-item, .js-form-item') || input.parentElement;
      var warn = formItem ? formItem.querySelector('.ac-email-warning') : null;
      if (!warn) {
        warn = document.createElement('div');
        warn.className = 'ac-email-warning';
        warn.setAttribute('role', 'alert');
        warn.hidden = true;
        input.insertAdjacentElement('afterend', warn);
      }

      function setEmailWarn(msg, markInvalid) {
        if (!msg) {
          warn.hidden = true;
          warn.textContent = '';
          input.classList.remove('ac-input-invalid');
        } else {
          warn.textContent = msg;
          warn.hidden = false;
          input.classList.toggle('ac-input-invalid', !!markInvalid);
        }
      }

      function validateEmailFormat(showIfInvalid) {
        var val = String(input.value || '').trim();
        if (!val) {
          input.setCustomValidity('');
          if (showIfInvalid) setEmailWarn('', false);
          return true;
        }
        var ok = EMAIL_FULL_RE.test(val);
        input.setCustomValidity(ok ? '' : INVALID_EMAIL_MSG);
        if (ok) {
          setEmailWarn('', false);
        } else if (showIfInvalid) {
          setEmailWarn(INVALID_EMAIL_MSG, true);
        }
        return ok;
      }

      function sanitizeEmail(showWarningOnArabic) {
        var raw = String(input.value || '');
        var hadArabic = ARABIC_RE.test(raw);
        var clean = raw.replace(EMAIL_STRIP_RE, '');
        if (raw !== clean) {
          input.value = clean;
        }
        if (showWarningOnArabic && hadArabic) {
          setEmailWarn(ARABIC_EMAIL_MSG, false);
        } else if (showWarningOnArabic) {
          if (clean.length === 0 || EMAIL_FULL_RE.test(clean)) {
            setEmailWarn('', false);
            input.setCustomValidity('');
          } else if (warn.textContent === ARABIC_EMAIL_MSG) {
            setEmailWarn('', false);
          }
        }
      }

      sanitizeEmail(false);

      if (input.dataset.acEmailBound) return;
      input.dataset.acEmailBound = '1';

      input.addEventListener('keydown', function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        var nav = ['Backspace', 'Delete', 'Tab', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
        if (nav.indexOf(e.key) !== -1) return;
        if (e.key && e.key.length === 1 && ARABIC_RE.test(e.key)) {
          e.preventDefault();
          setEmailWarn(ARABIC_EMAIL_MSG, false);
          return;
        }
        if (!EMAIL_CHAR_RE.test(e.key)) {
          e.preventDefault();
          return;
        }
        if (warn.textContent === ARABIC_EMAIL_MSG) {
          setEmailWarn('', false);
        }
      });

      input.addEventListener('paste', function (e) {
        var clip = e.clipboardData || window.clipboardData;
        var pasted = clip ? clip.getData('text') : '';
        if (pasted && ARABIC_RE.test(pasted)) {
          setEmailWarn(ARABIC_EMAIL_MSG, false);
        }
      });

      input.addEventListener('input', function () { sanitizeEmail(true); });
      input.addEventListener('change', function () {
        sanitizeEmail(true);
        validateEmailFormat(true);
      });
      input.addEventListener('blur', function () {
        sanitizeEmail(false);
        validateEmailFormat(true);
      });

      var form = input.closest('form');
      if (form && !form.dataset.acEmailSubmitBound) {
        form.dataset.acEmailSubmitBound = '1';
        form.addEventListener('submit', function (e) {
          if (!validateEmailFormat(true)) {
            e.preventDefault();
            input.focus();
          }
        });
      }
    });
  }

  function bindNamePartGuards() {
    var inputs = Array.prototype.slice.call(document.querySelectorAll('[data-ac-name-part]'));
    if (!inputs.length) return;

    var nameRow = document.querySelector('.ac-name-row');
    if (!nameRow || nameRow.dataset.acNameGuardInit) return;
    nameRow.dataset.acNameGuardInit = '1';

    // Pure Arabic letters OR pure English letters, zero digits/symbols, at most 1 single space
    var AR_STRICT_RE = /^[\u0621-\u063A\u0641-\u064A]+(?: [\u0621-\u063A\u0641-\u064A]+)?$/;
    var EN_STRICT_RE = /^[A-Za-z]+(?: [A-Za-z]+)?$/;
    var AR_TYPING_RE = /^[\u0621-\u063A\u0641-\u064A]+(?: [\u0621-\u063A\u0641-\u064A]*)?$/;
    var EN_TYPING_RE = /^[A-Za-z]+(?: [A-Za-z]*)?$/;

    function detectScript(val, typing) {
      if (!val) return 'empty';
      if (typing ? AR_TYPING_RE.test(val) : AR_STRICT_RE.test(val)) return 'ar';
      if (typing ? EN_TYPING_RE.test(val) : EN_STRICT_RE.test(val)) return 'en';
      return 'invalid';
    }

    var hintRow = document.createElement('div');
    hintRow.className = 'ac-name-hint';
    hintRow.textContent = 'يُرجى كتابة الاسم الأول والأخير بلغة واحدة فقط (العربية أو الإنجليزية).';

    var errRow = document.createElement('div');
    errRow.className = 'ac-name-error';
    errRow.setAttribute('role', 'alert');
    errRow.setAttribute('aria-live', 'polite');
    errRow.hidden = true;

    var errText = document.createElement('span');
    errText.className = 'ac-name-error__text';
    errText.textContent = 'هل أنت متأكد من إدخال اسمك بشكل صحيح؟';

    var help = document.createElement('span');
    help.className = 'ac-name-error__help';

    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'ac-name-error__trigger';
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-label', 'اعرف المزيد حول شروط الاسم الأول والأخير');
    trigger.innerHTML =
      '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true" focusable="false">' +
      '<path d="M8 3.5v5.4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
      '<circle cx="8" cy="11.9" r="1.15" fill="currentColor"/>' +
      '</svg>' +
      '<span class="ac-name-error__trigger-label">معرفة المزيد</span>';

    var pop = document.createElement('span');
    pop.className = 'ac-pass-tip__popover ac-name-error__popover';
    pop.setAttribute('role', 'tooltip');
    pop.textContent =
      'الاسم الأول والأخير يقبلان الحروف العربية أو الإنجليزية فقط (بنفس اللغة لكليهما)، ولا يُسمح بالأرقام أو الرموز، مع السماح بمسافة واحدة فقط للأسماء المركّبة مثل «عبد الله» أو «عبد الرحمن».';

    function closePopover() {
      if (help.classList.contains('is-open')) {
        help.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
      }
    }

    trigger.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var isTouch = window.matchMedia && window.matchMedia('(hover: none)').matches;
      if (!isTouch) {
        trigger.blur();
        return;
      }
      var willOpen = !help.classList.contains('is-open');
      document.querySelectorAll('.ac-pass-tip__help.is-open, .ac-name-error__help.is-open').forEach(function (el) {
        el.classList.remove('is-open');
        var b = el.querySelector('button');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        help.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });

    document.addEventListener('click', function (e) {
      if (!help.contains(e.target)) closePopover();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && help.classList.contains('is-open')) {
        closePopover();
        trigger.focus();
      }
    });

    help.appendChild(trigger);
    help.appendChild(pop);
    errRow.appendChild(errText);
    errRow.appendChild(help);
    nameRow.insertAdjacentElement('afterend', hintRow);
    hintRow.insertAdjacentElement('afterend', errRow);

    function evaluateNames(strict) {
      var scripts = [];
      var states = inputs.map(function (inp) {
        var raw = String(inp.value || '');
        if (strict) {
          var trimmed = raw.trim();
          if (trimmed !== raw) {
            inp.value = trimmed;
            raw = trimmed;
          }
        }
        var script = detectScript(raw, !strict);
        if (script === 'ar' || script === 'en') scripts.push(script);
        return { inp: inp, script: script };
      });

      var crossMismatch = scripts.length > 1 && scripts.some(function (s) { return s !== scripts[0]; });
      var firstInvalid = null;

      states.forEach(function (st) {
        var isBad = st.script === 'invalid' || (crossMismatch && st.script !== 'empty');
        st.inp.classList.toggle('ac-input-invalid', isBad);
        if (isBad) {
          st.inp.setAttribute('aria-invalid', 'true');
          if (!firstInvalid) firstInvalid = st.inp;
        } else {
          st.inp.removeAttribute('aria-invalid');
        }
      });

      var hasError = !!firstInvalid;
      hintRow.hidden = hasError;
      errRow.hidden = !hasError;
      if (!hasError) closePopover();
      return firstInvalid;
    }

    inputs.forEach(function (input) {
      input.maxLength = 25;
      input.addEventListener('input', function () {
        if (input.value.length > 25) {
          input.value = input.value.slice(0, 25);
        }
        evaluateNames(false);
      });
      input.addEventListener('blur', function () {
        evaluateNames(true);
      });
    });

    var form = nameRow.closest('form');
    if (form && !form.dataset.acNameSubmitBound) {
      form.dataset.acNameSubmitBound = '1';
      form.addEventListener('submit', function (e) {
        var bad = evaluateNames(true);
        if (bad) {
          e.preventDefault();
          bad.focus();
        }
      });
    }

    evaluateNames(true);
  }

  function bindCapsLockWarning(passInput, wrap) {
    if (passInput.dataset.acCapsBound) return;
    passInput.dataset.acCapsBound = '1';

    var warn = wrap.parentElement ? wrap.parentElement.querySelector('.ac-caps-warning') : null;
    if (!warn) {
      warn = document.createElement('div');
      warn.className = 'ac-caps-warning';
      warn.setAttribute('role', 'alert');
      warn.textContent = 'تنبيه: مفتاح الحروف الكبيرة (Caps Lock) مفعّل';
      warn.hidden = true;
      wrap.insertAdjacentElement('afterend', warn);
    }

    function checkCaps(e) {
      if (!e || typeof e.getModifierState !== 'function') return;
      warn.hidden = !e.getModifierState('CapsLock');
    }

    passInput.addEventListener('keydown', checkCaps);
    passInput.addEventListener('keyup', checkCaps);
    passInput.addEventListener('focus', checkCaps);
    passInput.addEventListener('blur', function () {
      warn.hidden = true;
    });
  }

  function enhanceRegisterPasswordTip() {
    var pass1 = document.querySelector('form.user-register-form input[name="pass"], form.user-register-form input[name="pass[pass1]"]');
    if (!pass1) return;
    var formItem = pass1.closest('.form-item--pass, .form-item--pass-pass1, .js-form-type-password, .form-item');
    if (!formItem || formItem.querySelector('.ac-pass-label-row')) return;
    var label = formItem.querySelector('label[for="' + pass1.id + '"], label.form-item__label');
    if (!label) return;

    var row = document.createElement('div');
    row.className = 'ac-pass-label-row';
    label.parentNode.insertBefore(row, label);
    row.appendChild(label);

    var tip = document.createElement('span');
    tip.className = 'ac-pass-tip';

    var text = document.createElement('span');
    text.className = 'ac-pass-tip__text';
    text.textContent = 'جرّب استخدام كلمة مرور عربية لحماية أقوى';

    var help = document.createElement('span');
    help.className = 'ac-pass-tip__help';

    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'ac-pass-tip__trigger';
    trigger.setAttribute('aria-label', 'لماذا كلمة المرور العربية أكثر أماناً؟');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.innerHTML =
      '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true" focusable="false">' +
      '<path d="M8 3.5v5.4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
      '<circle cx="8" cy="11.9" r="1.15" fill="currentColor"/>' +
      '</svg>';

    var pop = document.createElement('span');
    pop.className = 'ac-pass-tip__popover';
    pop.setAttribute('role', 'tooltip');
    pop.textContent =
      'معظم هجمات الهاكر لتخمين كلمة المرور للمستخدمين تعتمد على كلمات المرور المسرّبة، وتعتمد على قواميس وأحرف إنجليزية فقط. استخدام الحروف العربية يجعل كسر كلمة المرور أصعب بكثير، خصوصاً عند دمجها مع أرقام ورموز.';

    trigger.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var isTouch = window.matchMedia && window.matchMedia('(hover: none)').matches;
      if (!isTouch) {
        trigger.blur();
        return;
      }
      var willOpen = !help.classList.contains('is-open');
      document.querySelectorAll('.ac-pass-tip__help.is-open, .ac-name-error__help.is-open').forEach(function (el) {
        el.classList.remove('is-open');
        var b = el.querySelector('button');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        help.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });

    document.addEventListener('click', function (e) {
      if (help.classList.contains('is-open') && !help.contains(e.target)) {
        help.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && help.classList.contains('is-open')) {
        help.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.focus();
      }
    });

    help.appendChild(trigger);
    help.appendChild(pop);
    tip.appendChild(text);
    tip.appendChild(help);
    row.appendChild(tip);
  }

  function enhanceRegisterPasswordPolicy() {
    var form = document.querySelector('form.user-register-form');
    if (!form) return;
    var pass1 = form.querySelector('input[name="pass"], input[name="pass[pass1]"]');
    if (!pass1) return;

    var item1 = pass1.closest('.form-item--pass, .form-item--pass-pass1, .js-form-type-password, .form-item');
    if (!item1 || item1.querySelector('.ac-pass-meter')) return;

    var AR_LETTER_RE = /[\u0621-\u064A\u0671-\u06D3]/;
    var DIGIT_RE = /[0-9\u0660-\u0669\u06F0-\u06F9]/;
    var COMMON_SET = {
      'password123': 1, 'password1234': 1, '1234567890': 1, '12345678901': 1,
      '0123456789': 1, '9876543210': 1, 'qwerty12345': 1, 'qwertyuiop': 1,
      'admin12345': 1, 'welcome123': 1, 'iloveyou123': 1, 'letmein123': 1,
      'football123': 1, 'abc1234567': 1, '0000000000': 1, '1111111111': 1,
      'كلمهاالمرور': 1, 'كلمهالمرور': 1, 'الرقمالسري': 1, 'باسورد1234': 1,
      'محمد123456': 1, 'احمد123456': 1, 'ضصثقفغعهخح': 1
    };
    var COMMON_DOMAINS = {
      'gmail': 1, 'yahoo': 1, 'outlook': 1, 'hotmail': 1,
      'icloud': 1, 'live': 1, 'proton': 1, 'protonmail': 1
    };
    var KB_ROWS = [
      'qwertyuiop', 'asdfghjkl', 'zxcvbnm',
      'ضصثقفغعهخحج', 'شسيبلاتنمك', 'ئءؤرلاىةوزظ'
    ];

    function normalizeToken(str) {
      return String(str || '')
        .trim()
        .toLowerCase()
        .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
        .replace(/[أإآ]/g, 'ا')
        .replace(/ة/g, 'ه')
        .replace(/ى/g, 'ي')
        .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
        .replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
        .replace(/[\s\-_.]+/g, '');
    }

    function getPersonalTokens() {
      var tokens = [];
      var seen = {};
      function add(raw, minLen) {
        var t = normalizeToken(raw);
        if (t.length >= minLen && !seen[t]) {
          seen[t] = 1;
          tokens.push(t);
        }
      }
      var firstEl = form.querySelector('input[name="field_first_name[0][value]"]');
      var lastEl = form.querySelector('input[name="field_last_name[0][value]"]');
      var mailEl = form.querySelector('input[name="mail"]');

      [firstEl, lastEl].forEach(function (el) {
        if (!el || !el.value) return;
        add(el.value, 3);
        String(el.value).trim().split(/\s+/).forEach(function (p) { add(p, 3); });
      });

      if (mailEl && mailEl.value && mailEl.value.indexOf('@') !== -1) {
        var parts = String(mailEl.value).trim().split('@');
        var local = parts[0] || '';
        var domMain = (parts[1] || '').split('.')[0] || '';
        add(local, 3);
        local.split(/[._+\-]+/).forEach(function (p) { add(p, 3); });
        var normDom = normalizeToken(domMain);
        if (normDom.length >= 4 && !COMMON_DOMAINS[normDom]) {
          add(normDom, 4);
        }
      }
      return tokens;
    }

    function evaluateNist(val) {
      var chars = Array.from(String(val || ''));
      var len = chars.length;
      if (len === 0) {
        return { level: 0, label: '', tip: '', valid: false, error: '' };
      }
      if (!String(val).trim()) {
        return {
          level: 1,
          label: 'ضعيفة جداً',
          tip: 'لا يمكن أن تتكون كلمة المرور من مسافات فقط',
          valid: false,
          error: 'لا يمكن أن تتكون كلمة المرور من مسافات فقط.'
        };
      }
      if (len > 64) {
        return {
          level: 1,
          label: 'ضعيفة جداً',
          tip: 'الحد الأقصى 64 حرفاً',
          valid: false,
          error: 'الحد الأقصى لكلمة المرور هو 64 حرفاً.'
        };
      }
      if (len < 10) {
        var rem = 10 - len;
        return {
          level: 1,
          label: 'ضعيفة جداً',
          tip: 'أضف ' + rem + (rem === 1 ? ' حرفاً إضافياً' : (rem === 2 ? ' حرفين إضافيين' : ' أحرف أخرى')) + ' (10 على الأقل)',
          valid: false,
          error: 'يجب أن تتكون كلمة المرور من 10 أحرف على الأقل.'
        };
      }

      var normPass = normalizeToken(val);
      var personal = getPersonalTokens();
      for (var i = 0; i < personal.length; i++) {
        if (normPass.indexOf(personal[i]) !== -1) {
          return {
            level: 1,
            label: 'ضعيفة جداً',
            tip: 'تجنّب تضمين اسمك أو بريدك الإلكتروني',
            valid: false,
            error: 'تجنّب تضمين اسمك أو بريدك الإلكتروني داخل كلمة المرور.'
          };
        }
      }

      if (COMMON_SET[normPass]) {
        return {
          level: 1,
          label: 'ضعيفة جداً',
          tip: 'كلمة شائعة — اختر عبارة فريدة وأقوى',
          valid: false,
          error: 'كلمة المرور شائعة جداً وسهلة التخمين — اختر عبارة أقوى وفريدة.'
        };
      }

      var freq = {};
      var uniqueCount = 0;
      chars.forEach(function (c) {
        if (!freq[c]) {
          freq[c] = 0;
          uniqueCount++;
        }
        freq[c]++;
      });

      if (uniqueCount < 5) {
        return {
          level: 1,
          label: 'ضعيفة جداً',
          tip: 'أضف أحرفاً أو كلمات أكثر تنوّعاً',
          valid: false,
          error: 'كلمة المرور قليلة التنوّع — استخدم أحرفاً أو كلمات أكثر تنوّعاً.'
        };
      }

      var pool = 0;
      if (AR_LETTER_RE.test(val)) pool += 36;
      if (/[a-z]/.test(val)) pool += 26;
      if (/[A-Z]/.test(val)) pool += 26;
      if (DIGIT_RE.test(val)) pool += 10;
      if (/[^A-Za-z0-9\u0621-\u064A\u0660-\u0669\u0671-\u06D3\u06F0-\u06F9]/.test(val)) pool += 33;
      if (pool < 10) pool = 10;

      var penalty = 0;
      var ords = chars.map(function (c) { return c.toLowerCase().codePointAt(0); });
      for (var j = 1; j < len; j++) {
        if (chars[j] === chars[j - 1]) {
          penalty++;
        } else if (j >= 2) {
          var d1 = ords[j - 1] - ords[j - 2];
          var d2 = ords[j] - ords[j - 1];
          if ((d1 === 1 && d2 === 1) || (d1 === -1 && d2 === -1)) {
            penalty++;
          }
        }
      }
      KB_ROWS.forEach(function (row) {
        var rChars = Array.from(row);
        for (var k = 0; k <= rChars.length - 4; k++) {
          var sub = rChars.slice(k, k + 4).join('');
          if (normPass.indexOf(sub) !== -1) penalty += 2;
        }
      });

      var effLen = Math.max(1, len - penalty);
      var shannon = 0;
      Object.keys(freq).forEach(function (ch) {
        var p = freq[ch] / len;
        shannon -= p * (Math.log(p) / Math.LN2);
      });
      var poolBits = effLen * (Math.log(pool) / Math.LN2);
      var entropy = Math.min(poolBits, effLen * shannon * 2.1);

      if (entropy < 36) {
        return {
          level: 1,
          label: 'ضعيفة جداً',
          tip: 'سهلة التخمين — استخدم عبارة أطول أو حروفاً عربية',
          valid: false,
          error: 'كلمة المرور ضعيفة أو سهلة التخمين — استخدم عبارة أطول أو ادمج حروفاً عربية مع أرقام ورموز.'
        };
      }
      if (entropy < 45) {
        return {
          level: 2,
          label: 'ضعيفة',
          tip: 'أضف كلمة أو رقماً أو رمزاً لتقويتها',
          valid: false,
          error: 'كلمة المرور ضعيفة أو سهلة التخمين — استخدم عبارة أطول أو ادمج حروفاً عربية مع أرقام ورموز.'
        };
      }
      if (entropy < 65) {
        return {
          level: 3,
          label: 'جيدة',
          tip: 'جيدة — إضافة حرف أو رمز مثل (\u2066! @ # $ % & * +\u2069) ترفعها إلى قوية جداً',
          valid: true,
          error: ''
        };
      }
      return {
        level: 4,
        label: 'قوية جداً',
        tip: 'ممتازة ومقاومة للتخمين',
        valid: true,
        error: ''
      };
    }

    var meter = document.createElement('div');
    meter.className = 'ac-pass-meter';
    meter.dataset.level = '0';
    meter.hidden = true;
    meter.innerHTML =
      '<div class="ac-pass-meter__bars" aria-hidden="true">' +
      '<span class="ac-pass-meter__bar"></span>' +
      '<span class="ac-pass-meter__bar"></span>' +
      '<span class="ac-pass-meter__bar"></span>' +
      '<span class="ac-pass-meter__bar"></span>' +
      '</div>' +
      '<div class="ac-pass-meter__meta" aria-live="polite">' +
      '<span class="ac-pass-meter__tip"></span>' +
      '<span class="ac-pass-meter__label"></span>' +
      '</div>';

    var meterTip = meter.querySelector('.ac-pass-meter__tip');
    var meterLabel = meter.querySelector('.ac-pass-meter__label');

    var anchor = item1.querySelector('.ac-caps-warning') || item1.querySelector('.ac-pass-field-wrap') || pass1;
    anchor.insertAdjacentElement('afterend', meter);

    function syncMeter() {
      var val = String(pass1.value || '');
      if (!val.length) {
        meter.hidden = true;
        meter.dataset.level = '0';
        meterTip.textContent = '';
        meterLabel.textContent = '';
        pass1.setCustomValidity('');
        return;
      }
      var res = evaluateNist(val);
      meter.hidden = false;
      meter.dataset.level = String(res.level);
      meterTip.textContent = res.tip;
      meterLabel.textContent = res.label;
      pass1.setCustomValidity(res.valid ? '' : res.error);
    }

    if (!pass1.dataset.acPassPolicyBound) {
      pass1.dataset.acPassPolicyBound = '1';
      pass1.addEventListener('input', syncMeter);
      pass1.addEventListener('blur', syncMeter);

      // Re-check personal-info block if user edits name or email after typing password
      ['input[name="field_first_name[0][value]"]', 'input[name="field_last_name[0][value]"]', 'input[name="mail"]'].forEach(function (sel) {
        var el = form.querySelector(sel);
        if (el) {
          el.addEventListener('input', function () {
            if (pass1.value) syncMeter();
          });
        }
      });
    }

    syncMeter();
  }

  function wrapAndStylePasswordToggle() {
    document.querySelectorAll('input#edit-pass, input[name="pass"], input[name^="pass["]').forEach(function (passInput) {
      var formItem = passInput.closest('.form-item-pass, .form-type-password, .js-form-type-password, .form-item') || passInput.parentElement;
      if (!formItem) return;

      var wrap;
      if (!passInput.parentElement.classList.contains('ac-pass-field-wrap')) {
        wrap = document.createElement('div');
        wrap.className = 'ac-pass-field-wrap';
        passInput.parentNode.insertBefore(wrap, passInput);
        wrap.appendChild(passInput);
      } else {
        wrap = passInput.parentElement;
      }

      var toggle = formItem.querySelector('.shwpd, .eye-close, .eye-open');
      var isCustom = false;
      if (!toggle) {
        toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'shwpd ac-custom-eye';
        isCustom = true;
      }

      if (toggle.parentElement !== wrap) {
        wrap.appendChild(toggle);
      }

      updateEyeIcon(toggle, passInput);

      if (!toggle.dataset.acEyeBound) {
        toggle.dataset.acEyeBound = '1';
        toggle.addEventListener('click', function (e) {
          if (isCustom || toggle.classList.contains('ac-custom-eye')) {
            e.preventDefault();
            var nextType = (passInput.getAttribute('type') || 'password').toLowerCase() === 'password' ? 'text' : 'password';
            passInput.setAttribute('type', nextType);
            updateEyeIcon(toggle, passInput);
          } else {
            setTimeout(function () { updateEyeIcon(toggle, passInput); }, 10);
          }
        });
      }

      bindCapsLockWarning(passInput, wrap);
    });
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

  function enhanceHeaderQuote() {
    var container = document.querySelector('.user-form-page header.content-header .layout-container');
    if (!container || container.querySelector('.ac-header-quote')) return;
    container.classList.add('ac-header-layout');
    var quote = document.createElement('p');
    quote.className = 'ac-header-quote';
    quote.textContent = 'ما لا تُغيّره في حياتك فقد اخترتَ بقاءه، فلا تَلُم إلا نفسك؛ اختر طريقك.';
    container.appendChild(quote);
  }

  function enhanceAuthActionRow() {
    var form = document.querySelector('form.user-register-form, form.user-pass, form.user-login-form');
    if (!form) return;
    var actions = form.querySelector('.form-actions');
    var moreWrap = form.querySelector('.more-links');
    if (!actions || !moreWrap) return;
    var secondaryBtns = moreWrap.querySelectorAll('a.register-button, a.link--more');
    if (!secondaryBtns.length) return;
    actions.classList.add('ac-actions-row');
    secondaryBtns.forEach(function (btn) {
      if (btn.parentElement !== actions) {
        actions.appendChild(btn);
      }
    });
    if (!moreWrap.querySelector('a, button, input')) {
      moreWrap.remove();
    }
  }

  function enhanceLoginPage() {
    document.querySelectorAll('input[type="password"], input[name="pass"], input[name^="pass["], #edit-pass, #edit-name, input[name="name"]').forEach(function (el) {
      syncField(el, '');
    });

    bindNamePartGuards();
    bindEmailGuard();

    var path = window.location.pathname || '';
    var isRegisterPage = path.indexOf('/user/register') !== -1 || !!document.querySelector('form.user-register-form');
    var isAuthPage =
      path.indexOf('/user/login') !== -1 ||
      path.indexOf('/user/password') !== -1 ||
      isRegisterPage ||
      !!document.querySelector('form.user-login-form, form.user-pass, form.user-register-form, .user-form-page');

    if (!isAuthPage) return;

    var logoUrl = (window.drupalSettings && window.drupalSettings.academyLoginUx && window.drupalSettings.academyLoginUx.logoUrl) || '/themes/custom/academy_mercury/images/logo-transparent.png';
    replaceLoginBrandLogo(logoUrl);
    enhanceHeaderQuote();
    enhanceAuthActionRow();
    wrapAndStylePasswordToggle();
    if (isRegisterPage) {
      enhanceRegisterPasswordTip();
      enhanceRegisterPasswordPolicy();
    }

    // Clean Arabic UI copy across Login, Register & Password Reset
    document.querySelectorAll('label').forEach(function (lbl) {
      var raw = (lbl.textContent || '').replace(/\*/g, '').trim();
      var req = lbl.classList.contains('form-required') || !!lbl.querySelector('.form-required');
      if (/^username or email address$/i.test(raw)) {
        lbl.textContent = 'اسم المستخدم أو البريد الإلكتروني';
        if (req) lbl.classList.add('form-required');
      } else if (/^username$/i.test(raw)) {
        lbl.textContent = isRegisterPage ? 'اسم المستخدم' : 'اسم المستخدم أو البريد الإلكتروني';
        if (req) lbl.classList.add('form-required');
      } else if (/^email address$/i.test(raw)) {
        lbl.textContent = 'البريد الإلكتروني';
        if (req) lbl.classList.add('form-required');
      } else if (/^password$/i.test(raw)) {
        lbl.textContent = 'كلمة المرور';
        if (req) lbl.classList.add('form-required');
      } else if (/^confirm password$/i.test(raw)) {
        lbl.textContent = 'تأكيد كلمة المرور';
        if (req) lbl.classList.add('form-required');
      }
    });

    document.querySelectorAll('.form-item-name .description, .form-item-name .form-item__description').forEach(function (d) {
      d.remove();
    });

    document.querySelectorAll('h1, .page-title, .user-form-page__page-title').forEach(function (h) {
      var txt = (h.textContent || '').trim();
      if (/^log\s*in$/i.test(txt)) h.textContent = 'تسجيل الدخول';
      else if (/^create new account$/i.test(txt)) h.textContent = 'إنشاء حساب جديد';
    });

    enhanceAuthSocialRow();

    if (/create new account/i.test(document.title || '')) {
      document.title = document.title.replace(/create new account/i, 'إنشاء حساب جديد');
    }

    document.querySelectorAll('a').forEach(function (a) {
      var raw = (a.textContent || '').trim();
      if (/already have an account\??\s*log\s*in/i.test(raw)) a.textContent = 'لديك حساب بالفعل؟ تسجيل الدخول';
      else if (/^create new account$/i.test(raw)) a.textContent = 'إنشاء حساب جديد';
      else if (/forgot your password\??/i.test(raw)) a.textContent = 'هل نسيت كلمة المرور؟';
      else if (/back to login/i.test(raw)) a.textContent = 'العودة إلى تسجيل الدخول';
      else if (/^log\s*in$/i.test(raw)) a.textContent = 'تسجيل الدخول';
    });
  }

  function enhanceAuthSocialRow() {
    var path = window.location.pathname || '';
    var isRegisterPage = path.indexOf('/user/register') !== -1 || !!document.querySelector('form.user-register-form');
    var isLoginPage = path.indexOf('/user/login') !== -1 || !!document.querySelector('form.user-login-form');
    if (!isLoginPage && !isRegisterPage) return;

    var titleEl = document.querySelector('h1.user-form-page__page-title, .user-form-page__page-title');
    if (!titleEl || document.querySelector('.ac-social-auth')) return;

    // Exact RTL visual order (right -> left): Google, GitHub, TikTok, Facebook, X
    var providers = [
      {
        id: 'google',
        name: 'Google',
        path: 'M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z'
      },
      {
        id: 'github',
        name: 'GitHub',
        path: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12'
      },
      {
        id: 'tiktok',
        name: 'TikTok',
        path: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z'
      },
      {
        id: 'facebook',
        name: 'Facebook',
        path: 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.5 9.101 11.647Z'
      },
      {
        id: 'x',
        name: 'X',
        path: 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z'
      },
      {
        id: 'apple',
        name: 'Apple',
        path: 'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701'
      },
      {
        id: 'linkedin',
        name: 'LinkedIn',
        path: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z'
      }
    ];

    var wrap = document.createElement('div');
    wrap.className = 'ac-social-auth';
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', isRegisterPage ? 'التسجيل السريع عبر حسابات التواصل' : 'تسجيل الدخول السريع عبر حسابات التواصل');

    var row = document.createElement('div');
    row.className = 'ac-social-auth__row';

    var notice = document.createElement('p');
    notice.className = 'ac-social-auth__notice';
    notice.setAttribute('role', 'status');
    notice.setAttribute('aria-live', 'polite');
    notice.hidden = true;

    var hideTimer = null;
    var svgNS = 'http://www.w3.org/2000/svg';

    providers.forEach(function (p) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ac-social-btn ac-social-btn--' + p.id;
      btn.setAttribute('data-provider', p.id);
      var label = (isRegisterPage ? 'التسجيل عبر ' : 'تسجيل الدخول عبر ') + p.name;
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);

      var svg = document.createElementNS(svgNS, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');

      var pathEl = document.createElementNS(svgNS, 'path');
      pathEl.setAttribute('d', p.path);
      svg.appendChild(pathEl);
      btn.appendChild(svg);

      btn.addEventListener('click', function () {
        notice.textContent = (isRegisterPage
          ? 'التسجيل السريع عبر ' + p.name + ' قريباً — يمكنك إكمال النموذج أدناه الآن.'
          : 'تسجيل الدخول السريع عبر ' + p.name + ' قريباً — يمكنك الدخول بالبريد الإلكتروني أدناه الآن.');
        notice.hidden = false;
        if (hideTimer) window.clearTimeout(hideTimer);
        hideTimer = window.setTimeout(function () {
          notice.hidden = true;
        }, 4500);
      });

      row.appendChild(btn);
    });

    var divider = document.createElement('div');
    divider.className = 'ac-social-auth__divider';
    divider.setAttribute('aria-hidden', 'true');
    divider.innerHTML = '';

    wrap.appendChild(row);
    wrap.appendChild(notice);
    wrap.appendChild(divider);
    titleEl.insertAdjacentElement('afterend', wrap);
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
