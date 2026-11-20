import React, { useState, useMemo } from 'react';
import LessonNavigationItems from '@anu/pages/lesson/NavigationItems';

const LessonNavigationSection = ({
  module: mod,
  currentLesson,
  onLinkClick,
  completedIds,
  busyIds,
  onToggleComplete,
}) => {
  const items = useMemo(() => {
    const list = [...(Array.isArray(mod && mod.lessons) ? mod.lessons : [])];
    if (mod && mod.quiz) list.push(mod.quiz);
    return list;
  }, [mod]);

  const containsCurrent = useMemo(
    () => Boolean(currentLesson && items.some((i) => Number(i.id) === Number(currentLesson.id))),
    [items, currentLesson]
  );

  const [isOpen, setIsOpen] = useState(containsCurrent || true);

  const completedCount = useMemo(
    () => items.filter((i) => completedIds && completedIds.has(Number(i.id))).length,
    [items, completedIds]
  );
  const totalCount = items.length;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const isAllDone = totalCount > 0 && completedCount === totalCount;

  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (percent / 100) * circumference;

  return (
    <div className={`academy-module-card${isOpen ? ' is-open' : ''}`}>
      <button
        type="button"
        className="academy-module-trigger"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
      >
        <div className="academy-module-ring" aria-hidden="true">
          <svg width="34" height="34" viewBox="0 0 36 36">
            <circle
              cx="18"
              cy="18"
              r={radius}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="3"
            />
            <circle
              cx="18"
              cy="18"
              r={radius}
              fill="none"
              stroke={isAllDone ? '#059669' : '#2563EB'}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeOffset}
              transform="rotate(-90 18 18)"
            />
          </svg>
          <span className="academy-module-ring-label">{percent}%</span>
        </div>

        <div className="academy-module-info">
          <span className="academy-module-title">{(mod && mod.module) || 'وحدة'}</span>
          <span className="academy-module-count">
            {completedCount} / {totalCount} دروس
          </span>
        </div>

        <svg
          className={`academy-module-chevron${isOpen ? ' is-open' : ''}`}
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {isOpen && (
        <LessonNavigationItems
          items={items}
          currentLesson={currentLesson}
          onLinkClick={onLinkClick}
          completedIds={completedIds}
          busyIds={busyIds}
          onToggleComplete={onToggleComplete}
        />
      )}
    </div>
  );
};

export default LessonNavigationSection;
