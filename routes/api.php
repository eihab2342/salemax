<?php

use App\Http\Controllers\AnalyticsController;
use App\Http\Controllers\ContentController;
use App\Http\Controllers\PreviewController;
use App\Http\Controllers\PublicFormController;
use Illuminate\Support\Facades\Route;

Route::post('/v1/analytics/visit', [AnalyticsController::class, 'store'])->middleware('throttle:site-analytics');

Route::prefix('v1')->middleware('throttle:public-content')->group(function () {
    Route::get('/preview/{locale}', [PreviewController::class, 'bundle'])->middleware('signed:relative')->name('cms.preview');
    Route::get('/pages/{locale}/{slug}', [ContentController::class, 'page']);
    Route::get('/settings/{locale}', [ContentController::class, 'settings']);
    Route::get('/pages/{locale}', [ContentController::class, 'index']);
    Route::get('/forms/{locale}/{slug}', [PublicFormController::class, 'show']);
    Route::post('/forms/{locale}/{slug}/submissions', [PublicFormController::class, 'store'])->middleware('throttle:public-forms');
});
