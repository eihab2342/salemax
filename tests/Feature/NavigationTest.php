<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NavigationTest extends TestCase
{
    use RefreshDatabase;

    public function test_bilingual_mega_menus_preserve_nested_visibility_and_reject_unsafe_links(): void
    {
        $user = User::factory()->create();
        $user->forceFill(['role' => 'editor', 'is_active' => true])->save();
        $this->actingAs($user);
        $value = ['items' => [['label' => 'Products', 'url' => '/features', 'groups' => [['label' => 'CRM', 'items' => [['label' => 'Sales', 'url' => '/features', 'description' => 'Sales pipeline', 'icon' => 'chart', 'external' => false, 'hidden' => true]]]], 'promo_title' => 'Book a demo', 'promo_url' => '/demo']]];
        $this->putJson('/admin/api/settings/en/navigation', ['value' => $value])->assertOk();
        $this->getJson('/api/v1/settings/en')->assertOk()->assertJsonPath('data.navigation.items.0.groups.0.items.0.hidden', true);
        $value['items'][0]['groups'][0]['items'][0]['url'] = 'javascript:alert(1)';
        $this->putJson('/admin/api/settings/en/navigation', ['value' => $value])->assertUnprocessable();
        $this->putJson('/admin/api/settings/ar/utilities', ['value' => ['show_theme_toggle' => true, 'show_whatsapp' => false, 'floating_position' => 'left']])->assertOk();
        $this->getJson('/api/v1/settings/ar')->assertJsonPath('data.utilities.show_theme_toggle', true);
        $this->getJson('/api/v1/settings/en')->assertJsonMissingPath('data.utilities');
        $this->putJson('/admin/api/settings/ar/footer', ['value' => ['layout' => 'directory', 'legal_links' => [['label' => 'Privacy', 'url' => '/privacy', 'external' => false]]]])->assertOk();
        $user->forceFill(['role' => 'viewer'])->save();
        $this->putJson('/admin/api/settings/ar/utilities', ['value' => ['show_whatsapp' => true]])->assertForbidden();
        $this->get('/admin')->assertOk()->assertSee('data-screen="navigation"', false)->assertSee('navigation.js');
    }
}
