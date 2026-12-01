/**
 * @file
 * Academy Mercury — Buy Me a Coffee modal & accessible payment dropdown.
 */
(function (Drupal, once) {
  'use strict';

  var CUP_SIZES = [
    { id: 'small', amount: 30, label: 'كوب صغير', size: 18 },
    { id: 'medium', amount: 50, label: 'كوب وسط', size: 22 },
    { id: 'large', amount: 80, label: 'كوب كبير', size: 26 },
  ];

  var PAYMENT_OPTIONS = [
    { value: 'instapay', label: 'إنستا باي (InstaPay)' },
    { value: 'fawry', label: 'فوري (Fawry)' },
    { value: 'wallet', label: 'محفظة إلكترونية (Vodafone / Orange / Etisalat)' },
    { value: 'card', label: 'بطاقة بنكية (Visa / Mastercard)' },
  ];

  var state = {
    mode: 'preset',
    preset: 50,
    custom: '',
    method: 'instapay',
    dropdownOpen: false,
    author: { name: 'المحاضر', avatar: '', url: '#' },
  };

  function syncScrollLock() {
    if (typeof window.acSyncShellOverlays === 'function') {
      window.acSyncShellOverlays();
      return;
    }
    var locked = !!document.querySelector('.ac-coffee-overlay.is-open, .ac-rating-modal-backdrop.is-open');
    document.documentElement.classList.toggle('ac-scroll-locked', locked);
  }

  function isLoggedIn() {
    if (document.body && document.body.classList.contains('user-logged-in')) return true;
    try {
      if (window.drupalSettings && window.drupalSettings.user && Number(window.drupalSettings.user.uid) > 0) {
        return true;
      }
    } catch (e) {}
    return false;
  }

  function cleanCandidateName(raw) {
    if (!raw) return '';
    var s = String(raw).replace(/\s+/g, ' ').trim();
    s = s.replace(/^(?:المحاضر|المدرب|المؤلف|بواسطة)\s*[:：-]?\s*/g, '');
    s = s.replace(/\s*(?:شراء كوب قهوة للمحاضر|متابعة|إلغاء المتابعة|إعجاب|مشاركة|مراسلة).*$/g, '');
    s = s.replace(/^[:：\-|•\s]+|[:：\-|•\s]+$/g, '').trim();
    if (!s || s === 'المحاضر' || s === 'المدرب' || s.length < 2 || s.length > 80) return '';
    return s;
  }

  function extractAuthorInfo(trigger) {
    var name = '';
    var avatar = '';
    var url = '#';

    if (trigger) {
      name = cleanCandidateName(trigger.getAttribute('data-author-name'));
      var attrUrl = trigger.getAttribute('data-author-url');
      if (attrUrl && attrUrl !== '#') url = attrUrl;
    }

    var scopes = [];
    if (trigger) {
      var box = trigger.closest('.ac-author-byline, .ac-course-hero__author, .ac-author-box, .ac-author');
      if (box) scopes.push(box);
      if (trigger.parentElement) scopes.push(trigger.parentElement);
    }
    document.querySelectorAll('.ac-author-byline, .ac-course-hero__author, .ac-author-box').forEach(function (el) {
      scopes.push(el);
    });

    for (var i = 0; i < scopes.length; i++) {
      var scope = scopes[i];
      if (!scope) continue;

      if (!avatar) {
        var img = scope.querySelector('img');
        if (img && img.src) avatar = img.src;
      }
      if (url === '#') {
        var link = scope.querySelector('a[href*="/user/"]');
        if (link && link.getAttribute('href')) url = link.getAttribute('href');
      }
      if (!name) {
        var nameSelectors = ['[data-author-name]', '.ac-author-byline__name', '.ac-course-hero__author-name', '.username', 'a[href*="/user/"]'];
        for (var j = 0; j < nameSelectors.length; j++) {
          var node = scope.querySelector(nameSelectors[j]);
          if (node && !node.closest('button') && !node.hasAttribute('data-ac-coffee-trigger')) {
            var candidate = cleanCandidateName(node.getAttribute('data-author-name') || node.textContent);
            if (candidate) {
              name = candidate;
              break;
            }
          }
        }
      }
      if (name && avatar) break;
    }

    return {
      name: name || 'المحاضر',
      avatar: avatar,
      url: url,
    };
  }

  function getActiveAmount() {
    if (state.mode === 'preset') return state.preset;
    var n = parseInt(state.custom, 10);
    return isNaN(n) ? 0 : n;
  }

  function isValidAmount() {
    return state.mode === 'preset' ? state.preset >= 30 : getActiveAmount() >= 100;
  }

  function cupIcon(size) {
    return (
      '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/>' +
      '<line x1="6" x2="6" y1="2" y2="4"/><line x1="10" x2="10" y1="2" y2="4"/><line x1="14" x2="14" y1="2" y2="4"/></svg>'
    );
  }

  function closeModal() {
    var overlay = document.getElementById('ac-coffee-overlay');
    if (!overlay) return;
    overlay.classList.remove('is-open');
    var menu = overlay.querySelector('#ac-coffee-method-list');
    var btn = overlay.querySelector('#ac-coffee-method-btn');
    if (menu) menu.setAttribute('hidden', '');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    state.dropdownOpen = false;
    syncScrollLock();
  }

  function ensureModal() {
    var existing = document.getElementById('ac-coffee-overlay');
    if (existing) return existing;

    var overlay = document.createElement('div');
    overlay.id = 'ac-coffee-overlay';
    overlay.className = 'ac-coffee-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'ac-coffee-title');

    var presetsHtml = CUP_SIZES.map(function (c) {
      return (
        '<button type="button" class="ac-coffee-preset' + (c.amount === 50 ? ' is-active' : '') + '" data-preset="' + c.amount + '" aria-pressed="' + (c.amount === 50 ? 'true' : 'false') + '">' +
        cupIcon(c.size) +
        '<span class="ac-coffee-preset__price">' + c.amount + ' ج.م</span>' +
        '<span class="ac-coffee-preset__label">' + c.label + '</span>' +
        '</button>'
      );
    }).join('');

    var optionsHtml = PAYMENT_OPTIONS.map(function (opt) {
      var selected = opt.value === state.method;
      return (
        '<li role="presentation">' +
        '<button type="button" role="option" class="ac-coffee-dropdown__option" data-method-value="' + opt.value + '" aria-selected="' + (selected ? 'true' : 'false') + '">' +
        '<span>' + opt.label + '</span>' +
        '<svg class="ac-coffee-dropdown__check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>' +
        '</button></li>'
      );
    }).join('');

    overlay.innerHTML =
      '<div class="ac-coffee-dialog">' +
        '<div class="ac-coffee-header">' +
          '<div class="ac-coffee-header__title-wrap">' +
            '<span class="ac-coffee-header__icon">' + cupIcon(18) + '</span>' +
            '<h2 id="ac-coffee-title" class="ac-coffee-header__title">هل تود شراء كوب قهوة للمحاضر (المحاضر)؟</h2>' +
          '</div>' +
          '<button type="button" class="ac-coffee-close" data-ac-coffee-close><span>إلغاء</span><span aria-hidden="true">×</span></button>' +
        '</div>' +
        '<div class="ac-coffee-body">' +
          '<div class="ac-coffee-grid">' +
            '<div class="ac-coffee-instructor">' +
              '<div class="ac-coffee-avatar-wrap">' +
                '<div class="ac-coffee-avatar" id="ac-coffee-avatar">م</div>' +
                '<span class="ac-coffee-avatar-badge" dir="ltr">&gt;_</span>' +
              '</div>' +
              '<h3 class="ac-coffee-instructor__name" id="ac-coffee-instructor-name">المحاضر</h3>' +
              '<p class="ac-coffee-instructor__role">محاضر لينكس وإدارة الخوادم</p>' +
              '<p class="ac-coffee-instructor__blurb">مساهمتك البسيطة تشجّع المحاضر على إعداد المزيد من الدروس العملية المجانية وتحديث المحتوى باستمرار.</p>' +
              '<div class="ac-coffee-tags">' +
                '<div class="ac-coffee-tags__row" dir="ltr">' +
                  '<span class="ac-coffee-tag--group">DevOps</span>' +
                  '<span class="ac-coffee-tag--group">Sysadmin</span>' +
                  '<span class="ac-coffee-tag--group">AWS Cloud Practitioner</span>' +
                '</div>' +
                '<div class="ac-coffee-tags__row" dir="ltr">' +
                  '<span class="ac-coffee-tag--skill">Linux</span>' +
                  '<span class="ac-coffee-tag--skill">Git</span>' +
                  '<span class="ac-coffee-tag--skill">Bash</span>' +
                  '<span class="ac-coffee-tag--skill">Docker</span>' +
                '</div>' +
              '</div>' +
              '<div class="ac-coffee-instructor__actions">' +
                '<a id="ac-coffee-profile-link" href="#" class="ac-coffee-btn-outline">ملف المحاضر</a>' +
                '<button type="button" class="ac-coffee-btn-outline" data-ac-coffee-close>دورات المحاضر</button>' +
              '</div>' +
            '</div>' +
            '<div class="ac-coffee-details">' +
              '<h3 class="ac-coffee-section-title">تفاصيل الدعم</h3>' +
              '<div class="ac-coffee-field">' +
                '<span id="ac-coffee-method-label" class="ac-coffee-field__label">وسيلة الدفع</span>' +
                '<div class="ac-coffee-dropdown" id="ac-coffee-dropdown">' +
                  '<button type="button" id="ac-coffee-method-btn" class="ac-coffee-dropdown__trigger" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="ac-coffee-method-label ac-coffee-method-text" aria-controls="ac-coffee-method-list">' +
                    '<span id="ac-coffee-method-text" class="ac-coffee-dropdown__value">' + PAYMENT_OPTIONS[0].label + '</span>' +
                    '<svg class="ac-coffee-dropdown__chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>' +
                  '</button>' +
                  '<ul id="ac-coffee-method-list" class="ac-coffee-dropdown__menu" role="listbox" aria-labelledby="ac-coffee-method-label" hidden>' +
                    optionsHtml +
                  '</ul>' +
                '</div>' +
              '</div>' +
              '<div class="ac-coffee-field" id="ac-coffee-guest-name-wrap">' +
                '<label for="ac-coffee-guest-name">اسمك (اختياري)</label>' +
                '<input id="ac-coffee-guest-name" type="text" class="ac-coffee-input" placeholder="مثال: أحمد محمد" />' +
              '</div>' +
              '<div class="ac-coffee-field">' +
                '<label for="ac-coffee-note">رسالة قصيرة للمحاضر (اختياري)</label>' +
                '<input id="ac-coffee-note" type="text" class="ac-coffee-input" placeholder="شكراً على الشرح المبسط والعملي..." />' +
              '</div>' +
              '<div class="ac-coffee-field">' +
                '<span class="ac-coffee-field__label">هل تود إظهار اسمك ضمن قائمة الداعمين؟</span>' +
                '<div class="ac-coffee-radios">' +
                  '<label class="ac-coffee-radio"><input type="radio" name="ac_coffee_public" value="yes" checked /><span>نعم</span></label>' +
                  '<label class="ac-coffee-radio"><input type="radio" name="ac_coffee_public" value="no" /><span>لا (داعم مجهول)</span></label>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="ac-coffee-amount-section">' +
            '<div class="ac-coffee-amount-grid">' +
              '<div>' +
                '<div class="ac-coffee-section-title" style="margin-bottom:10px;">اختر حجم كوب القهوة</div>' +
                '<div class="ac-coffee-presets">' + presetsHtml + '</div>' +
              '</div>' +
              '<div class="ac-coffee-or">أو</div>' +
              '<div>' +
                '<label for="ac-coffee-custom" class="ac-coffee-section-title" style="display:block;margin-bottom:10px;">اشترِ له عبوة قهوة (مبلغ مخصص)</label>' +
                '<div class="ac-coffee-custom-box" id="ac-coffee-custom-box">' +
                  '<input id="ac-coffee-custom" type="number" inputmode="numeric" min="100" step="10" placeholder="أدخل المبلغ (مثال: 150)" />' +
                  '<span class="ac-coffee-currency">ج.م</span>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<button type="button" id="ac-coffee-submit" class="ac-coffee-submit">' +
              cupIcon(17) +
              '<span id="ac-coffee-submit-text">إهداء القهوة للمحاضر · 50 ج.م</span>' +
            '</button>' +
            '<p class="ac-coffee-thanks">نشكرك على مبادرتك الكريمة للمساعدة في تحسين جودة الموقع ومحتواه.</p>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(overlay);

    var methodBtn = overlay.querySelector('#ac-coffee-method-btn');
    var methodList = overlay.querySelector('#ac-coffee-method-list');
    var methodText = overlay.querySelector('#ac-coffee-method-text');
    var customInput = overlay.querySelector('#ac-coffee-custom');
    var customBox = overlay.querySelector('#ac-coffee-custom-box');
    var submitBtn = overlay.querySelector('#ac-coffee-submit');
    var submitText = overlay.querySelector('#ac-coffee-submit-text');

    function setDropdownOpen(open) {
      state.dropdownOpen = open;
      methodBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        methodList.removeAttribute('hidden');
      } else {
        methodList.setAttribute('hidden', '');
      }
    }

    function syncAmountUI() {
      overlay.querySelectorAll('.ac-coffee-preset').forEach(function (btn) {
        var active = state.mode === 'preset' && Number(btn.getAttribute('data-preset')) === state.preset;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      customBox.classList.toggle('is-active', state.mode === 'custom');
      var valid = isValidAmount();
      submitBtn.disabled = !valid;
      submitText.textContent = valid
        ? 'إهداء القهوة للمحاضر · ' + getActiveAmount() + ' ج.م'
        : 'اختر كوب قهوة أو أدخل مبلغاً (100 ج.م على الأقل)';
    }

    methodBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      setDropdownOpen(!state.dropdownOpen);
    });

    methodList.addEventListener('click', function (e) {
      var optBtn = e.target.closest('[data-method-value]');
      if (!optBtn) return;
      state.method = optBtn.getAttribute('data-method-value');
      var matched = PAYMENT_OPTIONS.find(function (o) { return o.value === state.method; });
      if (matched) methodText.textContent = matched.label;
      methodList.querySelectorAll('[data-method-value]').forEach(function (b) {
        b.setAttribute('aria-selected', b === optBtn ? 'true' : 'false');
      });
      setDropdownOpen(false);
      methodBtn.focus();
    });

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay || e.target.closest('[data-ac-coffee-close]')) {
        closeModal();
        return;
      }
      if (state.dropdownOpen && !e.target.closest('#ac-coffee-dropdown')) {
        setDropdownOpen(false);
      }
    });

    overlay.querySelectorAll('.ac-coffee-preset').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.mode = 'preset';
        state.preset = Number(btn.getAttribute('data-preset'));
        syncAmountUI();
      });
    });

    customInput.addEventListener('focus', function () {
      state.mode = 'custom';
      syncAmountUI();
    });

    customInput.addEventListener('input', function () {
      state.mode = 'custom';
      state.custom = customInput.value.replace(/[^\d]/g, '');
      customInput.value = state.custom;
      syncAmountUI();
    });

    submitBtn.addEventListener('click', function () {
      if (!isValidAmount()) return;
      submitText.textContent = 'شكراً لدعمك ' + state.author.name + ' (' + getActiveAmount() + ' ج.م) ✓';
      window.setTimeout(function () {
        closeModal();
        syncAmountUI();
      }, 1500);
    });

    document.addEventListener('keydown', function (e) {
      if (!overlay.classList.contains('is-open') || e.key !== 'Escape') return;
      if (state.dropdownOpen) {
        e.preventDefault();
        e.stopPropagation();
        setDropdownOpen(false);
        methodBtn.focus();
      } else {
        closeModal();
      }
    });

    syncAmountUI();
    return overlay;
  }

  function openModal(trigger) {
    var overlay = ensureModal();
    state.author = extractAuthorInfo(trigger);

    var titleEl = overlay.querySelector('#ac-coffee-title');
    var nameEl = overlay.querySelector('#ac-coffee-instructor-name');
    var avatarEl = overlay.querySelector('#ac-coffee-avatar');
    var profileLink = overlay.querySelector('#ac-coffee-profile-link');
    var guestWrap = overlay.querySelector('#ac-coffee-guest-name-wrap');

    titleEl.textContent = 'هل تود شراء كوب قهوة للمحاضر (' + state.author.name + ')؟';
    nameEl.textContent = state.author.name;
    if (profileLink) profileLink.setAttribute('href', state.author.url || '#');

    avatarEl.textContent = '';
    if (state.author.avatar) {
      var img = document.createElement('img');
      img.src = state.author.avatar;
      img.alt = 'صورة المحاضر ' + state.author.name;
      avatarEl.appendChild(img);
    } else {
      avatarEl.textContent = state.author.name.charAt(0) || 'م';
    }

    if (guestWrap) {
      guestWrap.style.display = isLoggedIn() ? 'none' : 'block';
    }

    overlay.classList.add('is-open');
    syncScrollLock();
  }

  Drupal.behaviors.academyCoffeeModal = {
    attach: function () {
      once('ac-coffee-modal-trigger', 'html').forEach(function () {
        document.addEventListener('click', function (e) {
          var trigger = e.target.closest('[data-ac-coffee-trigger]');
          if (!trigger) return;
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          openModal(trigger);
        }, true);
      });
    },
  };
})(Drupal, once);
