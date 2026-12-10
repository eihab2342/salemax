<?php

namespace Tests\Feature;

use App\Models\Page;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class AnalyticsTest extends TestCase
{
    use RefreshDatabase;

    private function event(array $extra = []): array
    {
        return array_merge(['event_id' => (string) Str::uuid(), 'visitor_id' => (string) Str::uuid(), 'path' => '/', 'locale' => 'ar'], $extra);
    }

    private function livePage(): void
    {
        (new Page)->forceFill(['slug' => 'home', 'locale' => 'ar', 'title' => 'Home', 'published_at' => now(), 'published_snapshot' => ['title' => 'Home', 'sections' => []]])->save();
        config(['cors.allowed_origins' => ['https://salemax.vercel.app']]);
    }

    private function visit(array $data, array $headers = [])
    {
        return $this->postJson('/api/v1/analytics/visit', $data, array_merge(['Origin' => 'https://salemax.vercel.app', 'User-Agent' => 'Mozilla/5.0 iPhone Mobile'], $headers));
    }

    public function test_ingestion_deduplicates_events_and_stores_only_minimal_data(): void
    {
        $this->livePage();
        $event = $this->event(['referrer' => 'https://example.com/private?q=secret']);
        $this->visit($event)->assertNoContent();
        $this->visit($event)->assertNoContent();
        $this->assertDatabaseCount('site_visits', 1);
        $row = DB::table('site_visits')->first();
        $this->assertSame('example.com', $row->source);
        $this->assertSame('mobile', $row->device);
        $this->assertNotSame($event['visitor_id'], $row->visitor_hash);
        $this->assertFalse(property_exists($row, 'ip'));
    }

    public function test_drafts_bots_opt_out_and_untrusted_origins_are_excluded(): void
    {
        $this->livePage();
        $this->visit($this->event(), ['Origin' => 'https://untrusted.example'])->assertForbidden();
        $this->visit($this->event(['path' => '/not-published']))->assertNotFound();
        $this->visit($this->event(['path' => '/?email=private']))->assertUnprocessable();
        $this->visit($this->event(), ['User-Agent' => 'Googlebot'])->assertNoContent();
        $this->visit($this->event(), ['DNT' => '1'])->assertNoContent();
        $this->visit($this->event(), ['Sec-GPC' => '1'])->assertNoContent();
        $this->assertDatabaseCount('site_visits', 0);
    }

    public function test_stats_require_admin_and_distinguish_views_and_visitors(): void
    {
        $this->livePage();
        $visitor = (string) Str::uuid();
        $this->visit($this->event(['visitor_id' => $visitor]));
        $this->visit($this->event(['visitor_id' => $visitor]));
        $this->getJson('/admin/api/analytics')->assertUnauthorized();
        $editor = User::factory()->create();
        $editor->forceFill(['role' => 'editor', 'is_active' => true])->save();
        $this->actingAs($editor)->getJson('/admin/api/analytics')->assertForbidden();
        $editor->forceFill(['role' => 'admin'])->save();
        $this->actingAs($editor)->getJson('/admin/api/analytics?days=7')->assertOk()
            ->assertJsonPath('data.views', 2)->assertJsonPath('data.visitors', 1)->assertJsonCount(7, 'data.series');
        $this->getJson('/admin/api/analytics')->assertOk()->assertJsonCount(30, 'data.series');
        $this->getJson('/admin/api/analytics?days=365')->assertUnprocessable();
    }

    public function test_retention_keeps_recent_data(): void
    {
        $this->livePage();
        $this->visit($this->event());
        $this->visit($this->event());
        DB::table('site_visits')->where('id', 1)->update(['visited_on' => now()->subDays(181)->toDateString()]);
        $this->artisan('cms:prune-analytics')->assertSuccessful();
        $this->assertDatabaseCount('site_visits', 1);
    }
}
