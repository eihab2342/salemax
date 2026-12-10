<?php

namespace App\Http\Controllers;

use App\Models\Page;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class AnalyticsController extends Controller
{
    public function store(Request $request)
    {
        $origin = rtrim((string) $request->header('Origin'), '/');
        abort_unless(in_array($origin, config('cors.allowed_origins'), true), 403);
        $data = $request->validate([
            'event_id' => 'required|uuid', 'visitor_id' => 'required|uuid',
            'path' => ['required', 'string', 'max:180', 'regex:~^/(?:[a-z0-9]+(?:-[a-z0-9]+)*)?/?$~'],
            'locale' => 'required|in:ar,en', 'referrer' => 'nullable|url:http,https|max:2048',
        ]);
        if (preg_match('/bot|crawler|spider|headless|lighthouse|preview/i', (string) $request->userAgent()) || $request->header('DNT') === '1' || $request->header('Sec-GPC') === '1') {
            return response()->noContent();
        }
        $slug = trim($data['path'], '/') ?: 'home';
        abort_unless(Page::where('slug', $slug)->where('locale', $data['locale'])->whereNotNull('published_snapshot')->where('published_at', '<=', now())->exists(), 404);
        $host = strtolower((string) parse_url($data['referrer'] ?? '', PHP_URL_HOST));
        $ownHost = strtolower((string) parse_url($origin, PHP_URL_HOST));
        $source = ! $host || $host === $ownHost ? 'direct' : $host;
        $agent = (string) $request->userAgent();
        $device = preg_match('/ipad|tablet/i', $agent) ? 'tablet' : (preg_match('/mobile|android|iphone/i', $agent) ? 'mobile' : 'desktop');
        DB::table('site_visits')->insertOrIgnore([
            'event_id' => $data['event_id'],
            'visitor_hash' => hash_hmac('sha256', $data['visitor_id'], config('app.key')),
            'path' => $data['path'] === '/' ? '/' : '/'.$slug,
            'source' => $source, 'device' => $device,
            'visited_on' => now()->timezone('Africa/Cairo')->toDateString(), 'created_at' => now(),
        ]);
        if (Cache::add('analytics-retention-check', true, 86400)) {
            DB::table('site_visits')->where('visited_on', '<', now()->timezone('Africa/Cairo')->subDays(180)->toDateString())->delete();
        }

        return response()->noContent();
    }

    public function index(Request $request)
    {
        $validated = $request->validate(['days' => 'sometimes|integer|in:7,30,90']);
        $days = (int) ($validated['days'] ?? 30);
        $today = now()->timezone('Africa/Cairo')->startOfDay();
        $start = $today->copy()->subDays($days - 1)->toDateString();
        $previousStart = $today->copy()->subDays($days * 2 - 1)->toDateString();
        $current = DB::table('site_visits')->where('visited_on', '>=', $start);
        $previous = DB::table('site_visits')->whereBetween('visited_on', [$previousStart, $today->copy()->subDays($days)->toDateString()]);
        $views = (clone $current)->count();
        $visitors = (clone $current)->distinct()->count('visitor_hash');
        $previousViews = (clone $previous)->count();
        $previousVisitors = (clone $previous)->distinct()->count('visitor_hash');
        $daily = (clone $current)->selectRaw('visited_on, COUNT(*) as views, COUNT(DISTINCT visitor_hash) as visitors')->groupBy('visited_on')->get()->keyBy('visited_on');
        $series = [];
        for ($i = $days - 1; $i >= 0; $i--) {
            $day = $today->copy()->subDays($i)->toDateString();
            $series[] = ['date' => $day, 'views' => (int) ($daily[$day]->views ?? 0), 'visitors' => (int) ($daily[$day]->visitors ?? 0)];
        }
        $groups = fn (string $column) => (clone $current)->select($column)->selectRaw('COUNT(*) as views')->groupBy($column)->orderByDesc('views')->limit(8)->get();

        return response()->json(['data' => [
            'days' => $days, 'timezone' => 'Africa/Cairo', 'views' => $views, 'visitors' => $visitors,
            'previous_views' => $previousViews, 'previous_visitors' => $previousVisitors,
            'today' => DB::table('site_visits')->where('visited_on', $today->toDateString())->count(),
            'active' => DB::table('site_visits')->where('created_at', '>=', now()->subMinutes(5))->distinct()->count('visitor_hash'),
            'series' => $series, 'pages' => $groups('path'), 'sources' => $groups('source'), 'devices' => $groups('device'),
        ]])->header('Cache-Control', 'private, no-store');
    }
}
