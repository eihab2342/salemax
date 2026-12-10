<?php

namespace Database\Seeders;

use App\Models\Page;
use App\Models\SiteSetting;
use App\Services\PageContent;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DesignPreviewSeeder extends Seeder
{
    public function run(): void
    {
        // Local design copy only. Preserve edited pages and never publish anything.
        if (! app()->environment(['local', 'testing'])) {
            $this->command?->warn('Design preview seeding is restricted to local/testing environments.');

            return;
        }
        $this->call(MarketingSeeder::class);
        $buttons = [['label' => 'خلّينا نوريك Salemax', 'url' => '/demo', 'variant' => 'primary'], ['label' => 'اكتشف المميزات', 'url' => '/features', 'variant' => 'outline']];
        $features = [
            'eyebrow' => 'أقل تشتت. مساحة أكبر للنمو.', 'title' => "كل اللي تحتاجه.\nفي مكان واحد.", 'title_accent' => 'في مكان واحد.',
            'description' => 'صورة أوضح لعملائك، وخطوة تالية معروفة لفريقك. اكتشف كيف يمكن لـSalemax أن يناسب طريقة عملك.',
            'items' => [
                ['title' => 'العلاقة تبدأ بمعرفة عميلك.', 'description' => 'اجمع تفاصيل العلاقة في صورة واحدة، وخلّي كل تواصل امتدادًا للي قبله.', 'icon' => 'users', 'tag' => 'إدارة العملاء', 'anchor' => 'customers', 'url' => '/features#customers', 'link_label' => 'اعرف أكتر'],
                ['title' => 'كل فرصة لها خطوة تالية.', 'description' => 'تابع رحلة البيع من أول تواصل، وحدد الأولويات اللي تحتاج اهتمام فريقك.', 'icon' => 'chart', 'tag' => 'فرص البيع', 'anchor' => 'sales', 'url' => '/features#sales', 'link_label' => 'استكشف رحلة البيع'],
                ['title' => 'فريقك على نفس الصفحة.', 'description' => 'وضوح في المسؤوليات، وسياق مشترك يساعد فريقك يكمّل شغله بانسجام.', 'icon' => 'layers', 'tag' => 'تعاون الفريق', 'anchor' => 'team', 'url' => '/features#team', 'link_label' => 'اكتشف التفاصيل'],
                ['title' => 'قرارات أقرب للصورة الكاملة.', 'description' => 'ناقش التقارير والمؤشرات المناسبة لنشاطك في العرض التوضيحي.', 'icon' => 'activity', 'tag' => 'رؤية العمل', 'url' => '/demo', 'link_label' => 'احجز عرضًا توضيحيًا'],
            ],
        ];
        $solutions = [
            'eyebrow' => 'شغلك مختلف. وتجربتك كمان.', 'title' => "مساحة تناسب فريقك.\nمش العكس.", 'title_accent' => 'مش العكس.',
            'description' => 'ابدأ من احتياج فريقك. وبعدين نشوف معًا شكل التجربة المناسبة له.',
            'items' => [
                ['title' => 'لفريق المبيعات', 'description' => 'ركز على العلاقات والفرص اللي تستحق وقتك.', 'icon' => 'target', 'category' => 'SALES', 'url' => '/demo', 'link_label' => 'خلّينا نتكلم'],
                ['title' => 'لمتابعة العملاء', 'description' => 'خلّي سياق العلاقة حاضر في كل محادثة.', 'icon' => 'messages', 'category' => 'CUSTOMER CARE', 'url' => '/demo', 'link_label' => 'اكتشف التجربة'],
                ['title' => 'لإدارة الشركة', 'description' => 'شوف الصورة الأوسع، وناقش أولويات النمو.', 'icon' => 'briefcase', 'category' => 'BUSINESS', 'url' => '/demo', 'link_label' => 'شوف الصورة الكاملة'],
            ],
        ];
        $faq = ['eyebrow' => 'قبل ما تبدأ', 'title' => 'أسئلة في بالك؟', 'title_accent' => 'في بالك؟', 'description' => 'نبدأ بإجابات واضحة. ولو عندك سؤال مختلف، فريقنا موجود.', 'items' => [
            ['question' => 'إزاي أعرف إذا Salemax مناسب لشركتي؟', 'answer' => 'اطلب عرضًا توضيحيًا واحكيلنا عن نشاطك وطريقة شغل الفريق. نراجع احتياجاتك ونوضح لك الإمكانيات المناسبة قبل أي قرار.'],
            ['question' => 'هل أقدر أشوف النظام قبل ما أقرر؟', 'answer' => 'من صفحة طلب العرض التوضيحي، ابعت بياناتك واحتياجك، وفريقنا يتواصل معاك لتنسيق الخطوة التالية.'],
            ['question' => 'إيه التفاصيل اللي أجهزها للعرض التوضيحي؟', 'answer' => 'طبيعة نشاطك، حجم الفريق، وطريقة متابعة العملاء الحالية. ولو عندك متطلبات للربط أو نقل البيانات، اذكرها عشان نناقشها.'],
            ['question' => 'إزاي أعرف الأسعار والتفاصيل الفنية؟', 'answer' => 'تواصل مع الفريق لعرض الاحتياجات والتأكد من الوحدات المتاحة والتكلفة وشروط التفعيل والدعم.'],
        ]];
        $cta = ['eyebrow' => 'الخطوة الجاية أبسط مما تتخيل', 'title' => "خلّي علاقتك بعملائك\nبداية لحاجة أكبر.", 'title_accent' => 'بداية لحاجة أكبر.', 'description' => 'احكيلنا عن شغلك. وخلّينا نوريك التجربة اللي ممكن تعمل فرق مع فريقك.', 'buttons' => [['label' => 'نتعرف على شغلك؟', 'url' => '/demo', 'variant' => 'primary'], ['label' => 'تواصل مع الفريق', 'url' => '/contact', 'variant' => 'outline']]];
        $resources = ['eyebrow' => 'مساحة للأفكار', 'title' => "خطوة أوضح.\nوشغل أذكى.", 'title_accent' => 'وشغل أذكى.', 'description' => 'أفكار عملية تبدأ منها مناقشة إدارة العملاء داخل فريقك.', 'items' => [
            ['title' => 'قبل اختيار CRM: ابدأ بأسئلة فريقك.', 'description' => 'إيه المشكلة اللي عايز تحلها؟ وإزاي تعرف إن الحل مناسب؟', 'icon' => 'compass', 'category' => 'دليل البداية', 'url' => '/resources#choosing', 'link_label' => 'اقرأ الفكرة'],
            ['title' => 'العلاقة مع العميل مش مجرد بيانات.', 'description' => 'سياق واضح لكل تواصل ممكن يغير طريقة المتابعة.', 'icon' => 'heart', 'category' => 'علاقات العملاء', 'url' => '/resources#relationships', 'link_label' => 'استكشف أكتر'],
            ['title' => 'فريق منظم. وخطوة تالية معروفة.', 'description' => 'ابدأ بتحديد المسؤوليات قبل اختيار الأدوات.', 'icon' => 'workflow', 'category' => 'تنظيم الفريق', 'url' => '/resources#team', 'link_label' => 'اقرأ الفكرة'],
        ]];
        $hero = [
            'eyebrow' => 'SALEMАX CRM · علاقات أقرب. فرص أكبر.',
            'title' => "علاقاتك أقوى.\nشغلك أوضح.\nونموّك له مكان.", 'title_accent' => 'ونموّك له مكان.',
            'description' => "كل عميل وراه حكاية. وكل فرصة تستاهل متابعة.\nSalemax يقرّب فريقك من الصورة الكاملة لعلاقات العملاء.",
            'buttons' => $buttons, 'notes' => [['text' => 'عرض يناسب احتياجك'], ['text' => 'بداية مع فريقك، خطوة بخطوة']],
            'preview_title' => 'مساحة عملك', 'preview_note' => 'تصوّر توضيحي للواجهة — تفاصيل النظام تُراجع في العرض التوضيحي',
            'preview_tabs' => [['label' => 'فرص البيع', 'icon' => 'chart'], ['label' => 'العملاء', 'icon' => 'users'], ['label' => 'نظرة عامة', 'icon' => 'activity']],
            'preview_metrics' => [['label' => 'فرص قيد المتابعة', 'value' => '١٢', 'icon' => 'target'], ['label' => 'متابعات اليوم', 'value' => '٦', 'icon' => 'calendar'], ['label' => 'خطوات مكتملة', 'value' => '٣', 'icon' => 'check']],
            'preview_columns' => [
                ['title' => 'تواصل جديد', 'color' => '#f0643b', 'cards' => [['name' => 'فرصة جديدة', 'description' => 'تحديد الاحتياج', 'tag' => 'تواصل أولي', 'initials' => 'أ'], ['name' => 'بداية علاقة', 'description' => 'تعرّف على النشاط', 'tag' => 'قيد المتابعة', 'initials' => 'ب']]],
                ['title' => 'في المتابعة', 'color' => '#79a998', 'cards' => [['name' => 'مناقشة التفاصيل', 'description' => 'تنسيق الخطوة التالية', 'tag' => 'موعد قريب', 'initials' => 'ج']]],
                ['title' => 'الخطوة التالية', 'color' => '#d6b86a', 'cards' => [['name' => 'عرض توضيحي', 'description' => 'اكتشف التجربة', 'tag' => 'جاهز للبدء', 'initials' => 'د']]],
            ],
            'preview_badge' => 'كل خطوة في مكانها.', 'preview_badge_text' => 'فريقك أقرب للصورة الكاملة',
        ];
        $story = ['eyebrow' => 'من أول سؤال لأول خطوة', 'title' => "بداية واضحة.\nوعلاقة تكمل.", 'title_accent' => 'وعلاقة تكمل.', 'description' => 'التجربة المناسبة تبدأ بفهم طريقة شغلك، مش بمجرد قائمة مميزات.', 'items' => [
            ['label' => '01', 'title' => 'نتعرف على شغلك', 'description' => 'احكيلنا عن نشاطك وفريقك والتحديات اللي عايز تتعامل معاها.'],
            ['label' => '02', 'title' => 'نشوف التجربة معًا', 'description' => 'عرض توضيحي نناقش فيه احتياجاتك ونوضح الإمكانيات المناسبة.'],
            ['label' => '03', 'title' => 'نحدد الخطوة الجاية', 'description' => 'نراجع التفاصيل والمتطلبات والتكلفة قبل ما تبدأ.'],
        ]];
        $home = [
            ['hero', $hero], ['stats', ['items' => [['value' => 'تنظيم', 'label' => 'لتفاصيل العلاقة'], ['value' => 'متابعة', 'label' => 'لكل خطوة جاية'], ['value' => 'رؤية', 'label' => 'أوضح لفريقك']]]],
            ['features', $features], ['solutions', $solutions], ['story', $story], ['resources', $resources], ['faq', $faq], ['cta', $cta],
        ];
        $pageData = [
            'home' => $home,
            'features' => [['hero', ['eyebrow' => 'المميزات والوحدات', 'title' => "تفاصيل أقل تشتتًا.\nوعلاقات تستحق اهتمامك.", 'title_accent' => 'تستحق اهتمامك.', 'description' => 'اكتشف محاور تجربة Salemax، وناقش التفاصيل المناسبة لشركتك في عرض توضيحي.', 'buttons' => $buttons]], ['features', $features], ['story', $story], ['faq', $faq], ['cta', $cta]],
            'solutions' => [['hero', ['eyebrow' => 'لفريقك وطريقة شغلك', 'title' => "ابدأ باحتياجك.\nوابنِ عليه.", 'title_accent' => 'وابنِ عليه.', 'description' => 'كل فريق له أولوياته. خلّينا نتعرف على أولويات فريقك.', 'buttons' => $buttons]], ['solutions', $solutions], ['story', $story], ['cta', $cta]],
            'about' => [['hero', ['eyebrow' => 'عن Salemax', 'title' => "وراء كل نمو،\nعلاقة تستحق.", 'title_accent' => 'علاقة تستحق.', 'description' => 'Salemax منصة CRM. والموقع ده مساحة للتعرف على تجربتها ومناقشة احتياجات فريقك.', 'buttons' => $buttons]], ['story', $story], ['faq', $faq], ['cta', $cta]],
            'demo' => [['hero', ['eyebrow' => 'نتعرف على شغلك؟', 'title' => "خلّينا نبدأ\nبمحادثة.", 'title_accent' => 'بمحادثة.', 'description' => 'احكيلنا عن فريقك. وننسق معاك عرضًا توضيحيًا نناقش فيه احتياجاتك.']], ['form', ['title' => 'خطوة صغيرة. صورة أوضح.', 'description' => 'سيب بياناتك وعرّفنا إيه اللي بتدور عليه.', 'form_slug' => 'demo']], ['faq', $faq]],
            'contact' => [['hero', ['eyebrow' => 'نسمع منك', 'title' => "سؤالك بداية\nلعلاقة جديدة.", 'title_accent' => 'لعلاقة جديدة.', 'description' => 'عندك سؤال عن Salemax أو احتياج حابب تناقشه؟ ابعتلنا.']], ['form', ['title' => 'خلّي رسالتك توصل.', 'description' => 'اكتب سؤالك والتفاصيل اللي تساعدنا نرد عليك.', 'form_slug' => 'contact']]],
            'pricing' => [['hero', ['eyebrow' => 'استثمار على قد احتياجك', 'title' => "نبدأ بفهم شغلك.\nوبعدين نتكلم في التفاصيل.", 'title_accent' => 'نتكلم في التفاصيل.', 'description' => 'تواصل مع الفريق لمراجعة الوحدات المطلوبة، وعدد المستخدمين، وأي احتياجات إضافية.', 'buttons' => [['label' => 'اطلب تفاصيل الأسعار', 'url' => '/demo', 'variant' => 'primary']]]], ['faq', $faq], ['cta', $cta]],
            'resources' => [['hero', ['eyebrow' => 'مساحة للأفكار', 'title' => "شغل أوضح\nيبدأ بسؤال صح.", 'title_accent' => 'يبدأ بسؤال صح.', 'description' => 'أفكار بسيطة لبدء نقاش أفضل داخل فريقك.']], ['resources', $resources],
                ['text', ['title' => 'قبل اختيار CRM: ابدأ بأسئلة فريقك.', 'body' => "ابدأ بتوصيف طريقة العمل الحالية: أين تتوزع بيانات العملاء؟ من المسؤول عن كل متابعة؟ وما المعلومات التي يحتاجها الفريق قبل التواصل؟\nبعدها حدد ما تريد تحسينه، ورتب الأولويات. استخدم هذه القائمة أثناء العرض التوضيحي للتأكد من ملاءمة النظام لاحتياجك."], 'choosing'],
                ['text', ['title' => 'العلاقة مع العميل مش مجرد بيانات.', 'body' => 'تاريخ التواصل، والاحتياج الحالي، والخطوة المتفق عليها: ثلاث نقاط تساعد الفريق على فهم سياق العلاقة. ناقش كيف يجمع فريقك هذه المعلومات ويشاركها الآن، وما الذي يحتاج إلى تنظيم.'], 'relationships'],
                ['text', ['title' => 'فريق منظم. وخطوة تالية معروفة.', 'body' => 'لكل متابعة، حدد المسؤول والخطوة التالية والتوقيت المناسب. راجع مع فريقك ما الذي يعتبر متابعة مكتملة، وكيف تنتقل المسؤولية بين الأفراد عند الحاجة.'], 'team'], ['cta', $cta]],
        ];
        foreach ($pageData as $slug => $sections) {
            $page = Page::where('slug', $slug)->where('locale', 'ar')->firstOrFail();
            if ($page->version > 1 || $page->published_at) {
                continue;
            }
            DB::transaction(function () use ($page, $sections) {
                app(PageContent::class)->revision($page, 'before_design_preview');
                $page->sections()->delete();
                foreach ($sections as $position => $definition) {
                    [$type, $content] = $definition;
                    $page->sections()->create(['type' => $type, 'name' => config("cms.sections.$type.label"), 'position' => $position,
                        'is_visible' => true, 'content' => $content, 'settings' => isset($definition[2]) ? ['anchor' => $definition[2]] : []]);
                }
                $page->seo = ['title' => $page->slug === 'home' ? 'Salemax — علاقات أقرب. فرص أكبر.' : $page->title.' | Salemax', 'description' => $sections[0][1]['description'] ?? ''];
                $page->version++;
                $page->save();
            });
        }
        $settings = [
            'brand' => ['name' => 'Salemax', 'tagline' => 'علاقات أقرب. فرص أكبر.', 'direction' => 'rtl'],
            'theme' => ['primary_color' => '#f0643b', 'secondary_color' => '#dcef98', 'background_color' => '#fbfcf9', 'text_color' => '#173238', 'font_family' => 'system'],
            'navigation' => ['items' => [
                ['label' => 'المميزات', 'url' => '/features', 'children' => [['label' => 'علاقات العملاء', 'description' => 'كل علاقة، في صورة أوضح.', 'url' => '/features'], ['label' => 'فرص البيع', 'description' => 'خطوة معروفة لكل فرصة.', 'url' => '/features#sales']]],
                ['label' => 'الحلول', 'url' => '/solutions'], ['label' => 'عن Salemax', 'url' => '/about'], ['label' => 'مساحة الأفكار', 'url' => '/resources'],
            ], 'buttons' => [['label' => 'خلّينا نتكلم', 'url' => '/demo', 'variant' => 'primary']]],
            'footer' => ['description' => "مساحة أقرب لعملائك.\nوصورة أوضح لشغلك.", 'copyright' => '© Salemax. جميع الحقوق محفوظة.', 'columns' => [
                ['title' => 'اكتشف Salemax', 'links' => [['label' => 'المميزات', 'url' => '/features'], ['label' => 'الحلول', 'url' => '/solutions'], ['label' => 'الأسعار', 'url' => '/pricing'], ['label' => 'اطلب عرضًا توضيحيًا', 'url' => '/demo']]],
                ['title' => 'خلّينا أقرب', 'links' => [['label' => 'عن Salemax', 'url' => '/about'], ['label' => 'مساحة الأفكار', 'url' => '/resources'], ['label' => 'تواصل معنا', 'url' => '/contact']]],
                ['title' => 'تفاصيل تهمك', 'links' => [['label' => 'سياسة الخصوصية', 'url' => '/privacy'], ['label' => 'شروط الاستخدام', 'url' => '/terms']]],
            ]],
            'interface' => ['skip_link' => 'انتقل للمحتوى', 'menu_label' => 'القائمة', 'close_label' => 'إغلاق', 'language_label' => 'English', 'back_to_top' => 'للأعلى', 'all_resources' => 'كل الأفكار',
                'form_sending' => 'جاري إرسال رسالتك…', 'form_error' => 'تعذر إرسال الرسالة. حاول مرة أخرى.', 'form_unavailable' => 'استقبال الطلبات غير متاح حاليًا.',
                'preview_label' => 'معاينة التصميم · محتوى مسودة', 'preview_form_notice' => 'النموذج للمعاينة حاليًا. يتم تفعيله من لوحة الإدارة.', 'read_more' => 'اكتشف أكتر'],
        ];
        foreach ($settings as $key => $value) {
            $setting = SiteSetting::firstOrNew(['key' => $key, 'locale' => 'ar']);
            // Only replace untouched scaffold settings; retain administrator edits.
            $isScaffold = ! $setting->exists || $setting->created_at?->equalTo($setting->updated_at);
            if ($isScaffold) {
                $setting->fill(['value' => $value])->save();
            }
        }
    }
}
