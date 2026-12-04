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

  function filterDigitsOnly(str) {
    var m = String(str || '').match(DIGIT_ONLY_RE);
    return m ? m.join('') : '';
  }

  function toAsciiDigits(str) {
    var arabic = '٠١٢٣٤٥٦٧٨٩';
    var persian = '۰۱۲۳۴۵۶۷۸۹';
    return String(str || '').replace(/[٠-٩]/g, function (d) {
      return String(arabic.indexOf(d));
    }).replace(/[۰-۹]/g, function (d) {
      return String(persian.indexOf(d));
    });
  }

  function normalizeMobileDigits(raw) {
    var out = toAsciiDigits(raw);
    out = out.replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069\u061C\uFEFF]/g, '');
    out = out.replace(/[\s\-\.\(\)\/]+/g, '');
    return out.trim();
  }

  function matchCountryByFullValue(fullValue, countries) {
    var norm = normalizeMobileDigits(fullValue);
    if (!norm) return null;
    if (norm.indexOf('00') === 0) norm = '+' + norm.slice(2);
    if (norm.charAt(0) !== '+') return null;

    var sorted = countries.slice().sort(function (a, b) {
      return b.dial.length - a.dial.length;
    });
    for (var i = 0; i < sorted.length; i++) {
      if (norm.indexOf(sorted[i].dial) === 0) {
        return { country: sorted[i], local: norm.slice(sorted[i].dial.length) };
      }
    }
    return null;
  }

  function enhanceMobileSplitField() {
    var countries = window.AC_COUNTRY_CODES || [
      { iso: 'EG', flag: '🇪🇬', dial: '+20', ar: 'مصر', en: 'Egypt', min: 10, max: 11, stripZero: true, isArab: true }
    ];

    document.querySelectorAll('[data-ac-mobile-input]').forEach(function (hiddenSource) {
      if (hiddenSource.dataset.acMobileSplitReady) return;
      hiddenSource.dataset.acMobileSplitReady = '1';

      var formItem = hiddenSource.closest('.form-item, .js-form-item') || hiddenSource.parentElement;
      if (formItem) {
        formItem.querySelectorAll('.form-item__description, .description').forEach(function (d) { d.remove(); });
      }
      var selected = countries[0]; // Default Egypt (+20)
      var initialLocal = '';

      if (hiddenSource.value) {
        var matched = matchCountryByFullValue(hiddenSource.value, countries);
        if (matched) {
          selected = matched.country;
          initialLocal = filterDigitsOnly(matched.local);
        } else {
          initialLocal = filterDigitsOnly(hiddenSource.value);
        }
      }

      // Hide original Drupal input (kept in DOM for native form submission)
      hiddenSource.classList.add('ac-mobile-source-hidden');
      hiddenSource.setAttribute('tabindex', '-1');
      hiddenSource.setAttribute('aria-hidden', 'true');
      hiddenSource.removeAttribute('required');

      // Split row: LTR so [Flag + Dial] is on LEFT, numeric local input on RIGHT in same row
      var row = document.createElement('div');
      row.className = 'ac-mobile-row';
      row.setAttribute('dir', 'ltr');

      var pickerWrap = document.createElement('div');
      pickerWrap.className = 'ac-country-picker';

      var trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'ac-country-picker__trigger';
      trigger.setAttribute('aria-haspopup', 'listbox');
      trigger.setAttribute('aria-expanded', 'false');

      var panel = document.createElement('div');
      panel.className = 'ac-country-picker__panel';
      panel.setAttribute('dir', 'rtl');
      panel.hidden = true;

      var searchInput = document.createElement('input');
      searchInput.type = 'text';
      searchInput.className = 'ac-country-picker__search';
      searchInput.placeholder = 'ابحث عن الدولة أو الكود (مثل: مصر، 966)...';
      searchInput.setAttribute('autocomplete', 'off');

      var list = document.createElement('div');
      list.className = 'ac-country-picker__list';
      list.setAttribute('role', 'listbox');

      panel.appendChild(searchInput);
      panel.appendChild(list);
      pickerWrap.appendChild(trigger);
      pickerWrap.appendChild(panel);

      var localInput = document.createElement('input');
      localInput.type = 'text';
      localInput.className = 'ac-mobile-local form-text form-element form-element--type-text';
      localInput.setAttribute('inputmode', 'numeric');
      localInput.setAttribute('autocomplete', 'tel-national');
      localInput.setAttribute('dir', 'ltr');
      localInput.required = true;
      localInput.value = initialLocal;

      row.appendChild(pickerWrap);
      row.appendChild(localInput);
      hiddenSource.parentNode.insertBefore(row, hiddenSource.nextSibling);

      function updateTriggerAndConstraints() {
        trigger.innerHTML =
          '<span class="ac-country-picker__flag">' + selected.flag + '</span>' +
          '<span class="ac-country-picker__dial">' + selected.dial + '</span>' +
          '<span class="ac-country-picker__caret" aria-hidden="true">▾</span>';
        trigger.setAttribute('title', selected.ar + ' (' + selected.dial + ')');

        localInput.maxLength = selected.max;
        localInput.placeholder = selected.iso === 'EG' ? '1001234567' : (selected.iso === 'SA' ? '551234567' : '123456789');

        syncToHidden();
      }

      function syncToHidden() {
        var filtered = filterDigitsOnly(localInput.value);
        if (filtered.length > selected.max) {
          filtered = filtered.slice(0, selected.max);
        }
        if (localInput.value !== filtered) {
          localInput.value = filtered;
        }

        var ascii = toAsciiDigits(filtered);
        if (!ascii) {
          hiddenSource.value = '';
          localInput.setCustomValidity('يرجى إدخال رقم الجوال.');
          return;
        }

        var effective = ascii;
        if (selected.stripZero && effective.charAt(0) === '0' && effective.length > selected.min) {
          effective = effective.replace(/^0+/, '');
        }

        if (ascii.length < selected.min || ascii.length > selected.max) {
          var rangeTxt = selected.min === selected.max
            ? (selected.min + ' أرقام')
            : ('بين ' + selected.min + ' و' + selected.max + ' رقماً');
          localInput.setCustomValidity('يرجى إدخال رقم جوال صحيح (' + rangeTxt + ').');
        } else {
          localInput.setCustomValidity('');
        }

        hiddenSource.value = selected.dial + effective;
      }

      function renderCountryList(query) {
        var q = String(query || '').trim().toLowerCase();
        var qAscii = toAsciiDigits(q);
        list.innerHTML = '';
        var frag = document.createDocumentFragment();
        var addedOtherDivider = false;
        var count = 0;

        countries.forEach(function (c) {
          if (q) {
            var hay = (c.ar + ' ' + c.en + ' ' + c.dial + ' ' + c.iso).toLowerCase();
            if (hay.indexOf(q) === -1 && hay.indexOf(qAscii) === -1) return;
          } else if (!c.isArab && !addedOtherDivider) {
            addedOtherDivider = true;
            var div = document.createElement('div');
            div.className = 'ac-country-picker__divider';
            div.textContent = 'باقي دول العالم';
            frag.appendChild(div);
          }

          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ac-country-picker__option' + (c.iso === selected.iso && c.dial === selected.dial ? ' is-selected' : '');
          btn.setAttribute('role', 'option');
          btn.innerHTML =
            '<span class="ac-country-picker__opt-flag">' + c.flag + '</span>' +
            '<span class="ac-country-picker__opt-name">' + c.ar + '</span>' +
            '<span class="ac-country-picker__opt-dial" dir="ltr">' + c.dial + '</span>';
          btn.addEventListener('click', function () {
            selected = c;
            closePanel();
            updateTriggerAndConstraints();
            localInput.focus();
          });
          frag.appendChild(btn);
          count++;
        });

        if (!count) {
          var empty = document.createElement('div');
          empty.className = 'ac-country-picker__empty';
          empty.textContent = 'لا توجد دولة مطابقة';
          frag.appendChild(empty);
        }
        list.appendChild(frag);
      }

      function openPanel() {
        panel.hidden = false;
        trigger.setAttribute('aria-expanded', 'true');
        searchInput.value = '';
        renderCountryList('');
        setTimeout(function () { searchInput.focus(); }, 10);
      }

      function closePanel() {
        panel.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
      }

      trigger.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (panel.hidden) openPanel();
        else closePanel();
      });

      searchInput.addEventListener('input', function () {
        renderCountryList(searchInput.value);
      });

      document.addEventListener('click', function (e) {
        if (!panel.hidden && !pickerWrap.contains(e.target)) {
          closePanel();
        }
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !panel.hidden) {
          closePanel();
          trigger.focus();
        }
      });

      // Strict numeric-only guard: blocks letters/symbols immediately; allows 0-9 & Arabic/Persian digits
      localInput.addEventListener('keydown', function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        var allowedKeys = ['Backspace', 'Delete', 'Tab', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
        if (allowedKeys.indexOf(e.key) !== -1) return;
        if (!/^[0-9\u0660-\u0669\u06F0-\u06F9]$/.test(e.key)) {
          e.preventDefault();
        }
      });

      localInput.addEventListener('paste', function (e) {
        var clip = e.clipboardData || window.clipboardData;
        var pasted = clip ? clip.getData('text') : '';
        if (!pasted) return;
        e.preventDefault();
        var matched = matchCountryByFullValue(pasted, countries);
        if (matched) {
          selected = matched.country;
          localInput.value = filterDigitsOnly(matched.local).slice(0, selected.max);
          updateTriggerAndConstraints();
        } else {
          localInput.value = filterDigitsOnly(pasted).slice(0, selected.max);
          syncToHidden();
        }
      });

      localInput.addEventListener('input', syncToHidden);
      localInput.addEventListener('blur', syncToHidden);

      var form = hiddenSource.closest('form');
      if (form) {
        form.addEventListener('submit', function () {
          syncToHidden();
        });
      }

      updateTriggerAndConstraints();
    });
  }

  function bindEmailGuard() {
    var EMAIL_CHAR_RE = /^[A-Za-z0-9._%+\-@]$/;
    var EMAIL_STRIP_RE = /[^A-Za-z0-9._%+\-@]/g;

    document.querySelectorAll('[data-ac-email-input], .user-register-form input[type="email"]').forEach(function (input) {
      var formItem = input.closest('.form-item, .js-form-item') || input.parentElement;
      var warn = formItem ? formItem.querySelector('.ac-email-warning') : null;
      if (!warn) {
        warn = document.createElement('div');
        warn.className = 'ac-email-warning';
        warn.setAttribute('role', 'alert');
        warn.textContent = 'أنت تحاول الكتابة بالعربية';
        warn.hidden = true;
        input.insertAdjacentElement('afterend', warn);
      }

      function sanitizeEmail(showWarningOnArabic) {
        var raw = String(input.value || '');
        var hadArabic = ARABIC_RE.test(raw);
        var clean = raw.replace(EMAIL_STRIP_RE, '');
        if (raw !== clean) {
          input.value = clean;
        }
        if (showWarningOnArabic && hadArabic) {
          warn.hidden = false;
        } else if (showWarningOnArabic && clean.length > 0 && !hadArabic) {
          warn.hidden = true;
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
          warn.hidden = false;
          return;
        }
        if (!EMAIL_CHAR_RE.test(e.key)) {
          e.preventDefault();
          return;
        }
        warn.hidden = true;
      });

      input.addEventListener('paste', function (e) {
        var clip = e.clipboardData || window.clipboardData;
        var pasted = clip ? clip.getData('text') : '';
        if (pasted && ARABIC_RE.test(pasted)) {
          warn.hidden = false;
        }
      });

      input.addEventListener('input', function () { sanitizeEmail(true); });
      input.addEventListener('change', function () { sanitizeEmail(true); });
      input.addEventListener('blur', function () {
        sanitizeEmail(false);
        warn.hidden = true;
      });
    });
  }

  function bindNamePartGuards() {
    var NAME_ALLOWED_RE = /[\u0621-\u064A\u0660-\u0669\u06F0-\u06F9A-Za-z0-9 ]/g;
    var NAME_CHAR_RE = /^[\u0621-\u064A\u0660-\u0669\u06F0-\u06F9A-Za-z0-9 ]$/;

    document.querySelectorAll('[data-ac-name-part]').forEach(function (input) {
      if (input.dataset.acNameBound) return;
      input.dataset.acNameBound = '1';
      input.maxLength = 25;

      input.addEventListener('keydown', function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        var nav = ['Backspace', 'Delete', 'Tab', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
        if (nav.indexOf(e.key) !== -1) return;
        if (e.key === ' ') {
          var pos = typeof input.selectionStart === 'number' ? input.selectionStart : input.value.length;
          if (pos === 0 || input.value.charAt(pos - 1) === ' ') {
            e.preventDefault();
          }
          return;
        }
        if (!NAME_CHAR_RE.test(e.key)) {
          e.preventDefault();
        }
      });

      input.addEventListener('input', function () {
        var m = String(input.value || '').match(NAME_ALLOWED_RE);
        var clean = m ? m.join('') : '';
        clean = clean.replace(/^\s+/, '').replace(/\s{2,}/g, ' ').slice(0, 25);
        if (input.value !== clean) input.value = clean;
      });

      input.addEventListener('blur', function () {
        var trimmed = String(input.value || '').trim();
        if (input.value !== trimmed) input.value = trimmed;
      });
    });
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
    var pass1 = document.querySelector('form.user-register-form input[name="pass[pass1]"]');
    if (!pass1) return;
    var formItem = pass1.closest('.form-item--pass-pass1, .js-form-type-password, .form-item');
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
    trigger.textContent = '؟';

    var pop = document.createElement('span');
    pop.className = 'ac-pass-tip__popover';
    pop.setAttribute('role', 'tooltip');
    pop.textContent =
      'معظم هجمات التخمين وكلمات المرور المسرّبة تعتمد على قواميس وأحرف إنجليزية فقط. استخدام الحروف العربية يوسّع نطاق الاحتمالات بشكل هائل ويجعل كسر كلمة المرور أصعب بكثير، خصوصاً عند دمجها مع أرقام ورموز.';

    trigger.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var open = help.classList.toggle('is-open');
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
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

  function enhanceLoginPage() {
    document.querySelectorAll('input[type="password"], input[name="pass"], input[name^="pass["], #edit-pass, #edit-name, input[name="name"]').forEach(function (el) {
      syncField(el, '');
    });

    bindNamePartGuards();
    bindEmailGuard();
    enhanceMobileSplitField();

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
    wrapAndStylePasswordToggle();
    if (isRegisterPage) {
      enhanceRegisterPasswordTip();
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
