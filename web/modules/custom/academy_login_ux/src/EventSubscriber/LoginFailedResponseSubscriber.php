<?php

namespace Drupal\academy_login_ux\EventSubscriber;

use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpKernel\Event\ResponseEvent;
use Symfony\Component\HttpKernel\KernelEvents;

/**
 * Translates Login Failed / Flood Blocked HTML pages & styles centered layout + live countdown.
 */
class LoginFailedResponseSubscriber implements EventSubscriberInterface {

  /**
   * {@inheritdoc}
   */
  public static function getSubscribedEvents(): array {
    return [
      KernelEvents::RESPONSE => ['onResponse', -10],
    ];
  }

  /**
   * Modifies HTML responses containing Drupal login failure / lockout messages.
   */
  public function onResponse(ResponseEvent $event): void {
    if (!$event->isMainRequest()) {
      return;
    }
    $response = $event->getResponse();
    $content_type = (string) $response->headers->get('Content-Type', '');
    if ($content_type !== '' && stripos($content_type, 'text/html') === FALSE) {
      return;
    }
    $content = $response->getContent();
    if (!is_string($content) || $content === '') {
      return;
    }

    $is_login_error = (
      stripos($content, 'maintenance-page--flood') !== FALSE ||
      stripos($content, 'Login failed') !== FALSE ||
      stripos($content, 'failed login attempts') !== FALSE ||
      stripos($content, 'Unrecognized username or password') !== FALSE
    );
    if (!$is_login_error) {
      return;
    }

    $logo_url = function_exists('_academy_login_ux_get_logo_url')
      ? _academy_login_ux_get_logo_url()
      : '/themes/custom/academy_mercury/images/logo-transparent.png';
    $now = \Drupal::time()->getRequestTime();
    $exp = function_exists('_academy_login_ux_get_flood_expiration')
      ? _academy_login_ux_get_flood_expiration()
      : 0;
    $window = (int) (\Drupal::config('user.flood')->get('user_window') ?: 900);
    $remaining = ($exp > $now) ? (($exp - $now) + 2) : $window;

    $logo_img = '<img src="' . htmlspecialchars($logo_url, ENT_QUOTES, 'UTF-8') . '" alt="Logo" class="ac-login-brand-logo" style="height:44px;width:auto;max-width:180px;object-fit:contain;display:inline-block;" />';

    $content = preg_replace('/>(\s*wnm\s*)</i', '>' . $logo_img . '<', $content);
    $content = preg_replace('/>(\s*)Login failed(\s*)</i', '>$1فشل تسجيل الدخول$2<', $content);
    $content = preg_replace('/<title>([^<]*)Login failed([^<]*)<\/title>/i', '<title>$1فشل تسجيل الدخول$2</title>', $content);

    $countdown_html =
      '<div class="ac-flood-countdown-wrap">' .
        '<div class="ac-flood-countdown" data-ac-remaining="' . $remaining . '">' .
          '<span class="ac-flood-countdown__label">الوقت المتبقي لفك الإيقاف تلقائياً:</span>' .
          '<span class="ac-flood-countdown__time">--:--</span>' .
        '</div>' .
      '</div>';

    $content = preg_replace_callback(
      '/There have been more than \d+ failed login attempts for this account\.\s*It is temporarily blocked\.\s*Try again later or\s*<a([^>]*)>request a new password<\/a>\.?/is',
      function ($m) use ($countdown_html) {
        return 'تم تسجيل أكثر من 5 محاولات فاشلة لتسجيل الدخول إلى هذا الحساب، ولذلك تم إيقافه مؤقتاً. يمكنك المحاولة مرة أخرى بعد انتهاء المؤقت أو <a' . $m[1] . '>إعادة تعيين كلمة المرور</a>.' . $countdown_html;
      },
      $content
    );

    $content = preg_replace(
      '/There have been more than \d+ failed login attempts for this account\.\s*It is temporarily blocked\.\s*Try again later or request a new password\.?/is',
      'تم تسجيل أكثر من 5 محاولات فاشلة لتسجيل الدخول إلى هذا الحساب، ولذلك تم إيقافه مؤقتاً. يمكنك المحاولة مرة أخرى بعد انتهاء المؤقت أو <a href="/user/password">إعادة تعيين كلمة المرور</a>.' . $countdown_html,
      $content
    );

    $content = preg_replace_callback(
      '/Too many failed login attempts from your IP address\.\s*This IP address is temporarily blocked\.\s*Try again later or\s*<a([^>]*)>request a new password<\/a>\.?/is',
      function ($m) use ($countdown_html) {
        return 'تم تسجيل محاولات فاشلة كثيرة من جهازك، وتم الإيقاف مؤقتاً لحماية الحساب. يمكنك المحاولة بعد انتهاء المؤقت أو <a' . $m[1] . '>إعادة تعيين كلمة المرور</a>.' . $countdown_html;
      },
      $content
    );

    $content = preg_replace_callback(
      '/Unrecognized username or password\.\s*<a([^>]*)>Forgot your password\?<\/a>/is',
      function ($m) {
        return 'اسم المستخدم أو كلمة المرور غير صحيحة. <a' . $m[1] . '>هل نسيت كلمة المرور؟</a>';
      },
      $content
    );

    $head_inject = <<<'CSS'
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" />
<style>
  html, body, body * {
    font-family: "Tajawal", system-ui, -apple-system, sans-serif !important;
  }
  html,
  body,
  body.maintenance-page--flood,
  body.maintenance-page--flood.gin-login.path-user {
    min-height: 100vh !important;
    margin: 0 !important;
    background: #f2f2f2 !important;
    background-color: #f2f2f2 !important;
  }
  body.maintenance-page--flood {
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    padding: 24px !important;
    box-sizing: border-box !important;
  }
  body.maintenance-page--flood .layout-container {
    width: 100% !important;
    max-width: 100% !important;
    margin: 0 auto !important;
    padding: 32px 24px !important;
    box-shadow: none !important;
    -webkit-box-shadow: none !important;
    border: 0 !important;
    background: transparent !important;
    box-sizing: border-box !important;
    text-align: center !important;
  }
  body.maintenance-page--flood header,
  body.maintenance-page--flood .layout-container header {
    width: 100% !important;
    display: flex !important;
    justify-content: center !important;
    align-items: center !important;
    margin: 0 auto 18px !important;
    padding: 0 !important;
  }
  body.maintenance-page--flood .main-content,
  body.maintenance-page--flood #main-content,
  body.maintenance-page--flood main,
  body.maintenance-page--flood .layout-content,
  body.maintenance-page--flood .region-content {
    width: 100% !important;
    max-width: 100% !important;
    margin-inline: auto !important;
    padding-inline: 0 !important;
    font-size: 18px !important;
    line-height: 1.85 !important;
    text-align: center !important;
    box-sizing: border-box !important;
  }
  body.maintenance-page--flood .main-content p,
  body.maintenance-page--flood main p {
    max-width: 680px !important;
    margin-inline: auto !important;
    text-align: center !important;
  }
  .ac-flood-countdown-wrap {
    display: flex !important;
    justify-content: center !important;
    align-items: center !important;
    width: 100% !important;
    margin: 22px auto 0 !important;
    padding: 0 !important;
    clear: both !important;
    text-align: center !important;
  }
  .ac-flood-countdown {
    display: inline-flex !important;
    flex-wrap: wrap !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 10px !important;
    margin: 0 auto !important;
    padding: 12px 22px !important;
    border-radius: 10px !important;
    background: #FEF2F2 !important;
    border: 1px solid #FECACA !important;
    color: #991B1B !important;
    font-size: 16px !important;
    font-weight: 600 !important;
    line-height: 1.2 !important;
    text-align: center !important;
  }
  .ac-flood-countdown__label {
    display: inline-flex !important;
    align-items: center !important;
    line-height: 1.2 !important;
    padding-top: 2px !important;
  }
  .ac-flood-countdown__time {
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    padding: 5px 12px 3px !important;
    border-radius: 7px !important;
    background: #18181B !important;
    color: #FFFFFF !important;
    font-weight: 700 !important;
    font-size: 15px !important;
    line-height: 1 !important;
    letter-spacing: 0.04em !important;
    direction: ltr !important;
  }
  .ac-flood-countdown--done {
    background: #F0FDF4 !important;
    border-color: #BBF7D0 !important;
    color: #166534 !important;
  }
</style>
CSS;

    $script_inject = <<<'JS'
<script>(function(){
  function fmt(s){s=Math.max(0,Math.floor(s));var h=Math.floor(s/3600),m=Math.floor((s%3600)/60),sec=s%60,p=function(n){return n<10?'0'+n:''+n;};return h>0?(p(h)+':'+p(m)+':'+p(sec)):(p(m)+':'+p(sec));}
  document.querySelectorAll('.ac-flood-countdown[data-ac-remaining]').forEach(function(box){
    var rem=parseInt(box.getAttribute('data-ac-remaining'),10)||900;
    var end=Date.now()+rem*1000;
    var t=box.querySelector('.ac-flood-countdown__time');
    if(t) t.textContent=fmt(rem);
    var id=setInterval(function(){
      var left=Math.ceil((end-Date.now())/1000);
      if(left<=0){
        clearInterval(id);
        box.classList.add('ac-flood-countdown--done');
        box.innerHTML='<span class="ac-flood-countdown__label">انتهت مدة الإيقاف المؤقت — يمكنك الآن <a href="/user/login" style="color:#166534;font-weight:700;text-decoration:underline;margin-inline:4px;">المحاولة مرة أخرى</a>.</span>';
      } else if(t){
        t.textContent=fmt(left);
      }
    },1000);
  });
})();</script>
JS;

    if (stripos($content, '</head>') !== FALSE) {
      $content = str_ireplace('</head>', $head_inject . '</head>', $content);
    }
    if (stripos($content, '</body>') !== FALSE) {
      $content = str_ireplace('</body>', $script_inject . '</body>', $content);
    }

    $response->setContent($content);
  }

}
