<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Page;
use App\Models\PageRevision;
use App\Services\ContentSchema;
use App\Services\PageContent;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class PageController extends Controller
{
    public function index(Request $request, PageContent $content)
    {
        return response()->json(['data' => Page::query()->with('sections')
            ->when($request->query('locale'), fn ($query, $locale) => $query->where('locale', $locale))
            ->orderBy('id')->get()->map(fn ($page) => [
                ...$page->only(['id', 'title', 'slug', 'locale', 'version', 'published_at', 'updated_at']),
                'sections_count' => $page->sections->count(),
                'has_unpublished_changes' => $page->published_snapshot != $content->snapshot($page),
            ])]);
    }

    public function show(Page $page)
    {
        return response()->json(['data' => $page->load('sections')]);
    }

    public function translation(Request $request, Page $page, PageContent $content)
    {
        $data = $request->validate(['locale' => ['required', Rule::in(config('cms.locales'))], 'version' => 'required|integer|min:1']);
        abort_if($data['locale'] === $page->locale, 422);
        $translation = DB::transaction(function () use ($page, $data, $content) {
            $source = $this->locked($page, $data['version']);
            $existing = Page::where('slug', $source->slug)->where('locale', $data['locale'])->first();
            if ($existing) {
                return $existing;
            }
            $copy = Page::create(['slug' => $source->slug, 'locale' => $data['locale'], 'title' => $source->title, 'seo' => $source->seo]);
            $copy->sections()->createMany($content->snapshot($source)['sections']);
            $content->revision($copy, 'created');
            AuditLog::record('duplicated', $copy, ['source_page_id' => $source->id, 'translation' => true]);

            return $copy;
        });

        return response()->json(['data' => $translation->fresh()->load('sections')]);
    }

    public function store(Request $request, PageContent $content)
    {
        $data = $request->validate($this->rules() + ['template' => ['sometimes', Rule::in(array_keys(config('cms.templates')))]]);

        $page = DB::transaction(function () use ($data, $content) {
            $page = Page::create(collect($data)->except('template')->all());
            foreach (config('cms.templates.'.($data['template'] ?? 'blank').'.sections', []) as $position => $type) {
                $page->sections()->create(['type' => $type, 'name' => config("cms.sections.$type.label"),
                    'position' => $position, 'is_visible' => true, 'content' => [], 'settings' => ['variant' => match ($type) {
                        'hero', 'solutions' => 'editorial', 'gallery' => 'spotlight', default => 'classic',
                    }]]);
            }
            $content->revision($page, 'created');
            AuditLog::record('created', $page);

            return $page;
        });

        return response()->json(['data' => $page->fresh()->load('sections')], 201);
    }

    public function update(Request $request, Page $page, ContentSchema $schema, PageContent $content)
    {
        $data = $request->validate($this->rules($page) + [
            'version' => 'required|integer|min:1', 'sections' => 'present|array|max:100',
            'sections.*' => 'array:type,name,position,is_visible,content,settings',
            'sections.*.type' => ['required', Rule::in(array_keys(config('cms.sections')))],
            'sections.*.name' => 'required|string|max:255',
            'sections.*.position' => 'required|integer|min:0|max:10000',
            'sections.*.is_visible' => 'required|boolean', 'sections.*.content' => 'present|array',
            'sections.*.settings' => 'nullable|array:background,alignment,spacing,anchor,variant,motion,motion_duration,motion_delay,motion_once,cards_layout,columns,tablet_columns,mobile_columns,card_gap,card_padding,card_radius,card_width,card_style,image_position,image_ratio,heading_position,reverse_cards,show_numbers,show_arrows,show_dots,content_width',
            'sections.*.settings.cards_layout' => ['nullable', Rule::in(['inherit', 'grid', 'carousel', 'stacked'])],
            'sections.*.settings.columns' => 'nullable|integer|min:1|max:4',
            'sections.*.settings.tablet_columns' => 'nullable|integer|min:1|max:3',
            'sections.*.settings.mobile_columns' => 'nullable|integer|min:1|max:2',
            'sections.*.settings.card_gap' => 'nullable|integer|min:8|max:64',
            'sections.*.settings.card_padding' => 'nullable|integer|min:12|max:64',
            'sections.*.settings.card_radius' => 'nullable|integer|min:0|max:48',
            'sections.*.settings.card_width' => 'nullable|integer|min:240|max:640',
            'sections.*.settings.card_style' => ['nullable', Rule::in(['outline', 'soft', 'solid'])],
            'sections.*.settings.image_position' => ['nullable', Rule::in(['top', 'bottom', 'side', 'hidden'])],
            'sections.*.settings.image_ratio' => ['nullable', Rule::in(['auto', 'square', 'landscape', 'portrait'])],
            'sections.*.settings.heading_position' => ['nullable', Rule::in(['top', 'side'])],
            'sections.*.settings.content_width' => ['nullable', Rule::in(['narrow', 'normal', 'wide'])],
            'sections.*.settings.reverse_cards' => 'sometimes|boolean',
            'sections.*.settings.show_numbers' => 'sometimes|boolean',
            'sections.*.settings.show_arrows' => 'sometimes|boolean',
            'sections.*.settings.show_dots' => 'sometimes|boolean',
            'sections.*.settings.motion' => ['nullable', Rule::in(['inherit', 'none', 'fade', 'rise', 'slide', 'zoom'])],
            'sections.*.settings.motion_duration' => 'nullable|integer|min:250|max:2000',
            'sections.*.settings.motion_delay' => 'nullable|integer|min:0|max:1200',
            'sections.*.settings.motion_once' => 'sometimes|boolean',
            'sections.*.settings.variant' => ['nullable', Rule::in(['classic', 'editorial', 'spotlight', 'canvas'])],
            'sections.*.settings.background' => ['nullable', 'regex:/^#[a-fA-F0-9]{6}$/'],
            'sections.*.settings.alignment' => ['nullable', Rule::in(['start', 'center', 'end'])],
            'sections.*.settings.spacing' => ['nullable', Rule::in(['compact', 'normal', 'large'])],
            'sections.*.settings.anchor' => ['nullable', 'regex:/^[a-zA-Z][a-zA-Z0-9_-]*$/', 'max:100'],
        ]);
        foreach ($data['sections'] as $index => &$section) {
            try {
                $section['content'] = $schema->validate($section['content'], config('cms.sections.'.$section['type'].'.fields'));
            } catch (ValidationException $exception) {
                throw ValidationException::withMessages(["sections.$index.content" => $exception->validator->errors()->all()]);
            }
        }
        unset($section);
        DB::transaction(function () use ($page, $data, $content) {
            $page = $this->locked($page, $data['version']);
            if ($page->published_at && ($data['slug'] !== $page->slug || $data['locale'] !== $page->locale)) {
                throw ValidationException::withMessages(['slug' => __('ألغِ النشر أولًا قبل تغيير رابط أو لغة الصفحة.')]);
            }
            $content->revision($page, 'before_update');
            $page->fill(collect($data)->only(['title', 'slug', 'locale', 'seo'])->all());
            $page->version++;
            $page->save();
            $page->sections()->delete();
            $page->sections()->createMany($data['sections']);
            AuditLog::record('updated', $page);
        });

        return response()->json(['data' => $page->fresh()->load('sections')]);
    }

    public function duplicate(Request $request, Page $page, PageContent $content)
    {
        $data = $request->validate($this->rules() + ['version' => 'required|integer']);
        $copy = DB::transaction(function () use ($page, $data, $content) {
            $source = $this->locked($page, $data['version']);
            $copy = Page::create([
                'title' => $data['title'], 'slug' => $data['slug'], 'locale' => $data['locale'],
                'seo' => $data['seo'] ?? $source->seo,
            ]);
            $copy->sections()->createMany($content->snapshot($source)['sections']);
            $content->revision($copy, 'duplicated');
            AuditLog::record('duplicated', $copy, ['source_page_id' => $source->id]);

            return $copy;
        });

        return response()->json(['data' => $copy->fresh()->load('sections')], 201);
    }

    public function publish(Request $request, Page $page, PageContent $content)
    {
        $data = $request->validate(['version' => 'required|integer', 'published_at' => 'nullable|date']);
        DB::transaction(function () use ($data, $page, $content) {
            $page = $this->locked($page, $data['version']);
            if ($page->published_at && isset($data['published_at']) && Carbon::parse($data['published_at'])->isFuture()) {
                throw ValidationException::withMessages(['published_at' => __('جدولة الإطلاق متاحة للصفحات غير المنشورة فقط. انشر تحديث الصفحة الحالية الآن أو احتفظ به كمسودة.')]);
            }
            $page->published_snapshot = $content->snapshot($page);
            $page->published_at = $data['published_at'] ?? now();
            $page->version++;
            $page->save();
            $content->revision($page, 'published');
            AuditLog::record('published', $page);
        });

        return response()->json(['data' => $page->fresh()->load('sections')]);
    }

    public function unpublish(Request $request, Page $page)
    {
        $data = $request->validate(['version' => 'required|integer']);
        DB::transaction(function () use ($page, $data) {
            $page = $this->locked($page, $data['version']);
            $page->published_at = null;
            $page->published_snapshot = null;
            $page->version++;
            $page->save();
            AuditLog::record('unpublished', $page);
        });

        return response()->json(['data' => $page->fresh()->load('sections')]);
    }

    public function preview(Page $page, PageContent $content)
    {
        return response()->json(['data' => $content->publicSnapshot($content->snapshot($page))]);
    }

    public function revisions(Page $page)
    {
        return response()->json(['data' => PageRevision::where('page_id', $page->id)->latest('id')->paginate(30)]);
    }

    public function restore(Request $request, Page $page, PageRevision $revision, PageContent $content)
    {
        abort_unless($revision->page_id === $page->id, 404);
        $data = $request->validate(['version' => 'required|integer']);
        DB::transaction(function () use ($page, $revision, $content, $data) {
            $page = $this->locked($page, $data['version']);
            $content->revision($page, 'before_restore');
            $snapshot = $revision->snapshot;
            // Keep the current URL/locale and live snapshot; restoration creates a draft.
            $page->fill(['title' => $snapshot['title'], 'seo' => $snapshot['seo']]);
            $page->version++;
            $page->save();
            $page->sections()->delete();
            $page->sections()->createMany($snapshot['sections']);
            AuditLog::record('restored', $page, ['revision_id' => $revision->id]);
        });

        return response()->json(['data' => $page->fresh()->load('sections')]);
    }

    public function destroy(Request $request, Page $page)
    {
        $data = $request->validate(['version' => 'required|integer']);
        DB::transaction(function () use ($page, $data) {
            $page = $this->locked($page, $data['version']);
            abort_if($page->published_at !== null, 422, __('ألغِ نشر الصفحة قبل حذفها.'));
            AuditLog::record('deleted', $page, ['slug' => $page->slug, 'locale' => $page->locale]);
            $page->delete();
        });

        return response()->noContent();
    }

    private function locked(Page $page, int $version): Page
    {
        $page = Page::whereKey($page->id)->lockForUpdate()->firstOrFail();
        abort_if($page->version !== $version, 409, __('الصفحة اتعدلت في جلسة أخرى. أعد تحميلها قبل الحفظ.'));

        return $page;
    }

    private function rules(?Page $page = null): array
    {
        return [
            'title' => 'required|string|max:255',
            'locale' => ['required', Rule::in(config('cms.locales'))],
            'slug' => ['required', 'string', 'max:200', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::unique('pages')->where('locale', request('locale'))->ignore($page?->id)],
            'seo' => 'nullable|array:title,description,image,noindex',
            'seo.title' => 'nullable|string|max:255', 'seo.description' => 'nullable|string|max:1000',
            'seo.image' => ['nullable', 'url:http,https', 'max:2000'], 'seo.noindex' => 'sometimes|boolean',
        ];
    }
}
