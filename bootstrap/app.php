<?php

use App\Http\Middleware\AdminLanguage;
use App\Http\Middleware\CmsAccess;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->web(prepend: [AdminLanguage::class]);
        $middleware->encryptCookies(except: ['cms_ui_locale']);
        $middleware->alias(['cms' => CmsAccess::class]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        //
    })->create();
