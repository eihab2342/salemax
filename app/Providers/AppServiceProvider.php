<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        RateLimiter::for('cms-login', fn (Request $request) => [
            Limit::perMinute(5)->by(strtolower((string) $request->input('email')).'|'.$request->ip()),
            Limit::perMinute(25)->by($request->ip()),
        ]);
        RateLimiter::for('public-content', fn (Request $request) => Limit::perMinute(120)->by('content|'.$request->ip()));
        RateLimiter::for('site-analytics', fn (Request $request) => Limit::perMinute(90)->by('analytics|'.$request->ip()));
        RateLimiter::for('public-forms', fn (Request $request) => Limit::perMinute(5)->by('forms|'.$request->ip()));
    }
}
