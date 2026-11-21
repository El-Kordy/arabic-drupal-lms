<?php

declare(strict_types=1);

namespace Drupal\academy_lms_reset\Form;

use Drupal\Core\Cache\Cache;
use Drupal\Core\Form\ConfirmFormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\Core\Url;
use Drupal\group\Entity\GroupInterface;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

/**
 * Confirmation form allowing a student to reset their own course progress.
 */
final class ResetCourseProgressForm extends ConfirmFormBase {

  protected ?GroupInterface $group = NULL;

  public function getFormId(): string {
    return 'academy_lms_reset_confirm_form';
  }

  public function buildForm(array $form, FormStateInterface $form_state, ?GroupInterface $group = NULL): array {
    if (!$group instanceof GroupInterface || $group->bundle() !== 'lms_course') {
      throw new AccessDeniedHttpException();
    }
    $this->group = $group;
    $form = parent::buildForm($form, $form_state);
    $form['#attributes']['class'][] = 'ac-reset-form';
    $form['#attributes']['dir'] = 'rtl';
    return $form;
  }

  public function getQuestion() {
    $title = $this->group ? $this->group->label() : '';
    return $this->t('هل أنت متأكد من إعادة تعيين تقدمك في «@course»؟', ['@course' => $title]);
  }

  public function getDescription() {
    return $this->t('سيتم مسح نسبة الإنجاز وإجاباتك السابقة في هذا الكورس لتتمكن من البدء من جديد (0%).');
  }

  public function getConfirmText() {
    return $this->t('تأكيد إعادة التعيين');
  }

  public function getCancelText() {
    return $this->t('إلغاء والعودة للكورس');
  }

  public function getCancelUrl(): Url {
    if ($this->group) {
      return Url::fromRoute('entity.group.canonical', ['group' => $this->group->id()]);
    }
    return Url::fromRoute('<front>');
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    if ($this->group && \Drupal::hasService('lms.training_manager')) {
      $uid = (string) $this->currentUser()->id();
      $gid = (string) $this->group->id();
      \Drupal::service('lms.training_manager')->resetTraining($gid, $uid);
      Cache::invalidateTags(['lms_course_status_list', 'group:' . $gid]);
      $this->messenger()->addStatus($this->t('تم إعادة تعيين تقدمك في الكورس بنجاح. يمكنك البدء من جديد الآن.'));
    }
    $form_state->setRedirectUrl($this->getCancelUrl());
  }

}
