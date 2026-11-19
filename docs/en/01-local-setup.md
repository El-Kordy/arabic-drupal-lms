# Sprint 1 — Local Multi-Arch Docker & Arabic RTL Foundation

## Verified Local Stack
- **Host OS:** Ubuntu 26.04 LTS (`/home/ak/Devs/lms-local`)
- **HTTP Port:** `127.0.0.1:8080` (isolated from WordPress `:8001` and Laravel `:8000` / `:6379`)
- **Application:** Drupal CMS 2 (`2.2.9`, Drupal Core `11.4.13`)
- **Page Builder & Themes:** Drupal Canvas (`1.13.0`), Mercury (`1.0.5`), custom RTL child theme `academy_mercury` (Tajawal + JetBrains Mono + LTR `<pre>`/`<code>`), and Gin admin (kept as-is)
- **LMS & Cache:** Anu LMS (`2.11.5`), H5P (`2.0.0-beta2`), Redis (`1.11.0` via `PhpRedis`), MariaDB `10.11`

## Key Fixes Applied
1. Enabled `rsync` in container/`Dockerfile` and added `cweagans/composer-patches` as a root Composer dependency so Update Readiness Checks pass with 0 errors.
2. Configured local rerolled patches (`patches/err-dontsave-1.15.patch` and `patches/pb-3307156-1.5.patch`) via `composer-patches` 2.0.
3. Connected `PhpRedis` (`redis:6379`) with critical bootstrap/config bins kept on MariaDB and enabled `trusted_host_patterns`.
4. Bind-mounted `web/themes/custom`, `web/modules/custom`, `config/sync`, and `patches` to the host for clean Git tracking.
