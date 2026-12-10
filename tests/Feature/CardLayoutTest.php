<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CardLayoutTest extends TestCase
{
    use RefreshDatabase;

    public function test_layout_changes_preserve_card_content_and_require_separate_publication(): void
    {
        $user = User::factory()->create();
        $user->forceFill(['role' => 'editor'])->save();
        $this->actingAs($user);
        $page = $this->postJson('/admin/api/pages', ['title' => 'Cards', 'slug' => 'cards', 'locale' => 'en'])->assertCreated()->json('data');
        $content = ['title' => 'Our features', 'items' => [['title' => 'Customers', 'description' => 'Keep this copy', 'url' => '/features', 'icon' => 'users']]];
        $document = ['title' => 'Cards', 'slug' => 'cards', 'locale' => 'en', 'sections' => [['name' => 'Features', 'type' => 'features', 'position' => 0, 'is_visible' => true, 'content' => $content, 'settings' => []]]];
        foreach (['grid', 'carousel', 'stacked'] as $layout) {
            $document['version'] = $page['version'];
            $document['sections'][0]['settings'] = ['cards_layout' => $layout, 'columns' => 4, 'tablet_columns' => 2, 'mobile_columns' => 1, 'card_gap' => 32, 'card_padding' => 36, 'card_radius' => 24, 'card_width' => 440, 'image_position' => 'side', 'image_ratio' => 'square', 'card_style' => 'soft', 'heading_position' => 'side', 'content_width' => 'wide', 'show_numbers' => true, 'show_arrows' => false, 'show_dots' => true, 'reverse_cards' => true];
            $page = $this->putJson('/admin/api/pages/'.$page['id'], $document)->assertOk()->assertJsonPath('data.sections.0.content', $content)->assertJsonPath('data.sections.0.settings.cards_layout', $layout)->json('data');
            if ($layout === 'grid') {
                $page = $this->postJson('/admin/api/pages/'.$page['id'].'/publish', ['version' => $page['version']])->assertOk()->json('data');
            }
            $this->getJson('/api/v1/pages/en/cards')->assertOk()->assertJsonPath('data.sections.0.settings.cards_layout', 'grid');
        }
        $this->postJson('/admin/api/pages/'.$page['id'].'/publish', ['version' => $page['version']])->assertOk();
        $this->getJson('/api/v1/pages/en/cards')->assertOk()->assertJsonPath('data.sections.0.settings.cards_layout', 'stacked')->assertJsonPath('data.sections.0.content', $content);
        $document['version'] = $page['version'];
        $document['sections'][0]['settings']['mobile_columns'] = 9;
        $this->putJson('/admin/api/pages/'.$page['id'], $document)->assertUnprocessable()->assertJsonValidationErrors('sections.0.settings.mobile_columns');
        $document['sections'][0]['settings']['mobile_columns'] = 1;
        $document['sections'][0]['settings']['cards_layout'] = 'unsafe-layout';
        $this->putJson('/admin/api/pages/'.$page['id'], $document)->assertUnprocessable()->assertJsonValidationErrors('sections.0.settings.cards_layout');
        $user->forceFill(['role' => 'viewer'])->save();
        $this->putJson('/admin/api/pages/'.$page['id'], $document)->assertForbidden();
    }
}
