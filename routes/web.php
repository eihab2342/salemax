<?php

use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\FormController;
use App\Http\Controllers\Admin\MediaController;
use App\Http\Controllers\Admin\PageController;
use App\Http\Controllers\Admin\SettingsController;
use App\Http\Controllers\Admin\SubmissionController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\AnalyticsController;
use App\Http\Controllers\PreviewController;
use App\Models\AuditLog;
use App\Models\FormSubmission;
use App\Models\Media;
use App\Models\Page;
use App\Services\ContentHealth;
use App\Support\AdminTranslation;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return redirect('/admin');
});

Route::get('/admin/login', fn () => view('admin.login'))->name('login');
Route::post('/admin/login', [AuthController::class, 'login'])->middleware('throttle:cms-login');
Route::post('/admin/logout', [AuthController::class, 'logout'])->middleware('cms');

Route::middleware('cms')->prefix('admin')->group(function () {
    Route::get('/', fn () => view('admin.dashboard'))->name('admin.dashboard');
    Route::prefix('api')->group(function () {
        Route::get('/schema', fn () => response()->json(['data' => AdminTranslation::schema(config('cms'))]));
        Route::get('/content-health', fn (ContentHealth $health) => response()->json(['data' => $health->report()])->header('Cache-Control', 'private, no-store'));
        Route::get('/analytics', [AnalyticsController::class, 'index'])->middleware('cms:admin');
        Route::get('/overview', fn () => response()->json(['data' => [
            'pages' => Page::count(),
            'published' => Page::whereNotNull('published_at')->where('published_at', '<=', now())->count(),
            'media' => Media::count(), 'new_submissions' => FormSubmission::where('status', 'new')->count(),
        ]]));
        Route::get('/pages', [PageController::class, 'index']);
        Route::get('/pages/{page}', [PageController::class, 'show']);
        Route::get('/pages/{page}/preview', [PageController::class, 'preview']);
        Route::get('/pages/{page}/preview-link', [PreviewController::class, 'link']);
        Route::get('/pages/{page}/revisions', [PageController::class, 'revisions']);
        Route::get('/settings/{locale}', [SettingsController::class, 'index']);
        Route::get('/media', [MediaController::class, 'index']);
        Route::get('/forms', [FormController::class, 'index']);
        Route::get('/submissions', [SubmissionController::class, 'index']);

        Route::middleware('cms:admin|editor')->group(function () {
            Route::post('/pages', [PageController::class, 'store']);
            Route::post('/pages/{page}/duplicate', [PageController::class, 'duplicate']);
            Route::post('/pages/{page}/translation', [PageController::class, 'translation']);
            Route::put('/pages/{page}', [PageController::class, 'update']);
            Route::post('/pages/{page}/publish', [PageController::class, 'publish']);
            Route::post('/pages/{page}/unpublish', [PageController::class, 'unpublish']);
            Route::post('/pages/{page}/revisions/{revision}/restore', [PageController::class, 'restore']);
            Route::delete('/pages/{page}', [PageController::class, 'destroy']);
            Route::put('/settings/{locale}/{key}', [SettingsController::class, 'update']);
            Route::post('/media', [MediaController::class, 'store']);
            Route::put('/media/{media}', [MediaController::class, 'update']);
            Route::delete('/media/{media}', [MediaController::class, 'destroy']);
            Route::post('/forms', [FormController::class, 'store']);
            Route::put('/forms/{form}', [FormController::class, 'update']);
            Route::delete('/forms/{form}', [FormController::class, 'destroy']);
            Route::put('/submissions/{submission}', [SubmissionController::class, 'update']);
        });
        Route::middleware('cms:admin')->group(function () {
            Route::get('/users', [UserController::class, 'index']);
            Route::post('/users', [UserController::class, 'store']);
            Route::put('/users/{user}', [UserController::class, 'update']);
            Route::get('/audit', fn () => response()->json(['data' => AuditLog::latest('id')->paginate(40)]));
        });
    });
});
