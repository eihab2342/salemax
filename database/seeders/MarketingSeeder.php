<?php

namespace Database\Seeders;

use App\Models\ContactForm;
use App\Models\Page;
use App\Models\SiteSetting;
use Illuminate\Database\Seeder;

class MarketingSeeder extends Seeder
{
    public function run(): void
    {
        // Structure follows the reference, without copying its brand or inventing product claims.
        $pages = [
            'home' => ['الرئيسية', ['hero', 'features', 'solutions', 'stats', 'clients', 'testimonials', 'partners', 'resources', 'faq', 'cta']],
            'features' => ['مميزات Salemax', ['hero', 'features', 'gallery', 'faq', 'cta']],
            'solutions' => ['الحلول والقطاعات', ['hero', 'solutions', 'cta']],
            'about' => ['عن Salemax', ['hero', 'story', 'team', 'stats', 'clients', 'partners', 'faq', 'cta']],
            'contact' => ['تواصل معنا', ['hero', 'contact', 'form']],
            'demo' => ['اطلب عرضًا توضيحيًا', ['hero', 'form']],
            'pricing' => ['الباقات والأسعار', ['hero', 'pricing', 'faq', 'cta']],
            'resources' => ['المحتوى التعليمي', ['hero', 'resources', 'cta']],
            'privacy' => ['سياسة الخصوصية', ['text']],
            'terms' => ['شروط الاستخدام', ['text']],
        ];
        foreach ($pages as $slug => [$title, $types]) {
            $page = Page::firstOrCreate(['slug' => $slug, 'locale' => 'ar'], ['title' => $title, 'seo' => ['title' => $title]]);
            if ($page->version > 1 || $page->published_at) {
                continue;
            }
            foreach ($types as $position => $type) {
                // Existing content is left intact on repeated seeding.
                if (! $page->sections()->where('type', $type)->exists()) {
                    $content = ['title' => $position === 0 ? $title : config("cms.sections.$type.label")];
                    if ($type === 'form') {
                        $content['form_slug'] = $slug === 'demo' ? 'demo' : 'contact';
                    }
                    $page->sections()->create(['type' => $type, 'name' => config("cms.sections.$type.label"),
                        'position' => $position, 'is_visible' => true, 'content' => $content]);
                }
            }
        }
        $defaults = [
            'brand' => ['name' => 'Salemax', 'direction' => 'rtl'],
            'navigation' => ['items' => [
                ['label' => 'الرئيسية', 'url' => '/'], ['label' => 'المميزات', 'url' => '/features'],
                ['label' => 'الحلول', 'url' => '/solutions'], ['label' => 'عن Salemax', 'url' => '/about'],
                ['label' => 'تواصل معنا', 'url' => '/contact'],
            ], 'buttons' => [['label' => 'اطلب تجربة', 'url' => '/demo']]],
            'footer' => ['description' => '', 'copyright' => '', 'columns' => [
                ['title' => 'Salemax', 'links' => [
                    ['label' => 'سياسة الخصوصية', 'url' => '/privacy'], ['label' => 'شروط الاستخدام', 'url' => '/terms'],
                ]],
            ]],
            'contact' => [], 'social' => ['items' => []],
            'theme' => ['primary_color' => '#4f46e5', 'secondary_color' => '#10b981',
                'background_color' => '#ffffff', 'text_color' => '#111827', 'font_family' => 'Cairo'],
        ];
        foreach ($defaults as $key => $value) {
            SiteSetting::firstOrCreate(['key' => $key, 'locale' => 'ar'], ['value' => $value]);
        }
        foreach (['contact' => 'تواصل معنا', 'demo' => 'طلب عرض توضيحي'] as $slug => $title) {
            ContactForm::firstOrCreate(['slug' => $slug, 'locale' => 'ar'], [
                'title' => $title, 'success_message' => 'تم استلام طلبك. سنتواصل معك قريبًا.', 'is_active' => false,
                'fields' => [
                    ['name' => 'name', 'label' => 'الاسم', 'type' => 'text', 'required' => true],
                    ['name' => 'email', 'label' => 'البريد الإلكتروني', 'type' => 'email', 'required' => true],
                    ['name' => 'phone', 'label' => 'رقم الهاتف', 'type' => 'tel', 'required' => true],
                    ['name' => 'company', 'label' => 'الشركة', 'type' => 'text', 'required' => false],
                    ['name' => 'message', 'label' => 'رسالتك', 'type' => 'textarea', 'required' => false],
                ],
            ]);
        }
    }
}
