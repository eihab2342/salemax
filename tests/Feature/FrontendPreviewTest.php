<?php

namespace Tests\Feature;

use App\Models\ContactForm;
use App\Models\Page;
use App\Models\User;
use App\Services\ContentSchema;
use Database\Seeders\DesignPreviewSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\URL;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class FrontendPreviewTest extends TestCase
{
    use RefreshDatabase;

    public function test_draft_bundle_requires_an_untampered_unexpired_signature(): void
    {
        $this->seed();
        ContactForm::where('slug', 'demo')->update(['notification_email' => 'private@example.com']);
        $this->getJson('/api/v1/preview/ar')->assertForbidden();
        $url = URL::temporarySignedRoute('cms.preview', now()->addMinutes(10), ['locale' => 'ar'], absolute: false);
        $this->getJson($url)->assertOk()->assertHeader('Cache-Control', 'no-store, private')
            ->assertJsonCount(10, 'data.pages')->assertJsonMissingPath('data.forms.0.notification_email');
        $this->getJson($url.'&extra=changed')->assertForbidden();
        $this->getJson(str_replace('/ar?', '/en?', $url))->assertForbidden();
        $this->travel(11)->minutes();
        $this->getJson($url)->assertForbidden();
    }

    public function test_admin_can_generate_a_frontend_preview_link_without_publishing(): void
    {
        $this->seed();
        $page = Page::firstOrFail();
        $this->getJson('/admin/api/pages/'.$page->id.'/preview-link')->assertUnauthorized();
        $user = User::factory()->create();
        $user->forceFill(['role' => 'editor'])->save();
        $url = $this->actingAs($user)->getJson('/admin/api/pages/'.$page->id.'/preview-link')->assertOk()->json('data.url');
        $this->assertStringContainsString('/preview/'.$page->slug.'?locale=ar&expires=', $url);
        $this->assertNull($page->fresh()->published_at);
        $this->getJson('/api/v1/pages/ar/'.$page->slug)->assertNotFound();
    }

    public function test_design_copy_is_valid_editable_idempotent_and_never_published(): void
    {
        $this->seed(DesignPreviewSeeder::class);
        $home = Page::where('slug', 'home')->firstOrFail();
        $count = $home->sections()->count();
        foreach ($home->sections as $section) {
            $result = app(ContentSchema::class)->validate($section->content, config("cms.sections.$section->type.fields"));
            $this->assertIsArray($result);
        }
        $this->assertSame(0, Page::whereNotNull('published_at')->count());
        $hero = $home->sections()->where('type', 'hero')->firstOrFail();
        $hero->update(['content' => ['title' => 'My approved headline']]);
        $home->increment('version');
        $this->seed(DesignPreviewSeeder::class);
        $this->assertSame($count, $home->sections()->count());
        $this->assertSame('My approved headline', $hero->fresh()->content['title']);
    }

    public function test_contact_form_cors_is_restricted_to_configured_frontend_origins(): void
    {
        $this->options('/api/v1/forms/ar/demo/submissions', [], ['Origin' => 'http://127.0.0.1:3000', 'Access-Control-Request-Method' => 'POST'])
            ->assertNoContent()->assertHeader('Access-Control-Allow-Origin', 'http://127.0.0.1:3000');
        $response = $this->options('/api/v1/forms/ar/demo/submissions', [], ['Origin' => 'https://untrusted.example', 'Access-Control-Request-Method' => 'POST']);
        $this->assertNotSame('https://untrusted.example', $response->headers->get('Access-Control-Allow-Origin'));
    }

    public function test_feature_layout_is_editable_and_rejects_unknown_modes(): void
    {
        $schema = app(ContentSchema::class);
        $fields = config('cms.sections.features.fields');
        foreach (['stacked', 'bento'] as $layout) {
            $data = $schema->validate(['layout' => $layout, 'title' => 'Features', 'items' => []], $fields);
            $this->assertSame($layout, $data['layout']);
        }
        $this->expectException(ValidationException::class);
        $schema->validate(['layout' => 'unknown'], $fields);
    }
}
