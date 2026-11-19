# Drupal 11 + Anu LMS — Troubleshooting & Decision Log

## [2026-11-18] Sprint 1 — WordPress container hijacks http://localhost (Port 80)
- **Resolution:** Remap WordPress to ports: "8001:80" and run Drupal LMS on "8080:80". Container files and DB remain untouched.

## [2026-11-18] Sprint 5 — OCI Always Free Ampere A1 quota updated to 2 OCPUs / 12 GB per instance
- **Resolution:** Dedicated Server 1 (2 OCPU / 12 GB) to Drupal + MariaDB + Redis and Server 2 (2 OCPU / 12 GB) to PostgreSQL pgvector + n8n + Gitea.

## [2026-11-18] Sprint 3 — n8n uses Fair-Code (Sustainable Use License) instead of pure OSI Open Source
- **Resolution:** Replaced n8n with MIT-licensed Activepieces (beginner-friendly drag-and-drop UI + zero execution caps) paired with a lightweight yt-dlp HTTP sidecar.

## [2026-11-18] Sprint 1 — WordPress (wnlms) on :8001 returned Empty Reply and redirected links to :8080
- **Resolution:** Updated /home/ak/Devs/wnlms/docker/nginx/default.conf from listen 8080; to listen 80;, recreated nginx + wordpress network together, and set WP_HOME/WP_SITEURL to http://localhost:8001.

## [2026-11-18] Sprint 1 — Drupal CMS 2.2.9 Starter install hit 128M PHP memory cap & browser session lock
- **Resolution:** Raised PHP memory_limit to 1024M locally (512M in portable Dockerfile), cleared partial MariaDB tables, and installed drupal/cms:^2.2.9 + drupal_cms_starter in Arabic via Drush.

## [2026-11-18] Sprint 1 — Anu LMS 2.11.5 entity_reference_revisions 1.15.0 patch offset in composer-patches 2.0
- **Resolution:** Configured extra.composer-patches.ignore-dependency-patches for drupal/anu_lms and applied local rerolled patches/err-dontsave-1.15.patch.

## [2026-11-19] Sprint 1 — Drupal CMS 2 Update readiness checks failed: missing rsync & root cweagans/composer-patches
- **Resolution:** Installed rsync inside lms_drupal (and added to Dockerfile) and required cweagans/composer-patches as a root dependency in composer.json.
