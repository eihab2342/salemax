<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MotionSettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_effects_are_editable_public_and_validated_without_viewer_write_access(): void
    {
        $user = User::factory()->create();
        $user->forceFill(['role' => 'editor'])->save();
        $this->actingAs($user);
        $value = ['enabled' => false, 'reveal' => 'fade', 'duration' => '1000', 'intensity' => 'subtle', 'hover' => false, 'counters' => true, 'mobile' => false];
        $this->putJson('/admin/api/settings/ar/motion', ['value' => $value])->assertOk();
        $this->getJson('/api/v1/settings/ar')->assertOk()->assertJsonPath('data.motion.enabled', false)->assertJsonPath('data.motion.duration', '1000');
        $this->putJson('/admin/api/settings/ar/motion', ['value' => [...$value, 'reveal' => 'unsafe']])->assertUnprocessable();
        $this->putJson('/admin/api/settings/ar/motion', ['value' => [...$value, 'duration' => '900000']])->assertUnprocessable();
        $page = $this->postJson('/admin/api/pages', ['title' => 'Home', 'slug' => 'home', 'locale' => 'ar'])->assertCreated()->json('data');
        $document = ['title' => 'Home', 'slug' => 'home', 'locale' => 'ar', 'version' => $page['version'], 'sections' => [
            ['type' => 'marquee', 'name' => 'Strip', 'position' => 0, 'is_visible' => true, 'content' => ['items' => [['text' => 'Customer relationships']], 'direction' => 'left', 'speed' => 'normal'], 'settings' => ['motion' => 'zoom', 'motion_duration' => 1000, 'motion_delay' => 200, 'motion_once' => false]],
        ]];
        $page = $this->putJson('/admin/api/pages/'.$page['id'], $document)->assertOk()->assertJsonPath('data.sections.0.settings.motion_once', false)->json('data');
        $this->getJson('/api/v1/pages/ar/home')->assertNotFound();
        $this->postJson('/admin/api/pages/'.$page['id'].'/publish', ['version' => $page['version']])->assertOk();
        $this->getJson('/api/v1/pages/ar/home')->assertOk()->assertJsonPath('data.sections.0.settings.motion_delay', 200);
        $user->forceFill(['role' => 'viewer'])->save();
        $this->putJson('/admin/api/settings/ar/motion', ['value' => $value])->assertForbidden();
    }
}
