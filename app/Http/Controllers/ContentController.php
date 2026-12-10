<?php

namespace App\Http\Controllers;

use App\Models\Page;
use App\Models\SiteSetting;
use App\Services\PageContent;
use Illuminate\Http\JsonResponse;

class ContentController extends Controller
{
    public function index(string $locale): JsonResponse
    {
        return response()->json(['data' => Page::where('locale', $locale)
            ->whereNotNull('published_snapshot')->where('published_at', '<=', now())
            ->orderBy('id')->get()->map(fn ($page) => [
                'slug' => $page->published_snapshot['slug'], 'title' => $page->published_snapshot['title'],
                'locale' => $locale, 'seo' => $page->published_snapshot['seo'],
            ])]);
    }

    public function page(string $locale, string $slug, PageContent $content): JsonResponse
    {
        $page = Page::query()
            ->where('locale', $locale)->where('slug', $slug)
            ->whereNotNull('published_at')->where('published_at', '<=', now())
            ->whereNotNull('published_snapshot')
            ->firstOrFail();

        return response()->json(['data' => $content->publicSnapshot($page->published_snapshot)]);
    }

    public function settings(string $locale): JsonResponse
    {
        // Only explicitly public settings may be exposed; never return secrets.
        return response()->json(['data' => SiteSetting::query()
            ->where('locale', $locale)
            ->whereIn('key', array_keys(config('cms.settings')))
            ->pluck('value', 'key')]);
    }
}
