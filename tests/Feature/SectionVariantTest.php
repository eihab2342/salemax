<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SectionVariantTest extends TestCase
{
    use RefreshDatabase;

    public function test_variants_preserve_content_and_stay_draft_until_published(): void
    {
        $user = User::factory()->create();
        $user->forceFill(['role' => 'editor'])->save();
        $this->actingAs($user);
        $page = $this->postJson('/admin/api/pages', ['title' => 'Home', 'slug' => 'home', 'locale' => 'ar'])->assertCreated()->json('data');
        $document = ['title' => 'Home', 'slug' => 'home', 'locale' => 'ar', 'version' => $page['version'], 'sections' => [
            ['type' => 'hero', 'name' => 'Hero', 'position' => 0, 'is_visible' => true, 'content' => ['title' => 'Keep this headline'], 'settings' => ['variant' => 'editorial']],
        ]];
        $page = $this->putJson('/admin/api/pages/'.$page['id'], $document)->assertOk()->assertJsonPath('data.sections.0.settings.variant', 'editorial')->json('data');
        $page = $this->postJson('/admin/api/pages/'.$page['id'].'/publish', ['version' => $page['version']])->assertOk()->json('data');
        $document['version'] = $page['version'];
        $document['sections'][0]['settings']['variant'] = 'spotlight';
        $page = $this->putJson('/admin/api/pages/'.$page['id'], $document)->assertOk()->assertJsonPath('data.sections.0.content.title', 'Keep this headline')->json('data');
        $this->getJson('/api/v1/pages/ar/home')->assertOk()->assertJsonPath('data.sections.0.settings.variant', 'editorial');
        $document['version'] = $page['version'];
        $document['sections'][0]['settings']['variant'] = 'canvas';
        $page = $this->putJson('/admin/api/pages/'.$page['id'], $document)->assertOk()->assertJsonPath('data.sections.0.settings.variant', 'canvas')->assertJsonPath('data.sections.0.content.title', 'Keep this headline')->json('data');
        $this->getJson('/api/v1/pages/ar/home')->assertOk()->assertJsonPath('data.sections.0.settings.variant', 'editorial');
        $page = $this->postJson('/admin/api/pages/'.$page['id'].'/publish', ['version' => $page['version']])->assertOk()->json('data');
        $this->getJson('/api/v1/pages/ar/home')->assertOk()->assertJsonPath('data.sections.0.settings.variant', 'canvas');
        $document['version'] = $page['version'];
        $document['sections'][0]['settings']['variant'] = 'untrusted';
        $this->putJson('/admin/api/pages/'.$page['id'], $document)->assertUnprocessable()->assertJsonValidationErrors('sections.0.settings.variant');
        $user->forceFill(['role' => 'viewer'])->save();
        $this->putJson('/admin/api/pages/'.$page['id'], $document)->assertForbidden();
    }
}
