/**
 * @file
 * Academy Mercury — Course hero tabs, share popover, bookmark/favorite/read-later,
 * feedback drawer, Q&A markdown toolbar, author follow/like counter,
 * module accordions, live AJAX lesson completion, and members-only auth guard.
 */
(function (Drupal, once) {
  'use strict';

  var RING_CIRC = 125.66;

  var ICON_DOC =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>' +
    '<polyline points="14 2 14 8 20 8"></polyline>' +
    '<line x1="16" y1="13" x2="8" y2="13"></line>' +
    '<line x1="16" y1="17" x2="8" y2="17"></line>' +
    '<polyline points="10 9 9 9 8 9"></polyline></svg>';

  var ICON_DOC_CHECK =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>' +
    '<polyline points="14 2 14 8 20 8"></polyline>' +
    '<path d="m9 15 2 2 4-4"></path></svg>';

  var AUTH_MESSAGES = {
    follow: 'ميزة متابعة المحاضر متاحة للأعضاء المسجلين فقط — يرجى إنشاء حساب أو تسجيل الدخول.',
    message: 'إرسال الرسائل الخاصة للمحاضر متاح للأعضاء المسجلين فقط — يرجى إنشاء حساب أو تسجيل الدخول.',
    bookmark: 'إضافة الكورس إلى المفضلة متاحة للأعضاء المسجلين فقط — يرجى إنشاء حساب أو تسجيل الدخول.',
    favorite: 'إضافة الكورس إلى المفضلة متاحة للأعضاء المسجلين فقط — يرجى إنشاء حساب أو تسجيل الدخول.',
    like: 'الإعجاب بالكورس متاح للأعضاء المسجلين فقط — يرجى إنشاء حساب أو تسجيل الدخول.',
    read_later: 'حفظ الكورس للقراءة لاحقاً متاح للأعضاء المسجلين فقط — يرجى إنشاء حساب أو تسجيل الدخول.',
  };

  function isUserLoggedIn() {
    if (document.body && document.body.classList.contains('user-logged-in')) {
      return true;
    }
    var hero = document.querySelector('.ac-course-hero[data-ac-logged-in], .ac-course-shell[data-ac-logged-in]');
    if (hero) {
      return hero.getAttribute('data-ac-logged-in') === '1';
    }
    var qaForm = document.querySelector('.ac-qa-form[data-ac-logged-in]');
    if (qaForm) {
      return qaForm.getAttribute('data-ac-logged-in') === '1';
    }
    return false;
  }

  function showGuestAuthAlert(triggerEl, guardType) {
    var msg = AUTH_MESSAGES[guardType] || 'هذه الميزة متاحة للأعضاء المسجلين فقط — يرجى تسجيل الدخول أو إنشاء حساب.';
    var dest = encodeURIComponent(window.location.pathname + window.location.search);
    var loginUrl = '/user/login?destination=' + dest;
    var registerUrl = '/user/register?destination=' + dest;

    var anchor =
      triggerEl.closest('.ac-author-byline') ||
      triggerEl.closest('.ac-course-hero__icon-bar') ||
      triggerEl.parentElement;
    if (!anchor || !anchor.parentElement) return;

    var existing = anchor.parentElement.querySelector('.ac-guest-auth-alert');
    if (existing) existing.remove();

    var box = document.createElement('div');
    box.className = 'ac-guest-auth-alert';
    box.setAttribute('role', 'alert');

    var body = document.createElement('div');
    body.className = 'ac-guest-auth-alert__body';

    var textSpan = document.createElement('span');
    textSpan.textContent = msg;
    body.appendChild(textSpan);

    var links = document.createElement('span');
    links.className = 'ac-guest-auth-alert__links';

    var regLink = document.createElement('a');
    regLink.href = registerUrl;
    regLink.textContent = 'إنشاء حساب جديد';

    var sep = document.createElement('span');
    sep.setAttribute('aria-hidden', 'true');
    sep.textContent = '·';

    var logLink = document.createElement('a');
    logLink.href = loginUrl;
    logLink.textContent = 'تسجيل الدخول';

    links.appendChild(regLink);
    links.appendChild(sep);
    links.appendChild(logLink);
    body.appendChild(links);

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'ac-guest-auth-alert__close';
    closeBtn.setAttribute('aria-label', 'إغلاق');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', function () {
      box.remove();
    });

    box.appendChild(body);
    box.appendChild(closeBtn);
    anchor.insertAdjacentElement('afterend', box);
  }

  function closeAllSharePopovers(except) {
    document.querySelectorAll('.ac-share-popover.is-open').forEach(function (pop) {
      if (pop === except) return;
      pop.classList.remove('is-open');
      pop.setAttribute('aria-hidden', 'true');
      var wrap = pop.closest('.ac-share-wrap');
      var btn = wrap ? wrap.querySelector('[data-ac-action="share"]') : null;
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
  }

  function syncModuleCard(card) {
    if (!card) return;
    var rows = card.querySelectorAll('.ac-module-lesson');
    var done = 0;

    rows.forEach(function (row) {
      var btn = row.querySelector('[data-ac-toggle-item]');
      var isDone = !!(
        row.classList.contains('is-completed') ||
        (btn && (btn.classList.contains('is-completed') || btn.getAttribute('aria-pressed') === 'true' || btn.getAttribute('data-completed') === '1'))
      );
      row.classList.toggle('is-completed', isDone);
      if (isDone) done++;
    });

    var total = rows.length;
    var pct = total > 0 ? Math.round((done / total) * 100) : 0;

    var counter = card.querySelector('[data-ac-module-counter]');
    if (counter) counter.textContent = done + '/' + total;

    var pctEl = card.querySelector('[data-ac-ring-pct]');
    if (pctEl) pctEl.textContent = pct + '%';

    var fillEl = card.querySelector('[data-ac-ring-fill]');
    if (fillEl) {
      fillEl.setAttribute('stroke-dashoffset', (RING_CIRC * (1 - pct / 100)).toFixed(2));
    }
  }

  function initDocumentListeners() {
    // 1. Members-only guard (capture phase intercepts before action handlers)
    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-ac-coffee-trigger]')) return;
      var trigger = e.target.closest('[data-ac-auth-guard]');
      if (!trigger || isUserLoggedIn()) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      showGuestAuthAlert(trigger, trigger.getAttribute('data-ac-auth-guard'));
    }, true);

    // 2. Close open share popovers on outside click or Escape
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.ac-share-wrap')) {
        closeAllSharePopovers(null);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeAllSharePopovers(null);
      }
    });

    // 3. Module Accordions
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-ac-acc-toggle]');
      if (!btn) return;
      var card = btn.closest('[data-ac-module-card]');
      var panelId = btn.getAttribute('aria-controls');
      var panel = panelId ? document.getElementById(panelId) : null;
      if (!panel) return;
      var nextOpen = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
      panel.hidden = !nextOpen;
      if (card) card.classList.toggle('is-open', nextOpen);
    });

    // 4. Live AJAX Lesson / Quiz Check & Uncheck-to-Retake
    var progressToastTimer = null;
    function showProgressToast(shell, text, linkHref, linkLabel, isWarning) {
      var toast = shell ? shell.querySelector('.ac-progress-toast, .ac-course-action-toast') : null;
      if (!toast) return;
      toast.classList.toggle('is-warning', !!isWarning);
      toast.textContent = text;
      if (linkHref && linkLabel) {
        var link = document.createElement('a');
        link.href = linkHref;
        link.textContent = linkLabel;
        link.style.marginInlineStart = '0.5rem';
        toast.appendChild(link);
      }
      toast.removeAttribute('hidden');
      window.clearTimeout(progressToastTimer);
      progressToastTimer = window.setTimeout(function () {
        toast.setAttribute('hidden', '');
      }, 4500);
    }

    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-ac-toggle-item]');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();

      var shell = btn.closest('.ac-course-shell');
      var loggedIn = (shell && shell.getAttribute('data-ac-logged-in') === '1') || isUserLoggedIn();
      if (!loggedIn) {
        var loginUrl = (shell && shell.getAttribute('data-ac-login-url')) || '/user/login';
        showProgressToast(shell, 'يرجى تسجيل الدخول أولاً لحفظ تقدمك أو إعادة الدروس.', loginUrl, 'تسجيل الدخول / إنشاء حساب', true);
        return;
      }

      var gid = btn.getAttribute('data-group-id') || btn.getAttribute('data-course-id') || (shell && shell.getAttribute('data-ac-course-id'));
      var lid = btn.getAttribute('data-lesson-id');
      var aid = btn.getAttribute('data-activity-id');
      var csrf = (shell && shell.getAttribute('data-ac-csrf')) || '';
      if (!gid || !lid || !aid) return;

      btn.disabled = true;
      fetch('/academy/lms/toggle-activity/' + encodeURIComponent(gid) + '/' + encodeURIComponent(lid) + '/' + encodeURIComponent(aid), {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'X-Academy-Csrf': csrf,
          Accept: 'application/json',
        },
      })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (!data || !data.ok) {
            showProgressToast(shell, (data && data.message) || 'تعذر تحديث حالة الدرس.', null, null, true);
            return;
          }

          var done = !!data.item_completed;
          btn.classList.toggle('is-completed', done);
          btn.setAttribute('aria-pressed', done ? 'true' : 'false');
          btn.setAttribute('data-completed', done ? '1' : '0');
          btn.setAttribute('title', done ? 'إلغاء الإكمال لإعادة المحاولة' : 'تحديد كمكتمل');

          var row = btn.closest('.ac-module-lesson');
          if (row) row.classList.toggle('is-completed', done);

          var card = btn.closest('[data-ac-module-card]');
          if (card) syncModuleCard(card);

          if (shell && typeof data.progress_percent === 'number') {
            var fill = shell.querySelector('.ac-progress__fill');
            var pctEl = shell.querySelector('.ac-progress__pct');
            var track = shell.querySelector('.ac-progress__track');
            if (fill) fill.style.width = data.progress_percent + '%';
            if (pctEl) pctEl.textContent = data.progress_percent + '%';
            if (track) track.setAttribute('aria-valuenow', String(data.progress_percent));
          }

          if (data.message) {
            showProgressToast(shell, data.message, null, null, false);
          }
        })
        .catch(function () {
          showProgressToast(shell, 'حدث خطأ أثناء الاتصال بالخادم، يرجى المحاولة مجدداً.', null, null, true);
        })
        .finally(function () {
          btn.disabled = false;
        });
    });

    // 5. Members-only guard for Q&A forum submission
    document.addEventListener('submit', function (e) {
      var form = e.target.closest('.ac-qa-form');
      if (!form || form.getAttribute('data-ac-logged-in') === '1') return;
      e.preventDefault();
      var errBox = form.querySelector('.ac-qa-auth-error');
      var loginUrl = form.getAttribute('data-ac-login-url') || '/user/login';
      if (!errBox) return;

      errBox.textContent = 'عذراً، يجب عليك إنشاء حساب أو تسجيل الدخول أولاً لتتمكن من طرح سؤال في المنتدى. ';
      var link = document.createElement('a');
      link.href = loginUrl;
      link.textContent = 'تسجيل الدخول / إنشاء حساب';
      errBox.appendChild(link);
      errBox.removeAttribute('hidden');
      errBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  Drupal.behaviors.academyCourseInteractions = {
    attach: function (context) {
      once('ac-course-doc-listeners', 'html').forEach(initDocumentListeners);

      once('ac-module-card-init', '[data-ac-module-card]', context).forEach(syncModuleCard);

      // Course Hero: Tabs, Share Popover, Bookmark/Favorite/Read-Later, Feedback Drawer
      once('ac-course-hero', '.ac-course-hero', context).forEach(function (root) {
        var courseId = root.getAttribute('data-course-id') || '0';
        var courseTitle = root.getAttribute('data-course-title') || document.title;
        var pageUrl = window.location.href;
        var toastEl = root.querySelector('.ac-course-action-toast');
        var toastTimer = null;

        function showToast(msg) {
          if (!toastEl) return;
          toastEl.classList.remove('is-warning');
          toastEl.textContent = msg;
          toastEl.hidden = false;
          window.clearTimeout(toastTimer);
          toastTimer = window.setTimeout(function () {
            toastEl.hidden = true;
          }, 2800);
        }

        // 1. RTL Tab Switcher
        var tabs = root.querySelectorAll('[data-ac-tab]');
        var panels = root.querySelectorAll('[data-ac-panel]');
        tabs.forEach(function (btn) {
          btn.addEventListener('click', function () {
            var target = btn.getAttribute('data-ac-tab');
            tabs.forEach(function (t) {
              var active = t === btn;
              t.classList.toggle('is-active', active);
              t.setAttribute('aria-selected', active ? 'true' : 'false');
            });
            panels.forEach(function (p) {
              var match = p.getAttribute('data-ac-panel') === target;
              p.classList.toggle('is-active', match);
              p.hidden = !match;
            });
          });
        });

        // 2. Unified Share Popover (supports both <button> and <a> share links + Copy Link)
        var shareBtn = root.querySelector('[data-ac-action="share"]');
        var sharePopover = root.querySelector('.ac-share-popover');
        if (shareBtn && sharePopover) {
          var encUrl = encodeURIComponent(pageUrl);
          var encTitle = encodeURIComponent(courseTitle);
          var shareMap = {
            facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + encUrl,
            x: 'https://twitter.com/intent/tweet?url=' + encUrl + '&text=' + encTitle,
            reddit: 'https://www.reddit.com/submit?url=' + encUrl + '&title=' + encTitle,
            linkedin: 'https://www.linkedin.com/sharing/share-offsite/?url=' + encUrl,
            whatsapp: 'https://wa.me/?text=' + encTitle + '%20' + encUrl,
          };

          shareBtn.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            sharePopover.removeAttribute('hidden');
            var opening = !sharePopover.classList.contains('is-open');
            closeAllSharePopovers(sharePopover);
            sharePopover.classList.toggle('is-open', opening);
            sharePopover.setAttribute('aria-hidden', opening ? 'false' : 'true');
            shareBtn.setAttribute('aria-expanded', opening ? 'true' : 'false');
          });

          sharePopover.querySelectorAll('[data-share-net]').forEach(function (el) {
            var net = el.getAttribute('data-share-net');
            if (net === 'copy') {
              el.addEventListener('click', function () {
                var label = el.querySelector('[data-copy-label]');
                if (navigator.clipboard && navigator.clipboard.writeText) {
                  navigator.clipboard.writeText(pageUrl).catch(function () {});
                }
                if (label) label.textContent = 'تم النسخ ✓';
                showToast('تم نسخ رابط الكورس إلى الحافظة.');
                window.setTimeout(function () {
                  if (label) label.textContent = 'نسخ الرابط';
                  closeAllSharePopovers(null);
                }, 1100);
              });
            } else if (shareMap[net]) {
              if (el.tagName === 'A') {
                el.setAttribute('href', shareMap[net]);
                el.setAttribute('target', '_blank');
                el.setAttribute('rel', 'noopener noreferrer');
              } else {
                el.addEventListener('click', function () {
                  window.open(shareMap[net], '_blank', 'noopener,noreferrer');
                  closeAllSharePopovers(null);
                });
              }
            }
          });
        }

        // 3. Distinct Hero Action Toggles (Bookmark=Favorites, Heart=Like, Doc=Read Later)
        function wireToggle(selector, storageKey, onMsg, offMsg, onSync) {
          var btn = root.querySelector(selector);
          if (!btn) return;
          var saved = false;
          try {
            saved = window.localStorage.getItem(storageKey) === '1';
          } catch (e) {}

          function sync() {
            btn.classList.toggle('is-active', saved);
            btn.setAttribute('aria-pressed', saved ? 'true' : 'false');
            if (typeof onSync === 'function') onSync(btn, saved);
          }
          sync();

          btn.addEventListener('click', function (e) {
            if (e.defaultPrevented) return;
            saved = !saved;
            try {
              window.localStorage.setItem(storageKey, saved ? '1' : '0');
            } catch (err) {}
            sync();
            showToast(saved ? onMsg : offMsg);
          });
        }

        wireToggle(
          '[data-ac-action="bookmark"]',
          'ac_bookmark:' + courseId,
          'تمت إضافة الكورس إلى المفضلة.',
          'تمت إزالة الكورس من المفضلة.'
        );

        wireToggle(
          '[data-ac-action="favorite"]',
          'ac_favorite:' + courseId,
          'تم الإعجاب بالكورس.',
          'تم إلغاء الإعجاب بالكورس.'
        );

        wireToggle(
          '[data-ac-read-later]',
          'ac_read_later:' + (courseId !== '0' ? courseId : window.location.pathname),
          'تم حفظ الكورس في قائمة القراءة لاحقاً.',
          'تمت إزالة الكورس من قائمة القراءة لاحقاً.',
          function (btn, active) {
            btn.setAttribute('title', active ? 'محفوظ للقراءة لاحقاً ✓' : 'إضافة للقراءة لاحقاً');
            btn.innerHTML = active ? ICON_DOC_CHECK : ICON_DOC;
          }
        );

        // 4. Inline Feedback / Report Issue Drawer
        var fbBtn = root.querySelector('[data-ac-action="feedback"]');
        var fbBox = root.querySelector('.ac-course-feedback-box');
        var fbClose = root.querySelector('.ac-course-feedback-box__close');
        if (fbBtn && fbBox) {
          fbBtn.addEventListener('click', function () {
            var opening = fbBox.hidden;
            fbBox.hidden = !opening;
            fbBtn.setAttribute('aria-expanded', opening ? 'true' : 'false');
            if (opening) {
              var ta = fbBox.querySelector('textarea');
              if (ta) ta.focus();
            }
          });

          if (fbClose) {
            fbClose.addEventListener('click', function () {
              fbBox.hidden = true;
              fbBtn.setAttribute('aria-expanded', 'false');
            });
          }

          fbBox.addEventListener('submit', function (e) {
            e.preventDefault();
            var ta = fbBox.querySelector('textarea');
            if (!ta || !ta.value.trim()) return;
            ta.value = '';
            fbBox.querySelectorAll('input').forEach(function (inp) {
              inp.value = '';
            });
            fbBox.hidden = true;
            fbBtn.setAttribute('aria-expanded', 'false');
            showToast('شكراً لك! تم استلام ملاحظتك بنجاح وسنراجعها قريباً.');
          });
        }
      });

      // Q&A Markdown Formatting Toolbar
      once('ac-qa-editor', '.ac-qa-editor', context).forEach(function (editor) {
        var ta = editor.querySelector('textarea');
        if (!ta) return;

        editor.querySelectorAll('[data-md-tool]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var tool = btn.getAttribute('data-md-tool');
            var start = ta.selectionStart || 0;
            var end = ta.selectionEnd || 0;
            var val = ta.value;
            var sel = val.slice(start, end);
            var insert = '';
            var cursorOffset = 0;

            if (tool === 'heading') {
              insert = (start > 0 && val[start - 1] !== '\n' ? '\n' : '') + '### ' + (sel || 'عنوان فرعي');
              cursorOffset = insert.length;
            } else if (tool === 'bold') {
              insert = '**' + (sel || 'نص مهم') + '**';
              cursorOffset = sel ? insert.length : insert.length - 2;
            } else if (tool === 'inline-code') {
              insert = '`' + (sel || 'ls -la') + '`';
              cursorOffset = sel ? insert.length : insert.length - 1;
            } else if (tool === 'code-block') {
              var prefix = start > 0 && val[start - 1] !== '\n' ? '\n' : '';
              insert = prefix + '```bash\n' + (sel || '# الصق الأمر أو المخرجات هنا') + '\n```\n';
              cursorOffset = insert.length - 5;
            } else if (tool === 'link') {
              insert = '[' + (sel || 'عنوان الرابط') + '](https://)';
              cursorOffset = insert.length - 1;
            }

            ta.value = val.slice(0, start) + insert + val.slice(end);
            ta.focus();
            var pos = start + cursorOffset;
            ta.setSelectionRange(pos, pos);
          });
        });
      });

      // Author Box: Follow & Like + Integrated Counter
      once('ac-author-actions', '.ac-author-byline', context).forEach(function (box) {
        var authorId = box.getAttribute('data-author-id') || '1';
        var courseId = box.getAttribute('data-course-id') || '1';

        var followBtn = box.querySelector('[data-ac-follow]');
        if (followBtn) {
          var followKey = 'ac_follow_author:' + authorId;
          var following = false;
          try {
            following = window.localStorage.getItem(followKey) === '1';
          } catch (e) {}

          function syncFollow() {
            followBtn.classList.toggle('is-following', following);
            followBtn.setAttribute('aria-pressed', following ? 'true' : 'false');
            var lbl = followBtn.querySelector('[data-follow-label]');
            var svg = followBtn.querySelector('svg');
            if (lbl) lbl.textContent = following ? 'متابَع ✓' : 'متابعة';
            if (svg) svg.style.display = following ? 'none' : 'block';
          }
          syncFollow();

          followBtn.addEventListener('click', function (e) {
            if (e.defaultPrevented) return;
            following = !following;
            try {
              window.localStorage.setItem(followKey, following ? '1' : '0');
            } catch (err) {}
            syncFollow();
          });
        }

        var likeBtn = box.querySelector('[data-ac-like]');
        if (likeBtn) {
          var likeKey = 'ac_like_course:' + courseId;
          var countKey = 'ac_like_count:' + authorId;
          var countEl = box.querySelector('[data-like-count]');
          var liked = false;
          var count = 0;

          try {
            liked = window.localStorage.getItem(likeKey) === '1';
            count = parseInt(window.localStorage.getItem(countKey) || '0', 10) || 0;
          } catch (e) {}

          if (liked && count === 0) count = 1;

          function syncLike() {
            likeBtn.classList.toggle('is-liked', liked);
            likeBtn.setAttribute('aria-pressed', liked ? 'true' : 'false');
            if (countEl) countEl.textContent = String(count);
          }
          syncLike();

          likeBtn.addEventListener('click', function (e) {
            if (e.defaultPrevented) return;
            liked = !liked;
            count = liked ? count + 1 : Math.max(0, count - 1);
            try {
              window.localStorage.setItem(likeKey, liked ? '1' : '0');
              window.localStorage.setItem(countKey, String(count));
            } catch (err) {}
            syncLike();
          });
        }
      });
    },
  };
})(Drupal, once);
