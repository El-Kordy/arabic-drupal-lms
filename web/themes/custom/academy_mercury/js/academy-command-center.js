(function (Drupal, once) {
  'use strict';

  function enhanceCodeBlocks(root) {
    if (!root) return;
    var pres = root.querySelectorAll('pre');
    pres.forEach(function (pre) {
      if (pre.closest('.academy-code-wrap')) return;
      var codeEl = pre.querySelector('code');
      var rawText = (codeEl ? codeEl.textContent : pre.textContent) || '';
      var lang = 'CODE';
      if (codeEl && codeEl.className) {
        var m = codeEl.className.match(/language-([a-z0-9_+-]+)/i);
        if (m && m[1]) lang = m[1].toUpperCase();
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
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(rawText).then(function () {
            copyBtn.textContent = 'تم النسخ ✓';
            copyBtn.classList.add('is-copied');
            setTimeout(function () {
              copyBtn.textContent = 'نسخ';
              copyBtn.classList.remove('is-copied');
            }, 1800);
          });
        }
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

  Drupal.behaviors.academyCommandCenter = {
    attach: function (context) {
      enhanceCodeBlocks(context);

      once('academy-anu-observer', '#anu-application', context).forEach(function (appRoot) {
        enhanceCodeBlocks(appRoot);
        var observer = new MutationObserver(function () {
          enhanceCodeBlocks(appRoot);
        });
        observer.observe(appRoot, { childList: true, subtree: true });
      });
    }
  };
})(Drupal, once);

/* === ACADEMY-GLOBAL-SHELL-JS-START === */
(function (Drupal) {
  Drupal.behaviors.academyGlobalShell = {
    attach: function (context) {
      var toggles = context.querySelectorAll("[data-ac-nav-toggle]");
      toggles.forEach(function (input) {
        if (input.dataset.acBound) return;
        input.dataset.acBound = "1";
        var drawer = document.getElementById(input.getAttribute("aria-controls"));
        var backdrop = document.querySelector("[data-ac-drawer-backdrop]");
        if (!drawer) return;

        function setOpen(open) {
          input.checked = open;
          input.setAttribute("aria-expanded", open ? "true" : "false");
          drawer.classList.toggle("is-open", open);
          drawer.setAttribute("aria-hidden", open ? "false" : "true");
          if (backdrop) backdrop.classList.toggle("is-open", open);
          document.body.classList.toggle("ac-nav-open", open);
        }

        input.addEventListener("change", function () {
          setOpen(input.checked);
        });

        if (backdrop) {
          backdrop.addEventListener("click", function () {
            setOpen(false);
          });
        }

        document.addEventListener("keydown", function (e) {
          if (e.key === "Escape" && input.checked) {
            setOpen(false);
            input.focus();
          }
          if (e.key === "/" && document.activeElement && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
            var searchInput = document.querySelector(".ac-topnav__search-input");
            if (searchInput) {
              e.preventDefault();
              searchInput.focus();
            }
          }
        });

        window.addEventListener("resize", function () {
          if (window.innerWidth >= 1024 && input.checked) {
            setOpen(false);
          }
        });
      });

      var forms = context.querySelectorAll("[data-ac-newsletter-form]");
      forms.forEach(function (form) {
        if (form.dataset.acBound) return;
        form.dataset.acBound = "1";
        form.addEventListener("submit", function (e) {
          e.preventDefault();
          var input = form.querySelector('input[type="email"]');
          var msg = form.querySelector("[data-ac-newsletter-msg]");
          if (!input || !msg) return;
          if (!input.value.trim() || !input.checkValidity()) {
            msg.textContent = "يرجى إدخال بريد إلكتروني صحيح.";
            msg.hidden = false;
            return;
          }
          msg.textContent = "تم تسجيل بريدك بنجاح في النشرة الأسبوعية!";
          msg.hidden = false;
          input.value = "";
        });
      });
    }
  };
})(Drupal);
/* === ACADEMY-GLOBAL-SHELL-JS-END === */

/* === PATCH 2: NAV DRAWER + ARABIC COMMAND PALETTE SEARCH + NEWSLETTER === */
(function () {
  if (window.__acPatch21Init) return;
  window.__acPatch21Init = true;

  function initPatch21() {
    var body = document.body;

    // 1. Full-Screen Slide-From-Right Mobile Drawer
    var toggle = document.getElementById("ac-nav-toggle");
    var drawer = document.getElementById("ac-mobile-drawer");

    function setDrawerOpen(isOpen) {
      if (!toggle || !drawer) return;
      toggle.checked = isOpen;
      toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
      drawer.classList.toggle("is-open", isOpen);
      drawer.setAttribute("aria-hidden", isOpen ? "false" : "true");
      syncScrollLock();
    }

    function syncScrollLock() {
      var drawerOpen = drawer && drawer.classList.contains("is-open");
      var cmdkOpen = backdrop && !backdrop.hidden;
      body.classList.toggle("ac-scroll-locked", !!(drawerOpen || cmdkOpen));
    }

    if (toggle && drawer) {
      toggle.addEventListener("change", function () {
        setDrawerOpen(toggle.checked);
      });

      drawer.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function () {
          setDrawerOpen(false);
        });
      });

      window.addEventListener("resize", function () {
        if (window.innerWidth >= 1024 && toggle.checked) {
          setDrawerOpen(false);
        }
      });
    }

    // 2. Arabic RTL Command Palette Search (Docus / Nuxt UI Style)
    var trigger = document.getElementById("ac-search-trigger");
    var backdrop = document.getElementById("ac-cmdk-backdrop");
    var input = document.getElementById("ac-cmdk-input");
    var closeBtn = document.getElementById("ac-cmdk-close");
    var listEl = document.getElementById("ac-cmdk-list");
    var countEl = document.getElementById("ac-cmdk-count");

    var ICONS = {
      link: '<svg class="ac-cmdk__item-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
      book: '<svg class="ac-cmdk__item-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
      terminal: '<svg class="ac-cmdk__item-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/></svg>',
      compass: '<svg class="ac-cmdk__item-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
      message: '<svg class="ac-cmdk__item-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
      search: '<svg class="ac-cmdk__item-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>'
    };

    var CATALOG = [
      {
        group: "الروابط السريعة",
        items: [
          { label: "الرئيسية", meta: "الصفحة الرئيسية", url: "/", icon: "link", keywords: "home البداية الرئيسية" },
          { label: "الدورات التدريبية", meta: "الكتالوج", url: "/courses", icon: "book", keywords: "courses دورات كورسات تعلم" },
          { label: "المسارات التعليمية", meta: "خطط منظمة", url: "/courses#tracks", icon: "compass", keywords: "tracks مسارات خريطة تعلم" },
          { label: "منتدى النقاشات", meta: "الأسئلة والأجوبة", url: "/forum", icon: "message", keywords: "forum منتدى اسئلة مجتمع" },
          { label: "المدونة التقنية", meta: "مقالات وشروحات", url: "/blog", icon: "book", keywords: "blog مدونة مقالات" }
        ]
      },
      {
        group: "الدورات والمسارات",
        items: [
          { label: "أساسيات لينكس Linux للمبتدئين: مدخلك إلى عالم التقنية", meta: "مبتدئ · لينكس", url: "/group/1", icon: "terminal", keywords: "linux bash لينكس سطر الاوامر مبتدئ" },
          { label: "البرمجة وبايثون العملية", meta: "مسار تقني", url: "/courses", icon: "terminal", keywords: "python بايثون برمجة" },
          { label: "تطوير الويب ودروبال 11", meta: "مسار تقني", url: "/courses", icon: "book", keywords: "drupal web دروبال تطوير ويب" },
          { label: "الحاويات وإدارة Docker", meta: "مسار تقني", url: "/courses", icon: "terminal", keywords: "docker containers دوكر حاويات" }
        ]
      }
    ];

    function normalizeArabic(str) {
      return (str || "")
        .toLowerCase()
        .replace(/[ً-ٰٟ]/g, "")
        .replace(/[أإآ]/g, "ا")
        .replace(/ى/g, "ي")
        .replace(/ة/g, "ه")
        .trim();
    }

    var flatItems = [];
    var activeIndex = 0;

    function renderResults(rawQuery) {
      if (!listEl) return;
      var q = normalizeArabic(rawQuery);
      var html = "";
      flatItems = [];

      CATALOG.forEach(function (section) {
        var matched = section.items.filter(function (item) {
          if (!q) return true;
          var haystack = normalizeArabic(item.label + " " + item.meta + " " + item.keywords);
          return haystack.indexOf(q) !== -1;
        });

        if (matched.length > 0) {
          html += '<div class="ac-cmdk__group">';
          html += '<div class="ac-cmdk__group-title">' + section.group + "</div>";
          matched.forEach(function (item) {
            var idx = flatItems.length;
            flatItems.push(item);
            html +=
              '<a href="' + item.url + '" class="ac-cmdk__item' + (idx === 0 ? " is-active" : "") + '" data-cmdk-idx="' + idx + '" role="option">' +
              '<span class="ac-cmdk__item-main">' + (ICONS[item.icon] || ICONS.link) + '<span class="ac-cmdk__item-label">' + item.label + "</span></span>" +
              '<span class="ac-cmdk__item-meta">' + item.meta + "</span>" +
              "</a>";
          });
          html += "</div>";
        }
      });

      if (rawQuery && rawQuery.trim().length > 0) {
        var trimmed = rawQuery.trim();
        var searchUrl = "/courses?search=" + encodeURIComponent(trimmed);
        var idx = flatItems.length;
        flatItems.push({ label: trimmed, url: searchUrl });
        html += '<div class="ac-cmdk__group">';
        html += '<div class="ac-cmdk__group-title">بحث الموقع</div>';
        html +=
          '<a href="' + searchUrl + '" class="ac-cmdk__item' + (idx === 0 ? " is-active" : "") + '" data-cmdk-idx="' + idx + '" role="option">' +
          '<span class="ac-cmdk__item-main">' + ICONS.search + '<span class="ac-cmdk__item-label">ابحث في جميع الدورات عن «' + trimmed.replace(/[<>&"]/g, "") + "»</span></span>" +
          '<span class="ac-cmdk__item-meta">Enter</span>' +
          "</a>";
        html += "</div>";
      }

      if (!html) {
        html = '<div class="ac-cmdk__empty">لا توجد نتائج مطابقة لعبارة البحث.</div>';
      }

      listEl.innerHTML = html;
      activeIndex = 0;

      if (countEl) {
        countEl.textContent = flatItems.length + " نتيجة";
      }

      listEl.querySelectorAll(".ac-cmdk__item").forEach(function (el) {
        el.addEventListener("mouseenter", function () {
          setActiveIndex(parseInt(el.getAttribute("data-cmdk-idx"), 10) || 0, false);
        });
      });
    }

    function setActiveIndex(nextIdx, scrollIntoView) {
      if (!listEl || flatItems.length === 0) return;
      activeIndex = (nextIdx + flatItems.length) % flatItems.length;
      var nodes = listEl.querySelectorAll(".ac-cmdk__item");
      nodes.forEach(function (node, i) {
        var active = i === activeIndex;
        node.classList.toggle("is-active", active);
        if (active && scrollIntoView) {
          node.scrollIntoView({ block: "nearest" });
        }
      });
    }

    function openCmdk() {
      if (!backdrop || !input) return;
      setDrawerOpen(false);
      backdrop.hidden = false;
      syncScrollLock();
      renderResults(input.value);
      setTimeout(function () {
        input.focus();
        input.select();
      }, 20);
    }

    function closeCmdk() {
      if (!backdrop) return;
      backdrop.hidden = true;
      syncScrollLock();
    }

    if (trigger && backdrop && input) {
      trigger.addEventListener("click", openCmdk);

      if (closeBtn) {
        closeBtn.addEventListener("click", closeCmdk);
      }

      backdrop.addEventListener("click", function (e) {
        if (e.target === backdrop) {
          closeCmdk();
        }
      });

      input.addEventListener("input", function () {
        renderResults(input.value);
      });

      input.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setActiveIndex(activeIndex + 1, true);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setActiveIndex(activeIndex - 1, true);
        } else if (e.key === "Enter") {
          e.preventDefault();
          var target = flatItems[activeIndex];
          if (target && target.url) {
            window.location.href = target.url;
          }
        }
      });

      document.addEventListener("keydown", function (e) {
        if ((e.ctrlKey || e.metaKey) && e.code === "KeyK") {
          e.preventDefault();
          if (backdrop.hidden) {
            openCmdk();
          } else {
            closeCmdk();
          }
        } else if (e.key === "Escape") {
          if (!backdrop.hidden) {
            closeCmdk();
          } else if (toggle && toggle.checked) {
            setDrawerOpen(false);
          }
        }
      });
    }

    // 3. Footer Newsletter Form
    var form = document.getElementById("ac-footer-newsletter");
    var msg = document.getElementById("ac-newsletter-msg");
    if (form && msg) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var emailInput = form.querySelector('input[type="email"]');
        if (!emailInput || !emailInput.value.trim() || emailInput.value.indexOf("@") === -1) {
          msg.style.color = "#f87171";
          msg.textContent = "يرجى إدخال بريد إلكتروني صحيح.";
          return;
        }
        msg.style.color = "#4ade80";
        msg.textContent = "تم تسجيل بريدك بنجاح في النشرة التقنية الأسبوعية.";
        emailInput.value = "";
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPatch21);
  } else {
    initPatch21();
  }
})();
/* === END PATCH 2 === */

/* === PATCH 4: HERO TABS + MONOCHROME SHARE/BOOKMARK/FAVORITE/FEEDBACK === */
(function () {
  if (window.__acPatch4Init) return;
  window.__acPatch4Init = true;

  function initPatch4() {
    document.querySelectorAll(".ac-course-hero").forEach(function (root) {
      var courseId = root.getAttribute("data-course-id") || "0";
      var courseTitle = root.getAttribute("data-course-title") || document.title;
      var pageUrl = window.location.href;
      var toastEl = root.querySelector(".ac-course-action-toast");
      var toastTimer = null;

      function showToast(msg) {
        if (!toastEl) return;
        toastEl.textContent = msg;
        toastEl.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
          toastEl.hidden = true;
        }, 2800);
      }

      // 1. RTL Tab Switcher
      var tabs = root.querySelectorAll("[data-ac-tab]");
      var panels = root.querySelectorAll("[data-ac-panel]");
      tabs.forEach(function (btn) {
        btn.addEventListener("click", function () {
          var target = btn.getAttribute("data-ac-tab");
          tabs.forEach(function (t) {
            var active = t === btn;
            t.classList.toggle("is-active", active);
            t.setAttribute("aria-selected", active ? "true" : "false");
          });
          panels.forEach(function (p) {
            var match = p.getAttribute("data-ac-panel") === target;
            p.classList.toggle("is-active", match);
            p.hidden = !match;
          });
        });
      });

      // 2. Share Popover + Social URLs + Copy Link
      var shareBtn = root.querySelector('[data-ac-action="share"]');
      var sharePopover = root.querySelector(".ac-share-popover");
      if (shareBtn && sharePopover) {
        var encUrl = encodeURIComponent(pageUrl);
        var encTitle = encodeURIComponent(courseTitle);
        var shareMap = {
          facebook: "https://www.facebook.com/sharer/sharer.php?u=" + encUrl,
          x: "https://twitter.com/intent/tweet?url=" + encUrl + "&text=" + encTitle,
          reddit: "https://www.reddit.com/submit?url=" + encUrl + "&title=" + encTitle,
          linkedin: "https://www.linkedin.com/sharing/share-offsite/?url=" + encUrl,
          whatsapp: "https://wa.me/?text=" + encTitle + "%20" + encUrl
        };

        sharePopover.querySelectorAll("[data-share-net]").forEach(function (el) {
          var net = el.getAttribute("data-share-net");
          if (net === "copy") {
            el.addEventListener("click", function () {
              var label = el.querySelector("[data-copy-label]");
              if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(pageUrl);
              }
              if (label) label.textContent = "تم النسخ ✓";
              showToast("تم نسخ رابط الكورس إلى الحافظة.");
              setTimeout(function () {
                if (label) label.textContent = "نسخ الرابط";
                sharePopover.classList.remove("is-open");
                sharePopover.setAttribute("aria-hidden", "true");
                shareBtn.setAttribute("aria-expanded", "false");
              }, 1100);
            });
          } else if (shareMap[net]) {
            el.setAttribute("href", shareMap[net]);
          }
        });

        shareBtn.addEventListener("click", function (e) {
          e.stopPropagation();
          var opening = !sharePopover.classList.contains("is-open");
          sharePopover.classList.toggle("is-open", opening);
          sharePopover.setAttribute("aria-hidden", opening ? "false" : "true");
          shareBtn.setAttribute("aria-expanded", opening ? "true" : "false");
        });

        document.addEventListener("click", function (e) {
          if (sharePopover.classList.contains("is-open") && !sharePopover.contains(e.target) && e.target !== shareBtn) {
            sharePopover.classList.remove("is-open");
            sharePopover.setAttribute("aria-hidden", "true");
            shareBtn.setAttribute("aria-expanded", "false");
          }
        });
      }

      // 3. Read Later & Favorites (persisted per courseId)
      function wireToggle(actionName, storagePrefix, onMsg, offMsg) {
        var btn = root.querySelector('[data-ac-action="' + actionName + '"]');
        if (!btn) return;
        var key = storagePrefix + ":" + courseId;
        var saved = false;
        try {
          saved = localStorage.getItem(key) === "1";
        } catch (e) {}

        function sync() {
          btn.classList.toggle("is-active", saved);
          btn.setAttribute("aria-pressed", saved ? "true" : "false");
        }
        sync();

        btn.addEventListener("click", function () {
          saved = !saved;
          try {
            localStorage.setItem(key, saved ? "1" : "0");
          } catch (e) {}
          sync();
          showToast(saved ? onMsg : offMsg);
        });
      }

      wireToggle("bookmark", "ac_read_later", "تم حفظ الكورس في قائمة القراءة لاحقاً.", "تمت إزالة الكورس من قائمة القراءة لاحقاً.");
      wireToggle("favorite", "ac_favorite", "تمت إضافة الكورس إلى المفضلة.", "تمت إزالة الكورس من المفضلة.");

      // 4. Feedback / Report Issue Inline Drawer
      var fbBtn = root.querySelector('[data-ac-action="feedback"]');
      var fbBox = root.querySelector(".ac-course-feedback-box");
      var fbClose = root.querySelector(".ac-course-feedback-box__close");
      if (fbBtn && fbBox) {
        fbBtn.addEventListener("click", function () {
          var opening = fbBox.hidden;
          fbBox.hidden = !opening;
          fbBtn.setAttribute("aria-expanded", opening ? "true" : "false");
          if (opening) {
            var ta = fbBox.querySelector("textarea");
            if (ta) ta.focus();
          }
        });
        if (fbClose) {
          fbClose.addEventListener("click", function () {
            fbBox.hidden = true;
            fbBtn.setAttribute("aria-expanded", "false");
          });
        }
        fbBox.addEventListener("submit", function (e) {
          e.preventDefault();
          var ta = fbBox.querySelector("textarea");
          if (!ta || !ta.value.trim()) return;
          ta.value = "";
          fbBox.querySelectorAll("input").forEach(function (inp) { inp.value = ""; });
          fbBox.hidden = true;
          fbBtn.setAttribute("aria-expanded", "false");
          showToast("شكراً لك! تم استلام ملاحظتك بنجاح وسنراجعها قريباً.");
        });
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPatch4);
  } else {
    initPatch4();
  }
})();
/* === END PATCH 4 === */

/* === PATCH 4.6: FULL-SCREEN LEFT-TO-RIGHT AI CHAT DRAWER + THEME TOGGLE === */
(function () {
  if (window.__acPatch46Init) return;
  window.__acPatch46Init = true;

  function initPatch46() {
    // 1. Full-Screen AI Chat Drawer (slides Left -> Right covering the whole page)
    var aiTrigger = document.getElementById("ac-ai-trigger");
    var aiDrawer = document.getElementById("ac-ai-drawer");
    var aiClose = document.getElementById("ac-ai-close");
    var aiForm = document.getElementById("ac-ai-form");
    var aiInput = document.getElementById("ac-ai-input");
    var aiMessages = document.getElementById("ac-ai-messages");

    function setAiOpen(open) {
      if (!aiDrawer) return;
      // Close mobile nav drawer if open
      var navToggle = document.getElementById("ac-nav-toggle");
      var navDrawer = document.getElementById("ac-mobile-drawer");
      if (open && navToggle && navDrawer) {
        navToggle.checked = false;
        navDrawer.classList.remove("is-open");
        navDrawer.setAttribute("aria-hidden", "true");
      }
      aiDrawer.classList.toggle("is-open", open);
      aiDrawer.setAttribute("aria-hidden", open ? "false" : "true");
      document.body.classList.toggle("ac-scroll-locked", open && window.innerWidth < 1024);
      if (open && aiInput) {
        setTimeout(function () { try { aiInput.focus({ preventScroll: true }); } catch (e) { aiInput.focus(); } }, 220);
      }
    }

    function appendAiBubble(role, text) {
      if (!aiMessages) return;
      var div = document.createElement("div");
      div.className = "ac-ai-msg ac-ai-msg--" + role;
      div.textContent = text;
      aiMessages.appendChild(div);
      aiMessages.scrollTop = aiMessages.scrollHeight;
    }

    function sendAiPrompt(promptText) {
      var q = (promptText || "").trim();
      if (!q) return;
      appendAiBubble("user", q);
      if (aiInput) aiInput.value = "";
      setTimeout(function () {
        var courseTitle = document.querySelector(".ac-course-hero__title");
        var ctx = courseTitle ? " في كورس «" + courseTitle.textContent.trim() + "»" : "";
        appendAiBubble("assistant", "تم استلام سؤالك" + ctx + ": «" + q + "». واجهة المحادثة جاهزة الآن وسيتم ربطها مباشرة بمحرك الذكاء الاصطناعي في الخطوة القادمة.");
      }, 320);
    }

    if (aiTrigger && aiDrawer) {
      aiTrigger.addEventListener("click", function () {
        setAiOpen(true);
      });
    }
    if (aiClose) {
      aiClose.addEventListener("click", function () {
        setAiOpen(false);
      });
    }
    if (aiForm && aiInput) {
      aiForm.addEventListener("submit", function (e) {
        e.preventDefault();
        sendAiPrompt(aiInput.value);
      });
    }
    if (aiDrawer) {
      aiDrawer.querySelectorAll("[data-ai-prompt]").forEach(function (chip) {
        chip.addEventListener("click", function () {
          sendAiPrompt(chip.getAttribute("data-ai-prompt"));
        });
      });
    }

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && aiDrawer && aiDrawer.classList.contains("is-open")) {
        setAiOpen(false);
      }
    });

    // 2. Light / Dark Mode Toggle Hook (persisted, visual icon switch ready for dark palette later)
    var themeBtn = document.getElementById("ac-theme-toggle");
    if (themeBtn) {
      var sunIcon = themeBtn.querySelector(".ac-icon-sun");
      var moonIcon = themeBtn.querySelector(".ac-icon-moon");
      var isDark = false;
      try { isDark = localStorage.getItem("ac_theme_mode") === "dark"; } catch (e) {}

      function syncThemeBtn() {
        document.documentElement.setAttribute("data-ac-theme", isDark ? "dark" : "light");
        themeBtn.setAttribute("aria-pressed", isDark ? "true" : "false");
        if (sunIcon) sunIcon.hidden = isDark;
        if (moonIcon) moonIcon.hidden = !isDark;
      }
      syncThemeBtn();

      themeBtn.addEventListener("click", function () {
        isDark = !isDark;
        try { localStorage.setItem("ac_theme_mode", isDark ? "dark" : "light"); } catch (e) {}
        syncThemeBtn();
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPatch46);
  } else {
    initPatch46();
  }
})();
/* === END PATCH 4.6 === */

/* === PATCH 4.8: Q&A MARKDOWN TOOLBAR HELPER === */
(function () {
  if (window.__acPatch48Init) return;
  window.__acPatch48Init = true;

  function initQaToolbar() {
    document.querySelectorAll(".ac-qa-editor").forEach(function (editor) {
      var ta = editor.querySelector("textarea");
      if (!ta) return;

      editor.querySelectorAll("[data-md-tool]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var tool = btn.getAttribute("data-md-tool");
          var start = ta.selectionStart || 0;
          var end = ta.selectionEnd || 0;
          var val = ta.value;
          var sel = val.slice(start, end);
          var insert = "";
          var cursorOffset = 0;

          if (tool === "heading") {
            insert = (start > 0 && val[start - 1] !== "\n" ? "\n" : "") + "### " + (sel || "عنوان فرعي");
            cursorOffset = insert.length;
          } else if (tool === "bold") {
            insert = "**" + (sel || "نص مهم") + "**";
            cursorOffset = sel ? insert.length : insert.length - 2;
          } else if (tool === "inline-code") {
            insert = "`" + (sel || "ls -la") + "`";
            cursorOffset = sel ? insert.length : insert.length - 1;
          } else if (tool === "code-block") {
            var prefix = start > 0 && val[start - 1] !== "\n" ? "\n" : "";
            insert = prefix + "```bash\n" + (sel || "# الصق الأمر أو المخرجات هنا") + "\n```\n";
            cursorOffset = insert.length - 5;
          } else if (tool === "link") {
            insert = "[" + (sel || "عنوان الرابط") + "](https://)";
            cursorOffset = insert.length - 1;
          }

          ta.value = val.slice(0, start) + insert + val.slice(end);
          ta.focus();
          var pos = start + cursorOffset;
          ta.setSelectionRange(pos, pos);
        });
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initQaToolbar);
  } else {
    initQaToolbar();
  }
})();
/* === END PATCH 4.8 === */

/* === PATCH 4.9: AUTHOR FOLLOW & THUMBS-UP INTERACTIONS === */
(function () {
  if (window.__acPatch49Init) return;
  window.__acPatch49Init = true;

  function initAuthorActions() {
    document.querySelectorAll(".ac-author-byline").forEach(function (box) {
      var authorId = box.getAttribute("data-author-id") || "1";
      var courseId = box.getAttribute("data-course-id") || "1";

      var followBtn = box.querySelector("[data-ac-follow]");
      if (followBtn) {
        var fKey = "ac_follow_author:" + authorId;
        var following = false;
        try { following = localStorage.getItem(fKey) === "1"; } catch (e) {}

        function syncFollow() {
          followBtn.classList.toggle("is-following", following);
          followBtn.setAttribute("aria-pressed", following ? "true" : "false");
          var lbl = followBtn.querySelector("[data-follow-label]");
          var svg = followBtn.querySelector("svg");
          if (lbl) lbl.textContent = following ? "متابَع ✓" : "متابعة";
          if (svg) svg.style.display = following ? "none" : "block";
        }
        syncFollow();

        followBtn.addEventListener("click", function () {
          following = !following;
          try { localStorage.setItem(fKey, following ? "1" : "0"); } catch (e) {}
          syncFollow();
        });
      }

      var likeBtn = box.querySelector("[data-ac-like]");
      if (likeBtn) {
        var lKey = "ac_like_course:" + courseId;
        var liked = false;
        try { liked = localStorage.getItem(lKey) === "1"; } catch (e) {}

        function syncLike() {
          likeBtn.classList.toggle("is-liked", liked);
          likeBtn.setAttribute("aria-pressed", liked ? "true" : "false");
        }
        syncLike();

        likeBtn.addEventListener("click", function () {
          liked = !liked;
          try { localStorage.setItem(lKey, liked ? "1" : "0"); } catch (e) {}
          syncLike();
        });
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAuthorActions);
  } else {
    initAuthorActions();
  }
})();
/* === END PATCH 4.9 === */

/* === PATCH 5: MODULE ACCORDIONS === */
(function () {
  if (window.__acModuleAccordionsBound) return;
  window.__acModuleAccordionsBound = true;

  document.addEventListener("click", function (e) {
    var trigger = e.target.closest("[data-ac-accordion-trigger]");
    if (!trigger) return;

    var card = trigger.closest("[data-ac-accordion]");
    if (!card) return;
    var panel = card.querySelector("[data-ac-accordion-panel]");
    if (!panel) return;

    var isOpen = trigger.getAttribute("aria-expanded") === "true";
    trigger.setAttribute("aria-expanded", isOpen ? "false" : "true");
    panel.classList.toggle("is-open", !isOpen);
  });
})();
/* === END PATCH 5: MODULE ACCORDIONS === */

/* === PATCH 5.1: RELIABLE SHARE POPOVER + MEMBERS-ONLY Q&A GUARD === */
(function () {
  if (window.__acPatch51Bound) return;
  window.__acPatch51Bound = true;

  // 1. Reliable Share popover toggle (works with clip-path roll-down/roll-up)
  document.addEventListener("click", function (e) {
    var shareBtn = e.target.closest('[data-ac-action="share"]');
    if (shareBtn) {
      e.preventDefault();
      e.stopImmediatePropagation();
      var wrap = shareBtn.closest(".ac-share-wrap") || shareBtn.parentElement;
      var pop = wrap ? wrap.querySelector(".ac-share-popover") : null;
      if (!pop) return;
      pop.removeAttribute("hidden");
      var willOpen = !pop.classList.contains("is-open");
      document.querySelectorAll(".ac-share-popover.is-open").forEach(function (el) {
        if (el !== pop) el.classList.remove("is-open");
      });
      pop.classList.toggle("is-open", willOpen);
      shareBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
      return;
    }

    if (!e.target.closest(".ac-share-wrap")) {
      document.querySelectorAll(".ac-share-popover.is-open").forEach(function (el) {
        el.classList.remove("is-open");
        var wrap = el.closest(".ac-share-wrap");
        var btn = wrap ? wrap.querySelector('[data-ac-action="share"]') : null;
        if (btn) btn.setAttribute("aria-expanded", "false");
      });
    }
  }, true);

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      document.querySelectorAll(".ac-share-popover.is-open").forEach(function (el) {
        el.classList.remove("is-open");
        var wrap = el.closest(".ac-share-wrap");
        var btn = wrap ? wrap.querySelector('[data-ac-action="share"]') : null;
        if (btn) btn.setAttribute("aria-expanded", "false");
      });
    }
  });

  // 2. Members-only guard for Q&A forum submission
  document.addEventListener("submit", function (e) {
    var form = e.target.closest(".ac-qa-form");
    if (!form) return;
    if (form.getAttribute("data-ac-logged-in") !== "1") {
      e.preventDefault();
      var errBox = form.querySelector(".ac-qa-auth-error");
      var loginUrl = form.getAttribute("data-ac-login-url") || "/user/login";
      if (errBox) {
        errBox.innerHTML =
          'عذراً، يجب عليك إنشاء حساب أو تسجيل الدخول أولاً لتتمكن من طرح سؤال في المنتدى.' +
          '<a href="' + loginUrl + '">تسجيل الدخول / إنشاء حساب</a>';
        errBox.removeAttribute("hidden");
        errBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  });
})();
/* === END PATCH 5.1 === */

/* === PATCH 5.4: YOUTUBE BELL TOGGLE + LIVE LESSON CHECK/UNCHECK-TO-RETAKE === */
(function () {
  if (window.__acPatch54Bound) return;
  window.__acPatch54Bound = true;

  // 1. YouTube-style Bell toggle (persisted per author)
  function syncBellBtn(btn, active) {
    btn.classList.toggle("is-ringing", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
    var lbl = active ? "تم تفعيل إشعارات المحاضر" : "تفعيل إشعارات المحاضر";
    btn.setAttribute("title", lbl);
    btn.setAttribute("aria-label", lbl);
    var offIcon = btn.querySelector(".ac-bell-icon--off");
    var onIcon = btn.querySelector(".ac-bell-icon--on");
    if (offIcon) offIcon.hidden = active;
    if (onIcon) onIcon.hidden = !active;
  }

  document.querySelectorAll(".ac-author-byline").forEach(function (box) {
    var authorId = box.getAttribute("data-author-id") || "1";
    var bellBtn = box.querySelector("[data-ac-bell]");
    if (!bellBtn) return;
    var key = "ac_author_bell_" + authorId;
    var active = false;
    try { active = localStorage.getItem(key) === "1"; } catch (e) {}
    syncBellBtn(bellBtn, active);

    bellBtn.addEventListener("click", function () {
      active = !active;
      try { localStorage.setItem(key, active ? "1" : "0"); } catch (e) {}
      syncBellBtn(bellBtn, active);
    });
  });

  // 2. Clickable lesson/quiz circle checkmark (check / uncheck to retake)
  var toastTimer = null;
  function showProgressToast(shell, html, isWarning) {
    var toast = shell ? shell.querySelector(".ac-progress-toast") : null;
    if (!toast) return;
    toast.classList.toggle("is-warning", !!isWarning);
    toast.innerHTML = html;
    toast.removeAttribute("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.setAttribute("hidden", "");
    }, 4500);
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-ac-toggle-item]");
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();

    var shell = btn.closest(".ac-course-shell");
    var loggedIn = shell && shell.getAttribute("data-ac-logged-in") === "1";
    if (!loggedIn) {
      var loginUrl = (shell && shell.getAttribute("data-ac-login-url")) || "/user/login";
      showProgressToast(
        shell,
        'يرجى تسجيل الدخول أولاً لحفظ تقدمك أو إعادة الدروس.<a href="' + loginUrl + '">تسجيل الدخول / إنشاء حساب</a>',
        true
      );
      return;
    }

    var gid = btn.getAttribute("data-group-id");
    var lid = btn.getAttribute("data-lesson-id");
    var aid = btn.getAttribute("data-activity-id");
    var csrf = (shell && shell.getAttribute("data-ac-csrf")) || "";
    if (!gid || !lid || !aid) return;

    btn.disabled = true;
    fetch("/academy/lms/toggle-activity/" + gid + "/" + lid + "/" + aid, {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "X-Academy-Csrf": csrf,
        "Accept": "application/json"
      }
    })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (!data || !data.ok) {
          showProgressToast(shell, (data && data.message) || "تعذر تحديث حالة الدرس.", true);
          return;
        }

        // Update this lesson/quiz circle
        var done = !!data.item_completed;
        btn.classList.toggle("is-completed", done);
        btn.setAttribute("aria-pressed", done ? "true" : "false");
        btn.setAttribute("title", done ? "مكتمل — انقر لإلغاء الإكمال وإعادة الدرس" : "تحديد الدرس كمكتمل");
        var li = btn.closest(".ac-module-item");
        if (li) li.classList.toggle("is-completed", done);

        // Update parent module circular SVG progress ring live
        var card = btn.closest("[data-ac-accordion]");
        if (card) {
          var modRing = card.querySelector("[data-ac-module-ring]");
          var modArc = card.querySelector("[data-ac-module-ring-arc]");
          var modPctEl = card.querySelector("[data-ac-module-ring-pct]");
          var mPct = typeof data.module_progress_percent === "number"
            ? data.module_progress_percent
            : (data.module_completed ? 100 : 0);
          if (modRing) {
            modRing.classList.toggle("is-completed", !!data.module_completed);
            modRing.setAttribute("title", "نسبة إنجاز الوحدة: " + mPct + "%");
          }
          if (modArc) {
            var circ = 113.1;
            modArc.setAttribute("stroke-dashoffset", (circ - (circ * mPct / 100)).toFixed(2));
          }
          if (modPctEl) {
            modPctEl.textContent = mPct + "%";
          }
        }

        // Update Hero Card progress bar live
        if (shell && typeof data.progress_percent === "number") {
          var fill = shell.querySelector(".ac-progress__fill");
          var pctEl = shell.querySelector(".ac-progress__pct");
          var track = shell.querySelector(".ac-progress__track");
          if (fill) fill.style.width = data.progress_percent + "%";
          if (pctEl) pctEl.textContent = data.progress_percent + "%";
          if (track) track.setAttribute("aria-valuenow", String(data.progress_percent));
        }

        if (data.message) {
          showProgressToast(shell, data.message, false);
        }
      })
      .catch(function () {
        showProgressToast(shell, "حدث خطأ أثناء الاتصال بالخادم، يرجى المحاولة مجدداً.", true);
      })
      .finally(function () {
        btn.disabled = false;
      });
  });
})();
/* === END PATCH 5.4 === */

/* === PATCH 5.9: MINIMALIST ACCORDION + LIVE COUNTER & RING SYNC === */
(function () {
  if (window.__acPatch59Init) return;
  window.__acPatch59Init = true;

  var RING_CIRC = 125.66;

  // 1. Clean accordion toggle
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-ac-acc-toggle]');
    if (!btn) return;
    var card = btn.closest('[data-ac-module-card]');
    var panelId = btn.getAttribute('aria-controls');
    var panel = panelId ? document.getElementById(panelId) : null;
    if (!panel) return;
    var isOpen = btn.getAttribute('aria-expanded') === 'true';
    var nextOpen = !isOpen;
    btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
    panel.hidden = !nextOpen;
    if (card) card.classList.toggle('is-open', nextOpen);
  });

  // 2. Keep module X/Y counter + circular SVG progress ring in sync with check/uncheck AJAX
  function syncModuleCounters() {
    document.querySelectorAll('[data-ac-module-card]').forEach(function (card) {
      var rows = card.querySelectorAll('.ac-module-lesson');
      var done = 0;
      rows.forEach(function (row) {
        var btn = row.querySelector('[data-ac-toggle-item]');
        var isDone =
          row.classList.contains('is-completed') ||
          (btn && (btn.classList.contains('is-completed') || btn.getAttribute('aria-pressed') === 'true' || btn.getAttribute('data-completed') === '1'));
        if (row.classList.contains('is-completed') !== !!isDone) {
          row.classList.toggle('is-completed', !!isDone);
        }
        if (isDone) done++;
      });

      var total = rows.length;
      var pct = total > 0 ? Math.round((done / total) * 100) : 0;

      var counter = card.querySelector('[data-ac-module-counter]');
      if (counter) {
        var nextText = done + '/' + total;
        if (counter.textContent !== nextText) {
          counter.textContent = nextText;
        }
      }

      var pctEl = card.querySelector('[data-ac-ring-pct]');
      if (pctEl) {
        var nextPct = pct + '%';
        if (pctEl.textContent !== nextPct) {
          pctEl.textContent = nextPct;
        }
      }

      var fillEl = card.querySelector('[data-ac-ring-fill]');
      if (fillEl) {
        var nextOffset = (RING_CIRC * (1 - pct / 100)).toFixed(2);
        if (fillEl.getAttribute('stroke-dashoffset') !== nextOffset) {
          fillEl.setAttribute('stroke-dashoffset', nextOffset);
        }
      }
    });
  }

  function initCounterObserver() {
    var root = document.querySelector('.ac-curriculum-modules');
    if (!root) return;
    syncModuleCounters();
    var observer = new MutationObserver(function () {
      syncModuleCounters();
    });
    observer.observe(root, {
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'aria-pressed', 'data-completed'],
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCounterObserver);
  } else {
    initCounterObserver();
  }
})();
/* === END PATCH 5.9 === */

/* === PATCH 5.13.7: NEWSLETTER SUBMIT LOADING -> CHECKMARK ANIMATION === */
(function () {
  if (window.__acNewsletterBtnInit) return;
  window.__acNewsletterBtnInit = true;

  document.addEventListener('submit', function (e) {
    var form = e.target.closest('[data-ac-newsletter-form]');
    if (!form) return;
    e.preventDefault();

    var input = form.querySelector('.ac-footer__newsletter-input');
    var btn = form.querySelector('.ac-footer__newsletter-btn');
    if (!btn || btn.classList.contains('is-loading') || btn.classList.contains('is-success')) {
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
})();
/* === END PATCH 5.13.7 === */

/* === PATCH 5.17: MEMBERS-ONLY GUARD FOR FOLLOW, MESSAGE, BOOKMARK & FAVORITE === */
(function () {
  if (window.__acPatch517AuthGuardInit) return;
  window.__acPatch517AuthGuardInit = true;

  var MESSAGES = {
    follow: 'ميزة متابعة المحاضر متاحة للأعضاء المسجلين فقط — يرجى إنشاء حساب أو تسجيل الدخول.',
    message: 'إرسال الرسائل الخاصة للمحاضر متاح للأعضاء المسجلين فقط — يرجى إنشاء حساب أو تسجيل الدخول.',
    bookmark: 'حفظ الكورس للقراءة لاحقاً متاح للأعضاء المسجلين فقط — يرجى إنشاء حساب أو تسجيل الدخول.',
    like: 'الإعجاب بالكورس متاح للأعضاء المسجلين فقط — يرجى إنشاء حساب أو تسجيل الدخول.',
      favorite: 'إضافة الكورس إلى المفضلة متاحة للأعضاء المسجلين فقط — يرجى إنشاء حساب أو تسجيل الدخول.'
  };

  function isUserLoggedIn() {
    if (document.body && document.body.classList.contains('user-logged-in')) {
      return true;
    }
    var hero = document.querySelector('.ac-course-hero[data-ac-logged-in]');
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
    var msg = MESSAGES[guardType] || 'هذه الميزة متاحة للأعضاء المسجلين فقط — يرجى تسجيل الدخول أو إنشاء حساب.';
    var dest = encodeURIComponent(window.location.pathname + window.location.search);
    var loginUrl = '/user/login?destination=' + dest;
    var registerUrl = '/user/register?destination=' + dest;

    // Anchor below author byline (for follow/message) or below icon bar (for bookmark/favorite)
    var anchor =
      triggerEl.closest('.ac-author-byline') ||
      triggerEl.closest('.ac-course-hero__icon-bar') ||
      triggerEl.parentElement;
    if (!anchor || !anchor.parentElement) return;

    // Remove any existing guest alert in the same parent container
    var existing = anchor.parentElement.querySelector('.ac-guest-auth-alert');
    if (existing) existing.remove();

    var box = document.createElement('div');
    box.className = 'ac-guest-auth-alert';
    box.setAttribute('role', 'alert');
    box.innerHTML =
      '<div class="ac-guest-auth-alert__body">' +
        '<span>' + msg + '</span>' +
        '<span class="ac-guest-auth-alert__links">' +
          '<a href="' + registerUrl + '">إنشاء حساب جديد</a>' +
          '<span aria-hidden="true">·</span>' +
          '<a href="' + loginUrl + '">تسجيل الدخول</a>' +
        '</span>' +
      '</div>' +
      '<button type="button" class="ac-guest-auth-alert__close" aria-label="إغلاق">×</button>';

    box.querySelector('.ac-guest-auth-alert__close').addEventListener('click', function () {
      box.remove();
    });

    anchor.insertAdjacentElement('afterend', box);
  }

  // Capture-phase listener intercepts BEFORE existing bookmark/favorite/follow handlers or link navigation
  document.addEventListener('click', function (e) {
    var trigger = e.target.closest('[data-ac-auth-guard]');
    if (!trigger) return;
    if (isUserLoggedIn()) return;

    e.preventDefault();
    e.stopImmediatePropagation();
    showGuestAuthAlert(trigger, trigger.getAttribute('data-ac-auth-guard'));
  }, true);
})();
/* === END PATCH 5.17 === */

/* === ACADEMY-DRAWER-MUTUAL-TOGGLE-START === */
(function () {
  if (window.__acDrawerMutualToggleInit) return;
  window.__acDrawerMutualToggleInit = true;

  function getAiDrawer() {
    return document.querySelector('.ac-ai-drawer, #ac-ai-drawer');
  }

  function isAiOpen(drawer) {
    if (!drawer) return false;
    return (
      drawer.classList.contains('is-open') ||
      drawer.classList.contains('open') ||
      drawer.classList.contains('is-active') ||
      drawer.classList.contains('ac-ai-drawer--open') ||
      drawer.getAttribute('aria-hidden') === 'false' ||
      drawer.getAttribute('data-open') === 'true' ||
      document.body.classList.contains('ac-ai-open')
    );
  }

  function closeAiDrawer(drawer) {
    if (!drawer) return;
    var closeBtn = drawer.querySelector(
      '#ac-ai-close, .ac-ai-drawer__close, [data-ac-ai-close], button[aria-label*="إغلاق"], button[aria-label*="Close"]'
    );
    if (closeBtn) {
      closeBtn.click();
    }
    drawer.classList.remove('is-open', 'open', 'is-active', 'ac-ai-drawer--open');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.removeAttribute('data-open');
    document.body.classList.remove('ac-ai-open');
    var aiBtn = document.querySelector('#ac-ai-trigger, .ac-nav-ai-btn, .ac-topnav__ai-btn');
    if (aiBtn) aiBtn.setAttribute('aria-expanded', 'false');
  }

  document.addEventListener(
    'click',
    function (e) {
      var t = e.target;
      if (!t || typeof t.closest !== 'function') return;

      var aiDrawer = getAiDrawer();
      if (!aiDrawer || !isAiOpen(aiDrawer)) return;

      // 1. Clicking AI button while AI drawer is open -> close it
      if (t.closest('#ac-ai-trigger, .ac-nav-ai-btn, .ac-topnav__ai-btn')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        e.stopPropagation();
        closeAiDrawer(aiDrawer);
        return;
      }

      // 2. Clicking Menu button while AI drawer is open -> close AI first, then let Menu open
      if (t.closest('.ac-burger-toggle, #ac-burger-toggle, [data-ac-drawer-toggle], button[aria-controls*="drawer"], .ac-nav-burger')) {
        closeAiDrawer(aiDrawer);
      }
    },
    true
  );
})();
/* === ACADEMY-DRAWER-MUTUAL-TOGGLE-END === */

/* === ACADEMY-COFFEE-MODAL-START === */
(function () {
  if (window.__acCoffeeModalInitV4) return;
  window.__acCoffeeModalInitV4 = true;

  var COFFEE_SVG =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/>' +
    '<line x1="6" x2="6" y1="2" y2="4"/><line x1="10" x2="10" y1="2" y2="4"/><line x1="14" x2="14" y1="2" y2="4"/></svg>';

  var CUP_SIZES = [
    { id: 'small', amount: 30, label: 'كوب صغير', size: 18 },
    { id: 'medium', amount: 50, label: 'كوب وسط', size: 22 },
    { id: 'large', amount: 80, label: 'كوب كبير', size: 26 }
  ];

  var PAYMENT_OPTIONS = [
    { value: 'instapay', label: 'إنستا باي (InstaPay)' },
    { value: 'fawry', label: 'فوري (Fawry)' },
    { value: 'wallet', label: 'محفظة إلكترونية (Vodafone / Orange / Etisalat)' },
    { value: 'card', label: 'بطاقة بنكية (Visa / Mastercard)' }
  ];

  function isLoggedIn() {
    if (document.body && document.body.classList.contains('user-logged-in')) return true;
    try {
      if (window.drupalSettings && window.drupalSettings.user && Number(window.drupalSettings.user.uid) > 0) return true;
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
      var box = trigger.closest('.ac-course-hero__author, .ac-author, .ac-author-box, .ac-instructor, [class*="author"]');
      if (box) scopes.push(box);
      if (trigger.parentElement) scopes.push(trigger.parentElement);
      if (trigger.parentElement && trigger.parentElement.parentElement) scopes.push(trigger.parentElement.parentElement);
    }
    var globalAuthors = document.querySelectorAll('.ac-course-hero__author, .ac-author-box, .ac-author, [class*="author"]');
    globalAuthors.forEach(function (el) { scopes.push(el); });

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
        var nameSelectors = [
          '[data-author-name]',
          '.ac-course-hero__author-name',
          '.ac-author__name',
          '.ac-author-name',
          '.username',
          'a[href*="/user/"]',
          'strong',
          'b'
        ];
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

      if (!name) {
        var clone = scope.cloneNode(true);
        clone.querySelectorAll('button, svg, script, style, [data-ac-coffee-trigger], [data-ac-auth-guard]').forEach(function (n) {
          n.remove();
        });
        var text = (clone.textContent || '').replace(/\s+/g, ' ').trim();
        var m = text.match(/(?:المحاضر|المدرب)\s*[:：]?\s*(.+)$/);
        var candidateText = cleanCandidateName(m ? m[1] : text);
        if (candidateText) name = candidateText;
      }

      if (name && avatar) break;
    }

    return {
      name: name || 'المحاضر',
      avatar: avatar,
      url: url
    };
  }

  function upgradeAuthorCoffeeButtons() {
    // Upgrade any existing coffee trigger or legacy message button in author box
    var existing = document.querySelectorAll('[data-ac-coffee-trigger]');
    existing.forEach(function (btn) {
      btn.removeAttribute('data-ac-auth-guard');
      btn.removeAttribute('data-auth-guard');
      btn.setAttribute('type', 'button');
      btn.setAttribute('aria-label', 'شراء كوب قهوة للمحاضر');
      btn.setAttribute('title', 'شراء كوب قهوة للمحاضر');
      if (!btn.querySelector('.ac-coffee-trigger__label')) {
        btn.innerHTML = '<span class="ac-coffee-trigger__label">شراء كوب قهوة للمحاضر</span>' + COFFEE_SVG;
      }
    });

    if (existing.length > 0) return;

    var authorBoxes = document.querySelectorAll('.ac-course-hero__author, .ac-author-box, .ac-author, [class*="author"]');
    authorBoxes.forEach(function (box) {
      var btns = box.querySelectorAll('button, a');
      btns.forEach(function (btn) {
        var label = ((btn.getAttribute('aria-label') || '') + ' ' + (btn.getAttribute('title') || '') + ' ' + (btn.textContent || '')).trim();
        if (/مراسلة|رسالة|message/i.test(label) || btn.querySelector('.fa-envelope, .lucide-mail, .lucide-message-square')) {
          btn.setAttribute('data-ac-coffee-trigger', '1');
          btn.removeAttribute('data-ac-auth-guard');
          btn.removeAttribute('data-auth-guard');
          btn.setAttribute('aria-label', 'شراء كوب قهوة للمحاضر');
          btn.setAttribute('title', 'شراء كوب قهوة للمحاضر');
          btn.innerHTML = '<span class="ac-coffee-trigger__label">شراء كوب قهوة للمحاضر</span>' + COFFEE_SVG;
        }
      });
    });
  }

  var state = {
    mode: 'preset',
    preset: 50,
    custom: '',
    method: 'instapay',
    dropdownOpen: false,
    author: { name: 'المحاضر', avatar: '', url: '#' }
  };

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

  function ensureModal() {
    var existing = document.getElementById('ac-coffee-overlay');
    if (existing) existing.remove();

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
      if (valid) {
        submitText.textContent = 'إهداء القهوة للمحاضر · ' + getActiveAmount() + ' ج.م';
      } else {
        submitText.textContent = 'اختر كوب قهوة أو أدخل مبلغاً (100 ج.م على الأقل)';
      }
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
      setTimeout(function () {
        closeModal();
        syncAmountUI();
      }, 1500);
    });

    document.addEventListener('keydown', function (e) {
      if (!overlay.classList.contains('is-open')) return;
      if (e.key === 'Escape') {
        if (state.dropdownOpen) {
          e.preventDefault();
          e.stopPropagation();
          setDropdownOpen(false);
          methodBtn.focus();
        } else {
          closeModal();
        }
      }
    });

    syncAmountUI();
    return overlay;
  }

  function openModal(trigger) {
    var overlay = document.getElementById('ac-coffee-overlay') || ensureModal();
    state.author = extractAuthorInfo(trigger);

    var titleEl = overlay.querySelector('#ac-coffee-title');
    var nameEl = overlay.querySelector('#ac-coffee-instructor-name');
    var avatarEl = overlay.querySelector('#ac-coffee-avatar');
    var profileLink = overlay.querySelector('#ac-coffee-profile-link');
    var guestWrap = overlay.querySelector('#ac-coffee-guest-name-wrap');

    titleEl.textContent = 'هل تود شراء كوب قهوة للمحاضر (' + state.author.name + ')؟';
    nameEl.textContent = state.author.name;
    if (profileLink) profileLink.setAttribute('href', state.author.url || '#');

    if (state.author.avatar) {
      avatarEl.innerHTML = '<img src="' + state.author.avatar + '" alt="' + state.author.name + '" />';
    } else {
      avatarEl.textContent = state.author.name.charAt(0) || 'م';
    }

    if (guestWrap) {
      guestWrap.style.display = isLoggedIn() ? 'none' : 'block';
    }

    overlay.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    var overlay = document.getElementById('ac-coffee-overlay');
    if (!overlay) return;
    overlay.classList.remove('is-open');
    document.body.style.overflow = '';
    var menu = overlay.querySelector('#ac-coffee-method-list');
    var btn = overlay.querySelector('#ac-coffee-method-btn');
    if (menu) menu.setAttribute('hidden', '');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    state.dropdownOpen = false;
  }

  // Capture phase listener guarantees visitors/guests are NEVER blocked by auth-guard handlers
  document.addEventListener('click', function (e) {
    var trigger = e.target.closest('[data-ac-coffee-trigger]');
    if (!trigger) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    openModal(trigger);
  }, true);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', upgradeAuthorCoffeeButtons);
  } else {
    upgradeAuthorCoffeeButtons();
  }
})();
/* === ACADEMY-COFFEE-MODAL-END === */

/* === ACADEMY-PASSWORD-BIDI-START === */
(function () {
  if (window.__acPasswordBidiInit) return;
  window.__acPasswordBidiInit = true;

  var ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  var LATIN_RE = /[A-Za-z0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/;

  function isPasswordField(el) {
    if (!el || el.tagName !== 'INPUT') return false;
    var type = (el.getAttribute('type') || '').toLowerCase();
    var name = (el.getAttribute('name') || '').toLowerCase();
    return type === 'password' || name === 'pass' || name.indexOf('pass[') === 0;
  }

  function setDir(el, dir) {
    el.setAttribute('dir', dir);
    el.style.direction = dir;
    el.style.textAlign = dir === 'rtl' ? 'right' : 'left';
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
    var val = el.value || '';
    var detected = detectDirection(val);
    if (!detected && incomingChar && incomingChar.length === 1) {
      detected = detectDirection(incomingChar);
    }
    if (detected) setDir(el, detected);
  }

  document.addEventListener('keydown', function (e) {
    if (!isPasswordField(e.target)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key && e.key.length === 1) {
      syncPasswordDir(e.target, e.key);
    }
  }, true);

  document.addEventListener('beforeinput', function (e) {
    if (!isPasswordField(e.target)) return;
    if (e.data) syncPasswordDir(e.target, e.data.charAt(0));
  }, true);

  document.addEventListener('input', function (e) {
    if (!isPasswordField(e.target)) return;
    syncPasswordDir(e.target, '');
  }, true);

  document.addEventListener('paste', function (e) {
    if (!isPasswordField(e.target)) return;
    var clip = (e.clipboardData || window.clipboardData);
    var pasted = clip ? clip.getData('text') : '';
    if (pasted) syncPasswordDir(e.target, pasted);
    setTimeout(function () { syncPasswordDir(e.target, ''); }, 0);
  }, true);
})();
/* === ACADEMY-PASSWORD-BIDI-END === */

/* === PATCH 5.21: DYNAMIC COURSE RATING + LOW-RATING FEEDBACK POPUP === */
(function () {
  if (window.__acPatch521RatingInit) return;
  window.__acPatch521RatingInit = true;

  var STAR_POLY = '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>';
  var modalBackdrop = null;

  function openCourseForumSection() {
    var qaTab =
      document.querySelector('[data-ac-tab="qa"]') ||
      document.querySelector('[data-tab="qa"]') ||
      Array.prototype.find.call(document.querySelectorAll('[role="tab"], .ac-course-tabs button, .ac-tabs button'), function (el) {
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
    modalBackdrop.classList.remove('is-open');
    window.setTimeout(function () {
      if (modalBackdrop && modalBackdrop.parentNode) {
        modalBackdrop.parentNode.removeChild(modalBackdrop);
      }
      modalBackdrop = null;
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

    var courseLabel = opts.courseTitle ? ' لكورس «' + opts.courseTitle.replace(/</g, '&lt;') + '»' : '';

    var wrap = document.createElement('div');
    wrap.className = 'ac-rating-modal-backdrop';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'ac-rating-modal-title');
    wrap.innerHTML =
      '<div class="ac-rating-modal">' +
        '<button type="button" class="ac-rating-modal__close" data-rating-close aria-label="إغلاق" title="إغلاق">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
        '</button>' +
        '<img src="/themes/custom/academy_mercury/images/logo-transparent.png" alt="شعار الأكاديمية" class="ac-rating-modal__logo" />' +
        '<div class="ac-rating-modal__stars" aria-hidden="true">' + starsHtml + '</div>' +
        '<h3 id="ac-rating-modal-title" class="ac-rating-modal__title">رأيك يهمنا جداً!</h3>' +
        '<p class="ac-rating-modal__desc">نقدّر صراحتك وتقييمك' + courseLabel + ' — ملاحظاتك مهمة للغاية وتساعدنا على تحسين الشرح وتطوير المحتوى. هل يمكنك إخبارنا بسبب تقييمك؟</p>' +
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

    document.body.appendChild(wrap);
    modalBackdrop = wrap;
    window.requestAnimationFrame(function () {
      wrap.classList.add('is-open');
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
        localStorage.setItem('ac_course_rating_feedback:' + opts.courseId, JSON.stringify({
          rating: opts.rating,
          reason: reason,
          ts: Date.now()
        }));
      } catch (err) {}

      var form = wrap.querySelector('[data-rating-form]');
      form.outerHTML = '<div class="ac-rating-modal__thanks">شكراً لمشاركتك رأيك! تم استلام ملاحظتك وسنعمل على تحسين التجربة.</div>';
      if (typeof opts.onSubmitted === 'function') opts.onSubmitted();
      window.setTimeout(closeModal, 1450);
    });

    var onEsc = function (e) {
      if (e.key === 'Escape') {
        document.removeEventListener('keydown', onEsc);
        closeModal();
      }
    };
    document.addEventListener('keydown', onEsc);
  }

  function initCourseRatings() {
    document.querySelectorAll('[data-ac-course-rating]').forEach(function (widget) {
      if (widget.dataset.ratingReady === '1') return;
      widget.dataset.ratingReady = '1';

      var courseId = widget.getAttribute('data-course-id') || window.location.pathname;
      var courseTitle = widget.getAttribute('data-course-title') || '';
      var storageKey = 'ac_course_rating:' + courseId;
      var starsGroup = widget.querySelector('.ac-course-rating__stars');
      var btns = Array.prototype.slice.call(widget.querySelectorAll('[data-rating-value]'));
      var statusEl = widget.querySelector('[data-rating-status]');

      if (!starsGroup) return;

      var saved = 0;
      try { saved = parseFloat(localStorage.getItem(storageKey) || '0') || 0; } catch (e) {}
      var isDragging = false;
      var dragVal = 0;
      var skipNextClick = false;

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
            previewVal !== null ? ('تقييم ' + previewVal + ' من 5') : ('تقييم ' + idx + ' من 5')
          );
        });
      }

      function renderStatus(text, isError) {
        if (!statusEl) return;
        statusEl.classList.toggle('is-error', !!isError);
        statusEl.innerHTML = '';
        if (!text) return;

        var msgSpan = document.createElement('span');
        msgSpan.textContent = text;
        statusEl.appendChild(msgSpan);
      }

      function commitRating(val) {
        if (!val || val < 1 || val > 5) return;

        if (saved > 0 && val === saved) {
          paint(null);
          renderStatus('تقييمك الحالي: ' + saved + '/5', false);
          return;
        }

        var wasRated = saved > 0;
        saved = val;
        try { localStorage.setItem(storageKey, String(val)); } catch (e) {}
        paint(null);

        if (val < 4) {
          renderStatus('تقييمك: ' + val + '/5', false);
          openLowRatingModal({
            courseId: courseId,
            courseTitle: courseTitle,
            rating: val,
            onSubmitted: function () {
              renderStatus('شكراً لملاحظاتك (' + val + '/5)', false);
            }
          });
        } else {
          renderStatus((wasRated ? 'تم تحديث تقييمك (' : 'شكراً لتقييمك (') + val + '/5)', false);
        }
      }

      paint(null);
      if (saved > 0) {
        renderStatus('تقييمك: ' + saved + '/5', false);
      }

      starsGroup.addEventListener('pointermove', function (e) {
        dragVal = valueFromClientX(e.clientX);
        paint(dragVal);
      });

      starsGroup.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        isDragging = true;
        if (starsGroup.setPointerCapture) {
          try { starsGroup.setPointerCapture(e.pointerId); } catch (err) {}
        }
        dragVal = valueFromClientX(e.clientX);
        paint(dragVal);
      });

      starsGroup.addEventListener('pointerup', function (e) {
        if (!isDragging) return;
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
        if (!isDragging) {
          paint(null);
        }
      });

      btns.forEach(function (btn) {
        btn.addEventListener('focus', function () {
          var val = parseFloat(btn.getAttribute('data-rating-value')) || 1;
          paint(val);
        });
        btn.addEventListener('blur', function () {
          if (!isDragging) paint(null);
        });
        btn.addEventListener('click', function () {
          if (skipNextClick) return;
          var val = parseFloat(btn.getAttribute('data-rating-value')) || 1;
          commitRating(val);
        });
      });
    });
  }

  function initAuthorLikeCounters() {
    document.querySelectorAll('.ac-author-byline').forEach(function (box) {
      var likeBtn = box.querySelector('[data-ac-like]');
      var countEl = box.querySelector('[data-like-count]');
      if (!likeBtn || !countEl || likeBtn.dataset.likeCounterReady === '1') return;
      likeBtn.dataset.likeCounterReady = '1';

      var authorId = box.getAttribute('data-author-id') || '1';
      var countKey = 'ac_like_count:' + authorId;
      var liked = likeBtn.getAttribute('aria-pressed') === 'true' || likeBtn.classList.contains('is-liked');
      var count = 0;
      try { count = parseInt(localStorage.getItem(countKey) || '0', 10) || 0; } catch (e) {}
      if (liked && count === 0) count = 1;
      countEl.textContent = String(count);

      var lastPressed = liked;
      var observer = new MutationObserver(function () {
        var nowPressed = likeBtn.getAttribute('aria-pressed') === 'true' || likeBtn.classList.contains('is-liked');
        if (nowPressed === lastPressed) return;
        lastPressed = nowPressed;
        count = nowPressed ? count + 1 : Math.max(0, count - 1);
        try { localStorage.setItem(countKey, String(count)); } catch (e) {}
        countEl.textContent = String(count);
      });
      observer.observe(likeBtn, { attributes: true, attributeFilter: ['aria-pressed', 'class'] });
    });
  }

  function initAll() {
    initCourseRatings();
    initAuthorLikeCounters();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
/* === END PATCH 5.21 === */

/* === PATCH 5.29: READ LATER DOC ICON TOGGLE === */
(function () {
  var ICON_DOC = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>';
  var ICON_DOC_CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><path d="m9 15 2 2 4-4"></path></svg>';

  function initReadLater() {
    document.querySelectorAll('[data-ac-read-later]').forEach(function (btn) {
      if (btn.dataset.readLaterReady === '1') return;
      btn.dataset.readLaterReady = '1';
      var key = 'ac_read_later:' + window.location.pathname;
      var active = false;
      try { active = localStorage.getItem(key) === '1'; } catch (e) {}
      function sync() {
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        btn.classList.toggle('is-active', active);
        btn.setAttribute('title', active ? 'محفوظ للقراءة لاحقاً ✓' : 'إضافة للقراءة لاحقاً');
        btn.innerHTML = active ? ICON_DOC_CHECK : ICON_DOC;
      }
      sync();
      btn.addEventListener('click', function (e) {
        if (e.defaultPrevented) return;
        active = !active;
        try { localStorage.setItem(key, active ? '1' : '0'); } catch (err) {}
        sync();
      });
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initReadLater);
  } else {
    initReadLater();
  }
  if (window.Drupal && Drupal.behaviors) {
    Drupal.behaviors.acReadLater = { attach: function () { initReadLater(); } };
  }
})();

/* === PATCH 5.33: OPEN AI DRAWER BY DEFAULT ON DESKTOP ONLY (>=1024px) === */
(function () {
  function openAiDrawerOnDesktopDefault() {
    if (!window.matchMedia('(min-width: 1024px)').matches) return;
    var drawer = document.querySelector('.ac-ai-drawer');
    if (!drawer || drawer.dataset.desktopDefaultOpened === '1') return;
    drawer.dataset.desktopDefaultOpened = '1';
    if (!drawer.classList.contains('is-open')) {
      drawer.removeAttribute('hidden');
      drawer.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
      document.querySelectorAll('[data-ac-ai-toggle], [data-ai-drawer-toggle], [aria-controls="ac-ai-drawer"], .ac-ai-trigger').forEach(function (btn) {
        btn.setAttribute('aria-expanded', 'true');
      });
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', openAiDrawerOnDesktopDefault);
  } else {
    openAiDrawerOnDesktopDefault();
  }
  if (window.Drupal && Drupal.behaviors) {
    Drupal.behaviors.acAiDrawerDesktopDefault = {
      attach: function () { openAiDrawerOnDesktopDefault(); }
    };
  }
})();

/* === PATCH 5.35: DESKTOP AI EXPAND BTN === */
(function () {
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('#ac-ai-desktop-expand') : null;
    if (!btn) return;
    var trigger = document.getElementById('ac-ai-trigger');
    if (trigger) trigger.click();
  });
})();
