<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProjectStackTest extends TestCase
{
    use RefreshDatabase;

    public function test_project_cards_preserve_assets_and_validate_colors_and_links(): void
    {
        $editor = User::factory()->create();
        $editor->forceFill(['role' => 'editor'])->save();
        $this->actingAs($editor);
        $page = $this->postJson('/admin/api/pages', ['title' => 'Work', 'slug' => 'work', 'locale' => 'en'])->assertCreated()->json('data');
        $document = ['title' => 'Work', 'slug' => 'work', 'locale' => 'en', 'version' => $page['version'], 'sections' => [
            ['type' => 'projects', 'name' => 'Selected projects', 'position' => 0, 'is_visible' => true,
                'settings' => ['variant' => 'classic'], 'content' => [
                    'title' => 'Our projects', 'stack_step' => '20',
                    'buttons' => [['label' => 'Discover more', 'url' => '/contact', 'variant' => 'text']],
                    'items' => [['title' => 'A project', 'description' => 'A description', 'category' => 'Mobile apps',
                        'logo' => '/media/logo.png', 'image' => '/media/project.webp', 'alt' => 'App screens',
                        'background' => '#eff5ef', 'url' => 'https://example.com/project', 'link_label' => 'Project details']],
                ]],
        ]];
        $page = $this->putJson('/admin/api/pages/'.$page['id'], $document)->assertOk()->assertJsonPath('data.sections.0.content.items.0.logo', '/media/logo.png')->json('data');
        $this->postJson('/admin/api/pages/'.$page['id'].'/publish', ['version' => $page['version']])->assertOk();
        $this->getJson('/api/v1/pages/en/work')->assertOk()->assertJsonPath('data.sections.0.type', 'projects')->assertJsonPath('data.sections.0.content.items.0.background', '#eff5ef');
        $document['version'] = $page['version'] + 1;
        $document['sections'][0]['content']['items'][0]['background'] = 'url(javascript:bad)';
        $this->putJson('/admin/api/pages/'.$page['id'], $document)->assertUnprocessable();
        $document['sections'][0]['content']['items'][0]['background'] = '#ffffff';
        $document['sections'][0]['content']['items'][0]['url'] = 'javascript:alert(1)';
        $this->putJson('/admin/api/pages/'.$page['id'], $document)->assertUnprocessable();
    }
}
