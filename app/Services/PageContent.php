<?php

namespace App\Services;

use App\Models\Page;
use App\Models\PageRevision;

class PageContent
{
    public function snapshot(Page $page): array
    {
        $page->load('sections');

        return [
            'slug' => $page->slug, 'locale' => $page->locale, 'title' => $page->title, 'seo' => $page->seo,
            'sections' => $page->sections->map(fn ($section) => [
                'type' => $section->type, 'name' => $section->name, 'position' => $section->position,
                'is_visible' => $section->is_visible, 'content' => $section->content, 'settings' => $section->settings,
            ])->all(),
        ];
    }

    public function publicSnapshot(array $snapshot): array
    {
        $snapshot['sections'] = collect($snapshot['sections'])->filter(fn ($section) => $section['is_visible'])
            ->map(fn ($section) => array_intersect_key($section, array_flip(['type', 'content', 'settings'])))->values()->all();

        return $snapshot;
    }

    public function revision(Page $page, string $action): void
    {
        PageRevision::create(['page_id' => $page->id, 'user_id' => auth()->id(),
            'action' => $action, 'snapshot' => $this->snapshot($page)]);
    }
}
