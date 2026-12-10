<?php

namespace App\Services;

use App\Models\ContactForm;
use App\Models\Page;

class ContentHealth
{
    public function report(): array
    {
        $forms = ContactForm::where('is_active', true)->get()->mapWithKeys(fn ($form) => [$form->locale.':'.$form->slug => true]);

        return Page::with('sections')->orderBy('id')->get()->map(function ($page) use ($forms) {
            $issues = [];
            if (! trim($page->seo['title'] ?? '')) {
                $issues[] = ['code' => 'seo_title', 'label' => __('عنوان محركات البحث غير مكتمل')];
            }
            if (! trim($page->seo['description'] ?? '')) {
                $issues[] = ['code' => 'seo_description', 'label' => __('وصف محركات البحث غير مكتمل')];
            }
            $visible = $page->sections->where('is_visible', true);
            if ($visible->isEmpty()) {
                $issues[] = ['code' => 'empty_page', 'label' => __('لا توجد أقسام ظاهرة في الصفحة')];
            }
            foreach ($visible as $section) {
                $content = $section->content ?? [];
                $name = $section->name;
                if (in_array($section->type, ['hero', 'cta', 'text', 'story']) && ! trim($content['title'] ?? '')) {
                    $issues[] = ['code' => 'section_title', 'label' => __('قسم «:section» يحتاج عنوانًا', ['section' => $name])];
                }
                if (in_array($section->type, ['features', 'solutions', 'pricing', 'clients', 'partners', 'testimonials', 'resources', 'faq', 'team', 'gallery', 'contact']) && empty($content['items'])) {
                    $issues[] = ['code' => 'empty_section', 'label' => __('قسم «:section» بلا عناصر؛ أضف محتواه أو أخفه', ['section' => $name])];
                }
                if (! empty($content['image']) && empty($content['image_alt']) && empty($content['title'])) {
                    $issues[] = ['code' => 'image_alt', 'label' => __('صورة قسم «:section» تحتاج وصفًا بديلًا', ['section' => $name])];
                }
                if ($section->type === 'form' && ! isset($forms[$page->locale.':'.($content['form_slug'] ?? '')])) {
                    $issues[] = ['code' => 'inactive_form', 'label' => __('نموذج قسم «:section» غير متاح أو غير مفعّل', ['section' => $name])];
                }
            }

            return ['id' => $page->id, 'title' => $page->title, 'slug' => $page->slug, 'locale' => $page->locale, 'issues' => $issues];
        })->all();
    }
}
