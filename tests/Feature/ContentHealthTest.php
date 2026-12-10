<?php

namespace Tests\Feature;

use App\Models\ContactForm;
use App\Models\Page;
use App\Models\User;
use App\Services\ContentHealth;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ContentHealthTest extends TestCase
{
    use RefreshDatabase;

    public function test_report_flags_missing_metadata_and_empty_visible_content(): void
    {
        $page = Page::create(['slug' => 'home', 'locale' => 'ar', 'title' => 'Home']);
        $page->sections()->create(['name' => 'Features', 'type' => 'features', 'position' => 0, 'is_visible' => true, 'content' => ['items' => []]]);
        $page->sections()->create(['name' => 'Hidden', 'type' => 'hero', 'position' => 1, 'is_visible' => false, 'content' => []]);
        $row = app(ContentHealth::class)->report()[0];
        $codes = array_column($row['issues'], 'code');
        $this->assertContains('seo_title', $codes);
        $this->assertContains('seo_description', $codes);
        $this->assertContains('empty_section', $codes);
        $this->assertNotContains('section_title', $codes);
    }

    public function test_form_availability_is_scoped_to_its_locale(): void
    {
        $page = Page::create(['slug' => 'demo', 'locale' => 'ar', 'title' => 'Demo', 'seo' => ['title' => 'Demo', 'description' => 'Description']]);
        $page->sections()->create(['name' => 'Request demo', 'type' => 'form', 'position' => 0, 'is_visible' => true, 'content' => ['form_slug' => 'demo']]);
        $form = ContactForm::create(['slug' => 'demo', 'locale' => 'en', 'title' => 'Demo', 'fields' => [], 'success_message' => 'Sent', 'is_active' => true]);
        $this->assertSame('inactive_form', app(ContentHealth::class)->report()[0]['issues'][0]['code']);
        $form->update(['locale' => 'ar']);
        $this->assertEmpty(app(ContentHealth::class)->report()[0]['issues']);
    }

    public function test_health_is_private_and_shell_removes_promotional_sidebar_cards(): void
    {
        $this->getJson('/admin/api/content-health')->assertUnauthorized();
        $user = User::factory()->create();
        $user->forceFill(['role' => 'viewer', 'is_active' => true])->save();
        $this->actingAs($user)->getJson('/admin/api/content-health')->assertOk();
        $this->get('/admin')->assertOk()->assertSee('theme-toggle')->assertSee('admin-extras.js')
            ->assertDontSee('workspace-switch')->assertDontSee('sidebar-note')->assertSee('جاهزية المحتوى');
        $this->get('/admin/login')->assertOk()->assertSee('admin-theme.js')->assertSee('theme-toggle');
    }
}
