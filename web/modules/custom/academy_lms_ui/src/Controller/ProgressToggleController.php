<?php

declare(strict_types=1);

namespace Drupal\academy_lms_ui\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\node\NodeInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * Allows students to mark or unmark a lesson as completed.
 */
final class ProgressToggleController extends ControllerBase {

  public function toggle(NodeInterface $node, Request $request): JsonResponse {
    if (!in_array($node->bundle(), ['module_lesson', 'module_assessment'], TRUE)) {
      return new JsonResponse(['ok' => FALSE, 'error' => 'Invalid node type'], 400);
    }

    $payload = json_decode((string) $request->getContent(), TRUE) ?: [];
    $completed = !empty($payload['completed']);
    $nid = (int) $node->id();
    $account = $this->currentUser();

    if ($account->isAnonymous()) {
      return new JsonResponse([
        'ok' => TRUE,
        'anonymous' => TRUE,
        'nid' => $nid,
        'completed' => $completed,
      ]);
    }

    $uid = (int) $account->id();
    if ($completed) {
      \Drupal::service('anu_lms.lesson')->setCompleted($nid);
    }
    else {
      \Drupal::database()->delete('anu_lms_progress')
        ->condition('uid', $uid)
        ->condition('nid', $nid)
        ->execute();
      drupal_static_reset('anu_lms_lesson_is_completed');
    }

    return new JsonResponse([
      'ok' => TRUE,
      'nid' => $nid,
      'completed' => $completed,
    ]);
  }

}
