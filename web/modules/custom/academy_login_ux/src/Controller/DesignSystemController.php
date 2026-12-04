<?php

declare(strict_types=1);

namespace Drupal\academy_login_ux\Controller;

use Drupal\Core\Controller\ControllerBase;

/**
 * Live Design System reference page rendered with active academy_mercury tokens.
 */
final class DesignSystemController extends ControllerBase {

  /**
   * Renders the interactive Design System reference page at /design-system.
   */
  public function page(): array {
    $swatches = [
      ['var' => '--ac-canvas', 'label' => 'خلفية الصفحة (Canvas)', 'spec' => '#F4F5F5 · #1E1E1E'],
      ['var' => '--ac-surface', 'label' => 'البطاقات والأدراج (Surface)', 'spec' => '#FFFFFF · #2C2C2C'],
      ['var' => '--ac-surface-muted', 'label' => 'الألواح الهادئة (Muted)', 'spec' => '#FAFAFA · #242424'],
      ['var' => '--ac-surface-subtle', 'label' => 'الأزرار الثانوية (Subtle)', 'spec' => '#F2F2F2 · #303030'],
      ['var' => '--ac-hover-bg', 'label' => 'تمرير الأيقونات والأزرار (Hover)', 'spec' => '#F4F5F5 · #353535'],
      ['var' => '--ac-focus-border', 'label' => 'إطار النقر والتركيز (Focus)', 'spec' => '#18181B · #ffffff38'],
      ['var' => '--ac-ink', 'label' => 'النص الأساسي (Ink)', 'spec' => '#18181B · #EEEEEE'],
      ['var' => '--ac-track-hero-bg', 'label' => 'شريط مسار الكورس (Hero Track)', 'spec' => '#F4EDFD · #2B2536'],
    ];

    $breakpoints = [
      ['step' => 'Base (< 500px)', 'device' => 'جوال مدمج', 'shell' => 'شريط علوي 50px، أيقونات 30px', 'stage' => 'عمود واحد وتكديس الإجراءات'],
      ['step' => '500px', 'device' => 'جوال عريض', 'shell' => 'هوامش مريحة ومسار تصفح منسق', 'stage' => 'صفوف تفاعل أفقية'],
      ['step' => '768px', 'device' => 'جهاز لوحي', 'shell' => 'تذييل من عمودين ونوافذ أوسع', 'stage' => 'توسيع بيانات الهيرو'],
      ['step' => '1024px', 'device' => 'سطح المكتب', 'shell' => 'شريط 60px، شعار 40px، شريط جانبي ثابت', 'stage' => 'شبكة هيرو عبر @container course-main'],
      ['step' => '1280px / 1440px', 'device' => 'شاشة عريضة', 'shell' => 'تثبيت شريط المساعد والمنهج الجانبي', 'stage' => 'أقصى عرض 920px (--ac-stage-max)'],
    ];

    return [
      '#type' => 'inline_template',
      '#template' => <<<'TWIG'
<div class="ac-ds">
  <section class="ac-ds__card">
    <p class="ac-ds__kicker">academy_mercury · Drupal CMS 2.x · Ubuntu 26.04 Yaru Dark (Option A)</p>
    <h1 class="ac-ds__title">نظام التصميم الموحد — Academy Mercury Design System</h1>
    <p class="ac-ds__lead">
      هذه الصفحة مرتبطة مباشرة بملف <code>tokens.css</code> الحي. جرّب زر القمر/الشمس في الشريط العلوي لمشاهدة تبدّل جميع الألوان والأسطح فوراً، ومرّر المؤشر على الأيقونات (<code>#353535</code>) واختبر حدود الوضع الفاتح (<code>#18181B</code>) وحدود الداكن (<code>#ffffff38</code>).
    </p>
  </section>

  <section class="ac-ds__card">
    <h2 class="ac-ds__h2">٠١. متغيرات الألوان والأسطح الحية</h2>
    <div class="ac-ds__swatches">
      {% for item in swatches %}
        <div class="ac-ds__swatch">
          <div class="ac-ds__chip" style="background: var({{ item.var }});"></div>
          <div class="ac-ds__token">{{ item.var }}</div>
          <p class="ac-ds__meta">{{ item.label }} — <span class="ac-ds__mono">{{ item.spec }}</span></p>
        </div>
      {% endfor %}
    </div>
  </section>

  <section class="ac-ds__card">
    <h2 class="ac-ds__h2">٠٢. اختبار التمرير والتركيز (الفاتح #18181B · الداكن #353535 + #ffffff38)</h2>
    <div class="ac-ds__sandbox">
      <div class="ac-ds__box">
        <p class="ac-ds__meta">في الداكن: التمرير والنقر والتركيز يعطي خلفية #353535 وحدود #ffffff38. في الفاتح: #F4F5F5 وحدود #18181B:</p>
        <div class="ac-ds__row">
          <button type="button" class="ac-ds__icon-btn" aria-label="بحث">⌕</button>
          <button type="button" class="ac-ds__icon-btn" aria-label="حفظ">★</button>
          <button type="button" class="ac-ds__icon-btn" aria-label="إعجاب">♥</button>
          <button type="button" class="ac-ds__icon-btn" aria-label="مشاركة">↗</button>
          <button type="button" class="ac-author-follow-btn" style="height:36px;border-radius:9px;">متابعة المدرب</button>
          <button type="button" class="ac-coffee-trigger" style="height:36px;border-radius:9px;">ادعمني بقهوة</button>
        </div>
        <div class="ac-ds__row">
          <span class="ac-card__track ac-card__track--sage" style="margin:0;padding:6px 12px;border-radius:8px;">مسار لينكس</span>
          <span class="ac-card__track ac-card__track--slate" style="margin:0;padding:6px 12px;border-radius:8px;">السحابة و Docker</span>
          <span class="ac-card__track ac-card__track--lavender" style="margin:0;padding:6px 12px;border-radius:8px;">دروبال CMS</span>
          <span class="ac-card__track ac-card__track--amber" style="margin:0;padding:6px 12px;border-radius:8px;">المختبرات</span>
        </div>
      </div>

      <div class="ac-ds__box">
        <p class="ac-ds__meta">مرّر أو انقر داخل أي حقل: الفاتح (#18181B) · الداكن (#353535 + #ffffff38):</p>
        <input type="text" class="ac-ds__input" placeholder="ابحث في الدورات والدروس... (انقر هنا)" />
        <select class="ac-ds__select">
          <option>المسار: أساسيات لينكس</option>
          <option>المسار: Drupal CMS 2.x</option>
          <option>المسار: Docker و OCI</option>
        </select>
        <textarea rows="2" class="ac-ds__textarea" placeholder="اكتب سؤالك أو تقييمك هنا..."></textarea>
      </div>
    </div>
  </section>

  <section class="ac-ds__card">
    <h2 class="ac-ds__h2">٠٣. سلم نقاط التجاوب القياسي (500 / 768 / 1024 / 1280 / 1440)</h2>
    <div class="ac-ds__table-wrap">
      <table class="ac-ds__table">
        <thead>
          <tr>
            <th>النقطة</th>
            <th>الجهاز</th>
            <th>هيكل الصفحة (@media)</th>
            <th>مساحة المحتوى (@container)</th>
          </tr>
        </thead>
        <tbody>
          {% for bp in breakpoints %}
            <tr>
              <td class="ac-ds__mono">{{ bp.step }}</td>
              <td>{{ bp.device }}</td>
              <td>{{ bp.shell }}</td>
              <td>{{ bp.stage }}</td>
            </tr>
          {% endfor %}
        </tbody>
      </table>
    </div>
  </section>
</div>
TWIG,
      '#context' => [
        'swatches' => $swatches,
        'breakpoints' => $breakpoints,
      ],
      '#attached' => [
        'library' => [
          'academy_mercury/design-system',
        ],
      ],
    ];
  }

}
