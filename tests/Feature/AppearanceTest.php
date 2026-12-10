<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AppearanceTest extends TestCase
{
    use RefreshDatabase;

    public function test_website_mode_and_colors_are_saved_and_public_but_writes_require_editor(): void
    {
        $user = User::factory()->create();
        $user->forceFill(['role' => 'editor', 'is_active' => true])->save();
        $this->actingAs($user);
        $value = ['mode' => 'dark', 'primary_color' => '#65c5ed', 'secondary_color' => '#c8ec9d', 'background_color' => '#10191f', 'text_color' => '#e5edf2', 'font_family' => 'system'];
        $this->putJson('/admin/api/settings/ar/theme', ['value' => $value])->assertOk();
        $this->getJson('/api/v1/settings/ar')->assertOk()->assertJsonPath('data.theme.mode', 'dark')->assertJsonPath('data.theme.primary_color', '#65c5ed');
        $this->putJson('/admin/api/settings/ar/theme', ['value' => array_merge($value, ['mode' => 'invalid'])])->assertUnprocessable();
        $this->putJson('/admin/api/settings/ar/theme', ['value' => array_merge($value, ['text_color' => 'red'])])->assertUnprocessable();
        $this->putJson('/admin/api/settings/ar/theme', ['value' => array_merge($value, ['design' => 'cinematic', 'font_family' => 'Alexandria'])])->assertOk();
        $this->getJson('/api/v1/settings/ar')->assertOk()->assertJsonPath('data.theme.design', 'cinematic')->assertJsonPath('data.theme.font_family', 'Alexandria');
        $this->putJson('/admin/api/settings/ar/theme', ['value' => array_merge($value, ['design' => 'neon'])])->assertUnprocessable();
        $user->forceFill(['role' => 'viewer'])->save();
        $this->putJson('/admin/api/settings/ar/theme', ['value' => $value])->assertForbidden();
        $this->get('/admin')->assertOk()->assertSee('data-screen="appearance"', false)->assertSee('appearance.js');
    }
}
