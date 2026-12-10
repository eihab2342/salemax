<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApprovedDesignLibraryTest extends TestCase
{
    use RefreshDatabase;

    public function test_project_builder_preserves_choices_and_limits_map_size(): void
    {
        $editor = User::factory()->create();
        $editor->forceFill(['role' => 'editor'])->save();
        $this->actingAs($editor);
        foreach (['ar', 'en'] as $locale) {
            $page = $this->postJson('/admin/api/pages', ['title' => 'Builder', 'slug' => 'builder', 'locale' => $locale, 'template' => 'blank'])->assertCreated()->json('data');
            $payload = ['title' => 'Builder', 'slug' => 'builder', 'locale' => $locale, 'version' => $page['version'], 'sections' => [
                ['type' => 'project_builder', 'name' => 'Builder', 'position' => 0, 'is_visible' => true, 'settings' => [], 'content' => [
                    'title' => 'Connect your project', 'hub_label' => 'Your project', 'selection_label' => 'Selected', 'empty_label' => 'Choose features',
                    'cta_label' => 'Discuss', 'cta_url' => '/contact', 'disclaimer' => 'Scope is agreed together',
                    'items' => [['title' => 'Payments', 'description' => 'Online checkout', 'icon' => 'shoppingcart']],
                ]],
            ]];
            $saved = $this->putJson('/admin/api/pages/'.$page['id'], $payload)->assertOk()->json('data');
            $this->postJson('/admin/api/pages/'.$page['id'].'/publish', ['version' => $saved['version']])->assertOk();
            $this->getJson('/api/v1/pages/'.$locale.'/builder')->assertOk()->assertJsonPath('data.sections.0.content.items.0.title', 'Payments')->assertJsonPath('data.sections.0.content.cta_url', '/contact');
            $payload['version'] = $saved['version'];
            $payload['sections'][0]['content']['items'] = array_fill(0, 17, ['title' => 'Feature']);
            $this->putJson('/admin/api/pages/'.$page['id'], $payload)->assertUnprocessable();
        }
    }

    public function test_interactive_journey_publishes_editable_stages_and_deliverables(): void
    {
        $editor = User::factory()->create();
        $editor->forceFill(['role' => 'editor'])->save();
        $this->actingAs($editor);
        foreach (['ar', 'en'] as $locale) {
            $page = $this->postJson('/admin/api/pages', ['title' => 'Journey', 'slug' => 'journey', 'locale' => $locale, 'template' => 'blank'])->assertCreated()->json('data');
            $page = $this->putJson('/admin/api/pages/'.$page['id'], [
                'title' => 'Journey', 'slug' => 'journey', 'locale' => $locale, 'version' => $page['version'],
                'sections' => [['type' => 'project_journey', 'name' => 'Journey', 'position' => 0, 'is_visible' => true, 'settings' => [],
                    'content' => ['title' => 'Idea to launch', 'preview_title' => 'Process', 'items' => [
                        ['title' => 'Design', 'category' => 'Interfaces', 'description' => 'Review the prototype', 'tag' => 'Ready for review', 'image' => '/design.webp', 'alt' => 'Design preview', 'features' => [['text' => 'Prototype']]],
                    ], 'buttons' => [['label' => 'Contact', 'url' => '/contact', 'variant' => 'primary']]],
                ]],
            ])->assertOk()->json('data');
            $this->postJson('/admin/api/pages/'.$page['id'].'/publish', ['version' => $page['version']])->assertOk();
            $this->getJson('/api/v1/pages/'.$locale.'/journey')->assertOk()
                ->assertJsonPath('data.sections.0.content.items.0.features.0.text', 'Prototype')
                ->assertJsonPath('data.sections.0.content.items.0.image', '/design.webp');
        }
    }

    public function test_project_detail_template_preserves_nested_case_study_content(): void
    {
        $editor = User::factory()->create();
        $editor->forceFill(['role' => 'editor'])->save();
        $this->actingAs($editor);
        $page = $this->postJson('/admin/api/pages', ['title' => 'Project', 'slug' => 'project-test', 'locale' => 'en', 'template' => 'project'])->assertCreated()->json('data');
        $this->assertSame('project_detail', $page['sections'][0]['type']);
        $payload = ['title' => 'Project', 'slug' => 'project-test', 'locale' => 'en', 'version' => $page['version'], 'sections' => [
            ['type' => 'project_detail', 'name' => 'Details', 'position' => 0, 'is_visible' => true, 'settings' => [], 'content' => [
                'title' => 'Project', 'technologies' => [['title' => 'Laravel', 'image' => '/logo.svg']],
                'blocks' => [['title' => 'Challenges', 'image_side' => 'end', 'points' => [['text' => 'A challenge']]]],
                'gallery' => [['image' => '/project.webp', 'alt' => 'Project']],
                'downloads' => [['label' => 'Website', 'url' => 'https://example.com']],
            ]],
        ]];
        $page = $this->putJson('/admin/api/pages/'.$page['id'], $payload)->assertOk()->json('data');
        $this->postJson('/admin/api/pages/'.$page['id'].'/publish', ['version' => $page['version']])->assertOk();
        $this->getJson('/api/v1/pages/en/project-test')->assertOk()->assertJsonPath('data.sections.0.content.blocks.0.points.0.text', 'A challenge')->assertJsonPath('data.sections.0.content.gallery.0.image', '/project.webp');
    }

    public function test_library_and_new_pages_use_only_approved_designs_in_both_languages(): void
    {
        $editor = User::factory()->create();
        $editor->forceFill(['role' => 'editor'])->save();
        $this->actingAs($editor);
        $schema = $this->getJson('/admin/api/schema')->assertOk()->json('data');
        $this->assertEqualsCanonicalizing(['hero', 'gallery', 'projects', 'project_detail', 'work_showcase', 'solutions', 'benefits', 'project_journey', 'project_builder', 'form', 'text', 'showcase_wall', 'device_story', 'case_spotlight'], array_keys($schema['sections']));
        $this->assertArrayNotHasKey('preview_columns', $schema['sections']['hero']['fields']);
        $this->assertArrayHasKey('preview_tabs', $schema['sections']['hero']['fields']);
        foreach (['ar', 'en'] as $locale) {
            $sections = $this->postJson('/admin/api/pages', [
                'title' => 'Approved page', 'slug' => 'approved', 'locale' => $locale, 'template' => 'landing',
            ])->assertCreated()->json('data.sections');
            $this->assertSame(['hero', 'gallery', 'projects', 'solutions'], array_column($sections, 'type'));
            $this->assertSame(['editorial', 'spotlight', 'classic', 'editorial'], array_column(array_column($sections, 'settings'), 'variant'));
        }
    }
}
