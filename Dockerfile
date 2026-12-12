FROM drupal:11-php8.3-apache

# System helpers for Composer, Automatic Updates (rsync), & Arabic/Redis extensions
RUN apt-get update && apt-get install -y --no-install-recommends \
    git \
    rsync \
    unzip \
    && rm -rf /var/lib/apt/lists/*

ADD --chmod=0755 https://github.com/mlocati/docker-php-extension-installer/releases/latest/download/install-php-extensions /usr/local/bin/
RUN install-php-extensions intl redis \
    && printf "memory_limit = 512M\nupload_max_filesize = 64M\npost_max_size = 72M\nmax_execution_time = 300\n" > /usr/local/etc/php/conf.d/drupal-memory.ini

# Replace plain Drupal Core 11 with Drupal CMS 2 (^2) + Starter template + Drush + root patches plugin
RUN find /opt/drupal -mindepth 1 -delete \
    && COMPOSER_ALLOW_SUPERUSER=1 COMPOSER_MEMORY_LIMIT=-1 composer create-project drupal/cms:^2 /opt/drupal --no-interaction \
    && COMPOSER_ALLOW_SUPERUSER=1 composer --working-dir=/opt/drupal config --no-plugins allow-plugins.cweagans/composer-patches true \
    && COMPOSER_ALLOW_SUPERUSER=1 COMPOSER_MEMORY_LIMIT=-1 composer --working-dir=/opt/drupal require drupal/drupal_cms_starter drush/drush cweagans/composer-patches --update-with-all-dependencies --no-interaction \
    && mkdir -p /opt/drupal/web/sites /opt/drupal/web/modules/custom /opt/drupal/web/themes/custom /opt/drupal/config/sync /opt/drupal/patches /var/www/.composer \
    && chown -R www-data:www-data /opt/drupal /var/www/.composer

# Runtime hardening: disable PHP dev assertions (Drupal Canvas best practice)
# and drop root privileges on CLI composer so www-data always owns /opt/drupal files
RUN printf "zend.assertions = -1\n" > /usr/local/etc/php/conf.d/drupal-hardening.ini \
    && mv /usr/local/bin/composer /usr/local/bin/composer.real \
    && printf '#!/bin/sh\nif [ "$(id -u)" = "0" ]; then\n  export HOME=/var/www COMPOSER_HOME=/var/www/.composer\n  exec setpriv --reuid=www-data --regid=www-data --init-groups /usr/local/bin/composer.real "$@"\nfi\nexec /usr/local/bin/composer.real "$@"\n' > /usr/local/bin/composer \
    && chmod 0755 /usr/local/bin/composer
