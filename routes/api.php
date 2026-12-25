<?php

use App\Http\Controllers\AnalyticsController;
use App\Http\Controllers\ContentController;
use App\Http\Controllers\PreviewController;
use App\Http\Controllers\PublicFormController;
use Illuminate\Support\Facades\Route;

Route::post('/v1/analytics/visit', [AnalyticsController::class, 'store'])->middleware('throttle:site-analytics');

// Temporary one-time setup — delete after first use
Route::get('/v1/setup', function (\Illuminate\Http\Request $request) {
    try {
        if (\App\Models\User::exists()) {
            return response()->json(['error' => 'Already set up. Delete this route from routes/api.php.'], 403);
        }
    } catch (\Throwable) {
        // Tables don't exist yet — that's why we're here
    }

    $password = $request->query('password');
    if (! $password) {
        return response()->json(['usage' => 'Add ?email=you@email.com&password=YourSecure12Pass to the URL.'], 400);
    }

    \Illuminate\Support\Facades\Artisan::call('migrate', ['--force' => true]);
    $migrate = \Illuminate\Support\Facades\Artisan::output();

    $email = $request->query('email', 'admin@salemax.com');
    $user = new \App\Models\User;
    $user->forceFill(['name' => 'Salemax Admin', 'email' => $email, 'password' => $password, 'role' => 'admin', 'is_active' => true])->save();

    \Illuminate\Support\Facades\Artisan::call('db:seed', ['--force' => true]);
    $seed = \Illuminate\Support\Facades\Artisan::output();

    try { \Illuminate\Support\Facades\Artisan::call('storage:link'); } catch (\Throwable) {}

    return response()->json(['status' => 'done', 'admin' => $email, 'migrate' => $migrate, 'seed' => $seed]);
});

Route::prefix('v1')->middleware('throttle:public-content')->group(function () {
    Route::get('/preview/{locale}', [PreviewController::class, 'bundle'])->middleware('signed:relative')->name('cms.preview');
    Route::get('/pages/{locale}/{slug}', [ContentController::class, 'page']);
    Route::get('/settings/{locale}', [ContentController::class, 'settings']);
    Route::get('/pages/{locale}', [ContentController::class, 'index']);
    Route::get('/forms/{locale}/{slug}', [PublicFormController::class, 'show']);
    Route::post('/forms/{locale}/{slug}/submissions', [PublicFormController::class, 'store'])->middleware('throttle:public-forms');
});
