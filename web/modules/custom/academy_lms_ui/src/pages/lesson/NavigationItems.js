import React from 'react';
import LessonNavigationItem from '@anu/pages/lesson/NavigationItem';

const LessonNavigationItems = ({
  items,
  currentLesson,
  onLinkClick,
  completedIds,
  busyIds,
  onToggleComplete,
}) => {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <div className="academy-nav-items">
      {items.map((item) => (
        <LessonNavigationItem
          key={item.id}
          lesson={item}
          isCurrent={Boolean(currentLesson && Number(item.id) === Number(currentLesson.id))}
          isCompleted={Boolean(completedIds && completedIds.has(Number(item.id)))}
          isBusy={Boolean(busyIds && busyIds.has(Number(item.id)))}
          onLinkClick={onLinkClick}
          onToggleComplete={onToggleComplete}
        />
      ))}
    </div>
  );
};

export default LessonNavigationItems;
