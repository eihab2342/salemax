<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProjectShowcaseTest extends TestCase
{
    use RefreshDatabase;

    public function test_project_slider_content_is_validated_and_published(): void
    {
        $editor = User::factory()->create();
        $editor->forceFill(['role' => 'editor'])->save();
        $this->actingAs($editor);
        $page = $this->postJson('/admin/api/pages', ['title' => 'Projects', 'slug' => 'projects', 'locale' => 'en'])->assertCreated()->json('data');
        $document = ['title' => 'Projects', 'slug' => 'projects', 'locale' => 'en', 'version' => $page['version'], 'sections' => [
            ['type' => 'gallery', 'name' => 'Our projects', 'position' => 0, 'is_visible' => true,
                'settings' => ['variant' => 'spotlight'], 'content' => [
                    'title' => 'Our projects', 'autoplay' => true, 'speed' => 'slow', 'direction' => 'right',
                    'slide_width' => 'wide', 'slide_ratio' => 'landscape', 'image_fit' => 'contain',
                    'pause_label' => 'Pause', 'play_label' => 'Play',
                    'items' => [['title' => 'Project A', 'image' => '/storage/media/project-a.webp', 'alt' => 'Project A website', 'url' => 'https://example.com/project-a']],
                ]],
        ]];
        $page = $this->putJson('/admin/api/pages/'.$page['id'], $document)->assertOk()->assertJsonPath('data.sections.0.content.autoplay', true)->json('data');
        $this->getJson('/api/v1/pages/en/projects')->assertNotFound();
        $this->postJson('/admin/api/pages/'.$page['id'].'/publish', ['version' => $page['version']])->assertOk();
        $this->getJson('/api/v1/pages/en/projects')->assertOk()->assertJsonPath('data.sections.0.content.speed', 'slow')->assertJsonPath('data.sections.0.content.items.0.url', 'https://example.com/project-a');
        $document['version'] = $page['version'] + 1;
        $document['sections'][0]['content']['speed'] = 'unsafe';
        $this->putJson('/admin/api/pages/'.$page['id'], $document)->assertUnprocessable();
        $document['sections'][0]['content']['speed'] = 'normal';
        $document['sections'][0]['content']['items'][0]['url'] = 'javascript:alert(1)';
        $this->putJson('/admin/api/pages/'.$page['id'], $document)->assertUnprocessable();
    }
}
