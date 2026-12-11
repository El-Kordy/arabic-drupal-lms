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
    var EMAIL_FULL_RE = /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/;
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
      '</svg>';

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
      var open = help.classList.toggle('is-open');
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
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

  function enhanceRegisterPasswordPolicy() {
    var form = document.querySelector('form.user-register-form');
    if (!form) return;
    var pass1 = form.querySelector('input[name="pass[pass1]"]');
    var pass2 = form.querySelector('input[name="pass[pass2]"]');
    if (!pass1) return;

    var AR_LETTER_RE = /[\u0621-\u064A\u0671-\u06D3]/;
    var DIGIT_RE = /[0-9\u0660-\u0669\u06F0-\u06F9]/;
    var SYMBOL_RE = /[^A-Za-z0-9\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\s]/;
    var MIXED_MSG =
      'لا يمكن خلط الحروف العربية والإنجليزية في كلمة المرور — يمكنك استخدام العربية مع الأرقام والرموز فقط، أو الإنجليزية مع الأرقام والرموز فقط.';
    var SPACE_MSG = 'كلمة المرور لا تقبل المسافات.';

    var CHECK_SVG =
      '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
      '<path d="M4.2 8.3L6.8 10.9L11.8 5.2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>';

    var item1 = pass1.closest('.form-item--pass-pass1, .js-form-type-password, .form-item');
    if (!item1 || item1.querySelector('.ac-pass-meter')) return;

    var policyWarn1 = document.createElement('div');
    policyWarn1.className = 'ac-pass-policy-warning';
    policyWarn1.setAttribute('role', 'alert');
    policyWarn1.hidden = true;

    var meter = document.createElement('div');
    meter.className = 'ac-pass-meter';
    meter.dataset.level = '0';
    meter.innerHTML =
      '<div class="ac-pass-meter__bars" aria-hidden="true">' +
      '<span class="ac-pass-meter__bar"></span>' +
      '<span class="ac-pass-meter__bar"></span>' +
      '<span class="ac-pass-meter__bar"></span>' +
      '<span class="ac-pass-meter__bar"></span>' +
      '</div>' +
      '<div class="ac-pass-meter__label" aria-live="polite">قوة كلمة المرور</div>';

    var meterLabel = meter.querySelector('.ac-pass-meter__label');

    var rulesList = document.createElement('ul');
    rulesList.className = 'ac-pass-rules';

    var ruleDefs = [
      { id: 'len', text: '8 أحرف على الأقل', mode: 'all' },
      { id: 'ar', text: 'حروف عربية (حماية مضاعفة ضد هجمات القاموس)', mode: 'ar' },
      { id: 'upper', text: 'حرف إنجليزي كبير (A–Z)', mode: 'en' },
      { id: 'lower', text: 'حرف إنجليزي صغير (a–z)', mode: 'en' },
      { id: 'digit', text: 'رقم (0–9)', mode: 'all' },
      { id: 'symbol', text: 'رمز خاص (مثل: !@#$%-_)', mode: 'all' }
    ];

    var ruleEls = {};
    ruleDefs.forEach(function (r) {
      var li = document.createElement('li');
      li.className = 'ac-pass-rules__item';
      li.dataset.mode = r.mode;
      li.innerHTML =
        '<span class="ac-pass-rules__icon">' + CHECK_SVG + '</span>' +
        '<span class="ac-pass-rules__text">' + r.text + '</span>';
      rulesList.appendChild(li);
      ruleEls[r.id] = li;
    });

    var anchor = item1.querySelector('.ac-caps-warning') || item1.querySelector('.ac-pass-field-wrap') || pass1;
    anchor.insertAdjacentElement('afterend', policyWarn1);
    policyWarn1.insertAdjacentElement('afterend', meter);
    meter.insertAdjacentElement('afterend', rulesList);

    function showWarn(el, msg) {
      if (!msg) {
        el.hidden = true;
        el.textContent = '';
      } else {
        el.textContent = msg;
        el.hidden = false;
      }
    }

    function updateStrengthAndChecklist() {
      var val = String(pass1.value || '');
      var hasAr = AR_LETTER_RE.test(val);
      var hasEn = LATIN_LETTER_RE.test(val);
      var isArabicMode = hasAr && !hasEn;

      var checks = {
        len: val.length >= 8,
        ar: hasAr,
        upper: /[A-Z]/.test(val),
        lower: /[a-z]/.test(val),
        digit: DIGIT_RE.test(val),
        symbol: SYMBOL_RE.test(val)
      };

      ruleDefs.forEach(function (r) {
        var li = ruleEls[r.id];
        var visible = r.mode === 'all' || (isArabicMode ? r.mode === 'ar' : r.mode === 'en');
        li.hidden = !visible;
        li.classList.toggle('is-met', !!checks[r.id]);
      });

      var level = 0;
      var label = 'قوة كلمة المرور';

      if (val.length > 0) {
        if (isArabicMode) {
          var arScore =
            (checks.len ? 1 : 0) +
            (checks.ar ? 1 : 0) +
            (checks.digit ? 1 : 0) +
            (checks.symbol ? 1 : 0) +
            (val.length >= 12 ? 1 : 0);
          if (val.length < 6) level = 1;
          else if (!checks.len || arScore <= 2) level = 2;
          else if (arScore === 3) level = 3;
          else level = 4;
        } else {
          var enScore =
            (checks.len ? 1 : 0) +
            (checks.upper ? 1 : 0) +
            (checks.lower ? 1 : 0) +
            (checks.digit ? 1 : 0) +
            (checks.symbol ? 1 : 0);
          if (val.length < 6) level = 1;
          else if (!checks.len) level = enScore <= 2 ? 1 : 2;
          else if (enScore <= 2) level = 2;
          else if (enScore <= 4 && !(val.length >= 12 && enScore >= 4)) level = 3;
          else level = 4;
        }

        var labels = ['', 'ضعيفة جداً', 'ضعيفة', 'جيدة', 'قوية'];
        label = labels[level];
      }

      meter.dataset.level = String(level);
      meterLabel.textContent = label;
    }

    function attachPolicyGuards(inputEl, warnEl, onUpdate) {
      if (!inputEl || inputEl.dataset.acPassPolicyBound) return;
      inputEl.dataset.acPassPolicyBound = '1';

      inputEl.addEventListener('keydown', function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        var nav = ['Backspace', 'Delete', 'Tab', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
        if (nav.indexOf(e.key) !== -1) return;

        if (e.key === ' ') {
          e.preventDefault();
          showWarn(warnEl, SPACE_MSG);
          return;
        }

        if (e.key && e.key.length === 1) {
          var cur = String(inputEl.value || '');
          var curHasAr = AR_LETTER_RE.test(cur);
          var curHasEn = LATIN_LETTER_RE.test(cur);
          var keyIsAr = AR_LETTER_RE.test(e.key);
          var keyIsEn = LATIN_LETTER_RE.test(e.key);

          if ((curHasAr && keyIsEn) || (curHasEn && keyIsAr)) {
            e.preventDefault();
            showWarn(warnEl, MIXED_MSG);
            return;
          }
          showWarn(warnEl, '');
        }
      });

      inputEl.addEventListener('input', function () {
        var raw = String(inputEl.value || '');
        var warnMsg = '';

        if (/\s/.test(raw)) {
          raw = raw.replace(/\s+/g, '');
          inputEl.value = raw;
          warnMsg = SPACE_MSG;
        }

        var hasAr = AR_LETTER_RE.test(raw);
        var hasEn = LATIN_LETTER_RE.test(raw);
        if (hasAr && hasEn) {
          warnMsg = MIXED_MSG;
          inputEl.setCustomValidity(MIXED_MSG);
        } else {
          inputEl.setCustomValidity('');
        }

        showWarn(warnEl, warnMsg);
        if (onUpdate) onUpdate();
      });

      inputEl.addEventListener('blur', function () {
        var raw = String(inputEl.value || '');
        if (!(AR_LETTER_RE.test(raw) && LATIN_LETTER_RE.test(raw))) {
          showWarn(warnEl, '');
        }
      });
    }

    attachPolicyGuards(pass1, policyWarn1, updateStrengthAndChecklist);

    if (pass2) {
      var item2 = pass2.closest('.form-item--pass-pass2, .js-form-type-password, .form-item');
      if (item2 && !item2.querySelector('.ac-pass-policy-warning')) {
        var policyWarn2 = document.createElement('div');
        policyWarn2.className = 'ac-pass-policy-warning';
        policyWarn2.setAttribute('role', 'alert');
        policyWarn2.hidden = true;
        var anchor2 = item2.querySelector('.ac-caps-warning') || item2.querySelector('.ac-pass-field-wrap') || pass2;
        anchor2.insertAdjacentElement('afterend', policyWarn2);
        attachPolicyGuards(pass2, policyWarn2, null);
      }
    }

    updateStrengthAndChecklist();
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

    wrap.appendChild(row);
    wrap.appendChild(notice);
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
