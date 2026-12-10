<?php

namespace Tests\Feature;

use App\Models\Page;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminLanguageTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_defaults_to_arabic_and_supports_english_without_authentication(): void
    {
        $this->get('/admin/login')->assertOk()->assertSee('lang="ar"', false)->assertSee('dir="rtl"', false);
        $this->withUnencryptedCookie('cms_ui_locale', 'en')->get('/admin/login')->assertOk()
            ->assertSee('lang="en"', false)->assertSee('dir="ltr"', false)->assertSee('Welcome back')->assertSee('Email address');
    }

    public function test_english_schema_and_health_do_not_translate_stored_content(): void
    {
        $user = User::factory()->create();
        $user->forceFill(['role' => 'admin', 'is_active' => true])->save();
        $page = Page::create(['slug' => 'home', 'locale' => 'ar', 'title' => 'صفحات الموقع']);
        $this->actingAs($user)->withUnencryptedCookie('cms_ui_locale', 'en')->withCredentials();
        $this->get('/admin')->assertOk()->assertSee('Content readiness')->assertSee('Sign out');
        $this->getJson('/admin/api/schema')->assertOk()->assertJsonPath('data.sections.hero.label', 'Hero introduction')
            ->assertJsonPath('data.settings.theme.fields.primary_color.label', 'Primary color');
        $this->getJson('/admin/api/pages/'.$page->id)->assertOk()->assertJsonPath('data.title', 'صفحات الموقع');
        $this->getJson('/admin/api/content-health')->assertOk()->assertJsonPath('data.0.issues.0.label', 'Search title is missing');
        $this->assertSame('صفحات الموقع', $page->fresh()->title);
    }

    public function test_invalid_language_cookie_falls_back_to_arabic(): void
    {
        $this->withUnencryptedCookie('cms_ui_locale', 'fr')->get('/admin/login')->assertOk()->assertSee('lang="ar"', false);
    }
}
