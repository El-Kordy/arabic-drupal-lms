<?php

declare(strict_types=1);

namespace Drupal\academy_login_ux\EventSubscriber;

use Drupal\package_manager\Event\CollectPathsToExcludeEvent;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;

/**
 * Excludes host-owned Docker bind mounts from Package Manager rsync operations.
 */
final class PackageManagerBindMountExcluder implements EventSubscriberInterface {

  /**
   * {@inheritdoc}
   */
  public static function getSubscribedEvents(): array {
    if (!class_exists(CollectPathsToExcludeEvent::class)) {
      return [];
    }
    return [
      CollectPathsToExcludeEvent::class => 'excludeBindMounts',
    ];
  }

  /**
   * Excludes Docker bind-mounted custom/config directories from rsync staging.
   */
  public function excludeBindMounts(CollectPathsToExcludeEvent $event): void {
    $paths = [
      'config/sync',
      'patches',
      'web/modules/custom',
      'web/themes/custom',
    ];
    if (method_exists($event, 'addPathsRelativeToProjectRoot')) {
      $event->addPathsRelativeToProjectRoot($paths);
    }
    else {
      $event->add(...$paths);
    }
  }

}
