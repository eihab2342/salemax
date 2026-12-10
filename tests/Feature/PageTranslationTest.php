<?php

namespace Tests\Feature;

use App\Models\ContactForm;
use App\Models\Page;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PageTranslationTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_form_errors_use_the_content_language_and_translated_field_labels(): void
    {
        ContactForm::create(['slug' => 'demo', 'locale' => 'en', 'title' => 'Demo', 'fields' => [['name' => 'name', 'label' => 'Your name', 'type' => 'text', 'required' => true]], 'is_active' => true, 'submit_label' => 'Send', 'success_message' => 'Received']);
        $response = $this->postJson('/api/v1/forms/en/demo/submissions', ['data' => ['name' => '']])->assertUnprocessable();
        $message = $response->json('errors')['data.name'][0];
        $this->assertStringContainsString('Your name', $message);
        $this->assertStringContainsString('required', $message);
    }

    public function test_language_drafts_preserve_structure_and_do_not_overwrite_existing_translations(): void
    {
        $user = User::factory()->create();
        $user->forceFill(['role' => 'editor'])->save();
        $this->actingAs($user);
        $page = Page::create(['title' => 'Arabic home', 'slug' => 'home', 'locale' => 'ar']);
        $page->sections()->create(['type' => 'hero', 'name' => 'Hero', 'position' => 0, 'is_visible' => true, 'content' => ['title' => 'Source title'], 'settings' => ['variant' => 'editorial']]);
        $page->refresh();
        $url = '/admin/api/pages/'.$page->id.'/translation';
        $data = ['locale' => 'en', 'version' => $page->version];
        $target = $this->postJson($url, $data)->assertOk()->assertJsonPath('data.locale', 'en')->assertJsonPath('data.slug', 'home')->assertJsonPath('data.sections.0.settings.variant', 'editorial')->json('data');
        $this->assertNull($target['published_at']);
        $this->getJson('/api/v1/pages/en/home')->assertNotFound();
        Page::findOrFail($target['id'])->update(['title' => 'Edited English title']);
        $this->postJson($url, $data)->assertOk()->assertJsonPath('data.title', 'Edited English title');
        $this->assertSame(2, Page::count());
        $this->postJson($url, ['locale' => 'fr', 'version' => $page->version])->assertUnprocessable();
        $this->postJson($url, ['locale' => 'en', 'version' => $page->version + 1])->assertStatus(409);
        $user->forceFill(['role' => 'viewer'])->save();
        $this->postJson($url, $data)->assertForbidden();
    }
}
