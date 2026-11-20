import React from 'react';
import LessonNavigationSection from '@anu/pages/lesson/NavigationSection';

const LessonNavigation = ({
  course,
  currentLesson,
  onLinkClick,
  completedIds,
  busyIds,
  onToggleComplete,
}) => {
  const modules = (course && Array.isArray(course.content) && course.content) || [];

  return (
    <div className="academy-nav-modules">
      {modules.map((mod, idx) => (
        <LessonNavigationSection
          key={mod.id || `module-${idx}`}
          module={mod}
          currentLesson={currentLesson}
          onLinkClick={onLinkClick}
          completedIds={completedIds}
          busyIds={busyIds}
          onToggleComplete={onToggleComplete}
        />
      ))}
    </div>
  );
};

export default LessonNavigation;
