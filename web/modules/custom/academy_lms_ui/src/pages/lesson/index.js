import React, { useState, useEffect, useMemo, useCallback } from 'react';
import LessonSidebar from '@anu/pages/lesson/Sidebar';
import ContentQuiz from '@anu/pages/lesson/ContentQuiz';
import ContentLesson from '@anu/pages/lesson/ContentLesson';
import LoadingIndicator from '@anu/components/LoadingIndicator';

function readLocalCompleted(courseId) {
  try {
    const raw = window.localStorage.getItem(`Anu.progress.${courseId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.map(Number);
    if (parsed && typeof parsed === 'object') {
      return Object.keys(parsed).filter((k) => parsed[k]).map(Number);
    }
  } catch (e) {
    // ignore storage errors
  }
  return [];
}

function writeLocalCompleted(courseId, idsSet) {
  try {
    const arr = Array.from(idsSet).map(Number);
    window.localStorage.setItem(`Anu.progress.${courseId}`, JSON.stringify(arr));
  } catch (e) {
    // ignore storage errors
  }
}

const LessonPage = ({ lesson, quiz, course }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const courseContent = (course && Array.isArray(course.content) && course.content) || [];

  const courseSequence = useMemo(() => {
    const seq = [];
    for (const mod of courseContent) {
      if (Array.isArray(mod.lessons)) {
        seq.push(...mod.lessons);
      }
      if (mod.quiz) {
        seq.push(mod.quiz);
      }
    }
    return seq;
  }, [courseContent]);

  const content = lesson || quiz;
  const currentIdx = content ? courseSequence.findIndex(({ id }) => id === content.id) : -1;
  const nextLesson = currentIdx >= 0 ? courseSequence[currentIdx + 1] || null : null;
  const prevLesson = currentIdx > 0 ? courseSequence[currentIdx - 1] || null : null;

  const isRestricted = Boolean(content && content.isRestricted);
  useEffect(() => {
    if (isRestricted) {
      window.location.href = '/';
    }
  }, [isRestricted]);

  const initialCompleted = useMemo(() => {
    const set = new Set();
    courseSequence.forEach((item) => {
      if (item && item.isCompleted) {
        set.add(Number(item.id));
      }
    });
    if (course && course.id) {
      readLocalCompleted(course.id).forEach((id) => set.add(Number(id)));
    }
    return set;
  }, [courseSequence, course]);

  const [completedIds, setCompletedIds] = useState(initialCompleted);
  const [busyIds, setBusyIds] = useState(() => new Set());

  useEffect(() => {
    setCompletedIds(initialCompleted);
  }, [initialCompleted]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleToggleComplete = useCallback(
    async (lessonId) => {
      const idNum = Number(lessonId);
      if (!idNum || busyIds.has(idNum)) return;

      const nextState = !completedIds.has(idNum);
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.add(idNum);
        return next;
      });

      setCompletedIds((prev) => {
        const next = new Set(prev);
        if (nextState) next.add(idNum);
        else next.delete(idNum);
        if (course && course.id) {
          writeLocalCompleted(course.id, next);
        }
        return next;
      });

      try {
        await fetch(`/academy/progress/toggle/${idNum}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          },
          credentials: 'same-origin',
          body: JSON.stringify({ completed: nextState }),
        });
      } catch (err) {
        console.warn('Progress sync notice:', err);
      } finally {
        setBusyIds((prev) => {
          const next = new Set(prev);
          next.delete(idNum);
          return next;
        });
      }
    },
    [busyIds, completedIds, course]
  );

  if (!content || isRestricted) {
    return <LoadingIndicator isLoading={true} />;
  }

  const navConfig = (window.drupalSettings && window.drupalSettings.academyNav) || {
    siteName: 'أكاديمية البرمجة',
    currentPath: window.location.pathname,
    links: [
      { title: 'الرئيسية', url: '/' },
      { title: 'كتالوج الكورسات', url: '/courses' },
    ],
    user: {
      isAuthenticated: false,
      name: '',
      isAdmin: false,
      loginUrl: '/user/login',
      registerUrl: '/user/register',
      logoutUrl: '/user/logout',
      accountUrl: '/user',
      adminUrl: '/admin/content',
    },
  };

  return (
    <div className="academy-cc-shell" dir="rtl">
      {mobileOpen && (
        <div
          className="academy-cc-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <LessonSidebar
        course={course}
        currentLesson={content}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        completedIds={completedIds}
        busyIds={busyIds}
        onToggleComplete={handleToggleComplete}
      />

      <div className="academy-cc-main">
        <header className="academy-cc-topbar" role="banner">
          <div className="academy-navbar-start">
            <button
              type="button"
              className="academy-mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="فتح محتويات الكورس"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
              <span>المحتوى</span>
            </button>

            <a href="/" className="academy-navbar-brand">
              <span className="academy-navbar-logo">أك</span>
              <span className="academy-navbar-brand-text">{navConfig.siteName}</span>
            </a>

            <nav className="academy-navbar-links" aria-label="القائمة الرئيسية">
              {(navConfig.links || []).map((item) => {
                const isActive = navConfig.currentPath === item.url;
                return (
                  <a
                    key={`${item.url}-${item.title}`}
                    href={item.url}
                    className={`academy-navbar-link${isActive ? ' is-active' : ''}`}
                  >
                    {item.title}
                  </a>
                );
              })}
            </nav>
          </div>

          <div className="academy-navbar-end">
            {navConfig.user && navConfig.user.isAuthenticated ? (
              <>
                {navConfig.user.isAdmin && (
                  <a href={navConfig.user.adminUrl} className="academy-navbar-action">
                    لوحة الإدارة
                  </a>
                )}
                <a href={navConfig.user.accountUrl} className="academy-navbar-action">
                  {navConfig.user.name || 'حسابي'}
                </a>
                <a href={navConfig.user.logoutUrl} className="academy-navbar-cta btn-sweep">
                  تسجيل الخروج
                </a>
              </>
            ) : (
              <>
                <a href={(navConfig.user && navConfig.user.loginUrl) || '/user/login'} className="academy-navbar-action">
                  تسجيل الدخول
                </a>
                <a href={(navConfig.user && navConfig.user.registerUrl) || '/user/register'} className="academy-navbar-cta btn-sweep">
                  إنشاء حساب
                </a>
              </>
            )}
          </div>
        </header>

        <main className="academy-cc-viewport">
          <div className="academy-cc-container">
            {quiz && (
              <ContentQuiz
                quiz={quiz}
                nextLesson={nextLesson}
                prevLesson={prevLesson}
                course={course}
              />
            )}

            {lesson && (
              <ContentLesson
                lesson={lesson}
                nextLesson={nextLesson}
                prevLesson={prevLesson}
                course={course}
                siteName={navConfig.siteName}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default LessonPage;
