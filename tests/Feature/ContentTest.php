<?php

namespace Tests\Feature;

use App\Models\Page;
use App\Models\SiteSetting;
use App\Services\PageContent;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ContentTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_page_only_returns_visible_sections_in_order(): void
    {
        $page = Page::create(['slug' => 'home', 'locale' => 'ar', 'title' => 'Salemax', 'published_at' => now()]);
        $page->sections()->create(['type' => 'cta', 'name' => 'CTA', 'position' => 2, 'content' => ['title' => 'Try']]);
        $page->sections()->create(['type' => 'hero', 'name' => 'Hero', 'position' => 1, 'content' => ['title' => 'Welcome']]);
        $page->sections()->create(['type' => 'pricing', 'name' => 'Hidden', 'is_visible' => false, 'content' => []]);
        $page->published_snapshot = app(PageContent::class)->snapshot($page);
        $page->save();

        $this->getJson('/api/v1/pages/ar/home')->assertOk()
            ->assertJsonCount(2, 'data.sections')
            ->assertJsonPath('data.sections.0.type', 'hero');
    }

    public function test_drafts_future_pages_and_other_locales_are_not_public(): void
    {
        $page = Page::create(['slug' => 'home', 'locale' => 'ar', 'title' => 'Draft']);
        $this->getJson('/api/v1/pages/ar/home')->assertNotFound();
        $page->update(['published_at' => now()->addDay()]);
        $this->getJson('/api/v1/pages/ar/home')->assertNotFound();
        $page->update(['published_at' => now()]);
        $this->getJson('/api/v1/pages/en/home')->assertNotFound();
    }

    public function test_private_settings_are_never_exposed(): void
    {
        SiteSetting::create(['key' => 'brand', 'locale' => 'ar', 'value' => ['name' => 'Salemax']]);
        SiteSetting::create(['key' => 'mail_password', 'locale' => 'ar', 'value' => ['secret' => 'private']]);
        $this->getJson('/api/v1/settings/ar')->assertOk()
            ->assertJsonPath('data.brand.name', 'Salemax')->assertJsonMissingPath('data.mail_password');
    }
}
