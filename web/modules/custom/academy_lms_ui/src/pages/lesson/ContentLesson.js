import React, { useState } from 'react';
import { HashRouter } from 'react-router-dom';
import ContentNavigation from '@anu/components/ContentNavigation';
import LoadingIndicator from '@anu/components/LoadingIndicator';
import Paragraphs from '@anu/components/Paragraphs';
import { highlightText } from '@anu/utilities/searchHighlighter';

const ContentLesson = ({ lesson, nextLesson, prevLesson, course }) => {
  // Filter out empty sections so only sections with blocks render as cards
  const rawSections =
    lesson && Array.isArray(lesson.sections) ? lesson.sections : [];
  const manualSections = rawSections
    .map((sec) => (Array.isArray(sec) ? sec.filter(Boolean) : []))
    .filter((sec) => sec.length > 0);

  // Flatten all paragraphs for checklist & embedded-question tracking
  const allParagraphs = manualSections.reduce((acc, sec) => acc.concat(sec), []);
  const hasChecklist = allParagraphs.some((p) => p.bundle === 'lesson_checklist');
  const totalQuizCount = allParagraphs.filter(
    (p) => p.bundle && p.bundle.startsWith('question_')
  ).length;

  const [completedQuestions, setCompletedQuestions] = useState(0);
  const [isChecklistLoading, setChecklistLoading] = useState(true);
  const [checklistLabel, setChecklistLabel] = useState(() =>
    typeof Drupal !== 'undefined' && Drupal.t
      ? Drupal.t('Loading...', {}, { context: 'ANU LMS' })
      : 'جاري التحميل...'
  );

  const coursesUrl =
    (course && Array.isArray(course.courses_page_urls) && course.courses_page_urls[0]) ||
    '/courses';
  const courseUrl = (course && course.url) || coursesUrl;

  return (
    <HashRouter hashType="noslash">
      <div className="academy-lesson-stack">
        {/* Hero Card: Breadcrumbs (Home icon) + H1 */}
        <section className="academy-card academy-hero-card">
          <nav className="academy-hero-breadcrumbs" aria-label="مسار التنقل">
            <a
              href="/"
              className="academy-crumb-link academy-crumb-home"
              aria-label="الرئيسية"
              title="الرئيسية"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 10.5L12 3l9 7.5" />
                <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
              </svg>
            </a>
            <span className="academy-crumb-sep" aria-hidden="true">/</span>
            <a href={coursesUrl} className="academy-crumb-link">
              الكورسات
            </a>
            {course && course.title && (
              <>
                <span className="academy-crumb-sep" aria-hidden="true">/</span>
                <a href={courseUrl} className="academy-crumb-link">
                  {course.title}
                </a>
              </>
            )}
            {lesson && lesson.title && (
              <>
                <span className="academy-crumb-sep" aria-hidden="true">/</span>
                <span className="academy-crumb-current" aria-current="page">
                  {lesson.title}
                </span>
              </>
            )}
          </nav>

          <h1 className="academy-hero-title">
            {lesson ? highlightText(lesson.title) : ''}
          </h1>

          {hasChecklist && (
            <LoadingIndicator isLoading={isChecklistLoading} label={checklistLabel} />
          )}
        </section>

        {/* Manual Sections: Every Lesson Section added in Drupal = 1 White Card */}
        <div className="academy-lesson-body">
          {manualSections.map((paragraphs, sectionIndex) => (
            <section
              key={`manual-section-${sectionIndex}`}
              className="academy-card academy-section-card"
            >
              <Paragraphs
                items={paragraphs}
                onQuestionComplete={() => setCompletedQuestions((c) => c + 1)}
                checkListState={{
                  isLoading: [isChecklistLoading, setChecklistLoading],
                  label: [checklistLabel, setChecklistLabel],
                }}
              />
            </section>
          ))}
        </div>

        {/* Bottom Navigation (Previous / Next / Finish) */}
        <div className="academy-lesson-footer-nav">
          <ContentNavigation
            sections={[allParagraphs]}
            currentLesson={lesson}
            nextLesson={nextLesson}
            prevLesson={prevLesson}
            currentIndex={0}
            isEnabled={completedQuestions >= totalQuizCount}
            lessonGridMode="navigation"
            hideButtonsLabelsOnMobile={false}
          />
        </div>
      </div>
    </HashRouter>
  );
};

export default ContentLesson;