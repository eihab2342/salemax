<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class AdminLanguage
{
    public function handle(Request $request, Closure $next)
    {
        if ($request->is('admin', 'admin/*')) {
            app()->setLocale($request->cookie('cms_ui_locale') === 'en' ? 'en' : 'ar');
        }

        return $next($request);
    }
}
