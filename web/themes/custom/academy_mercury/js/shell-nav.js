/**
 * @file
 * Academy Mercury — Global shell navigation, Cmd+K Arabic search, theme toggle,
 * footer newsletter animation, and automatic password bidi detection.
 */
(function (Drupal, once) {
  'use strict';

  var DESKTOP_BP = 1024;
  var THEME_KEY = 'ac_theme_mode';
  var ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  var LATIN_RE = /[A-Za-z0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/;

  var ICONS = {
    link: '<svg class="ac-cmdk__item-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    book: '<svg class="ac-cmdk__item-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
    terminal: '<svg class="ac-cmdk__item-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/></svg>',
    compass: '<svg class="ac-cmdk__item-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    message: '<svg class="ac-cmdk__item-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    search: '<svg class="ac-cmdk__item-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
  };

  var CATALOG = [
    {
      group: 'الروابط السريعة',
      items: [
        { label: 'الرئيسية', meta: 'الصفحة الرئيسية', url: '/', icon: 'link', keywords: 'home البداية الرئيسية' },
        { label: 'الدورات التدريبية', meta: 'الكتالوج', url: '/courses', icon: 'book', keywords: 'courses دورات كورسات تعلم' },
        { label: 'المسارات التعليمية', meta: 'خطط منظمة', url: '/courses#tracks', icon: 'compass', keywords: 'tracks مسارات خريطة تعلم' },
        { label: 'منتدى النقاشات', meta: 'الأسئلة والأجوبة', url: '/forum', icon: 'message', keywords: 'forum منتدى اسئلة مجتمع' },
        { label: 'المدونة التقنية', meta: 'مقالات وشروحات', url: '/blog', icon: 'book', keywords: 'blog مدونة مقالات' },
      ],
    },
    {
      group: 'الدورات والمسارات',
      items: [
        { label: 'أساسيات لينكس Linux للمبتدئين: مدخلك إلى عالم التقنية', meta: 'مبتدئ · لينكس', url: '/group/1', icon: 'terminal', keywords: 'linux bash لينكس سطر الاوامر مبتدئ' },
        { label: 'البرمجة وبايثون العملية', meta: 'مسار تقني', url: '/courses', icon: 'terminal', keywords: 'python بايثون برمجة' },
        { label: 'تطوير الويب ودروبال CMS', meta: 'مسار تقني', url: '/courses', icon: 'book', keywords: 'drupal web دروبال تطوير ويب' },
        { label: 'الحاويات وإدارة Docker', meta: 'مسار تقني', url: '/courses', icon: 'terminal', keywords: 'docker containers دوكر حاويات' },
      ],
    },
  ];

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeArabic(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .trim();
  }

  function syncScrollLock() {
    if (typeof window.acSyncShellOverlays === 'function') {
      window.acSyncShellOverlays();
      return;
    }
    var drawer = document.getElementById('ac-mobile-drawer');
    var cmdk = document.getElementById('ac-cmdk-backdrop');
    var navOpen = !!(drawer && drawer.classList.contains('is-open'));
    var cmdkOpen = !!(cmdk && !cmdk.hidden);
    var modalOpen = !!document.querySelector('.ac-coffee-overlay.is-open, .ac-rating-modal-backdrop.is-open');
    document.documentElement.classList.toggle('ac-scroll-locked', navOpen || cmdkOpen || modalOpen);

    var backdrop = document.getElementById('ac-drawer-backdrop');
    if (backdrop) {
      backdrop.classList.toggle('is-open', navOpen);
      backdrop.setAttribute('aria-hidden', navOpen ? 'false' : 'true');
    }
  }

  function setDrawerOpen(toggle, drawer, isOpen) {
    if (!toggle || !drawer) return;
    toggle.checked = isOpen;
    toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    drawer.classList.toggle('is-open', isOpen);
    drawer.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
    syncScrollLock();
  }

  function initPasswordBidi() {
    function isPasswordField(el) {
      if (!el || el.tagName !== 'INPUT') return false;
      var type = (el.getAttribute('type') || '').toLowerCase();
      var name = (el.getAttribute('name') || '').toLowerCase();
      return type === 'password' || name === 'pass' || name.indexOf('pass[') === 0;
    }

    function detectDirection(text) {
      for (var i = 0; i < text.length; i++) {
        var ch = text.charAt(i);
        if (ARABIC_RE.test(ch)) return 'rtl';
        if (LATIN_RE.test(ch)) return 'ltr';
      }
      return null;
    }

    function syncPasswordDir(el, incomingChar) {
      var detected = detectDirection(el.value || '');
      if (!detected && incomingChar && incomingChar.length === 1) {
        detected = detectDirection(incomingChar);
      }
      if (!detected) return;
      el.setAttribute('dir', detected);
      el.style.direction = detected;
      el.style.textAlign = detected === 'rtl' ? 'right' : 'left';
    }

    document.addEventListener('keydown', function (e) {
      if (!isPasswordField(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key && e.key.length === 1) syncPasswordDir(e.target, e.key);
    }, true);

    document.addEventListener('beforeinput', function (e) {
      if (!isPasswordField(e.target) || !e.data) return;
      syncPasswordDir(e.target, e.data.charAt(0));
    }, true);

    document.addEventListener('input', function (e) {
      if (!isPasswordField(e.target)) return;
      syncPasswordDir(e.target, '');
    }, true);

    document.addEventListener('paste', function (e) {
      if (!isPasswordField(e.target)) return;
      var clip = e.clipboardData || window.clipboardData;
      var pasted = clip ? clip.getData('text') : '';
      if (pasted) syncPasswordDir(e.target, pasted);
      window.setTimeout(function () { syncPasswordDir(e.target, ''); }, 0);
    }, true);
  }

  Drupal.behaviors.academyShellNav = {
    attach: function (context) {
      // 1. Mobile Navigation Drawer
      once('ac-mobile-nav', '#ac-nav-toggle', context).forEach(function (toggle) {
        var drawer = document.getElementById('ac-mobile-drawer');
        var backdrop = document.getElementById('ac-drawer-backdrop');
        if (!drawer) return;

        toggle.addEventListener('change', function () {
          setDrawerOpen(toggle, drawer, toggle.checked);
        });

        drawer.querySelectorAll('a').forEach(function (link) {
          link.addEventListener('click', function () {
            setDrawerOpen(toggle, drawer, false);
          });
        });

        if (backdrop) {
          backdrop.addEventListener('click', function () {
            if (drawer.classList.contains('is-open')) {
              setDrawerOpen(toggle, drawer, false);
            }
          });
        }

        window.addEventListener('resize', function () {
          if (window.innerWidth >= DESKTOP_BP && toggle.checked) {
            setDrawerOpen(toggle, drawer, false);
          }
        });
      });

      // 2. Arabic RTL Command Palette Search (Ctrl/Cmd + K)
      once('ac-cmdk-search', '#ac-cmdk-backdrop', context).forEach(function (backdrop) {
        var trigger = document.getElementById('ac-search-trigger');
        var input = document.getElementById('ac-cmdk-input');
        var closeBtn = document.getElementById('ac-cmdk-close');
        var listEl = document.getElementById('ac-cmdk-list');
        var countEl = document.getElementById('ac-cmdk-count');
        var navToggle = document.getElementById('ac-nav-toggle');
        var navDrawer = document.getElementById('ac-mobile-drawer');
        if (!input || !listEl) return;

        var flatItems = [];
        var activeIndex = 0;

        function setActiveIndex(nextIdx, scrollIntoView) {
          if (flatItems.length === 0) return;
          activeIndex = (nextIdx + flatItems.length) % flatItems.length;
          listEl.querySelectorAll('.ac-cmdk__item').forEach(function (node, i) {
            var active = i === activeIndex;
            node.classList.toggle('is-active', active);
            if (active && scrollIntoView) {
              node.scrollIntoView({ block: 'nearest' });
            }
          });
        }

        function renderResults(rawQuery) {
          var q = normalizeArabic(rawQuery);
          var html = '';
          flatItems = [];

          CATALOG.forEach(function (section) {
            var matched = section.items.filter(function (item) {
              if (!q) return true;
              return normalizeArabic(item.label + ' ' + item.meta + ' ' + item.keywords).indexOf(q) !== -1;
            });

            if (matched.length > 0) {
              html += '<div class="ac-cmdk__group">';
              html += '<div class="ac-cmdk__group-title">' + escapeHtml(section.group) + '</div>';
              matched.forEach(function (item) {
                var idx = flatItems.length;
                flatItems.push(item);
                html +=
                  '<a href="' + escapeHtml(item.url) + '" class="ac-cmdk__item' + (idx === 0 ? ' is-active' : '') + '" data-cmdk-idx="' + idx + '" role="option">' +
                  '<span class="ac-cmdk__item-main">' + (ICONS[item.icon] || ICONS.link) + '<span class="ac-cmdk__item-label">' + escapeHtml(item.label) + '</span></span>' +
                  '<span class="ac-cmdk__item-meta">' + escapeHtml(item.meta) + '</span>' +
                  '</a>';
              });
              html += '</div>';
            }
          });

          if (rawQuery && rawQuery.trim().length > 0) {
            var trimmed = rawQuery.trim();
            var searchUrl = '/courses?search=' + encodeURIComponent(trimmed);
            var idx = flatItems.length;
            flatItems.push({ label: trimmed, url: searchUrl });
            html += '<div class="ac-cmdk__group">';
            html += '<div class="ac-cmdk__group-title">بحث الموقع</div>';
            html +=
              '<a href="' + escapeHtml(searchUrl) + '" class="ac-cmdk__item' + (idx === 0 ? ' is-active' : '') + '" data-cmdk-idx="' + idx + '" role="option">' +
              '<span class="ac-cmdk__item-main">' + ICONS.search + '<span class="ac-cmdk__item-label">ابحث في جميع الدورات عن «' + escapeHtml(trimmed) + '»</span></span>' +
              '<span class="ac-cmdk__item-meta">Enter</span>' +
              '</a>';
            html += '</div>';
          }

          if (!html) {
            html = '<div class="ac-cmdk__empty">لا توجد نتائج مطابقة لعبارة البحث.</div>';
          }

          listEl.innerHTML = html;
          activeIndex = 0;

          if (countEl) {
            countEl.textContent = flatItems.length + ' نتيجة';
          }

          listEl.querySelectorAll('.ac-cmdk__item').forEach(function (el) {
            el.addEventListener('mouseenter', function () {
              setActiveIndex(parseInt(el.getAttribute('data-cmdk-idx'), 10) || 0, false);
            });
          });
        }

        function openCmdk() {
          if (navToggle && navDrawer && navDrawer.classList.contains('is-open')) {
            setDrawerOpen(navToggle, navDrawer, false);
          }
          backdrop.hidden = false;
          syncScrollLock();
          renderResults(input.value);
          window.setTimeout(function () {
            input.focus();
            input.select();
          }, 20);
        }

        function closeCmdk() {
          backdrop.hidden = true;
          syncScrollLock();
        }

        if (trigger) trigger.addEventListener('click', openCmdk);
        if (closeBtn) closeBtn.addEventListener('click', closeCmdk);

        backdrop.addEventListener('click', function (e) {
          if (e.target === backdrop) closeCmdk();
        });

        input.addEventListener('input', function () {
          renderResults(input.value);
        });

        input.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIndex(activeIndex + 1, true);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIndex(activeIndex - 1, true);
          } else if (e.key === 'Enter') {
            e.preventDefault();
            var target = flatItems[activeIndex];
            if (target && target.url) {
              window.location.href = target.url;
            }
          }
        });

        document.addEventListener('keydown', function (e) {
          if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') {
            e.preventDefault();
            if (backdrop.hidden) {
              openCmdk();
            } else {
              closeCmdk();
            }
          } else if (e.key === 'Escape' && !backdrop.hidden) {
            e.preventDefault();
            closeCmdk();
          }
        });
      });

      // 3. Light / Dark Mode Toggle Hook
      once('ac-theme-toggle', '#ac-theme-toggle', context).forEach(function (themeBtn) {

        var mediaQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

        function getSavedMode() {
          try {
            var v = window.localStorage.getItem(THEME_KEY);
            return v === 'dark' || v === 'light' ? v : null;
          } catch (e) {
            return null;
          }
        }

        var saved = getSavedMode();
        var isDark = saved ? saved === 'dark' : Boolean(mediaQuery && mediaQuery.matches);

        function syncThemeBtn() {
          document.documentElement.setAttribute('data-ac-theme', isDark ? 'dark' : 'light');
          themeBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
          themeBtn.setAttribute('aria-label', isDark ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي');
          themeBtn.setAttribute('title', isDark ? 'الوضع النهاري' : 'الوضع الليلي');

        }

        syncThemeBtn();

        if (mediaQuery && mediaQuery.addEventListener) {
          mediaQuery.addEventListener('change', function (ev) {
            if (!getSavedMode()) {
              isDark = ev.matches;
              syncThemeBtn();
            }
          });
        }

        function applyThemeSmoothly() {
          var root = document.documentElement;
          var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          root.classList.add('ac-theme-switching');

          if (document.startViewTransition && !reduceMotion) {
            var vt = document.startViewTransition(function () {
              syncThemeBtn();
            });
            vt.finished.finally(function () {
              root.classList.remove('ac-theme-switching');
            });
          } else {
            syncThemeBtn();
            window.requestAnimationFrame(function () {
              window.requestAnimationFrame(function () {
                root.classList.remove('ac-theme-switching');
              });
            });
          }
        }

        themeBtn.addEventListener('click', function () {
          isDark = !isDark;
          try {
            window.localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
          } catch (e) {}
          applyThemeSmoothly();
        });
      });

      // 4. Footer Newsletter (spinner -> checkmark animation with validation)
      once('ac-newsletter-form', '[data-ac-newsletter-form]', context).forEach(function (form) {
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var input = form.querySelector('.ac-footer__newsletter-input, input[type="email"]');
          var btn = form.querySelector('.ac-footer__newsletter-btn');
          if (!btn || btn.classList.contains('is-loading') || btn.classList.contains('is-success')) {
            return;
          }
          if (input && (!input.value.trim() || !input.checkValidity())) {
            input.reportValidity();
            return;
          }

          btn.classList.add('is-loading');
          btn.setAttribute('disabled', 'disabled');

          window.setTimeout(function () {
            btn.classList.remove('is-loading');
            btn.classList.add('is-success');
            if (input) input.value = '';

            window.setTimeout(function () {
              btn.classList.remove('is-success');
              btn.removeAttribute('disabled');
            }, 2600);
          }, 850);
        });
      });

      // 5. Global Password Auto-Bidi
      once('ac-password-bidi', 'html').forEach(initPasswordBidi);
    },
  };
})(Drupal, once);
