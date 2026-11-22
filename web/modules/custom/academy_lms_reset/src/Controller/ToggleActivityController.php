<?php

declare(strict_types=1);

namespace Drupal\academy_lms_reset\Controller;

use Drupal\Core\Cache\Cache;
use Drupal\Core\Controller\ControllerBase;
use Drupal\group\Entity\GroupInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * Toggles individual LMS activity completion so members can uncheck & retake.
 */
final class ToggleActivityController extends ControllerBase {

  /**
   * POST /academy/lms/toggle-activity/{group_id}/{lesson_id}/{activity_id}.
   */
  public function toggle(Request $request, int $group_id, int $lesson_id, int $activity_id): JsonResponse {
    $account = $this->currentUser();
    if ($account->isAnonymous()) {
      return new JsonResponse([
        'ok' => FALSE,
        'error' => 'auth_required',
        'message' => 'يرجى تسجيل الدخول لحفظ تقدمك في الدروس.',
      ], 403);
    }

    $csrf = (string) $request->headers->get('X-Academy-Csrf', '');
    if (!\Drupal::csrfToken()->validate($csrf, 'academy_lms_toggle_activity')) {
      return new JsonResponse([
        'ok' => FALSE,
        'error' => 'invalid_csrf',
        'message' => 'انتهت صلاحية الجلسة، يرجى تحديث الصفحة والمحاولة مجدداً.',
      ], 403);
    }

    $etm = $this->entityTypeManager();
    $group = $etm->getStorage('group')->load($group_id);
    if (!$group instanceof GroupInterface || $group->bundle() !== 'lms_course') {
      return new JsonResponse(['ok' => FALSE, 'error' => 'course_not_found'], 404);
    }

    if (!$group->hasField('lessons') || $group->get('lessons')->isEmpty()) {
      return new JsonResponse(['ok' => FALSE, 'error' => 'no_lessons'], 404);
    }

    $target_lesson = NULL;
    $all_lessons = $group->get('lessons')->referencedEntities();
    foreach ($all_lessons as $l) {
      if ((int) $l->id() === $lesson_id) {
        $target_lesson = $l;
        break;
      }
    }
    if (!$target_lesson) {
      return new JsonResponse(['ok' => FALSE, 'error' => 'lesson_not_found'], 404);
    }

    $lesson_activity_ids = [];
    if ($target_lesson->hasField('activities') && !$target_lesson->get('activities')->isEmpty()) {
      foreach ($target_lesson->get('activities')->referencedEntities() as $act) {
        $lesson_activity_ids[] = (int) $act->id();
      }
    }
    if (!in_array($activity_id, $lesson_activity_ids, TRUE)) {
      return new JsonResponse(['ok' => FALSE, 'error' => 'activity_not_found'], 404);
    }

    $uid = (int) $account->id();
    $now = \Drupal::time()->getRequestTime();
    $cs_storage = $etm->getStorage('lms_course_status');
    $ls_storage = $etm->getStorage('lms_lesson_status');
    $ans_storage = $etm->getStorage('lms_answer');

    // 1. Load or create lms_course_status for this user + course.
    $cs_ids = $cs_storage->getQuery()
      ->accessCheck(FALSE)
      ->condition('gid', $group_id)
      ->condition('uid', $uid)
      ->sort('id', 'DESC')
      ->range(0, 1)
      ->execute();

    if (!empty($cs_ids)) {
      $course_status = $cs_storage->load(reset($cs_ids));
    }
    else {
      $cs_values = [
        'gid' => $group_id,
        'uid' => $uid,
      ];
      $cs_defs = \Drupal::service('entity_field.manager')->getFieldStorageDefinitions('lms_course_status');
      if (isset($cs_defs['status'])) {
        $cs_values['status'] = 'in progress';
      }
      if (isset($cs_defs['started'])) {
        $cs_values['started'] = $now;
      }
      if (isset($cs_defs['finished'])) {
        $cs_values['finished'] = 0;
      }
      $course_status = $cs_storage->create($cs_values);
      $course_status->save();
    }

    // 2. Load or create lms_lesson_status for this course_status + lesson.
    $ls_ids = $ls_storage->getQuery()
      ->accessCheck(FALSE)
      ->condition('course_status', $course_status->id())
      ->condition('lesson', $lesson_id)
      ->sort('id', 'DESC')
      ->range(0, 1)
      ->execute();

    if (!empty($ls_ids)) {
      $lesson_status = $ls_storage->load(reset($ls_ids));
    }
    else {
      $ls_values = [
        'course_status' => $course_status->id(),
        'lesson' => $lesson_id,
      ];
      $ls_defs = \Drupal::service('entity_field.manager')->getFieldStorageDefinitions('lms_lesson_status');
      if (isset($ls_defs['started'])) {
        $ls_values['started'] = $now;
      }
      if (isset($ls_defs['finished'])) {
        $ls_values['finished'] = 0;
      }
      if (isset($ls_defs['evaluated'])) {
        $ls_values['evaluated'] = 0;
      }
      if (isset($ls_defs['given_answers'])) {
        $ls_values['given_answers'] = 0;
      }
      if (isset($ls_defs['max_score'])) {
        $ls_values['max_score'] = count($lesson_activity_ids);
      }
      if (isset($ls_defs['activities'])) {
        $ls_values['activities'] = $lesson_activity_ids;
      }
      $lesson_status = $ls_storage->create($ls_values);
      $lesson_status->save();
    }

    // 3. Check if an answer already exists for this lesson_status + activity.
    $existing_ans_ids = $ans_storage->getQuery()
      ->accessCheck(FALSE)
      ->condition('lesson_status', $lesson_status->id())
      ->condition('activity', $activity_id)
      ->execute();

    $was_lesson_finished = $lesson_status->hasField('finished')
      && !$lesson_status->get('finished')->isEmpty()
      && ((int) $lesson_status->get('finished')->value) > 0;

    $is_currently_done = !empty($existing_ans_ids) || $was_lesson_finished;

    if ($is_currently_done) {
      // UNCHECK to allow retaking the lesson/activity.
      if (!empty($existing_ans_ids)) {
        $ans_storage->delete($ans_storage->loadMultiple($existing_ans_ids));
      }
      // If lesson was previously marked finished without individual answer records
      // for the other activities, keep the other activities checked and uncheck only this one.
      if ($was_lesson_finished) {
        foreach ($lesson_activity_ids as $other_aid) {
          if ($other_aid === $activity_id) {
            continue;
          }
          $other_exists = $ans_storage->getQuery()
            ->accessCheck(FALSE)
            ->condition('lesson_status', $lesson_status->id())
            ->condition('activity', $other_aid)
            ->execute();
          if (empty($other_exists)) {
            $this->createCompletedAnswer($ans_storage, $uid, (int) $lesson_status->id(), $other_aid);
          }
        }
      }
      $item_completed = FALSE;
    }
    else {
      // CHECK as completed.
      $this->createCompletedAnswer($ans_storage, $uid, (int) $lesson_status->id(), $activity_id);
      $item_completed = TRUE;
    }

    // 4. Recalculate this module's completion state.
    $answered_in_lesson = $ans_storage->getQuery()
      ->accessCheck(FALSE)
      ->condition('lesson_status', $lesson_status->id())
      ->execute();
    $answered_activity_ids = [];
    if (!empty($answered_in_lesson)) {
      foreach ($ans_storage->loadMultiple($answered_in_lesson) as $ans) {
        if ($ans->hasField('activity') && !$ans->get('activity')->isEmpty()) {
          $answered_activity_ids[(int) $ans->get('activity')->target_id] = TRUE;
        }
      }
    }

    $done_in_module = 0;
    foreach ($lesson_activity_ids as $aid) {
      if (!empty($answered_activity_ids[$aid])) {
        $done_in_module++;
      }
    }
    $module_completed = count($lesson_activity_ids) > 0 && $done_in_module >= count($lesson_activity_ids);

    if ($lesson_status->hasField('given_answers')) {
      $lesson_status->set('given_answers', $done_in_module);
    }
    if ($lesson_status->hasField('finished')) {
      $lesson_status->set('finished', $module_completed ? $now : 0);
    }
    if ($lesson_status->hasField('evaluated')) {
      $lesson_status->set('evaluated', $module_completed ? 1 : 0);
    }
    if ($lesson_status->hasField('percent') && count($lesson_activity_ids) > 0) {
      $lesson_status->set('percent', (int) round(($done_in_module / count($lesson_activity_ids)) * 100));
    }
    $lesson_status->save();

    // 5. Recalculate overall course progress across all modules & activities.
    $all_ls_ids = $ls_storage->getQuery()
      ->accessCheck(FALSE)
      ->condition('course_status', $course_status->id())
      ->execute();
    $ls_by_lesson = [];
    if (!empty($all_ls_ids)) {
      foreach ($ls_storage->loadMultiple($all_ls_ids) as $ls_ent) {
        if ($ls_ent->hasField('lesson') && !$ls_ent->get('lesson')->isEmpty()) {
          $ls_by_lesson[(int) $ls_ent->get('lesson')->target_id] = $ls_ent;
        }
      }
    }

    $total_activities = 0;
    $completed_activities = 0;
    $all_modules_done = TRUE;

    foreach ($all_lessons as $l) {
      $lid = (int) $l->id();
      $l_acts = ($l->hasField('activities') && !$l->get('activities')->isEmpty())
        ? $l->get('activities')->referencedEntities()
        : [];
      $ls_ent = $ls_by_lesson[$lid] ?? NULL;
      $ls_finished = $ls_ent && $ls_ent->hasField('finished') && !$ls_ent->get('finished')->isEmpty()
        && ((int) $ls_ent->get('finished')->value) > 0;

      if (!$ls_finished) {
        $all_modules_done = FALSE;
      }

      if (empty($l_acts)) {
        continue;
      }

      $done_set = [];
      if ($ls_ent && !$ls_finished) {
        $l_ans_ids = $ans_storage->getQuery()
          ->accessCheck(FALSE)
          ->condition('lesson_status', $ls_ent->id())
          ->execute();
        if (!empty($l_ans_ids)) {
          foreach ($ans_storage->loadMultiple($l_ans_ids) as $a_ent) {
            if ($a_ent->hasField('activity') && !$a_ent->get('activity')->isEmpty()) {
              $done_set[(int) $a_ent->get('activity')->target_id] = TRUE;
            }
          }
        }
      }

      foreach ($l_acts as $act_ent) {
        $total_activities++;
        if ($ls_finished || !empty($done_set[(int) $act_ent->id()])) {
          $completed_activities++;
        }
      }
    }

    $progress_percent = $total_activities > 0
      ? (int) round(($completed_activities / $total_activities) * 100)
      : 0;

    if ($course_status->hasField('finished')) {
      $course_status->set('finished', $all_modules_done ? $now : 0);
    }
    if ($course_status->hasField('status')) {
      $course_status->set('status', $all_modules_done ? 'passed' : 'in progress');
    }
    if ($course_status->hasField('score')) {
      $course_status->set('score', $progress_percent);
    }
    $course_status->save();

    Cache::invalidateTags([
      'group:' . $group_id,
      'lms_course_status_list',
      'lms_lesson_list',
      'lms_activity_list',
    ]);

    return new JsonResponse([
      'ok' => TRUE,
      'item_completed' => $item_completed,
      'module_completed' => $module_completed,
      'module_progress_percent' => count($lesson_activity_ids) > 0 ? (int) round(($done_in_module / count($lesson_activity_ids)) * 100) : 0,
      'completed_activities' => $completed_activities,
      'total_activities' => $total_activities,
      'progress_percent' => $progress_percent,
      'message' => $item_completed
        ? 'تم تحديد الدرس كمكتمل ✓'
        : 'تم إلغاء الإكمال — يمكنك إعادة الدرس الآن',
    ]);
  }

  /**
   * Helper to create a completed lms_answer entity safely.
   */
  private function createCompletedAnswer($ans_storage, int $uid, int $lesson_status_id, int $activity_id): void {
    $defs = \Drupal::service('entity_field.manager')->getFieldStorageDefinitions('lms_answer');
    $values = [
      'lesson_status' => $lesson_status_id,
      'activity' => $activity_id,
    ];
    if (isset($defs['user_id'])) {
      $values['user_id'] = $uid;
    }
    elseif (isset($defs['uid'])) {
      $values['uid'] = $uid;
    }
    if (isset($defs['evaluated'])) {
      $values['evaluated'] = 1;
    }
    if (isset($defs['score'])) {
      $values['score'] = 1;
    }
    if (isset($defs['data'])) {
      $values['data'] = [];
    }
    $answer = $ans_storage->create($values);
    $answer->save();
  }

}
