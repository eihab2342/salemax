<?php

namespace App\Http\Controllers;

use App\Models\ContactForm;
use App\Models\Page;
use App\Models\SiteSetting;
use App\Services\PageContent;
use Illuminate\Support\Facades\URL;

class PreviewController extends Controller
{
    public function bundle(string $locale, PageContent $content)
    {
        abort_unless(in_array($locale, config('cms.locales'), true), 404);

        return response()->json(['data' => [
            'pages' => Page::where('locale', $locale)->with('sections')->get()
                ->map(fn ($page) => $content->publicSnapshot($content->snapshot($page))),
            'settings' => SiteSetting::where('locale', $locale)->whereIn('key', array_keys(config('cms.settings')))->pluck('value', 'key'),
            'forms' => ContactForm::where('locale', $locale)->get()->map(fn ($form) => $form->only([
                'slug', 'locale', 'title', 'fields', 'success_message', 'submit_label', 'is_active',
            ])),
        ]])->header('Cache-Control', 'private, no-store')->header('X-Robots-Tag', 'noindex, nofollow');
    }

    public function link(Page $page)
    {
        $relative = URL::temporarySignedRoute('cms.preview', now()->addHour(), ['locale' => $page->locale], absolute: false);
        $query = parse_url($relative, PHP_URL_QUERY);

        return response()->json(['data' => ['url' => rtrim(config('cms.frontend_url'), '/').'/preview/'.$page->slug.'?locale='.$page->locale.'&'.$query]]);
    }
}
