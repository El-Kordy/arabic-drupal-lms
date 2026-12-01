/**
 * @file
 * Modular AI Assistant drawer & shell overlay coordinator (Drupal CMS 2.x + once).
 */
(function (Drupal, once) {
  'use strict';

  var DESKTOP_BP = 1024;
  var AUTO_OPEN_BP = 1280;
  var SHEET_MAX_BP = 500;
  var DESKTOP_PREF_KEY = 'ac_ai_desktop_pref';

  Drupal.behaviors.academyAiAssistant = {
    attach: function (context) {
      once('ac-ai-assistant', '#ac-ai-drawer', context).forEach(function (drawer) {
        var trigger = document.getElementById('ac-ai-trigger');
        var desktopExpand = document.getElementById('ac-ai-desktop-expand');
        var closeBtn = document.getElementById('ac-ai-close');
        var backdrop = document.getElementById('ac-drawer-backdrop');
        var navToggle = document.getElementById('ac-nav-toggle');
        var navDrawer = document.getElementById('ac-mobile-drawer');
        var cmdkBackdrop = document.getElementById('ac-cmdk-backdrop');

        var form = document.getElementById('ac-ai-form');
        var input = document.getElementById('ac-ai-input');
        var scrollBox = document.getElementById('ac-ai-scroll');
        var welcomeEl = document.getElementById('ac-ai-welcome');
        var threadEl = document.getElementById('ac-ai-thread');
        var threadList = document.getElementById('ac-ai-thread-list');
        var clearBtn = document.getElementById('ac-ai-clear');

        function isDesktop() {
          return window.innerWidth >= DESKTOP_BP;
        }

        function isAutoOpenDesktop() {
          return window.innerWidth >= AUTO_OPEN_BP;
        }

        function readDesktopPref() {
          try {
            return window.localStorage.getItem(DESKTOP_PREF_KEY);
          } catch (e) {
            return null;
          }
        }

        function saveDesktopPref(open) {
          if (!isDesktop()) return;
          try {
            window.localStorage.setItem(DESKTOP_PREF_KEY, open ? 'open' : 'closed');
          } catch (e) {
            // Ignore storage errors in private browsing
          }
        }

        function isMobileSheet() {
          return window.innerWidth < SHEET_MAX_BP;
        }

        function autoResize() {
          if (!input) return;
          input.style.height = 'auto';
          input.style.height = Math.min(input.scrollHeight, 132) + 'px';
        }

        var workspace = drawer.closest('.ac-workspace');
        var mainStage = workspace ? workspace.querySelector('.ac-main-stage') : null;
        var footerEl = document.querySelector('.ac-footer');
        var footerRaf = 0;

        function syncFooterOverlap() {
          if (!workspace) return;
          if (!isDesktop() || !footerEl) {
            workspace.style.setProperty('--ac-footer-visible', '0px');
            return;
          }
          var displaceTop = parseFloat(
            window.getComputedStyle(document.documentElement).getPropertyValue('--drupal-displace-offset-top')
          ) || 0;
          var rect = footerEl.getBoundingClientRect();
          var rawVisible = Math.max(0, Math.ceil(window.innerHeight - rect.top));
          var maxVisible = Math.max(0, Math.floor(window.innerHeight - 60 - displaceTop - 180));
          var visible = Math.min(rawVisible, maxVisible);
          workspace.style.setProperty('--ac-footer-visible', visible + 'px');
        }

        function scheduleFooterSync() {
          if (footerRaf) return;
          footerRaf = window.requestAnimationFrame(function () {
            footerRaf = 0;
            syncFooterOverlap();
          });
        }

        window.addEventListener('scroll', scheduleFooterSync, { passive: true });
        window.addEventListener('resize', scheduleFooterSync, { passive: true });

        if (typeof window.ResizeObserver === 'function') {
          var footerResizeObserver = new window.ResizeObserver(scheduleFooterSync);
          if (mainStage) footerResizeObserver.observe(mainStage);
          if (footerEl) footerResizeObserver.observe(footerEl);
        }

        // Mobile virtual keyboard docking via visualViewport (iOS Safari + Android Chrome)
        var vvRaf = 0;

        function syncMobileViewport() {
          if (!isMobileSheet() || !drawer.classList.contains('is-open') || !window.visualViewport) {
            drawer.style.removeProperty('--ac-vvh');
            drawer.style.removeProperty('--ac-vvb');
            return;
          }
          var vv = window.visualViewport;
          var kbBottom = Math.max(0, Math.round(window.innerHeight - (vv.height + vv.offsetTop)));
          drawer.style.setProperty('--ac-vvh', Math.round(vv.height) + 'px');
          drawer.style.setProperty('--ac-vvb', kbBottom + 'px');

          if (kbBottom > 80 && scrollBox && threadEl && !threadEl.hidden) {
            scrollBox.scrollTop = scrollBox.scrollHeight;
          }
        }

        function scheduleMobileViewportSync() {
          if (vvRaf) return;
          vvRaf = window.requestAnimationFrame(function () {
            vvRaf = 0;
            syncMobileViewport();
          });
        }

        if (window.visualViewport) {
          window.visualViewport.addEventListener('resize', scheduleMobileViewportSync);
          window.visualViewport.addEventListener('scroll', scheduleMobileViewportSync);
        }

        function syncOverlays() {
          var aiOpen = drawer.classList.contains('is-open');
          var navOpen = !!(navDrawer && navDrawer.classList.contains('is-open'));
          var cmdkOpen = !!(cmdkBackdrop && !cmdkBackdrop.hidden);
          var overlayAiOpen = aiOpen && !isDesktop();
          var modalOpen = !!document.querySelector('.ac-coffee-overlay.is-open, .ac-rating-modal-backdrop.is-open');
          var anyModalOverlay = overlayAiOpen || navOpen || cmdkOpen || modalOpen;

          document.documentElement.classList.toggle('ac-scroll-locked', anyModalOverlay);

          if (backdrop) {
            var showBackdrop = overlayAiOpen || navOpen;
            backdrop.classList.toggle('is-open', showBackdrop);
            backdrop.classList.toggle('is-sheet', overlayAiOpen && isMobileSheet());
            backdrop.setAttribute('aria-hidden', showBackdrop ? 'false' : 'true');
          }
        }

        function closeNavDrawer() {
          if (!navToggle || !navDrawer) return;
          navToggle.checked = false;
          navToggle.setAttribute('aria-expanded', 'false');
          navDrawer.classList.remove('is-open');
          navDrawer.setAttribute('aria-hidden', 'true');
        }

        function setOpen(open, shouldFocus) {
          if (open && !isDesktop()) {
            closeNavDrawer();
          }

          drawer.classList.toggle('is-open', open);
          drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
          syncOverlays();
          syncFooterOverlap();
          syncMobileViewport();

          // Avoid auto-popping mobile soft keyboard over welcome prompts on phones (<500px)
          if (open && shouldFocus && !isMobileSheet() && input) {
            window.setTimeout(function () {
              try {
                input.focus({ preventScroll: true });
              } catch (e) {
                input.focus();
              }
            }, 240);
          }
        }

        function appendBubble(role, text) {
          if (!threadList) return;
          if (welcomeEl) welcomeEl.hidden = true;
          if (threadEl) threadEl.hidden = false;

          var msg = document.createElement('div');
          msg.className = 'ac-ai-msg ac-ai-msg--' + role;
          msg.textContent = text;
          threadList.appendChild(msg);

          if (scrollBox) {
            scrollBox.scrollTop = scrollBox.scrollHeight;
          }
        }

        function sendPrompt(promptText) {
          var q = (promptText || '').trim();
          if (!q) return;

          appendBubble('user', q);
          if (input) {
            input.value = '';
            autoResize();
          }

          window.setTimeout(function () {
            var courseTitle = document.querySelector('.ac-course-hero__title');
            var ctx = courseTitle ? ' في كورس «' + courseTitle.textContent.trim() + '»' : '';
            appendBubble(
              'assistant',
              'تم استلام سؤالك' + ctx + ': «' + q + '». واجهة المحادثة جاهزة الآن وسيتم ربطها مباشرة بمحرك الذكاء الاصطناعي في الخطوة القادمة.'
            );
          }, 320);
        }

        function clearConversation() {
          if (threadList) threadList.innerHTML = '';
          if (threadEl) threadEl.hidden = true;
          if (welcomeEl) welcomeEl.hidden = false;
          if (scrollBox) scrollBox.scrollTop = 0;
        }

        // Initial desktop state: auto-open >=1280px unless user explicitly closed it (no first-paint jump)
        var savedPref = readDesktopPref();
        var initialOpen = isDesktop() && (savedPref === 'open' || (savedPref !== 'closed' && isAutoOpenDesktop()));
        if (workspace) workspace.classList.add('is-init');
        setOpen(initialOpen, false);
        if (workspace) {
          window.requestAnimationFrame(function () {
            window.requestAnimationFrame(function () {
              workspace.classList.remove('is-init');
            });
          });
        }

        if (trigger) {
          trigger.addEventListener('click', function () {
            var next = !drawer.classList.contains('is-open');
            saveDesktopPref(next);
            setOpen(next, true);
          });
        }

        if (desktopExpand) {
          desktopExpand.addEventListener('click', function () {
            saveDesktopPref(true);
            setOpen(true, true);
          });
        }

        if (closeBtn) {
          closeBtn.addEventListener('click', function () {
            saveDesktopPref(false);
            setOpen(false, false);
          });
        }

        if (backdrop) {
          backdrop.addEventListener('click', function () {
            if (!isDesktop() && drawer.classList.contains('is-open')) {
              setOpen(false, false);
            }
            if (navDrawer && navDrawer.classList.contains('is-open')) {
              closeNavDrawer();
              syncOverlays();
            }
          });
        }

        // Keep mobile nav toggle synced with shared backdrop + strict html/body lock
        if (navToggle) {
          navToggle.addEventListener('change', function () {
            if (navToggle.checked && !isDesktop() && drawer.classList.contains('is-open')) {
              drawer.classList.remove('is-open');
              drawer.setAttribute('aria-hidden', 'true');
            }
            window.requestAnimationFrame(syncOverlays);
          });
        }

        if (clearBtn) {
          clearBtn.addEventListener('click', clearConversation);
        }

        if (form && input) {
          form.addEventListener('submit', function (e) {
            e.preventDefault();
            sendPrompt(input.value);
          });

          input.addEventListener('input', autoResize);
          input.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              sendPrompt(input.value);
            }
          });
        }

        drawer.querySelectorAll('[data-ai-prompt]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            sendPrompt(btn.getAttribute('data-ai-prompt'));
          });
        });

        document.addEventListener('keydown', function (e) {
          if (e.key !== 'Escape') return;
          if (
            (cmdkBackdrop && !cmdkBackdrop.hidden) ||
            document.querySelector('.ac-coffee-overlay.is-open, .ac-rating-modal-backdrop')
          ) {
            return;
          }
          if (drawer.classList.contains('is-open')) {
            saveDesktopPref(false);
            setOpen(false, false);
          } else if (navDrawer && navDrawer.classList.contains('is-open')) {
            closeNavDrawer();
            syncOverlays();
          }
        });

        // Sync cleanly when crossing breakpoints
        var wasDesktop = isDesktop();
        window.addEventListener('resize', function () {
          var nowDesktop = isDesktop();
          if (wasDesktop && !nowDesktop && drawer.classList.contains('is-open')) {
            setOpen(false, false);
          } else {
            syncOverlays();
            syncMobileViewport();
          }
          wasDesktop = nowDesktop;
        });

        // Expose sync helper for any other overlay scripts
        window.acSyncShellOverlays = syncOverlays;
      });
    },
  };
})(Drupal, once);
