import React, { useMemo } from 'react';
import LessonNavigation from '@anu/pages/lesson/Navigation';

const LessonSidebar = ({
  course,
  currentLesson,
  mobileOpen,
  onClose,
  completedIds,
  busyIds,
  onToggleComplete,
}) => {
  const stats = useMemo(() => {
    let total = 0;
    let completed = 0;
    let currentModuleTitle = '';
    const modules = (course && Array.isArray(course.content) && course.content) || [];

    modules.forEach((mod) => {
      const items = [...(Array.isArray(mod.lessons) ? mod.lessons : [])];
      if (mod.quiz) items.push(mod.quiz);
      items.forEach((item) => {
        total += 1;
        if (completedIds && completedIds.has(Number(item.id))) {
          completed += 1;
        }
        if (currentLesson && Number(item.id) === Number(currentLesson.id)) {
          currentModuleTitle = mod.module || '';
        }
      });
    });

    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, percent, currentModuleTitle };
  }, [course, currentLesson, completedIds]);

  return (
    <aside
      className={`academy-cc-sidebar${mobileOpen ? ' is-open' : ''}`}
      aria-label="محتويات الكورس"
    >
      <div className="academy-sidebar-header">
        <div className="academy-sidebar-brand">
          <span className="academy-brand-badge">أك</span>
          <span className="academy-sidebar-course-title">
            {(course && course.title) || 'الكورس'}
          </span>
        </div>

        <button
          type="button"
          className="academy-sidebar-close-btn"
          onClick={onClose}
          aria-label="إغلاق القائمة"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      <div className="academy-sidebar-scroll">
        <LessonNavigation
          course={course}
          currentLesson={currentLesson}
          onLinkClick={onClose}
          completedIds={completedIds}
          busyIds={busyIds}
          onToggleComplete={onToggleComplete}
        />
      </div>

      <div className="academy-sidebar-footer">
        <div className="academy-progress-meta">
          <span className="academy-progress-label">تقدم الكورس</span>
          <span className="academy-progress-numbers">
            {stats.completed} / {stats.total} · {stats.percent}%
          </span>
        </div>
        <div className="academy-progress-track">
          <div
            className="academy-progress-fill"
            style={{ width: `${stats.percent}%` }}
          />
        </div>
        {stats.currentModuleTitle && (
          <div className="academy-progress-module">
            الوحدة الحالية: {stats.currentModuleTitle}
          </div>
        )}
      </div>
    </aside>
  );
};

export default LessonSidebar;
