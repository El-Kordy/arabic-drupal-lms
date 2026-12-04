/**
 * @file
 * Academy Mercury — Interactive RTL half-star course rating & low-rating feedback modal.
 */
(function (Drupal, once) {
  'use strict';

  var STAR_POLY = '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>';
  var modalBackdrop = null;
  var activeEscHandler = null;

  function syncScrollLock() {
    if (typeof window.acSyncShellOverlays === 'function') {
      window.acSyncShellOverlays();
      return;
    }
    var locked = !!document.querySelector('.ac-coffee-overlay.is-open, .ac-rating-modal-backdrop.is-open');
    document.documentElement.classList.toggle('ac-scroll-locked', locked);
  }

  function openCourseForumSection() {
    var qaTab =
      document.querySelector('[data-ac-tab="qa"]') ||
      document.querySelector('[data-tab="qa"]') ||
      Array.prototype.find.call(document.querySelectorAll('[role="tab"], .ac-course-tabs button'), function (el) {
        return (el.textContent || '').indexOf('الأسئلة') !== -1 || (el.textContent || '').indexOf('منتدى') !== -1;
      });

    if (qaTab) {
      qaTab.click();
      qaTab.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    var forumLink = document.querySelector('a[href*="/forum"], a[href*="forum"]');
    if (forumLink && forumLink.href) {
      window.location.href = forumLink.href;
      return;
    }
    window.location.href = '/forum';
  }

  function closeModal() {
    if (!modalBackdrop) return;
    if (activeEscHandler) {
      document.removeEventListener('keydown', activeEscHandler);
      activeEscHandler = null;
    }
    var target = modalBackdrop;
    modalBackdrop = null;
    target.classList.remove('is-open');
    syncScrollLock();
    window.setTimeout(function () {
      if (target.parentNode) {
        target.parentNode.removeChild(target);
      }
    }, 200);
  }

  function openLowRatingModal(opts) {
    if (modalBackdrop) closeModal();

    var starsHtml = '';
    for (var i = 1; i <= 5; i++) {
      var isFull = opts.rating >= i;
      var isHalf = !isFull && opts.rating >= i - 0.5;
      var fillSvg = (isFull || isHalf)
        ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="#facc15" stroke="#eab308" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="position:absolute;inset:0;display:block;' + (isHalf ? 'clip-path:inset(0 0 0 50%);' : '') + '" aria-hidden="true">' + STAR_POLY + '</svg>'
        : '';
      starsHtml +=
        '<span class="ac-rating-modal__star-wrap">' +
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#a1a1aa" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="display:block;" aria-hidden="true">' + STAR_POLY + '</svg>' +
          fillSvg +
        '</span>';
    }

    var wrap = document.createElement('div');
    wrap.className = 'ac-rating-modal-backdrop';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'ac-rating-modal-title');
    wrap.innerHTML =
      '<div class="ac-rating-modal">' +
        '<button type="button" class="ac-rating-modal__close" data-rating-close aria-label="إغلاق" title="إغلاق">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
        '</button>' +
        '<img src="/themes/custom/academy_mercury/images/logo-transparent.png" alt="شعار webnd.me" class="ac-rating-modal__logo" />' +
        '<div class="ac-rating-modal__stars" aria-hidden="true">' + starsHtml + '</div>' +
        '<h3 id="ac-rating-modal-title" class="ac-rating-modal__title">رأيك يهمنا جداً!</h3>' +
        '<p class="ac-rating-modal__desc" data-rating-desc></p>' +
        '<form class="ac-rating-modal__form" data-rating-form>' +
          '<textarea class="ac-rating-modal__textarea" data-rating-textarea placeholder="اكتب سبب تقييمك أو ما الذي تمنيت تحسينه في الكورس..."></textarea>' +
          '<div class="ac-rating-modal__actions">' +
            '<button type="submit" class="ac-rating-modal__submit">إرسال التقييم</button>' +
            '<div class="ac-rating-modal__help-wrap" data-help-wrap>' +
              '<button type="button" class="ac-rating-modal__help-btn" data-help-btn aria-label="هل تواجه صعوبة؟">' +
                '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>' +
              '</button>' +
              '<div class="ac-rating-modal__help-popover" role="tooltip">' +
                '<div class="ac-rating-modal__help-card">' +
                  '<div class="ac-rating-modal__help-row"><p class="ac-rating-modal__help-text">إذا كنت تواجه صعوبة في أي شيء، يرجى إخبارنا وسنساعدك فوراً.</p></div>' +
                  '<button type="button" class="ac-rating-modal__forum-btn" data-forum-btn><span>فتح باب النقاش؛ فأمرك يهمنا.</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</form>' +
      '</div>';

    var descEl = wrap.querySelector('[data-rating-desc]');
    var courseLabel = opts.courseTitle ? ' لكورس «' + opts.courseTitle + '»' : '';
    if (descEl) {
      descEl.textContent = 'نقدّر صراحتك وتقييمك' + courseLabel + ' — ملاحظاتك مهمة للغاية وتساعدنا على تحسين الشرح وتطوير المحتوى. هل يمكنك إخبارنا بسبب تقييمك؟';
    }

    document.body.appendChild(wrap);
    modalBackdrop = wrap;
    window.requestAnimationFrame(function () {
      wrap.classList.add('is-open');
      syncScrollLock();
    });

    wrap.addEventListener('click', function (e) {
      if (e.target === wrap) closeModal();
    });
    wrap.querySelector('[data-rating-close]').addEventListener('click', closeModal);

    var helpWrap = wrap.querySelector('[data-help-wrap]');
    wrap.querySelector('[data-help-btn]').addEventListener('click', function () {
      helpWrap.classList.toggle('is-help-open');
    });
    wrap.querySelector('[data-forum-btn]').addEventListener('click', function () {
      closeModal();
      openCourseForumSection();
    });

    wrap.querySelector('[data-rating-form]').addEventListener('submit', function (e) {
      e.preventDefault();
      var reason = (wrap.querySelector('[data-rating-textarea]').value || '').trim();
      try {
        window.localStorage.setItem('ac_course_rating_feedback:' + opts.courseId, JSON.stringify({
          rating: opts.rating,
          reason: reason,
          ts: Date.now(),
        }));
      } catch (err) {}

      var form = wrap.querySelector('[data-rating-form]');
      var thanks = document.createElement('div');
      thanks.className = 'ac-rating-modal__thanks';
      thanks.textContent = 'شكراً لمشاركتك رأيك! تم استلام ملاحظتك وسنعمل على تحسين التجربة.';
      form.replaceWith(thanks);

      if (typeof opts.onSubmitted === 'function') opts.onSubmitted();
      window.setTimeout(closeModal, 1450);
    });

    activeEscHandler = function (e) {
      if (e.key === 'Escape') closeModal();
    };
    document.addEventListener('keydown', activeEscHandler);
  }

  Drupal.behaviors.academyCourseRating = {
    attach: function (context) {
      once('ac-course-rating', '[data-ac-course-rating]', context).forEach(function (widget) {
        var courseId = widget.getAttribute('data-course-id') || window.location.pathname;
        var courseTitle = widget.getAttribute('data-course-title') || '';
        var storageKey = 'ac_course_rating:' + courseId;
        var starsGroup = widget.querySelector('.ac-course-rating__stars');
        var btns = Array.prototype.slice.call(widget.querySelectorAll('[data-rating-value]'));
        var statusEl = widget.querySelector('[data-rating-status]');
        var rerateBtn = widget.querySelector('[data-rating-rerate]');

        if (!starsGroup) return;

        var saved = 0;
        try {
          saved = parseFloat(window.localStorage.getItem(storageKey) || '0') || 0;
        } catch (e) {}

        var isLocked = saved > 0;
        var isDragging = false;
        var dragVal = 0;
        var skipNextClick = false;
        var hideHintTimer = null;

        function clearHideTimer() {
          if (hideHintTimer) {
            window.clearTimeout(hideHintTimer);
            hideHintTimer = null;
          }
        }

        function showRerateHint() {
          if (!isLocked || !rerateBtn) return;
          clearHideTimer();
          widget.classList.add('is-rerate-hint');
          rerateBtn.setAttribute('aria-hidden', 'false');
          rerateBtn.setAttribute('tabindex', '0');
        }

        function hideRerateHint() {
          clearHideTimer();
          widget.classList.remove('is-rerate-hint');
          if (rerateBtn) {
            rerateBtn.setAttribute('aria-hidden', 'true');
            rerateBtn.setAttribute('tabindex', '-1');
          }
        }

        function scheduleHideRerateHint() {
          clearHideTimer();
          hideHintTimer = window.setTimeout(function () {
            if (!rerateBtn || document.activeElement !== rerateBtn) {
              hideRerateHint();
            }
          }, 220);
        }

        function setLocked(locked) {
          isLocked = !!locked;
          widget.classList.toggle('is-locked', isLocked);
          if (!isLocked) {
            hideRerateHint();
          }
          paint(null);
        }

        function valueFromClientX(clientX) {
          var rect = starsGroup.getBoundingClientRect();
          if (!rect.width) return 1;
          var ratio = Math.min(1, Math.max(0, (rect.right - clientX) / rect.width));
          var halfSteps = Math.ceil(ratio * 10) / 2;
          return Math.max(1, Math.min(5, halfSteps));
        }

        function paint(previewVal) {
          var active = previewVal !== null ? previewVal : saved;
          btns.forEach(function (btn) {
            var idx = parseInt(btn.getAttribute('data-rating-value'), 10);
            var isFull = active >= idx;
            var isHalf = !isFull && active >= idx - 0.5;
            btn.classList.toggle('is-full', isFull);
            btn.classList.toggle('is-half', isHalf);
            btn.setAttribute('aria-checked', saved === idx ? 'true' : 'false');
            btn.setAttribute(
              'title',
              isLocked
                ? ('تم التقييم (' + saved + '/5) — اضغط لإعادة التقييم')
                : (previewVal !== null ? ('تقييم ' + previewVal + ' من 5') : ('تقييم ' + idx + ' من 5'))
            );
          });
        }

        function renderStatus(text, isError) {
          if (!statusEl) return;
          statusEl.classList.toggle('is-error', !!isError);
          statusEl.textContent = text || '';
        }

        function commitRating(val) {
          if (!val || val < 1 || val > 5) return;

          if (saved > 0 && val === saved) {
            setLocked(true);
            renderStatus('تقييمك الحالي: ' + saved + '/5', false);
            return;
          }

          var wasRated = saved > 0;
          saved = val;
          try {
            window.localStorage.setItem(storageKey, String(val));
          } catch (e) {}
          setLocked(true);

          if (val < 4) {
            renderStatus('تقييمك: ' + val + '/5', false);
            openLowRatingModal({
              courseId: courseId,
              courseTitle: courseTitle,
              rating: val,
              onSubmitted: function () {
                renderStatus('شكراً لملاحظاتك (' + val + '/5)', false);
              },
            });
          } else {
            renderStatus((wasRated ? 'تم تحديث تقييمك (' : 'شكراً لتقييمك (') + val + '/5)', false);
          }
        }

        setLocked(saved > 0);
        if (saved > 0) {
          renderStatus('تقييمك: ' + saved + '/5', false);
        }

        if (rerateBtn) {
          rerateBtn.addEventListener('pointerenter', function () {
            clearHideTimer();
          });

          rerateBtn.addEventListener('blur', function () {
            if (isLocked) scheduleHideRerateHint();
          });

          rerateBtn.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            setLocked(false);
            renderStatus('اختر تقييمك الجديد', false);
            if (e.detail === 0 && btns[0]) {
              btns[0].focus();
            }
          });
        }

        widget.addEventListener('pointerenter', function (e) {
          if (e.pointerType !== 'touch' && isLocked && widget.classList.contains('is-rerate-hint')) {
            clearHideTimer();
          }
        });

        widget.addEventListener('pointerleave', function (e) {
          if (e.pointerType !== 'touch' && isLocked) {
            scheduleHideRerateHint();
          }
        });

        starsGroup.addEventListener('pointerenter', function (e) {
          if (isLocked && e.pointerType !== 'touch') {
            showRerateHint();
          }
        });

        starsGroup.addEventListener('pointermove', function (e) {
          if (isLocked) return;
          dragVal = valueFromClientX(e.clientX);
          paint(dragVal);
        });

        starsGroup.addEventListener('pointerdown', function (e) {
          if (isLocked) {
            e.preventDefault();
            showRerateHint();
            return;
          }
          e.preventDefault();
          isDragging = true;
          if (starsGroup.setPointerCapture) {
            try {
              starsGroup.setPointerCapture(e.pointerId);
            } catch (err) {}
          }
          dragVal = valueFromClientX(e.clientX);
          paint(dragVal);
        });

        starsGroup.addEventListener('pointerup', function (e) {
          if (isLocked || !isDragging) return;
          isDragging = false;
          dragVal = valueFromClientX(e.clientX);
          skipNextClick = true;
          window.setTimeout(function () { skipNextClick = false; }, 60);
          commitRating(dragVal);
        });

        starsGroup.addEventListener('pointercancel', function () {
          isDragging = false;
          paint(null);
        });

        starsGroup.addEventListener('pointerleave', function () {
          if (!isDragging && !isLocked) paint(null);
        });

        btns.forEach(function (btn) {
          btn.addEventListener('focus', function () {
            if (isLocked) {
              showRerateHint();
              return;
            }
            paint(parseFloat(btn.getAttribute('data-rating-value')) || 1);
          });
          btn.addEventListener('blur', function () {
            if (!isDragging && !isLocked) paint(null);
          });
          btn.addEventListener('click', function () {
            if (isLocked) {
              showRerateHint();
              return;
            }
            if (skipNextClick) return;
            commitRating(parseFloat(btn.getAttribute('data-rating-value')) || 1);
          });
        });

        document.addEventListener('pointerdown', function (e) {
          if (widget.contains(e.target)) return;
          if (isLocked) {
            if (widget.classList.contains('is-rerate-hint')) {
              hideRerateHint();
            }
          } else if (saved > 0) {
            isDragging = false;
            setLocked(true);
            renderStatus('تقييمك: ' + saved + '/5', false);
          }
        });

        document.addEventListener('keydown', function (e) {
          if (e.key !== 'Escape') return;
          if (isLocked && widget.classList.contains('is-rerate-hint')) {
            hideRerateHint();
          } else if (!isLocked && saved > 0) {
            isDragging = false;
            setLocked(true);
            renderStatus('تقييمك: ' + saved + '/5', false);
          }
        });
      });
    },
  };
})(Drupal, once);
