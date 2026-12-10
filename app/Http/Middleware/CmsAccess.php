<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class CmsAccess
{
    public function handle(Request $request, Closure $next, string $roles = 'admin|editor|viewer')
    {
        if (! $request->user()) {
            return $request->expectsJson() ? response()->json(['message' => 'Unauthenticated.'], 401) : redirect()->route('login');
        }
        abort_unless($request->user()->is_active && in_array($request->user()->role, explode('|', $roles), true), 403);

        return $next($request);
    }
}
