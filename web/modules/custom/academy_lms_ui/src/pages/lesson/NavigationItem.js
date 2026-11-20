import React from 'react';

const LessonNavigationItem = ({
  lesson,
  isCurrent,
  isCompleted,
  isBusy,
  onLinkClick,
  onToggleComplete,
}) => {
  if (!lesson) return null;
  const isLocked = Boolean(lesson.isRestricted);

  const handleCheckClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLocked && onToggleComplete) {
      onToggleComplete(lesson.id);
    }
  };

  return (
    <div
      className={[
        'academy-nav-item',
        isCurrent ? 'is-current' : '',
        isCompleted ? 'is-completed' : '',
        isLocked ? 'is-locked' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <button
        type="button"
        className={`academy-check-btn${isCompleted ? ' is-checked' : ''}`}
        onClick={handleCheckClick}
        disabled={isLocked || isBusy}
        title={isCompleted ? 'إلغاء إكمال الدرس' : 'تحديد الدرس كمكتمل'}
        aria-label={isCompleted ? 'إلغاء إكمال الدرس' : 'تحديد الدرس كمكتمل'}
      >
        {isLocked ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        ) : isCompleted ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" fill="#059669" />
            <path d="M8 12.2l2.6 2.6L16.2 9.2" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.9" opacity="0.65" />
          </svg>
        )}
      </button>

      <a
        href={isLocked ? undefined : lesson.url}
        className="academy-nav-item-link"
        aria-current={isCurrent ? 'page' : undefined}
        onClick={(e) => {
          if (isLocked) {
            e.preventDefault();
            return;
          }
          if (onLinkClick) onLinkClick();
        }}
      >
        <span className="academy-nav-item-title">{lesson.title}</span>
      </a>
    </div>
  );
};

export default LessonNavigationItem;
